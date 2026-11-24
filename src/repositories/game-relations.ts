import { inArray } from 'drizzle-orm'
import { game, languageSupport } from '@/db/schema/igdb.js'
import {
  collectionGame,
  franchiseGame,
  gameGame,
  platformGame,
} from '@/db/schema/igdb-junction-tables.js'
import { requestIGDB } from '@/lib/igdb/request.js'
import { LANGUAGES } from '../constants/maps.js'
import { db } from '../lib/db.js'
import { mapGame, upsertGame } from './games.js'

type RawGameRelations = {
  id: number
  remakes?: number[]
  remasters?: number[]
  ports?: number[]
  dlcs?: number[]
  expansions?: number[]
  bundles?: number[]
  similar_games?: number[]
  standalone_expansions?: number[]
  expanded_games?: number[]
  collections?: number[]
  franchises?: number[]
  platforms?: number[]
  language_support?: { id: number; language: number }[]
}

type GameGameInsert = typeof gameGame.$inferInsert
type GameRelationType = NonNullable<GameGameInsert['relationType']>

type GameRelations = {
  gameGame: GameGameInsert[]
  languageSupport: (typeof languageSupport.$inferInsert)[]
  franchiseGame: (typeof franchiseGame.$inferInsert)[]
  platformGame: (typeof platformGame.$inferInsert)[]
  collectionGame: (typeof collectionGame.$inferInsert)[]
}

type RelatedGameField =
  | 'remakes'
  | 'remasters'
  | 'ports'
  | 'dlcs'
  | 'expansions'
  | 'standalone_expansions'
  | 'bundles'
  | 'similar_games'
  | 'expanded_games'

const GAME_RELATION_FIELDS = [
  { field: 'remakes', relationType: 'REMAKE' },
  { field: 'remasters', relationType: 'REMASTER' },
  { field: 'ports', relationType: 'PORT' },
  { field: 'dlcs', relationType: 'DLC' },
  { field: 'expansions', relationType: 'EXPANSION' },
  { field: 'standalone_expansions', relationType: 'EXPANSION' },
  { field: 'bundles', relationType: 'BUNDLE' },
  { field: 'similar_games', relationType: 'SIMILAR' },
  { field: 'expanded_games', relationType: 'EXPANDED_VERSION' },
] as const satisfies {
  field: RelatedGameField
  relationType: GameRelationType
}[]

export function mapGameRelations(rawGames: RawGameRelations[]): GameRelations {
  return {
    gameGame: rawGames.flatMap(mapGameToGame),
    languageSupport: rawGames.flatMap(mapGameToLanguage),
    franchiseGame: rawGames.flatMap(mapFranchiseToGame),
    platformGame: rawGames.flatMap(mapPlatformToGame),
    collectionGame: rawGames.flatMap(mapCollectionToGame),
  }
}

function mapGameToGame(rawGame: RawGameRelations): GameGameInsert[] {
  return GAME_RELATION_FIELDS.flatMap(({ field, relationType }) =>
    (rawGame[field] ?? []).map((relatedGameId) => ({
      baseGameId: rawGame.id,
      relatedGameId,
      relationType,
    })),
  )
}

function mapGameToLanguage(
  rawGame: RawGameRelations,
): (typeof languageSupport.$inferInsert)[] {
  const languageIds = new Set(
    rawGame.language_support?.map(({ language }) => language) ?? [],
  )

  return [...languageIds].flatMap((languageId) => {
    const language = LANGUAGES.get(languageId)

    return language ? [{ gameId: rawGame.id, language }] : []
  })
}

function mapFranchiseToGame(
  rawGame: RawGameRelations,
): (typeof franchiseGame.$inferInsert)[] {
  return (rawGame.franchises ?? []).map((franchiseId) => ({
    gameId: rawGame.id,
    franchiseId,
  }))
}

function mapPlatformToGame(
  rawGame: RawGameRelations,
): (typeof platformGame.$inferInsert)[] {
  return (rawGame.platforms ?? []).map((platformId) => ({
    gameId: rawGame.id,
    platformId,
  }))
}

function mapCollectionToGame(
  rawGame: RawGameRelations,
): (typeof collectionGame.$inferInsert)[] {
  return (rawGame.collections ?? []).map((collectionId) => ({
    gameId: rawGame.id,
    collectionId,
  }))
}

export async function upsertGameRelations(relations: GameRelations) {
  const allGameIds = [
    ...relations.gameGame.flatMap(({ baseGameId, relatedGameId }) => [
      baseGameId,
      relatedGameId,
    ]),
    ...relations.languageSupport.map(({ gameId }) => gameId),
    ...relations.franchiseGame.map(({ gameId }) => gameId),
    ...relations.platformGame.map(({ gameId }) => gameId),
    ...relations.collectionGame.map(({ gameId }) => gameId),
  ]

  const missingGameIds = await ensureGamesExist(allGameIds)

  const validGame = (gameId: number) => !missingGameIds.has(gameId)

  const validRelations = {
    gameGame: relations.gameGame.filter(
      ({ baseGameId, relatedGameId }) =>
        validGame(baseGameId) && validGame(relatedGameId),
    ),
    languageSupport: relations.languageSupport.filter(({ gameId }) =>
      validGame(gameId),
    ),
    franchiseGame: relations.franchiseGame.filter(({ gameId }) =>
      validGame(gameId),
    ),
    platformGame: relations.platformGame.filter(({ gameId }) =>
      validGame(gameId),
    ),
    collectionGame: relations.collectionGame.filter(({ gameId }) =>
      validGame(gameId),
    ),
  }

  await Promise.all([
    insertInBatches(validRelations.gameGame, (batch) =>
      db.insert(gameGame).values(batch).onConflictDoNothing(),
    ),

    insertInBatches(validRelations.languageSupport, (batch) =>
      db.insert(languageSupport).values(batch).onConflictDoNothing(),
    ),

    insertInBatches(validRelations.franchiseGame, (batch) =>
      db.insert(franchiseGame).values(batch).onConflictDoNothing(),
    ),

    insertInBatches(validRelations.platformGame, (batch) =>
      db.insert(platformGame).values(batch).onConflictDoNothing(),
    ),

    insertInBatches(validRelations.collectionGame, (batch) =>
      db.insert(collectionGame).values(batch).onConflictDoNothing(),
    ),
  ])
}

async function ensureGamesExist(gameIds: number[]): Promise<Set<number>> {
  const uniqueIds = [...new Set(gameIds)]

  if (uniqueIds.length === 0) return new Set()

  // Check which games already exist.
  const existingIds = new Set<number>()

  for (let i = 0; i < uniqueIds.length; i += 1000) {
    const batch = uniqueIds.slice(i, i + 1000)

    const existing = await db
      .select({ igdbId: game.igdbId })
      .from(game)
      .where(inArray(game.igdbId, batch))

    for (const row of existing) {
      existingIds.add(row.igdbId)
    }
  }

  const missingIds = uniqueIds.filter((id) => !existingIds.has(id))

  console.log({
    requested: uniqueIds.length,
    existing: existingIds.size,
    missing: missingIds.length,
  })

  if (missingIds.length === 0) return new Set()

  console.log(`Fetching ${missingIds.length} missing games for relations...`)

  const fetchedIds = new Set<number>()
  const BATCH_SIZE = 100

  for (let i = 0; i < missingIds.length; i += BATCH_SIZE) {
    const batchIds = missingIds.slice(i, i + BATCH_SIZE)

    const query = `
      fields id, name, url, cover.url, themes.name, genres.name,
             first_release_date, game_engines.name, game_status, game_type,
             storyline, slug, updated_at, summary;
      where id = (${batchIds.join(',')});
    `

    const rawGames = await requestIGDB<Parameters<typeof mapGame>[0][number]>(
      'games',
      query,
    )
    //Debug
    const invalidGames = rawGames.filter(
      ({ updated_at }) =>
        !Number.isFinite(updated_at) ||
        Number.isNaN(new Date(updated_at * 1000).getTime()),
    )

    if (invalidGames.length > 0) {
      console.error('Games with invalid updated_at:', invalidGames)
    }
    // Debug
    const requestedIds = new Set(batchIds)
    const requestedGames = rawGames.filter(({ id }) => requestedIds.has(id))

    if (requestedGames.length === 0) continue

    await upsertGame(mapGame(requestedGames))

    for (const { id } of requestedGames) {
      fetchedIds.add(id)
    }
  }

  const stillMissing = missingIds.filter((id) => !fetchedIds.has(id))

  if (stillMissing.length > 0) {
    console.warn(
      `Still missing game IDs after fetch: ${stillMissing.join(', ')}. Skipping relations for them.`,
    )
  }

  return new Set(stillMissing)
}

async function insertInBatches<T>(
  rows: T[],
  insertBatch: (batch: T[]) => PromiseLike<unknown>,
  batchSize = 5000,
) {
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize)
    await insertBatch(batch)
  }
}

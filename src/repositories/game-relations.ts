import { LANGUAGES } from '../constants/maps'
import { IGDB } from '../lib/igdb-client'
import { sql } from '../lib/postgres'
import { batchInsertRelations } from '../utils'
import { mapGame, upsertGame } from './games'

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

type GameRelations = {
  gameGame: {
    related_game_id: number
    relation_type: string
    base_game_id: number
  }[]
  languageSupport: { game_id: number; language: string }[]
  franchiseGame: { game_id: number; franchise_id: number }[]
  platformGame: { game_id: number; platform_id: number }[]
  collectionGame: { game_id: number; collection_id: number }[]
}

export function mapGameRelations(
  rawGames: RawGameRelations[],
): GameRelations | undefined {
  if (rawGames.length === 0) return undefined

  const gameGame = rawGames.flatMap(mapGameToGame)
  const languageSupport = rawGames.flatMap(mapGameToLanguage)
  const franchiseGame = rawGames.flatMap(mapFranchiseToGame)
  const platformGame = rawGames.flatMap(mapPlatformToGame)
  const collectionGame = rawGames.flatMap(mapCollectionToGame)

  return {
    gameGame,
    languageSupport,
    franchiseGame,
    platformGame,
    collectionGame,
  }
}

function mapGameToGame(rawGame: RawGameRelations) {
  const remakes =
    rawGame.remakes?.map((remake) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: remake,
        relation_type: 'REMAKE',
      }
    }) ?? []

  const remasters =
    rawGame.remasters?.map((remaster) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: remaster,
        relation_type: 'REMASTER',
      }
    }) ?? []

  const ports =
    rawGame.ports?.map((port) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: port,
        relation_type: 'PORT',
      }
    }) ?? []

  const dlcs =
    rawGame.dlcs?.map((dlc) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: dlc,
        relation_type: 'DLC',
      }
    }) ?? []

  const expansions =
    rawGame.expansions?.map((expansion) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: expansion,
        relation_type: 'EXPANSION',
      }
    }) ?? []

  const standaloneExpansions =
    rawGame.standalone_expansions?.map((expansion) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: expansion,
        relation_type: 'EXPANSION',
      }
    }) ?? []

  const bundles =
    rawGame.bundles?.map((bundle) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: bundle,
        relation_type: 'BUNDLE',
      }
    }) ?? []

  const similarGames =
    rawGame.similar_games?.map((similarGame) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: similarGame,
        relation_type: 'SIMILAR',
      }
    }) ?? []

  const expandedVersions =
    rawGame.expanded_games?.map((expandedGame) => {
      return {
        base_game_id: rawGame.id,
        related_game_id: expandedGame,
        relation_type: 'EXPANDED_VERSION',
      }
    }) ?? []

  return [
    ...remakes,
    ...remasters,
    ...ports,
    ...dlcs,
    ...expansions,
    ...standaloneExpansions,
    ...bundles,
    ...similarGames,
    ...expandedVersions,
  ]
}

function mapGameToLanguage(rawGame: RawGameRelations) {
  const uniqueLanguageIds = [
    ...new Set(rawGame.language_support?.map(({ language }) => language) ?? []),
  ]

  if (!uniqueLanguageIds) {
    return []
  }

  return uniqueLanguageIds
    .map((languageId) => {
      const language = LANGUAGES.get(languageId)
      if (!language) return undefined

      return {
        game_id: rawGame.id,
        language,
      }
    })
    .filter((language) => !!language)
}

function mapFranchiseToGame(rawGame: RawGameRelations) {
  return (
    rawGame.franchises?.map((franchise) => ({
      game_id: rawGame.id,
      franchise_id: franchise,
    })) ?? []
  )
}

function mapPlatformToGame(rawGame: RawGameRelations) {
  return (
    rawGame.platforms?.map((platform) => ({
      game_id: rawGame.id,
      platform_id: platform,
    })) ?? []
  )
}

function mapCollectionToGame(rawGame: RawGameRelations) {
  return (
    rawGame.collections?.map((collection) => ({
      game_id: rawGame.id,
      collection_id: collection,
    })) ?? []
  )
}

export async function upsertGameRelations(allRelations: GameRelations) {
  if (!allRelations) return

  // 1. Collect all game IDs referenced across all relation tables
  const allGameIds = [
    ...allRelations.gameGame.flatMap((r) => [
      r.base_game_id,
      r.related_game_id,
    ]),
    ...allRelations.platformGame.map((r) => r.game_id),
    ...allRelations.franchiseGame.map((r) => r.game_id),
    ...allRelations.collectionGame.map((r) => r.game_id),
    ...allRelations.languageSupport.map((r) => r.game_id),
  ]

  // 2. Ensure all those games exist, get the set of IDs that are still missing
  const missingGameIds = await ensureGamesExist(allGameIds)

  // 3. Filter each relation array to remove rows referencing missing games
  const filteredGameGame = allRelations.gameGame.filter(
    (r) =>
      !missingGameIds.has(r.base_game_id) &&
      !missingGameIds.has(r.related_game_id),
  )
  const filteredPlatformGame = allRelations.platformGame.filter(
    (r) => !missingGameIds.has(r.game_id),
  )
  const filteredFranchiseGame = allRelations.franchiseGame.filter(
    (r) => !missingGameIds.has(r.game_id),
  )
  const filteredCollectionGame = allRelations.collectionGame.filter(
    (r) => !missingGameIds.has(r.game_id),
  )
  const filteredLanguageSupport = allRelations.languageSupport.filter(
    (r) => !missingGameIds.has(r.game_id),
  )

  await Promise.all([
    upsertGameGame(filteredGameGame),
    upsertLanguageSupport(filteredLanguageSupport),
    upsertFranchiseGame(filteredFranchiseGame),
    upsertPlatformGame(filteredPlatformGame),
    upsertCollectionGame(filteredCollectionGame),
  ])
}

async function upsertGameGame(rows: GameRelations['gameGame']) {
  await batchInsertRelations(
    'game_game',
    rows,
    '(base_game_id, related_game_id, relation_type)',
  )
}

async function upsertLanguageSupport(rows: GameRelations['languageSupport']) {
  await batchInsertRelations('language_support', rows, '(game_id, language)')
}

async function upsertFranchiseGame(rows: GameRelations['franchiseGame']) {
  await batchInsertRelations('franchise_game', rows, '(franchise_id, game_id)')
}

async function upsertPlatformGame(rows: GameRelations['platformGame']) {
  await batchInsertRelations('platform_game', rows, '(game_id, platform_id)')
}

async function upsertCollectionGame(rows: GameRelations['collectionGame']) {
  await batchInsertRelations(
    'collection_game',
    rows,
    '(collection_id, game_id)',
  )
}

async function ensureGamesExist(gameIds: number[]): Promise<Set<number>> {
  if (gameIds.length === 0) return new Set()

  const uniqueIds = [...new Set(gameIds)]

  // Find which IDs are missing
  const existing = await sql<{ igdb_id: number }[]>`
    SELECT igdb_id FROM game WHERE igdb_id = ANY(${uniqueIds})
  `
  const existingSet = new Set(existing.map((row) => row.igdb_id))
  const missingIds = uniqueIds.filter((id) => !existingSet.has(id))

  if (missingIds.length === 0) return new Set()

  console.log(`Fetching ${missingIds.length} missing games for relations...`)

  const BATCH_SIZE = 100
  for (let i = 0; i < missingIds.length; i += BATCH_SIZE) {
    const batchIds = missingIds.slice(i, i + BATCH_SIZE)
    const query = `
      fields id, name, url, cover.url, themes.name, genres.name,
             first_release_date, game_engines.name, game_status, game_type,
             storyline, slug, updated_at, summary;
      where id = (${batchIds.join(',')});
    `
    const rawGames = await IGDB.request<any>('games', query)
    if (rawGames.length > 0) {
      const mappedGames = mapGame(rawGames)
      await upsertGame(mappedGames)
    }
  }

  const existingAfter = await sql<{ igdb_id: number }[]>`
  SELECT igdb_id FROM game WHERE igdb_id = ANY(${missingIds})
`
  const existingAfterSet = new Set(existingAfter.map((row) => row.igdb_id))
  const stillMissing = missingIds.filter((id) => !existingAfterSet.has(id))

  if (stillMissing.length > 0) {
    console.warn(
      `Still missing game IDs after fetch: ${stillMissing.join(', ')}. Skipping relations for them.`,
    )
  }

  return new Set(stillMissing)
}

import { inArray, sql } from 'drizzle-orm'
import { company, game } from '@/db/schema/igdb.js'
import { companyGame } from '@/db/schema/igdb-junction-tables.js'
import { db } from '@/lib/db.js'
import { requestIGDB } from '@/lib/igdb/request.js'
import { mapCompany, upsertCompany } from './companies.js'
import { mapGame, upsertGame } from './games.js'

type RawCompany = Parameters<typeof mapCompany>[0][number]
type RawGame = Parameters<typeof mapGame>[0][number]

type RawCompanyRelations = {
  id: number
  developed: number[]
  published: number[]
  parent?: number
}

type CompanyRelations = {
  companyGame: (typeof companyGame.$inferInsert)[]
  companyCompany: {
    parentId: number
    childrenId: number
  }[]
}

const FETCH_BATCH_SIZE = 100
const UPDATE_BATCH_SIZE = 1000
const INSERT_BATCH_SIZE = 1000

export function mapCompanyRelations(
  rawCompanies: RawCompanyRelations[],
): CompanyRelations | undefined {
  if (rawCompanies.length === 0) return undefined

  const companyCompany = rawCompanies
    .map(mapCompanyToCompany)
    .filter((row) => row !== undefined)

  const companyGame = rawCompanies.flatMap(mapCompanyToGame)

  return {
    companyCompany,
    companyGame,
  }
}

function mapCompanyToCompany(rawCompany: RawCompanyRelations) {
  const parentId = Number(rawCompany.parent)
  const childrenId = Number(rawCompany.id)

  if (
    rawCompany.parent === undefined ||
    !Number.isFinite(parentId) ||
    !Number.isFinite(childrenId)
  ) {
    return
  }

  return { parentId, childrenId }
}

function mapCompanyToGame(
  rawCompany: RawCompanyRelations,
): (typeof companyGame.$inferInsert)[] {
  const companyId = Number(rawCompany.id)

  if (!Number.isFinite(companyId) || companyId <= 0) return []

  const mapGames = (ids: number[], type: 'DEVELOPED' | 'PUBLISHED') =>
    ids
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0)
      .map((gameId) => ({
        companyId,
        gameId,
        type,
      }))

  return [
    ...mapGames(rawCompany.developed ?? [], 'DEVELOPED'),
    ...mapGames(rawCompany.published ?? [], 'PUBLISHED'),
  ]
}

export async function upsertCompanyRelations(
  allRelations: CompanyRelations | undefined,
) {
  if (!allRelations) return

  await Promise.all([
    upsertCompanyCompany(allRelations.companyCompany),
    upsertCompanyGame(allRelations.companyGame),
  ])
}

async function upsertCompanyCompany(rows: CompanyRelations['companyCompany']) {
  if (rows.length === 0) return

  // Deduplicate by child ID. The last parent assignment wins.
  const uniqueRows = [
    ...new Map(rows.map((row) => [row.childrenId, row])).values(),
  ]

  const allParentIds = uniqueRows.map((row) => row.parentId)

  const stillMissingParents = await ensureCompaniesExist(allParentIds)

  const validRows = uniqueRows.filter(
    (row) => !stillMissingParents.has(row.parentId),
  )

  if (validRows.length === 0) return

  // Bulk update in batches instead of individual queries.
  for (let i = 0; i < validRows.length; i += UPDATE_BATCH_SIZE) {
    const batch = validRows.slice(i, i + UPDATE_BATCH_SIZE)

    const values = sql.join(
      batch.map(
        (row) => sql`(${row.childrenId}::integer, ${row.parentId}::integer)`,
      ),
      sql`, `,
    )

    await db.execute(sql`
      UPDATE ${company}
      SET parent_id = data.parent_id
      FROM (VALUES ${values}) AS data(children_id, parent_id)
      WHERE ${company.igdbId} = data.children_id
    `)
  }
}

async function upsertCompanyGame(rows: CompanyRelations['companyGame']) {
  // Deduplicate by company, game and relationship type.
  const uniqueRows = [
    ...new Map(
      rows.map((row) => [`${row.companyId}:${row.gameId}:${row.type}`, row]),
    ).values(),
  ]

  const cleanedRows = uniqueRows.filter(
    (row) =>
      Number.isFinite(row.companyId) &&
      Number.isFinite(row.gameId) &&
      row.companyId > 0 &&
      row.gameId > 0,
  )

  if (cleanedRows.length === 0) return

  const companyIds = cleanedRows.map((row) => row.companyId)
  const gameIds = cleanedRows.map((row) => row.gameId)

  const [stillMissingCompanies, stillMissingGames] = await Promise.all([
    ensureCompaniesExist(companyIds),
    ensureGamesExist(gameIds),
  ])

  const validRows = cleanedRows.filter(
    (row) =>
      !stillMissingCompanies.has(row.companyId) &&
      !stillMissingGames.has(row.gameId),
  )

  for (let i = 0; i < validRows.length; i += INSERT_BATCH_SIZE) {
    const batch = validRows.slice(i, i + INSERT_BATCH_SIZE)

    await db.insert(companyGame).values(batch).onConflictDoNothing()
  }
}

// Generic existence and fetching helper.
async function ensureEntitiesExist(
  ids: number[],
  entityName: string,
  findExisting: (ids: number[]) => Promise<number[]>,
  fetchAndUpsert: (ids: number[]) => Promise<number[]>,
): Promise<Set<number>> {
  const uniqueIds = [
    ...new Set(ids.filter((id) => Number.isFinite(id) && id > 0)),
  ]

  if (uniqueIds.length === 0) return new Set()

  const existingIds = await findExisting(uniqueIds)
  const existingSet = new Set(existingIds)

  const missingIds = uniqueIds.filter((id) => !existingSet.has(id))

  if (missingIds.length === 0) return new Set()

  console.log(
    `Fetching ${missingIds.length} missing ${entityName} for relations...`,
  )

  const fetchedIds = new Set<number>()

  for (let i = 0; i < missingIds.length; i += FETCH_BATCH_SIZE) {
    const batchIds = missingIds.slice(i, i + FETCH_BATCH_SIZE)

    const batchFetchedIds = await fetchAndUpsert(batchIds)

    for (const id of batchFetchedIds) {
      fetchedIds.add(id)
    }
  }

  const stillMissing = missingIds.filter((id) => !fetchedIds.has(id))

  if (stillMissing.length > 0) {
    console.warn(
      `Still missing ${entityName} IDs: ${stillMissing.join(', ')}. Skipping relations for them.`,
    )
  }

  return new Set(stillMissing)
}

async function ensureCompaniesExist(
  companyIds: number[],
): Promise<Set<number>> {
  return ensureEntitiesExist(
    companyIds,
    'companies',

    async (ids) => {
      const existing = await db
        .select({ id: company.igdbId })
        .from(company)
        .where(inArray(company.igdbId, ids))

      return existing.map((row) => row.id)
    },

    async (ids) => {
      const query = `
        fields id, name, slug, country, description, start_date,
               url, status, logo.url, updated_at;
        where id = (${ids.join(',')});
      `

      const rawCompanies = await requestIGDB<RawCompany>('companies', query)

      if (rawCompanies.length === 0) return []

      await upsertCompany(mapCompany(rawCompanies))

      return rawCompanies.map((company) => company.id)
    },
  )
}

async function ensureGamesExist(gameIds: number[]): Promise<Set<number>> {
  return ensureEntitiesExist(
    gameIds,
    'games',

    async (ids) => {
      const existing = await db
        .select({ id: game.igdbId })
        .from(game)
        .where(inArray(game.igdbId, ids))

      return existing.map((row) => row.id)
    },

    async (ids) => {
      const query = `
        fields id, name, url, cover.url, themes.name, genres.name,
               first_release_date, game_engines.name, game_status,
               game_type, storyline, slug, updated_at, summary;
        where id = (${ids.join(',')});
      `

      const rawGames = await requestIGDB<RawGame>('games', query)

      if (rawGames.length === 0) return []

      await upsertGame(mapGame(rawGames))

      return rawGames.map((game) => game.id)
    },
  )
}

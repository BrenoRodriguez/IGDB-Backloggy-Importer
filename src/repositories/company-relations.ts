import { IGDB } from '../lib/igdb-client'
import { sql } from '../lib/postgres'
import { batchInsertRelations } from '../utils'
import { mapCompany, upsertCompany } from './companies'
import { mapGame, upsertGame } from './games'
type RawCompanyRelations = {
  id: number
  developed: number[]
  published: number[]
  parent?: number
}

type CompanyRelations = {
  companyGame: { company_id: number; game_id: number; type: string }[]
  companyCompany: { parent_id: number; children_id: number }[]
}

export function mapCompanyRelations(
  rawCompanies: RawCompanyRelations[],
): CompanyRelations | undefined {
  if (rawCompanies.length === 0) return undefined

  const companyCompany = rawCompanies
    .flatMap(mapCompanyToCompany)
    .filter((company) => !!company)
  const companyGame = rawCompanies.flatMap(mapCompanyToGame)

  return {
    companyCompany,
    companyGame,
  }
}

function mapCompanyToCompany(rawCompany: RawCompanyRelations) {
  const parent = rawCompany.parent
  if (parent === undefined || parent === null) return undefined
  const parentId = Number(parent)
  const childId = Number(rawCompany.id)
  if (isNaN(parentId) || isNaN(childId)) return undefined
  return {
    parent_id: parentId,
    children_id: childId,
  }
}

function mapCompanyToGame(rawCompany: RawCompanyRelations) {
  const companyId = Number(rawCompany.id)
  const developedGames = (rawCompany.developed ?? [])
    .map((id) => Number(id))
    .filter((id) => !isNaN(id) && id > 0)
    .map((game) => ({
      company_id: companyId,
      game_id: game,
      type: 'DEVELOPED',
    }))
  const publishedGames = (rawCompany.published ?? [])
    .map((id) => Number(id))
    .filter((id) => !isNaN(id) && id > 0)
    .map((game) => ({
      company_id: companyId,
      game_id: game,
      type: 'PUBLISHED',
    }))
  return [...developedGames, ...publishedGames]
}

export async function upsertCompanyRelations(allRelations: CompanyRelations) {
  if (!allRelations) return

  await Promise.all([
    upsertCompanyCompany(allRelations.companyCompany),
    upsertCompanyGame(allRelations.companyGame),
  ])
}

async function upsertCompanyCompany(rows: CompanyRelations['companyCompany']) {
  if (rows.length === 0) return

  // Ensure all parent companies exist
  const allParentIds = rows.map((r) => r.parent_id)
  const stillMissingParents = await ensureCompaniesExist(allParentIds)

  // Keep only rows with valid parent_id
  const validRows = rows.filter((r) => !stillMissingParents.has(r.parent_id))
  if (validRows.length === 0) return

  const values = validRows.map((r) => [r.children_id, r.parent_id])
  await sql`
    UPDATE company
    SET parent_id = data.parent_id::integer
    FROM (VALUES ${sql(values)}) AS data(children_id, parent_id)
    WHERE company.igdb_id = data.children_id::integer
  `
}

async function upsertCompanyGame(rows: CompanyRelations['companyGame']) {
  // Clean rows: convert to numbers and filter out invalid ones
  const cleanedRows = rows
    .map((row) => ({
      company_id: Number(row.company_id),
      game_id: Number(row.game_id),
      type: row.type,
    }))
    .filter(
      (row) =>
        !isNaN(row.company_id) &&
        !isNaN(row.game_id) &&
        row.game_id > 0 &&
        row.company_id > 0,
    )

  if (cleanedRows.length === 0) return

  // Ensure all referenced games exist
  const allGameIds = cleanedRows.map((row) => row.game_id)
  const stillMissingGames = await ensureGamesExist(allGameIds)

  // Filter out rows whose game_id is still missing
  const finalRows = cleanedRows.filter(
    (row) => !stillMissingGames.has(row.game_id),
  )
  if (finalRows.length === 0) return

  await batchInsertRelations(
    'company_game',
    finalRows,
    '(company_id, game_id, type)',
  )
}

async function ensureCompaniesExist(
  companyIds: number[],
): Promise<Set<number>> {
  if (companyIds.length === 0) return new Set()
  const uniqueIds = [...new Set(companyIds)]

  const existing = await sql<{ igdb_id: number }[]>`
    SELECT igdb_id FROM company WHERE igdb_id = ANY(${uniqueIds})
  `
  const existingSet = new Set(existing.map((row) => row.igdb_id))
  const missingIds = uniqueIds.filter((id) => !existingSet.has(id))

  if (missingIds.length === 0) return new Set()

  console.log(
    `Fetching ${missingIds.length} missing companies for parent relations...`,
  )

  const BATCH_SIZE = 100
  for (let i = 0; i < missingIds.length; i += BATCH_SIZE) {
    const batchIds = missingIds.slice(i, i + BATCH_SIZE)
    const query = `
      fields id, name, slug, country, description, start_date, url, status, logo.url, updated_at;
      where id = (${batchIds.join(',')});
    `
    const rawCompanies = await IGDB.request<any>('companies', query)
    if (rawCompanies.length > 0) {
      const mapped = mapCompany(rawCompanies)
      await upsertCompany(mapped)
    }
  }

  // Re‑check after fetch
  const existingAfter = await sql<{ igdb_id: number }[]>`
    SELECT igdb_id FROM company WHERE igdb_id = ANY(${missingIds})
  `
  const existingAfterSet = new Set(existingAfter.map((row) => row.igdb_id))
  const stillMissing = missingIds.filter((id) => !existingAfterSet.has(id))

  if (stillMissing.length > 0) {
    console.warn(
      `Still missing company IDs after fetch: ${stillMissing.join(', ')}. Skipping parent update for them.`,
    )
  }

  return new Set(stillMissing)
}

// New helper to ensure games exist (reuses game mapper/upsert)
async function ensureGamesExist(gameIds: number[]): Promise<Set<number>> {
  if (gameIds.length === 0) return new Set()
  const uniqueIds = [...new Set(gameIds)]

  const existing = await sql<{ igdb_id: number }[]>`
    SELECT igdb_id FROM game WHERE igdb_id = ANY(${uniqueIds})
  `
  const existingSet = new Set(existing.map((row) => row.igdb_id))
  const missingIds = uniqueIds.filter((id) => !existingSet.has(id))

  if (missingIds.length === 0) return new Set()

  console.log(
    `Fetching ${missingIds.length} missing games for company relations...`,
  )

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

  // Re‑check after fetch
  const existingAfter = await sql<{ igdb_id: number }[]>`
    SELECT igdb_id FROM game WHERE igdb_id = ANY(${missingIds})
  `
  const existingAfterSet = new Set(existingAfter.map((row) => row.igdb_id))
  const stillMissing = missingIds.filter((id) => !existingAfterSet.has(id))

  if (stillMissing.length > 0) {
    console.warn(
      `Still missing game IDs after fetch: ${stillMissing.join(', ')}. Skipping company-game rows for them.`,
    )
  }

  return new Set(stillMissing)
}

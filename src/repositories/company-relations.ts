import {
  company,
  companyGame,
  companyRelationsStaging,
  game,
} from '@backloggy/database'
import { asc, gt, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { insertInBatches } from '@/utils/insert-batch.js'

type RawCompanyRelations = {
  id: number
  developed?: number[]
  published?: number[]
  parent?: number | null
}

type CompanyRelationsStagingInsert = typeof companyRelationsStaging.$inferInsert

type CompanyGameInsert = typeof companyGame.$inferInsert

const PROCESS_BATCH_SIZE = 1000
const INSERT_BATCH_SIZE = 5000

export function mapCompanyRelationsToStaging(
  rawCompanies: RawCompanyRelations[],
): CompanyRelationsStagingInsert[] {
  return rawCompanies.map((rawCompany) => ({
    companyId: rawCompany.id,
    parent: rawCompany.parent ?? null,
    developed: rawCompany.developed ?? null,
    published: rawCompany.published ?? null,
  }))
}

export async function stageCompanyRelations(
  rows: CompanyRelationsStagingInsert[],
) {
  await insertInBatches(rows, (batch) =>
    db
      .insert(companyRelationsStaging)
      .values(batch)
      .onConflictDoUpdate({
        target: companyRelationsStaging.companyId,
        set: {
          parent: sql`excluded.parent`,
          developed: sql`excluded.developed`,
          published: sql`excluded.published`,
        },
      }),
  )
}

// Called after all entities have been synchronized.
export async function processCompanyRelationsStaging() {
  let lastCompanyId = 0
  let processed = 0

  while (true) {
    const rows = await db
      .select()
      .from(companyRelationsStaging)
      .where(gt(companyRelationsStaging.companyId, lastCompanyId))
      .orderBy(asc(companyRelationsStaging.companyId))
      .limit(PROCESS_BATCH_SIZE)

    const lastRow = rows.at(-1)
    if (!lastRow) break

    lastCompanyId = lastRow.companyId

    const companyGameRows = mapCompanyToGame(rows)

    await Promise.all([
      updateCompanyParents(rows),
      upsertCompanyGame(companyGameRows),
    ])

    processed += rows.length

    if (processed % 10000 === 0) {
      console.log(
        `Processed ${processed.toLocaleString()} staged company relations`,
      )
    }
  }

  console.log(
    `Finished processing ${processed.toLocaleString()} staged company relations`,
  )
}

function mapCompanyToGame(
  rows: (typeof companyRelationsStaging.$inferSelect)[],
): CompanyGameInsert[] {
  return rows.flatMap((row) => {
    const mapGames = (ids: number[] | null, type: 'DEVELOPED' | 'PUBLISHED') =>
      (ids ?? []).map((gameId) => ({
        companyId: row.companyId,
        gameId,
        type,
      }))

    return [
      ...mapGames(row.developed, 'DEVELOPED'),
      ...mapGames(row.published, 'PUBLISHED'),
    ]
  })
}

async function updateCompanyParents(
  rows: (typeof companyRelationsStaging.$inferSelect)[],
) {
  const parentRows = rows.flatMap((row) =>
    row.parent == null
      ? []
      : [{ childrenId: row.companyId, parentId: row.parent }],
  )

  if (parentRows.length === 0) return

  const parentIds = [...new Set(parentRows.map((row) => row.parentId))]
  const existingParentIds = await getExistingIds(company, parentIds)

  const validRows = parentRows.filter((row) =>
    existingParentIds.has(row.parentId),
  )

  for (let i = 0; i < validRows.length; i += INSERT_BATCH_SIZE) {
    const batch = validRows.slice(i, i + INSERT_BATCH_SIZE)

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

async function upsertCompanyGame(rows: CompanyGameInsert[]) {
  if (rows.length === 0) return

  const uniqueRows = [
    ...new Map(
      rows.map((row) => [`${row.companyId}:${row.gameId}:${row.type}`, row]),
    ).values(),
  ]

  const companyIds = [...new Set(uniqueRows.map((row) => row.companyId))]
  const gameIds = [...new Set(uniqueRows.map((row) => row.gameId))]

  const [existingCompanyIds, existingGameIds] = await Promise.all([
    getExistingIds(company, companyIds),
    getExistingIds(game, gameIds),
  ])

  const validRows = uniqueRows.filter(
    (row) =>
      existingCompanyIds.has(row.companyId) && existingGameIds.has(row.gameId),
  )

  await insertInBatches(
    validRows,
    (batch) => db.insert(companyGame).values(batch).onConflictDoNothing(),
    INSERT_BATCH_SIZE,
  )
}

async function getExistingIds(
  table: typeof company | typeof game,
  ids: number[],
): Promise<Set<number>> {
  const existingIds = new Set<number>()

  for (let i = 0; i < ids.length; i += 1000) {
    const batch = ids.slice(i, i + 1000)

    const existing = await db
      .select({ id: table.igdbId })
      .from(table)
      .where(inArray(table.igdbId, batch))

    for (const row of existing) {
      existingIds.add(row.id)
    }
  }

  return existingIds
}

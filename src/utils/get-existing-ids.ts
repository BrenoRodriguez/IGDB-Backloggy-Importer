import type { company, game } from '@backloggy/database'
import { inArray } from 'drizzle-orm'
import { db } from '@/lib/db.js'

const BATCH_SIZE = 1000
const CONCURRENCY = 4

export async function getExistingIds(
  table: typeof company | typeof game,
  ids: number[],
): Promise<Set<number>> {
  const existingIds = new Set<number>()

  const batches = Array.from(
    { length: Math.ceil(ids.length / BATCH_SIZE) },
    (_, index) => ids.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
  )

  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const results = await Promise.all(
      batches
        .slice(i, i + CONCURRENCY)
        .map((batch) =>
          db
            .select({ id: table.igdbId })
            .from(table)
            .where(inArray(table.igdbId, batch)),
        ),
    )

    for (const rows of results) {
      for (const row of rows) {
        existingIds.add(row.id)
      }
    }
  }

  return existingIds
}

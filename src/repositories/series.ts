import { series } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.ts'

type RawSeries = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Series = typeof series.$inferInsert

export function mapSeries(rawSeries: RawSeries[]): Series[] {
  return rawSeries.map((rawItem) => {
    return {
      igdbId: rawItem.id,
      name: rawItem.name,
      slug: rawItem.slug,
      updatedAt: unixTimeStampToDate(rawItem.updated_at),
    }
  })
}

export async function upsertSeries(seriesInsertValues: Series[]) {
  if (seriesInsertValues.length === 0) return

  await db
    .insert(series)
    .values(seriesInsertValues)
    .onConflictDoUpdate({
      target: series.igdbId,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

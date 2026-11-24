import { sql } from 'drizzle-orm'
import { franchise } from '@/db/schema/igdb.js'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.js'

type RawFranchise = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Franchise = typeof franchise.$inferInsert

export function mapFranchise(rawFranchises: RawFranchise[]): Franchise[] {
  return rawFranchises.map(({ id, name, slug, updated_at }) => ({
    igdbId: id,
    name,
    slug,
    updatedAt: unixTimeStampToDate(updated_at),
  }))
}

export async function upsertFranchise(franchises: Franchise[]) {
  if (franchises.length === 0) return

  await db
    .insert(franchise)
    .values(franchises)
    .onConflictDoUpdate({
      target: franchise.igdbId,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

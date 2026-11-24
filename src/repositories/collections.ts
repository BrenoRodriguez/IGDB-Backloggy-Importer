import { sql } from 'drizzle-orm'
import { collection } from '@/db/schema/igdb.js'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.js'

type RawCollection = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Collection = typeof collection.$inferInsert

export function mapCollection(rawCollections: RawCollection[]): Collection[] {
  return rawCollections.map((rawCollection) => {
    return {
      igdbId: rawCollection.id,
      name: rawCollection.name,
      slug: rawCollection.slug,
      updatedAt: unixTimeStampToDate(rawCollection.updated_at),
    }
  })
}

export async function upsertCollection(collections: Collection[]) {
  if (collections.length === 0) return

  await db
    .insert(collection)
    .values(collections)
    .onConflictDoUpdate({
      target: collection.igdbId,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

import { sql } from '../lib/postgres'
import { unixTimeStampToDate } from '../utils'

type RawCollection = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Collection = {
  igdb_id: number
  name: string
  slug: string
  updated_at: Date | null
}

export function mapCollection(rawCollections: RawCollection[]): Collection[] {
  return rawCollections.map((rawCollection) => {
    return {
      igdb_id: rawCollection.id,
      name: rawCollection.name,
      slug: rawCollection.slug,
      updated_at: unixTimeStampToDate(rawCollection.updated_at),
    }
  })
}

export async function upsertCollection(collections: Collection[]) {
  if (collections.length === 0) return

  await sql`
    INSERT INTO collection ${sql(collections)}
    ON CONFLICT (igdb_id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      updated_at = EXCLUDED.updated_at
  `
}

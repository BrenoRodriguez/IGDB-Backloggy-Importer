import { sql } from '../lib/postgres'
import { unixTimeStampToDate } from '../utils'

type RawFranchise = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Franchise = {
  igdb_id: number
  name: string
  slug: string
  updated_at: Date | null
}

export function mapFranchise(rawFranchises: RawFranchise[]): Franchise[] {
  return rawFranchises.map((rawFranchise) => {
    return {
      igdb_id: rawFranchise.id,
      name: rawFranchise.name,
      slug: rawFranchise.slug,
      updated_at: unixTimeStampToDate(rawFranchise.updated_at),
    }
  })
}

export async function upsertFranchise(franchises: Franchise[]) {
  if (franchises.length === 0) return

  await sql`
    INSERT INTO franchise ${sql(franchises)}
    ON CONFLICT (igdb_id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      updated_at = EXCLUDED.updated_at
  `
}

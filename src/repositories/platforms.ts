import { sql } from '../lib/postgres'
import { unixTimeStampToDate } from '../utils'

type RawPlatform = {
  id: number
  abbreviation: string
  alternative_name: string
  name: string
  platform_logo: { id: number; url: string }
  platform_family: { id: number; name: string }
  slug: string
  updated_at: number
}

type Platform = {
  igdb_id: number
  name: string
  slug: string | null
  abbreviation: string | null
  alternative_name: string | null
  logo: string | null
  family: string | null
  updated_at: Date | null
}

export function mapPlatform(rawPlatforms: RawPlatform[]): Platform[] {
  return rawPlatforms.map((rawPlatform) => {
    return {
      igdb_id: rawPlatform.id,
      name: rawPlatform.name,
      slug: rawPlatform.slug ?? null,
      abbreviation: rawPlatform.abbreviation ?? null,
      alternative_name: rawPlatform.alternative_name ?? null,
      family: rawPlatform.platform_family?.name ?? null,
      logo: rawPlatform.platform_logo?.url ?? null,
      updated_at: unixTimeStampToDate(rawPlatform.updated_at),
    }
  })
}

export async function upsertPlatform(platforms: Platform[]) {
  if (platforms.length === 0) return

  await sql`
    INSERT INTO platform ${sql(platforms)}
    ON CONFLICT (igdb_id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      updated_at = EXCLUDED.updated_at,
      abbreviation = EXCLUDED.abbreviation,
      alternative_name = EXCLUDED.alternative_name,
      family = EXCLUDED.family,
      logo = EXCLUDED.logo
  `
}

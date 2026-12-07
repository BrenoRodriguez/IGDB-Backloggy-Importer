import { platform } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/index.js'

type RawPlatform = {
  id: number
  abbreviation?: string
  alternative_name?: string
  name: string
  platform_logo?: {
    id: number
    url: string
  }
  platform_family?: {
    id: number
    name: string
  }
  slug: string
  updated_at: number
}

type Platform = typeof platform.$inferInsert

export function mapPlatform(rawPlatforms: RawPlatform[]): Platform[] {
  return rawPlatforms.map((rawPlatform) => ({
    igdbId: rawPlatform.id,
    name: rawPlatform.name,
    slug: rawPlatform.slug,
    abbreviation: rawPlatform.abbreviation ?? null,
    alternativeName: rawPlatform.alternative_name ?? null,
    family: rawPlatform.platform_family?.name ?? null,
    logo: rawPlatform.platform_logo?.url ?? null,
    updatedAt: unixTimeStampToDate(rawPlatform.updated_at),
  }))
}

export async function upsertPlatform(platforms: Platform[]) {
  if (platforms.length === 0) return

  await db
    .insert(platform)
    .values(platforms)
    .onConflictDoUpdate({
      target: platform.igdbId,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        abbreviation: sql`excluded.abbreviation`,
        alternativeName: sql`excluded.alternative_name`,
        family: sql`excluded.family`,
        logo: sql`excluded.logo`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

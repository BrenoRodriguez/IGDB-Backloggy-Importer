import { theme } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.js'

type RawThemes = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type Theme = typeof theme.$inferInsert

export function mapTheme(rawThemes: RawThemes[]): Theme[] {
  return rawThemes.map(({ id, name, slug, updated_at }) => ({
    id,
    name,
    slug,
    updatedAt: unixTimeStampToDate(updated_at),
  }))
}

export async function upsertTheme(themes: Theme[]) {
  if (themes.length === 0) return

  await db
    .insert(theme)
    .values(themes)
    .onConflictDoUpdate({
      target: theme.id,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

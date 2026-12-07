import { type gameMode, playerPerspective } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.js'

type RawPlayerPerspectives = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type PlayerPerspective = typeof gameMode.$inferInsert

export function mapPlayerPerspective(
  rawPlayerPerspectives: RawPlayerPerspectives[],
): PlayerPerspective[] {
  return rawPlayerPerspectives.map(({ id, name, slug, updated_at }) => ({
    id,
    name,
    slug,
    updatedAt: unixTimeStampToDate(updated_at),
  }))
}

export async function upsertPlayerPerspective(
  playerPerspectives: PlayerPerspective[],
) {
  if (playerPerspectives.length === 0) return

  await db
    .insert(playerPerspective)
    .values(playerPerspectives)
    .onConflictDoUpdate({
      target: playerPerspective.id,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

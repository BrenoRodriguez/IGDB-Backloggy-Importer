import { gameMode } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { unixTimeStampToDate } from '../utils/type-conversion.js'

type RawGameModes = {
  id: number
  name: string
  slug: string
  updated_at: number
}

type GameMode = typeof gameMode.$inferInsert

export function mapGameMode(rawGameModes: RawGameModes[]): GameMode[] {
  return rawGameModes.map(({ id, name, slug, updated_at }) => ({
    id,
    name,
    slug,
    updatedAt: unixTimeStampToDate(updated_at),
  }))
}

export async function upsertGameMode(gameModes: GameMode[]) {
  if (gameModes.length === 0) return

  await db
    .insert(gameMode)
    .values(gameModes)
    .onConflictDoUpdate({
      target: gameMode.id,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

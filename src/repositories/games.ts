import { sql } from 'drizzle-orm'
import { game } from '@/db/schema/igdb.js'
import { db } from '@/lib/db.js'
import { GAME_STATUS, GAME_TYPES } from '../constants/index.js'
import {
  firstItemFromArray,
  normalizeObjectArrayToName,
  optionalUnixTimeStampToDate,
  unixTimeStampToDate,
} from '../utils/index.js'

type RawGame = {
  id: number
  cover?: {
    id: number
    url?: string
  }
  first_release_date?: number
  game_engines?: { id: number; name: string }[]
  genres?: { id: number; name: string }[]
  name: string
  slug: string
  storyline?: string
  summary?: string
  themes?: { id: number; name: string }[]
  updated_at: number
  url: string
  game_type: number
  game_status: number
}

type Game = typeof game.$inferInsert

export function mapGame(rawGames: RawGame[]): Game[] {
  return rawGames.map((rawGame) => ({
    igdbId: rawGame.id,
    cover: rawGame.cover?.url ?? null,
    releaseDate: optionalUnixTimeStampToDate(rawGame.first_release_date),
    engine: firstItemFromArray(rawGame.game_engines)?.name ?? null,
    genres: normalizeObjectArrayToName(rawGame.genres) ?? [],
    name: rawGame.name,
    slug: rawGame.slug,
    storyline: rawGame.storyline ?? null,
    summary: rawGame.summary ?? null,
    url: rawGame.url ?? null,
    type: GAME_TYPES.get(rawGame.game_type) ?? null,
    status: GAME_STATUS.get(rawGame.game_status) ?? null,
    themes: normalizeObjectArrayToName(rawGame.themes) ?? [],
    updatedAt: optionalUnixTimeStampToDate(rawGame.updated_at),
  }))
}

export async function upsertGame(games: Game[]) {
  if (games.length === 0) return

  await db
    .insert(game)
    .values(games)
    .onConflictDoUpdate({
      target: game.igdbId,
      set: {
        name: sql`excluded.name`,
        slug: sql`excluded.slug`,
        cover: sql`excluded.cover`,
        releaseDate: sql`excluded.release_date`,
        engine: sql`excluded.engine`,
        genres: sql`excluded.genres`,
        storyline: sql`excluded.storyline`,
        summary: sql`excluded.summary`,
        url: sql`excluded.url`,
        type: sql`excluded.type`,
        status: sql`excluded.status`,
        themes: sql`excluded.themes`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

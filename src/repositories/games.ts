import { GAME_STATUS, GAME_TYPES } from '../constants'
import { sql } from '../lib/postgres'
import {
  firstItemFromArray,
  normalizeObjectArrayToName,
  unixTimeStampToDate,
} from '../utils'

type RawGames = {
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

type Game = {
  igdb_id: number
  cover: string | null
  release_date: Date | null
  engine: string | null
  genres: string[] | null
  name: string
  slug: string
  storyline: string | null
  summary: string | null
  url: string | null
  type: string | null
  status: string | null
  themes: string[] | null
  updated_at: Date | null
}

export function mapGame(rawGames: RawGames[]): Game[] {
  return rawGames.map((rawGame) => {
    return {
      igdb_id: rawGame.id,
      cover: rawGame.cover?.url ?? null,
      release_date: unixTimeStampToDate(rawGame.first_release_date),
      engine: firstItemFromArray(rawGame.game_engines)?.name ?? null,
      genres: normalizeObjectArrayToName(rawGame.genres) ?? null,
      name: rawGame.name,
      slug: rawGame.slug,
      storyline: rawGame.storyline ?? null,
      summary: rawGame.summary ?? null,
      url: rawGame.url ?? null,
      type: GAME_TYPES.get(rawGame.game_type) ?? null,
      status: GAME_STATUS.get(rawGame.game_status) ?? null,
      themes: normalizeObjectArrayToName(rawGame.themes) ?? null,
      updated_at: unixTimeStampToDate(rawGame.updated_at),
    }
  })
}

export async function upsertGame(games: Game[]) {
  if (games.length === 0) return

  await sql`
    INSERT INTO game ${sql(games)}
    ON CONFLICT (igdb_id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      cover = EXCLUDED.cover,
      release_date = EXCLUDED.release_date,
      engine = EXCLUDED.engine,
      genres = EXCLUDED.genres,
      storyline = EXCLUDED.storyline,
      summary = EXCLUDED.summary,
      url = EXCLUDED.url,
      type = EXCLUDED.type,
      status = EXCLUDED.status,
      themes = EXCLUDED.themes,
      updated_at = EXCLUDED.updated_at
  `
}

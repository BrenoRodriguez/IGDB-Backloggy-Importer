import { game } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import { GAME_STATUS, GAME_TYPES } from '../constants/index.js'
import {
  filterMediaPerDimensions,
  firstItemFromArray,
  normalizeObjectArrayToName,
  optionalUnixTimeStampToDate,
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
  updated_at: number
  url: string
  game_type: number
  game_status: number
  artworks?: {
    id: number
    url: string
    artwork_type: number
    width: number
    height: number
  }[]
  screenshots?: {
    id: number
    url: string
    width: number
    height: number
  }[]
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
    banner: getArtworkURL(rawGame.artworks, rawGame.screenshots),
    updatedAt: optionalUnixTimeStampToDate(rawGame.updated_at),
  }))
}

function getArtworkURL(
  artworks: RawGame['artworks'],
  screenshots: RawGame['screenshots'],
) {
  const filteredArtworks = artworks?.filter(
    (artwork) => artwork.artwork_type === 1,
  )

  const landscapeArtworks = filterMediaPerDimensions(filteredArtworks ?? [])
  const artworkURL = landscapeArtworks[0]?.url

  if (artworkURL) return `https:${artworkURL}`

  return getDefaultScreenshotBanner(screenshots)
}

function getDefaultScreenshotBanner(screenshots: RawGame['screenshots']) {
  const landscapeScreenshots = filterMediaPerDimensions(screenshots ?? [])
  const screenshotURL = landscapeScreenshots[0]?.url

  return screenshotURL ? `https:${screenshotURL}` : null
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
        banner: sql`excluded.banner`,
        releaseDate: sql`excluded.release_date`,
        engine: sql`excluded.engine`,
        genres: sql`excluded.genres`,
        storyline: sql`excluded.storyline`,
        summary: sql`excluded.summary`,
        url: sql`excluded.url`,
        type: sql`excluded.type`,
        status: sql`excluded.status`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

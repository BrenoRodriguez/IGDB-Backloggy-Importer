import { gameRelationsStaging } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import {
  filterArtworkByType,
  filterOtherVideos,
  filterVideosPerName,
} from '@/utils/filters.ts'
import { insertInBatches } from '@/utils/insert-batch.js'
import { LANGUAGES } from '../constants/maps.js'
import { db } from '../lib/db.js'

type RawGameRelations = {
  id: number
  version_parent?: number
  remakes?: number[]
  remasters?: number[]
  ports?: number[]
  dlcs?: number[]
  expansions?: number[]
  bundles?: number[]
  standalone_expansions?: number[]
  expanded_games?: number[]
  series?: number[]
  player_perspectives?: number[]
  franchises?: number[]
  platforms?: number[]
  themes?: number[]
  game_modes?: number[]
  language_support?: { id: number; language: number }[]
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
  videos?: {
    id: number
    video_id: string
    name?: string
  }[]
}

type GameRelationsStagingInsert = typeof gameRelationsStaging.$inferInsert

const GAME_RELATION_FIELDS = [
  { field: 'remakes', relationType: 'REMAKE' },
  { field: 'remasters', relationType: 'REMASTER' },
  { field: 'ports', relationType: 'PORT' },
  { field: 'dlcs', relationType: 'DLC' },
  { field: 'expansions', relationType: 'EXPANSION' },
  { field: 'standalone_expansions', relationType: 'EXPANSION' },
  { field: 'bundles', relationType: 'BUNDLE' },
  { field: 'expanded_games', relationType: 'EXPANDED_VERSION' },
] as const

async function insertGameGameFromStaging() {
  await Promise.all(
    GAME_RELATION_FIELDS.map(({ field, relationType }) =>
      db.execute(sql`
        INSERT INTO game_game (
          base_game_id,
          related_game_id,
          relation_type
        )
        SELECT
          staging.game_id,
          related.id,
          ${relationType}::"GameRelationType"
        FROM game_relations_staging AS staging
        CROSS JOIN LATERAL unnest(staging.${sql.raw(field)}) AS related(id)
        INNER JOIN game AS base
          ON base.igdb_id = staging.game_id
        INNER JOIN game AS target
          ON target.igdb_id = related.id
        ON CONFLICT DO NOTHING
      `),
    ),
  )
}

async function insertEditionsFromStaging() {
  await db.execute(sql`
    INSERT INTO game_game (
      base_game_id,
      related_game_id,
      relation_type
    )
    SELECT
      staging.version_parent,
      staging.game_id,
      'EDITION'::"GameRelationType"
    FROM game_relations_staging AS staging
    INNER JOIN game AS base
      ON base.igdb_id = staging.version_parent
    INNER JOIN game AS edition
      ON edition.igdb_id = staging.game_id
    WHERE staging.version_parent IS NOT NULL
    ON CONFLICT DO NOTHING
  `)
}

export const MEDIA_GAME_FIELD = [
  { field: 'trailers', mediaType: 'TRAILER' },
  { field: 'teasers', mediaType: 'TEASER' },
  { field: 'gameplay_videos', mediaType: 'GAMEPLAY_VIDEO' },
  { field: 'other_videos', mediaType: 'OTHER_VIDEO' },
  { field: 'screenshots', mediaType: 'SCREENSHOT' },
  { field: 'artworks', mediaType: 'ARTWORK' },
  { field: 'key_arts', mediaType: 'KEY_ART' },
  { field: 'concept_arts', mediaType: 'CONCEPT_ART' },
  { field: 'game_logos', mediaType: 'GAME_LOGO' },
  { field: 'covers', mediaType: 'COVER' },
  { field: 'square_covers', mediaType: 'SQUARE_COVER' },
  { field: 'infographics', mediaType: 'INFOGRAPHIC' },
  { field: 'icons', mediaType: 'ICON' },
]

async function insertMediaGameFromStaging() {
  await Promise.all(
    MEDIA_GAME_FIELD.map(({ field, mediaType }) =>
      db.execute(sql`
        INSERT INTO game_media (
          game_igdb_id,
          type,
          url
        )
        SELECT
          staging.game_id,
          ${mediaType}::"MediaType",
          media.url
        FROM game_relations_staging AS staging
        CROSS JOIN LATERAL unnest(staging.${sql.raw(field)}) AS media(url)
        ON CONFLICT DO NOTHING
      `),
    ),
  )
}

async function insertOtherGameRelationsFromStaging() {
  const languageValues = sql.join(
    [...LANGUAGES].map(([id, name]) => sql`(${id}::integer, ${name}::text)`),
    sql`, `,
  )

  await Promise.all([
    db.execute(sql`
      INSERT INTO language_support (game_id, language)
      SELECT DISTINCT
        staging.game_id,
        languages.name
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.languages) AS language_ids(id)
      INNER JOIN (VALUES ${languageValues}) AS languages(id, name)
        ON languages.id = language_ids.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),

    db.execute(sql`
      INSERT INTO franchise_game (franchise_id, game_id)
      SELECT DISTINCT
        relation.id,
        staging.game_id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.franchises) AS relation(id)
      INNER JOIN franchise AS target
        ON target.igdb_id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),

    db.execute(sql`
      INSERT INTO platform_game (game_id, platform_id)
      SELECT DISTINCT
        staging.game_id,
        relation.id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.platforms) AS relation(id)
      INNER JOIN platform AS target
        ON target.igdb_id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),

    db.execute(sql`
      INSERT INTO series_game (series_id, game_id)
      SELECT DISTINCT
        relation.id,
        staging.game_id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.series) AS relation(id)
      INNER JOIN series AS target
        ON target.igdb_id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO theme_game (theme_id, game_id)
      SELECT DISTINCT
        relation.id,
        staging.game_id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.themes) AS relation(id)
      INNER JOIN theme AS target
        ON target.id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO game_mode_game (game_mode_id, game_id)
      SELECT DISTINCT
        relation.id,
        staging.game_id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.game_modes) AS relation(id)
      INNER JOIN game_Mode AS target
        ON target.id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),
    db.execute(sql`
      INSERT INTO player_perspective_game (player_perspective_id, game_id)
      SELECT DISTINCT
        relation.id,
        staging.game_id
      FROM game_relations_staging AS staging
      CROSS JOIN LATERAL unnest(staging.player_perspectives) AS relation(id)
      INNER JOIN player_perspective AS target
        ON target.id = relation.id
      INNER JOIN game AS base
        ON base.igdb_id = staging.game_id
      ON CONFLICT DO NOTHING
    `),
  ])
}

export function mapGameRelationsToStaging(
  rawGames: RawGameRelations[],
): GameRelationsStagingInsert[] {
  return rawGames.map((rawGame) => ({
    gameId: rawGame.id,

    remakes: rawGame.remakes ?? null,
    remasters: rawGame.remasters ?? null,
    ports: rawGame.ports ?? null,
    dlcs: rawGame.dlcs ?? null,
    expansions: rawGame.expansions ?? null,
    standaloneExpansions: rawGame.standalone_expansions ?? null,
    bundles: rawGame.bundles ?? null,
    expandedGames: rawGame.expanded_games ?? null,
    versionParent: rawGame.version_parent ?? null,
    series: rawGame.series ?? null,
    franchises: rawGame.franchises ?? null,
    platforms: rawGame.platforms ?? null,
    themes: rawGame.themes ?? [],
    gameModes: rawGame.game_modes ?? [],
    playerPerspectives: rawGame.player_perspectives ?? [],
    artworks: filterArtworkByType(rawGame.artworks ?? [], [1, 16]),
    keyArts: filterArtworkByType(rawGame.artworks ?? [], [2, 3]),
    conceptArts: filterArtworkByType(rawGame.artworks ?? [], [4]),
    gameLogos: filterArtworkByType(rawGame.artworks ?? [], [5, 6, 7, 14]),
    covers: filterArtworkByType(rawGame.artworks ?? [], [8, 9, 10]),
    squareCovers: filterArtworkByType(rawGame.artworks ?? [], [11]),
    infographics: filterArtworkByType(rawGame.artworks ?? [], [12]),
    icons: filterArtworkByType(rawGame.artworks ?? [], [13, 15]),
    screenshots: rawGame.screenshots?.map((screenshot) => screenshot.url),
    trailers: filterVideosPerName(rawGame.videos, 'trailer'),
    teasers: filterVideosPerName(rawGame.videos, 'teaser'),
    gameplayVideos: filterVideosPerName(rawGame.videos, 'gameplay video'),
    otherVideos: filterOtherVideos(rawGame.videos),
    languages: rawGame.language_support
      ? [...new Set(rawGame.language_support.map(({ language }) => language))]
      : null,
  }))
}

export async function stageGameRelations(rows: GameRelationsStagingInsert[]) {
  await insertInBatches(rows, (batch) =>
    db
      .insert(gameRelationsStaging)
      .values(batch)
      .onConflictDoUpdate({
        target: gameRelationsStaging.gameId,
        set: {
          remakes: sql`excluded.remakes`,
          remasters: sql`excluded.remasters`,
          ports: sql`excluded.ports`,
          dlcs: sql`excluded.dlcs`,
          expansions: sql`excluded.expansions`,
          standaloneExpansions: sql`excluded.standalone_expansions`,
          bundles: sql`excluded.bundles`,
          expandedGames: sql`excluded.expanded_games`,
          series: sql`excluded.series`,
          franchises: sql`excluded.franchises`,
          platforms: sql`excluded.platforms`,
          languages: sql`excluded.languages`,
          versionParent: sql`excluded.version_parent`,
          themes: sql`excluded.themes`,
          gameModes: sql`excluded.game_modes`,
          playerPerspectives: sql`excluded.player_perspectives`,
          artworks: sql`excluded.artworks`,
          keyArts: sql`excluded.key_arts`,
          conceptArts: sql`excluded.concept_arts`,
          gameLogos: sql`excluded.game_logos`,
          covers: sql`excluded.covers`,
          squareCovers: sql`excluded.square_covers`,
          infographics: sql`excluded.infographics`,
          icons: sql`excluded.icons`,
          screenshots: sql`excluded.screenshots`,
          trailers: sql`excluded.trailers`,
          teasers: sql`excluded.teasers`,
          gameplayVideos: sql`excluded.gameplay_videos`,
          otherVideos: sql`excluded.other_videos`,
        },
      }),
  )
}

export async function processGameRelationsStaging() {
  const start = performance.now()

  const gameGameStart = performance.now()
  await Promise.all([insertGameGameFromStaging(), insertEditionsFromStaging()])

  console.log(
    `Game-game insertion: ${(
      (performance.now() - gameGameStart) / 1000
    ).toFixed(2)}s`,
  )

  const otherRelationsStart = performance.now()
  await insertMediaGameFromStaging()
  await insertOtherGameRelationsFromStaging()

  console.log(
    `Other relations insertion: ${(
      (performance.now() - otherRelationsStart) / 1000
    ).toFixed(2)}s`,
  )

  console.log(
    `Finished processing game relations in ${(
      (performance.now() - start) / 1000
    ).toFixed(2)}s`,
  )
}

/*
    themes: normalizeObjectArrayToName(rawGame.themes) ?? [], 
*/

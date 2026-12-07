import {
  mapCompanyRelationsToStaging,
  stageCompanyRelations,
} from '@/repositories/company-relations.js'
import { mapGameMode, upsertGameMode } from '@/repositories/game-modes.ts'
import {
  mapGameRelationsToStaging,
  stageGameRelations,
} from '@/repositories/game-relations.js'
import {
  mapPlayerPerspective,
  upsertPlayerPerspective,
} from '@/repositories/player-perspectives.ts'
import { mapTheme, upsertTheme } from '@/repositories/themes.ts'
import { mapCompany, upsertCompany } from '../repositories/companies.js'
import { mapFranchise, upsertFranchise } from '../repositories/franchises.js'
import { mapGame, upsertGame } from '../repositories/games.js'
import { mapPlatform, upsertPlatform } from '../repositories/platforms.js'
import { mapSeries, upsertSeries } from '../repositories/series.ts'

export type EntitySyncKey =
  | 'game'
  | 'franchise'
  | 'collection'
  | 'company'
  | 'platform'
  | 'theme'
  | 'gameRelation'
  | 'platformRelation'
  | 'companyRelation'
  | 'gameMode'
  | 'playerPerspective'
export type EntityRegistry<TRaw = any, TMapped = any, TRelation = any> = {
  key: EntitySyncKey
  endpoint: string
  fields: string[]
  mapper: (raw: TRaw) => TMapped
  upserter: (raw: TMapped) => Promise<void>
  relationMapper?: (raw: TRaw[]) => TRelation
  relationStager?: (relations: TRelation) => Promise<void>
}

export const entityRegistry: EntityRegistry[] = [
  {
    key: 'game',
    endpoint: 'games',
    fields: [
      'id',
      'name',
      'url',
      'cover.url',
      'themes',
      'game_modes',
      'player_perspectives',
      'genres.name',
      'first_release_date',
      'game_engines.name',
      'game_status',
      'game_type',
      'storyline',
      'slug',
      'updated_at',
      'summary',
      'artworks.artwork_type',
      'artworks.url',
      'artworks.width',
      'artworks.height',
      'screenshots.url',
      'screenshots.width',
      'screenshots.height',
      // Relations
      'remakes',
      'remasters',
      'ports',
      'dlcs',
      'expansions',
      'bundles',
      'standalone_expansions',
      'expanded_games',
      'collections',
      'franchises',
      'platforms',
      'version_parent',
      'videos.video_id',
      'videos.name',
    ],
    mapper: mapGame,
    upserter: upsertGame,
    relationMapper: mapGameRelationsToStaging,
    relationStager: stageGameRelations,
  },
  {
    key: 'franchise',
    endpoint: 'franchises',
    fields: ['id', 'name', 'slug', 'updated_at'],
    mapper: mapFranchise,
    upserter: upsertFranchise,
  },
  {
    key: 'collection',
    endpoint: 'collections',
    fields: ['id', 'name', 'slug', 'updated_at'],
    mapper: mapSeries,
    upserter: upsertSeries,
  },
  {
    key: 'company',
    endpoint: 'companies',
    fields: [
      'id',
      'name',
      'slug',
      'country',
      'description',
      'start_date',
      'url',
      'status',
      'logo.url',
      'updated_at',
      //Relations
      'parent',
      'published',
      'developed',
    ],
    mapper: mapCompany,
    upserter: upsertCompany,
    relationMapper: mapCompanyRelationsToStaging,
    relationStager: stageCompanyRelations,
  },
  {
    key: 'platform',
    endpoint: 'platforms',
    fields: [
      'id',
      'slug',
      'abbreviation',
      'alternative_name',
      'name',
      'platform_logo.url',
      'platform_family.name',
      'updated_at',
    ],
    mapper: mapPlatform,
    upserter: upsertPlatform,
  },
  {
    key: 'theme',
    endpoint: 'themes',
    fields: ['id', 'slug', 'name', 'updated_at'],
    mapper: mapTheme,
    upserter: upsertTheme,
  },
  {
    key: 'gameMode',
    endpoint: 'game_modes',
    fields: ['id', 'slug', 'name', 'updated_at'],
    mapper: mapGameMode,
    upserter: upsertGameMode,
  },
  {
    key: 'playerPerspective',
    endpoint: 'player_perspectives',
    fields: ['id', 'slug', 'name', 'updated_at'],
    mapper: mapPlayerPerspective,
    upserter: upsertPlayerPerspective,
  },
]

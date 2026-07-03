import { mapCollection, upsertCollection } from '../repositories/collections'
import { mapCompany, upsertCompany } from '../repositories/companies'
import {
  mapCompanyRelations,
  upsertCompanyRelations,
} from '../repositories/company-relations'
import { mapFranchise, upsertFranchise } from '../repositories/franchises'
import {
  mapGameRelations,
  upsertGameRelations,
} from '../repositories/game-relations'
import { mapGame, upsertGame } from '../repositories/games'
import { mapPlatform, upsertPlatform } from '../repositories/platforms'

export type EntitySyncKey =
  | 'game'
  | 'franchise'
  | 'collection'
  | 'company'
  | 'platform'
  | 'gameRelation'
  | 'platformRelation'
  | 'companyRelation'

export type EntityConfig<TRaw = any, TMapped = any> = {
  key: EntitySyncKey
  endpoint: string
  fields: string[]
  mapper: (raw: TRaw) => TMapped
  upserter: (raw: TMapped) => Promise<void>
}

/*
 */

export const entityRegistry: EntityConfig[] = [
  {
    key: 'game',
    endpoint: 'games',
    fields: [
      'id',
      'name',
      'url',
      'cover.url',
      'themes.name',
      'genres.name',
      'first_release_date',
      'game_engines.name',
      'game_status',
      'game_type',
      'storyline',
      'slug',
      'updated_at',
      'summary',
    ],
    mapper: mapGame,
    upserter: upsertGame,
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
    mapper: mapCollection,
    upserter: upsertCollection,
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
    ],
    mapper: mapCompany,
    upserter: upsertCompany,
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
    key: 'gameRelation',
    endpoint: 'games',
    fields: [
      'id',
      'remakes',
      'remasters',
      'ports',
      'dlcs',
      'expansions',
      'bundles',
      'similar_games',
      'standalone_expansions',
      'expanded_games',
      'collections',
      'franchises',
      'platforms',
    ],
    mapper: mapGameRelations,
    upserter: upsertGameRelations,
  },
  {
    key: 'companyRelation',
    endpoint: 'companies',
    fields: ['id', 'parent', 'published', 'developed'],
    mapper: mapCompanyRelations,
    upserter: upsertCompanyRelations,
  },
]

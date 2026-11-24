import {
  foreignKey,
  index,
  integer,
  pgTable,
  serial,
  unique,
} from 'drizzle-orm/pg-core'
import {
  companyGameRelationType,
  gameRelationType,
} from '../enums/igdb-junction-tables.js'
import { collection, company, franchise, game, platform } from './igdb.js'

export const gameGame = pgTable(
  'game_game',
  {
    id: serial().primaryKey(),
    baseGameId: integer('base_game_id').notNull(),
    relatedGameId: integer('related_game_id').notNull(),
    relationType: gameRelationType('relation_type').notNull(),
  },
  ({ baseGameId, relatedGameId, relationType }) => [
    foreignKey({
      columns: [baseGameId],
      foreignColumns: [game.igdbId],
      name: 'game_game_base_game_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [relatedGameId],
      foreignColumns: [game.igdbId],
      name: 'game_game_related_game_id_fkey',
    }).onDelete('cascade'),
    unique('game_game_base_game_id_related_game_id_relation_type_key').on(
      baseGameId,
      relatedGameId,
      relationType,
    ),
    index('game_game_base_game_id_idx').on(baseGameId),
    index('game_game_related_game_id_idx').on(relatedGameId),
  ],
)

export const franchiseGame = pgTable(
  'franchise_game',
  {
    id: serial().primaryKey(),
    franchiseId: integer('franchise_id').notNull(),
    gameId: integer('game_id').notNull(),
  },
  ({ franchiseId, gameId }) => [
    foreignKey({
      columns: [franchiseId],
      foreignColumns: [franchise.igdbId],
      name: 'franchise_game_franchise_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [gameId],
      foreignColumns: [game.igdbId],
      name: 'franchise_game_game_id_fkey',
    }).onDelete('cascade'),
    unique('franchise_game_franchise_id_game_id_key').on(franchiseId, gameId),
    index('franchise_game_game_id_idx').on(gameId),
  ],
)

export const companyGame = pgTable(
  'company_game',
  {
    id: serial().primaryKey(),
    companyId: integer('company_id').notNull(),
    gameId: integer('game_id').notNull(),
    type: companyGameRelationType().notNull(),
  },
  ({ companyId, gameId, type }) => [
    foreignKey({
      columns: [companyId],
      foreignColumns: [company.igdbId],
      name: 'company_game_company_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [gameId],
      foreignColumns: [game.igdbId],
      name: 'company_game_game_id_fkey',
    }).onDelete('cascade'),
    unique('company_game_company_id_game_id_type_key').on(
      companyId,
      gameId,
      type,
    ),
    index('company_game_game_id_idx').on(gameId),
  ],
)

export const platformGame = pgTable(
  'platform_game',
  {
    id: serial().primaryKey(),
    gameId: integer('game_id').notNull(),
    platformId: integer('platform_id').notNull(),
  },
  ({ platformId, gameId }) => [
    foreignKey({
      columns: [platformId],
      foreignColumns: [platform.igdbId],
      name: 'platform_game_platform_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [gameId],
      foreignColumns: [game.igdbId],
      name: 'platform_game_game_id_fkey',
    }).onDelete('cascade'),
    unique('platform_game_game_id_platform_id_key').on(gameId, platformId),
    index('platform_game_platform_id_idx').on(platformId),
  ],
)

export const collectionGame = pgTable(
  'collection_game',
  {
    id: serial().primaryKey(),
    collectionId: integer('collection_id').notNull(),
    gameId: integer('game_id').notNull(),
  },
  ({ collectionId, gameId }) => [
    foreignKey({
      columns: [collectionId],
      foreignColumns: [collection.igdbId],
      name: 'collection_game_collection_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [gameId],
      foreignColumns: [game.igdbId],
      name: 'collection_game_game_id_fkey',
    }).onDelete('cascade'),
    unique('collection_game_collection_id_game_id_key').on(
      collectionId,
      gameId,
    ),
    index('collection_game_game_id_idx').on(gameId),
  ],
)

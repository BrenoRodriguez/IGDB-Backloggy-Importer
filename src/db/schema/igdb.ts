import {
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  snakeCase,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { companyType, gameStatus, gameType } from '../enums/igdb.js'

export const franchise = snakeCase.table('franchise', {
  igdbId: integer('igdb_id').primaryKey(),
  name: text().notNull(),
  slug: text().notNull(),
  updatedAt: timestamp('updated_at', { mode: 'date' }).notNull(),
})

export const collection = snakeCase.table('collection', {
  igdbId: integer('igdb_id').primaryKey(),
  name: text().notNull(),
  slug: text().notNull(),
  updatedAt: timestamp('updated_at', { mode: 'date' }).notNull(),
})

export const company = snakeCase.table(
  'company',
  {
    igdbId: integer('igdb_id').primaryKey(),
    parentId: integer('parent_id'),
    name: text().notNull(),
    slug: text().notNull(),
    country: text(),
    description: text(),
    foundingDate: timestamp('founding_date', { mode: 'date' }),
    url: text(),
    status: companyType(),
    logo: text('logo'),
    updatedAt: timestamp('updated_at', { mode: 'date' }),
  },
  (table) => [
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.igdbId],
      name: 'company_parent_id_foreign_key',
    }),
  ],
)

export const platform = pgTable('platform', {
  igdbId: integer('igdb_id').primaryKey(),
  name: text().notNull(),
  slug: text().notNull(),
  abbreviation: text(),
  alternativeName: text('alternative_name'),
  logo: text(),
  family: text(),
  updatedAt: timestamp('updated_at', { mode: 'date' }).notNull(),
})

export const game = pgTable(
  'game',
  {
    igdbId: integer('igdb_id').primaryKey(),
    name: text().notNull(),
    url: text().notNull(),
    cover: text(),
    banner: text(),
    storyline: text(),
    summary: text(),
    slug: text().notNull(),
    themes: text().array().notNull(),
    genres: text().array().notNull(),
    releaseDate: timestamp('release_date', { mode: 'date' }),
    engine: text(),
    status: gameStatus(),
    type: gameType(),
    updatedAt: timestamp('updated_at', { mode: 'date' }),
  },
  (table) => [uniqueIndex('game_slug_key').on(table.slug)],
)

export const languageSupport = pgTable(
  'language_support',
  {
    gameId: integer('game_id').notNull(),
    language: text().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.gameId, table.language],
      name: 'language_support_pkey',
    }),
    foreignKey({
      columns: [table.gameId],
      foreignColumns: [game.igdbId],
      name: 'language_support_game_id_fkey',
    }).onDelete('cascade'),
  ],
)

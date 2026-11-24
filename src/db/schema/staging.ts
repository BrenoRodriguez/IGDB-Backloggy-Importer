import { integer, pgTable, text } from 'drizzle-orm/pg-core'

export const gameRelationsStaging = pgTable('game_relations_staging', {
  gameId: integer().primaryKey(),

  remakes: integer().array(),
  remasters: integer().array(),
  ports: integer().array(),
  dlcs: integer().array(),
  expansions: integer().array(),
  standaloneExpansions: integer().array(),
  bundles: integer().array(),
  similarGames: integer().array(),
  expandedGames: integer().array(),

  franchises: integer().array(),
  platforms: integer().array(),
  collections: integer().array(),

  languages: text().array(),
})

export const companyRelationsStaging = pgTable('company_relations_staging', {
  companyId: integer().primaryKey(),
  parent: integer(),

  published: integer().array(),
  developed: integer().array(),
})

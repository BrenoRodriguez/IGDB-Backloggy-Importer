import {
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import {
  backlogCompletionStatus,
  backlogEntryStatus,
  priorityLevel,
} from '../enums/backlog-entry.js'
import { tagSlot } from '../enums/settings.js'
import { user } from './auth.js'
import { game, platform } from './igdb.js'
import { genre, settings } from './settings.js'

export const backlogEntry = pgTable(
  'backlog_entry',
  {
    id: serial().primaryKey(),
    userId: text('user_id').notNull(),
    gameIGDBId: integer('game_igdb_id').notNull(),
    platformId: integer('platform_id'),
    priorityId: integer('priority_id'),
    sortOrder: integer('sort_order'),
    customCover: text('custom_cover'),
    customName: text('custom_name'),
    status: backlogEntryStatus().notNull(),
    completionStatus: backlogCompletionStatus('completion_status').notNull(),
    playtimeMinutes: integer('playtime_minutes'),
    completionTime: integer('completion_time'),
    startDate: timestamp('start_date', { mode: 'date' }),
    endDate: timestamp('end_date', { mode: 'date' }),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  ({ userId, gameIGDBId, platformId, priorityId }) => [
    foreignKey({
      columns: [userId],
      foreignColumns: [user.id],
      name: 'backlog_entry_user_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [gameIGDBId],
      foreignColumns: [game.igdbId],
      name: 'backlog_entry_game_igdb_id_fkey',
    }),
    foreignKey({
      columns: [platformId],
      foreignColumns: [platform.igdbId],
      name: 'backlog_entry_platform_id_fkey',
    }),
    foreignKey({
      columns: [priorityId],
      foreignColumns: [priority.id],
      name: 'backlog_entry_priority_id_fkey',
    }),
    unique('backlog_entry_game_igdb_id_user_id_key').on(gameIGDBId, userId),
  ],
)

export const priority = pgTable(
  'priority',
  {
    id: serial().primaryKey(),
    userId: text('user_id').notNull(),
    label: text().notNull(),
    level: priorityLevel().notNull(),
  },
  ({ userId, level }) => [
    foreignKey({
      columns: [userId],
      foreignColumns: [settings.userId],
      name: 'priority_user_id_fkey',
    }).onDelete('cascade'),
    unique('priority_user_id_level_key').on(userId, level),
  ],
)

export const customTag = pgTable(
  'custom_tag',
  {
    id: serial().primaryKey(),
    entryId: integer('entry_id').notNull(),
    slot: tagSlot().notNull(),
    value: text().notNull(),
  },
  ({ entryId, slot }) => [
    foreignKey({
      columns: [entryId],
      foreignColumns: [backlogEntry.id],
      name: 'custom_tag_entry_id_fkey',
    }).onDelete('cascade'),
    unique('custom_tag_slot_entry_id_key').on(slot, entryId),
  ],
)

export const backlogEntryGenre = pgTable(
  'backlog_entry_genre',
  {
    backlogEntryId: integer('backlog_entry_id').notNull(),
    genreId: integer('genre_id').notNull(),
  },
  ({ backlogEntryId, genreId }) => [
    primaryKey({ columns: [backlogEntryId, genreId] }),
    foreignKey({
      columns: [backlogEntryId],
      foreignColumns: [backlogEntry.id],
      name: 'backlog_entry_genre_backlog_entry_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [genreId],
      foreignColumns: [genre.id],
      name: 'backlog_entry_genre_genre_id_fkey',
    }).onDelete('cascade'),
    index('backlog_entry_genre_genre_id_idx').on(genreId),
  ],
)

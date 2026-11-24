import {
  boolean,
  foreignKey,
  pgTable,
  serial,
  text,
  unique,
} from 'drizzle-orm/pg-core'
import { tagSlot, tagType } from '../enums/settings.js'
import { user } from './auth.js'

export const settings = pgTable(
  'settings',
  {
    userId: text('user_id').primaryKey(),
  },
  ({ userId }) => [
    foreignKey({
      columns: [userId],
      foreignColumns: [user.id],
      name: 'settings_user_id_fkey',
    }).onDelete('cascade'),
  ],
)

export const tagSettings = pgTable(
  'tag_settings',
  {
    id: serial().primaryKey(),
    userId: text('user_id').notNull(),
    active: boolean().notNull().default(false),
    type: tagType().notNull().default('TEXT'),
    label: text().notNull(),
    slot: tagSlot().notNull(),
    presets: text().array().notNull().default([]),
  },
  ({ userId, slot }) => [
    foreignKey({
      columns: [userId],
      foreignColumns: [settings.userId],
      name: 'tag_settings_user_id_fkey',
    }).onDelete('cascade'),
    unique('tag_settings_user_id_slot_key').on(userId, slot),
  ],
)

export const genre = pgTable(
  'genre',
  {
    id: serial().primaryKey(),
    userId: text('user_id').notNull(),
    name: text().notNull(),
  },
  ({ userId, name }) => [
    foreignKey({
      columns: [userId],
      foreignColumns: [settings.userId],
      name: 'genre_user_id_fkey',
    }).onDelete('cascade'),
    unique('genre_user_id_name_key').on(userId, name),
  ],
)

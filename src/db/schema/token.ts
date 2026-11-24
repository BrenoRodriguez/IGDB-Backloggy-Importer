import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const token = pgTable('token', {
  provider: text().primaryKey(),
  token: text().notNull(),
  expiresAt: timestamp('expires_at', { mode: 'date' }),
})

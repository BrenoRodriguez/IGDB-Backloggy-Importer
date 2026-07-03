import { sql } from '../lib/postgres'

type AllowedTables =
  | 'game_game'
  | 'language_support'
  | 'franchise_game'
  | 'platform_game'
  | 'company_game'
  | 'collection_game'

const BATCH_SIZE = 1000

export async function batchInsertRelations(
  table: AllowedTables,
  rows: Record<string, any>[],
  conflict: string,
) {
  if (rows.length === 0) return

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE)
    await sql`
      INSERT INTO ${sql(table)} ${sql(batch)}
      ON CONFLICT ${sql.unsafe(conflict)} DO NOTHING
    `
  }
}

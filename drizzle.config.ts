import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  out: './drizzle',
  dialect: 'postgresql',
  schema: [
    './src/db/schema/auth.ts',
    './src/db/schema/backlog-entry.ts',
    './src/db/schema/igdb.ts',
    './src/db/schema/igdb-junction-tables.ts',
    './src/db/schema/staging.ts',
    './src/db/schema/token.ts',
    './src/db/schema/settings.ts',
    './src/db/enums/backlog-entry.ts',
    './src/db/enums/igdb-junction-tables.ts',
    './src/db/enums/igdb.ts',
    './src/db/enums/settings.ts',
  ],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})

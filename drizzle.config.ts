import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  out: './drizzle',
  dialect: 'postgresql',
  schema: [
    './node_modules/@backloggy/database/src/schema/auth.ts',
    './node_modules/@backloggy/database/src/schema/backlog-entry.ts',
    './node_modules/@backloggy/database/src/schema/igdb-junction-tables.ts',
    './node_modules/@backloggy/database/src/schema/igdb.ts',
    './node_modules/@backloggy/database/src/schema/settings.ts',
    './node_modules/@backloggy/database/src/schema/staging.ts',
    './node_modules/@backloggy/database/src/schema/series.ts',
    './node_modules/@backloggy/database/src/schema/token.ts',
    './node_modules/@backloggy/database/src/relations.ts',

    './node_modules/@backloggy/database/src/enums/backlog-entry.ts',
    './node_modules/@backloggy/database/src/enums/igdb-junction-tables.ts',
    './node_modules/@backloggy/database/src/enums/igdb.ts',
    './node_modules/@backloggy/database/src/enums/settings.ts',
  ],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})

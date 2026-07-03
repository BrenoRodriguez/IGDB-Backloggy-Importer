import postgres from 'postgres'

import dotenv from 'dotenv'

dotenv.config()

const connectionString = process.env.DIRECT_URL

export const sql = postgres(connectionString || '')

import { company } from '@backloggy/database'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db.js'
import {
  COMPANY_STATUS,
  COUNTRIES_BY_COUNTRY_CODE,
} from '../constants/index.js'
import { optionalUnixTimeStampToDate } from '../utils/type-conversion.js'

type RawCompany = {
  id: number
  country: number
  description: string
  logo: { id: number; url: string }
  start_date?: number
  url: string
  status: number
  name: string
  slug: string
  updated_at?: number
}

type Company = typeof company.$inferInsert

export function mapCompany(rawCompanies: RawCompany[]): Company[] {
  return rawCompanies.map((rawCompany) => ({
    igdbId: rawCompany.id,
    name: rawCompany.name,
    country: COUNTRIES_BY_COUNTRY_CODE[rawCompany.country] ?? null,
    description: rawCompany.description ?? null,
    logo: rawCompany.logo?.url ?? null,
    url: rawCompany.url ?? null,
    slug: rawCompany.slug ?? null,
    status: COMPANY_STATUS.get(rawCompany.status) ?? null,
    foundingDate: optionalUnixTimeStampToDate(rawCompany.start_date),
    updatedAt: optionalUnixTimeStampToDate(rawCompany.updated_at),
  }))
}

export async function upsertCompany(companies: Company[]) {
  if (companies.length === 0) return

  await db
    .insert(company)
    .values(companies)
    .onConflictDoUpdate({
      target: company.igdbId,
      set: {
        name: sql`excluded.name`,
        country: sql`excluded.country`,
        description: sql`excluded.description`,
        url: sql`excluded.url`,
        status: sql`excluded.status`,
        logo: sql`excluded.logo`,
        foundingDate: sql`excluded.founding_date`,
        slug: sql`excluded.slug`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
}

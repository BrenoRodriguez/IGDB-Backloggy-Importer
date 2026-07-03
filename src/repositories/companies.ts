import { COMPANY_STATUS, COUNTRIES_BY_COUNTRY_CODE } from '../constants'
import { sql } from '../lib/postgres'
import { unixTimeStampToDate } from '../utils'

type RawCompany = {
  id: number
  country: number
  description: string
  logo: { id: number; url: string }
  start_date: number
  url: string
  status: number
  name: string
  slug: string
  updated_at: number
}

type Company = {
  igdb_id: number
  name: string
  slug: string | null
  country: string | null
  description: string | null
  url: string | null
  status: string | null
  logo: string | null
  founding_date: Date | null
  updated_at: Date | null
}

export function mapCompany(rawCompanies: RawCompany[]): Company[] {
  return rawCompanies.map((rawCompany) => {
    return {
      igdb_id: rawCompany.id,
      name: rawCompany.name,
      country: COUNTRIES_BY_COUNTRY_CODE[rawCompany.country] ?? null,
      description: rawCompany.description ?? null,
      logo: rawCompany.logo?.url ?? null,
      url: rawCompany.url ?? null,
      slug: rawCompany.slug ?? null,
      status: COMPANY_STATUS.get(rawCompany.status) ?? null,
      founding_date: unixTimeStampToDate(rawCompany.start_date),
      updated_at: unixTimeStampToDate(rawCompany.updated_at),
    }
  })
}

export async function upsertCompany(companies: Company[]) {
  if (companies.length === 0) return

  await sql`
    INSERT INTO company ${sql(companies)}
    ON CONFLICT (igdb_id) DO UPDATE SET
      name = EXCLUDED.name,
      country = EXCLUDED.country,
      description = EXCLUDED.description,
      url = EXCLUDED.url,
      status = EXCLUDED.status,
      logo = EXCLUDED.logo,
      founding_date = EXCLUDED.founding_date,
      slug = EXCLUDED.slug,
      updated_at = EXCLUDED.updated_at
  `
}

import { pgEnum } from 'drizzle-orm/pg-core'

export const gameRelationType = pgEnum('GameRelationType', [
  'REMAKE',
  'REMASTER',
  'PORT',
  'DLC',
  'EXPANSION',
  'BUNDLE',
  'SIMILAR',
  'EXPANDED_VERSION',
])

export const companyGameRelationType = pgEnum('CompanyGameRelationType', [
  'DEVELOPED',
  'PUBLISHED',
])

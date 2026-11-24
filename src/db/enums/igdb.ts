import { pgEnum } from 'drizzle-orm/pg-core'

export const companyType = pgEnum('CompanyType', [
  'MAIN_COMPANY',
  'DIVISION',
  'SUBSIDIARY',
  'HOLDING_COMPANY',
  'SOLO_DEV',
])

export const gameType = pgEnum('GameType', [
  'MAIN_GAME',
  'DLC',
  'EXPANSION',
  'BUNDLE',
  'STANDALONE_EXPANSION',
  'MOD',
  'EPISODE',
  'SEASON',
  'REMAKE',
  'REMASTER',
  'EXPANDED_GAME',
  'PORT',
  'FORK',
  'PACK_ADDON',
  'UPDATE',
])
export const gameStatus = pgEnum('GameStatus', [
  'RELEASED',
  'ALPHA',
  'BETA',
  'EARLY_ACCESS',
  'OFFLINE',
  'CANCELLED',
  'RUMORED',
  'DELISTED',
  'UNKNOWN',
])

/** biome-ignore-all lint/style/noMagicNumbers: <map index> */

import type { companyType } from '@/db/enums/igdb.js'
import type { game } from '@/db/schema/igdb.js'

export const GAME_MODES = new Map([
  [1, 'SINGLE_PLAYER'],
  [2, 'MULTIPLAYER'],
  [3, 'COOPERATIVE'],
  [4, 'SPLIT_SCREEN'],
  [5, 'MMO'],
  [6, 'BATTLE_ROYALE'],
])
type GameStatus = NonNullable<typeof game.$inferInsert.status>

export const GAME_STATUS = new Map<number, GameStatus>([
  [0, 'RELEASED'],
  [2, 'ALPHA'],
  [3, 'BETA'],
  [4, 'EARLY_ACCESS'],
  [5, 'OFFLINE'],
  [6, 'CANCELLED'],
  [7, 'RUMORED'],
  [8, 'DELISTED'],
])

type GameType = NonNullable<typeof game.$inferInsert.type>

export const GAME_TYPES = new Map<number, GameType>([
  [0, 'MAIN_GAME'],
  [1, 'DLC'],
  [2, 'EXPANSION'],
  [3, 'BUNDLE'],
  [4, 'STANDALONE_EXPANSION'],
  [5, 'MOD'],
  [6, 'EPISODE'],
  [7, 'SEASON'],
  [8, 'REMAKE'],
  [9, 'REMASTER'],
  [10, 'EXPANDED_GAME'],
  [11, 'PORT'],
  [12, 'FORK'],
  [13, 'PACK_ADDON'],
  [14, 'UPDATE'],
])

type CompanyType = (typeof companyType.enumValues)[number]

export const COMPANY_STATUS = new Map<number, CompanyType>([
  [1, 'MAIN_COMPANY'],
  [2, 'DIVISION'],
  [3, 'SUBSIDIARY'],
  [4, 'HOLDING_COMPANY'],
  [5, 'SOLO_DEV'],
])

export const LANGUAGES = new Map([
  [1, 'Arabic'],
  [2, 'Chinese (Simplified)'],
  [3, 'Chinese (Traditional)'],
  [4, 'Czech'],
  [5, 'Danish'],
  [6, 'Dutch'],
  [7, 'English'],
  [8, 'English'],
  [9, 'Spanish (Spain)'],
  [10, 'Spanish (Mexico)'],
  [11, 'Finnish'],
  [12, 'French'],
  [13, 'Hebrew'],
  [14, 'Hungarian'],
  [15, 'Italian'],
  [16, 'Japanese'],
  [17, 'Korean'],
  [18, 'Norwegian'],
  [19, 'Polish'],
  [20, 'Portuguese (Portugal)'],
  [21, 'Portuguese (Brazil)'],
  [22, 'Russian'],
  [23, 'Swedish'],
  [24, 'Turkish'],
  [25, 'Thai'],
  [26, 'Vietnamese'],
  [27, 'German'],
  [28, 'Ukrainian'],
])

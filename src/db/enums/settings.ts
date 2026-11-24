import { pgEnum } from 'drizzle-orm/pg-core'

export const tagType = pgEnum('TagType', ['NUMBER', 'TEXT', 'LIST', 'DATE'])

export const tagSlot = pgEnum('TagSlot', [
  'FIRST',
  'SECOND',
  'THIRD',
  'FOURTH',
  'FIFTH',
])

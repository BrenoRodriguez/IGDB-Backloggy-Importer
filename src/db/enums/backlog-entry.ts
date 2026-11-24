import { pgEnum } from 'drizzle-orm/pg-core'

export const backlogEntryStatus = pgEnum('BacklogEntryStatus', [
  'BACKLOG',
  'PLAYING',
  'PLAYED',
  'WISHLIST',
])

export const backlogCompletionStatus = pgEnum('BacklogCompletionStatus', [
  'UNFINISHED',
  'BEATEN',
  'COMPLETED',
  'DROPPED',
])

export const priorityLevel = pgEnum('PriorityLevel', [
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
])

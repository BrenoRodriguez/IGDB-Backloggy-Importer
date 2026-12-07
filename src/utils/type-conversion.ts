export function unixTimeStampToDate(timestamp: number): Date {
  const date = new Date(timestamp * 1000)

  if (!Number.isFinite(timestamp) || Number.isNaN(date.getTime())) {
    throw new Error(`Invalid Unix timestamp: ${timestamp}`)
  }

  return date
}

export function optionalUnixTimeStampToDate(
  timestamp?: number | null,
): Date | null {
  if (timestamp == null) return null

  const date = new Date(timestamp * 1000)

  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() < 1) {
    return null
  }

  return date
}

export function firstItemFromArray<T>(array?: T[]): T | null {
  return array?.[0] ?? null
}

export function normalizeObjectArrayToName(
  array?: {
    id: number
    name: string
  }[],
) {
  return array?.map((item) => {
    return item.name === 'Role-playing (RPG)' ? 'RPG' : item.name
  })
}

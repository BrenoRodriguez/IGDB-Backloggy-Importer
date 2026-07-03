export function unixTimeStampToDate(timestamp?: number | null) {
  if (!timestamp || timestamp < 0) return null

  const date = new Date(timestamp * 1000)

  return date
}

export function firstItemFromArray<T>(array?: T[]): T | null {
  if (!array) return null

  return array[0]
}

export function normalizeObjectArrayToName(
  array?: {
    id: number
    name: string
  }[],
) {
  return array?.map((item) => {
    return item.name
  })
}

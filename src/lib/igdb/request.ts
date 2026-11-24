import { RateLimiter } from 'limiter'
import { IGDBApi } from './api.js'

const limiter = new RateLimiter({ tokensPerInterval: 4, interval: 'second' })

export async function requestIGDB<T>(
  endpoint: string,
  query: string,
): Promise<T[]> {
  await limiter.removeTokens(1)

  const { data } = await IGDBApi.post<T[]>(endpoint, query)

  return data
}

type MultiQueryResult<T> = {
  name: string
  count: number
  result: T[]
}

export async function requestIGDBMultiQuery<T>(
  queries: string[],
): Promise<MultiQueryResult<T>[]> {
  await limiter.removeTokens(1)

  const { data } = await IGDBApi.post<MultiQueryResult<T>[]>(
    '/multiquery',
    queries.join('\n'),
  )

  return data
}

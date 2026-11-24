import { token } from '@/db/schema/index.js'
import { db } from '../db.js'
import { twitchApi } from './api.js'

export async function getIGDBToken() {
  const IGDBToken = await fetchIGDBToken()

  if (IGDBToken?.expiresAt && IGDBToken.expiresAt > new Date()) {
    return IGDBToken.token
  }

  return refreshIGDBToken()
}

async function fetchIGDBToken() {
  return await db.query.token.findFirst({
    columns: {
      expiresAt: true,
      token: true,
    },
    where: {
      provider: 'igdb',
    },
  })
}

type TwitchTokenResponse = {
  access_token: string
  expires_in: number
  token_type: string
}

export async function refreshIGDBToken() {
  const { access_token, expires_in } = await requestIGDBToken()

  const expiresAt = new Date(Date.now() + expires_in * 1000)
  const tokenWithBearer = `Bearer ${access_token}`

  const [newToken] = await insertIGDBToken(tokenWithBearer, expiresAt)

  if (!newToken) {
    return refreshIGDBToken()
  }

  return newToken.token
}

async function requestIGDBToken() {
  const params = new URLSearchParams({
    client_id: process.env.IGDB_CLIENT_ID ?? '',
    client_secret: process.env.IGDB_CLIENT_SECRET ?? '',
    grant_type: 'client_credentials',
  })

  const { data: IGDBToken } = await twitchApi.post<TwitchTokenResponse>(
    '',
    params,
  )

  if (!IGDBToken.access_token || !IGDBToken.expires_in) {
    throw new Error('Invalid token response from Twitch')
  }

  return IGDBToken
}

async function insertIGDBToken(tokenWithBearer: string, expiresAt: Date) {
  return await db
    .insert(token)
    .values({
      provider: 'igdb',
      token: tokenWithBearer,
      expiresAt,
    })
    .onConflictDoUpdate({
      target: token.provider,
      set: {
        token: tokenWithBearer,
        expiresAt,
      },
    })
    .returning({ token: token.token })
}

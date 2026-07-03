import { RateLimiter } from 'limiter'
import { sql } from './postgres'

type IGDBToken = {
  provider: string
  token: string
  expires_at: Date
}

const limiter = new RateLimiter({ tokensPerInterval: 4, interval: 'second' })

export class IGDBClient {
  private clientId: string
  private baseURL = 'https://api.igdb.com/v4'

  constructor(clientId: string) {
    this.clientId = clientId
  }

  private static instance: IGDBClient | null = null

  public static getInstance(): IGDBClient {
    if (IGDBClient.instance) {
      return IGDBClient.instance
    }

    const clientId = process.env.IGDB_CLIENT_ID
    if (!clientId) {
      throw new Error('IGDB_CLIENT_ID environment variable is not set')
    }
    IGDBClient.instance = new IGDBClient(clientId)
    return IGDBClient.instance
  }

  async request<T>(endpoint: string, query: string): Promise<T[]> {
    const accessToken = await this.getAccessToken()

    await limiter.removeTokens(1)

    const response = await fetch(`${this.baseURL}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': this.clientId,
        Authorization: accessToken,
      },
      body: query,
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`IGDB error ${response.status}: ${text}`)
    }

    return response.json()
  }

  private async getAccessToken() {
    const [stored] = await sql<IGDBToken[]>`
      SELECT
        token, expires_at
      FROM api_token
      WHERE provider = 'igdb';
    `

    if (stored?.expires_at > new Date()) {
      return stored.token
    }

    return this.refreshToken()
  }

  private async refreshToken(): Promise<string> {
    const response = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: process.env.IGDB_CLIENT_SECRET || '',
        grant_type: 'client_credentials',
      }),
      cache: 'no-store',
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Error fetching igdb token: ${response.status} - ${text}`)
    }

    const data = await response.json()

    if (!data.access_token || !data.expires_in) {
      throw new Error('Invalid token response from Twitch')
    }

    const expiresAt = new Date(Date.now() + data.expires_in * 1000)
    const tokenWithBearer = `Bearer ${data.access_token}`

    const [newToken] = await sql<IGDBToken[]>`
      INSERT INTO api_token (provider, token, expires_at)
      VALUES ('igdb', ${tokenWithBearer}, ${expiresAt})
      ON CONFLICT (provider) DO UPDATE SET
        token = EXCLUDED.token,
        expires_at = EXCLUDED.expires_at
      RETURNING token
    `
    return newToken.token
  }
}

let instance: IGDBClient | null = null

export const IGDB = new Proxy({} as IGDBClient, {
  get(target, prop) {
    if (!instance) {
      instance = IGDBClient.getInstance()
    }
    return instance[prop as keyof IGDBClient]
  },
})

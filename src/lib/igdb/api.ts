import axios from 'axios'
import { getIGDBToken } from './token.js'

export const IGDBApi = axios.create({
  baseURL: 'https://api.igdb.com/v4',
  headers: {
    'Client-ID': process.env.IGDB_CLIENT_ID,
  },
})

const REQUEST_MAX_RETRIES = 3

IGDBApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config

    const shouldRetry =
      !error.response ||
      error.response.status === 429 ||
      (error.response.status >= 500 && error.response.status < 600)

    if (!shouldRetry) return Promise.reject(error)

    config._retryCount = config._retryCount ?? 0

    if (config._retryCount >= REQUEST_MAX_RETRIES) return Promise.reject(error)

    config._retryCount += 1

    const backoff = 100 * 2 ** config._retryCount

    await new Promise((resolve) => setTimeout(resolve, backoff))

    return IGDBApi(config)
  },
)

IGDBApi.interceptors.request.use(async (config) => {
  config.headers.Authorization = await getIGDBToken()

  return config
})

export const twitchApi = axios.create({
  baseURL: 'https://id.twitch.tv/oauth2/token',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
  },
})

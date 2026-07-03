import { REQUEST_LIMIT_API } from '../constants'
import { IGDB } from '../lib/igdb-client'
import type { EntityConfig } from './registry'

export async function firstSyncEntity(entityConfig: EntityConfig) {
  const { endpoint, fields, mapper, upserter, key } = entityConfig

  const fieldsString = fields.join(', ')

  let offset = 0
  let hasMore = true

  while (hasMore) {
    const query = `
      fields ${fieldsString};
      limit ${REQUEST_LIMIT_API};
      offset ${offset};
    `
    const rawItems = await IGDB.request(endpoint, query)

    if (rawItems.length === 0) {
      hasMore = false
      break
    }

    const mappedItems = mapper(rawItems)
    await upserter(mappedItems)

    offset += REQUEST_LIMIT_API
    console.log(`Synced ${rawItems.length} ${key} items!`)
  }
}

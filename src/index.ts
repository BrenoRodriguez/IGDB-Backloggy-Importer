import 'dotenv/config'

import { requestIGDB } from './lib/igdb/request.js'
import { processCompanyRelationsStaging } from './repositories/company-relations.js'
import { processGameRelationsStaging } from './repositories/game-relations.js'
import {
  type EntityRegistry,
  entityRegistry,
  firstSyncEntity,
} from './sync/index.js'

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = ((ms % 60000) / 1000).toFixed(0)
  return `${minutes}m ${seconds}s`
}
async function firstSync() {
  const start = performance.now()

  try {
    console.log('Syncing entities...')
    await syncEntities(entityRegistry)
    console.log('Processing relations...')
    await processGameRelationsStaging()
    await processCompanyRelationsStaging()
  } catch (error) {
    console.error('Error with the initial sync:')
    console.error(error)
  } finally {
    console.log(`It took ${formatDuration(performance.now() - start)}`)
  }
}

async function syncEntities(entities: EntityRegistry[]) {
  const results = await Promise.allSettled(
    entities.map((entity) => firstSyncEntity(entity)),
  )

  const failed = results.find((result) => result.status === 'rejected')

  if (failed?.status === 'rejected') {
    throw failed.reason
  }
}

await firstSync()

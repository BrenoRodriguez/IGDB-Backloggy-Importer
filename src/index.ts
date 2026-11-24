import 'dotenv/config'

import {
  type EntityConfig,
  type EntityRegistry,
  entityRegistry,
  firstSyncEntity,
} from './sync/index.js'
import { getErrorMessage } from './utils/index.js'

async function main() {}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = ((ms % 60000) / 1000).toFixed(0)
  return `${minutes}m ${seconds}s`
}
async function firstSync() {
  const start = performance.now()

  try {
    console.log('Syncing entities...')
    await syncEntities(entityRegistry.entities)

    console.log('Syncing relations...')
    await syncEntities(entityRegistry.relations)
  } catch (error) {
    console.error('Error with the initial sync:')
    console.error(error)
  } finally {
    console.log(`It took ${formatDuration(performance.now() - start)}`)
  }
}

async function syncEntities(entities: EntityConfig[]) {
  const results = await Promise.allSettled(
    entities.map((entity) => firstSyncEntity(entity)),
  )

  const failed = results.find((result) => result.status === 'rejected')

  if (failed?.status === 'rejected') {
    throw failed.reason
  }
}

await firstSync()

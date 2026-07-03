import { entityRegistry, firstSyncEntity } from './sync'
import { getErrorMessage } from './utils'

async function main() {}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = ((ms % 60000) / 1000).toFixed(0)
  return `${minutes}m ${seconds}s`
}
async function firstSync() {
  const start = performance.now()
  try {
    for (let i = 0; i < entityRegistry.length; i++) {
      await firstSyncEntity(entityRegistry[i])
    }
  } catch (error) {
    console.error(`Error with the initial sync ${getErrorMessage(error)}`)
  }
  const duration = performance.now() - start
  console.log(`It took ${formatDuration(duration)}`)
}

await firstSync()

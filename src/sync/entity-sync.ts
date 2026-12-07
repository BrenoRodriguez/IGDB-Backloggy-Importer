import { requestIGDBMultiQuery } from '@/lib/igdb/request.js'
import { REQUEST_LIMIT_API } from '../constants/index.js'
import type { EntityRegistry } from './registry.js'

const CONCURRENCY = 5
const MULTI_QUERY_AMOUNT = 4

export async function firstSyncEntity(entityConfig: EntityRegistry) {
  const {
    endpoint,
    fields,
    mapper,
    upserter,
    relationMapper,
    relationStager,
    key,
  } = entityConfig

  const fieldsString = fields.join(', ')
  const batchSize = REQUEST_LIMIT_API * MULTI_QUERY_AMOUNT

  let nextOffset = 0
  let completedPages = 0
  let totalItems = 0

  let hasFailed = false

  async function worker() {
    while (!hasFailed) {
      const startOffset = nextOffset
      nextOffset += batchSize

      const queries = Array.from({ length: MULTI_QUERY_AMOUNT }, (_, index) => {
        const offset = startOffset + index * REQUEST_LIMIT_API

        return `
          query ${endpoint} "${key}_${offset}" {
            fields ${fieldsString};
            sort id asc;
            limit ${REQUEST_LIMIT_API};
            offset ${offset};
          };
        `
      })

      try {
        const pages =
          await requestIGDBMultiQuery<Parameters<typeof mapper>[0][number]>(
            queries,
          )

        const rawItems = pages.flatMap((page) => page.result)

        if (rawItems.length === 0) return

        const mappedItems = mapper(rawItems)

        await upserter(mappedItems)

        if (relationMapper && relationStager) {
          const mappedRelations = relationMapper(rawItems)

          await relationStager(mappedRelations)
        }

        completedPages += pages.length
        totalItems += rawItems.length

        if (completedPages % 10 === 0) {
          console.log(
            `Synced ${totalItems.toLocaleString()} ${key} items (${completedPages} pages)`,
          )
        }
      } catch (error) {
        hasFailed = true
        throw error
      }
    }
  }

  const results = await Promise.allSettled(
    Array.from({ length: CONCURRENCY }, () => worker()),
  )

  const failed = results.find((result) => result.status === 'rejected')

  if (failed?.status === 'rejected') {
    throw failed.reason
  }
}

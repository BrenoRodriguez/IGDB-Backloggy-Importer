export async function insertInBatches<T>(
  rows: T[],
  insertBatch: (batch: T[]) => PromiseLike<unknown>,
  batchSize = 5000,
) {
  for (let i = 0; i < rows.length; i += batchSize) {
    await insertBatch(rows.slice(i, i + batchSize))
  }
}

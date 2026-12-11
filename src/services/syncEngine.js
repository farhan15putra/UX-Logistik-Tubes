// ponytail: local server simulation; replace acknowledgment with an authenticated API before production.
export async function processSyncQueue(queue, { fail = false } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 450))
  const failedId = (queue.find((item) => item.payload_type === 'UPLOAD_PROOF') || queue[0])?.queue_id
  return queue.map((item) => ({ ...item, sync_status: fail && item.queue_id === failedId ? 'FAILED' : 'SYNCED', retry_count: (item.retry_count || 0) + 1, last_attempt: new Date().toISOString() }))
}

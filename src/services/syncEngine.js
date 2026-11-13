import { pendingQueue, updateProofStatus, updateQueue } from './localStore'

let processing = false

export async function processSyncQueue(isOnline) {
  if (!isOnline || processing) return { synced: 0, failed: 0 }
  processing = true
  let synced = 0
  let failed = 0
  try {
    for (const item of pendingQueue()) {
      updateQueue(item.queue_id, { sync_status: 'SYNCING', last_attempt: new Date().toISOString() })
      try {
        await new Promise((resolve) => setTimeout(resolve, 140))
        updateQueue(item.queue_id, { sync_status: 'SYNCED' })
        if (item.payload_type === 'UPLOAD_PROOF' && item.payload_json.proof_id) updateProofStatus(item.payload_json.proof_id, 'SYNCED')
        synced += 1
      } catch {
        updateQueue(item.queue_id, { sync_status: 'FAILED', retry_count: item.retry_count + 1 })
        if (item.payload_type === 'UPLOAD_PROOF' && item.payload_json.proof_id) updateProofStatus(item.payload_json.proof_id, 'FAILED')
        failed += 1
      }
    }
  } finally {
    processing = false
  }
  return { synced, failed }
}

import { parseBackup } from './backup.js'

const DB_KEY = 'smart-last-mile-db'
let recoveryNeeded = false
export const needsRecovery = () => recoveryNeeded
export function exportUnreadableData() {
  const raw = localStorage.getItem(DB_KEY)
  if (!raw) throw new Error('Tidak ada data lama untuk diekspor.')
  return raw
}

const seedDeliveries = [
  { id: 'PKG-08421', recipient_name: 'Ibu Rina', phone_number: '628123456789', street_address: 'Jl. Melati Utama No. 45, Perumahan Cendana Asri', block_number: 'B-12', landmarks: ['Gerbang biru', 'Dekat minimarket', 'Rumah sudut'], latitude: -6.2146, longitude: 106.8451, status: 'IN_TRANSIT', unresponsive_count: 0, created_at: '2026-06-12T08:00:00.000Z' },
  ...Array.from({ length: 9 }, (_, index) => ({
    id: `PKG-${String(8422 + index).padStart(5, '0')}`,
    recipient_name: '[DATA PROTOTIPE]',
    phone_number: '',
    street_address: '[DATA PROTOTIPE]',
    block_number: '',
    landmarks: [],
    latitude: 0,
    longitude: 0,
    status: 'PENDING',
    unresponsive_count: 0,
    created_at: '2026-06-12T08:00:00.000Z',
  })),
]

const defaultState = {
  recordSaved: false,
  syncComplete: false,
  exceptionMoved: false,
  exceptionType: '',
  selectedDeliveryStatus: 'Terkirim ke penerima',
  photoPreview: '',
  photoName: '',
  scheduledResponse: false,
  verificationComplete: false,
  oneTapStatus: 'Belum diproses',
  checklist: { address: false, photo: false, status: false },
  historyEntries: [],
  notifications: [],
  contactAttempts: 0,
  activeDeliveryId: 'PKG-08421',
}

function makeId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function readDatabase() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) { const parsed = parseBackup(raw, { local: true }); recoveryNeeded = false; return parsed }
    recoveryNeeded = Boolean(raw)
  } catch {
    recoveryNeeded = true
  }
  return structuredClone({ deliveries: seedDeliveries, delivery_proofs: [], sync_queue: [], app_state: defaultState })
}

export function writeDatabase(db, recovering = false, previousQueueKey) {
  if (recoveryNeeded && !recovering) return false
  try {
    if (!recovering && previousQueueKey !== undefined && (JSON.parse(localStorage.getItem(DB_KEY))?.syncQueueKey || '') !== previousQueueKey) return false
    const data = db.syncQueueKey ? { ...db, sync_queue: [] } : db
    localStorage.setItem(DB_KEY, JSON.stringify(data, function (key, value) { return key === 'photoPreview' && this.photoKey ? '' : value }))
    recoveryNeeded = false
    return true
  } catch {
    return false
  }
}

export function readAppState() {
  return { ...defaultState, ...readDatabase().app_state }
}

export function updateDelivery(id, patch) {
  const db = readDatabase()
  const delivery = db.deliveries.find((item) => item.id === id)
  if (!delivery) return false
  Object.assign(delivery, patch)
  return writeDatabase(db)
}

export function addProof(proof) {
  const db = readDatabase()
  const id = makeId('proof')
  db.delivery_proofs.push({ id, ...proof })
  return writeDatabase(db) ? id : null
}

export function enqueue(payloadType, payload) {
  const db = readDatabase()
  const queueId = makeId('queue')
  db.sync_queue.push({ queue_id: queueId, payload_type: payloadType, payload_json: payload, retry_count: 0, last_attempt: null, sync_status: 'PENDING_SYNC' })
  return writeDatabase(db) ? queueId : null
}

export function pendingQueue() {
  return readDatabase().sync_queue.filter((item) => item.sync_status !== 'SYNCED')
}

export function updateQueue(queueId, patch) {
  const db = readDatabase()
  const item = db.sync_queue.find((entry) => entry.queue_id === queueId)
  if (!item) return false
  Object.assign(item, patch)
  return writeDatabase(db)
}

export function updateProofStatus(proofId, syncStatus) {
  const db = readDatabase()
  const proof = db.delivery_proofs.find((item) => item.id === proofId)
  if (!proof) return false
  proof.sync_status = syncStatus
  return writeDatabase(db)
}

export function saveAppState(state) {
  const db = readDatabase()
  db.app_state = { ...defaultState, ...state }
  return writeDatabase(db)
}

export function getDeliveries() {
  return readDatabase().deliveries
}

export function getDelivery(id) {
  return getDeliveries().find((item) => item.id === id) || getDeliveries()[0] || seedDeliveries[0]
}

export { defaultState }

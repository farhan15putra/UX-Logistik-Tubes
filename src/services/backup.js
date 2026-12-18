import { hasCoordinates } from './roadRoute.js'
import { normalizePhone } from './phone.js'

const statuses = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'FAILED_ATTEMPT', 'WAITING_ON_SITE']
const outcomes = ['Terkirim ke penerima', 'Titip satpam / tetangga', 'Depan rumah (izin penerima)', 'Gagal kirim']
const syncStatuses = ['PENDING_SYNC', 'SYNCED', 'FAILED']
const text = (value, max = 2000) => typeof value === 'string' && value.length <= max
const date = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))
const image = (value) => !value || (text(value, 5 * 1024 * 1024) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value))
const object = (value) => value && typeof value === 'object' && !Array.isArray(value)
const validDraft = (value) => object(value) && image(value.photoPreview) && image(value.signature) && ['photoName', 'recipient', 'notes', 'failureReason', 'pin', 'photoKey'].every((key) => value[key] == null || text(value[key])) && (!value.selectedDeliveryStatus || outcomes.includes(value.selectedDeliveryStatus)) && (!value.checklist || (object(value.checklist) && Object.values(value.checklist).every((item) => typeof item === 'boolean'))) && (!value.scheduledResponse || date(value.scheduledResponse)) && (value.verificationComplete == null || typeof value.verificationComplete === 'boolean')

export function parseBackup(source, { local = false } = {}) {
  if (typeof source !== 'string' || source.length > 40 * 1024 * 1024) throw new Error('Backup maksimal 40 MB.')
  let db
  try { db = JSON.parse(source, (key, value) => { if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error(); return value }) } catch { throw new Error('File bukan JSON backup yang valid.') }
  const invalid = () => { throw new Error('Struktur backup tidak valid. Gunakan hasil Ekspor data Nexgistic; data saat ini tidak diubah.') }
  if (!object(db) || !Array.isArray(db.deliveries) || !db.deliveries.length || db.deliveries.length > 1000 || !Array.isArray(db.delivery_proofs) || db.delivery_proofs.length > 2000 || !Array.isArray(db.sync_queue) || db.sync_queue.length > 10000 || !object(db.app_state)) invalid()
  const ids = new Set()
  for (const item of db.deliveries) {
    if (!object(item) || !text(item.id, 80) || !item.id || ids.has(item.id) || !statuses.includes(item.status) || !['recipient_name', 'street_address', 'block_number', 'phone_number'].every((key) => text(item[key], 500)) || (item.access_notes != null && !text(item.access_notes)) || (item.exception_type != null && !text(item.exception_type)) || (item.phone_number && !normalizePhone(item.phone_number)) || !Array.isArray(item.landmarks) || item.landmarks.length > 100 || !item.landmarks.every((value) => text(value)) || !hasCoordinates(item) || (item.route_order != null && !Number.isFinite(item.route_order)) || (item.draft && !validDraft(item.draft)) || (item.scheduled_at && !date(item.scheduled_at))) invalid()
    ids.add(item.id)
  }
  const proofIds = new Set()
  for (const proof of db.delivery_proofs) {
    if (!validDraft(proof) || !text(proof.id, 100) || !proof.id || proofIds.has(proof.id) || !ids.has(proof.delivery_id) || !outcomes.includes(proof.selectedDeliveryStatus) || !date(proof.captured_at) || !syncStatuses.includes(proof.sync_status)) invalid()
    proofIds.add(proof.id)
  }
  for (const item of db.sync_queue) if (!object(item) || !text(item.queue_id, 100) || !syncStatuses.includes(item.sync_status) || !object(item.payload_json) || !['UPLOAD_PROOF', 'UPDATE_STATUS', 'EXCEPTION_LOG'].includes(item.payload_type) || (item.payload_json.delivery_id && !ids.has(item.payload_json.delivery_id)) || (item.payload_json.proof_id && !proofIds.has(item.payload_json.proof_id))) invalid()
  if (db.app_state.activeDeliveryId && !ids.has(db.app_state.activeDeliveryId)) invalid()
  if (db.app_state.notifications && (!Array.isArray(db.app_state.notifications) || !db.app_state.notifications.every((item) => text(item) || (object(item) && text(item.text))))) invalid()
  if (db.app_state.historyEntries && (!Array.isArray(db.app_state.historyEntries) || !db.app_state.historyEntries.every((item) => object(item) && ids.has(item.id) && (!item.proofId || proofIds.has(item.proofId)) && outcomes.includes(item.status) && date(item.date)))) invalid()
  if (db.profile && (!object(db.profile) || !text(db.profile.name, 100) || !text(db.profile.vehicle, 40) || !['active', 'rest'].includes(db.profile.availability) || typeof db.profile.notifications !== 'boolean' || (db.profile.dispatcher && !normalizePhone(db.profile.dispatcher)))) invalid()
  if (local && db.syncQueueKey != null && (!text(db.syncQueueKey, 100) || !db.syncQueueKey || db.sync_queue.length)) invalid()
  if (local) return db
  if (db.syncQueueKey) throw new Error('Backup tidak memuat antrean. Ekspor ulang dari perangkat asal.')
  // ponytail: backup dipulihkan sebagai snapshot satu perangkat; penggabungan multi-perangkat perlu ID/revisi server.
  for (const record of [...db.deliveries.map((item) => item.draft).filter(Boolean), ...db.delivery_proofs]) {
    if (record.photoKey && !record.photoPreview) throw new Error('Backup tidak memuat foto. Ekspor ulang dari perangkat asal.')
    delete record.photoKey
  }
  return db
}

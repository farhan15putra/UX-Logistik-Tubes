import assert from 'node:assert/strict'
import { reactive } from 'vue'
import { getRoadRoute, hasCoordinates } from '../src/services/roadRoute.js'
import { normalizePhone } from '../src/services/phone.js'
import { parseBackup } from '../src/services/backup.js'
for (const phone of ['081234567890', '6281234567890', '+62 812-3456-7890', '(0812) 3456 7890']) assert.equal(normalizePhone(phone), '6281234567890')
assert.equal(normalizePhone('+14155552671'), '14155552671')
for (const phone of ['', '123', 'abc081234567890', '+081234567890', '00000000']) assert.equal(normalizePhone(phone), phone === '+081234567890' ? '6281234567890' : '')

assert.equal(hasCoordinates({ latitude: 0, longitude: 0 }), true)
for (const point of [{ latitude: null, longitude: 1 }, { latitude: '1', longitude: 1 }, { latitude: 91, longitude: 0 }, { latitude: 1, longitude: Infinity }]) assert.equal(hasCoordinates(point), false)
const realFetch = globalThis.fetch
const stop = { latitude: -6.215, longitude: 106.846 }
let responseBody = { code: 'Ok', routes: [{ distance: 1200, duration: 180, geometry: { type: 'LineString', coordinates: [[106.8451, -6.2146], [106.846, -6.215]] }, legs: [{ distance: 1200, duration: 180 }] }] }
globalThis.fetch = async (url) => {
  assert.match(url, /\/driving\/106\.8451,-6\.2146;106\.846,-6\.215\?/)
  return { ok: true, json: async () => responseBody }
}
try {
  const route = await getRoadRoute([stop])
  assert.deepEqual(route.points[1], [-6.215, 106.846], 'GeoJSON longitude/latitude must become Leaflet latitude/longitude')
  assert.equal(route.legs[0].duration, 180)
  await assert.rejects(() => getRoadRoute([]), /Koordinat/)
  await assert.rejects(() => getRoadRoute([{ latitude: 100, longitude: 0 }]), /Koordinat/)
  responseBody.routes[0].legs = []
  await assert.rejects(() => getRoadRoute([stop]), /Rute jalan/)
  responseBody = { code: 'NoRoute' }
  await assert.rejects(() => getRoadRoute([stop]), /Rute jalan/)
  globalThis.fetch = async () => ({ ok: false, status: 429 })
  await assert.rejects(() => getRoadRoute([stop]), /HTTP 429/)
  globalThis.fetch = async () => { throw new TypeError('network offline') }
  await assert.rejects(() => getRoadRoute([stop]), /network offline/)
} finally { globalThis.fetch = realFetch }
console.log('PASS: coordinate validation, road geometry, per-stop estimates, invalid response, HTTP failure, network failure')

const values = new Map()
let blocked = false
globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { if (blocked) throw new Error('quota'); values.set(key, value) }, removeItem: (key) => values.delete(key) }
const objectStores = new Map()
let indexedDBBlocked = false, version = 0
globalThis.indexedDB = { open: (_name, requestedVersion) => {
  const request = { result: {
    close() {},
    createObjectStore(name) { objectStores.set(name, new Map()) },
    transaction(name, mode) {
      const data = objectStores.get(name)
      const transaction = { objectStore: () => ({
        get(key) { const read = { result: structuredClone(data.get(key)) }; queueMicrotask(() => read.onsuccess()); return read },
        put(value, key) { if (!indexedDBBlocked) data.set(key, structuredClone(value)) },
        delete(key) { if (!indexedDBBlocked) data.delete(key) },
      }) }
      if (mode === 'readwrite') queueMicrotask(() => indexedDBBlocked ? transaction.onabort() : transaction.oncomplete())
      return transaction
    },
  } }
  queueMicrotask(() => { if (requestedVersion > version) { request.onupgradeneeded({ oldVersion: version }); version = requestedVersion }; request.onsuccess() })
  return request
} }
const { useDeliveryStore } = await import('../src/composables/useDeliveryStore.js')
const { readDatabase, writeDatabase, needsRecovery } = await import('../src/services/localStore.js')
const { readSyncQueue } = await import('../src/services/photoStore.js')
const legacyData = readDatabase()
legacyData.sync_queue.push({ queue_id: 'old', payload_type: 'EXCEPTION_LOG', payload_json: { delivery_id: 'PKG-08421' }, sync_status: 'PENDING_SYNC' })
assert.equal(writeDatabase(legacyData), true)
const store = reactive(useDeliveryStore())
indexedDBBlocked = true
await store.initializeMedia()
assert.equal(readDatabase().sync_queue[0].queue_id, 'old', 'migration failure must preserve old queue')
indexedDBBlocked = false
await store.initializeMedia()
assert.equal(readDatabase().sync_queue.length, 0, 'queue no longer stored in localStorage')
assert.equal((await readSyncQueue(readDatabase().syncQueueKey))[0].queue_id, 'old')
assert.equal(store.routeDeliveries.length, 1, 'manifest pending pickup must not enter delivery route')
assert.equal(store.pendingPickup.length, 9)
assert.equal(store.optimizeRoute(), false)
assert.equal(new Set(store.routeDeliveries.map((item) => item.route_order)).size, store.routeDeliveries.length)
await store.setOnline(false)
store.toggleVerification()
assert.equal(store.draft.verificationComplete, true)
store.selectDelivery('PKG-08422')
assert.equal(store.draft.verificationComplete, false, 'verification must stay scoped to package')
store.draft.selectedDeliveryStatus = 'Gagal kirim'; store.draft.failureReason = 'Penerima tidak ada'
assert.match((await store.saveRecord()).error, /pickup/)
assert.equal(await store.markException('Tunggu di lokasi'), false, 'pending pickup cannot bypass pickup through contact decision')
assert.equal(store.activeDelivery.status, 'PENDING')
assert.equal(store.proofs.length, 0)
store.draft.selectedDeliveryStatus = 'Terkirim ke penerima'; store.draft.failureReason = ''
assert.equal(store.pickup('unknown').ok, false)
assert.equal(store.pickup('PKG-08422').ok, true)
assert.equal(store.pickup('PKG-08422').ok, false, 'duplicate pickup must fail')
assert.equal(store.routeDeliveries.length, 2)
assert.equal(store.optimizeRoute(), true)
assert.equal(await store.markException('Tunggu di lokasi'), true)
assert.equal(store.activeDelivery.status, 'WAITING_ON_SITE')
store.selectDelivery('PKG-08421'); store.selectDelivery('PKG-08422')
assert.equal(store.activeDelivery.status, 'WAITING_ON_SITE', 'navigation must not replace waiting decision')
assert.equal(await store.markException('Menunggu konfirmasi penerima'), true)
store.selectDelivery('PKG-08421')
assert.equal(await store.markException('Jadwalkan ulang', 'not a date'), false)
assert.equal(await store.markException('Jadwalkan ulang', new Date(Date.now() - 60000).toISOString()), false)
assert.equal(await store.markException('Jadwalkan ulang'), true, 'reschedule works without a date')
const scheduledAt = new Date(Date.now() + 3600000).toISOString()
assert.equal(await store.markException('Jadwalkan ulang', scheduledAt), true)
assert.equal(store.queueDeliveries.length, 2)
store.revisit('PKG-08422')
assert.equal(store.queueDeliveries.length, 1)
assert.equal(store.routeDeliveries.at(-1).id, 'PKG-08422')
store.selectDelivery('PKG-08421')
assert.equal(store.advanceRoute(), true)
assert.equal(store.activeDelivery.id, 'PKG-08422')
assert.equal(store.queueDeliveries[0].scheduled_at, scheduledAt, 'continuing route must preserve the schedule')
assert.equal((await store.saveRecord()).ok, false, 'successful delivery needs photo')
store.draft.photoPreview = 'data:image/jpeg;base64,DEMO'
store.draft.pin = '000000'
assert.equal((await store.saveRecord()).ok, false)
store.draft.pin = '123456'
blocked = true
assert.equal((await store.saveRecord()).ok, false)
assert.equal(store.activeDelivery.status, 'IN_TRANSIT', 'failed storage must not finish delivery')
assert.equal(store.proofs.length, 0, 'save must be atomic')
blocked = false
indexedDBBlocked = true
assert.equal((await store.saveRecord()).ok, false, 'failed IndexedDB write must not finish delivery')
assert.equal(store.proofs.length, 0)
indexedDBBlocked = false
assert.equal((await store.saveRecord()).ok, true)
assert.equal(store.activeDelivery.status, 'DELIVERED')
assert.equal((await store.saveRecord()).ok, false, 'duplicate proof must fail')
const restored = reactive(useDeliveryStore())
await restored.initializeMedia()
assert.equal(restored.recordSaved, true)
assert.equal(restored.draft.recipient, '', 'name remains optional')
const upload = restored.pendingSync.find((item) => item.payload_type === 'UPLOAD_PROOF')
assert.ok(upload, 'reload must restore queued proof')
await restored.setOnline(true, true)
assert.equal(restored.pendingSync.length, 0)
assert.equal(restored.syncComplete, true)
assert.equal((await readSyncQueue(readDatabase().syncQueueKey)).find((item) => item.queue_id === upload.queue_id).retry_count, 2, 'failed proof upload retries automatically once')
restored.selectDelivery('PKG-08423')
restored.draft.selectedDeliveryStatus = 'Gagal kirim'
assert.equal((await restored.saveRecord()).ok, false)
restored.draft.failureReason = 'Paket ditolak'
assert.equal((await restored.saveRecord()).ok, false, 'failure reason must not bypass pickup')
assert.equal(restored.pickup('PKG-08423').ok, true)
assert.equal((await restored.saveRecord()).ok, true)
assert.equal(restored.activeDelivery.status, 'FAILED')
assert.equal(restored.summary.delivered, 1)
assert.equal(restored.summary.failed, 1)
const backup = values.get('smart-last-mile-db')
assert.equal(parseBackup(backup, { local: true }).deliveries.length, 10)
assert.throws(() => parseBackup(backup), /tidak memuat antrean/)
for (const invalid of ['{}', 'not json', '{"__proto__":{}}', JSON.stringify({ ...JSON.parse(backup), deliveries: [JSON.parse(backup).deliveries[0], JSON.parse(backup).deliveries[0]] })]) assert.throws(() => parseBackup(invalid))
assert.equal((await restored.importData('{}')).ok, false)
assert.equal(values.get('smart-last-mile-db'), backup, 'invalid import must preserve data')
assert.equal(restored.pickup('PKG-08424').ok, true)
assert.equal(restored.advanceRoute(), true)
assert.notEqual(restored.activeDelivery.status, 'FAILED')
assert.notEqual(restored.activeDelivery.status, 'DELIVERED')
const past = new Date(Date.now() - 60000).toISOString()
restored.draft.scheduledResponse = past
restored.persist(); restored.tickReminders()
assert.equal(restored.dueReminders.length, 1)
assert.equal(restored.acknowledgeReminder(restored.dueReminders[0]), true)
assert.equal(restored.dueReminders.length, 0)
const noPhotos = JSON.parse(values.get('smart-last-mile-db'))
noPhotos.sync_queue = await readSyncQueue(noPhotos.syncQueueKey)
delete noPhotos.syncQueueKey
for (const record of [...noPhotos.deliveries.map((item) => item.draft), ...noPhotos.delivery_proofs]) { record.photoPreview = ''; delete record.photoKey }
const safeBackup = JSON.stringify(noPhotos)
values.set('smart-last-mile-db', '{broken data')
readDatabase()
assert.equal(needsRecovery(), true)
assert.equal(writeDatabase(noPhotos), false, 'unreadable data must not be overwritten')
assert.equal(values.get('smart-last-mile-db'), '{broken data')
assert.equal((await restored.importData(safeBackup)).ok, true)
assert.equal(needsRecovery(), false)
assert.equal(readDatabase().deliveries.length, 10)
assert.deepEqual(await readSyncQueue(readDatabase().syncQueueKey), noPhotos.sync_queue, 'backup restore must keep the queue')
const savedNotifications = restored.profile.notifications
assert.equal(restored.saveProfile({ name: 'Kurir uji', vehicle: 'Motor' }), true)
assert.equal(restored.profile.notifications, savedNotifications, 'profile edits must preserve app preferences')
assert.equal(restored.saveProfile({ ...restored.profile, notifications: !savedNotifications }), true)
assert.equal(restored.profile.name, 'Kurir uji', 'settings edits must preserve courier identity')
assert.equal(readDatabase().profile.notifications, !savedNotifications)
console.log('PASS: separate profile and settings saves preserve unrelated fields')
console.log('PASS: phone normalization, backup validation, non-destructive import, next destination, due reminder acknowledgment, corrupt storage recovery')
console.log('PASS: pickup, optional schedule and recipient, legacy queue migration, failed writes, reload, automatic retry, failed delivery, summary')

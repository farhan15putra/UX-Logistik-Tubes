import assert from 'node:assert/strict'
import { reactive } from 'vue'
const values = new Map()
let blocked = false
globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { if (blocked) throw new Error('quota'); values.set(key, value) }, removeItem: (key) => values.delete(key) }
const { useDeliveryStore } = await import('../src/composables/useDeliveryStore.js')
const store = reactive(useDeliveryStore())
await store.setOnline(false)
store.toggleVerification()
assert.equal(store.draft.verificationComplete, true)
store.selectDelivery('PKG-08422')
assert.equal(store.draft.verificationComplete, false, 'verification must stay scoped to package')
assert.equal(store.pickup('unknown').ok, false)
assert.equal(store.pickup('PKG-08422').ok, true)
assert.equal(store.pickup('PKG-08422').ok, false, 'duplicate pickup must fail')
store.markException('Menunggu konfirmasi penerima')
store.selectDelivery('PKG-08421')
store.markException('Jadwalkan ulang')
assert.equal(store.queueDeliveries.length, 2)
store.revisit('PKG-08422')
assert.equal(store.queueDeliveries.length, 1)
assert.equal(store.routeDeliveries.at(-1).id, 'PKG-08422')
assert.equal((await store.saveRecord()).ok, false, 'successful delivery needs photo')
store.draft.photoPreview = 'data:image/jpeg;base64,DEMO'
store.draft.recipient = 'Penerima demo'
store.draft.pin = '000000'
assert.equal((await store.saveRecord()).ok, false)
store.draft.pin = '123456'
blocked = true
assert.equal((await store.saveRecord()).ok, false)
assert.equal(store.activeDelivery.status, 'IN_TRANSIT', 'failed storage must not finish delivery')
assert.equal(store.proofs.length, 0, 'save must be atomic')
blocked = false
assert.equal((await store.saveRecord()).ok, true)
assert.equal(store.activeDelivery.status, 'DELIVERED')
assert.equal((await store.saveRecord()).ok, false, 'duplicate proof must fail')
const restored = reactive(useDeliveryStore())
assert.equal(restored.recordSaved, true)
assert.equal(restored.draft.recipient, 'Penerima demo')
await restored.setOnline(true, true)
assert.equal(restored.syncFailed, true)
assert.equal(restored.syncComplete, false, 'failure simulation must fail proof upload, not only contact log')
await restored.sync()
assert.equal(restored.pendingSync.length, 0)
assert.equal(restored.syncComplete, true)
restored.selectDelivery('PKG-08423')
restored.draft.selectedDeliveryStatus = 'Gagal kirim'
assert.equal((await restored.saveRecord()).ok, false)
restored.draft.failureReason = 'Paket ditolak'
assert.equal((await restored.saveRecord()).ok, true)
assert.equal(restored.activeDelivery.status, 'FAILED')
assert.equal(restored.summary.delivered, 1)
assert.equal(restored.summary.failed, 1)
console.log('PASS: per-package drafts, pickup, queue, validation, atomic save, reload, failed sync, retry, failed delivery, summary')

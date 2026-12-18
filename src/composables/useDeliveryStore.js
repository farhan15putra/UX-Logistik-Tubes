import { computed, ref } from 'vue'
import { readDatabase, writeDatabase, needsRecovery, exportUnreadableData } from '../services/localStore.js'
import { processSyncQueue } from '../services/syncEngine.js'
import { hasCoordinates, ROUTE_HUB } from '../services/roadRoute.js'
import { normalizePhone } from '../services/phone.js'
import { readPhoto, savePhoto, removePhoto, readSyncQueue, saveSyncQueue, removeSyncQueue } from '../services/photoStore.js'
import { parseBackup } from '../services/backup.js'

export const statusLabels = { PENDING: 'Menunggu pickup', IN_TRANSIT: 'Dalam rute', DELIVERED: 'Terkirim', FAILED: 'Gagal kirim', FAILED_ATTEMPT: 'Kunjungan ulang', WAITING_ON_SITE: 'Menunggu di lokasi' }
const freshDraft = () => ({ photoPreview: '', photoName: '', selectedDeliveryStatus: 'Terkirim ke penerima', verificationComplete: false, scheduledResponse: '', recipient: '', signature: '', pin: '', failureReason: '', notes: '', checklist: { address: false, photo: false, status: false } })
const id = () => crypto.randomUUID()
const isFinal = (delivery) => ['DELIVERED', 'FAILED'].includes(delivery.status)
const isOnRoute = (delivery) => ['IN_TRANSIT', 'WAITING_ON_SITE'].includes(delivery.status)
const deliveryOutcomes = ['Terkirim ke penerima', 'Titip satpam / tetangga', 'Depan rumah (izin penerima)', 'Gagal kirim']

export function useDeliveryStore() {
  const initial = readDatabase()
  initial.app_state ||= {}
  initial.profile ||= { name: 'Farhan', courierId: '', vehicle: 'Motor', plate: '', availability: 'active', language: 'id', notifications: true, dispatcher: '' }
  initial.deliveries.forEach((delivery) => {
    if (delivery.street_address === '[DATA PROTOTIPE]') {
      const index = initial.deliveries.indexOf(delivery)
      Object.assign(delivery, { recipient_name: `Penerima contoh ${index + 1}`, street_address: `Alamat contoh, Jalan Cendana No. ${index + 1} (simulasi)`, block_number: `C-${index + 1}`, latitude: -6.2146 + index * 0.0012, longitude: 106.8451 + (index % 3) * 0.0015, landmarks: ['Patokan contoh: gerbang komplek'], access_notes: 'Petunjuk simulasi: masuk melalui gerbang komplek, ikuti nomor rumah. Bukan alamat pengiriman nyata.', demo: true })
    }
    delivery.draft = { ...freshDraft(), ...delivery.draft, checklist: { ...freshDraft().checklist, ...delivery.draft?.checklist } }
    delivery.route_order ??= initial.deliveries.indexOf(delivery) + 1
  })
  if (initial.deliveries.find((item) => item.id === initial.app_state.activeDeliveryId)?.status === 'PENDING') {
    const first = initial.deliveries.filter(isOnRoute).sort((a, b) => a.route_order - b.route_order)[0]
    if (first) initial.app_state.activeDeliveryId = first.id
  }
  const previous = initial.deliveries.find((item) => item.id === initial.app_state.activeDeliveryId)
  if (previous && !previous.draft.photoPreview && initial.app_state.photoPreview) Object.assign(previous.draft, { photoPreview: initial.app_state.photoPreview, photoName: initial.app_state.photoName, verificationComplete: initial.app_state.verificationComplete, scheduledResponse: initial.app_state.scheduledResponse ? 'Jadwal prototipe sebelumnya' : '' })
  const db = ref(initial)
  const isOnline = ref(typeof navigator === 'undefined' || navigator.onLine)
  const syncing = ref(false)
  const storageError = ref('')
  const recoveryNeeded = ref(needsRecovery())
  const mediaBusy = ref(false)
  const mediaError = ref('')
  const queueReady = ref(!initial.syncQueueKey && !initial.sync_queue.length)
  let queueWriting = false
  const storageUsage = ref('Memeriksa penyimpanan...')
  const now = ref(Date.now())
  const deliveries = computed(() => db.value.deliveries)
  const activeDelivery = computed(() => deliveries.value.find((item) => item.id === db.value.app_state.activeDeliveryId) || deliveries.value[0])
  const profile = computed(() => db.value.profile)
  const draft = computed(() => activeDelivery.value.draft)
  const proofs = computed(() => db.value.delivery_proofs)
  const activeProof = computed(() => proofs.value.findLast((proof) => proof.delivery_id === activeDelivery.value.id))
  const pendingSync = computed(() => db.value.sync_queue.filter((item) => item.sync_status !== 'SYNCED'))
  const syncFailed = computed(() => pendingSync.value.some((item) => item.sync_status === 'FAILED'))
  const recordSaved = computed(() => Boolean(activeProof.value))
  const syncComplete = computed(() => activeProof.value?.sync_status === 'SYNCED')
  const activeSyncFailed = computed(() => activeProof.value?.sync_status === 'FAILED')
  const queueDeliveries = computed(() => deliveries.value.filter((item) => item.status === 'FAILED_ATTEMPT'))
  const routeDeliveries = computed(() => deliveries.value.filter(isOnRoute).sort((a, b) => a.route_order - b.route_order))
  const pendingPickup = computed(() => deliveries.value.filter((item) => item.status === 'PENDING'))
  const historyEntries = computed(() => [...(db.value.app_state.historyEntries || [])])
  const notifications = computed(() => db.value.app_state.notifications || [])
  const remainingCount = computed(() => deliveries.value.filter((item) => !isFinal(item)).length)
  const totalDeliveries = computed(() => deliveries.value.length)
  const completedPercent = computed(() => totalDeliveries.value ? Math.round(deliveries.value.filter((item) => item.status === 'DELIVERED').length / totalDeliveries.value * 100) : 0)
  const summary = computed(() => ({ delivered: deliveries.value.filter((item) => item.status === 'DELIVERED').length, failed: deliveries.value.filter((item) => item.status === 'FAILED').length, pending: remainingCount.value }))
  const unreadCount = computed(() => notifications.value.filter((item) => typeof item === 'string' || !item.read).length)
  const routeLabel = computed(() => isOnline.value ? 'Online' : 'Offline')
  const dueReminders = computed(() => deliveries.value.flatMap((delivery) => {
    if (isFinal(delivery)) return []
    return [['confirmation', delivery.draft.scheduledResponse, delivery.draft.confirmationAcknowledgedAt], ['revisit', delivery.scheduled_at, delivery.revisitAcknowledgedAt]].filter(([, date, acknowledged]) => date && date !== acknowledged && Number.isFinite(Date.parse(date)) && Date.parse(date) <= now.value).map(([type, date]) => ({ id: `${delivery.id}-${type}`, deliveryId: delivery.id, type, date, label: type === 'confirmation' ? 'Konfirmasi penerima jatuh tempo' : 'Kunjungan ulang jatuh tempo' }))
  }))
  const syncLabel = computed(() => !queueReady.value ? 'Antrean belum dimuat' : syncing.value ? 'Sedang sinkronisasi' : syncFailed.value ? 'Sinkronisasi perlu dicoba ulang' : pendingSync.value.length ? (isOnline.value ? 'Menunggu sinkronisasi' : 'Menunggu jaringan') : proofs.value.length ? 'Sinkronisasi berhasil' : 'Belum ada data lokal')

  const snapshot = () => JSON.parse(JSON.stringify(db.value))
  function publish(next, recovering = false) {
    if (!writeDatabase(next, recovering, db.value.syncQueueKey || '')) {
      storageError.value = recoveryNeeded.value ? 'Data lama tidak bisa dibaca. Ekspor data mentah lalu pulihkan backup lewat Pengaturan. Data lama tidak ditimpa.' : 'Data belum tersimpan. Muat ulang jika Nexgistic terbuka di tab lain, atau ekspor backup jika penyimpanan penuh.'
      return false
    }
    storageError.value = ''
    db.value = next
    return true
  }
  function commit(change) {
    if (queueWriting) { storageError.value = 'Penyimpanan antrean sedang berjalan. Coba lagi.'; return false }
    const next = snapshot()
    change(next)
    return publish(next)
  }
  async function publishQueue(next, recovering = false) {
    const previousKey = db.value.syncQueueKey
    const key = id()
    queueWriting = true
    let saved = false
    try {
      // ponytail: commit pointer last so a failed write leaves the previous queue and proof metadata intact. Move the whole snapshot to IndexedDB for multi-tab writes.
      await saveSyncQueue(key, next.sync_queue)
      next.syncQueueKey = key
      saved = publish(next, recovering)
      if (saved) queueReady.value = true
      return saved
    } catch {
      storageError.value = 'Antrean gagal disimpan di perangkat. Data lama tidak ditimpa. Coba lagi.'
      return false
    } finally {
      queueWriting = false
      const unused = saved ? previousKey : key
      if (unused) await removeSyncQueue(unused).catch(() => {})
    }
  }
  async function commitQueue(change) {
    if (!queueReady.value || queueWriting || mediaBusy.value || recoveryNeeded.value) {
      storageError.value = 'Antrean belum siap. Tunggu penyimpanan atau muat ulang aplikasi.'
      return false
    }
    const next = snapshot()
    change(next)
    return publishQueue(next)
  }
  function persist() { return commit(() => {}) }
  async function updateStorageUsage() {
    try {
      const estimate = await navigator.storage?.estimate()
      storageUsage.value = estimate?.quota ? `${(estimate.usage / 1024 / 1024).toFixed(1)} MB terpakai dari perkiraan ${(estimate.quota / 1024 / 1024).toFixed(0)} MB penyimpanan browser.` : 'Kapasitas browser tidak tersedia. Simpan backup berkala.'
    } catch { storageUsage.value = 'Kapasitas browser tidak bisa dibaca. Simpan backup berkala.' }
  }
  async function initializeMedia() {
    if (mediaBusy.value || recoveryNeeded.value) return
    mediaBusy.value = true; mediaError.value = ''
    const migrated = new Map()
    try {
      if (db.value.syncQueueKey) {
        const queue = await readSyncQueue(db.value.syncQueueKey)
        if (!Array.isArray(queue)) throw new Error('Antrean sinkronisasi tidak ditemukan. Muat ulang atau pulihkan dari backup.')
        db.value.sync_queue = queue
        queueReady.value = true
      } else if (db.value.sync_queue.length && !await publishQueue(snapshot())) {
        throw new Error(storageError.value)
      } else queueReady.value = true
      for (const record of [...deliveries.value.map((item) => item.draft), ...proofs.value]) {
        if (record.photoKey && !record.photoPreview) record.photoPreview = await readPhoto(record.photoKey)
        else if (record.photoPreview && !record.photoKey) {
          if (!migrated.has(record.photoPreview)) migrated.set(record.photoPreview, await savePhoto(record.photoPreview))
          record.photoKey = migrated.get(record.photoPreview)
        }
      }
      if (migrated.size) persist()
    } catch (error) { mediaError.value = error.message || 'Foto lokal gagal dimuat. Pulihkan backup lewat Pengaturan.' }
    finally { mediaBusy.value = false; await updateStorageUsage() }
  }
  async function setDraftPhoto(photoPreview, photoName) {
    if (mediaBusy.value || recordSaved.value) return false
    mediaBusy.value = true; mediaError.value = ''
    const deliveryId = activeDelivery.value.id
    try {
      const photoKey = await savePhoto(photoPreview)
      const previousKey = deliveries.value.find((item) => item.id === deliveryId)?.draft.photoKey
      const saved = commit((next) => { const target = next.deliveries.find((item) => item.id === deliveryId); Object.assign(target.draft, { photoPreview, photoName, photoKey }); target.draft.checklist.photo = true })
      const unusedKey = saved ? previousKey : photoKey
      if (unusedKey && ![...deliveries.value.map((item) => item.draft), ...proofs.value].some((record) => record.photoKey === unusedKey)) await removePhoto(unusedKey).catch(() => {})
      return saved
    } catch (error) { mediaError.value = error.message || 'Foto gagal disimpan. Foto sebelumnya tetap tersimpan.'; return false }
    finally { mediaBusy.value = false; await updateStorageUsage() }
  }
  function advanceRoute() {
    const next = routeDeliveries.value.find((delivery) => delivery.route_order > activeDelivery.value.route_order) || routeDeliveries.value[0]
    return !next || selectDelivery(next.id)
  }
  function tickReminders() { now.value = Date.now() }
  function acknowledgeReminder(reminder) {
    return commit((next) => {
      const delivery = next.deliveries.find((item) => item.id === reminder.deliveryId)
      if (!delivery) return
      if (reminder.type === 'confirmation') delivery.draft.confirmationAcknowledgedAt = reminder.date
      else delivery.revisitAcknowledgedAt = reminder.date
      notice(next, `${reminder.deliveryId}: pengingat ${reminder.type === 'confirmation' ? 'konfirmasi' : 'kunjungan ulang'} ditandai ditangani.`)
    })
  }
  function notice(next, text) {
    next.app_state.notifications ||= []
    next.app_state.notifications.unshift({ id: id(), text, date: new Date().toISOString(), read: false })
  }
  function addNotification(text) { return commit((next) => notice(next, text)) }
  function selectDelivery(deliveryId) {
    if (!deliveries.value.some((item) => item.id === deliveryId)) return false
    return commit((next) => { next.app_state.activeDeliveryId = deliveryId })
  }
  function changeActive(change) { return commit((next) => change(next.deliveries.find((item) => item.id === activeDelivery.value.id), next)) }
  function changeActiveWithQueue(change) { return commitQueue((next) => change(next.deliveries.find((item) => item.id === activeDelivery.value.id), next)) }
  function registerContactAttempt() {
    return changeActive((delivery, next) => { delivery.unresponsive_count = (delivery.unresponsive_count || 0) + 1; notice(next, `Panggilan ${delivery.id} tidak dijawab (${delivery.unresponsive_count} percobaan).`) })
  }
  async function markException(type, scheduledAt = '') {
    if (!['IN_TRANSIT', 'WAITING_ON_SITE', 'FAILED_ATTEMPT'].includes(activeDelivery.value.status) || !['Tunggu di lokasi', 'Menunggu konfirmasi penerima', 'Jadwalkan ulang', 'Titipkan ke satpam / tetangga'].includes(type)) return false
    if (type === 'Jadwalkan ulang' && scheduledAt && (!Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())) return false
    return changeActiveWithQueue((delivery, next) => {
      delivery.exception_type = type
      delivery.scheduled_at = scheduledAt
      delivery.status = type === 'Tunggu di lokasi' ? 'WAITING_ON_SITE' : 'FAILED_ATTEMPT'
      notice(next, `${delivery.id}: ${type}${scheduledAt ? `, ${new Date(scheduledAt).toLocaleString('id-ID')}` : ''}.`)
      next.sync_queue.push({ queue_id: id(), payload_type: 'EXCEPTION_LOG', payload_json: { delivery_id: delivery.id, reason: type }, sync_status: 'PENDING_SYNC', retry_count: 0 })
    })
  }
  function revisit(deliveryId) {
    return commit((next) => {
      const delivery = next.deliveries.find((item) => item.id === deliveryId)
      if (!delivery || delivery.status !== 'FAILED_ATTEMPT') return
      delivery.status = 'IN_TRANSIT'
      delivery.scheduled_at = ''
      delivery.route_order = Math.max(...next.deliveries.map((item) => item.route_order)) + 1
      delivery.exception_type = ''
      next.app_state.activeDeliveryId = deliveryId
      notice(next, `${deliveryId} kembali ke akhir rute.`)
    })
  }
  async function sync(fail = false) {
    if (!isOnline.value || syncing.value || !queueReady.value || queueWriting || mediaBusy.value || !pendingSync.value.length) return false
    syncing.value = true
    try {
      // ponytail: retry once while Nexgistic is open; a real API needs backoff and idempotent uploads.
      let retried = false
      while (isOnline.value && pendingSync.value.length) {
        const result = await processSyncQueue(JSON.parse(JSON.stringify(pendingSync.value)), { fail })
        if (!isOnline.value) return false
        const failed = result.some((item) => item.sync_status === 'FAILED')
        const saved = await commitQueue((next) => {
          const results = new Map(result.map((item) => [item.queue_id, item]))
          next.sync_queue = next.sync_queue.map((item) => results.get(item.queue_id) || item)
          for (const proof of next.delivery_proofs) {
            const tasks = next.sync_queue.filter((item) => item.payload_json.proof_id === proof.id)
            if (tasks.length) proof.sync_status = tasks.some((item) => item.sync_status === 'FAILED') ? 'FAILED' : tasks.every((item) => item.sync_status === 'SYNCED') ? 'SYNCED' : 'PENDING_SYNC'
          }
          notice(next, failed ? 'Simulasi sinkronisasi gagal. Bukti tetap aman di perangkat.' : 'Simulasi sinkronisasi selesai. Bukti tetap tersimpan di perangkat.')
        })
        if (!saved) return false
        fail = false
        if (failed) {
          if (retried) return false
          retried = true
          await new Promise((resolve) => setTimeout(resolve, 600))
        }
      }
      return !pendingSync.value.length
    } catch {
      storageError.value = 'Sinkronisasi gagal. Bukti lokal tetap tersimpan. Coba sinkronkan ulang.'
      return false
    } finally { syncing.value = false }
  }
  async function setOnline(value, fail = false) { isOnline.value = value; if (value) await sync(fail) }
  async function saveRecord() {
    if (mediaBusy.value) return { ok: false, error: 'Tunggu penyimpanan foto selesai.' }
    const data = draft.value
    const failed = data.selectedDeliveryStatus === 'Gagal kirim'
    if (!deliveryOutcomes.includes(data.selectedDeliveryStatus)) return { ok: false, error: 'Pilih status pengiriman yang tersedia.' }
    if (recordSaved.value || isFinal(activeDelivery.value)) return { ok: false, error: 'Paket sudah memiliki catatan akhir.' }
    if (!['IN_TRANSIT', 'WAITING_ON_SITE', 'FAILED_ATTEMPT'].includes(activeDelivery.value.status)) return { ok: false, error: 'Konfirmasi pickup di hub sebelum mencatat hasil pengiriman.' }
    if (!failed && !data.photoPreview) return { ok: false, error: 'Ambil foto bukti terlebih dahulu.' }
    if (failed && !data.failureReason) return { ok: false, error: 'Pilih alasan gagal kirim.' }
    if (!failed && data.pin && data.pin !== '123456') return { ok: false, error: 'PIN simulasi tidak cocok. Gunakan 123456.' }
    const proofId = id()
    const saved = await changeActiveWithQueue((delivery, next) => {
      const date = new Date().toISOString()
      next.delivery_proofs.push({ id: proofId, delivery_id: delivery.id, ...delivery.draft, captured_at: date, sync_status: 'PENDING_SYNC' })
      delivery.status = failed ? 'FAILED' : 'DELIVERED'
      delivery.draft.checklist.status = true
      delivery.exception_type = ''
      next.app_state.historyEntries ||= []
      next.app_state.historyEntries.unshift({ id: delivery.id, proofId, status: data.selectedDeliveryStatus, recipient: data.recipient, reason: data.failureReason, date })
      for (const payload_type of ['UPLOAD_PROOF', 'UPDATE_STATUS']) next.sync_queue.push({ queue_id: id(), payload_type, payload_json: { proof_id: proofId, delivery_id: delivery.id, status: delivery.status }, sync_status: 'PENDING_SYNC', retry_count: 0 })
      notice(next, `${delivery.id}: ${data.selectedDeliveryStatus}. Bukti tersimpan di perangkat.`)
    })
    if (saved && isOnline.value) await sync()
    return { ok: saved, error: saved ? '' : storageError.value }
  }
  function toggleVerification() { return changeActive((delivery) => { delivery.draft.verificationComplete = !delivery.draft.verificationComplete; delivery.draft.checklist.address = delivery.draft.verificationComplete }) }
  function scheduleResponse(value) {
    if (!value || !Number.isFinite(Date.parse(value)) || Date.parse(value) <= Date.now()) return false
    return changeActive((delivery, next) => { delivery.draft.scheduledResponse = value; notice(next, `Simulasi konfirmasi ${delivery.id} dijadwalkan ${new Date(value).toLocaleString('id-ID')}.`) })
  }
  function pickup(code) {
    const normalized = code.trim().toUpperCase()
    const delivery = deliveries.value.find((item) => item.id === normalized)
    if (!delivery) return { ok: false, error: 'Resi tidak ada dalam manifest hub. Coba PKG-08422.' }
    if (delivery.status !== 'PENDING') return { ok: false, error: 'Paket sudah diambil atau sudah diproses.' }
    const choosePickedUp = !routeDeliveries.value.length || activeDelivery.value.status === 'PENDING'
    const ok = commit((next) => { const item = next.deliveries.find((item) => item.id === normalized); item.status = 'IN_TRANSIT'; item.picked_up_at = new Date().toISOString(); if (choosePickedUp) next.app_state.activeDeliveryId = item.id; notice(next, `Pickup ${normalized} dikonfirmasi di hub.`) })
    return { ok, error: ok ? '' : storageError.value }
  }
  function saveProfile(values) {
    if (!values.name.trim() || !values.vehicle.trim()) return false
    if (values.dispatcher && !normalizePhone(values.dispatcher)) return false
    return commit((next) => { next.profile = { ...next.profile, ...values, dispatcher: values.dispatcher ? normalizePhone(values.dispatcher) : '', name: values.name.trim() } })
  }
  function markNotificationsRead() { return commit((next) => { next.app_state.notifications = notifications.value.map((item) => typeof item === 'string' ? { id: id(), text: item, read: true } : { ...item, read: true }) }) }
  function download(source, filename) {
    const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function exportData() {
    try {
      if (recoveryNeeded.value) { download(exportUnreadableData(), 'nexgistic-data-mentah.json'); return true }
      if (mediaBusy.value || queueWriting || !queueReady.value) throw new Error('Tunggu foto dan antrean siap sebelum mengekspor.')
      const backup = snapshot()
      delete backup.syncQueueKey
      for (const record of [...backup.deliveries.map((item) => item.draft), ...backup.delivery_proofs]) {
        if (record.photoKey && !record.photoPreview) record.photoPreview = await readPhoto(record.photoKey)
        delete record.photoKey
      }
      download(JSON.stringify(backup, null, 2), 'nexgistic-data.json')
      return true
    } catch (error) { storageError.value = error.message || 'Ekspor gagal. Data tetap tersimpan.'; return false }
  }
  async function importData(source) {
    if (mediaBusy.value || syncing.value || queueWriting) return { ok: false, error: 'Tunggu penyimpanan atau sinkronisasi selesai.' }
    mediaBusy.value = true
    const stagedKeys = []
    const previousKeys = new Set([...deliveries.value.map((item) => item.draft), ...proofs.value].map((record) => record.photoKey).filter(Boolean))
    let saved = false
    try {
      const restored = parseBackup(source)
      const migrated = new Map()
      for (const delivery of restored.deliveries) delivery.draft = { ...freshDraft(), ...delivery.draft, checklist: { ...freshDraft().checklist, ...delivery.draft?.checklist } }
      restored.profile ||= { name: 'Farhan', courierId: '', vehicle: 'Motor', plate: '', availability: 'active', language: 'id', notifications: true, dispatcher: '' }
      restored.deliveries.forEach((delivery, index) => { delivery.route_order ??= index + 1 })
      const currentRoute = restored.deliveries.filter(isOnRoute).sort((a, b) => a.route_order - b.route_order)
      if (!restored.app_state.activeDeliveryId) restored.app_state.activeDeliveryId = (currentRoute[0] || restored.deliveries[0]).id
      for (const record of [...restored.deliveries.map((item) => item.draft), ...restored.delivery_proofs]) {
        if (!record.photoPreview) continue
        if (!migrated.has(record.photoPreview)) { const key = await savePhoto(record.photoPreview); migrated.set(record.photoPreview, key); stagedKeys.push(key) }
        record.photoKey = migrated.get(record.photoPreview)
      }
      if (!await publishQueue(restored, true)) throw new Error(storageError.value)
      saved = true
      db.value = restored; recoveryNeeded.value = false; storageError.value = ''; mediaError.value = ''; tickReminders()
      await Promise.allSettled([...previousKeys].map(removePhoto))
      return { ok: true }
    } catch (error) { return { ok: false, error: error.message || 'Impor gagal. Data sebelumnya tidak diganti.' } }
    finally { if (!saved) await Promise.allSettled(stagedKeys.map(removePhoto)); mediaBusy.value = false; await updateStorageUsage() }
  }
  function optimizeRoute() {
    const located = routeDeliveries.value.filter(hasCoordinates)
    if (located.length < 2) return false
    const ordered = []; let position = ROUTE_HUB
    while (located.length) {
      located.sort((a, b) => Math.hypot(a.latitude - position.latitude, a.longitude - position.longitude) - Math.hypot(b.latitude - position.latitude, b.longitude - position.longitude))
      position = located.shift(); ordered.push(position.id)
    }
    return commit((next) => { const ids = [...ordered, ...routeDeliveries.value.filter((item) => !ordered.includes(item.id)).map((item) => item.id)]; ids.forEach((key, index) => { next.deliveries.find((item) => item.id === key).route_order = index + 1 }); notice(next, 'Urutan simulasi disusun berdasarkan jarak garis lurus, bukan lalu lintas atau rute jalan.') })
  }
  return { deliveries, activeDelivery, draft, profile, proofs, activeProof, pendingSync, syncing, syncFailed, activeSyncFailed, recordSaved, syncComplete, queueDeliveries, routeDeliveries, pendingPickup, historyEntries, notifications, unreadCount, remainingCount, totalDeliveries, completedPercent, summary, isOnline, routeLabel, syncLabel, storageError, recoveryNeeded, mediaBusy, mediaError, storageUsage, dueReminders, tickReminders, acknowledgeReminder, initializeMedia, setDraftPhoto, updateStorageUsage, advanceRoute, persist, addNotification, selectDelivery, registerContactAttempt, markException, revisit, saveRecord, sync, setOnline, toggleVerification, scheduleResponse, pickup, saveProfile, markNotificationsRead, exportData, importData, optimizeRoute }
}

import { computed, ref } from 'vue'
import { readDatabase, writeDatabase } from '../services/localStore.js'
import { processSyncQueue } from '../services/syncEngine.js'

export const statusLabels = { PENDING: 'Menunggu pickup', IN_TRANSIT: 'Dalam rute', DELIVERED: 'Terkirim', FAILED: 'Gagal kirim', FAILED_ATTEMPT: 'Kunjungan ulang', WAITING_ON_SITE: 'Menunggu di lokasi' }
const freshDraft = () => ({ photoPreview: '', photoName: '', selectedDeliveryStatus: 'Terkirim ke penerima', verificationComplete: false, scheduledResponse: '', recipient: '', signature: '', pin: '', failureReason: '', notes: '', checklist: { address: false, photo: false, status: false } })
const id = () => crypto.randomUUID()
const isFinal = (delivery) => ['DELIVERED', 'FAILED'].includes(delivery.status)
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
  const previous = initial.deliveries.find((item) => item.id === initial.app_state.activeDeliveryId)
  if (previous && !previous.draft.photoPreview && initial.app_state.photoPreview) Object.assign(previous.draft, { photoPreview: initial.app_state.photoPreview, photoName: initial.app_state.photoName, verificationComplete: initial.app_state.verificationComplete, scheduledResponse: initial.app_state.scheduledResponse ? 'Jadwal prototipe sebelumnya' : '' })
  const db = ref(initial)
  const isOnline = ref(typeof navigator === 'undefined' || navigator.onLine)
  const syncing = ref(false)
  const storageError = ref('')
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
  const queueDeliveries = computed(() => deliveries.value.filter((item) => item.status === 'FAILED_ATTEMPT'))
  const routeDeliveries = computed(() => deliveries.value.filter((item) => !isFinal(item) && item.status !== 'FAILED_ATTEMPT').sort((a, b) => a.route_order - b.route_order))
  const historyEntries = computed(() => [...(db.value.app_state.historyEntries || [])])
  const notifications = computed(() => db.value.app_state.notifications || [])
  const remainingCount = computed(() => deliveries.value.filter((item) => !isFinal(item)).length)
  const totalDeliveries = computed(() => deliveries.value.length)
  const completedPercent = computed(() => totalDeliveries.value ? Math.round(deliveries.value.filter((item) => item.status === 'DELIVERED').length / totalDeliveries.value * 100) : 0)
  const summary = computed(() => ({ delivered: deliveries.value.filter((item) => item.status === 'DELIVERED').length, failed: deliveries.value.filter((item) => item.status === 'FAILED').length, pending: remainingCount.value }))
  const unreadCount = computed(() => notifications.value.filter((item) => typeof item === 'string' || !item.read).length)
  const routeLabel = computed(() => isOnline.value ? 'Online' : 'Offline')
  const syncLabel = computed(() => syncing.value ? 'Sedang sinkronisasi' : syncFailed.value ? 'Sinkronisasi perlu dicoba ulang' : pendingSync.value.length ? 'Menunggu jaringan' : proofs.value.length ? 'Sinkronisasi berhasil' : 'Belum ada data lokal')

  function commit(change) {
    const next = JSON.parse(JSON.stringify(db.value))
    change(next)
    if (!writeDatabase(next)) {
      storageError.value = 'Penyimpanan perangkat tidak tersedia atau penuh. Data belum tersimpan. Kurangi ukuran foto lalu coba lagi.'
      return false
    }
    storageError.value = ''
    db.value = next
    return true
  }
  function persist() { return commit(() => {}) }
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
  function registerContactAttempt() {
    return changeActive((delivery, next) => { delivery.unresponsive_count = (delivery.unresponsive_count || 0) + 1; notice(next, `Panggilan ${delivery.id} tidak dijawab (${delivery.unresponsive_count} percobaan).`) })
  }
  function markException(type, scheduledAt = '') {
    if (isFinal(activeDelivery.value)) return false
    return changeActive((delivery, next) => {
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
      delivery.route_order = Math.max(...next.deliveries.map((item) => item.route_order)) + 1
      delivery.exception_type = ''
      next.app_state.activeDeliveryId = deliveryId
      notice(next, `${deliveryId} kembali ke akhir rute.`)
    })
  }
  async function sync(fail = false) {
    if (!isOnline.value || syncing.value || !pendingSync.value.length) return false
    syncing.value = true
    try {
      const result = await processSyncQueue(JSON.parse(JSON.stringify(pendingSync.value)), { fail })
      return commit((next) => {
        for (const item of result) {
          const index = next.sync_queue.findIndex((entry) => entry.queue_id === item.queue_id)
          if (index >= 0) next.sync_queue[index] = item
        }
        for (const proof of next.delivery_proofs) {
          const tasks = next.sync_queue.filter((item) => item.payload_json.proof_id === proof.id)
          if (tasks.length) proof.sync_status = tasks.every((item) => item.sync_status === 'SYNCED') ? 'SYNCED' : 'FAILED'
        }
        notice(next, fail ? 'Simulasi: sebagian data gagal disinkronkan. Bukti tetap aman di perangkat.' : 'Simulasi sinkronisasi selesai. Bukti tetap tersimpan di perangkat.')
      })
    } catch {
      storageError.value = 'Sinkronisasi gagal. Bukti lokal tetap tersimpan. Coba sinkronkan ulang.'
      return false
    } finally { syncing.value = false }
  }
  async function setOnline(value, fail = false) { isOnline.value = value; if (value) await sync(fail) }
  async function saveRecord() {
    const data = draft.value
    const failed = data.selectedDeliveryStatus === 'Gagal kirim'
    if (!deliveryOutcomes.includes(data.selectedDeliveryStatus)) return { ok: false, error: 'Pilih status pengiriman yang tersedia.' }
    if (recordSaved.value || isFinal(activeDelivery.value)) return { ok: false, error: 'Paket sudah memiliki catatan akhir.' }
    if (!failed && !data.photoPreview) return { ok: false, error: 'Ambil foto bukti terlebih dahulu.' }
    if (!failed && !data.recipient.trim()) return { ok: false, error: 'Isi nama penerima atau orang yang dititipi.' }
    if (failed && !data.failureReason) return { ok: false, error: 'Pilih alasan gagal kirim.' }
    if (!failed && data.pin && data.pin !== '123456') return { ok: false, error: 'PIN simulasi tidak cocok. Gunakan 123456.' }
    const proofId = id()
    const saved = changeActive((delivery, next) => {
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
    const ok = commit((next) => { const item = next.deliveries.find((item) => item.id === normalized); item.status = 'IN_TRANSIT'; item.picked_up_at = new Date().toISOString(); notice(next, `Pickup ${normalized} dikonfirmasi di hub.`) })
    return { ok, error: ok ? '' : storageError.value }
  }
  function saveProfile(values) {
    if (!values.name.trim() || !values.vehicle.trim()) return false
    if (values.dispatcher && !/^\+?\d{8,15}$/.test(values.dispatcher)) return false
    return commit((next) => { next.profile = { ...next.profile, ...values, name: values.name.trim() } })
  }
  function markNotificationsRead() { return commit((next) => { next.app_state.notifications = notifications.value.map((item) => typeof item === 'string' ? { id: id(), text: item, read: true } : { ...item, read: true }) }) }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(db.value, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'nexgistic-data.json'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function optimizeRoute() {
    const located = routeDeliveries.value.filter((item) => item.latitude && item.longitude)
    if (located.length < 2) return false
    const ordered = []; let position = { latitude: -6.2146, longitude: 106.8451 }
    while (located.length) {
      located.sort((a, b) => Math.hypot(a.latitude - position.latitude, a.longitude - position.longitude) - Math.hypot(b.latitude - position.latitude, b.longitude - position.longitude))
      position = located.shift(); ordered.push(position.id)
    }
    return commit((next) => { const ids = [...ordered, ...routeDeliveries.value.filter((item) => !ordered.includes(item.id)).map((item) => item.id)]; ids.forEach((key, index) => { next.deliveries.find((item) => item.id === key).route_order = index + 1 }); notice(next, 'Urutan simulasi disusun berdasarkan jarak garis lurus, bukan lalu lintas atau rute jalan.') })
  }
  return { deliveries, activeDelivery, draft, profile, proofs, activeProof, pendingSync, syncing, syncFailed, recordSaved, syncComplete, queueDeliveries, routeDeliveries, historyEntries, notifications, unreadCount, remainingCount, totalDeliveries, completedPercent, summary, isOnline, routeLabel, syncLabel, storageError, persist, addNotification, selectDelivery, registerContactAttempt, markException, revisit, saveRecord, sync, setOnline, toggleVerification, scheduleResponse, pickup, saveProfile, markNotificationsRead, exportData, optimizeRoute }
}

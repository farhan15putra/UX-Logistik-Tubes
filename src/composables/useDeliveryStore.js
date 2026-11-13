import { computed, ref } from 'vue'
import { addProof, enqueue, getDeliveries, getDelivery, readAppState, saveAppState, updateDelivery } from '../services/localStore'
import { processSyncQueue } from '../services/syncEngine'

export function useDeliveryStore() {
  const state = readAppState()
  const isOnline = ref(false)
  const recordSaved = ref(state.recordSaved)
  const syncComplete = ref(state.syncComplete)
  const exceptionMoved = ref(state.exceptionMoved)
  const exceptionType = ref(state.exceptionType)
  const selectedDeliveryStatus = ref(state.selectedDeliveryStatus)
  const photoPreview = ref(state.photoPreview)
  const photoName = ref(state.photoName)
  const scheduledResponse = ref(state.scheduledResponse)
  const verificationComplete = ref(state.verificationComplete)
  const oneTapStatus = ref(state.oneTapStatus)
  const checklist = ref(state.checklist)
  const historyEntries = ref(state.historyEntries)
  const notifications = ref(state.notifications)
  const storageError = ref('')
  const deliveries = ref(getDeliveries())
  const activeDelivery = ref(getDelivery(state.activeDeliveryId || 'PKG-08421'))
  let recordProofId = state.recordProofId || ''
  const contactAttempts = ref(state.contactAttempts ?? activeDelivery.value.unresponsive_count ?? 0)

  const remainingCount = computed(() => deliveries.value.filter((delivery) => delivery.status !== 'DELIVERED').length)
  const totalDeliveries = computed(() => deliveries.value.length)
  const completedPercent = computed(() => totalDeliveries.value ? Math.round(((totalDeliveries.value - remainingCount.value) / totalDeliveries.value) * 100) : 0)
  const routeLabel = computed(() => (isOnline.value ? 'Online' : 'Offline'))
  const syncLabel = computed(() => syncComplete.value ? 'Sinkronisasi berhasil' : recordSaved.value ? 'Menunggu jaringan' : 'Belum ada data lokal')
  const completedChecklist = computed(() => Object.values(checklist.value).filter(Boolean).length)

  function persist() {
    const saved = saveAppState({ recordSaved: recordSaved.value, syncComplete: syncComplete.value, exceptionMoved: exceptionMoved.value, exceptionType: exceptionType.value, contactAttempts: contactAttempts.value, activeDeliveryId: activeDelivery.value.id, recordProofId, selectedDeliveryStatus: selectedDeliveryStatus.value, photoPreview: photoPreview.value, photoName: photoName.value, scheduledResponse: scheduledResponse.value, verificationComplete: verificationComplete.value, oneTapStatus: oneTapStatus.value, checklist: checklist.value, historyEntries: historyEntries.value, notifications: notifications.value })
    if (!saved) storageError.value = 'Penyimpanan perangkat penuh. Data belum tersimpan.'
    return saved
  }

  function addNotification(text) {
    notifications.value.unshift(text)
    persist()
  }

  function selectDelivery(id) {
    const delivery = deliveries.value.find((item) => item.id === id)
    if (!delivery) return
    activeDelivery.value = delivery
    contactAttempts.value = delivery.unresponsive_count || 0
    recordProofId = ''
    recordSaved.value = false
    syncComplete.value = false
    photoPreview.value = ''
    photoName.value = ''
    checklist.value = { address: false, photo: false, status: false }
    oneTapStatus.value = delivery.status === 'DELIVERED' ? 'Terkirim' : 'Belum diproses'
    persist()
  }

  function markDelivered() {
    oneTapStatus.value = oneTapStatus.value === 'Terkirim' ? 'Belum diproses' : 'Terkirim'
    checklist.value = { ...checklist.value, status: oneTapStatus.value === 'Terkirim' }
    updateDelivery(activeDelivery.value.id, { status: oneTapStatus.value === 'Terkirim' ? 'DELIVERED' : 'IN_TRANSIT' })
    activeDelivery.value.status = oneTapStatus.value === 'Terkirim' ? 'DELIVERED' : 'IN_TRANSIT'
    addNotification(`Status ${activeDelivery.value.id}: ${oneTapStatus.value}.`)
  }

  function registerContactAttempt() {
    contactAttempts.value += 1
    updateDelivery(activeDelivery.value.id, { unresponsive_count: contactAttempts.value })
    persist()
  }

  function markException(type) {
    exceptionType.value = type
    exceptionMoved.value = true
    updateDelivery(activeDelivery.value.id, { status: 'FAILED_ATTEMPT', unresponsive_count: contactAttempts.value })
    activeDelivery.value.status = 'FAILED_ATTEMPT'
    activeDelivery.value.unresponsive_count = contactAttempts.value
    enqueue('EXCEPTION_LOG', { delivery_id: activeDelivery.value.id, reason: type })
    addNotification(`Status paket diubah menjadi: ${type}.`)
  }

  function saveRecord() {
    if (!photoPreview.value) return { ok: false, error: 'Ambil foto bukti terlebih dahulu.' }
    if (recordSaved.value) return { ok: false, error: 'Bukti pengiriman sudah tersimpan.' }
    const proofId = addProof({ delivery_id: activeDelivery.value.id, local_image_path: photoName.value, captured_at: new Date().toISOString(), sync_status: 'PENDING_SYNC', notes: selectedDeliveryStatus.value })
    const uploadQueueId = proofId && enqueue('UPLOAD_PROOF', { proof_id: proofId, delivery_id: activeDelivery.value.id, status: selectedDeliveryStatus.value })
    const statusQueueId = enqueue('UPDATE_STATUS', { delivery_id: activeDelivery.value.id, status: 'DELIVERED' })
    if (!proofId || !uploadQueueId || !statusQueueId) { storageError.value = 'Penyimpanan perangkat penuh. Bukti belum tersimpan.'; return { ok: false, error: storageError.value } }
    recordProofId = proofId
    recordSaved.value = true
    syncComplete.value = false
    checklist.value = { ...checklist.value, photo: true, status: true }
    historyEntries.value.unshift({ id: activeDelivery.value.id, status: selectedDeliveryStatus.value, date: new Date().toLocaleString('id-ID') })
    persist()
    return { ok: true }
  }

  async function setOnline(value) {
    isOnline.value = value
    if (value && recordSaved.value) {
      const result = await processSyncQueue(true)
      syncComplete.value = result.failed === 0
      persist()
      addNotification(syncComplete.value ? `Sinkronisasi ${activeDelivery.value.id} berhasil.` : 'Sebagian data gagal disinkronkan.')
    }
  }

  function toggleVerification() {
    verificationComplete.value = !verificationComplete.value
    checklist.value = { ...checklist.value, address: verificationComplete.value }
    persist()
  }

  function toggleSchedule() {
    scheduledResponse.value = !scheduledResponse.value
    persist()
  }

  return { deliveries, activeDelivery, remainingCount, totalDeliveries, completedPercent, isOnline, routeLabel, recordSaved, syncComplete, syncLabel, exceptionMoved, exceptionType, selectedDeliveryStatus, photoPreview, photoName, scheduledResponse, verificationComplete, oneTapStatus, checklist, historyEntries, notifications, contactAttempts, storageError, completedChecklist, persist, addNotification, selectDelivery, markDelivered, registerContactAttempt, markException, saveRecord, setOnline, toggleVerification, toggleSchedule }
}

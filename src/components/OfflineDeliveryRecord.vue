<script setup>
import { computed, onMounted, ref } from 'vue'
const props = defineProps({ store: Object })
defineEmits(['back', 'next', 'notify'])
const photoInput = ref(null)
const canvas = ref(null)
const error = ref('')
const saving = ref(false)
const reading = ref(false)
const failed = computed(() => props.store.draft.selectedDeliveryStatus === 'Gagal kirim')
const syncState = computed(() => {
  if (props.store.syncComplete) return { type: 'success', label: 'Sinkronisasi berhasil', help: 'Simulasi server menerima bukti. Tidak ada unggahan ke server nyata.' }
  if (props.store.activeSyncFailed) return { type: 'failed', label: 'Sinkronisasi belum berhasil', help: props.store.syncing ? 'Bukti tetap aman di perangkat. Aplikasi akan mencoba lagi.' : 'Bukti tetap aman di perangkat. Coba sinkronkan ulang saat online.' }
  if (props.store.syncing) return { type: 'sending', label: 'Sedang dikirim', help: 'Bukti tetap aman di perangkat selama sinkronisasi.' }
  return { type: 'waiting', label: props.store.isOnline ? 'Menunggu sinkronisasi' : 'Menunggu jaringan', help: 'Bukti aman di perangkat dan akan disinkronkan saat koneksi pulih.' }
})
let drawing = false
let strokes = false
function point(event) { const rect = canvas.value.getBoundingClientRect(); return [(event.clientX - rect.left) * canvas.value.width / rect.width, (event.clientY - rect.top) * canvas.value.height / rect.height] }
function start(event) {
  if (props.store.recordSaved) return
  drawing = true; canvas.value.setPointerCapture(event.pointerId)
  const context = canvas.value.getContext('2d'); context.beginPath(); context.moveTo(...point(event))
}
function draw(event) {
  if (!drawing) return
  const context = canvas.value.getContext('2d'); context.strokeStyle = '#111111'; context.lineWidth = 3; context.lineCap = 'round'; context.lineTo(...point(event)); context.stroke(); strokes = true
}
function stop() { if (!drawing) return; drawing = false; if (strokes) { props.store.draft.signature = canvas.value.toDataURL('image/png'); props.store.persist() } }
function clearSignature() { if (props.store.recordSaved) return; canvas.value.getContext('2d').clearRect(0, 0, canvas.value.width, canvas.value.height); props.store.draft.signature = ''; strokes = false; props.store.persist() }
async function handlePhoto(event) {
  const file = event.target.files?.[0]
  if (!file) return
  error.value = ''
  if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) { error.value = 'Pilih gambar maksimal 15 MB.'; return }
  reading.value = true
  const url = URL.createObjectURL(file)
  try {
    const image = new Image(); image.src = url; await image.decode()
    const preview = document.createElement('canvas'); const scale = Math.min(1, 1200 / Math.max(image.width, image.height))
    preview.width = Math.max(1, Math.round(image.width * scale)); preview.height = Math.max(1, Math.round(image.height * scale))
    preview.getContext('2d').drawImage(image, 0, 0, preview.width, preview.height)
    if (!await props.store.setDraftPhoto(preview.toDataURL('image/jpeg', 0.72), file.name)) error.value = props.store.mediaError || props.store.storageError
  } catch { error.value = 'Foto tidak bisa dibaca. Pilih JPEG, PNG, atau WebP lain.' }
  finally { URL.revokeObjectURL(url); reading.value = false; event.target.value = '' }
}
async function simulatePhoto() {
  const preview = document.createElement('canvas'); preview.width = 800; preview.height = 480
  const context = preview.getContext('2d'); context.fillStyle = '#f4f4ef'; context.fillRect(0, 0, 800, 480); context.fillStyle = '#111111'; context.font = 'bold 32px Arial'; context.fillText('FOTO SIMULASI', 48, 190); context.font = '24px Arial'; context.fillText(props.store.activeDelivery.id, 48, 240); context.fillText('Bukan bukti pengiriman nyata', 48, 290)
  if (!await props.store.setDraftPhoto(preview.toDataURL('image/jpeg', 0.7), 'foto-simulasi.jpg')) error.value = props.store.mediaError || props.store.storageError
}
async function save() {
  error.value = ''; saving.value = true
  try { const result = await props.store.saveRecord(); error.value = result.error || '' }
  finally { saving.value = false }
}
onMounted(() => {
  if (props.store.draft.signature && canvas.value) { const image = new Image(); image.onload = () => canvas.value?.getContext('2d').drawImage(image, 0, 0); image.src = props.store.draft.signature }
})
</script>
<template>
  <section class="record-page" aria-labelledby="record-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading"><div><h1 id="record-title">Bukti pengiriman</h1><p class="page-subtitle">{{ store.activeDelivery.id }} · {{ store.activeDelivery.recipient_name }}</p></div></div><div v-if="!store.isOnline" class="warning-banner">Mode offline, data disimpan di perangkat</div>
    <article class="content-card record-card"><p v-if="store.mediaBusy" role="status">Menyiapkan foto di penyimpanan perangkat...</p><p class="page-subtitle">Foto disimpan di IndexedDB. {{ store.storageUsage }}</p><fieldset :disabled="store.recordSaved || saving || store.mediaBusy" class="record-fields"><legend class="visually-hidden">Catatan hasil pengiriman</legend><label class="field-group">Status pengiriman<select v-model="store.draft.selectedDeliveryStatus" aria-label="Status pengiriman" @change="store.persist()"><option>Terkirim ke penerima</option><option>Titip satpam / tetangga</option><option>Depan rumah (izin penerima)</option><option>Gagal kirim</option></select></label><label v-if="failed" class="field-group">Alasan gagal kirim<select v-model="store.draft.failureReason" aria-label="Alasan gagal kirim" @change="store.persist()"><option value="">Pilih alasan</option><option>Penerima tidak ada</option><option>Alamat salah</option><option>Paket ditolak</option><option>Lokasi tidak dapat diakses</option></select></label>
      <input ref="photoInput" class="visually-hidden" type="file" accept="image/*" capture="environment" aria-label="Pilih foto bukti" @change="handlePhoto"><button class="photo-placeholder" type="button" :disabled="reading" @click="photoInput?.click()"><img v-if="store.draft.photoPreview" class="photo-preview" :src="store.draft.photoPreview" alt="Pratinjau foto bukti pengiriman"><template v-else><span class="camera-shape" aria-hidden="true"></span><strong>{{ reading ? 'Menyiapkan foto...' : 'Ambil foto bukti' }}</strong><span>{{ failed ? 'Opsional untuk gagal kirim' : 'Kamera atau galeri perangkat' }}</span></template></button><button class="text-button" type="button" @click="simulatePhoto">Gunakan foto simulasi</button><p v-if="store.draft.photoName" class="file-name">{{ store.draft.photoName }}</p>
      <label v-if="!failed" class="field-group">Nama penerima / orang yang dititipi (opsional)<input v-model="store.draft.recipient" maxlength="120" autocomplete="name" @change="store.persist()"></label><label class="field-group">Catatan pengiriman<textarea v-model="store.draft.notes" maxlength="1000" placeholder="Contoh: dititipkan di pos satpam dengan izin penerima" @change="store.persist()"></textarea></label>
      <div v-show="!failed" class="field-group"><strong>Tanda tangan penerima (opsional)</strong><p class="page-subtitle">Gambar di area ini. Nama penerima di atas menjadi alternatif aksesibel.</p><canvas ref="canvas" class="signature-pad" width="640" height="180" aria-label="Area tanda tangan penerima, opsional" @pointerdown="start" @pointermove="draw" @pointerup="stop" @pointercancel="stop"></canvas><button class="text-button" type="button" @click="clearSignature">Hapus tanda tangan</button></div><label v-if="!failed" class="field-group">PIN penerima, simulasi (opsional)<input v-model="store.draft.pin" inputmode="numeric" maxlength="6" placeholder="PIN demo: 123456" @change="store.persist()"><span class="page-subtitle">PIN tetap 123456 untuk uji UX, bukan verifikasi identitas.</span></label></fieldset>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p><button v-if="!store.recordSaved" class="primary-button full-button" type="button" :disabled="saving || reading || store.mediaBusy" @click="save">{{ saving ? 'Menyimpan bukti...' : 'Simpan bukti & status' }}</button>
      <div v-if="store.recordSaved" class="saved-state" :class="syncState.type" role="status">
        <strong>Data tersimpan di perangkat</strong>
        <span class="sync-status">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-if="syncState.type === 'success'" d="m5 12 4 4L19 6" />
            <path v-else-if="syncState.type === 'sending'" d="M4 12h15m-6-6 6 6-6 6" />
            <template v-else><circle cx="12" cy="12" r="9" /><path :d="syncState.type === 'failed' ? 'M12 7v6m0 4h.01' : 'M12 7v5l3 2'" /></template>
          </svg>
          {{ syncState.label }}
        </span>
        <p class="sync-help">{{ syncState.help }}</p>
      </div>
      <div v-if="store.pendingSync.length" class="inline-actions"><button v-if="!store.isOnline" class="secondary-button" type="button" :disabled="store.syncing" @click="store.setOnline(true)">Simulasikan koneksi pulih</button><button v-else class="secondary-button" type="button" :disabled="store.syncing" @click="store.sync()">Coba sinkronkan ulang</button><button class="text-button" type="button" :disabled="store.syncing" @click="store.setOnline(true, true)">Simulasikan gagal sinkron</button></div><button v-if="store.recordSaved" class="secondary-button full-button" type="button" @click="$emit('next')">{{ store.routeDeliveries.length ? 'Lanjut ke tujuan berikutnya' : 'Lihat ringkasan rute' }}</button>
    </article>
  </section>
</template>

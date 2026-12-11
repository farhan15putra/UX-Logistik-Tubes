<script setup>
import { onBeforeUnmount, ref } from 'vue'
const props = defineProps({ store: Object })
const emit = defineEmits(['back', 'notify'])
const code = ref('')
const feedback = ref('')
const success = ref(false)
const scanning = ref(false)
const video = ref(null)
let stream
let timer
function stop() { clearTimeout(timer); stream?.getTracks().forEach((track) => track.stop()); stream = null; scanning.value = false }
function confirm() { const result = props.store.pickup(code.value); success.value = result.ok; feedback.value = result.ok ? `${code.value.toUpperCase()} berhasil diambil dari hub.` : result.error; if (result.ok) emit('notify', feedback.value) }
async function scan() {
  feedback.value = ''; success.value = false
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { feedback.value = 'Pemindai kamera belum didukung browser ini. Masukkan resi manual atau gunakan simulasi.'; return }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); scanning.value = true
    await new Promise((resolve) => requestAnimationFrame(resolve)); video.value.srcObject = stream; await video.value.play()
    const detector = new window.BarcodeDetector()
    const detect = async () => {
      if (!scanning.value) return
      try { const results = await detector.detect(video.value); if (results.length) { code.value = results[0].rawValue; stop(); feedback.value = 'Resi terbaca. Cocokkan lalu konfirmasi pickup.'; return } }
      catch { stop(); feedback.value = 'Kode gagal dipindai. Gunakan input manual.'; return }
      timer = setTimeout(detect, 350)
    }
    await detect()
  } catch { stop(); feedback.value = 'Kamera tidak tersedia atau izin ditolak. Masukkan resi manual.' }
}
onBeforeUnmount(stop)
</script>
<template>
  <section><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading"><div><h1>Pickup di hub</h1><p class="page-subtitle">Cocokkan paket fisik dengan manifest sebelum berangkat.</p></div></div><article class="content-card form-stack"><h2>Scan barcode / QR resi</h2><p>Data prototipe. Simulasi mengisi resi berikutnya yang menunggu pickup.</p><video v-if="scanning" ref="video" class="scanner-video" muted playsinline aria-label="Pratinjau pemindai barcode"></video><div class="inline-actions"><button class="secondary-button" type="button" @click="scanning ? stop() : scan()">{{ scanning ? 'Hentikan kamera' : 'Buka pemindai kamera' }}</button><button class="text-button" type="button" @click="code = store.deliveries.find(item => item.status === 'PENDING')?.id || ''; feedback = code ? 'Simulasi resi terbaca. Konfirmasi pickup untuk menyimpan.' : 'Semua paket sudah diproses.'">Simulasikan scan</button></div><form class="form-stack" @submit.prevent="confirm"><label class="field-group">Nomor resi<input v-model="code" required maxlength="80" placeholder="PKG-08422" autocomplete="off"></label><button class="primary-button" type="submit">Konfirmasi pickup</button></form><p v-if="feedback" :class="success ? 'success-text' : 'field-error'" role="status">{{ feedback }}</p></article><article class="content-card"><h2>Menunggu pengambilan</h2><div class="pickup-manifest"><span v-for="delivery in store.deliveries.filter(item => item.status === 'PENDING')" :key="delivery.id">{{ delivery.id }}</span><p v-if="!store.deliveries.some(item => item.status === 'PENDING')">Semua paket dalam manifest sudah diproses.</p></div></article></section>
</template>

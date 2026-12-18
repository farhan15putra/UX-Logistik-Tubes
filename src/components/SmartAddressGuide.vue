<script setup>
import { reactive, ref } from 'vue'
import { normalizePhone } from '../services/phone.js'
const props = defineProps({ store: Object })
const emit = defineEmits(['back', 'open-navigation', 'notify'])
const schedule = ref('')
const error = ref('')
const editing = ref(false)
const fields = reactive({ street_address: props.store.activeDelivery.street_address, block_number: props.store.activeDelivery.block_number, latitude: props.store.activeDelivery.latitude ?? '', longitude: props.store.activeDelivery.longitude ?? '', phone_number: props.store.activeDelivery.phone_number, access_notes: props.store.activeDelivery.access_notes || '', landmarks: props.store.activeDelivery.landmarks.join('\n') })
function saveDetails() {
  if (String(fields.latitude).trim() === '' || String(fields.longitude).trim() === '') { error.value = 'Isi lintang dan bujur. Koordinat kosong tidak disimpan sebagai 0,0.'; return }
  const lat = Number(fields.latitude), lng = Number(fields.longitude)
  if (!fields.street_address.trim() || (fields.phone_number && !normalizePhone(fields.phone_number)) || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { error.value = 'Isi alamat, nomor telepon valid (08..., 62..., atau +kode negara), dan koordinat dalam rentang lintang ±90, bujur ±180.'; return }
  const delivery = props.store.activeDelivery
  const previous = { ...delivery }
  Object.assign(delivery, fields, { phone_number: fields.phone_number ? normalizePhone(fields.phone_number) : '', latitude: lat, longitude: lng, landmarks: fields.landmarks.split('\n').map((item) => item.trim()).filter(Boolean) })
  if (!props.store.persist()) { Object.assign(delivery, previous); error.value = props.store.storageError; return }
  error.value = ''; editing.value = false; emit('notify', 'Detail paket tersimpan.')
}
function saveSchedule() { error.value = props.store.scheduleResponse(schedule.value) ? '' : props.store.storageError || 'Pilih waktu konfirmasi setelah waktu sekarang.' }
</script>
<template>
  <section aria-labelledby="address-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading"><div><h1 id="address-title">Detail alamat</h1><p class="page-subtitle">{{ store.activeDelivery.id }} · {{ store.activeDelivery.recipient_name }}</p></div></div>
    <article class="content-card address-detail-card"><div v-if="store.activeDelivery.block_number" class="block-badge">BLOK {{ store.activeDelivery.block_number }}</div><p class="address">{{ store.activeDelivery.street_address }}</p><p class="page-subtitle">Resi {{ store.activeDelivery.id }} · {{ store.activeDelivery.phone_number || 'Nomor telepon belum tersedia' }}</p><div class="detail-divider"></div><h2>Petunjuk akses</h2><p class="route-instruction">{{ store.activeDelivery.access_notes || (store.activeDelivery.id === 'PKG-08421' ? 'Contoh: masuk gerbang utama, belok kanan, rumah kedua sebelah kiri.' : 'Petunjuk akses belum diisi. Konfirmasikan ke penerima.') }}</p><p class="landmark-help">Patokan (titik acuan): penanda di sekitar alamat, seperti gerbang biru atau minimarket.</p><div class="landmark-list"><div v-for="(landmark, index) in store.activeDelivery.landmarks" :key="landmark"><span class="list-marker">{{ index + 1 }}</span><span>{{ landmark }}</span></div></div><button class="text-button" type="button" :aria-expanded="editing" @click="editing = !editing">{{ editing ? 'Tutup perubahan detail' : 'Lengkapi detail paket' }}</button>
      <form v-if="editing" class="form-stack" @submit.prevent="saveDetails"><label class="field-group">Alamat<textarea v-model="fields.street_address" required maxlength="500"></textarea></label><label class="field-group">Blok / nomor rumah<input v-model="fields.block_number" maxlength="40"></label><label class="field-group">Nomor telepon<input v-model="fields.phone_number" type="tel" placeholder="628123456789"></label><div class="form-columns"><label class="field-group">Lintang (wajib)<input v-model="fields.latitude" required type="number" step="any" min="-90" max="90"></label><label class="field-group">Bujur (wajib)<input v-model="fields.longitude" required type="number" step="any" min="-180" max="180"></label></div><label class="field-group">Petunjuk akses<textarea v-model="fields.access_notes" maxlength="1000"></textarea></label><label class="field-group">Patokan, satu per baris<textarea v-model="fields.landmarks" maxlength="1000"></textarea></label><button class="primary-button" type="submit">Simpan detail paket</button></form>
      <div class="address-tools"><div class="tool-panel"><h2>Periksa sebelum berangkat</h2><p>Cocokkan blok, nomor rumah, dan patokan dengan penerima.</p><button class="primary-button" type="button" :aria-pressed="store.draft.verificationComplete" @click="store.toggleVerification()"><span v-if="store.draft.verificationComplete" aria-hidden="true">✓&nbsp;</span>{{ store.draft.verificationComplete ? 'Alamat terverifikasi' : 'Tandai sudah diperiksa' }}</button></div><form class="tool-panel" @submit.prevent="saveSchedule"><h2>Konfirmasi waktu penerima</h2><p>Simulasi lokal. Tidak mengirim pesan otomatis.</p><label class="field-group">Waktu konfirmasi<input v-model="schedule" type="datetime-local" required></label><button class="secondary-button" type="submit">Jadwalkan konfirmasi</button><p v-if="store.draft.scheduledResponse" role="status">Jadwal: {{ new Date(store.draft.scheduledResponse).toLocaleString('id-ID') }}</p></form></div><p v-if="error" class="field-error" role="alert">{{ error }}</p><button class="secondary-button full-button" type="button" @click="$emit('open-navigation')">Buka navigasi peta</button>
    </article>
  </section>
</template>

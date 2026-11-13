<script setup>
import { ref } from 'vue'

defineProps({ store: Object })
const photoInput = ref(null)
const saveError = ref('')
const emit = defineEmits(['back', 'connection-restored'])

function handlePhoto(event, store) {
  const file = event.target.files?.[0]
  if (!file) return
  store.photoName = file.name
  const reader = new FileReader()
  reader.onload = () => { store.photoPreview = reader.result; store.checklist = { ...store.checklist, photo: true }; store.persist() }
  reader.readAsDataURL(file)
}
</script>

<template>
  <section aria-labelledby="record-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading compact-heading"><div><span class="eyebrow">Offline Delivery Record</span><h1 id="record-title">Simpan bukti antar</h1></div></div><div class="warning-banner"><span class="warning-symbol" aria-hidden="true">!</span><span>Mode offline, data disimpan di perangkat</span></div><article class="content-card record-card"><input ref="photoInput" class="visually-hidden" type="file" accept="image/*" @change="handlePhoto($event, store)"><button class="photo-placeholder" type="button" @click="photoInput?.click()"><img v-if="store.photoPreview" class="photo-preview" :src="store.photoPreview" alt="Pratinjau foto bukti pengiriman"><template v-else><span class="camera-shape" aria-hidden="true"></span><strong>Ambil foto bukti</strong><span>Gunakan foto dari perangkat</span></template></button><div class="field-group"><span class="eyebrow">Status pengiriman</span><div class="status-options"><button v-for="status in ['Terkirim ke penerima', 'Titip satpam', 'Depan rumah']" :key="status" type="button" :class="{ selected: store.selectedDeliveryStatus === status }" @click="store.selectedDeliveryStatus = status; store.persist()">{{ status }}</button></div></div><button class="primary-button full-button" type="button" @click="saveError = store.saveRecord()?.error || ''">{{ store.recordSaved ? 'Bukti tersimpan' : 'Simpan bukti & status' }}</button><div v-if="saveError || store.storageError" class="state-card error-state" role="alert"><strong>{{ saveError || store.storageError }}</strong><p>Periksa foto dan ruang penyimpanan perangkat, lalu coba lagi.</p></div><span v-if="store.photoName" class="file-name">{{ store.photoName }}</span><div v-if="store.recordSaved" class="saved-state" role="status"><strong>Data tersimpan di perangkat</strong><span>{{ store.syncComplete ? 'Sinkronisasi berhasil' : 'Menunggu jaringan' }}</span></div></article><button v-if="store.recordSaved && !store.isOnline" class="secondary-button full-button" type="button" @click="$emit('connection-restored')">Simulasikan koneksi pulih</button></section>
</template>

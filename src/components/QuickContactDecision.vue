<script setup>
import { computed, ref } from 'vue'
import { normalizePhone } from '../services/phone.js'
const props = defineProps({ store: Object })
const emit = defineEmits(['back', 'continue', 'skip', 'notify', 'record'])
const scheduledAt = ref(props.store.activeDelivery.scheduled_at || '')
const error = ref('')
const saving = ref(false)
const template = ref('arrival')
const message = computed(() => `Halo, saya kurir untuk ${props.store.activeDelivery.id}. ${template.value === 'arrival' ? 'Saya sudah tiba di lokasi pengantaran. Mohon konfirmasi.' : 'Saya sedang menuju lokasi pengantaran. Apakah ada penerima di lokasi?'}`)
const phone = computed(() => normalizePhone(props.store.activeDelivery.phone_number))
function sendQuickMessage() {
  if (!phone.value) { error.value = 'Nomor penerima belum tersedia. Lengkapi lewat Detail alamat.'; return }
  window.open(`https://wa.me/${phone.value}?text=${encodeURIComponent(message.value)}`, '_blank', 'noopener,noreferrer')
  props.store.addNotification(`Templat WhatsApp ${props.store.activeDelivery.id} dibuka. Pengiriman pesan perlu dikonfirmasi di WhatsApp.`)
  emit('notify', 'WhatsApp dibuka. Tekan kirim di WhatsApp untuk mengirim pesan.')
}
const options = [
  { title: 'Tunggu di lokasi', result: 'Tetap di rute', help: 'Pilih jika penerima akan segera keluar.' },
  { title: 'Jadwalkan ulang', result: 'Masuk antrean kunjungan ulang', help: 'Pilih jika perlu datang kembali di akhir rute atau pada waktu yang dipilih.' },
  { title: 'Titipkan ke satpam / tetangga', result: 'Menunggu bukti titip', help: 'Pilih jika ada yang bisa menerima titipan. Paket masuk antrean sampai bukti dicatat.' },
]
async function choose(type) {
  if (type === 'Jadwalkan ulang' && scheduledAt.value && (!Number.isFinite(Date.parse(scheduledAt.value)) || Date.parse(scheduledAt.value) <= Date.now())) { error.value = 'Pilih waktu kunjungan ulang setelah waktu sekarang, atau kosongkan.'; return }
  error.value = ''
  saving.value = true
  try {
    if (await props.store.markException(type, type === 'Jadwalkan ulang' ? scheduledAt.value : '')) {
      emit('notify', `Status paket: ${type}.`)
      if (type === 'Menunggu konfirmasi penerima') emit('skip')
    }
    else error.value = props.store.storageError || 'Paket sudah selesai dan tidak bisa dipindah ke antrean.'
  } finally { saving.value = false }
}
</script>
<template>
  <section aria-labelledby="contact-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading"><div><h1 id="contact-title">Keputusan kontak</h1><p class="page-subtitle">{{ store.activeDelivery.id }} · {{ store.activeDelivery.recipient_name }}</p></div></div><div class="warning-banner" role="status">{{ store.activeDelivery.unresponsive_count ? `${store.activeDelivery.unresponsive_count} percobaan panggilan belum dijawab` : 'Belum ada catatan panggilan.' }}</div>
    <article class="content-card message-card"><h2>Hubungi penerima</h2><label class="field-group">Pesan cepat<select v-model="template"><option value="arrival">Konfirmasi kedatangan</option><option value="heading">Kurir menuju lokasi</option></select></label><p class="message-preview">{{ message }}</p><button class="primary-button full-button" type="button" @click="sendQuickMessage">Kirim pesan cepat</button><a v-if="phone" class="secondary-button full-button" :href="`tel:+${phone}`">Telepon penerima</a><p v-else class="page-subtitle">Nomor penerima belum tersedia.</p><button class="text-button" type="button" @click="store.registerContactAttempt()">Catat panggilan tidak dijawab</button></article>
    <div class="exception-options">
      <h2>Pilihan penanganan</h2>
      <div class="option-row">
        <div v-for="(option, index) in options" :key="option.title" class="option-item">
          <label v-if="option.title === 'Jadwalkan ulang'" class="field-group">Waktu kunjungan ulang (opsional)<input v-model="scheduledAt" type="datetime-local" :disabled="saving"></label>
          <button type="button" :aria-pressed="store.activeDelivery.exception_type === option.title" :aria-describedby="`contact-option-${index}`" :class="{ selected: store.activeDelivery.exception_type === option.title }" :disabled="saving || store.mediaBusy" @click="choose(option.title)">
            <span class="option-title"><span v-if="store.activeDelivery.exception_type === option.title" class="option-check" aria-hidden="true">✓</span>{{ option.title }}</span>
            <span class="option-result">{{ option.result }}</span>
          </button>
          <small :id="`contact-option-${index}`">{{ option.help }}</small>
          <button v-if="option.title === 'Titipkan ke satpam / tetangga' && store.activeDelivery.exception_type === option.title" class="text-button" type="button" :disabled="saving" @click="store.draft.selectedDeliveryStatus = 'Titip satpam / tetangga'; $emit('record')">Catat bukti penitipan</button>
        </div>
      </div>
    </div>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
    <article class="content-card decision-card form-stack"><h2>Keputusan paket</h2><p role="status">{{ store.activeDelivery.exception_type || 'Belum ada keputusan.' }}</p><button v-if="store.activeDelivery.exception_type" class="primary-button full-button" type="button" :disabled="saving" @click="$emit('continue')">Lanjutkan rute</button><button v-else class="secondary-button full-button" type="button" :disabled="saving || store.mediaBusy" @click="choose('Menunggu konfirmasi penerima')">Lewati paket dan masukkan ke antrean</button></article>
  </section>
</template>

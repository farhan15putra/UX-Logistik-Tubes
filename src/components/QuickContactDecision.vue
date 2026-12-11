<script setup>
import { computed, ref } from 'vue'
const props = defineProps({ store: Object })
const emit = defineEmits(['back', 'continue', 'notify', 'record'])
const scheduledAt = ref('')
const error = ref('')
const template = ref('arrival')
const message = computed(() => `Halo, saya kurir untuk ${props.store.activeDelivery.id}. ${template.value === 'arrival' ? 'Saya sudah tiba di lokasi pengantaran. Mohon konfirmasi.' : 'Saya sedang menuju lokasi pengantaran. Apakah ada penerima di lokasi?'}`)
const phone = computed(() => props.store.activeDelivery.phone_number.replace(/\D/g, ''))
function sendQuickMessage() {
  if (!phone.value) { error.value = 'Nomor penerima belum tersedia. Lengkapi lewat Detail alamat.'; return }
  window.open(`https://wa.me/${phone.value}?text=${encodeURIComponent(message.value)}`, '_blank', 'noopener,noreferrer')
  props.store.addNotification(`Templat WhatsApp ${props.store.activeDelivery.id} dibuka. Pengiriman pesan perlu dikonfirmasi di WhatsApp.`)
  emit('notify', 'WhatsApp dibuka. Tekan kirim di WhatsApp untuk mengirim pesan.')
}
function choose(type) {
  if (type === 'Jadwalkan ulang' && (!scheduledAt.value || Date.parse(scheduledAt.value) <= Date.now())) { error.value = 'Pilih waktu kunjungan ulang setelah waktu sekarang.'; return }
  error.value = ''
  if (props.store.markException(type, type === 'Jadwalkan ulang' ? scheduledAt.value : '')) emit('notify', `Status paket: ${type}.`)
  else error.value = props.store.storageError || 'Paket sudah selesai dan tidak bisa dipindah ke antrean.'
}
</script>
<template>
  <section aria-labelledby="contact-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading"><div><h1 id="contact-title">Keputusan kontak</h1><p class="page-subtitle">{{ store.activeDelivery.id }} · {{ store.activeDelivery.recipient_name }}</p></div></div><div class="warning-banner" role="status">{{ store.activeDelivery.unresponsive_count || 0 }} percobaan panggilan belum dijawab</div>
    <article class="content-card message-card"><h2>Hubungi penerima</h2><label class="field-group">Pesan cepat<select v-model="template"><option value="arrival">Konfirmasi kedatangan</option><option value="heading">Kurir menuju lokasi</option></select></label><p class="message-preview">{{ message }}</p><button class="primary-button full-button" type="button" @click="sendQuickMessage">Kirim pesan cepat</button><a v-if="phone" class="secondary-button full-button" :href="`tel:+${phone}`">Telepon penerima</a><p v-else class="page-subtitle">Nomor penerima belum tersedia.</p><button class="text-button" type="button" @click="store.registerContactAttempt()">Catat panggilan tidak dijawab</button></article>
    <article class="content-card decision-card"><h2>Lewati sementara?</h2><p>Paket masuk Antrean Terkendala. Kunjungi lagi setelah tujuan lain selesai.</p><button class="primary-button full-button" type="button" @click="$emit('continue')">Lanjutkan rute</button></article>
    <div class="exception-options"><h2>Pilihan penanganan</h2><div class="option-row"><div class="option-item"><button type="button" :aria-pressed="store.activeDelivery.exception_type === 'Tunggu di lokasi'" :class="{ selected: store.activeDelivery.exception_type === 'Tunggu di lokasi' }" @click="choose('Tunggu di lokasi')"><span>Tunggu di lokasi</span><span class="option-result">Tetap di rute</span></button><small>Penerima akan segera keluar. Paket tetap di rute aktif.</small></div><div class="option-item"><label class="field-group">Waktu kunjungan ulang<input v-model="scheduledAt" type="datetime-local"></label><button type="button" :class="{ selected: store.activeDelivery.exception_type === 'Jadwalkan ulang' }" @click="choose('Jadwalkan ulang')">Jadwalkan ulang</button><small>Masuk antrean kunjungan ulang sesuai waktu pilihan.</small></div><div class="option-item"><button type="button" :class="{ selected: store.activeDelivery.exception_type === 'Titipkan ke satpam / tetangga' }" @click="choose('Titipkan ke satpam / tetangga')">Titipkan ke satpam / tetangga</button><small>Masuk antrean sampai bukti penitipan dicatat.</small><button class="text-button" type="button" @click="store.draft.selectedDeliveryStatus = 'Titip satpam / tetangga'; $emit('record')">Catat bukti penitipan</button></div></div></div><p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </section>
</template>

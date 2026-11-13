<script setup>
defineProps({ store: Object })
defineEmits(['back', 'continue'])

function sendQuickMessage(store) {
  const text = `Halo, saya kurir ekspedisi di depan lokasi pengantaran ${store.activeDelivery.id}. Mohon konfirmasi.`
  const nativeUrl = `whatsapp://send?phone=${store.activeDelivery.phone_number}&text=${encodeURIComponent(text)}`
  const webUrl = `https://wa.me/${store.activeDelivery.phone_number}?text=${encodeURIComponent(text)}`
  const opened = window.open(nativeUrl, '_blank', 'noopener,noreferrer')
  setTimeout(() => { if (!opened || opened.closed) window.open(webUrl, '_blank', 'noopener,noreferrer') }, 700)
  store.addNotification(`Templat WhatsApp ${store.activeDelivery.id} dibuka.`)
}
</script>

<template>
  <section aria-labelledby="contact-title"><button class="back-button" type="button" @click="$emit('back')">Kembali ke rute</button><div class="section-heading compact-heading"><div><span class="eyebrow">Quick Contact Decision</span><h1 id="contact-title">Penerima belum merespons</h1></div></div><div class="warning-banner" role="status"><span class="warning-symbol" aria-hidden="true">!</span><span>{{ store.contactAttempts }} percobaan panggilan belum dijawab</span></div><article class="content-card message-card"><div class="card-heading"><div><span class="eyebrow">Pesan templat</span><h2>Konfirmasi kedatangan</h2></div><span class="message-symbol" aria-hidden="true"></span></div><p class="message-preview">Halo, saya kurir ekspedisi di depan lokasi pengantaran Paket #08421. Mohon konfirmasi.</p><button class="primary-button full-button" type="button" @click="sendQuickMessage(store)">Kirim pesan cepat</button><button class="text-button" type="button" @click="store.registerContactAttempt">Catat panggilan tidak dijawab</button></article><article class="content-card decision-card"><span class="eyebrow">Keputusan rute</span><h2>Lewati sementara?</h2><p>Paket masuk ke Antrean Terkendala dan dikunjungi kembali di akhir rute.</p><button class="primary-button full-button" type="button" @click="$emit('continue')">Lanjutkan rute</button></article><div class="exception-options"><span class="eyebrow">Pilihan penanganan</span><div class="option-row"><button v-for="type in ['Jadwalkan ulang', 'Titip satpam / tetangga', 'Penerima tidak di tempat']" :key="type" type="button" :class="{ selected: store.exceptionType === type }" @click="store.markException(type)">{{ type }}</button></div></div></section>
</template>

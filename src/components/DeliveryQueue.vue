<script setup>
defineProps({ store: Object })
defineEmits(['navigate'])
</script>

<template>
  <section aria-labelledby="queue-title"><div class="section-heading"><div><span class="eyebrow">Delivery Exception Queue</span><h1 id="queue-title">Antrean terkendala</h1></div></div><div v-if="!store.exceptionMoved" class="state-card"><span class="empty-icon" aria-hidden="true">○</span><strong>Belum ada paket terkendala</strong><p>Paket yang perlu dikunjungi ulang akan muncul setelah keputusan kontak disimpan.</p><button class="secondary-button" type="button" @click="$emit('navigate', 'contact')">Buka keputusan kontak</button></div><article v-else class="content-card queue-item"><div class="queue-item-heading"><div><span class="eyebrow">{{ store.exceptionType }}</span><h2>{{ store.activeDelivery.id }}</h2></div><span class="queue-status">Kunjungi ulang</span></div><p>{{ store.activeDelivery.recipient_name }}, {{ store.activeDelivery.street_address }}</p><button class="secondary-button" type="button" @click="$emit('navigate', 'contact')">Buka keputusan kontak</button></article><button class="text-button back-route-link" type="button" @click="$emit('navigate', 'route')">Kembali ke rute aktif</button></section>
</template>

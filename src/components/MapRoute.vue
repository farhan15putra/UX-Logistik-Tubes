<script setup>
import { computed } from 'vue'
const props = defineProps({ store: Object, loading: Boolean, error: Boolean })
const emit = defineEmits(['reload', 'select', 'notify'])
const stops = computed(() => props.store.routeDeliveries.filter((item) => item.latitude && item.longitude))
const simulatedMinutes = computed(() => {
  let previous = { latitude: -6.2146, longitude: 106.8451 }, distance = 0
  for (const stop of stops.value) { distance += Math.hypot((stop.latitude - previous.latitude) * 111, (stop.longitude - previous.longitude) * 110); previous = stop }
  return Math.ceil(distance / 20 * 60 + stops.value.length * 3)
})
function optimize() { emit('notify', props.store.optimizeRoute() ? 'Urutan simulasi diperbarui.' : 'Minimal dua paket dengan koordinat diperlukan. Lengkapi lokasi lewat Detail alamat.') }
</script>
<template>
  <div v-if="loading" class="state-card" role="status"><span class="spinner" aria-hidden="true"></span><strong>Memuat rute</strong><p>Menyiapkan paket untuk perjalanan berikutnya.</p></div>
  <div v-else-if="error" class="state-card error-state" role="alert"><strong>Rute belum bisa dimuat</strong><p>Simulasi gagal memuat. Data lokal tetap tersimpan.</p><button class="secondary-button" type="button" @click="$emit('reload')">Muat ulang rute</button></div>
  <div v-else class="map-card">
    <div class="map-card-header"><div><strong>Urutan pengantaran</strong><p class="page-subtitle">Skema prototipe, bukan peta jalan</p></div><span class="map-label">{{ stops.length }} lokasi</span></div>
    <div class="route-map" aria-label="Skema urutan lokasi paket"><span class="road road-one"></span><span class="road road-two"></span><span class="road road-three"></span><div class="stop-pins"><button v-for="(stop, index) in stops" :key="stop.id" class="map-pin" :class="{ 'active-pin': stop.id === store.activeDelivery.id }" :aria-label="`Pilih lokasi ${stop.id}`" type="button" @click="$emit('select', stop.id)">{{ index + 1 }}</button><p v-if="!stops.length" class="map-empty">Belum ada lokasi aktif. Lengkapi koordinat paket.</p></div><span class="map-origin">Hub</span></div>
    <div class="map-legend"><span v-if="stops.length">Estimasi simulasi: {{ simulatedMinutes }} menit untuk {{ stops.length }} tujuan. Asumsi 20 km/jam, 3 menit/stop, jarak garis lurus tanpa lalu lintas.</span><span v-else>Belum ada tujuan dengan koordinat.</span><span v-if="store.routeDeliveries.length > stops.length">{{ store.routeDeliveries.length - stops.length }} paket belum punya koordinat.</span><button class="text-button" type="button" @click="optimize">Susun urutan simulasi</button></div>
  </div>
</template>

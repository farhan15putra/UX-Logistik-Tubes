<script setup>
defineProps({ loading: Boolean, error: Boolean })
defineEmits(['reload', 'error'])
</script>

<template>
  <div v-if="loading" class="state-card" role="status"><span class="spinner" aria-hidden="true"></span><strong>Memuat rute</strong><p>Menyiapkan paket untuk perjalanan berikutnya.</p></div>
  <div v-else-if="error" class="state-card error-state" role="alert"><strong>Rute belum bisa dimuat</strong><p>Periksa koneksi, lalu coba muat ulang daftar rute.</p><button class="secondary-button" type="button" @click="$emit('reload')">Muat ulang rute</button></div>
  <div v-else class="map-card" aria-label="Peta rute prototipe">
    <div class="map-card-header"><div><span class="eyebrow">Area pengantaran</span><strong>Perumahan Cendana</strong></div><span class="map-label">3 tujuan</span></div>
    <div class="route-map"><span class="road road-one"></span><span class="road road-two"></span><span class="road road-three"></span><span class="route-line"></span><span class="map-pin pin-one">1</span><span class="map-pin pin-two">2</span><span class="map-pin pin-three">3</span><span class="map-origin">Hub</span></div>
    <div class="map-legend"><span class="legend-line"></span> Urutan rute paket berikutnya</div>
  </div>
</template>

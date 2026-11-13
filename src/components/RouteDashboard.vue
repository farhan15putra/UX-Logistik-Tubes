<script setup>
import DeliveryList from './DeliveryList.vue'
import MapRoute from './MapRoute.vue'

defineProps({ store: Object, loading: Boolean, error: Boolean })
defineEmits(['navigate', 'reload', 'simulate-error', 'open-navigation', 'select-delivery'])
</script>

<template>
  <section aria-labelledby="route-title">
    <div class="section-heading"><div><span class="eyebrow">Rabu, 12 Juni</span><h1 id="route-title">Rute Hari Ini</h1></div><div class="heading-actions"><button class="icon-button" type="button" aria-label="Simulasikan error rute" @click="$emit('simulate-error')">!</button><button class="icon-button" type="button" aria-label="Muat ulang rute" @click="$emit('reload')"><span class="refresh-icon" aria-hidden="true">↻</span></button></div></div>
    <MapRoute :loading="loading" :error="error" @reload="$emit('reload')" />
    <template v-if="!loading && !error">
      <div class="hero-card"><div><span class="hero-label">Sisa paket</span><strong class="hero-number">{{ store.remainingCount }} paket</strong><span class="hero-caption">{{ store.totalDeliveries }} paket dalam rute</span></div><div class="hero-progress-wrap"><span class="hero-progress-label">{{ store.completedPercent }}% selesai</span><div class="progress-track light"><span :style="{ width: `${store.completedPercent}%` }"></span></div></div></div>
      <DeliveryList :deliveries="store.deliveries" :active-id="store.activeDelivery.id" @select="$emit('select-delivery', $event)" />
      <article class="content-card active-package-card"><div class="card-heading"><div><span class="eyebrow">Paket aktif</span><h2>{{ store.activeDelivery.id }}</h2></div><span class="priority-badge">Prioritas</span></div><div class="block-badge">BLOK {{ store.activeDelivery.block_number }}</div><p class="recipient">{{ store.activeDelivery.recipient_name }}</p><p class="address">{{ store.activeDelivery.street_address }}</p><div class="landmark-row" aria-label="Patokan lokasi"><span v-for="landmark in store.activeDelivery.landmarks" :key="landmark" class="landmark-chip"><span class="chip-marker" aria-hidden="true"></span>{{ landmark }}</span></div><div class="card-action-row"><button class="primary-button" type="button" @click="$emit('open-navigation')">Buka navigasi</button><button class="secondary-button" type="button" @click="$emit('navigate', 'address')">Detail alamat</button></div><button class="one-tap-button" type="button" @click="store.markDelivered">{{ store.oneTapStatus === 'Terkirim' ? 'Paket ditandai terkirim' : 'One-Tap: tandai terkirim' }}</button></article>
      <article class="content-card checklist-card"><div class="card-heading"><div><span class="eyebrow">Context-Aware Delivery Checklist</span><h2>Checklist lokasi</h2></div><strong class="check-count">{{ store.completedChecklist }}/3</strong></div><label><input v-model="store.checklist.address" type="checkbox"> Alamat dan blok sudah dicek</label><label><input v-model="store.checklist.photo" type="checkbox"> Bukti foto siap</label><label><input v-model="store.checklist.status" type="checkbox"> Status pengiriman dipilih</label></article>
      <article class="content-card sync-card"><div class="card-heading"><div><span class="eyebrow">Pencatatan lokal</span><h2>{{ store.syncLabel }}</h2></div><span class="sync-symbol" :class="{ success: store.syncComplete }" aria-hidden="true">{{ store.syncComplete ? '✓' : '◷' }}</span></div><p>{{ store.syncComplete ? 'Bukti pengiriman sudah diteruskan ke server.' : store.recordSaved ? 'Data akan dikirim saat koneksi pulih.' : 'Belum ada bukti pengiriman tersimpan.' }}</p><button class="text-button" type="button" @click="$emit('navigate', 'record')">Buka pencatatan bukti</button></article>
    </template>
  </section>
</template>

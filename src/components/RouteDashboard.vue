<script setup>
import { computed, ref } from 'vue'
import DeliveryList from './DeliveryList.vue'
import MapRoute from './MapRoute.vue'
const props = defineProps({ store: Object, loading: Boolean, error: Boolean })
defineEmits(['navigate', 'reload', 'simulate-error', 'open-navigation', 'select-delivery', 'notify'])
const search = ref('')
const filter = ref('route')
const date = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
const filtered = computed(() => (filter.value === 'all' ? props.store.deliveries : props.store.routeDeliveries).filter((item) => `${item.id} ${item.recipient_name} ${item.street_address}`.toLowerCase().includes(search.value.toLowerCase())))
</script>

<template>
  <section class="dashboard" aria-labelledby="route-title">
    <div class="section-heading"><div><h1 id="route-title">Rute Hari Ini</h1><p class="page-subtitle">{{ date }}</p></div><button class="secondary-button" type="button" @click="$emit('navigate', 'pickup')">Pickup di hub</button></div>
    <p class="prototype-note"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>Prototipe lokal · Data paket contoh, bukan pengiriman nyata.</p>
    <div v-if="!store.isOnline" class="warning-banner">Mode offline, data disimpan di perangkat</div>
    <div class="route-overview">
      <div class="route-package">
    <article v-if="store.activeDelivery.status === 'PENDING'" class="content-card active-package-card form-stack"><h2>Paket belum diambil dari hub</h2><strong>{{ store.activeDelivery.id }}</strong><p>{{ store.activeDelivery.recipient_name }} · Konfirmasi pickup sebelum navigasi, kontak pengantaran, atau pencatatan hasil.</p><button class="primary-button" type="button" @click="$emit('navigate', 'pickup')">Konfirmasi pickup di hub</button><button v-if="store.routeDeliveries.length" class="text-button" type="button" @click="store.advanceRoute()">Pilih paket dalam rute</button></article>
    <article v-else-if="store.routeDeliveries.length" class="content-card active-package-card route-active">
      <div class="route-active-body">
      <div class="card-heading"><h2>Paket aktif</h2><span class="priority-badge">{{ store.activeDelivery.id }}</span></div>
      <div v-if="store.activeDelivery.block_number" class="block-badge"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>BLOK {{ store.activeDelivery.block_number }}</div>
      <p class="recipient"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2Z"/></svg>{{ store.activeDelivery.recipient_name }}</p>
      <p class="address"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6"/></svg>{{ store.activeDelivery.street_address }}</p>
      <div class="landmark-row"><span v-for="landmark in store.activeDelivery.landmarks" :key="landmark" class="landmark-chip">{{ landmark }}</span></div>
      <div class="card-action-row">
        <button class="primary-button" type="button" @click="$emit('open-navigation')"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7 18-3-8-8-3Z"/></svg>Buka navigasi</button>
        <button class="secondary-button" type="button" @click="$emit('navigate', 'address')"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4"/></svg>Detail alamat</button>
      </div>
      <button class="one-tap-button" type="button" @click="$emit('navigate', 'record')">{{ store.recordSaved ? 'Lihat bukti pengiriman' : 'Catat hasil pengiriman' }}</button>
      </div>
      <button class="text-button route-contact" type="button" @click="$emit('navigate', 'contact')"><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H9l-5 4Zm4 4h8m-8 4h5"/></svg>Butuh keputusan kontak?<svg class="dashboard-icon desktop-detail route-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>
    </article>
    <article v-else class="content-card active-package-card form-stack"><h2>{{ store.queueDeliveries.length ? 'Rute aktif selesai, ada paket di antrean' : store.pendingPickup.length ? 'Belum ada paket siap diantar' : 'Semua pengantaran selesai' }}</h2><p>{{ store.summary.delivered }} terkirim, {{ store.summary.failed }} gagal kirim, {{ store.queueDeliveries.length }} perlu tindak lanjut, {{ store.pendingPickup.length }} menunggu pickup.</p><button class="secondary-button" type="button" @click="$emit('navigate', store.queueDeliveries.length ? 'queue' : store.pendingPickup.length ? 'pickup' : 'history')">{{ store.queueDeliveries.length ? 'Buka antrean' : store.pendingPickup.length ? 'Pickup di hub' : 'Lihat riwayat pengiriman' }}</button></article>
      </div>
      <div class="route-map-section"><MapRoute :store="store" :loading="loading" :error="error" @reload="$emit('reload')" @select="$emit('select-delivery', $event)" @notify="$emit('notify', $event)" /></div>
    <div class="hero-card"><div><span class="hero-label">Sisa paket</span><strong class="hero-number">{{ store.remainingCount }} paket</strong><span class="hero-caption">{{ store.totalDeliveries }} paket dalam manifest</span></div><div class="hero-progress-wrap"><span class="hero-progress-label">{{ store.completedPercent }}% terkirim</span><div class="progress-track light" role="progressbar" :aria-valuenow="store.completedPercent" aria-valuemin="0" aria-valuemax="100" aria-label="Progres pengiriman"><span :style="{ width: `${store.completedPercent}%` }"></span></div></div></div>
    <div class="content-card route-insights">
      <article class="sync-card">
        <h2><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-5m8 5V9m8 11V4"/></svg>{{ store.syncLabel }}</h2>
        <p>{{ store.pendingSync.length }} data menunggu. Bukti disimpan lokal; sinkronisasi server disimulasikan.</p>
        <button v-if="store.pendingSync.length" class="secondary-button full-button" type="button" :disabled="!store.isOnline || store.syncing" @click="store.sync()">{{ store.syncing ? 'Menyinkronkan...' : 'Coba sinkronkan ulang' }}</button>
        <div class="daily-summary"><div><strong>{{ store.summary.delivered }}</strong><span>Terkirim</span></div><div><strong>{{ store.summary.failed }}</strong><span>Gagal</span></div><div><strong>{{ store.summary.pending }}</strong><span>Tertunda</span></div></div>
        <button class="text-button" type="button" @click="$emit('navigate', 'history')">Lihat riwayat hari ini</button>
      </article>
      <article class="checklist-card">
        <h2><svg class="dashboard-icon desktop-detail" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>Checklist lokasi</h2>
        <label><input v-model="store.draft.checklist.address" type="checkbox" @change="store.persist()">Alamat dan blok sudah dicek</label>
        <label><input v-model="store.draft.checklist.photo" type="checkbox" @change="store.persist()">Bukti foto siap</label>
        <label><input v-model="store.draft.checklist.status" type="checkbox" @change="store.persist()">Status pengiriman dipilih</label>
      </article>
      <a class="primary-button route-list-link desktop-detail" href="#route-package-list">Lihat sisa paket</a>
    </div>
    </div>
    <div id="route-package-list" class="route-list-wrap" tabindex="-1"><div v-if="store.pendingPickup.length" class="pickup-notice"><p>{{ store.pendingPickup.length }} paket masih di hub, belum masuk rute antar.</p><button class="text-button" type="button" @click="$emit('navigate', 'pickup')">Buka manifest pickup</button></div><div class="list-toolbar"><label class="field-group">Cari paket<input v-model="search" type="search" placeholder="Resi, penerima, atau alamat"></label><label class="field-group">Tampilkan<select v-model="filter"><option value="route">Rute aktif</option><option value="all">Semua paket (termasuk manifest hub)</option></select></label></div><DeliveryList :deliveries="filtered" :active-id="store.activeDelivery.id" @select="$emit('select-delivery', $event)" /></div>
    <details class="prototype-controls"><summary>Kontrol pengujian prototipe</summary><div class="inline-actions"><button class="secondary-button" type="button" @click="$emit('reload')">Simulasikan memuat</button><button class="secondary-button" type="button" @click="$emit('simulate-error')">Simulasikan gagal rute</button></div></details>
  </section>
</template>

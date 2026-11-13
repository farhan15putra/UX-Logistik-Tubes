<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import LoginPage from './components/LoginPage.vue'
import { endSession, hasSession } from './services/session'
import ActivityList from './components/ActivityList.vue'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import DeliveryQueue from './components/DeliveryQueue.vue'
import OfflineDeliveryRecord from './components/OfflineDeliveryRecord.vue'
import QuickContactDecision from './components/QuickContactDecision.vue'
import RouteDashboard from './components/RouteDashboard.vue'
import SmartAddressGuide from './components/SmartAddressGuide.vue'
import { useDeliveryStore } from './composables/useDeliveryStore'

const isAuthenticated = ref(hasSession())
const activeView = ref('route')
const showDetails = ref(false)
const isLoading = ref(false)
const hasRouteError = ref(false)
const noticeText = ref('')
const showNotice = ref(false)
let noticeTimer
const store = reactive(useDeliveryStore())
const tabs = [{ id: 'route', label: 'Rute', icon: 'route' }, { id: 'queue', label: 'Antrean', icon: 'queue' }, { id: 'history', label: 'Riwayat', icon: 'history' }, { id: 'notifications', label: 'Notifikasi', icon: 'bell' }]

function notify(text) {
  noticeText.value = text
  showNotice.value = true
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (showNotice.value = false), 2800)
}

function openView(view) { activeView.value = view; showDetails.value = false }
function authenticate() { isAuthenticated.value = true }
function logout() { endSession(); isAuthenticated.value = false; activeView.value = 'route' }
function openNavigation() { window.open(`https://www.google.com/maps/search/?api=1&query=${store.activeDelivery.latitude},${store.activeDelivery.longitude}`, '_blank', 'noopener,noreferrer'); notify('Navigasi peta dibuka di tab baru.') }
function simulateLoading() { isLoading.value = true; hasRouteError.value = false; setTimeout(() => (isLoading.value = false), 700) }
function simulateRouteError() { isLoading.value = false; hasRouteError.value = true }
async function toggleConnection() { await store.setOnline(!store.isOnline); notify(store.isOnline ? 'Koneksi internet tersedia.' : 'Mode offline aktif.') }
async function continueRoute() { store.markException('Menunggu konfirmasi penerima'); openView('queue'); notify('Paket dipindah ke antrean terkendala.') }
function handleKeydown(event) { if (event.key === 'Escape') showDetails.value = false }
function handleOnline() { store.setOnline(true); notify('Koneksi internet pulih.') }
function handleOffline() { store.setOnline(false); notify('Mode offline aktif. Data baru disimpan di perangkat.') }
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  store.setOnline(navigator.onLine)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  clearTimeout(noticeTimer)
})
</script>

<template>
  <div class="app-shell">
    <LoginPage v-if="!isAuthenticated" @authenticated="authenticate" />
    <template v-else>
    <aside class="desktop-sidebar" aria-label="Navigasi desktop"><div class="sidebar-brand"><img class="brand-logo" src="/assets/nexgistic-logo.png" alt="Nexgistic Logistics"></div><div class="sidebar-context"><span class="eyebrow">Shift aktif</span><strong>Rute perkotaan</strong><span class="sidebar-status"><span class="connection-dot" :class="{ online: store.isOnline }" aria-hidden="true"></span>{{ store.routeLabel }}</span></div><nav class="sidebar-nav"><button v-for="tab in tabs" :key="`desktop-${tab.id}`" type="button" :class="{ active: activeView === tab.id || (tab.id === 'route' && ['address', 'contact', 'record'].includes(activeView)) }" @click="openView(tab.id)"><span class="nav-icon" :class="`nav-icon-${tab.icon}`" aria-hidden="true"></span><span>{{ tab.label }}</span></button></nav><button class="sidebar-connection" type="button" @click="toggleConnection"><span class="connection-dot" :class="{ online: store.isOnline }" aria-hidden="true"></span>Ubah status koneksi</button></aside>
    <AppHeader :is-online="store.isOnline" :route-label="store.routeLabel" @toggle-connection="toggleConnection" />
    <main class="main-content">
      <RouteDashboard v-if="activeView === 'route'" :store="store" :loading="isLoading" :error="hasRouteError" @navigate="openView" @reload="simulateLoading" @simulate-error="simulateRouteError" @open-navigation="openNavigation" @select-delivery="store.selectDelivery" />
      <SmartAddressGuide v-else-if="activeView === 'address'" :store="store" @back="openView('route')" @open-navigation="openNavigation" />
      <QuickContactDecision v-else-if="activeView === 'contact'" :store="store" @back="openView('route')" @continue="continueRoute" />
      <OfflineDeliveryRecord v-else-if="activeView === 'record'" :store="store" @back="openView('route')" @connection-restored="toggleConnection" />
      <DeliveryQueue v-else-if="activeView === 'queue'" :store="store" @navigate="openView" />
      <ActivityList v-else-if="activeView === 'history'" title="Riwayat" eyebrow="Catatan pengiriman" :items="store.historyEntries" empty-title="Belum ada riwayat hari ini" empty-text="Catatan selesai akan muncul setelah bukti pengiriman disimpan." />
      <ActivityList v-else title="Notifikasi" eyebrow="Pembaruan aplikasi" :items="store.notifications" empty-title="Tidak ada notifikasi baru" empty-text="Perubahan status rute dan sinkronisasi akan muncul di sini." />
    </main>
    <div v-if="showDetails" class="modal-backdrop" @click.self="showDetails = false"><section class="detail-sheet" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button class="close-button" type="button" aria-label="Tutup detail alamat" @click="showDetails = false">×</button><span class="eyebrow">Detail alamat</span><h2 id="detail-title">{{ store.activeDelivery.id }}</h2><p class="address">{{ store.activeDelivery.street_address }}</p><div class="detail-grid"><span>Blok</span><strong>{{ store.activeDelivery.block_number }}</strong><span>Patokan</span><strong>{{ store.activeDelivery.landmarks[0] }}</strong><span>Urutan</span><strong>Paket berikutnya</strong></div><button class="primary-button full-button" type="button" @click="showDetails = false; openNavigation()">Buka navigasi</button></section></div>
    <p v-if="showNotice" class="toast" role="status">{{ noticeText }}</p>
    <button v-if="activeView === 'route'" class="floating-contact" type="button" @click="openView('contact')">Butuh keputusan kontak?</button>
    <BottomNav :tabs="tabs" :active-view="activeView" @navigate="openView" />
    </template>
    <button v-if="isAuthenticated" class="logout-button" type="button" @click="logout">Keluar</button>
  </div>
</template>

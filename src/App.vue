<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import LoginPage from './components/LoginPage.vue'
import { endSession, hasSession } from './services/session'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import DeliveryQueue from './components/DeliveryQueue.vue'
import DeliveryActivity from './components/DeliveryActivity.vue'
import OfflineDeliveryRecord from './components/OfflineDeliveryRecord.vue'
import QuickContactDecision from './components/QuickContactDecision.vue'
import RouteDashboard from './components/RouteDashboard.vue'
import SmartAddressGuide from './components/SmartAddressGuide.vue'
import PickupPage from './components/PickupPage.vue'
import ProfilePage from './components/ProfilePage.vue'
import { useDeliveryStore } from './composables/useDeliveryStore'

const isAuthenticated = ref(hasSession())
const activeView = ref('route')
const isLoading = ref(false)
const hasRouteError = ref(false)
const noticeText = ref('')
const main = ref(null)
let noticeTimer, loadingTimer
const store = reactive(useDeliveryStore())
const tabs = [{ id: 'route', label: 'Rute', icon: 'route' }, { id: 'queue', label: 'Antrean', icon: 'queue' }, { id: 'history', label: 'Riwayat', icon: 'history' }, { id: 'notifications', label: 'Notifikasi', icon: 'bell' }]
function notify(text) {
  if (!store.profile.notifications) return
  noticeText.value = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { noticeText.value = '' }, 4500)
}
async function openView(view) {
  activeView.value = view
  await nextTick(); window.scrollTo({ top: 0 }); main.value?.focus({ preventScroll: true })
}
function logout() { endSession(); isAuthenticated.value = false; activeView.value = 'route'; noticeText.value = '' }
function openNavigation() {
  const delivery = store.activeDelivery
  if (!delivery.latitude || !delivery.longitude) { notify('Koordinat belum tersedia. Lengkapi lewat Detail alamat.'); return }
  if (!store.isOnline) { notify('Navigasi eksternal memerlukan jaringan atau peta offline di aplikasi peta.'); return }
  window.open(`https://www.google.com/maps/dir/?api=1&destination=${delivery.latitude},${delivery.longitude}&travelmode=driving`, '_blank', 'noopener,noreferrer')
  notify('Navigasi Google Maps dibuka di tab baru.')
}
function simulateLoading() { clearTimeout(loadingTimer); isLoading.value = true; hasRouteError.value = false; loadingTimer = setTimeout(() => { isLoading.value = false }, 700) }
async function toggleConnection() { await store.setOnline(!store.isOnline); notify(store.isOnline ? 'Koneksi online, sinkronisasi lokal disimulasikan.' : 'Mode offline aktif.') }
function continueRoute() {
  if (!store.markException('Menunggu konfirmasi penerima')) { notify(store.storageError || 'Paket sudah selesai. Pilih paket lain.'); return }
  openView('queue'); notify('Paket dipindah ke antrean terkendala.')
}
function handleOnline() { store.setOnline(true) }
function handleOffline() { store.setOnline(false); notify('Mode offline aktif. Bukti baru disimpan di perangkat.') }
function selectDelivery(id) { if (store.selectDelivery(id)) notify(`Paket aktif: ${id}.`) }
onMounted(() => { window.addEventListener('online', handleOnline); window.addEventListener('offline', handleOffline); store.setOnline(navigator.onLine) })
onBeforeUnmount(() => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); clearTimeout(noticeTimer); clearTimeout(loadingTimer) })
</script>

<template>
  <div class="app-shell">
    <LoginPage v-if="!isAuthenticated" @authenticated="isAuthenticated = true" />
    <template v-else>
      <a class="skip-link" href="#main-content">Lewati ke konten</a>
      <aside class="desktop-sidebar" aria-label="Navigasi desktop"><div class="sidebar-brand"><img class="brand-logo" src="/assets/nexgistic-logo.png" alt="Nexgistic Logistics"></div><div class="sidebar-context"><strong>{{ store.profile.availability === 'rest' ? 'Sedang istirahat' : 'Shift aktif' }}</strong><span class="sidebar-status"><span class="connection-dot" :class="{ online: store.isOnline }" aria-hidden="true"></span>{{ store.routeLabel }}</span></div><nav class="sidebar-nav"><button v-for="tab in tabs" :key="tab.id" type="button" :aria-current="activeView === tab.id ? 'page' : undefined" :class="{ active: activeView === tab.id || (tab.id === 'route' && ['address', 'contact', 'record', 'pickup'].includes(activeView)) }" @click="openView(tab.id)"><span class="nav-icon" :class="`nav-icon-${tab.icon}`" aria-hidden="true"></span><span>{{ tab.label }}</span><span v-if="tab.id === 'notifications' && store.unreadCount" class="nav-count">{{ store.unreadCount }}</span></button><button type="button" :class="{ active: activeView === 'profile' }" @click="openView('profile')">Profil & pengaturan</button></nav><button class="sidebar-connection" type="button" @click="toggleConnection"><span class="connection-dot" :class="{ online: store.isOnline }" aria-hidden="true"></span>Simulasi koneksi</button></aside>
      <AppHeader :is-online="store.isOnline" :route-label="store.routeLabel" :profile="store.profile" @toggle-connection="toggleConnection" @profile="openView('profile')" />
      <main id="main-content" ref="main" class="main-content" tabindex="-1">
        <div v-if="store.storageError" class="warning-banner" role="alert">{{ store.storageError }}<button class="text-button" type="button" @click="store.exportData()">Ekspor data</button></div>
        <RouteDashboard v-if="activeView === 'route'" :store="store" :loading="isLoading" :error="hasRouteError" @navigate="openView" @reload="simulateLoading" @simulate-error="hasRouteError = true; isLoading = false" @open-navigation="openNavigation" @select-delivery="selectDelivery" @notify="notify" />
        <SmartAddressGuide v-else-if="activeView === 'address'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @open-navigation="openNavigation" @notify="notify" />
        <QuickContactDecision v-else-if="activeView === 'contact'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @continue="continueRoute" @record="openView('record')" @notify="notify" />
        <OfflineDeliveryRecord v-else-if="activeView === 'record'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @notify="notify" />
        <DeliveryQueue v-else-if="activeView === 'queue'" :store="store" @navigate="openView" @notify="notify" />
        <PickupPage v-else-if="activeView === 'pickup'" :store="store" @back="openView('route')" @notify="notify" />
        <ProfilePage v-else-if="activeView === 'profile'" :store="store" @logout="logout" @notify="notify" />
        <DeliveryActivity v-else :key="activeView" :store="store" :kind="activeView" @record="openView('record')" />
      </main>
      <p v-if="noticeText" class="toast" role="status">{{ noticeText }}</p>
      <BottomNav :tabs="tabs" :active-view="activeView" @navigate="openView" />
    </template>
  </div>
</template>

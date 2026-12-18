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
import SettingsPage from './components/SettingsPage.vue'
import { useDeliveryStore } from './composables/useDeliveryStore'

const isAuthenticated = ref(hasSession())
const activeView = ref('route')
const isLoading = ref(false)
const hasRouteError = ref(false)
const noticeText = ref('')
const main = ref(null)
const sidebarCollapsed = ref(false)
let noticeTimer, loadingTimer, reminderTimer
const store = reactive(useDeliveryStore())
const tabs = [{ id: 'route', label: 'Rute', icon: 'route' }, { id: 'queue', label: 'Antrean', icon: 'queue' }, { id: 'history', label: 'Riwayat', icon: 'history' }, { id: 'notifications', label: 'Notifikasi', icon: 'bell' }]
const sidebarTabs = [...tabs, { id: 'settings', label: 'Pengaturan', icon: 'settings' }]
function notify(text) {
  if (!store.profile.notifications) return
  noticeText.value = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { noticeText.value = '' }, 4500)
}
async function openView(view) {
  if (['record', 'contact'].includes(view) && store.activeDelivery.status === 'PENDING') { notify('Paket belum diambil. Konfirmasi pickup di hub terlebih dahulu.'); view = 'pickup' }
  activeView.value = view
  await nextTick(); window.scrollTo({ top: 0 }); main.value?.focus({ preventScroll: true })
}
function logout() { endSession(); isAuthenticated.value = false; activeView.value = 'route'; noticeText.value = '' }
function openNavigation() {
  const delivery = store.activeDelivery
  if (delivery.status === 'PENDING') { notify('Konfirmasi pickup di hub sebelum membuka navigasi pengantaran.'); return }
  if (!delivery.latitude || !delivery.longitude) { notify('Koordinat belum tersedia. Lengkapi lewat Detail alamat.'); return }
  if (!store.isOnline) { notify('Navigasi eksternal memerlukan jaringan atau peta offline di aplikasi peta.'); return }
  window.open(`https://www.google.com/maps/dir/?api=1&destination=${delivery.latitude},${delivery.longitude}&travelmode=driving`, '_blank', 'noopener,noreferrer')
  notify('Navigasi Google Maps dibuka di tab baru.')
}
function simulateLoading() { clearTimeout(loadingTimer); isLoading.value = true; hasRouteError.value = false; loadingTimer = setTimeout(() => { isLoading.value = false }, 700) }
async function toggleConnection() { await store.setOnline(!store.isOnline); notify(store.isOnline ? 'Koneksi online, sinkronisasi lokal disimulasikan.' : 'Mode offline aktif.') }
function handleOnline() { store.setOnline(true) }
function handleOffline() { store.setOnline(false); notify('Mode offline aktif. Bukti baru disimpan di perangkat.') }
function selectDelivery(id) { if (store.selectDelivery(id)) notify(`Paket aktif: ${id}.`) }
function continueDelivery() { if (store.advanceRoute()) openView('route') }
function openReminder(reminder) { if (store.selectDelivery(reminder.deliveryId)) openView(reminder.type === 'confirmation' ? 'contact' : 'queue') }
async function loadLocalData() { await store.initializeMedia(); if (store.isOnline) await store.sync() }
onMounted(() => { window.addEventListener('online', handleOnline); window.addEventListener('offline', handleOffline); loadLocalData(); store.tickReminders(); reminderTimer = setInterval(store.tickReminders, 15000) })
onBeforeUnmount(() => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); clearTimeout(noticeTimer); clearTimeout(loadingTimer); clearInterval(reminderTimer) })
</script>

<template>
  <div class="app-shell" :class="{ 'sidebar-collapsed': sidebarCollapsed, 'route-shell': isAuthenticated && activeView === 'route' }">
    <LoginPage v-if="!isAuthenticated" @authenticated="isAuthenticated = true" />
    <template v-else>
      <a class="skip-link" href="#main-content">Lewati ke konten</a>
      <aside class="desktop-sidebar" aria-label="Navigasi desktop">
        <div class="sidebar-brand">
          <img class="brand-logo" src="/assets/nexgistic-logo.png" alt="Nexgistic Logistics">
          <button class="sidebar-toggle" type="button" :aria-expanded="!sidebarCollapsed" aria-controls="sidebar-navigation" :aria-label="sidebarCollapsed ? 'Perluas sidebar' : 'Ringkas sidebar'" :title="sidebarCollapsed ? 'Perluas sidebar' : 'Ringkas sidebar'" @click="sidebarCollapsed = !sidebarCollapsed"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path :d="sidebarCollapsed ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'"/></svg></button>
        </div>
        <nav id="sidebar-navigation" class="sidebar-nav" aria-label="Menu utama"><button v-for="tab in sidebarTabs" :key="tab.id" type="button" :aria-label="tab.label" :title="sidebarCollapsed ? tab.label : undefined" :aria-current="activeView === tab.id ? 'page' : undefined" :class="{ active: activeView === tab.id || (tab.id === 'route' && ['address', 'contact', 'record', 'pickup'].includes(activeView)) }" @click="openView(tab.id)">
          <svg v-if="tab.id === 'settings'" class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 3-1 3-3 1-2 4 2 2v3l4 3 3-1 3 1 4-3v-3l2-2-2-4-3-1-1-3Z"/><circle cx="12" cy="11" r="3"/></svg>
          <span v-else class="nav-icon" :class="`nav-icon-${tab.icon}`" aria-hidden="true"></span><span class="sidebar-label">{{ tab.label }}</span><span v-if="tab.id === 'notifications' && store.unreadCount" class="nav-count">{{ store.unreadCount }}</span>
        </button></nav>
        <div class="sidebar-footer">
          <div class="sidebar-illustration"><strong>Delivering<br>Smarter Together</strong></div>
          <button class="sidebar-profile" type="button" :aria-current="activeView === 'profile' ? 'page' : undefined" :aria-label="`Profil: ${store.profile.name}`" aria-describedby="sidebar-shift" :title="sidebarCollapsed ? `Profil: ${store.profile.name}` : undefined" @click="openView('profile')">
            <span class="sidebar-avatar" aria-hidden="true">{{ Array.from(store.profile.name)[0]?.toUpperCase() }}</span>
            <span class="sidebar-label sidebar-profile-label"><strong>{{ store.profile.name }}</strong><span id="sidebar-shift">{{ store.profile.availability === 'rest' ? 'Sedang istirahat' : 'Shift aktif' }}</span></span>
          </button>
        </div>
      </aside>
      <AppHeader :is-online="store.isOnline" :route-label="store.routeLabel" :profile="store.profile" @toggle-connection="toggleConnection" @profile="openView('profile')" />
      <main id="main-content" ref="main" class="main-content" tabindex="-1">
        <div v-if="store.recoveryNeeded" class="warning-banner" role="alert">Data perangkat tidak bisa dibaca. Data lama dilindungi dari penimpaan. Ekspor data mentah lalu pulihkan backup di Pengaturan.<button class="text-button" type="button" @click="openView('settings')">Buka pemulihan data</button></div>
        <div v-if="store.mediaError" class="warning-banner" role="alert">{{ store.mediaError }}<button class="text-button" type="button" :disabled="store.mediaBusy" @click="loadLocalData">Coba muat data lokal lagi</button></div>
        <div v-if="store.storageError" class="warning-banner" role="alert">{{ store.storageError }}<button class="text-button" type="button" @click="store.exportData()">Ekspor data</button></div>
        <aside v-if="store.dueReminders.length" class="content-card reminder-list" aria-label="Pengingat jatuh tempo"><strong role="status">{{ store.dueReminders.length }} pengingat perlu ditangani</strong><div v-for="reminder in store.dueReminders" :key="reminder.id"><p><strong>{{ reminder.deliveryId }}</strong> · {{ reminder.label }} · {{ new Date(reminder.date).toLocaleString('id-ID') }}</p><div class="inline-actions"><button class="text-button" type="button" @click="openReminder(reminder)">Buka paket</button><button class="text-button" type="button" @click="store.acknowledgeReminder(reminder)">Tandai ditangani</button></div></div><p>Pengingat lokal diperiksa saat aplikasi terbuka, bukan notifikasi latar belakang.</p></aside>
        <RouteDashboard v-if="activeView === 'route'" :store="store" :loading="isLoading" :error="hasRouteError" @navigate="openView" @reload="simulateLoading" @simulate-error="hasRouteError = true; isLoading = false" @open-navigation="openNavigation" @select-delivery="selectDelivery" @notify="notify" />
        <SmartAddressGuide v-else-if="activeView === 'address'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @open-navigation="openNavigation" @notify="notify" />
        <QuickContactDecision v-else-if="activeView === 'contact'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @continue="continueDelivery" @skip="openView('queue')" @record="openView('record')" @notify="notify" />
        <OfflineDeliveryRecord v-else-if="activeView === 'record'" :key="store.activeDelivery.id" :store="store" @back="openView('route')" @next="continueDelivery" @notify="notify" />
        <DeliveryQueue v-else-if="activeView === 'queue'" :store="store" @navigate="openView" @notify="notify" />
        <PickupPage v-else-if="activeView === 'pickup'" :store="store" @back="openView('route')" @notify="notify" />
        <ProfilePage v-else-if="activeView === 'profile'" :store="store" @logout="logout" @settings="openView('settings')" />
        <SettingsPage v-else-if="activeView === 'settings'" :store="store" @profile="openView('profile')" />
        <DeliveryActivity v-else :key="activeView" :store="store" :kind="activeView" @record="openView('record')" />
      </main>
      <p v-if="noticeText" class="toast" role="status">{{ noticeText }}</p>
      <BottomNav :tabs="tabs" :active-view="activeView" @navigate="openView" />
    </template>
  </div>
</template>

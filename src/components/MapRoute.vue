<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getRoadRoute, hasCoordinates, ROUTE_HUB } from '../services/roadRoute.js'

const props = defineProps({ store: Object, loading: Boolean, error: Boolean })
const emit = defineEmits(['reload', 'select', 'notify'])
const stops = computed(() => props.store.routeDeliveries.filter(hasCoordinates))
const mapElement = ref(null)
const roadRoute = ref(null)
const routeLoading = ref(false)
const routeError = ref('')
const tileError = ref(false)
const activeStop = computed(() => stops.value.findIndex((stop) => stop.id === props.store.activeDelivery.id))
const formatDistance = (meters) => `${(meters / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km`
let map, tiles, markers, routeLine, request, resizeObserver

function fitRoute() {
  if (map) map.fitBounds([[ROUTE_HUB.latitude, ROUTE_HUB.longitude], ...stops.value.map((stop) => [stop.latitude, stop.longitude])], { padding: [32, 32], maxZoom: 16, animate: false })
}

function drawMarkers() {
  if (!map) return
  markers.clearLayers()
  L.marker([ROUTE_HUB.latitude, ROUTE_HUB.longitude], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'route-hub', html: 'Hub', iconSize: [48, 32], iconAnchor: [24, 40] }) }).addTo(markers)
  const groups = []
  stops.value.forEach((stop, index) => {
    const point = map.project([stop.latitude, stop.longitude], map.getZoom())
    const group = groups.find((group) => Math.abs(group.point.x - point.x) < 68 && Math.abs(group.point.y - point.y) < 68)
    if (group) group.stops.push({ stop, index })
    else groups.push({ point, stops: [{ stop, index }] })
  })
  groups.forEach((group) => {
    const { stop, index } = group.stops[0]
    const multiple = group.stops.length > 1
    const active = group.stops.some(({ stop }) => stop.id === props.store.activeDelivery.id)
    const title = multiple ? `${group.stops.length} tujuan berdekatan. Buka untuk memilih paket.` : `Tujuan ${index + 1}: ${stop.id}`
    const marker = L.marker([stop.latitude, stop.longitude], { deliveryIds: group.stops.map(({ stop }) => stop.id), title, alt: title, zIndexOffset: active ? 1000 : 0, icon: L.divIcon({ className: `route-stop-marker${multiple ? ' route-cluster' : ''}${active ? ' is-active' : ''}`, html: multiple ? `${group.stops.length}<small>tujuan</small>` : String(index + 1), iconSize: [48, 48], iconAnchor: [24, 24] }) }).addTo(markers)
    marker.getElement().setAttribute('aria-pressed', String(active))
    const select = () => {
      if (!multiple) { emit('select', stop.id); return }
      const list = document.createElement('div'); list.className = 'cluster-options'
      group.stops.forEach(({ stop, index }) => { const button = document.createElement('button'); button.type = 'button'; button.textContent = `${index + 1}. ${stop.id}`; button.addEventListener('click', () => { map.closePopup(); emit('select', stop.id) }); list.append(button) })
      marker.bindPopup(list, { maxWidth: 250 }).openPopup()
      list.addEventListener('keydown', (event) => { if (event.key === 'Escape') { map.closePopup(); marker.getElement()?.focus() } })
      list.querySelector('button')?.focus()
    }
    marker.on('click', select)
    marker.getElement().addEventListener('keydown', (event) => { if (event.key === ' ') { event.preventDefault(); select() } })
  })
}

async function loadRoute() {
  request?.abort()
  request = null
  roadRoute.value = null
  routeError.value = ''
  routeLoading.value = false
  if (routeLine) { routeLine.remove(); routeLine = null }
  drawMarkers()
  fitRoute()
  if (!props.store.isOnline || !stops.value.length) return
  const controller = new AbortController()
  request = controller
  const timeout = setTimeout(() => controller.abort(), 15000)
  routeLoading.value = true
  try {
    const result = await getRoadRoute(stops.value, controller.signal)
    if (request !== controller || !map) return
    roadRoute.value = result
    routeLine = L.polyline(result.points, { color: '#dc2f2f', weight: 4, interactive: false }).addTo(map)
    map.fitBounds(routeLine.getBounds(), { padding: [32, 32], maxZoom: 16, animate: false })
  } catch {
    if (request === controller) routeError.value = 'Rute jalan gagal dimuat. Coba lagi; urutan paket tetap tersimpan.'
  } finally {
    clearTimeout(timeout)
    if (request === controller) routeLoading.value = false
  }
}

function reloadMap() { tileError.value = false; tiles?.redraw(); loadRoute() }
function optimize() { emit('notify', props.store.optimizeRoute() ? 'Urutan diperbarui berdasarkan jarak garis lurus. Rute jalan dihitung ulang, bukan optimasi lalu lintas.' : props.store.storageError || 'Minimal dua paket dengan koordinat diperlukan. Lengkapi lokasi lewat Detail alamat.') }

onMounted(() => {
  map = L.map(mapElement.value, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([ROUTE_HUB.latitude, ROUTE_HUB.longitude], 15)
  tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' })
  tiles.on('tileerror', () => { tileError.value = true })
  if (props.store.isOnline) tiles.addTo(map)
  map.zoomControl.setPosition('topright')
  const zoomButtons = map.zoomControl.getContainer().querySelectorAll('a')
  zoomButtons[0].title = 'Perbesar peta'
  zoomButtons[0].setAttribute('aria-label', 'Perbesar peta')
  zoomButtons[1].title = 'Perkecil peta'
  zoomButtons[1].setAttribute('aria-label', 'Perkecil peta')
  markers = L.layerGroup().addTo(map)
  map.on('zoomend', drawMarkers)
  resizeObserver = new ResizeObserver(() => { map?.invalidateSize({ pan: false }); drawMarkers() })
  resizeObserver.observe(mapElement.value)
  loadRoute()
})
watch(() => JSON.stringify(stops.value.map(({ id, latitude, longitude }) => [id, latitude, longitude])), loadRoute)
watch(() => props.store.activeDelivery.id, () => {
  markers?.eachLayer((marker) => {
    if (!marker.options.deliveryIds) return
    const active = marker.options.deliveryIds.includes(props.store.activeDelivery.id)
    marker.getElement().classList.toggle('is-active', active)
    marker.getElement().setAttribute('aria-pressed', String(active))
    marker.setZIndexOffset(active ? 1000 : 0)
  })
  const stop = stops.value[activeStop.value]
  if (map && stop) map.panTo([stop.latitude, stop.longitude], { animate: false })
})
watch(() => props.store.isOnline, (online) => {
  request?.abort(); request = null
  if (map) { if (online) { tileError.value = false; tiles.addTo(map) } else tiles.remove() }
  loadRoute()
})
watch(() => [props.loading, props.error], async () => { await nextTick(); map?.invalidateSize({ pan: false }) })
onBeforeUnmount(() => { request?.abort(); request = null; resizeObserver?.disconnect(); map?.remove(); map = null })
</script>
<template>
  <div v-if="loading" class="state-card" role="status"><span class="spinner" aria-hidden="true"></span><strong>Memuat rute</strong><p>Menyiapkan paket untuk perjalanan berikutnya.</p></div>
  <div v-else-if="error" class="state-card error-state" role="alert"><strong>Rute belum bisa dimuat</strong><p>Simulasi gagal memuat. Data lokal tetap tersimpan.</p><button class="secondary-button" type="button" @click="$emit('reload')">Muat ulang rute</button></div>
  <div v-show="!loading && !error" class="map-card road-map-card">
    <div class="map-card-header"><div><strong>Urutan pengantaran</strong><p class="page-subtitle">Peta jalan asli, lokasi paket simulasi</p><p v-if="activeStop >= 0" class="map-selected">Pilihan: tujuan {{ activeStop + 1 }} · {{ stops[activeStop].id }}</p></div><span class="map-label">{{ stops.length }} lokasi</span></div>
    <div ref="mapElement" class="route-map leaflet-route-map" role="region" aria-label="Peta urutan pengantaran. Gunakan tombol zoom atau pilih tujuan di daftar bawah."></div>
    <div class="map-legend">
      <p v-if="!store.isOnline" class="warning-banner" role="status">Offline. Peta dan rute jalan memerlukan internet; daftar tujuan tetap tersedia.</p>
      <p v-else-if="!stops.length" role="status">Belum ada tujuan dengan koordinat valid. Lengkapi lewat Detail alamat.</p>
      <p v-else-if="routeLoading" role="status">Menghitung rute jalan dari hub sesuai urutan paket...</p>
      <p v-else-if="routeError" class="field-error" role="alert">{{ routeError }}</p>
      <p v-else-if="roadRoute" role="status"><strong>{{ formatDistance(roadRoute.distance) }} · {{ Math.ceil(roadRoute.duration / 60) }} menit berkendara</strong><br>Estimasi OSRM untuk mobil, tanpa lalu lintas real-time dan waktu berhenti. Berangkat dari hub simulasi, tidak kembali ke hub.</p>
      <p v-if="tileError && store.isOnline" class="field-error" role="alert">Gambar peta gagal dimuat. Coba muat ulang peta.</p>
      <p v-if="store.routeDeliveries.length > stops.length">{{ store.routeDeliveries.length - stops.length }} paket belum punya koordinat valid, tidak disertakan di peta.</p>
      <div class="inline-actions"><button class="text-button" type="button" :disabled="!store.isOnline || routeLoading" @click="reloadMap">Muat ulang peta</button><button class="text-button" type="button" @click="fitRoute">Lihat semua tujuan</button><button class="text-button" type="button" :disabled="stops.length < 2" @click="optimize">Susun berdasarkan jarak lurus</button></div>
      <ol v-if="stops.length" class="map-stop-list" aria-label="Urutan tujuan dari hub simulasi">
        <li v-for="(stop, index) in stops" :key="stop.id"><button type="button" :aria-pressed="stop.id === store.activeDelivery.id" @click="$emit('select', stop.id)"><span class="stop-number">{{ index + 1 }}</span><span><strong>{{ stop.id }}</strong><span>{{ stop.recipient_name }}</span><span v-if="roadRoute">{{ formatDistance(roadRoute.legs[index].distance) }} · {{ Math.ceil(roadRoute.legs[index].duration / 60) }} menit dari {{ index ? 'tujuan sebelumnya' : 'hub' }}</span></span></button></li>
      </ol>
      <p class="map-service-note">Peta: OpenStreetMap. Rute: OSRM publik untuk demo, ketersediaan terbatas. Koordinat dikirim ke layanan rute saat online.</p>
    </div>
  </div>
</template>

export const ROUTE_HUB = { latitude: -6.2146, longitude: 106.8451 }

export function hasCoordinates(point) {
  return Number.isFinite(point?.latitude) && Math.abs(point.latitude) <= 90 && Number.isFinite(point?.longitude) && Math.abs(point.longitude) <= 180
}

export async function getRoadRoute(stops, signal) {
  if (!stops.length || !stops.every(hasCoordinates)) throw new Error('Koordinat tujuan tidak valid.')
  const coordinates = [ROUTE_HUB, ...stops].map((point) => `${point.longitude},${point.latitude}`).join(';')
  // ponytail: OSRM publik untuk demo; gunakan layanan berkontrak atau host sendiri saat produksi.
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`, { signal })
  if (!response.ok) throw new Error(`Layanan rute merespons HTTP ${response.status}.`)
  const data = await response.json()
  const route = data.routes?.[0]
  const validMetric = (value) => Number.isFinite(value) && value >= 0
  if (data.code !== 'Ok' || !route || !validMetric(route.distance) || !validMetric(route.duration) || route.geometry?.type !== 'LineString' || !Array.isArray(route.geometry.coordinates) || route.geometry.coordinates.length < 2 || !route.geometry.coordinates.every((point) => Array.isArray(point) && hasCoordinates({ longitude: point[0], latitude: point[1] })) || !Array.isArray(route.legs) || route.legs.length !== stops.length || !route.legs.every((leg) => validMetric(leg.distance) && validMetric(leg.duration))) {
    throw new Error('Rute jalan tidak tersedia untuk koordinat ini.')
  }
  return { distance: route.distance, duration: route.duration, points: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]), legs: route.legs.map(({ distance, duration }) => ({ distance, duration })) }
}

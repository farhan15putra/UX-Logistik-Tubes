let database
function open() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB tidak tersedia. Izinkan penyimpanan browser lalu coba lagi.'))
  database ||= new Promise((resolve, reject) => {
    let blocked = false
    const request = indexedDB.open('nexgistic-media', 2)
    request.onupgradeneeded = (event) => {
      if (event.oldVersion === 0) request.result.createObjectStore('photos')
      request.result.createObjectStore('sync-queues')
    }
    request.onsuccess = () => {
      const db = request.result
      if (blocked) { db.close(); return }
      db.onversionchange = () => { db.close(); database = null }
      resolve(db)
    }
    request.onerror = () => { database = null; reject(request.error) }
    request.onblocked = () => { blocked = true; database = null; reject(new Error('Tutup tab Nexgistic lain lalu coba lagi.')) }
  })
  return database
}

async function write(store, change) {
  const db = await open()
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(store, 'readwrite')
    change(transaction.objectStore(store))
    transaction.oncomplete = resolve
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error || new Error('Penyimpanan perangkat dibatalkan.'))
  })
}

async function read(store, key) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function savePhoto(data) {
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data) || data.length > 5 * 1024 * 1024) throw new Error('Foto tidak valid atau terlalu besar. Pilih gambar lain.')
  const key = crypto.randomUUID()
  await write('photos', (store) => store.put(data, key))
  return key
}

export async function readPhoto(key) {
  const photo = await read('photos', key)
  if (!photo) throw new Error('Foto lokal tidak ditemukan. Pulihkan dari backup.')
  return photo
}

export const removePhoto = (key) => write('photos', (store) => store.delete(key))
export const saveSyncQueue = (key, queue) => write('sync-queues', (store) => store.put(queue, key))
export const readSyncQueue = (key) => read('sync-queues', key)
export const removeSyncQueue = (key) => write('sync-queues', (store) => store.delete(key))

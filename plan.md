# Rencana Pengerjaan Teknis (Implementation Plan) - Smart Last-Mile Delivery App

Dokumen ini merupakan panduan eksekusi teknis (*technical roadmap & prompt specification*) yang dirancang khusus untuk mengarahkan **OpenCode** (AI Coding Assistant) dalam mengimplementasikan logika bisnis, *state management*, *local storage*, dan integrasi *backend/mock service* pada aplikasi mobile **Smart Last-Mile Delivery**. 

Pengerjaan ini **berfokus sepenuhnya pada logika sistem dan pengkodean fitur**, dengan mengintegrasikan komponen antarmuka antarmuka (UI) yang sudah tersedia tanpa mengubah tata letak visual (*wireframe*) yang ada.

---

## 1. Pendahuluan & Prinsip Eksekusi OpenCode

### 1.1 Batasan Area Kerja (Scope Boundaries)
* **In-Scope (Di dalam Cakupan):**
  * Penulisan *state management* (Redux Toolkit / Zustand / React Context).
  * Pembuatan skema basis data lokal (*local-first storage* via SQLite / WatermelonDB / AsyncStorage).
  * Pengolahan enkapsulasi logika bisnis untuk 3 modul utama: *Smart Address Guide*, *Quick Contact Decision*, dan *Offline Delivery Record*.
  * Integrasi *hardware bridge* (Kamera native, Geolocation API, Network Status Listener).
  * Mesin sinkronisasi otomatis (*Background Auto-Sync Engine*) saat koneksi internet pulih.
* **Out-of-Scope (Di luar Cakupan):**
  * Perubahan tata letak visual, warna, font, atau posisi komponen UI pada *wireframe* yang sudah ada.
  * Pembuatan halaman autentikasi/login kompleks (cukup gunakan token mock atau *session state* bawaan).

### 1.2 Prinsip Arsitektur *Local-First*
Aplikasi harus dapat beroperasi secara penuh dalam kondisi **zero-connectivity** (tanpa sinyal internet). Semua aksi kurir (pengambilan foto, perubahan status paket, pencatatan alasan kendala) wajib ditulis ke *Local Storage/Database* terlebih dahulu (*Write-to-Local-First*) sebelum dimasukkan ke dalam antrean sinkronisasi jaringan (*Sync Queue*).

---

## 2. Arsitektur Data & Model Storage

### 2.1 Skema Data Lokal (Local Database Schema)

#### Table: `deliveries` (Daftar Paket)
| Field | Type | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | ID Paket / No. Resi (misal: `PKG-88219`) |
| `recipient_name` | TEXT | NOT NULL | Nama Penerima |
| `phone_number` | TEXT | NOT NULL | Nomor WhatsApp / Telepon Penerima |
| `street_address` | TEXT | NOT NULL | Nama Jalan & No. Rumah |
| `block_number` | TEXT | NULLABLE | Detail No. Blok / RT RW |
| `landmarks` | TEXT | NULLABLE | Patokan Lokasi (misal: "Depan Minimarket X") |
| `latitude` | REAL | NOT NULL | Koordinat Lintang Alamat |
| `longitude` | REAL | NOT NULL | Koordinat Bujur Alamat |
| `status` | TEXT | NOT NULL | `PENDING`, `IN_TRANSIT`, `DELIVERED`, `FAILED_ATTEMPT` |
| `unresponsive_count`| INTEGER | DEFAULT 0 | Jumlah percobaan kontak yang gagal |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu data dibuat |

#### Table: `delivery_proofs` (Bukti Pengiriman Offline)
| Field | Type | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | UUID Bukti Pengiriman |
| `delivery_id` | TEXT | FOREIGN KEY | Referensi ke `deliveries.id` |
| `local_image_path` | TEXT | NOT NULL | Path URI foto lokal di memori HP |
| `captured_at` | TIMESTAMP | NOT NULL | Waktu pengambilan foto |
| `sync_status` | TEXT | NOT NULL | `PENDING_SYNC`, `SYNCING`, `SYNCED`, `FAILED` |
| `notes` | TEXT | NULLABLE | Catatan kurir / nama penerima pengganti |

#### Table: `sync_queue` (Antrean Sinkronisasi Backend)
| Field | Type | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `queue_id` | TEXT | PRIMARY KEY | UUID Antrean |
| `payload_type` | TEXT | NOT NULL | `UPDATE_STATUS`, `UPLOAD_PROOF`, `EXCEPTION_LOG` |
| `payload_json` | TEXT | NOT NULL | JSON string memuat data payload |
| `retry_count` | INTEGER | DEFAULT 0 | Jumlah percobaan ulang kirim |
| `last_attempt` | TIMESTAMP | NULLABLE | Waktu percobaan terakhir |

---

## 3. Roadmap & Task Breakdown untuk OpenCode

Pengerjaan fitur oleh OpenCode dibagi menjadi 4 Fase Terstruktur:

```
[Fase 1: Core Setup & Local Storage] 
       │
       ▼
[Fase 2: Modul Smart Address Guide & Quick Contact]
       │
       ▼
[Fase 3: Modul Offline Delivery Record & Sync Engine]
       │
       ▼
[Fase 4: Integration Wiring & End-to-End Testing]
```

### Breakdown Tugas Pengkodean:

#### **Fase 1: Setup Infrastructure & Mock Data Store**
* [ ] **Task 1.1:** Inisialisasi *State Slice* (`deliverySlice`, `syncSlice`, `networkSlice`).
* [ ] **Task 1.2:** Implementasi *Storage Driver* (SQLite / AsyncStorage Wrapper) dengan metode CRUD untuk `deliveries`, `delivery_proofs`, dan `sync_queue`.
* [ ] **Task 1.3:** Buat *Mock Data Seeder* berisi 10 daftar paket contoh dengan variasi status sinyal dan kelengkapan alamat.

#### **Fase 2: Implentasi Modul 1 & Modul 2**
* [ ] **Task 2.1 (Smart Address Guide):** Hubungkan komponen UI Alamat dengan *State Store*. Buat fungsi *parser* alamat terstruktur (`parseAddressComponents`).
* [ ] **Task 2.2 (Smart Address Guide):** Implementasi handler `openExternalNavigation(lat, lng)` untuk membuka Google Maps / Waze secara native.
* [ ] **Task 2.3 (Quick Contact Decision):** Buat logika penghitung percobaan panggilan (*call counter*) & handler penunda paket (`rescheduleDelivery`).
* [ ] **Task 2.4 (Quick Contact Decision):** Integrasikan handler pemicu template pesan cepat ke WhatsApp / SMS via Deep Linking (`whatsapp://send?phone=...&text=...`).

#### **Fase 3: Implementasi Modul 3 (Offline Engine)**
* [ ] **Task 3.1 (Offline Camera):** Hubungkan komponen Kamera UI dengan modul *Camera Native*. Simpan file gambar ke direktori `app_cache/proofs/` dan catat URI ke DB `delivery_proofs`.
* [ ] **Task 3.2 (Network Listener):** Buat modul pengawas jaringan (*Network Status Listener*) yang memantau perubahan koneksi (Online/Offline).
* [ ] **Task 3.3 (Background Sync Processor):** Buat fungsi `processSyncQueue()` yang secara otomatis mengunggah payload tertunda ketika sinyal internet aktif kembali.

#### **Fase 4: Wiring ke UI & Edge Case Handling**
* [ ] **Task 4.1:** Pasangkan *event handler* tombol-tombol UI yang sudah ada ke fungsi logika bisnis yang telah dibuat pada Fase 2 & 3.
* [ ] **Task 4.2:** Tambahkan indikator status visual UI (*badge*: "Tersimpan Lokal", "Menunggu Sinyal", "Tersinkronisasi").
* [ ] **Task 4.3:** Uji skenario transisi jaringan (Online -> Offline -> Online) untuk memastikan data tidak terhapus atau ganda.

---

## 4. Spesifikasi Logika Bisnis Modul Teknis

### 4.1 Modul 1: Smart Address Guide
* **Tujuan Logika:** Memastikan data alamat yang parsial disajikan secara terstruktur dan dapat memicu navigasi eksternal.
* **Logika Handler Navigasi:**
```typescript
async function handleOpenNavigation(latitude: number, longitude: number, label: string) {
  const destination = `${latitude},${longitude}`;
  const url = Platform.select({
    ios: `maps:0,0?q=${label}@${destination}`,
    android: `geo:0,0?q=${destination}(${label})`
  });
  
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  } else {
    // Fallback ke browser Google Maps
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${destination}`);
  }
}
```

---

### 4.2 Modul 2: Quick Contact Decision Engine
* **Tujuan Logika:** Mencegah kurir tertahan lama di satu lokasi ketika penerima tidak dihubungi.
* **Flow State Decision:**

```
[Kurir Ketuk "Hubungi Penerima"]
       │
       ▼
[Panggilan / Pesan Dikirim] ──(Tidak Dijawab)──► [Increment unresponsive_count]
                                                        │
                                                        ▼
                                           (unresponsive_count >= 2)
                                                        │
                                                        ▼
                                           [Tampilkan Popup Template Quick Message]
                                                        │
                                                        ▼
                                           [Ketuk "Lanjutkan Rute"]
                                                        │
                                                        ▼
                                           [Set Status = FAILED_ATTEMPT]
                                           [Pindahkan ke Delivery Exception Queue]
                                           [Buka Detail Paket Berikutnya]
```

---

### 4.3 Modul 3: Offline Delivery Record & Auto-Sync Engine
* **Tujuan Logika:** Memungkinkan pengambilan foto bukti dan konfirmasi paket saat koneksi mati, lalu mengirimkannya secara otomatis saat online.
* **Algoritma Queue Processor:**

```typescript
class SyncEngine {
  private isProcessing = false;

  async processQueue() {
    if (this.isProcessing) return;
    const isConnected = await NetworkInfo.isConnected();
    if (!isConnected) return;

    this.isProcessing = true;
    const pendingItems = await LocalDB.getPendingSyncItems();

    for (const item of pendingItems) {
      try {
        await LocalDB.updateSyncStatus(item.id, 'SYNCING');
        
        if (item.payload_type === 'UPLOAD_PROOF') {
          await APIClient.uploadProofPhoto(item.payload_json);
        } else if (item.payload_type === 'UPDATE_STATUS') {
          await APIClient.updateDeliveryStatus(item.payload_json);
        }

        await LocalDB.markAsSynced(item.id);
      } catch (error) {
        await LocalDB.incrementRetryCount(item.id);
        await LocalDB.updateSyncStatus(item.id, 'FAILED');
      }
    }
    this.isProcessing = false;
  }
}
```

---

## 5. Panduan Instruksi Prompt untuk OpenCode

Gunakan templat instruksi (*prompt directives*) berikut saat meminta **OpenCode** mengeksekusi tugas pengkodean per modul:

### Prompt 1: Pengkodean State Store & Database Local-First
> *"OpenCode, buatkan modul database lokal menggunakan AsyncStorage / SQLite untuk menyimpan data pengantaran paket. Buat skema tabel `deliveries`, `delivery_proofs`, dan `sync_queue` sesuai spesifikasi di plan.md. Pastikan semua fungsi CRUD bersifat asynchronous dan memiliki error handling yang menangani kondisi memori penuh."*

### Prompt 2: Wiring Modul Quick Contact Decision
> *"OpenCode, integrasikan antarmuka layar kontak penerima yang sudah ada dengan logika Quick Contact Decision. Tambahkan event listener saat tombol 'Penerima Tidak Merespons' diketuk: naikkan counter kegagalan, picu WhatsApp deep link dengan template pesan otomatis, dan saat tombol 'Lanjutkan Rute' diketuk, ubah status paket menjadi FAILED_ATTEMPT lalu navigasikan aplikasi ke paket berikutnya di rute."*

### Prompt 3: Implementasi Mesin Offline Sync Engine
> *"OpenCode, buat modul `SyncEngine.ts` yang mendengarkan perubahan status koneksi internet (NetInfo). Saat aplikasi dalam kondisi Offline, simpan foto bukti pengiriman ke direktori lokal dan masukkan payload ke `sync_queue`. Saat NetInfo mendeteksi koneksi Kembali Online, pemicu proses upload otomatis berurutan dari `sync_queue` ke mock API gateway."*

---

## 6. Verifikasi & Pengujian Kode (Verification Checklist)

Sebelum menyelesaikan pengerjaan kode, lakukan pengujian fungsional berikut:

1. **Uji Offline Total:** Matikan Wi-Fi dan Data Seluler pada simulator/perangkat. Lakukan proses pengantaran paket dari memilih alamat -> foto bukti -> simpan. Pastikan aplikasi **tidak crash**, pesan error sinyal **tidak muncul**, dan status menunjukkan *"Tersimpan di Perangkat"*.
2. **Uji Re-koneksi Sinyal:** Nyalakan kembali Wi-Fi / Data Seluler. Amati apakah *SyncEngine* secara otomatis memicu proses pengunggahan data tertunda hingga status berubah menjadi *"Tersinkronisasi"*.
3. **Uji Navigasi Alamat:** Ketuk tombol *"Buka Navigasi"* pada Smart Address Guide. Pastikan aplikasi berhasil memicu deep-link ke Google Maps dengan koordinat yang presisi.

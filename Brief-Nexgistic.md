# Brief Nexgistic: Smart Last-Mile Delivery

## 1. Gambaran Umum

**Nexgistic** adalah prototipe aplikasi web untuk **kurir last-mile delivery** (judul di layar: "Smart Last-Mile Delivery"). Aplikasi ini membantu kurir menemukan lokasi dengan cepat, menangani penerima yang sulit dihubungi, dan mencatat bukti pengiriman meski jaringan buruk.

- **Platform:** web, dibangun dengan Vue (berkas `.vue` + `useDeliveryStore.js` sebagai penyimpanan state)
- **Prototipe:** https://ux-logistik-tubes.vercel.app/
- **Login:** lokal (ID/email apa saja yang tidak kosong, password minimal 6 karakter), tidak terhubung ke server autentikasi
- **Tujuan UX:**
  - Do-goal: menemukan lokasi dengan cepat dan menyelesaikan dokumentasi dengan langkah minimal
  - Be-goal: kurir merasa kompeten, profesional, dan dapat diandalkan

**Legenda status:**
- ✅ Sudah ada di prototipe (disebut di laporan Tugas Besar 10)
- 💡 Usulan fitur (belum tentu ada di prototipe; perlu disesuaikan dengan brief dosen)

---

## 2. Fitur Utama (Konsep yang Diuji)

### 2.1 Smart Address Guide (DO1) ✅
Membantu kurir memahami alamat yang tidak lengkap. Dibuka lewat tombol **"Detail alamat"**.

| Fitur | Detail |
|---|---|
| Petunjuk akses | Teks arahan, contoh: "Masuk gerbang utama, belok kanan, rumah kedua sebelah kiri." |
| Daftar patokan | Daftar bernomor: Gerbang biru, Dekat minimarket, Rumah sudut |
| Penjelasan istilah | "Patokan (titik acuan): penanda di sekitar alamat, seperti gerbang biru atau minimarket." |
| Address Verification Assistant | Kartu "Periksa alamat sebelum berangkat" dengan tombol utama **"Tandai sudah diperiksa"**, berubah menjadi **"Alamat terverifikasi"** (ikon `!` berganti `✓`) |
| Tombol navigasi | **"Buka navigasi peta"** (lihat bagian 4) |
| Scheduled Recipient Response | Kartu "Konfirmasi waktu penerima" + tombol "Jadwalkan konfirmasi" (simulasi) |

### 2.2 Quick Contact Decision (DO2) ✅
Membantu kurir memutuskan tindakan saat penerima tidak merespons. Dibuka lewat tombol **"Butuh keputusan kontak?"**.

| Fitur | Detail |
|---|---|
| Info panggilan | Banner jumlah percobaan panggilan yang belum dijawab |
| Pesan templat | Kartu "Konfirmasi kedatangan": "Halo, saya kurir ekspedisi di depan lokasi pengantaran Paket #08421. Mohon konfirmasi." + tombol **"Kirim pesan cepat"** |
| Catat panggilan | Tautan "Catat panggilan tidak dijawab" |
| Keputusan rute | Kartu "Lewati sementara?" + tombol **"Lanjutkan rute"** (paket masuk Antrean Terkendala, dikunjungi lagi di akhir rute) |
| Pilihan penanganan | Tiga kartu tindakan, masing-masing dengan keterangan kapan dipakai dan chip hasil (tabel di bawah) |

| Pilihan | Keterangan | Chip hasil | Perilaku sistem |
|---|---|---|---|
| Tunggu di lokasi | Pilih jika penerima bilang akan segera keluar. Anda menunggu di titik antar. | Tetap di rute | Status paket "Menunggu di lokasi", paket tetap di rute |
| Jadwalkan ulang | Pilih jika penerima meminta diantar di waktu lain. | Masuk antrean kunjungan ulang | Paket masuk antrean kunjungan ulang |
| Titipkan ke satpam / tetangga | Pilih jika ada orang di lokasi yang bisa menerima paket. | Masuk antrean kunjungan ulang | Perilaku teknis sama dengan Jadwalkan ulang |

Kartu terpilih ditandai `✓`. Notifikasi muncul sesuai label, contoh: "Status paket diubah menjadi: Tunggu di lokasi."

### 2.3 Offline Delivery Record (DO4) ✅
Mencatat bukti pengiriman saat jaringan buruk. Dibuka lewat tombol **"Buka pencatatan bukti"**.

| Fitur | Detail |
|---|---|
| Ambil foto bukti | Simulasi pengambilan foto |
| Simpan bukti dan status | Menyimpan bukti ke perangkat |
| Pilihan status pengiriman | Contoh: "Terkirim ke penerima" |
| Banner mode offline | "Mode offline, data disimpan di perangkat" (hanya tampil saat offline) |
| Kartu status dua tahap | **Tahap 1:** ikon ◷ "Menunggu jaringan" (warna peringatan, bukan merah) + "Bukti aman di ponsel dan akan terkirim otomatis saat jaringan pulih." **Tahap 2:** ikon ✓ "Sinkronisasi berhasil" (hijau) + "Bukti sudah terkirim ke server." |
| Simulasi koneksi | Tombol "Simulasikan koneksi pulih" |
| Status sinkron gagal | Cabang "Sebagian data gagal disinkronkan." ada di kode, belum bisa dipicu dari UI |

---

## 3. Fitur Pendukung Aplikasi

### 3.1 Akun dan Navigasi Umum
- ✅ Login dan logout (tombol "Keluar")
- ✅ Header: sapaan kurir ("Halo, Farhan") dan indikator **Online/Offline**
- ✅ Navigasi bawah: **Rute, Antrean, Riwayat, Notifikasi**
- ✅ Halaman **Rute Hari Ini** (daftar paket + label status, contoh "Menunggu di lokasi")

### 3.2 Manajemen Tugas
- ✅ Daftar paket pada Rute Hari Ini
- ✅ Antrean (termasuk Antrean Terkendala dan kunjungan ulang)
- ✅ Riwayat pengiriman
- 💡 Detail paket: nama penerima, alamat, nomor resi, catatan
- 💡 Pengelompokan/pengurutan paket berdasarkan rute
- 💡 Pengambilan paket (pickup) dari gudang/hub dengan scan barcode/QR

### 3.3 Navigasi
- ✅ Tombol "Buka navigasi peta"
- ✅ Petunjuk akses dan patokan alamat
- 💡 Peta dan rute optimal multi-stop
- 💡 Estimasi waktu tiba (ETA)
- 💡 Penanda lokasi pada peta

### 3.4 Komunikasi
- ✅ Pesan templat dan kirim pesan cepat
- ✅ Catat panggilan tidak dijawab
- ✅ Notifikasi in-app (contoh: perubahan status paket)
- ✅ Jadwal konfirmasi penerima (simulasi)
- 💡 Telepon dan chat langsung ke penerima
- 💡 Notifikasi otomatis ke penerima (kurir menuju lokasi, sudah tiba)
- 💡 Kontak admin/dispatcher

### 3.5 Bukti Pengiriman (Proof of Delivery)
- ✅ Foto bukti (simulasi)
- ✅ Pilihan status pengiriman
- 💡 Tanda tangan digital
- 💡 Kode OTP/PIN dari penerima
- 💡 Status: terkirim, gagal, dititipkan
- 💡 Alasan gagal kirim: penerima tidak ada, alamat salah, ditolak

### 3.6 Offline dan Sinkronisasi
- ✅ Penyimpanan lokal dan sinkronisasi otomatis saat jaringan pulih
- ✅ Indikator mode offline
- 💡 Penanganan gagal sinkron dan percobaan ulang (di kode sudah ada cabangnya)

### 3.7 Performa
- 💡 Ringkasan pengiriman harian (berhasil, gagal, tertunda)

### 3.8 Profil dan Pengaturan
- 💡 Profil kurir dan kendaraan
- 💡 Status ketersediaan (aktif, istirahat)
- 💡 Pengaturan bahasa dan notifikasi
- 💡 Bantuan / laporan masalah

*(Fitur keuangan seperti COD dan insentif, serta fitur keselamatan, sengaja tidak dimasukkan.)*

---

## 4. Navigasi Peta pada Prototipe

**Yang diketahui:** Layar DO1 punya tombol utama **"Buka navigasi peta"** yang berada setelah panel verifikasi dan panel jadwal. Tombol ini memakai gaya `.secondary-button` menurut Lampiran D (sementara di Gambar 10 tampil merah penuh, jadi perlu dicek ulang konsistensinya).

**Yang tidak diketahui:** Laporan **tidak menyebutkan** tool, library, atau API yang dipakai untuk peta, dan tidak ada satu pun tangkapan layar peta di laporan. Jadi belum bisa dipastikan apakah tombol itu membuka aplikasi peta eksternal, menampilkan peta di dalam aplikasi, atau masih berupa simulasi.

**Cara memastikan (untuk tim):**
1. Buka `SmartAddressGuide.vue`, cari teks "Buka navigasi peta" atau "navigasi", lalu lihat handler `@click`-nya.
2. Cek `package.json` untuk dependensi seperti `leaflet`, `@googlemaps/js-api-loader`, `mapbox-gl`, atau `maplibre-gl`.
3. Cek `index.html` untuk tag `<script>` peta.

**Opsi jika perlu ditentukan** (ini usulan, bukan kondisi saat ini):

| Opsi | Cara kerja | Kelebihan | Catatan |
|---|---|---|---|
| Deep link Google Maps | Tombol membuka `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG` | Tanpa API key, paling cepat, kurir sudah terbiasa | Peta tidak tampil di dalam aplikasi |
| Leaflet + OpenStreetMap | Peta tertanam di halaman | Gratis, tanpa API key | Perlu penanganan tile saat offline; routing butuh layanan tambahan (OSRM) |
| Google Maps JavaScript API | Peta + rute tertanam | Fitur lengkap, ETA, multi-stop | Perlu API key dan billing |
| Mapbox GL / MapLibre | Peta tertanam, bisa kustom | Tampilan fleksibel, dukung offline tiles | Perlu akun/token (Mapbox) |

Untuk prototipe UX yang fokus pada pengujian konsep, **deep link Google Maps** biasanya cukup, karena tidak menambah beban pengembangan dan tidak mengubah alur yang sudah diuji.

---

## 5. Catatan Penting
- Perbaikan DO1, DO2, DO4 **belum diuji ulang** ke kurir; prioritas uji ulang adalah DO4.
- Elemen Address Verification Assistant, Scheduled Recipient Response, dan antrean terkendala ada di prototipe tetapi tidak dievaluasi di laporan.
- Halaman Antrean, Riwayat, dan Notifikasi tidak dijelaskan isinya di laporan.
- Item bertanda 💡 adalah usulan; cocokkan dengan brief dosen sebelum dimasukkan ke ruang lingkup.

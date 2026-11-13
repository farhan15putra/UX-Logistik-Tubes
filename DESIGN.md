# DESIGN.md — Smart Last-Mile Delivery (Aplikasi Kurir)

Panduan desain visual untuk prototipe Figma (Hi-Fi) aplikasi mobile kurir. Mengacu pada PRD (3 modul: Smart Address Guide, Quick Contact Decision, Offline Delivery Record) dan referensi dashboard "Shipment Track" (merah koral, putih, background off-white, kartu rounded).

Prinsip utama: **sedikit warna, banyak ruang, satu aksen merah.** Semua keputusan desain tunduk pada Outdoor UX: terbaca sekilas, tombol besar, kontras tinggi.

---

## 1. Karakter Visual (dari referensi)

- Background layar off-white hangat, konten dalam **kartu putih besar dengan sudut membulat**.
- **Satu warna aksen merah koral** untuk elemen penting: tombol utama, rute di peta, pin bernomor, kartu highlight, badge aktif.
- Satu kartu "hero" berwarna merah solid dengan teks putih besar untuk angka kunci.
- Teks hitam pekat, judul besar dan tegas, label kecil abu.
- Tanpa gradien berlebihan, tanpa bayangan tebal, tanpa dekorasi. Pemisah memakai spasi, bukan garis.
- Ikon bergaya outline tipis, konsisten.

---

## 2. Palet Warna (dibatasi 6 warna inti)

| Token | Hex | Fungsi |
| :--- | :--- | :--- |
| `primary` | `#DC2F2F` | Tombol utama, rute peta, pin, kartu hero, tab aktif, badge penting |
| `primary-soft` | `#FFE4E1` | Latar chip/badge ringan, state terpilih, tint kartu sekunder |
| `bg` | `#F4F4EF` | Background layar (off-white hangat) |
| `surface` | `#FFFFFF` | Semua kartu, bottom sheet, input |
| `ink` | `#111111` | Teks utama, alamat, nomor blok |
| `ink-muted` | `#5F5F5A` | Teks sekunder, label, placeholder |

Warna tambahan **hanya untuk status fungsional** (boleh dipakai, tetap jangan dijadikan dekorasi):

| Token | Hex | Fungsi |
| :--- | :--- | :--- |
| `success` | `#1E8E4E` | "Sinkronisasi Berhasil", "Terkirim" |
| `warning` | `#B45309` | Banner "Penerima Belum Merespons", "Menunggu Jaringan" (latar `#FFF1D6`) |

Aturan:
- Maksimal **satu elemen merah solid dominan per layar** selain tombol aksi (misalnya kartu hero atau tombol utama), supaya mata langsung tahu apa yang penting.
- Jangan memakai abu tipis sebagai latar teks. Teks selalu `ink` atau `ink-muted` di atas `surface` atau `bg`.
- Teks di atas `primary` selalu putih dan bold.
- Kontras: teks biasa minimal 4.5:1, teks besar/bold minimal 3:1. Cek ulang pasangan warna di Figma dengan plugin kontras sebelum finalisasi.

---

## 3. Tipografi

Font: **Manrope** (mirip referensi; alternatif: Inter). Sans-serif, bersih, terbaca di bawah sinar matahari.

| Gaya | Ukuran | Weight | Pemakaian |
| :--- | :--- | :--- | :--- |
| Display | 32 sp | Bold | Angka kunci di kartu hero (mis. "96%", "12 paket") |
| Title | 24 sp | Bold | Judul layar ("Rute Hari Ini") |
| Heading | 20 sp | SemiBold | Judul kartu |
| **Address** | **18 sp** | **Bold** | Alamat, nama jalan, nomor rumah (minimal 16 sp sesuai PRD) |
| Body | 16 sp | Medium | Teks isi, patokan, petunjuk rute |
| Label | 14 sp | Medium | Label kecil, status, keterangan |

Tidak ada teks di bawah 14 sp. Tidak memakai weight Light.

---

## 4. Spasi, Radius, dan Elevasi

- Grid spasi kelipatan 4: `4, 8, 12, 16, 24, 32`.
- Margin layar 16 dp. Padding dalam kartu 16 dp (kartu hero 20 dp).
- Jarak antar kartu 12 dp. Jarak antar tombol minimal 12 dp.
- Radius: kartu **24 dp**, tombol **16 dp**, chip/badge **pill (999)**, input 14 dp.
- Elevasi: hampir datar. Kartu putih di atas `bg` sudah cukup terpisah. Bayangan maksimal `0 2 8 rgba(0,0,0,0.06)`, hanya untuk bottom nav dan bottom sheet.

---

## 5. Layout: Adaptasi Referensi ke Mobile

Referensi adalah dashboard desktop (sidebar + grid kartu). Aplikasi kurir berjalan di ponsel, jadi **gaya, urutan kartu, dan bahasa visualnya dipertahankan**, sedangkan sidebar diganti bottom navigation.

| Elemen referensi | Padanan di aplikasi kurir |
| :--- | :--- |
| Sidebar menu (Dashboard, Shipment, History, Notification) | **Bottom nav** 4 tab: Rute, Antrean, Riwayat, Notifikasi (tab aktif = pill merah) |
| Header "Welcome back, Alex!" + avatar | Header "Halo, [Nama]" + avatar + indikator jaringan di kanan |
| Judul "Shipment track" + dropdown + search | Judul "Rute Hari Ini" + ikon search |
| Kartu peta dengan rute merah, pin bernomor 1-2-3 | Kartu peta di bagian atas dengan rute merah dan pin urutan paket; chip filter di atas peta |
| Kartu "Shipment details" | **Smart Address Guide** (paket aktif) |
| Kartu "Current truck capacity" (progress 86%) | **Progres paket hari ini** (mis. 86% terkirim) |
| Kartu merah "Route efficiency 96%" | **Kartu hero merah**: sisa paket / target harian |
| Kartu "Shipment trends" | Ringkasan per jam atau per hari (opsional, di Riwayat) |
| Kartu "Chat" | **Quick Contact Decision** (pesan cepat WhatsApp) |
| Alert "Geofencing alert" di peta | Banner status jaringan / paket bermasalah |

Struktur layar utama (scroll vertikal, 1 kolom):

```
[Header: Halo, Farhan            🔶 Online/Offline]
[Kartu Peta: rute merah, pin 1-2-3, chip "Rute | Antrean"]
[Kartu Hero merah: "12 paket tersisa" + progress]
[Kartu Paket Aktif: resi, penerima, BLOK B-12, patokan]
[Kartu Status Sinkronisasi: 3 menunggu / semua tersimpan]
[Bottom Nav: Rute | Antrean | Riwayat | Notifikasi]
```

Tombol keputusan kritis selalu di **zona ibu jari (bawah layar)**, sticky di atas bottom nav.

---

## 6. Komponen

### Tombol
- **Primary**: latar `primary`, teks putih bold 16 sp, tinggi **56 dp** (minimal 48), radius 16, lebar penuh.
- **Secondary**: latar `surface`, border 1.5 dp `primary`, teks `primary` bold.
- **Tertiary / teks**: tanpa latar, teks `ink`, underline tipis (seperti "Read more" di referensi).
- Tekan: gelap 10%, respons visual < 200 ms.

### Kartu
- Latar `surface`, radius 24, padding 16, tanpa border.
- Judul kartu di kiri atas (Heading), aksi sekunder di kanan atas (teks + underline).
- **Kartu hero**: latar `primary`, teks putih, angka Display besar, pola titik halus putih 15% opasitas di sudut (boleh dihilangkan agar lebih sederhana).

### Chip dan Badge
- Pill, tinggi 32 dp. Default: `primary-soft` dengan teks `primary` (atau `ink`). Aktif: `primary` solid, teks putih.
- **Badge Blok** (Smart Address Guide): pill besar, latar `primary`, teks putih bold 20 sp, mis. `BLOK B-12`. Ini elemen paling menonjol di layarnya.
- Badge status: `✓ Data Tersimpan di Perangkat` (success), `◷ Menunggu Jaringan` (warning), `✓ Sinkronisasi Berhasil` (success).

### Peta
- Peta bergaya minimal: jalan putih/abu muda di atas `bg`, tanpa warna lain.
- Rute: garis merah `primary` tebal 4 dp. Pin: lingkaran putih bernomor dengan border merah, pin aktif solid merah.

### Pin, Progress, dan Banner
- Progress bar: track `primary-soft`, isi `primary`, tinggi 8 dp, radius pill.
- Banner status: lebar penuh di bawah header, radius 16, latar tint status, ikon + teks 14 sp bold.

### Ikon
- Outline 1.5-2 dp, ukuran 24 dp, warna `ink` (aktif: `primary`). Emoji pada wireframe PRD diganti ikon sungguhan di Hi-Fi.

---

## 7. Spesifikasi Per Modul

### Modul 1: Smart Address Guide
1. Header kartu: `Paket #08421` dan penerima + badge prioritas.
2. **Badge BLOK B-12** paling atas dan paling besar.
3. Alamat: Address 18 sp bold, `ink`.
4. Patokan: 3 chip dengan ikon (Gerbang Biru, Dekat Minimarket, Rumah Sudut), latar `primary-soft`.
5. Petunjuk rute: satu kartu teks Body 16 sp, langkah dipisah panah.
6. Sticky bawah: Primary `Buka Navigasi Peta`, di sebelahnya Secondary `Lihat Detail Alamat`.

### Modul 2: Quick Contact Decision
1. Banner warning di atas: "Penerima Belum Merespons Panggilan".
2. Kartu pesan: pratinjau templat WhatsApp + Primary `Kirim Pesan Cepat`.
3. Primary kedua `Lanjutkan Rute` (di bawah, zona ibu jari).
4. Opsi antrean terkendala sebagai chip: Jadwalkan Ulang, Titip Satpam/Tetangga, Penerima Tidak di Tempat.
5. Feedback setelah `Lanjutkan Rute`: toast "Paket dipindah ke Antrean Terkendala", paket berlabel "Menunggu Konfirmasi Penerima".

### Modul 3: Offline Delivery Record
1. Banner warning "Mode Offline: data disimpan di perangkat".
2. Area foto bukti besar (kartu putih, border putus-putus `primary` seperti kartu "Create new Request" di referensi) dengan tombol kamera merah di tengah.
3. Pilihan status sebagai chip (Terkirim Penerima Langsung, Titip Satpam, Depan Rumah).
4. Sticky bawah: Primary `Simpan Bukti & Status`.
5. Setelah simpan: badge success `✓ Data Tersimpan di Perangkat`, lalu daftar antrean unggah `◷ Menunggu Jaringan`. Saat koneksi pulih berubah ke `✓ Sinkronisasi Berhasil` (transisi warna warning ke success).

---

## 8. Aturan Outdoor UX (wajib)

- Target ketuk minimal **48 x 48 dp**, jarak antar tombol minimal **12 dp** (aman untuk sarung tangan).
- Informasi krusial terbaca dalam < 2 detik: blok/nomor rumah, patokan, status.
- Latar terang, teks hitam pekat. Tidak ada dark mode di versi prototipe.
- Aksi kritis di bawah layar, operasi satu tangan.
- Maksimal satu keputusan utama per layar.

---

## 9. Motion dan Feedback

- Transisi antar-layar: slide/fade 200 ms, tanpa loading screen rumit.
- Tap tombol: perubahan warna instan dan getaran halus (jika disimulasikan).
- Perubahan status sinkronisasi: crossfade 300 ms warning ke success.
- Gunakan Smart Animate Figma untuk simulasi offline ke online.

---

## 10. Checklist Figma

1. Buat Color Styles dan Text Styles sesuai token di atas.
2. Buat Variables untuk warna, spasi, dan radius.
3. Bangun komponen: Button (primary, secondary, tertiary), Card, Chip, Badge, Banner, Progress, Bottom Nav, Pin, Header.
4. Susun frame 390 x 844 (iPhone 14) dengan auto layout, margin 16.
5. Layar minimal: Dashboard Rute, Smart Address Guide, Quick Contact Decision, Offline Delivery Record (offline), Offline Delivery Record (tersimpan), Antrean Terkendala.
6. Hubungkan prototype: Dashboard → Address Guide → Navigasi; Quick Contact → Lanjutkan Rute → Antrean; Record offline → Tersimpan → Sinkronisasi Berhasil.
7. Cek kontras dan ukuran tap target sebelum concept test.

---

## 11. Yang Dihindari

- Warna aksen kedua (biru, hijau, ungu) sebagai dekorasi.
- Gradien, glassmorphism, bayangan tebal, ilustrasi rumit.
- Teks kecil (< 14 sp) atau abu muda di atas putih.
- Lebih dari satu kartu merah solid pada satu layar.
- Ikon campuran gaya (outline dan filled bersamaan).

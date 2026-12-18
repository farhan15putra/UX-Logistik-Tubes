# Nexgistic: fitur dan verifikasi

## Lingkup

Prototipe Vue lokal, bukan layanan pengiriman produksi. Tidak menambahkan backend, autentikasi server, COD, insentif, atau fitur keselamatan.

- Palet merah koral, off-white, Manrope, kartu rounded, dan logo lama dipertahankan untuk konsistensi identitas.
- Desktop memisahkan paket aktif dari ringkasan; mobile memakai satu kolom agar tindakan terbaca dan mudah diketuk.
- Warna hijau/peringatan hanya untuk status, bukan dekorasi. Tidak ada aset identitas baru.
- ENERGY 1 / RHYTHM 1 / MOTION 1: antarmuka kerja kurir, keterbacaan dan respons kontrol diutamakan.

## Fitur

| Area | Hasil |
|---|---|
| Rute | Pencarian resi/penerima/alamat, filter rute/semua paket, progres dan ringkasan terkirim/gagal/tertunda |
| Detail paket | Alamat, blok, nomor telepon, koordinat, patokan, petunjuk akses dapat dilengkapi |
| Panduan alamat | Verifikasi dan jadwal konfirmasi tersimpan per paket, bukan state global |
| Peta | Skema bernomor yang bisa dipilih, urutan simulasi jarak terdekat, estimasi waktu berlabel asumsi; navigasi eksternal Google Maps |
| Pickup | Konfirmasi resi dari manifest, deteksi duplikat, simulasi scan, kamera BarcodeDetector bila browser mendukung, input manual sebagai fallback |
| Kontak | Pesan kedatangan/menuju lokasi mengikuti resi aktif, tautan WhatsApp dan telepon, catatan panggilan |
| Keputusan | Tunggu di lokasi, jadwalkan ulang, titip, lewat sementara; antrean memuat semua paket terkait |
| Kunjungan ulang | Kembali ke akhir rute aktif; antrean tidak bergantung pada paket yang sedang dipilih |
| Bukti | Foto kamera/galeri atau simulasi, kompresi foto, penerima, catatan, tanda tangan pointer, PIN demo opsional |
| Hasil | Terkirim langsung, titip, depan rumah dengan izin, gagal kirim dengan alasan wajib |
| Offline | Foto di IndexedDB; foto dan status cukup untuk menyimpan hasil sukses. Nama penerima opsional. |
| Sinkronisasi | Antrean IndexedDB dengan migrasi data lama. Status lokal dan status sinkron dibedakan dengan teks, ikon, dan warna. Proses saat koneksi pulih; satu percobaan ulang otomatis jika gagal. |
| Riwayat | Filter hasil, pencarian, buka bukti, ekspor JSON termasuk foto |
| Notifikasi | Catatan aktivitas, waktu, jumlah belum dibaca, tandai semua dibaca |
| Profil | Nama, ID, kendaraan, plat, aktif/istirahat, preferensi pemberitahuan, kontak dispatcher |
| Bantuan | Panduan sinkron/kembali ke rute, laporan masalah lokal, ekspor data |

## Bukti pengujian

| Pemeriksaan | Hasil |
|---|---|
| `npm test` | PASS: draft per paket, pickup tidak dikenal/duplikat, antrean dua paket, kunjungan ulang, validasi foto/PIN/alasan, gagal quota tidak mengubah hasil, simpan atomik, reload, gagal sinkron, retry, ringkasan |
| `npm run build` | PASS: build Vite produksi |
| Login browser | PASS: formulir kosong menampilkan validasi; ID dan password 6 karakter membuka dashboard |
| Alamat browser | PASS: tombol verifikasi berubah, jadwal tersimpan dan tercatat |
| Kontak/antrean browser | PASS: teks kosong tanpa angka nol, hitung panggilan, tiga chip hasil, titip dan buka bukti, jadwalkan tanpa tanggal, lanjutkan rute tanpa menimpa keputusan |
| Pickup browser | PASS: simulasi scan mengisi resi dan konfirmasi mengubah status |
| Bukti browser | PASS: foto wajib, PIN salah ditolak, foto simulasi dan tanda tangan tersimpan, offline menunggu jaringan |
| Sinkron browser | PASS: bukti dan antrean bertahan saat reload offline, gagal unggah simulasi terlihat, lalu satu retry otomatis berhasil |
| Offline sungguhan | PASS: build preview, service worker aktif, jaringan Playwright dimatikan, reload berhasil, bukti lokal tetap terlihat |
| Gagal kirim browser | PASS: alasan kosong ditolak, alasan dipilih tersimpan, filter riwayat gagal memuat paket terkait |
| Profil browser | PASS: nama/ketersediaan tersimpan, laporan lokal tercatat |
| Notifikasi browser | PASS: tandai dibaca menghasilkan 0 belum dibaca |
| Ekspor/logout browser | PASS: unduhan `nexgistic-data.json`; keluar kembali ke layar login |
| Responsive | PASS: overflow horizontal tidak ada di desktop 1440 px serta mobile 390/320 px; alamat/kontak/bukti/profil diperiksa pada 390 px |
| Console | PASS: tidak ada error atau warning pada sesi browser pengujian |
| Pemeriksa desain | PASS: Impeccable detector mengembalikan `[]` untuk sumber UI yang diubah |

## Delivery gate

- PASS fungsi inti: kontrol yang diuji menghasilkan perubahan state, navigasi, validasi, atau unduhan seperti tabel di atas.
- PASS kejujuran data: paket tambahan bertanda contoh/simulasi, peta skematis dan estimasi diberi asumsi, tidak mengklaim server menerima data nyata.
- PASS penyimpanan: snapshot antrean ditulis ke IndexedDB sebelum referensinya diterbitkan bersama bukti, status, dan riwayat. Kegagalan tulis tidak menimpa snapshot sebelumnya.
- PASS ketahanan: kasus kosong, memuat, gagal rute, gagal validasi, gagal sinkron, retry, reload offline diuji.
- PASS konsistensi: gaya incumbent dipertahankan, layout desktop/mobile diperiksa lewat screenshot.

## Batas prototipe

- Sinkronisasi hanya simulasi lokal. Produksi perlu API terautentikasi, penyimpanan bukti server, dan idempotency.
- Login lokal bukan batas keamanan atau isolasi data antar akun. Data tetap di browser yang sama setelah logout.
- PIN demo `123456` bukan OTP nyata. Tanda tangan opsional, nama penerima menjadi alternatif input.
- Peta bukan tile jalan atau routing lalu lintas; urutan dan estimasi memakai jarak garis lurus.
- Konfirmasi terjadwal dan laporan masalah tidak mengirim pesan otomatis. WhatsApp perlu aksi kirim pengguna.
- Bahasa hanya Indonesia. Kamera fisik, panggilan telepon, dan pesan terkirim belum diuji pada perangkat nyata.
- Cache app offline bekerja di build produksi sesudah kunjungan online pertama dan instalasi service worker, bukan saat kunjungan pertama tanpa internet.
- Foto dan data penerima dalam ekspor harus disimpan secara aman. Menghapus data browser akan menghapus bukti lokal.
- Uji ulang ke kurir belum dilakukan. Pakai skenario Tubes 09 dan acak urutan ketiga konsep sepenuhnya. Prioritas DO4: minta kurir menjelaskan apakah bukti sudah tersimpan saat offline dan kapan bukti dianggap terkirim, tanpa petunjuk moderator.

## Menjalankan

```sh
npm test
npm run build
npm run dev
```

Untuk menguji reload offline, gunakan `npm run build` lalu `npm run preview`, buka online dahulu hingga service worker terpasang, kemudian matikan jaringan.

# Follow-up Review Claude: Prototipe Nexgistic

## Scope

Dua perubahan kecil diterapkan sesuai permintaan. Tidak ada perubahan logika, alur, label opsi, atau urutan elemen utama.

## Build

Perintah:

```text
npm run build
```

Hasil: **LOLOS**

```text
✓ 28 modules transformed.
✓ built in 203ms
```

Tidak ada pesan error build.

Lint tidak dijalankan karena `package.json` tidak memiliki script `lint`.

## Diff ringkas

### `src/components/OfflineDeliveryRecord.vue`

Tambah satu baris kecil di bawah status sinkronisasi, hanya saat `store.recordSaved` aktif. Teks berganti berdasarkan `store.syncComplete`:

- Saat menunggu jaringan:
  - `Bukti aman di ponsel dan akan terkirim otomatis saat jaringan pulih.`
- Saat sinkronisasi berhasil:
  - `Bukti sudah terkirim ke server.`

Ikon dan warna status lama tetap. Tidak ada warna merah pada keterangan baru.

### `src/components/QuickContactDecision.vue`

Blok opsi tetap berada di bagian `Pilihan penanganan`. Label dan urutan tetap:

1. `Jadwalkan ulang`
2. `Titip satpam / tetangga`
3. `Penerima tidak di tempat`

Setiap opsi sekarang memiliki keterangan:

- `Paket ditandai untuk dikunjungi ulang.`
- `Paket ditandai untuk dikunjungi ulang.`
- `Paket ditandai untuk dikunjungi ulang.`

Keterangan sama karena ketiga opsi memanggil `store.markException(type)`. Fungsi tersebut menyimpan `exceptionType`, mengubah status paket menjadi `FAILED_ATTEMPT`, memasukkan `EXCEPTION_LOG` ke antrean, dan menampilkan status untuk kunjungan ulang.

### `src/style.css`

Tambah style sekunder:

- `.sync-help`: teks kecil abu-abu untuk keterangan status DO4.
- `.option-item`: layout label dan keterangan opsi.
- `.option-item small`: teks kecil sekunder untuk keterangan DO2.

## Teks persis yang ditambahkan

### DO4

```text
Bukti aman di ponsel dan akan terkirim otomatis saat jaringan pulih.
Bukti sudah terkirim ke server.
```

### DO2

```text
Paket ditandai untuk dikunjungi ulang.
Paket ditandai untuk dikunjungi ulang.
Paket ditandai untuk dikunjungi ulang.
```

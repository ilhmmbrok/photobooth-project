# Cekrek

Photobooth digital berbasis browser dengan frame custom. Pilih frame, jepret lewat kamera atau
unggah foto, atur posisi tiap foto, lalu unduh photostrip PNG pada resolusi asli frame.

Semua pemrosesan terjadi di browser: tidak ada backend, akun, database, atau unggahan foto.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Akses kamera hanya berjalan di `localhost` atau HTTPS.

```bash
npm run build     # build produksi
npm run preview   # pratinjau hasil build
npm run lint      # eslint
```

## Fitur

- Katalog frame dengan filter ukuran (1:3, 2:3, A5, A4/A3, custom), jumlah foto, dan pencarian.
- Kamera dengan hitung mundur otomatis, ganti kamera depan/belakang, atau unggah foto.
- Editor slot: geser, perbesar, dan atur posisi foto per slot sebelum mengunduh.
- Unduh PNG pada resolusi asli frame.
- Pembuat frame custom:
  - Unggah PNG/JPG/WebP.
  - Deteksi slot otomatis dari area transparan (alpha) atau pola kotak-kotak hasil ekspor.
  - Editor slot manual (X/Y/lebar/tinggi/orientasi/foto ke berapa).
  - Simpan ke IndexedDB, ekspor/impor bundle `.cekrek.json`.

## Menambah frame bawaan

1. Taruh file PNG/JPG/WebP di `public/frames/`.
2. Jalankan:

   ```bash
   npm run frames:index
   ```

3. Isi nama, tag, dan deskripsi di `public/frames/manifest.json` bila perlu.
   Manifest lama dipertahankan saat indeks dijalankan ulang.

Frame dengan area foto transparan paling akurat. Frame tanpa alpha yang mengekspor area foto
sebagai pola kotak-kotak juga didukung lewat deteksi otomatis, lalu bisa dirapikan manual.

Frame pengguna harus milik pengguna atau berlisensi bebas.

## Struktur

- `src/pages/` — Home, Templates, Booth, Result, FrameEditor.
- `src/components/` — layout, kamera/unggah, katalog, editor slot, pratinjau strip.
- `src/lib/slots.ts` — deteksi slot alpha dan kotak-kotak.
- `src/lib/canvas.ts` — komposisi photostrip final.
- `src/lib/storage.ts` — penyimpanan frame custom di IndexedDB.
- `src/lib/exportImport.ts` — bundle frame `.cekrek.json`.
- `public/frames/` — frame bawaan dan manifest.
- `public/demo/` — foto contoh dari Lorem Picsum (Unsplash), bukan pelanggan.

Lihat `PRODUCT.md` untuk ringkasan produk dan batasan, serta `PROJECT.md` untuk brief awal.

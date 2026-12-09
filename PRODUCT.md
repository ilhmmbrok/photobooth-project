# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Orang Indonesia yang ingin membuat photostrip digital di acara (pernikahan, wisuda, gathering, acara kantor) atau kapan saja. Dua kelompok utama:

- **Pengguna booth** — memakai webcam atau mengunggah foto, lalu mengunduh hasil. Sering di ponsel, tetapi produk ini fokus pada web responsif.
- **Pembuat frame** — desainer/pengguna yang menyiapkan frame PNG sendiri dan mengatur slot foto.

## Product Purpose

Photobooth digital berbasis browser dengan frame custom. Pengguna memilih frame, mengambil/mengunggah foto, mengatur posisi foto di tiap slot, lalu mengunduh photostrip resolusi penuh. Tanpa akun, tanpa backend, tanpa database.

## Positioning

Frame buatan pengguna bisa diimpor sebagai PNG, area fotonya dideteksi otomatis di browser (termasuk frame yang mengekspor area foto sebagai pola kotak-kotak, bukan transparan), lalu disunting manual. Semua pemrosesan foto terjadi di perangkat; tidak ada foto yang diunggah.

## Operating Context

- Aplikasi berjalan di browser modern (Chrome/Edge/Safari/Firefox), dibuka di `localhost` atau HTTPS karena akses kamera.
- Sumber foto: kamera perangkat (`getUserMedia`) atau unggah file.
- Frame bawaan dan frame pengguna: PNG di `public/frames/` dan frame custom hasil unggah.
- Perangkat penyimpanan lokal: IndexedDB untuk frame custom dan konfigurasi slot.

## Capabilities and Constraints

**Kemampuan (MVP):**
- Katalog frame dengan filter ukuran (1:3, 2:3, A5, A4/A3), jumlah foto, dan pencarian.
- Kamera langsung dengan countdown, ambil beberapa foto sesuai jumlah slot, serta unggah foto sebagai alternatif.
- Komposisi photostrip: foto di-cover ke tiap slot, bisa digeser/di-zoom, frame ditumpuk di atas.
- Unduh PNG pada resolusi asli frame.
- Editor frame custom: unggah PNG, deteksi slot otomatis (alpha atau pola kotak-kotak), edit X/Y/lebar/tinggi/rotasi/photoIndex, tambah/duplikat/hapus slot.
- Simpan frame custom di IndexedDB; ekspor/impor satu file JSON.
- Landing page yang menjelaskan alur dan nilai produk.

**Batasan:**
- Tanpa backend, database, login, pembayaran, atau AI server.
- Foto tidak pernah diunggah ke server.
- Akses kamera hanya berjalan di `localhost`/HTTPS.
- Frame pengguna harus milik pengguna atau berlisensi bebas; karakter berhak cipta tidak disertakan.

**Belum diputuskan:** dukungan PWA/offline penuh, mode cetak multi-strip.

## Brand Commitments

- Nama produk: **Cekrek**.
- Bahasa antarmuka: Indonesia, nada santai tetapi jelas.
- Tidak menyalin aset, logo, ilustrasi, teks, atau template milik Jepreto maupun creator lain.

## Evidence on Hand

- `public/frames/frame-1.png` — frame bawaan yang disediakan pengguna (725×2170, area foto berupa pola kotak-kotak, 3 slot, tema "siKarir").
- Belum ada testimoni, angka pengguna, atau studi kasus nyata. **Jangan mengarang** angka, review, atau klaim.
- Foto contoh untuk demo boleh berupa foto stok berlisensi atau gambar netral; bukan klaim sebagai pelanggan.

## Product Principles

1. **Privasi dulu** — semua foto diproses di perangkat; tidak ada unggahan.
2. **Tanpa setup** — pilih frame, jepret/unggah, unduh; tanpa akun.
3. **Frame dulu** — frame custom adalah pembeda utama, bukan tempelan.
4. **Jujur** — hanya tampilkan klaim yang benar; tanpa angka atau review fiktif.
5. **Cepat di web** — responsif, ringan, dan bisa dipakai di layar kecil maupun besar.

## Accessibility & Inclusion

- Kontrol bisa dijangkau keyboard, fokus terlihat, label form eksplisit, dan teks kontras.
- Bahasa Indonesia sebagai bahasa utama antarmuka.

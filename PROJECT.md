# Jepreto — Dokumen Proyek & Desain

Acuan untuk membuat clone **web photobooth dengan custom frame** (React saja, tanpa backend dan database).

- Sumber: https://jepreto.com/ beserta halaman `/role`, `/template-selection`, `/pricing`, `/booth`, dan blog panduan upload template
- Tanggal riset: 9 Desember 2026
- Bahasa antarmuka asli: Indonesia (`id_ID`), nada santai dan akrab

> **Catatan batasan riset**
> Halaman diambil sebagai teks/markdown, jadi **kode warna, font, spacing, dan animasi tidak terbaca**. Bagian desain di bawah memisahkan mana yang **teramati** dari struktur halaman dan mana yang **usulan** untuk clone. Nilai visual yang pasti perlu dicek langsung lewat DevTools di browser. Halaman `/booth` dirender di sisi klien (hanya tampil "Loading Your Session — Restoring cached photos…"), sehingga alur booth di bawah disusun dari landing page dan panduan resmi.

---

## 1. Ringkasan Proyek

**Jepreto** adalah platform photobooth digital dan marketplace template frame untuk Indonesia. Tagline: *"Abadikan Momen Bareng Jepreto!"* — photobooth digital yang keren, praktis, dan modern, cocok untuk pernikahan, acara kantor, wisuda, dan gathering.

Ada tiga sisi produk:

| Sisi | Untuk siapa | Isi |
|---|---|---|
| **Photobooth online** (`/template-selection`, `/booth`) | Pengguna umum | Pilih template → foto/unggah → edit → unduh photostrip. Gratis, tanpa iklan untuk template tertentu |
| **Creator** (`/create`, `/creator`) | Desainer frame | Unggah frame PNG transparan, atur slot foto, publikasi (Free / Premium / Event), ada ranking creator |
| **Software photobooth** (`/software-photobooth`) | Pemilik usaha booth | Aplikasi desktop berlangganan: antrian, QRIS, multi-device, laporan |

**Statistik yang dipamerkan di landing page:** 200K total pengguna, 100k++ template terpakai, rating 5★. Halaman pricing menyebut angka berbeda per Juli 2026: 300+ photobooth, 94.000+ creator, 94.000+ template, 170.000+ foto diambil.

### Yang relevan untuk clone Anda

Hanya sisi **pengguna photobooth online** dan konsep **frame/template** yang relevan. Software desktop, QRIS, voucher, dashboard creator, kuota Pro, dan verifikasi template **tidak dibawa** karena membutuhkan backend.

---

## 2. Alur Pengguna (User Flow)

### 2.1 Alur inti photobooth (4 langkah, sesuai section "Cara Kerjanya")

1. **Pilih template** — pilih dari katalog, sesuaikan dengan tema acara
2. **Kamera atau unggah** — ambil foto lewat kamera atau unggah gambar, tanpa setup rumit
3. **Edit** — sesuaikan posisi dan tampilan foto agar pas dengan frame sebelum disimpan
4. **Unduh** — unduh photostrip berkualitas tinggi, siap dibagikan

### 2.2 Titik masuk dari landing page

- Tombol **Coba Sekarang** → `/role` (halaman "Choose Your Path"):
  - **Become a Creator** — buat dan bagikan template sendiri
  - **Use Templates** — telusuri koleksi frame
- Navigasi atas: Produk, Software, Booth, Creators, Pricing, tombol **Buat Template**, **Sign in**

### 2.3 Katalog template (`/template-selection`)

- Judul: "Pilih Template Photobooth", subjudul: "Jelajahi template photostrip karya para creator — pilih, foto, dan bagikan hasilnya."
- **Filter:** ukuran (All Sizes), tipe (All Types), urutan (Most Popular), kelayakan (All Eligible), kolom pencarian
- **Kartu template** menampilkan: thumbnail, badge tipe (**Free**), badge **Ad-free**, jumlah pemakaian (mis. "11,021 uses"), tombol **Start Creating**, nama, dan jumlah foto (mis. "3 photos", "4 photos", "6 photos")
- Pagination (±710 halaman), ada bagian **Trending**
- Hero dengan tiga gambar kategori estetika: *Aesthetic*, *Black & White*, *Orange*

---

## 3. Struktur Halaman Landing (urutan section)

1. **Navbar** — logo, Produk / Software / Booth / Creators / Pricing, tombol "Buat Template", "Sign in"
2. **Hero** — judul "Abadikan Momen Bareng Jepreto!", subjudul, CTA "Coba Sekarang", tiga angka statistik (200K / 100k++ / 5★), ilustrasi header, CTA kedua "Dapatkan Sekarang"
3. **Marquee logo klien** — deretan logo studio photobooth yang berjalan (diduplikasi untuk loop), dengan penanda "+72"
4. **Cara Kerjanya** — 4 langkah bernomor
5. **Kreator kami** — leaderboard top 10 dengan tab periode *Sepanjang masa / 30 hari / 7 hari*, menampilkan peringkat, nama, jumlah template, jumlah penggunaan
6. **Template trending** — 8 kartu template + "Lihat Lebih Banyak"
7. **Kata pengguna** — 5 testimoni (Raka, Melati, Gilang, Indah, Fajar) dengan handle `@nama`
8. **Artikel terbaru** — 3 kartu blog dengan tanggal dan ringkasan
9. **CTA besar** — "Ingin photobooth di mana saja dan kapan saja?" dengan ilustrasi selfie dan kamera
10. **Banner software photobooth** — "Punya usaha photobooth?" + Lihat Detail / Konsultasi Gratis
11. **Footer** — logo putih, deskripsi, ikon sosial, 3 kolom tautan (Produk, Kreator, Dukungan), kontak, copyright, penanda "Tanpa iklan • Template gratis"

---

## 4. Spesifikasi Template / Frame

Ini inti yang perlu ditiru untuk fitur **custom frame**.

### 4.1 Bentuk frame

- File **PNG dengan area foto transparan** (frame berwarna tegas di sekelilingnya)
- Foto pengguna ditaruh **di bawah** frame sehingga terlihat dari lubang transparan
- Tips resmi: area foto transparan, frame berwarna tegas, ekspor sesuai resolusi, uji dengan foto terang dan gelap

### 4.2 Ukuran standar Jepreto

| Rasio | Resolusi | Kegunaan |
|---|---|---|
| 1:3 | 600 × 1800 px | Photostrip 2×6 inch (1 kolom) |
| 2:3 | 1200 × 1800 px | Cetak 4×6 inch (2 kolom) |
| A5 | 1748 × 2480 px | Cetak 148 × 210 mm |
| A4 / A3 | 2480 × 3508 px | Cetak standar dan ukuran besar |

### 4.3 Model data slot foto

Setiap frame punya satu atau lebih **slot**. Atribut slot di editor Jepreto:

| Atribut | Arti |
|---|---|
| Nomor foto | Foto ke-berapa dari sesi yang masuk slot ini |
| X, Y | Posisi pojok slot pada kanvas frame |
| Lebar, Tinggi | Dimensi slot |
| Orientasi | Landscape = rotasi 0°, Portrait = rotasi 90° |

Fitur editor: **Tambah slot**, **Duplikat (foto sama)** untuk slot yang memakai foto yang sama, daftar **Semua slot**, dan **Deteksi Posisi Otomatis** yang mencari area transparan.

### 4.4 Metadata template

| Field | Contoh / nilai |
|---|---|
| Nama | Botanical Strip |
| Deskripsi | opsional |
| Tag | wisuda, wedding, ulang tahun |
| Tipe | Free / Premium / Event |
| Ukuran | 1:3, 2:3, A5, A4/A3 |
| Jumlah foto | 2, 3, 4, 6 (terlihat di katalog) |

Hanya **Free** yang relevan untuk clone Anda. Premium/Event, visibility publik, dan verifikasi 24 jam butuh server.

### 4.5 Contoh template populer di katalog

2000s Pink Polka, 3, 5L, barbie, Catch It Polaroid, couple8, fruits, GANIM X MOTOMESA, meme dua, Nailong 2x3, pecel lele, Polkadot, snoopy, SPIDERMAN 1. Gayanya: pola retro, polaroid, karakter kartun, dan tema meme. Jumlah foto bervariasi 2–6.

---

## 5. Desain

### 5.1 Teramati dari struktur halaman

- **Nuansa:** playful, kekinian, anak muda Indonesia; bahasa gaul ("sat-set", "gokil", "juara")
- **Pola tata letak:** landing page vertikal dengan section bergantian; hero dua kolom (teks kiri, ilustrasi kanan)
- **Komponen berulang:**
  - Kartu template dengan thumbnail portrait + badge status
  - Kartu creator dengan nomor peringkat (#1–#10)
  - Kartu testimoni dengan nama dan handle
  - Kartu artikel dengan tanggal dan ringkasan
  - Tab periode pada leaderboard
- **Marquee** logo klien yang berjalan terus
- **Ikon dekoratif** ✦ ✱ sebagai penanda section dan label kecil (mis. "✱ SOFTWARE PHOTOBOOTH")
- **Footer gelap** (logotype putih dipakai di footer)
- **Logo:** wordmark horizontal "Jepreto" (SVG)
- **Responsif:** navbar punya dua varian (ringkas dan penuh), viewport `width=device-width`
- **Ilustrasi:** gambar header, selfie, dan kamera sebagai aset ilustrasi pada hero dan CTA
- **Gambar dioptimalkan** (`next/image`, thumbnail WebP via CDN) — situs asli memakai Next.js

### 5.2 Tidak terbaca (perlu dicek di DevTools)

- Palet warna persis, gradien, warna aksen tombol
- Font dan ukuran heading/body
- Radius sudut, bayangan, ketebalan border
- Animasi (hover, transisi, kecepatan marquee)
- Tampilan layar kamera, countdown, dan editor pada `/booth`

### 5.3 Usulan desain untuk clone (milik Anda, bukan salinan)

Supaya tidak menyalin identitas visual Jepreto, tentukan identitas sendiri. Saran arah:

- **Tema:** playful-modern, mengikuti pola komponen di 5.1
- **Mode:** terang sebagai default; footer/aksen gelap
- **Komponen UI minimum:** Navbar, Hero, kartu template, filter ukuran, modal/halaman kamera, editor posisi, halaman hasil
- **Tipografi:** satu font display untuk heading + satu font bersih untuk isi
- **Palet:** 1 warna utama, 1 aksen, netral terang/gelap — dipilih Anda sendiri
- **Mobile-first:** photobooth sebagian besar dipakai dari HP (kamera depan, layar portrait)

---

## 6. Fitur Clone (React saja, tanpa backend/database)

### 6.1 Wajib (MVP)

| Fitur | Keterangan |
|---|---|
| Katalog template | Daftar frame bawaan dari data statis di project |
| Filter | Berdasarkan ukuran dan jumlah foto; pencarian nama |
| Kamera | Akses kamera perangkat, pratinjau langsung, hitung mundur, ambil beberapa foto sesuai jumlah slot |
| Unggah foto | Alternatif dari kamera |
| Komposisi | Foto ditempatkan ke slot, frame PNG ditumpuk di atas |
| Edit foto per slot | Geser/zoom agar pas di slot |
| Unduh | Hasil photostrip beresolusi sesuai ukuran frame (PNG) |

### 6.2 Custom frame (pembeda proyek Anda)

| Fitur | Keterangan |
|---|---|
| Unggah frame sendiri | PNG/JPG, batas ukuran seperti Jepreto (maks. 20 MB), pilih ukuran/rasio dulu |
| Deteksi slot otomatis | Pindai area transparan pada PNG, tanpa AI server |
| Editor slot manual | Atur X, Y, lebar, tinggi, orientasi, nomor foto; tambah dan duplikat slot |
| Simpan frame di perangkat | Lewat penyimpanan browser (tanpa server) |
| Ekspor/impor frame | File frame + konfigurasi slot agar bisa dibagikan manual |

### 6.3 Opsional

Filter warna dasar, stiker, teks/tanggal pada strip, galeri sesi lokal, mode cetak (susun beberapa strip pada satu halaman), PWA agar bisa dipakai offline.

### 6.4 Sengaja tidak dibawa

Akun/login, creator dashboard, kuota Pro/Event, verifikasi template, leaderboard creator, statistik pemakaian, langganan, QRIS, multi-device. Semuanya butuh backend atau database.

---

## 7. Arsitektur yang Disarankan (tanpa backend)

- **Seluruh pemrosesan di browser:** kamera, komposisi gambar, dan unduhan dilakukan di sisi klien
- **Data template:** satu file data statis (daftar template + konfigurasi slot) dan gambar frame di folder aset publik
- **Data frame buatan pengguna:** disimpan di penyimpanan browser (mis. IndexedDB), karena gambar terlalu besar untuk localStorage
- **Catatan izin:** akses kamera hanya jalan di **HTTPS** atau `localhost`
- **Hosting:** cukup hosting statis

### Contoh struktur folder (untuk Anda ketik sendiri)

```
src/
  pages/          Home, Templates, Booth, Result, FrameEditor
  components/     Navbar, TemplateCard, CameraView, SlotEditor, StripPreview
  lib/            komposisi kanvas, deteksi slot, penyimpanan lokal
  data/           templates (daftar + slot)
public/
  frames/         PNG frame bawaan
```

### Model data template (ringkas)

| Field | Tipe |
|---|---|
| id, name | string |
| size | `1:3` / `2:3` / `A5` / `A4` |
| width, height | number (px) |
| frameSrc | path PNG |
| photoCount | number |
| slots | daftar: `{ photoIndex, x, y, w, h, rotation }` |
| tags | daftar string |

---

## 8. Pertanyaan Terbuka (jawab sebelum implementasi)

1. **Target perangkat utama:** HP (portrait) atau laptop/tablet seperti booth fisik?
2. **Jumlah frame bawaan awal:** berapa dan ukuran apa saja yang ingin didukung dulu (mis. 1:3 dan 2:3)?
3. **Tooling:** Vite + React (+ TypeScript?) dan Tailwind/shadcn, atau pilihan lain?
4. **Frame buatan sendiri:** cukup disimpan di perangkat pengguna, atau perlu ekspor file?
5. **Identitas visual:** nama aplikasi, palet warna, dan font sendiri?

---

## 9. Catatan Hukum dan Etika

- Tiru **konsep dan alur**, bukan aset: jangan pakai logo, ilustrasi, teks, atau gambar template milik Jepreto maupun creator-nya
- Frame bertema karakter berhak cipta (Snoopy, Spiderman, Barbie, Nailong, dll.) bukan aset yang boleh disalin
- Siapkan frame sendiri atau berlisensi bebas
- Foto pengguna hanya diproses di perangkat; jelaskan di halaman privasi bahwa tidak ada yang diunggah

---

## 10. Referensi

- Landing: https://jepreto.com/
- Katalog template: https://jepreto.com/template-selection
- Pilih peran: https://jepreto.com/role
- Harga: https://jepreto.com/pricing
- Panduan upload template: https://jepreto.com/blog/panduan-cara-upload-template-di-jepreto
- Membuat photostrip transparan: https://jepreto.com/blog/cara-mudah-membuat-template-photostrip-transparan-untuk-jepreto
- Tutorial creator: https://jepreto.com/blog/tutorial-jadi-creator-jepreto-dan-keuntungannya
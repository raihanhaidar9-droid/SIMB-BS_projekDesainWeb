# SIM-BS — Sistem Informasi Bimbingan Skripsi Mahasiswa

Aplikasi web front-end interaktif dan responsif untuk **Proyek Akhir Mata Kuliah Desain Web** yang dikembangkan langsung berdasarkan rancangan **Proyek Akhir Sistem Basis Data Part 1 & 2** (database `bimbingan_skripsi`, engine `InnoDB`, normalisasi 3NF, 8 tabel relasional utama + 1 view `v_pembimbing_skripsi`).

> **Catatan Simulasi Front-End:** Aplikasi ini berfokus pada tampilan dan interaksi *front-end* sesuai ketentuan mata kuliah Desain Web. Data belum terhubung langsung ke server MySQL/MariaDB, melainkan menggunakan array JavaScript yang disimpan sementara di **`localStorage` browser**. Tersedia tombol **Reset Data ke Awal** untuk mengembalikan seluruh 8 tabel ke data dummy awal Proyek SBD Part 2.

---

## Identitas Proyek & Kelompok

| Keterangan | Detail |
|---|---|
| **Nama Sistem** | SIM-BS (Sistem Informasi Bimbingan Skripsi Mahasiswa) |
| **Institusi** | Universitas PGRI Semarang (UPGRIS) |
| **Fakultas / Prodi** | Fakultas Teknik dan Informatika — Program Studi Informatika |
| **Tahun Akademik** | 2025/2026 |
| **Tanggal Laporan SBD** | 07 Desember 2026 |
| **Dosen Pengampu SBD** | Nur Latifah Dwi Mutiara Sari, S.Kom., M.Kom |
| **Database Acuan** | `bimbingan_skripsi` (8 tabel: `MAHASISWA`, `DOSEN`, `SKRIPSI`, `PEMBIMBING`, `BIMBINGAN`, `SIDANG`, `PENGUJI`, `HASIL_SKRIPSI`) |

### Anggota Kelompok & Pembagian Tugas

| No | Nama Lengkap | NIM | Peran Utama | Fokus File & Bagian Kode |
|---|---|---|---|---|
| 1 | **Muhibat Yazid** | `25670041` | **Struktur & Tampilan Website** | • `index.html`: struktur semantik HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<figure>`, `<footer>`), navbar/offcanvas, modal, toast, dan integrasi komponen Bootstrap 5.<br>• `css/style.css`: palet warna akademik UPGRIS, tipografi, gradient cards, Dark/Light Mode, `@media print`, dan responsivitas laptop/tablet/smartphone.<br>• `assets/img/`: seluruh aset SVG *full-color* (logo, hero banner, galeri alur, banner modul, avatar mahasiswa & dosen, empty-state, ERD relasional). |
| 2 | **Raihan Haidar Hamid** | `25670058` | **Fitur & Interaksi Website** | • `js/data.js`: struktur seed data awal 8 tabel relasional sesuai hasil akhir Proyek SBD Part 2.<br>• `js/app.js`: navigasi SPA tanpa reload, validasi form Bootstrap 5 + aturan integritas relasional (`UNIQUE`, `CHECK`, `ON DELETE RESTRICT`, `ON DELETE CASCADE`), CRUD penuh 8 tabel, live search, filter rentang tanggal (`BETWEEN`), sorting `ASC`/`DESC`, Chart.js dinamis, pratinjau grade otomatis + tooltip, Export CSV, Print, Notification Center, dan `localStorage` + Reset Data. |

*Catatan: Kedua anggota tetap berkolaborasi penuh, saling menguji, dan memahami seluruh alur HTML5, CSS3, Bootstrap 5, serta JavaScript saat presentasi.*

---

## Struktur Folder

```text
ProyekDesainWeb-SistemBimbinganSkripsi/
├── index.html                  # Halaman utama SPA dengan semua menu, tab, modal & toast
├── css/
│   └── style.css               # Styling kustom, tema warna, Dark Mode & @media print
├── js/
│   ├── data.js                 # Data awal 8 tabel relasional Proyek SBD Part 2
│   └── app.js                  # Logika interaktif, validasi, CRUD, Chart.js & CSV
├── assets/
│   └── img/                    # 21+ ilustrasi & avatar SVG full-color lokal (100% offline-ready)
│       ├── logo-simbs.svg
│       ├── hero-banner.svg
│       ├── gallery-*.svg       # 4 kartu visual alur bimbingan di Beranda
│       ├── banner-*.svg        # 4 header banner modul berwarna
│       ├── avatar-mhs-*.svg    # Avatar ilustrasi mahasiswa
│       ├── avatar-dsn-*.svg    # Avatar ilustrasi dosen
│       ├── empty-state.svg
│       └── erd-relasional.svg  # Diagram ERD 8 tabel berwarna
├── screenshots/
│   └── PANDUAN_SCREENSHOT.txt  # Checklist screenshot untuk paket pengumpulan
└── README.md                   # Dokumentasi proyek
```

---

## Fitur Utama

1. **Beranda (Dashboard Visual Full-Color)**
   - Hero banner bergambar dengan aksi cepat (*Ajukan Skripsi*, *Catat Bimbingan*, *Lihat Laporan*).
   - 5 kartu KPI dinamis bergradasi (Total Mahasiswa, Total Dosen, Total Skripsi, Sesi Bimbingan, Rata-rata Nilai Akhir).
   - 4 kartu galeri bergambar *Alur Bimbingan Skripsi* yang dapat diklik untuk langsung membuka modul terkait.
   - 2 grafik interaktif **Chart.js** (Distribusi Status Skripsi & Mahasiswa per Program Studi).
   - Ringkasan *3 Riwayat Bimbingan Terbaru* dan *Jadwal Sidang Terdekat*.

2. **Data Master (`MAHASISWA` & `DOSEN`)**
   - Toggle tampilan **Tabel / Kartu Profil** berwarna.
   - Live search, filter Program Studi, sorting `ASC`/`DESC`.
   - CRUD penuh dengan pengecekan integritas `ON DELETE RESTRICT` jika mahasiswa masih memiliki skripsi atau dosen masih terikat pembimbing/bimbingan/penguji.

3. **Data Transaksi (4 Sub-modul Terintegrasi)**
   - **Skripsi & Pembimbing (`SKRIPSI`, `PEMBIMBING`):** Menampilkan Pembimbing 1 & Pembimbing 2 berdampingan (*self-join*), **Progress Bar** tahapan skripsi (25%/50%/75%/100%), filter status & rentang tanggal (`BETWEEN`), modal detail, edit, tugaskan pembimbing, dan hapus *cascade*.
   - **Riwayat Bimbingan (`BIMBINGAN`):** Log konsultasi lengkap dengan avatar, filter status (`Selesai`, `Revisi`, `Dibatalkan`), filter rentang tanggal (`BETWEEN`), sorting, dan CRUD penuh.
   - **Jadwal Sidang & Penguji (`SIDANG`, `PENGUJI`):** Daftar sidang (`Proposal`, `Hasil`, `Pendadaran`), badge tim penguji (`Ketua Penguji`, `Penguji 1`, `Penguji 2`), kelola penguji langsung dari modal detail, dan hapus *cascade*.
   - **Hasil Akhir Skripsi (`HASIL_SKRIPSI`):** Arsip kelulusan, abstrak, nilai akhir (0–100), **konversi Grade otomatis (`A`/`B`/`C`/`D`)**, status kelulusan, dan path berkas PDF.

4. **Formulir Input Terpadu (5 Tab)**
   - Form Tambah Mahasiswa & Dosen
   - Form Pengajuan Skripsi Baru (validasi `UNIQUE NIM`; menampilkan pesan ramah dan tombol pintas jika seluruh mahasiswa aktif sudah memiliki skripsi)
   - Form Catat Sesi Bimbingan (dosen dibatasi/diprioritaskan ke pembimbing resmi skripsi terpilih)
   - Form Jadwalkan Sidang & Penguji
   - Form Input Hasil Akhir Skripsi dengan **Tooltip skala nilai** dan **Pratinjau Badge Grade real-time** saat mengetik angka.

5. **Laporan & Informasi**
   - Kartu statistik nilai akhir (`COUNT`, `AVG`, `MAX`, `MIN`).
   - 2 grafik Chart.js (Sesi Bimbingan per Mahasiswa & Beban Dosen Membimbing vs Menguji).
   - Filter rentang tanggal (`BETWEEN`) untuk rekap bimbingan.
   - Insight query lanjutan (`LEFT JOIN` / `RIGHT JOIN`): Skripsi tanpa Pembimbing 2, Dosen tanpa tugas membimbing, dan Skripsi belum memiliki hasil akhir.
   - **Cetak Laporan (`window.print()`)** dengan CSS `@media print` bersih.
   - **Export Data ke CSV** (mendukung UTF-8 BOM & escape koma/tanda kutip).
   - **Reset Data ke Awal** dengan modal konfirmasi.

6. **Info Sistem, Pembagian Tugas & ERD Relasional**
   - Ringkasan akademik, detail pembagian tugas, catatan perubahan data SBD Part 2 (`25670035` dihapus, `25670058` nomor HP diperbarui, `id_skripsi = 4` awal `Diajukan` → `Bimbingan`, `id_skripsi = 2` sempat di-`COMMIT` ke `Selesai`), serta diagram visual **ERD Relasional 8 tabel** (`erd-relasional.svg`).

7. **Fitur UX Tambahan**
   - **Dark / Light Mode** tersimpan di `localStorage` dengan penyesuaian warna Chart.js otomatis.
   - **Notification Bell** di topbar (menampilkan revisi bimbingan & skripsi yang belum memiliki Pembimbing 2).
   - **Toast Notification** & modal konfirmasi pada setiap aksi.
   - Sidebar collapsible (desktop) & Offcanvas drawer (mobile).
   - Perlindungan XSS menggunakan helper `escapeHtml()`.

---

## Teknologi yang Digunakan

- **HTML5** (semantik, validasi bawaan, struktur tabel & formulir)
- **CSS3** (CSS Custom Properties, Flexbox, Grid, Gradient, Transisi, Media Queries, `@media print`)
- **Bootstrap 5.3.3** (via CDN) + **Bootstrap Icons 1.11.3** (via CDN)
- **Chart.js 4.4.4** (via CDN)
- **Google Fonts: Plus Jakarta Sans** (via CDN, dengan fallback sistem)
- **Vanilla JavaScript (ES6+)** + `localStorage`

*Catatan: Seluruh gambar (`assets/img/*.svg`) bersifat lokal sehingga tetap tampil tajam bahkan saat tidak ada koneksi internet.*

---

## Cara Menjalankan Website

1. Ekstrak file ZIP `ProyekDesainWeb_Kelompok_SistemBimbinganSkripsi.zip` (atau clone repository GitHub).
2. Buka folder `ProyekDesainWeb-SistemBimbinganSkripsi`.
3. Klik dua kali file **`index.html`** untuk membukanya langsung di Google Chrome, Microsoft Edge, atau Firefox — **atau** gunakan ekstensi **Live Server** di Visual Studio Code.
4. Untuk tampilan terbaik (Bootstrap 5, ikon, font, dan Chart.js dari CDN), pastikan terhubung ke internet saat membuka halaman.

---

## Pengumpulan (GitHub & ZIP)

- **Saran Nama Repository GitHub:** `ProyekDesainWeb-SistemBimbinganSkripsi` *(pada lembar ketentuan tertulis: `ProyekDesain Web-NamaSistem`)* — atur **Public**, atau **Private** dengan mengundang akun GitHub dosen sebagai *collaborator*.
- **Format Nama File ZIP Cadangan:** `ProyekDesainWeb_Kelompok_SistemBimbinganSkripsi.zip` *(format pada lembar ketentuan: `ProyekDesain Web_Kelompok_NamaSistem.zip`)* berisi source code, aset gambar, `README.md`, dan folder `screenshots/`.

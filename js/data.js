/**
 * =====================================================================
 * SIM-BS — Data Dummy Awal (Seed Data 8 Tabel Relasional)
 * Fokus Tanggung Jawab: Anggota 2 — Raihan Haidar Hamid (NIM: 25670058)
 * Berkas: js/data.js
 * Acuan: PROYEK SBD PART 1 DAN 2 Revisi (database: bimbingan_skripsi)
 * =====================================================================
 */

window.SIMBS_META = {
  namaSistem: "SIM-BS",
  judulLengkap: "Sistem Informasi Bimbingan Skripsi Mahasiswa",
  institusi: "Universitas PGRI Semarang (UPGRIS)",
  fakultas: "Fakultas Teknik dan Informatika",
  prodi: "Informatika",
  tahunAkademik: "2025/2026",
  tanggalLaporanSBD: "07 Desember 2026",
  dosenPengampuSBD: "Nur Latifah Dwi Mutiara Sari, S.Kom., M.Kom",
  databaseAcuan: "bimbingan_skripsi",
  engine: "InnoDB (Normalisasi 3NF, 8 tabel utama + view v_pembimbing_skripsi)",
  catatanRevisiData: [
    "Data awal MAHASISWA memiliki 5 baris; NIM 25670035 (Dewi Lestari) telah dihapus pada pengujian DML DELETE di Proyek SBD Part 2 sehingga tersisa 4 mahasiswa aktif.",
    "Nomor HP NIM 25670058 (Raihan Haidar Hamid) telah diperbarui dari 081200000002 menjadi 081299999999.",
    "id_skripsi = 4 (Budi Santoso) awalnya berstatus 'Diajukan' lalu diperbarui menjadi 'Bimbingan'. Pada demo transaksi TCL (COMMIT), id_skripsi = 2 sempat diubah ke 'Selesai'; seed awal mempertahankan 'Bimbingan' agar selaras dengan GROUP BY dan tabel HASIL_SKRIPSI.",
    "id_bimbingan = 5 telah diperbarui menjadi 'Selesai' dengan catatan 'Revisi sudah diperbaiki', sedangkan data uji id_bimbingan = 9 ('Data uji') telah dihapus.",
    "id_sidang = 4 telah diperbarui kolom hasilnya dari 'Lulus dengan revisi' menjadi 'Lulus'."
  ],
  kelompok: [
    {
      nama: "Muhibat Yazid",
      nim: "25670041",
      peran: "Anggota 1 — Struktur & Tampilan Website",
      fokus: "HTML5 semantik (index.html), CSS3 & tema full-color / Dark Mode / @media print (css/style.css), Bootstrap 5 layout & responsivitas, serta aset visual SVG lokal (assets/img/)."
    },
    {
      nama: "Raihan Haidar Hamid",
      nim: "25670058",
      peran: "Anggota 2 — Fitur & Interaksi Website",
      fokus: "Seed data 8 tabel relasional (js/data.js), navigasi SPA, validasi form & aturan integritas relasional, CRUD simulasi 8 tabel, filter BETWEEN, Chart.js dinamis, pratinjau grade real-time, Export CSV, Print, dan localStorage + Reset Data (js/app.js)."
    }
  ]
};

/**
 * Mengembalikan salinan bersih (deep clone) data awal 8 tabel bimbingan_skripsi
 * agar proses Reset Data tidak merusak objek referensi asli.
 */
window.getInitialSimbsData = function () {
  return {
    // 1. Tabel MAHASISWA (PK: NIM) — 4 mahasiswa aktif hasil akhir SBD Part 2
    mahasiswa: [
      {
        NIM: "25670041",
        nama_mahasiswa: "Muhibat Yazid",
        email: "muhibat.yazid@mail.com",
        no_hp: "081200000001",
        program_studi: "Informatika"
      },
      {
        NIM: "25670058",
        nama_mahasiswa: "Raihan Haidar Hamid",
        email: "raihan.hamid@mail.com",
        no_hp: "081299999999",
        program_studi: "Informatika"
      },
      {
        NIM: "25670010",
        nama_mahasiswa: "Siti Aminah",
        email: "siti.aminah@mail.com",
        no_hp: "081200000003",
        program_studi: "Sistem Informasi"
      },
      {
        NIM: "25670022",
        nama_mahasiswa: "Budi Santoso",
        email: "budi.santoso@mail.com",
        no_hp: "081200000004",
        program_studi: "Informatika"
      }
    ],

    // 2. Tabel DOSEN (PK: NIDN) — 5 dosen aktif
    dosen: [
      {
        NIDN: "0601018001",
        nama_dosen: "Nur Latifah Dwi Mutiara Sari, S.Kom., M.Kom",
        email: "latifah@dosen.mail.com"
      },
      {
        NIDN: "0602028002",
        nama_dosen: "Dr. Ahmad Fauzi, M.Kom",
        email: "ahmad.fauzi@dosen.mail.com"
      },
      {
        NIDN: "0603038003",
        nama_dosen: "Rina Wulandari, M.T.",
        email: "rina.w@dosen.mail.com"
      },
      {
        NIDN: "0604048004",
        nama_dosen: "Agus Prasetyo, M.Cs.",
        email: "agus.p@dosen.mail.com"
      },
      {
        NIDN: "0605058005",
        nama_dosen: "Hendra Kurniawan, M.Kom",
        email: "hendra.k@dosen.mail.com"
      }
    ],

    // 3. Tabel SKRIPSI (PK: id_skripsi, FK UNIQUE: NIM) — 4 pengajuan skripsi
    skripsi: [
      {
        id_skripsi: 1,
        NIM: "25670041",
        judul: "Sistem Informasi Akademik Berbasis Web",
        tanggal_pengajuan: "2026-01-10",
        status: "Selesai"
      },
      {
        id_skripsi: 2,
        NIM: "25670058",
        judul: "Implementasi Machine Learning untuk Prediksi Kelulusan",
        tanggal_pengajuan: "2026-01-15",
        status: "Bimbingan"
      },
      {
        id_skripsi: 3,
        NIM: "25670010",
        judul: "Rancang Bangun Aplikasi E-Commerce UMKM",
        tanggal_pengajuan: "2026-02-01",
        status: "Bimbingan"
      },
      {
        id_skripsi: 4,
        NIM: "25670022",
        judul: "Analisis Sentimen Media Sosial Menggunakan Naive Bayes",
        tanggal_pengajuan: "2026-02-10",
        status: "Bimbingan"
      }
    ],

    // 4. Tabel PEMBIMBING (PK: id_pembimbing, FK: id_skripsi, NIDN) — 7 penugasan
    pembimbing: [
      { id_pembimbing: 1, id_skripsi: 1, NIDN: "0601018001", jenis_pembimbing: "Pembimbing 1" },
      { id_pembimbing: 2, id_skripsi: 1, NIDN: "0602028002", jenis_pembimbing: "Pembimbing 2" },
      { id_pembimbing: 3, id_skripsi: 2, NIDN: "0602028002", jenis_pembimbing: "Pembimbing 1" },
      { id_pembimbing: 4, id_skripsi: 2, NIDN: "0603038003", jenis_pembimbing: "Pembimbing 2" },
      { id_pembimbing: 5, id_skripsi: 3, NIDN: "0603038003", jenis_pembimbing: "Pembimbing 1" },
      { id_pembimbing: 6, id_skripsi: 3, NIDN: "0601018001", jenis_pembimbing: "Pembimbing 2" },
      { id_pembimbing: 7, id_skripsi: 4, NIDN: "0604048004", jenis_pembimbing: "Pembimbing 1" }
    ],

    // 5. Tabel BIMBINGAN (PK: id_bimbingan, FK: id_skripsi, NIDN) — 8 sesi akhir
    bimbingan: [
      {
        id_bimbingan: 1,
        id_skripsi: 1,
        NIDN: "0601018001",
        tanggal_bimbingan: "2026-02-05",
        topik: "Bab 1 Pendahuluan",
        catatan: "Perbaiki rumusan masalah",
        status: "Selesai"
      },
      {
        id_bimbingan: 2,
        id_skripsi: 1,
        NIDN: "0602028002",
        tanggal_bimbingan: "2026-02-20",
        topik: "Bab 2 Landasan Teori",
        catatan: "Tambahkan referensi jurnal",
        status: "Selesai"
      },
      {
        id_bimbingan: 3,
        id_skripsi: 1,
        NIDN: "0601018001",
        tanggal_bimbingan: "2026-03-10",
        topik: "Bab 3 Metodologi",
        catatan: "Metode sudah sesuai",
        status: "Selesai"
      },
      {
        id_bimbingan: 4,
        id_skripsi: 2,
        NIDN: "0602028002",
        tanggal_bimbingan: "2026-02-12",
        topik: "Bab 1 Pendahuluan",
        catatan: "Perjelas latar belakang",
        status: "Selesai"
      },
      {
        id_bimbingan: 5,
        id_skripsi: 2,
        NIDN: "0603038003",
        tanggal_bimbingan: "2026-03-01",
        topik: "Dataset dan Preprocessing",
        catatan: "Revisi sudah diperbaiki",
        status: "Selesai"
      },
      {
        id_bimbingan: 6,
        id_skripsi: 3,
        NIDN: "0603038003",
        tanggal_bimbingan: "2026-03-05",
        topik: "Rancangan Database",
        catatan: "Normalisasi sampai 3NF",
        status: "Selesai"
      },
      {
        id_bimbingan: 7,
        id_skripsi: 3,
        NIDN: "0601018001",
        tanggal_bimbingan: "2026-03-15",
        topik: "Rancangan Antarmuka",
        catatan: "Perbaiki alur menu",
        status: "Revisi"
      },
      {
        id_bimbingan: 8,
        id_skripsi: 4,
        NIDN: "0604048004",
        tanggal_bimbingan: "2026-03-20",
        topik: "Judul dan Latar Belakang",
        catatan: "Persempit ruang lingkup",
        status: "Selesai"
      }
    ],

    // 6. Tabel SIDANG (PK: id_sidang, FK: id_skripsi) — 5 pelaksanaan sidang
    sidang: [
      { id_sidang: 1, id_skripsi: 1, jenis_sidang: "Proposal",   tanggal_sidang: "2026-03-20", ruang: "R.101", hasil: "Lulus" },
      { id_sidang: 2, id_skripsi: 1, jenis_sidang: "Hasil",      tanggal_sidang: "2026-05-15", ruang: "R.102", hasil: "Lulus dengan revisi" },
      { id_sidang: 3, id_skripsi: 1, jenis_sidang: "Pendadaran", tanggal_sidang: "2026-06-10", ruang: "R.201", hasil: "Lulus" },
      { id_sidang: 4, id_skripsi: 2, jenis_sidang: "Proposal",   tanggal_sidang: "2026-04-02", ruang: "R.101", hasil: "Lulus" },
      { id_sidang: 5, id_skripsi: 3, jenis_sidang: "Proposal",   tanggal_sidang: "2026-04-10", ruang: "R.103", hasil: "Lulus" }
    ],

    // 7. Tabel PENGUJI (PK: id_penguji, FK: id_sidang, NIDN) — 11 penugasan penguji
    penguji: [
      { id_penguji: 1,  id_sidang: 1, NIDN: "0603038003", peran_penguji: "Penguji 1" },
      { id_penguji: 2,  id_sidang: 1, NIDN: "0604048004", peran_penguji: "Penguji 2" },
      { id_penguji: 3,  id_sidang: 2, NIDN: "0603038003", peran_penguji: "Penguji 1" },
      { id_penguji: 4,  id_sidang: 2, NIDN: "0605058005", peran_penguji: "Penguji 2" },
      { id_penguji: 5,  id_sidang: 3, NIDN: "0603038003", peran_penguji: "Ketua Penguji" },
      { id_penguji: 6,  id_sidang: 3, NIDN: "0604048004", peran_penguji: "Penguji 1" },
      { id_penguji: 7,  id_sidang: 3, NIDN: "0605058005", peran_penguji: "Penguji 2" },
      { id_penguji: 8,  id_sidang: 4, NIDN: "0601018001", peran_penguji: "Penguji 1" },
      { id_penguji: 9,  id_sidang: 4, NIDN: "0604048004", peran_penguji: "Penguji 2" },
      { id_penguji: 10, id_sidang: 5, NIDN: "0602028002", peran_penguji: "Penguji 1" },
      { id_penguji: 11, id_sidang: 5, NIDN: "0605058005", peran_penguji: "Penguji 2" }
    ],

    // 8. Tabel HASIL_SKRIPSI (PK & FK: NIM — relasi 1:0..1) — 1 kelulusan akhir
    hasil_skripsi: [
      {
        NIM: "25670041",
        judul_akhir: "Sistem Informasi Akademik Berbasis Web dengan Framework Laravel",
        abstrak: "Penelitian ini membangun sistem informasi akademik berbasis web untuk mempermudah pengelolaan data.",
        tanggal_selesai: "2026-06-10",
        nilai_akhir: 88.50,
        status_kelulusan: "Lulus",
        file_skripsi: "/arsip/skripsi/25670041.pdf",
        catatan_akhir: "Revisi telah disetujui penguji"
      }
    ]
  };
};

// Pemetaan avatar ilustrasi lokal berdasarkan NIM/NIDN
window.getMahasiswaAvatar = function (nim) {
  const known = ["25670041", "25670058", "25670010", "25670022"];
  return known.includes(String(nim))
    ? `assets/img/avatar-mhs-${nim}.svg`
    : "assets/img/avatar-mhs-default.svg";
};

window.getDosenAvatar = function (nidn) {
  const known = ["0601018001", "0602028002", "0603038003", "0604048004", "0605058005"];
  return known.includes(String(nidn))
    ? `assets/img/avatar-dsn-${nidn}.svg`
    : "assets/img/avatar-dsn-default.svg";
};

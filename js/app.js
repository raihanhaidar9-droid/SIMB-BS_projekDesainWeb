/**
 * =====================================================================
 * SIM-BS — Sistem Informasi Bimbingan Skripsi Mahasiswa (UPGRIS)
 * Fokus Tanggung Jawab: Anggota 2 — Raihan Haidar Hamid (NIM: 25670058)
 * Berkas: js/app.js
 * Fitur: Navigasi SPA, CRUD 8 Tabel, Validasi Relasional, Chart.js Dinamis,
 *        Filter BETWEEN, Sorting, Toggle View Kartu/Tabel, Grade Preview,
 *        Dark/Light Mode, Notifikasi, Export CSV, Print, & localStorage
 * =====================================================================
 */

(() => {
  "use strict";

  const STORAGE_KEY = "simbs_upgris_db_v1";
  const THEME_KEY = "simbs_upgris_theme_v1";

  // State global aplikasi
  let db = loadDatabase();
  let viewMode = { mhs: "table", dsn: "table" };
  let sortState = {
    mhs: { col: "NIM", dir: "asc" },
    dsn: { col: "NIDN", dir: "asc" },
    skripsi: { col: "id_skripsi", dir: "asc" },
    bimbingan: { col: "tanggal_bimbingan", dir: "desc" },
    sidang: { col: "tanggal_sidang", dir: "desc" }
  };
  let reportDateFilter = { start: "", end: "" };
  let charts = { status: null, prodi: null, bimbMhs: null, bebanDsn: null };
  let currentEditContext = null;
  let confirmCallback = null;

  // Bootstrap instances
  let detailModal, editModal, confirmModal;

  // ======================== HELPERS KEAMANAN & UTILITAS ========================
  function escapeHtml(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadDatabase() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.mahasiswa) && Array.isArray(parsed.skripsi)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn("Gagal membaca localStorage, memuat data awal:", err);
    }
    return window.getInitialSimbsData();
  }

  function saveDatabase() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      showToast("Gagal menyimpan ke localStorage browser.", "danger");
    }
  }

  function nextId(arr, field) {
    if (!arr.length) return 1;
    return Math.max(...arr.map((item) => Number(item[field]) || 0)) + 1;
  }

  function getGradeInfo(nilai) {
    const n = Number(nilai);
    if (Number.isNaN(n) || nilai === "" || nilai === null) {
      return { grade: "-", cls: "grade-none", label: "Belum Ada Nilai", badge: "badge-soft-info" };
    }
    if (n >= 85) return { grade: "A", cls: "grade-A", label: "Sangat Baik (Istimewa)", badge: "badge-soft-success" };
    if (n >= 70) return { grade: "B", cls: "grade-B", label: "Baik (Memuaskan)", badge: "badge-soft-info" };
    if (n >= 55) return { grade: "C", cls: "grade-C", label: "Cukup", badge: "badge-soft-warning" };
    return { grade: "D", cls: "grade-D", label: "Kurang (Perlu Ujian Ulang)", badge: "badge-soft-danger" };
  }

  function formatDateIndo(iso) {
    if (!iso) return "-";
    const d = new Date(iso + "T00:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  function statusSkripsiBadge(status) {
    if (status === "Selesai") return `<span class="badge badge-soft-success rounded-pill px-2 py-1"><i class="bi bi-check-circle-fill me-1"></i>Selesai</span>`;
    if (status === "Bimbingan") return `<span class="badge badge-soft-warning rounded-pill px-2 py-1"><i class="bi bi-hourglass-split me-1"></i>Bimbingan</span>`;
    return `<span class="badge badge-soft-info rounded-pill px-2 py-1"><i class="bi bi-send-fill me-1"></i>Diajukan</span>`;
  }

  function statusBimbinganBadge(status) {
    if (status === "Selesai") return `<span class="badge badge-soft-success rounded-pill px-2 py-1">Selesai</span>`;
    if (status === "Revisi") return `<span class="badge badge-soft-warning rounded-pill px-2 py-1">Revisi</span>`;
    return `<span class="badge badge-soft-danger rounded-pill px-2 py-1">Dibatalkan</span>`;
  }

  function hasilSidangBadge(hasil) {
    const lower = String(hasil || "").toLowerCase();
    if (lower === "lulus") return `<span class="badge badge-soft-success rounded-pill px-2 py-1">${escapeHtml(hasil)}</span>`;
    if (lower.includes("revisi")) return `<span class="badge badge-soft-warning rounded-pill px-2 py-1">${escapeHtml(hasil)}</span>`;
    if (lower.includes("tidak")) return `<span class="badge badge-soft-danger rounded-pill px-2 py-1">${escapeHtml(hasil)}</span>`;
    return `<span class="badge badge-soft-info rounded-pill px-2 py-1">${escapeHtml(hasil || "Terjadwal")}</span>`;
  }

  function jenisSidangBadge(jenis) {
    if (jenis === "Pendadaran") return `<span class="badge badge-soft-purple rounded-pill px-2 py-1">Pendadaran</span>`;
    if (jenis === "Hasil") return `<span class="badge badge-soft-info rounded-pill px-2 py-1">Hasil</span>`;
    return `<span class="badge badge-soft-warning rounded-pill px-2 py-1">Proposal</span>`;
  }

  function getSkripsiProgress(skp) {
    if (skp.status === "Selesai") return { pct: 100, cls: "bg-success progress-bar-striped progress-bar-animated", label: "Selesai / Lulus" };
    const hasSidang = db.sidang.some((s) => s.id_skripsi === skp.id_skripsi);
    if (hasSidang) return { pct: 75, cls: "bg-info", label: "Tahap Sidang" };
    if (skp.status === "Bimbingan") return { pct: 50, cls: "bg-warning", label: "Proses Bimbingan" };
    return { pct: 25, cls: "bg-primary", label: "Diajukan" };
  }

  function getMahasiswaByNim(nim) {
    return db.mahasiswa.find((m) => m.NIM === nim) || null;
  }

  function getDosenByNidn(nidn) {
    return db.dosen.find((d) => d.NIDN === nidn) || null;
  }

  function getSkripsiById(id) {
    return db.skripsi.find((s) => s.id_skripsi === Number(id)) || null;
  }

  function getPembimbingBySkripsi(idSkripsi) {
    const rows = db.pembimbing.filter((p) => p.id_skripsi === Number(idSkripsi));
    return {
      p1: rows.find((r) => r.jenis_pembimbing === "Pembimbing 1") || null,
      p2: rows.find((r) => r.jenis_pembimbing === "Pembimbing 2") || null,
      all: rows
    };
  }

  function inDateRange(dateStr, start, end) {
    if (!dateStr) return false;
    if (start && dateStr < start) return false;
    if (end && dateStr > end) return false;
    return true;
  }

  function sortArray(arr, col, dir, getterMap = {}) {
    const factor = dir === "asc" ? 1 : -1;
    return [...arr].sort((a, b) => {
      const va = getterMap[col] ? getterMap[col](a) : a[col];
      const vb = getterMap[col] ? getterMap[col](b) : b[col];
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * factor;
      return String(va || "").localeCompare(String(vb || ""), "id") * factor;
    });
  }

  function emptyStateRow(colspan, text = "Tidak ada data yang cocok dengan filter atau pencarian.") {
    return `<tr><td colspan="${colspan}" class="text-center py-4">
      <img src="assets/img/empty-state.svg" alt="Data kosong" style="width:165px;" class="mb-2 opacity-90">
      <div class="fw-semibold text-muted">${escapeHtml(text)}</div>
    </td></tr>`;
  }

  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    const icons = {
      success: "bi-check-circle-fill",
      danger: "bi-x-circle-fill",
      warning: "bi-exclamation-triangle-fill",
      info: "bi-info-circle-fill"
    };
    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center text-bg-${type} border-0 shadow-lg rounded-3 mb-2`;
    toastEl.setAttribute("role", "alert");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body fw-semibold"><i class="bi ${icons[type] || icons.info} me-2"></i>${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Tutup"></button>
      </div>`;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 3400 });
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
    toast.show();
  }

  function openConfirm(title, htmlBody, okLabel, onOk) {
    document.getElementById("confirmModalTitle").innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${escapeHtml(title)}`;
    document.getElementById("confirmModalBody").innerHTML = htmlBody;
    document.getElementById("btnConfirmOk").textContent = okLabel;
    confirmCallback = onOk;
    confirmModal.show();
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => {
      const s = String(v ?? "").replace(/\r?\n/g, " ");
      return /[",;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengunduh ${filename}`, "info");
  }

  // ======================== NAVIGASI SPA & TEMA ========================
  const VIEW_META = {
    beranda: { title: "Beranda Utama", sub: "Dashboard Visual Bimbingan Skripsi • UPGRIS" },
    master: { title: "Data Master", sub: "Kelola Mahasiswa & Dosen (Tabel & Kartu Profil)" },
    transaksi: { title: "Data Transaksi", sub: "Skripsi, Pembimbing, Bimbingan, Sidang & Hasil Akhir" },
    formulir: { title: "Formulir Input Terpadu", sub: "Input Data dengan Validasi Integritas Relasional" },
    laporan: { title: "Laporan & Informasi", sub: "Analitik Chart.js, Statistik Nilai, Insight & Export CSV" },
    tentang: { title: "Info Sistem & ERD", sub: "Profil Kelompok, Dokumentasi & Relasi 8 Tabel 3NF" }
  };

  function navigateTo(viewId) {
    if (!VIEW_META[viewId]) viewId = "beranda";
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewId}`);
    });
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      if (btn.classList.contains("sidebar-link")) {
        btn.classList.toggle("active", btn.dataset.nav === viewId);
      }
    });
    document.getElementById("topbarTitle").textContent = VIEW_META[viewId].title;
    document.getElementById("topbarSubtitle").textContent = VIEW_META[viewId].sub;
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (viewId === "beranda") renderBerandaCharts();
    if (viewId === "laporan") renderLaporanCharts();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const icon = document.getElementById("themeIcon");
    if (icon) icon.className = theme === "dark" ? "bi bi-sun-fill text-warning" : "bi bi-moon-stars-fill";
    renderBerandaCharts();
    renderLaporanCharts();
  }

  function getChartColors() {
    const isDark = document.documentElement.getAttribute("data-bs-theme") === "dark";
    return {
      text: isDark ? "#E2E8F0" : "#1E293B",
      grid: isDark ? "rgba(148,163,184,0.18)" : "rgba(15,44,89,0.08)"
    };
  }

  // ======================== RENDER GLOBAL ========================
  function renderAll() {
    updateSidebarBadges();
    renderNotifications();
    renderBeranda();
    populateProdiFilter();
    renderMahasiswa();
    renderDosen();
    renderSkripsi();
    renderBimbingan();
    renderSidang();
    renderHasil();
    populateFormDropdowns();
    renderLaporan();
    renderTentang();
  }

  function updateSidebarBadges() {
    document.getElementById("badgeMasterCount").textContent = db.mahasiswa.length + db.dosen.length;
    document.getElementById("badgeTransaksiCount").textContent = db.skripsi.length;
    document.getElementById("countTabMhs").textContent = db.mahasiswa.length;
    document.getElementById("countTabDosen").textContent = db.dosen.length;
    document.getElementById("countTabSkripsi").textContent = db.skripsi.length;
    document.getElementById("countTabBimbingan").textContent = db.bimbingan.length;
    document.getElementById("countTabSidang").textContent = db.sidang.length;
    document.getElementById("countTabHasil").textContent = db.hasil_skripsi.length;
  }

  function renderNotifications() {
    const items = [];
    // Bimbingan berstatus Revisi
    db.bimbingan.filter((b) => b.status === "Revisi").forEach((b) => {
      const skp = getSkripsiById(b.id_skripsi);
      const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
      items.push({
        icon: "bi-exclamation-triangle-fill text-warning",
        title: `Revisi: ${mhs ? mhs.nama_mahasiswa : "-"}`,
        desc: `${b.topik} — ${b.catatan || "Perlu tindak lanjut"}`,
        action: { type: "transaksi", tab: "tab-bimbingan" }
      });
    });
    // Skripsi tanpa Pembimbing 2
    db.skripsi.forEach((s) => {
      const { p2 } = getPembimbingBySkripsi(s.id_skripsi);
      if (!p2) {
        const mhs = getMahasiswaByNim(s.NIM);
        items.push({
          icon: "bi-person-plus-fill text-info",
          title: `Belum Ada Pembimbing 2`,
          desc: `${mhs ? mhs.nama_mahasiswa : s.NIM} — ${s.judul}`,
          action: { type: "transaksi", tab: "tab-skripsi" }
        });
      }
    });
    // Skripsi belum punya hasil akhir
    const belumHasil = db.skripsi.filter((s) => !db.hasil_skripsi.some((h) => h.NIM === s.NIM));
    if (belumHasil.length) {
      items.push({
        icon: "bi-hourglass-split text-primary",
        title: `${belumHasil.length} Skripsi Belum Selesai`,
        desc: `Belum memiliki arsip di tabel HASIL_SKRIPSI.`,
        action: { type: "nav", target: "laporan" }
      });
    }

    const badge = document.getElementById("notifCountBadge");
    badge.textContent = items.length;
    badge.classList.toggle("d-none", items.length === 0);
    document.getElementById("notifHeaderCount").textContent = `${items.length} Info`;

    const body = document.getElementById("notifListBody");
    if (!items.length) {
      body.innerHTML = `<div class="text-center text-muted small py-3"><i class="bi bi-check2-circle fs-4 text-success d-block"></i>Semua tugas beres!</div>`;
      return;
    }
    body.innerHTML = items.map((it, idx) => `
      <button type="button" class="dropdown-item rounded-3 py-2 px-2 mb-1 text-wrap border-bottom notif-item-btn" data-notif-idx="${idx}">
        <div class="d-flex gap-2 align-items-start">
          <i class="bi ${it.icon} fs-5 mt-1"></i>
          <div>
            <div class="fw-bold small">${escapeHtml(it.title)}</div>
            <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(it.desc)}</div>
          </div>
        </div>
      </button>
    `).join("");

    body.querySelectorAll(".notif-item-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = items[Number(btn.dataset.notifIdx)];
        if (it.action.type === "transaksi") openTransaksiTab(it.action.tab);
        else navigateTo(it.action.target);
      });
    });
  }

  // ======================== VIEW 1: BERANDA ========================
  function renderBeranda() {
    const selesaiCount = db.skripsi.filter((s) => s.status === "Selesai").length;
    const revisiCount = db.bimbingan.filter((b) => b.status === "Revisi").length;
    const nilaiArr = db.hasil_skripsi.map((h) => Number(h.nilai_akhir));
    const avg = nilaiArr.length ? (nilaiArr.reduce((a, b) => a + b, 0) / nilaiArr.length) : 0;

    document.getElementById("kpiTotalMhs").textContent = db.mahasiswa.length;
    document.getElementById("kpiTotalDosen").textContent = db.dosen.length;
    document.getElementById("kpiTotalSkripsi").textContent = db.skripsi.length;
    document.getElementById("kpiSkripsiSelesaiBadge").textContent = `${selesaiCount} Selesai`;
    document.getElementById("kpiTotalBimbingan").textContent = db.bimbingan.length;
    document.getElementById("kpiRevisiBadge").textContent = `${revisiCount} Revisi`;
    document.getElementById("kpiAvgNilai").textContent = avg.toFixed(2);
    document.getElementById("kpiGradeAvgBadge").textContent = nilaiArr.length ? `Grade ${getGradeInfo(avg).grade}` : "Grade -";
    document.getElementById("kpiHasilCountSub").textContent = `${db.hasil_skripsi.length} mahasiswa lulus`;

    // 3 Riwayat Bimbingan Terbaru
    const recentB = [...db.bimbingan].sort((a, b) => b.tanggal_bimbingan.localeCompare(a.tanggal_bimbingan)).slice(0, 3);
    const bWrap = document.getElementById("berandaRecentBimbingan");
    if (!recentB.length) {
      bWrap.innerHTML = `<div class="text-center text-muted py-3">Belum ada sesi bimbingan.</div>`;
    } else {
      bWrap.innerHTML = recentB.map((b) => {
        const skp = getSkripsiById(b.id_skripsi);
        const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
        const dsn = getDosenByNidn(b.NIDN);
        return `
          <div class="d-flex align-items-start gap-3 p-2 rounded-3 border mb-2 bg-body-tertiary bg-opacity-50">
            <img src="${window.getMahasiswaAvatar(skp ? skp.NIM : "")}" alt="Avatar" class="avatar-sm">
            <div class="flex-grow-1 min-w-0">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-1">
                <strong class="small">${escapeHtml(mhs ? mhs.nama_mahasiswa : "-")} • ${escapeHtml(b.topik)}</strong>
                ${statusBimbinganBadge(b.status)}
              </div>
              <div class="small text-muted text-truncate"><i class="bi bi-person-badge me-1"></i>${escapeHtml(dsn ? dsn.nama_dosen : "-")}</div>
              <div class="small mt-1">${escapeHtml(b.catatan || "-")} <span class="text-muted">(${formatDateIndo(b.tanggal_bimbingan)})</span></div>
            </div>
          </div>`;
      }).join("");
    }

    // 3 Jadwal Sidang Terbaru
    const recentS = [...db.sidang].sort((a, b) => b.tanggal_sidang.localeCompare(a.tanggal_sidang)).slice(0, 3);
    const sWrap = document.getElementById("berandaRecentSidang");
    if (!recentS.length) {
      sWrap.innerHTML = `<div class="text-center text-muted py-3">Belum ada jadwal sidang.</div>`;
    } else {
      sWrap.innerHTML = recentS.map((s) => {
        const skp = getSkripsiById(s.id_skripsi);
        const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
        return `
          <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 border mb-2 bg-body-tertiary bg-opacity-50">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <div class="rounded-3 text-white text-center px-2 py-1 flex-shrink-0" style="background:linear-gradient(135deg,#0F2C59,#1E56A0); min-width:54px;">
                <div class="fw-bold" style="font-size:0.82rem;">${escapeHtml(s.ruang)}</div>
              </div>
              <div class="min-w-0">
                <div class="fw-bold small text-truncate">${escapeHtml(mhs ? mhs.nama_mahasiswa : "-")}</div>
                <div class="small text-muted">${formatDateIndo(s.tanggal_sidang)} • ${escapeHtml(s.jenis_sidang)}</div>
              </div>
            </div>
            ${hasilSidangBadge(s.hasil)}
          </div>`;
      }).join("");
    }

    renderBerandaCharts();
  }

  function renderBerandaCharts() {
    if (typeof Chart === "undefined") return;
    const c = getChartColors();

    // Chart 1: Doughnut Status Skripsi
    const ctx1 = document.getElementById("chartStatusSkripsi");
    if (ctx1) {
      if (charts.status) charts.status.destroy();
      const diajukan = db.skripsi.filter((s) => s.status === "Diajukan").length;
      const bimbingan = db.skripsi.filter((s) => s.status === "Bimbingan").length;
      const selesai = db.skripsi.filter((s) => s.status === "Selesai").length;
      charts.status = new Chart(ctx1, {
        type: "doughnut",
        data: {
          labels: ["Diajukan", "Bimbingan", "Selesai"],
          datasets: [{
            data: [diajukan, bimbingan, selesai],
            backgroundColor: ["#0EA5E9", "#F59E0B", "#10B981"],
            borderWidth: 3,
            borderColor: document.documentElement.getAttribute("data-bs-theme") === "dark" ? "#131E33" : "#FFFFFF",
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: { position: "bottom", labels: { color: c.text, font: { weight: "bold" } } }
          }
        }
      });
    }

    // Chart 2: Bar Mahasiswa per Program Studi
    const ctx2 = document.getElementById("chartProdiMhs");
    if (ctx2) {
      if (charts.prodi) charts.prodi.destroy();
      const counts = {};
      db.mahasiswa.forEach((m) => {
        counts[m.program_studi] = (counts[m.program_studi] || 0) + 1;
      });
      const labels = Object.keys(counts);
      const vals = Object.values(counts);
      const palette = ["#2563EB", "#EC4899", "#10B981", "#F59E0B", "#8B5CF6"];
      charts.prodi = new Chart(ctx2, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Jumlah Mahasiswa",
            data: vals,
            backgroundColor: labels.map((_, i) => palette[i % palette.length]),
            borderRadius: 10,
            maxBarThickness: 58
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: c.text }, grid: { color: c.grid } },
            x: { ticks: { color: c.text, font: { weight: "bold" } }, grid: { display: false } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }
  }

  // ======================== VIEW 2: DATA MASTER ========================
  function populateProdiFilter() {
    const sel = document.getElementById("filterProdiMhs");
    const current = sel.value;
    const prodis = [...new Set(db.mahasiswa.map((m) => m.program_studi))].sort();
    sel.innerHTML = `<option value="">Semua Program Studi</option>` +
      prodis.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("");
    if (prodis.includes(current)) sel.value = current;
  }

  function renderMahasiswa() {
    const q = document.getElementById("searchMhs").value.trim().toLowerCase();
    const prodi = document.getElementById("filterProdiMhs").value;
    let rows = db.mahasiswa.filter((m) => {
      if (prodi && m.program_studi !== prodi) return false;
      if (!q) return true;
      return [m.NIM, m.nama_mahasiswa, m.email, m.no_hp, m.program_studi].join(" ").toLowerCase().includes(q);
    });
    rows = sortArray(rows, sortState.mhs.col, sortState.mhs.dir);

    const tbody = document.getElementById("tbodyMahasiswa");
    const cards = document.getElementById("cardsMahasiswa");

    if (!rows.length) {
      tbody.innerHTML = emptyStateRow(6);
      cards.innerHTML = `<div class="col-12 text-center py-4"><img src="assets/img/empty-state.svg" width="160" alt="Kosong"><div class="text-muted fw-semibold mt-2">Tidak ada data mahasiswa ditemukan.</div></div>`;
      return;
    }

    tbody.innerHTML = rows.map((m) => {
      const skp = db.skripsi.find((s) => s.NIM === m.NIM);
      return `
        <tr>
          <td class="fw-bold font-monospace">${escapeHtml(m.NIM)}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${window.getMahasiswaAvatar(m.NIM)}" alt="${escapeHtml(m.nama_mahasiswa)}" class="avatar-sm">
              <div>
                <div class="fw-bold">${escapeHtml(m.nama_mahasiswa)}</div>
                <div class="small text-muted">${skp ? escapeHtml(skp.judul.slice(0, 38) + (skp.judul.length > 38 ? "…" : "")) : "Belum mengajukan skripsi"}</div>
              </div>
            </div>
          </td>
          <td>
            <div class="small"><i class="bi bi-envelope text-primary me-1"></i>${escapeHtml(m.email || "-")}</div>
            <div class="small text-muted"><i class="bi bi-telephone text-success me-1"></i>${escapeHtml(m.no_hp || "-")}</div>
          </td>
          <td><span class="badge ${m.program_studi === "Sistem Informasi" ? "badge-soft-purple" : "badge-soft-info"} rounded-pill px-3">${escapeHtml(m.program_studi)}</span></td>
          <td>${skp ? statusSkripsiBadge(skp.status) : `<span class="badge bg-secondary-subtle text-secondary rounded-pill">Belum Ada</span>`}</td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-info rounded-circle me-1" data-action="detail-mhs" data-id="${escapeHtml(m.NIM)}" title="Detail"><i class="bi bi-eye-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-mhs" data-id="${escapeHtml(m.NIM)}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-mhs" data-id="${escapeHtml(m.NIM)}" title="Hapus"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");

    cards.innerHTML = rows.map((m) => {
      const skp = db.skripsi.find((s) => s.NIM === m.NIM);
      const topCls = m.program_studi === "Sistem Informasi" ? "mhs-si" : "mhs-if";
      return `
        <div class="col">
          <div class="profile-card text-center">
            <div class="profile-card-top ${topCls}"></div>
            <div class="profile-card-avatar">
              <img src="${window.getMahasiswaAvatar(m.NIM)}" alt="${escapeHtml(m.nama_mahasiswa)}" class="avatar-md">
            </div>
            <div class="p-3 pt-2">
              <h4 class="h6 fw-bold mb-0">${escapeHtml(m.nama_mahasiswa)}</h4>
              <div class="small font-monospace text-muted mb-2">${escapeHtml(m.NIM)}</div>
              <span class="badge ${m.program_studi === "Sistem Informasi" ? "badge-soft-purple" : "badge-soft-info"} rounded-pill mb-2">${escapeHtml(m.program_studi)}</span>
              <div class="small text-muted mb-2 text-truncate"><i class="bi bi-envelope me-1"></i>${escapeHtml(m.email || "-")}</div>
              <div class="mb-3">${skp ? statusSkripsiBadge(skp.status) : `<span class="badge bg-secondary-subtle text-secondary rounded-pill">Belum Ada Skripsi</span>`}</div>
              <div class="d-flex justify-content-center gap-2">
                <button type="button" class="btn btn-sm btn-outline-info rounded-pill px-3" data-action="detail-mhs" data-id="${escapeHtml(m.NIM)}"><i class="bi bi-eye"></i></button>
                <button type="button" class="btn btn-sm btn-outline-warning rounded-pill px-3" data-action="edit-mhs" data-id="${escapeHtml(m.NIM)}"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" data-action="del-mhs" data-id="${escapeHtml(m.NIM)}"><i class="bi bi-trash"></i></button>
              </div>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  function renderDosen() {
    const q = document.getElementById("searchDosen").value.trim().toLowerCase();
    let rows = db.dosen.filter((d) => {
      if (!q) return true;
      return [d.NIDN, d.nama_dosen, d.email].join(" ").toLowerCase().includes(q);
    });
    rows = sortArray(rows, sortState.dsn.col, sortState.dsn.dir);

    const tbody = document.getElementById("tbodyDosen");
    const cards = document.getElementById("cardsDosen");

    if (!rows.length) {
      tbody.innerHTML = emptyStateRow(6);
      cards.innerHTML = `<div class="col-12 text-center py-4"><img src="assets/img/empty-state.svg" width="160" alt="Kosong"><div class="text-muted fw-semibold mt-2">Tidak ada data dosen ditemukan.</div></div>`;
      return;
    }

    tbody.innerHTML = rows.map((d) => {
      const jmlBimb = db.pembimbing.filter((p) => p.NIDN === d.NIDN).length;
      const jmlUji = db.penguji.filter((u) => u.NIDN === d.NIDN).length;
      return `
        <tr>
          <td class="fw-bold font-monospace">${escapeHtml(d.NIDN)}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${window.getDosenAvatar(d.NIDN)}" alt="${escapeHtml(d.nama_dosen)}" class="avatar-sm">
              <span class="fw-bold">${escapeHtml(d.nama_dosen)}</span>
            </div>
          </td>
          <td class="small"><i class="bi bi-envelope text-primary me-1"></i>${escapeHtml(d.email || "-")}</td>
          <td class="text-center"><span class="badge badge-soft-info rounded-pill px-3">${jmlBimb} Skripsi</span></td>
          <td class="text-center"><span class="badge badge-soft-purple rounded-pill px-3">${jmlUji} Sidang</span></td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-info rounded-circle me-1" data-action="detail-dsn" data-id="${escapeHtml(d.NIDN)}" title="Detail"><i class="bi bi-eye-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-dsn" data-id="${escapeHtml(d.NIDN)}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-dsn" data-id="${escapeHtml(d.NIDN)}" title="Hapus"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");

    cards.innerHTML = rows.map((d) => {
      const jmlBimb = db.pembimbing.filter((p) => p.NIDN === d.NIDN).length;
      const jmlUji = db.penguji.filter((u) => u.NIDN === d.NIDN).length;
      const jmlSesi = db.bimbingan.filter((b) => b.NIDN === d.NIDN).length;
      return `
        <div class="col">
          <div class="profile-card text-center">
            <div class="profile-card-top dsn-bg"></div>
            <div class="profile-card-avatar">
              <img src="${window.getDosenAvatar(d.NIDN)}" alt="${escapeHtml(d.nama_dosen)}" class="avatar-md">
            </div>
            <div class="p-3 pt-2">
              <h4 class="h6 fw-bold mb-1">${escapeHtml(d.nama_dosen)}</h4>
              <div class="small font-monospace text-muted mb-2">NIDN: ${escapeHtml(d.NIDN)}</div>
              <div class="small text-muted mb-3"><i class="bi bi-envelope me-1"></i>${escapeHtml(d.email || "-")}</div>
              <div class="d-flex justify-content-center gap-2 mb-3">
                <span class="badge badge-soft-info rounded-pill">${jmlBimb} Bimbing</span>
                <span class="badge badge-soft-warning rounded-pill">${jmlSesi} Sesi</span>
                <span class="badge badge-soft-purple rounded-pill">${jmlUji} Uji</span>
              </div>
              <div class="d-flex justify-content-center gap-2">
                <button type="button" class="btn btn-sm btn-outline-info rounded-pill px-3" data-action="detail-dsn" data-id="${escapeHtml(d.NIDN)}"><i class="bi bi-eye"></i></button>
                <button type="button" class="btn btn-sm btn-outline-warning rounded-pill px-3" data-action="edit-dsn" data-id="${escapeHtml(d.NIDN)}"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" data-action="del-dsn" data-id="${escapeHtml(d.NIDN)}"><i class="bi bi-trash"></i></button>
              </div>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  // ======================== VIEW 3: DATA TRANSAKSI ========================
  function renderSkripsi() {
    const q = document.getElementById("searchSkripsi").value.trim().toLowerCase();
    const st = document.getElementById("filterStatusSkripsi").value;
    const dStart = document.getElementById("filterSkripsiStart").value;
    const dEnd = document.getElementById("filterSkripsiEnd").value;

    let rows = db.skripsi.filter((s) => {
      if (st && s.status !== st) return false;
      if ((dStart || dEnd) && !inDateRange(s.tanggal_pengajuan, dStart, dEnd)) return false;
      if (!q) return true;
      const mhs = getMahasiswaByNim(s.NIM);
      const { p1, p2 } = getPembimbingBySkripsi(s.id_skripsi);
      const p1n = p1 ? (getDosenByNidn(p1.NIDN)?.nama_dosen || "") : "";
      const p2n = p2 ? (getDosenByNidn(p2.NIDN)?.nama_dosen || "") : "";
      return [s.id_skripsi, s.NIM, mhs?.nama_mahasiswa, s.judul, p1n, p2n, s.status].join(" ").toLowerCase().includes(q);
    });
    rows = sortArray(rows, sortState.skripsi.col, sortState.skripsi.dir, {
      nama_mahasiswa: (s) => getMahasiswaByNim(s.NIM)?.nama_mahasiswa || ""
    });

    const tbody = document.getElementById("tbodySkripsi");
    if (!rows.length) { tbody.innerHTML = emptyStateRow(7); return; }

    tbody.innerHTML = rows.map((s) => {
      const mhs = getMahasiswaByNim(s.NIM);
      const { p1, p2 } = getPembimbingBySkripsi(s.id_skripsi);
      const p1Nama = p1 ? (getDosenByNidn(p1.NIDN)?.nama_dosen || p1.NIDN) : null;
      const p2Nama = p2 ? (getDosenByNidn(p2.NIDN)?.nama_dosen || p2.NIDN) : null;
      const prog = getSkripsiProgress(s);
      return `
        <tr>
          <td class="fw-bold">#${s.id_skripsi}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${window.getMahasiswaAvatar(s.NIM)}" alt="Avatar" class="avatar-sm">
              <div>
                <div class="fw-bold">${escapeHtml(mhs ? mhs.nama_mahasiswa : s.NIM)}</div>
                <div class="small font-monospace text-muted">${escapeHtml(s.NIM)}</div>
              </div>
            </div>
          </td>
          <td style="min-width:230px;">
            <div class="fw-semibold mb-1">${escapeHtml(s.judul)}</div>
            <div class="progress" style="height:8px;" title="Progres: ${prog.label} (${prog.pct}%)">
              <div class="progress-bar ${prog.cls}" style="width:${prog.pct}%"></div>
            </div>
            <small class="text-muted">${prog.label} (${prog.pct}%)</small>
          </td>
          <td class="small" style="min-width:200px;">
            <div class="mb-1"><span class="badge bg-primary me-1">P1</span>${p1Nama ? escapeHtml(p1Nama) : `<em class="text-danger">Belum ada</em>`}</div>
            <div><span class="badge bg-info text-dark me-1">P2</span>${p2Nama ? escapeHtml(p2Nama) : `<span class="badge badge-soft-warning">Belum ditetapkan</span>`}</div>
          </td>
          <td class="small text-nowrap">${formatDateIndo(s.tanggal_pengajuan)}</td>
          <td>${statusSkripsiBadge(s.status)}</td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-info rounded-circle me-1" data-action="detail-skp" data-id="${s.id_skripsi}" title="Detail &amp; Kelola Pembimbing"><i class="bi bi-people-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-skp" data-id="${s.id_skripsi}" title="Edit Skripsi"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-skp" data-id="${s.id_skripsi}" title="Hapus (Cascade)"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");
  }

  function renderBimbingan() {
    const q = document.getElementById("searchBimbingan").value.trim().toLowerCase();
    const st = document.getElementById("filterStatusBimbingan").value;
    const dStart = document.getElementById("filterBimbinganStart").value;
    const dEnd = document.getElementById("filterBimbinganEnd").value;

    let rows = db.bimbingan.filter((b) => {
      if (st && b.status !== st) return false;
      if ((dStart || dEnd) && !inDateRange(b.tanggal_bimbingan, dStart, dEnd)) return false;
      if (!q) return true;
      const skp = getSkripsiById(b.id_skripsi);
      const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
      const dsn = getDosenByNidn(b.NIDN);
      return [b.id_bimbingan, b.topik, b.catatan, b.status, mhs?.nama_mahasiswa, dsn?.nama_dosen].join(" ").toLowerCase().includes(q);
    });
    rows = sortArray(rows, sortState.bimbingan.col, sortState.bimbingan.dir);

    const tbody = document.getElementById("tbodyBimbingan");
    if (!rows.length) { tbody.innerHTML = emptyStateRow(7); return; }

    tbody.innerHTML = rows.map((b) => {
      const skp = getSkripsiById(b.id_skripsi);
      const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
      const dsn = getDosenByNidn(b.NIDN);
      return `
        <tr>
          <td class="fw-bold">#${b.id_bimbingan}</td>
          <td class="small text-nowrap">${formatDateIndo(b.tanggal_bimbingan)}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${window.getMahasiswaAvatar(skp ? skp.NIM : "")}" alt="Avatar" class="avatar-sm">
              <div>
                <div class="fw-bold small">${escapeHtml(mhs ? mhs.nama_mahasiswa : "-")}</div>
                <div class="text-muted" style="font-size:0.75rem;">Skripsi #${b.id_skripsi}</div>
              </div>
            </div>
          </td>
          <td class="small">${escapeHtml(dsn ? dsn.nama_dosen : b.NIDN)}</td>
          <td style="min-width:210px;">
            <div class="fw-semibold small">${escapeHtml(b.topik)}</div>
            <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(b.catatan || "-")}</div>
          </td>
          <td>${statusBimbinganBadge(b.status)}</td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-bimb" data-id="${b.id_bimbingan}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-bimb" data-id="${b.id_bimbingan}" title="Hapus"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");
  }

  function renderSidang() {
    const q = document.getElementById("searchSidang").value.trim().toLowerCase();
    const jenis = document.getElementById("filterJenisSidang").value;

    let rows = db.sidang.filter((s) => {
      if (jenis && s.jenis_sidang !== jenis) return false;
      if (!q) return true;
      const skp = getSkripsiById(s.id_skripsi);
      const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
      const pengujiNama = db.penguji.filter((u) => u.id_sidang === s.id_sidang)
        .map((u) => getDosenByNidn(u.NIDN)?.nama_dosen || "").join(" ");
      return [s.id_sidang, s.jenis_sidang, s.ruang, s.hasil, mhs?.nama_mahasiswa, pengujiNama].join(" ").toLowerCase().includes(q);
    });
    rows = sortArray(rows, sortState.sidang.col, sortState.sidang.dir);

    const tbody = document.getElementById("tbodySidang");
    if (!rows.length) { tbody.innerHTML = emptyStateRow(7); return; }

    tbody.innerHTML = rows.map((s) => {
      const skp = getSkripsiById(s.id_skripsi);
      const mhs = skp ? getMahasiswaByNim(skp.NIM) : null;
      const pengujiList = db.penguji.filter((u) => u.id_sidang === s.id_sidang);
      const pengujiHtml = pengujiList.length
        ? pengujiList.map((u) => {
            const dNama = getDosenByNidn(u.NIDN)?.nama_dosen || u.NIDN;
            const bCls = u.peran_penguji === "Ketua Penguji" ? "bg-danger" : (u.peran_penguji === "Penguji 1" ? "bg-primary" : "bg-secondary");
            return `<div class="mb-1"><span class="badge ${bCls} me-1" style="font-size:0.68rem;">${escapeHtml(u.peran_penguji)}</span><span class="small">${escapeHtml(dNama)}</span></div>`;
          }).join("")
        : `<em class="small text-muted">Belum ada penguji</em>`;

      return `
        <tr>
          <td class="fw-bold">#${s.id_sidang}</td>
          <td style="min-width:200px;">
            <div class="fw-bold small">${escapeHtml(mhs ? mhs.nama_mahasiswa : "-")}</div>
            <div class="text-muted" style="font-size:0.76rem;">${escapeHtml(skp ? skp.judul : "-")}</div>
          </td>
          <td>${jenisSidangBadge(s.jenis_sidang)}</td>
          <td class="small text-nowrap">
            <div class="fw-semibold">${formatDateIndo(s.tanggal_sidang)}</div>
            <div class="text-muted"><i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(s.ruang)}</div>
          </td>
          <td style="min-width:230px;">${pengujiHtml}</td>
          <td>${hasilSidangBadge(s.hasil)}</td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-info rounded-circle me-1" data-action="detail-sdg" data-id="${s.id_sidang}" title="Detail &amp; Kelola Penguji"><i class="bi bi-person-badge-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-sdg" data-id="${s.id_sidang}" title="Edit Sidang"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-sdg" data-id="${s.id_sidang}" title="Hapus (Cascade)"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");
  }

  function renderHasil() {
    const tbody = document.getElementById("tbodyHasil");
    if (!db.hasil_skripsi.length) {
      tbody.innerHTML = emptyStateRow(6, "Belum ada data hasil akhir skripsi yang diarsipkan.");
      return;
    }
    tbody.innerHTML = db.hasil_skripsi.map((h) => {
      const mhs = getMahasiswaByNim(h.NIM);
      const gi = getGradeInfo(h.nilai_akhir);
      return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${window.getMahasiswaAvatar(h.NIM)}" alt="Avatar" class="avatar-sm">
              <div>
                <div class="fw-bold">${escapeHtml(mhs ? mhs.nama_mahasiswa : h.NIM)}</div>
                <div class="small font-monospace text-muted">${escapeHtml(h.NIM)}</div>
              </div>
            </div>
          </td>
          <td style="min-width:250px;">
            <div class="fw-bold small">${escapeHtml(h.judul_akhir)}</div>
            <div class="small text-muted">${escapeHtml(h.abstrak)}</div>
          </td>
          <td class="small text-nowrap">${formatDateIndo(h.tanggal_selesai)}</td>
          <td class="text-center text-nowrap">
            <div class="fw-extrabold fs-5">${Number(h.nilai_akhir).toFixed(2)}</div>
            <span class="badge ${gi.badge} rounded-pill px-2">Grade ${gi.grade}</span>
          </td>
          <td class="small">
            ${hasilSidangBadge(h.status_kelulusan)}
            <div class="mt-1"><i class="bi bi-file-earmark-pdf-fill text-danger me-1"></i><code>${escapeHtml(h.file_skripsi)}</code></div>
            <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(h.catatan_akhir || "")}</div>
          </td>
          <td class="text-center text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-warning rounded-circle me-1" data-action="edit-hsl" data-id="${escapeHtml(h.NIM)}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-action="del-hsl" data-id="${escapeHtml(h.NIM)}" title="Hapus"><i class="bi bi-trash-fill"></i></button>
          </td>
        </tr>`;
    }).join("");
  }

  // ======================== VIEW 4: DROPDOWNS FORMULIR ========================
  function populateFormDropdowns() {
    // 1. Mahasiswa belum punya skripsi (UNIQUE NIM)
    const usedNims = new Set(db.skripsi.map((s) => s.NIM));
    const eligibleMhs = db.mahasiswa.filter((m) => !usedNims.has(m.NIM));
    const skpNim = document.getElementById("skpNim");
    const alertNo = document.getElementById("alertNoEligibleMhs");
    const btnSubSkp = document.getElementById("btnSubmitSkripsi");

    if (!eligibleMhs.length) {
      skpNim.innerHTML = `<option value="">-- Tidak ada mahasiswa tersedia --</option>`;
      skpNim.disabled = true;
      btnSubSkp.disabled = true;
      alertNo.classList.remove("d-none");
    } else {
      skpNim.disabled = false;
      btnSubSkp.disabled = false;
      alertNo.classList.add("d-none");
      skpNim.innerHTML = eligibleMhs.map((m) => `<option value="${escapeHtml(m.NIM)}">${escapeHtml(m.NIM)} — ${escapeHtml(m.nama_mahasiswa)} (${escapeHtml(m.program_studi)})</option>`).join("");
    }

    // 2. Options Dosen
    const dsnOpts = `<option value="">-- Pilih Dosen --</option>` +
      db.dosen.map((d) => `<option value="${escapeHtml(d.NIDN)}">${escapeHtml(d.nama_dosen)} (${escapeHtml(d.NIDN)})</option>`).join("");
    ["skpPemb1", "skpPemb2", "sdgKetua", "sdgP1", "sdgP2"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = dsnOpts;
    });

    // 3. Options Skripsi untuk Bimbingan & Sidang
    const skpOpts = db.skripsi.map((s) => {
      const mhs = getMahasiswaByNim(s.NIM);
      return `<option value="${s.id_skripsi}">#${s.id_skripsi} — ${escapeHtml(mhs ? mhs.nama_mahasiswa : s.NIM)}: ${escapeHtml(s.judul.slice(0, 42))}</option>`;
    }).join("");
    document.getElementById("bimbSkripsi").innerHTML = skpOpts || `<option value="">-- Belum ada skripsi --</option>`;
    document.getElementById("sdgSkripsi").innerHTML = skpOpts || `<option value="">-- Belum ada skripsi --</option>`;

    updateBimbinganDosenOptions();

    // 4. Mahasiswa belum punya hasil akhir
    const doneHasil = new Set(db.hasil_skripsi.map((h) => h.NIM));
    const eligibleHasil = db.mahasiswa.filter((m) => !doneHasil.has(m.NIM));
    const hslNim = document.getElementById("hslNim");
    const alertHasil = document.getElementById("alertAllHaveHasil");
    const btnSubHasil = document.getElementById("btnSubmitHasil");
    if (!eligibleHasil.length) {
      hslNim.innerHTML = `<option value="">-- Semua mahasiswa sudah memiliki hasil akhir --</option>`;
      hslNim.disabled = true;
      btnSubHasil.disabled = true;
      alertHasil.classList.remove("d-none");
    } else {
      hslNim.disabled = false;
      btnSubHasil.disabled = false;
      alertHasil.classList.add("d-none");
      hslNim.innerHTML = eligibleHasil.map((m) => `<option value="${escapeHtml(m.NIM)}">${escapeHtml(m.NIM)} — ${escapeHtml(m.nama_mahasiswa)}</option>`).join("");
    }
  }

  function updateBimbinganDosenOptions() {
    const idSkp = Number(document.getElementById("bimbSkripsi").value);
    const sel = document.getElementById("bimbDosen");
    const hint = document.getElementById("bimbDosenHint");
    if (!idSkp) {
      sel.innerHTML = `<option value="">-- Pilih skripsi dulu --</option>`;
      return;
    }
    const { all } = getPembimbingBySkripsi(idSkp);
    if (!all.length) {
      sel.innerHTML = `<option value="">-- Skripsi ini belum memiliki pembimbing --</option>`;
      sel.disabled = true;
      hint.innerHTML = `<span class="text-danger fw-semibold"><i class="bi bi-exclamation-circle me-1"></i>Tetapkan pembimbing terlebih dahulu di menu Data Transaksi → Skripsi &amp; Pembimbing.</span>`;
    } else {
      sel.disabled = false;
      sel.innerHTML = all.map((p) => {
        const d = getDosenByNidn(p.NIDN);
        return `<option value="${escapeHtml(p.NIDN)}">[${escapeHtml(p.jenis_pembimbing)}] ${escapeHtml(d ? d.nama_dosen : p.NIDN)}</option>`;
      }).join("");
      hint.textContent = "Hanya menampilkan pembimbing resmi untuk skripsi terpilih.";
    }
  }

  // Pratinjau Grade Real-Time
  function updateGradePreview() {
    const val = document.getElementById("hslNilai").value;
    const gi = getGradeInfo(val);
    const circle = document.getElementById("gradePreviewCircle");
    const title = document.getElementById("gradePreviewTitle");
    const desc = document.getElementById("gradePreviewDesc");
    circle.className = `grade-circle ${gi.cls}`;
    circle.textContent = gi.grade;
    if (val === "") {
      title.textContent = "Ketik nilai akhir (0–100)";
      desc.textContent = "Badge grade akan langsung muncul otomatis mengikuti aturan skala nilai UPGRIS.";
    } else if (Number(val) < 0 || Number(val) > 100) {
      circle.className = "grade-circle grade-D";
      circle.textContent = "!";
      title.textContent = "Nilai di luar rentang!";
      desc.textContent = "Masukkan nilai valid antara 0 sampai 100.";
    } else {
      title.textContent = `Grade ${gi.grade} — ${gi.label}`;
      desc.textContent = `Skor akhir: ${Number(val).toFixed(2)} / 100.00 (≥85 A • ≥70 B • ≥55 C • <55 D)`;
    }
  }

  // ======================== VIEW 5: LAPORAN & ANALITIK ========================
  function getFilteredBimbinganForReport() {
    if (!reportDateFilter.start && !reportDateFilter.end) return db.bimbingan;
    return db.bimbingan.filter((b) => inDateRange(b.tanggal_bimbingan, reportDateFilter.start, reportDateFilter.end));
  }

  function renderLaporan() {
    // Statistik nilai akhir
    const nilai = db.hasil_skripsi.map((h) => Number(h.nilai_akhir));
    document.getElementById("statCountHasil").textContent = nilai.length;
    document.getElementById("statAvgHasil").textContent = nilai.length ? (nilai.reduce((a, b) => a + b, 0) / nilai.length).toFixed(2) : "0.00";
    document.getElementById("statMaxHasil").textContent = nilai.length ? Math.max(...nilai).toFixed(2) : "0.00";
    document.getElementById("statMinHasil").textContent = nilai.length ? Math.min(...nilai).toFixed(2) : "0.00";

    const filteredBimb = getFilteredBimbinganForReport();

    // Rekap Bimbingan per Mahasiswa
    document.getElementById("tbodyRekapMhs").innerHTML = db.mahasiswa.map((m) => {
      const skp = db.skripsi.find((s) => s.NIM === m.NIM);
      const list = skp ? filteredBimb.filter((b) => b.id_skripsi === skp.id_skripsi) : [];
      const selesai = list.filter((b) => b.status === "Selesai").length;
      const revisi = list.filter((b) => b.status === "Revisi").length;
      return `
        <tr>
          <td><strong>${escapeHtml(m.nama_mahasiswa)}</strong><div class="small text-muted font-monospace">${escapeHtml(m.NIM)}</div></td>
          <td class="text-center"><span class="badge badge-soft-info rounded-pill px-3">${list.length}</span></td>
          <td class="text-center"><span class="badge badge-soft-success rounded-pill px-3">${selesai}</span></td>
          <td class="text-center"><span class="badge badge-soft-warning rounded-pill px-3">${revisi}</span></td>
        </tr>`;
    }).join("");

    // Rekap Beban Dosen
    document.getElementById("tbodyRekapDsn").innerHTML = db.dosen.map((d) => {
      const jmlSkp = db.pembimbing.filter((p) => p.NIDN === d.NIDN).length;
      const jmlSesi = filteredBimb.filter((b) => b.NIDN === d.NIDN).length;
      const jmlUji = db.penguji.filter((u) => u.NIDN === d.NIDN).length;
      return `
        <tr>
          <td class="small fw-bold">${escapeHtml(d.nama_dosen)}</td>
          <td class="text-center"><span class="badge badge-soft-info rounded-pill px-3">${jmlSkp}</span></td>
          <td class="text-center"><span class="badge badge-soft-warning rounded-pill px-3">${jmlSesi}</span></td>
          <td class="text-center"><span class="badge badge-soft-purple rounded-pill px-3">${jmlUji}</span></td>
        </tr>`;
    }).join("");

    // Insight LEFT/RIGHT JOIN
    const noP2 = db.skripsi.filter((s) => !getPembimbingBySkripsi(s.id_skripsi).p2);
    document.getElementById("insightNoP2").innerHTML = noP2.length
      ? noP2.map((s) => {
          const m = getMahasiswaByNim(s.NIM);
          return `<div class="p-2 rounded-3 bg-warning bg-opacity-10 mb-2"><strong>${escapeHtml(m ? m.nama_mahasiswa : s.NIM)}</strong><div class="text-muted">${escapeHtml(s.judul)}</div></div>`;
        }).join("")
      : `<div class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Seluruh skripsi sudah memiliki Pembimbing 2.</div>`;

    const idleDsn = db.dosen.filter((d) => !db.pembimbing.some((p) => p.NIDN === d.NIDN));
    document.getElementById("insightIdleDsn").innerHTML = idleDsn.length
      ? idleDsn.map((d) => `<div class="p-2 rounded-3 bg-info bg-opacity-10 mb-2"><strong>${escapeHtml(d.nama_dosen)}</strong><div class="text-muted">NIDN: ${escapeHtml(d.NIDN)}</div></div>`).join("")
      : `<div class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Seluruh dosen aktif membimbing skripsi.</div>`;

    const noHasil = db.skripsi.filter((s) => !db.hasil_skripsi.some((h) => h.NIM === s.NIM));
    document.getElementById("insightNoHasil").innerHTML = noHasil.length
      ? noHasil.map((s) => {
          const m = getMahasiswaByNim(s.NIM);
          return `<div class="p-2 rounded-3 bg-danger bg-opacity-10 mb-2"><strong>${escapeHtml(m ? m.nama_mahasiswa : s.NIM)}</strong> — ${statusSkripsiBadge(s.status)}</div>`;
        }).join("")
      : `<div class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Seluruh skripsi sudah memiliki hasil akhir.</div>`;

    renderLaporanCharts();
  }

  function renderLaporanCharts() {
    if (typeof Chart === "undefined") return;
    const c = getChartColors();
    const filteredBimb = getFilteredBimbinganForReport();

    // Chart Sesi Bimbingan per Mahasiswa
    const ctx1 = document.getElementById("chartBimbinganMhs");
    if (ctx1) {
      if (charts.bimbMhs) charts.bimbMhs.destroy();
      const labels = db.mahasiswa.map((m) => m.nama_mahasiswa.split(" ")[0]);
      const dataTotal = db.mahasiswa.map((m) => {
        const skp = db.skripsi.find((s) => s.NIM === m.NIM);
        return skp ? filteredBimb.filter((b) => b.id_skripsi === skp.id_skripsi).length : 0;
      });
      charts.bimbMhs = new Chart(ctx1, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Total Sesi Bimbingan",
            data: dataTotal,
            backgroundColor: ["#10B981", "#0EA5E9", "#F59E0B", "#8B5CF6", "#F43F5E"],
            borderRadius: 10,
            maxBarThickness: 54
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: c.text }, grid: { color: c.grid } },
            x: { ticks: { color: c.text, font: { weight: "bold" } }, grid: { display: false } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }

    // Chart Beban Dosen
    const ctx2 = document.getElementById("chartBebanDosen");
    if (ctx2) {
      if (charts.bebanDsn) charts.bebanDsn.destroy();
      const labels = db.dosen.map((d) => d.nama_dosen.replace(/^(Dr\.\s*)/i, "").split(",")[0].split(" ").slice(0, 2).join(" "));
      const dBimb = db.dosen.map((d) => db.pembimbing.filter((p) => p.NIDN === d.NIDN).length);
      const dUji = db.dosen.map((d) => db.penguji.filter((u) => u.NIDN === d.NIDN).length);
      charts.bebanDsn = new Chart(ctx2, {
        type: "bar",
        data: {
          labels,
          datasets: [
            { label: "Skripsi Dibimbing", data: dBimb, backgroundColor: "#2563EB", borderRadius: 8 },
            { label: "Sidang Diuji", data: dUji, backgroundColor: "#F59E0B", borderRadius: 8 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: c.text }, grid: { color: c.grid } },
            x: { ticks: { color: c.text, font: { weight: "bold" } }, grid: { display: false } }
          },
          plugins: { legend: { position: "bottom", labels: { color: c.text } } }
        }
      });
    }
  }

  function renderTentang() {
    const ul = document.getElementById("catatanRevisiList");
    ul.innerHTML = window.SIMBS_META.catatanRevisiData.map((txt) => `<li class="mb-2">${escapeHtml(txt)}</li>`).join("");
  }

  // ======================== DETAIL & KELOLA RELASI MODAL ========================
  function showDetailMahasiswa(nim) {
    const m = getMahasiswaByNim(nim);
    if (!m) return;
    const skp = db.skripsi.find((s) => s.NIM === m.NIM);
    const hsl = db.hasil_skripsi.find((h) => h.NIM === m.NIM);
    document.getElementById("detailModalTitle").innerHTML = `<i class="bi bi-mortarboard-fill me-2"></i>Detail Mahasiswa`;
    document.getElementById("detailModalBody").innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-3 mb-4 p-3 rounded-4 bg-body-tertiary">
        <img src="${window.getMahasiswaAvatar(m.NIM)}" alt="${escapeHtml(m.nama_mahasiswa)}" class="avatar-lg">
        <div>
          <h4 class="fw-bold mb-1">${escapeHtml(m.nama_mahasiswa)}</h4>
          <div class="font-monospace text-muted mb-1">NIM: ${escapeHtml(m.NIM)}</div>
          <span class="badge badge-soft-info rounded-pill">${escapeHtml(m.program_studi)}</span>
        </div>
      </div>
      <div class="row g-3 small mb-3">
        <div class="col-sm-6"><strong>Email:</strong><br>${escapeHtml(m.email || "-")}</div>
        <div class="col-sm-6"><strong>No. HP:</strong><br>${escapeHtml(m.no_hp || "-")}</div>
      </div>
      <hr>
      <h6 class="fw-bold">Informasi Skripsi</h6>
      ${skp ? `<div class="p-3 rounded-3 border mb-2">
        <div class="fw-bold">${escapeHtml(skp.judul)}</div>
        <div class="small text-muted mt-1">Diajukan: ${formatDateIndo(skp.tanggal_pengajuan)} • ${statusSkripsiBadge(skp.status)}</div>
      </div>` : `<div class="text-muted small">Belum memiliki pengajuan skripsi.</div>`}
      ${hsl ? `<div class="p-3 rounded-3 bg-success bg-opacity-10 border border-success border-opacity-25 mt-2">
        <div class="fw-bold text-success">Hasil Akhir: ${Number(hsl.nilai_akhir).toFixed(2)} (Grade ${getGradeInfo(hsl.nilai_akhir).grade}) — ${escapeHtml(hsl.status_kelulusan)}</div>
        <div class="small mt-1">${escapeHtml(hsl.judul_akhir)}</div>
      </div>` : ""}
    `;
    detailModal.show();
  }

  function showDetailDosen(nidn) {
    const d = getDosenByNidn(nidn);
    if (!d) return;
    const bimbList = db.pembimbing.filter((p) => p.NIDN === d.NIDN);
    const ujiList = db.penguji.filter((u) => u.NIDN === d.NIDN);
    document.getElementById("detailModalTitle").innerHTML = `<i class="bi bi-person-workspace me-2"></i>Detail Dosen`;
    document.getElementById("detailModalBody").innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-3 mb-4 p-3 rounded-4 bg-body-tertiary">
        <img src="${window.getDosenAvatar(d.NIDN)}" alt="${escapeHtml(d.nama_dosen)}" class="avatar-lg">
        <div>
          <h4 class="h5 fw-bold mb-1">${escapeHtml(d.nama_dosen)}</h4>
          <div class="font-monospace text-muted">NIDN: ${escapeHtml(d.NIDN)}</div>
          <div class="small"><i class="bi bi-envelope text-primary me-1"></i>${escapeHtml(d.email || "-")}</div>
        </div>
      </div>
      <h6 class="fw-bold">Penugasan Membimbing (${bimbList.length})</h6>
      ${bimbList.length ? `<ul class="list-group mb-3">${bimbList.map((p) => {
        const s = getSkripsiById(p.id_skripsi);
        const m = s ? getMahasiswaByNim(s.NIM) : null;
        return `<li class="list-group-item small d-flex justify-content-between align-items-center">
          <span><strong>${escapeHtml(m ? m.nama_mahasiswa : "-")}</strong> — ${escapeHtml(s ? s.judul : "-")}</span>
          <span class="badge bg-primary rounded-pill">${escapeHtml(p.jenis_pembimbing)}</span>
        </li>`;
      }).join("")}</ul>` : `<div class="small text-muted mb-3">Belum ada tugas membimbing.</div>`}
      <h6 class="fw-bold">Penugasan Menguji (${ujiList.length})</h6>
      ${ujiList.length ? `<ul class="list-group">${ujiList.map((u) => {
        const sd = db.sidang.find((x) => x.id_sidang === u.id_sidang);
        const s = sd ? getSkripsiById(sd.id_skripsi) : null;
        const m = s ? getMahasiswaByNim(s.NIM) : null;
        return `<li class="list-group-item small d-flex justify-content-between align-items-center">
          <span><strong>${escapeHtml(sd ? sd.jenis_sidang : "-")}</strong> (${escapeHtml(m ? m.nama_mahasiswa : "-")}) — ${formatDateIndo(sd?.tanggal_sidang)}</span>
          <span class="badge bg-danger rounded-pill">${escapeHtml(u.peran_penguji)}</span>
        </li>`;
      }).join("")}</ul>` : `<div class="small text-muted">Belum ada tugas menguji.</div>`}
    `;
    detailModal.show();
  }

  function showDetailSkripsi(idSkripsi) {
    const s = getSkripsiById(idSkripsi);
    if (!s) return;
    const m = getMahasiswaByNim(s.NIM);
    const { all } = getPembimbingBySkripsi(s.id_skripsi);
    const bimbRows = db.bimbingan.filter((b) => b.id_skripsi === s.id_skripsi);
    const sdgRows = db.sidang.filter((x) => x.id_skripsi === s.id_skripsi);
    const dsnOpts = db.dosen.map((d) => `<option value="${escapeHtml(d.NIDN)}">${escapeHtml(d.nama_dosen)}</option>`).join("");

    document.getElementById("detailModalTitle").innerHTML = `<i class="bi bi-journal-richtext me-2"></i>Detail Skripsi #${s.id_skripsi} &amp; Kelola Pembimbing`;
    document.getElementById("detailModalBody").innerHTML = `
      <div class="p-3 rounded-4 bg-body-tertiary mb-3">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <h5 class="fw-bold mb-1">${escapeHtml(s.judul)}</h5>
            <div class="small text-muted">Mahasiswa: <strong>${escapeHtml(m ? m.nama_mahasiswa : s.NIM)}</strong> (${escapeHtml(s.NIM)}) • Diajukan: ${formatDateIndo(s.tanggal_pengajuan)}</div>
          </div>
          ${statusSkripsiBadge(s.status)}
        </div>
      </div>

      <h6 class="fw-bold mb-2"><i class="bi bi-people-fill text-primary me-1"></i>Dosen Pembimbing (${all.length}/2)</h6>
      <ul class="list-group mb-3">
        ${all.length ? all.map((p) => {
          const d = getDosenByNidn(p.NIDN);
          return `<li class="list-group-item d-flex justify-content-between align-items-center small">
            <span><span class="badge bg-primary me-2">${escapeHtml(p.jenis_pembimbing)}</span><strong>${escapeHtml(d ? d.nama_dosen : p.NIDN)}</strong></span>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-del-pemb="${p.id_pembimbing}" data-skp-id="${s.id_skripsi}" title="Hapus Pembimbing"><i class="bi bi-x-lg"></i></button>
          </li>`;
        }).join("") : `<li class="list-group-item small text-muted">Belum ada dosen pembimbing.</li>`}
      </ul>

      <form id="formInlineAddPemb" class="row g-2 align-items-end p-3 rounded-3 border bg-body-tertiary mb-3">
        <div class="col-md-5">
          <label class="form-label small fw-semibold mb-1">Tambah Dosen Pembimbing</label>
          <select class="form-select form-select-sm" id="inlinePembNidn">${dsnOpts}</select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">Peran</label>
          <select class="form-select form-select-sm" id="inlinePembJenis">
            <option value="Pembimbing 1">Pembimbing 1</option>
            <option value="Pembimbing 2">Pembimbing 2</option>
          </select>
        </div>
        <div class="col-md-3">
          <button type="submit" class="btn btn-sm btn-navy w-100 rounded-pill"><i class="bi bi-plus-lg"></i> Tugaskan</button>
        </div>
      </form>

      <div class="row g-2 small">
        <div class="col-6"><div class="p-2 rounded-3 border text-center"><strong>${bimbRows.length}</strong> Sesi Bimbingan</div></div>
        <div class="col-6"><div class="p-2 rounded-3 border text-center"><strong>${sdgRows.length}</strong> Pelaksanaan Sidang</div></div>
      </div>
    `;

    document.querySelectorAll("[data-del-pemb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = Number(btn.dataset.delPemb);
        db.pembimbing = db.pembimbing.filter((p) => p.id_pembimbing !== pid);
        saveDatabase();
        renderAll();
        showDetailSkripsi(s.id_skripsi);
        showToast("Pembimbing dihapus dari skripsi.", "warning");
      });
    });

    document.getElementById("formInlineAddPemb").addEventListener("submit", (e) => {
      e.preventDefault();
      const nidn = document.getElementById("inlinePembNidn").value;
      const jenis = document.getElementById("inlinePembJenis").value;
      if (db.pembimbing.some((p) => p.id_skripsi === s.id_skripsi && p.NIDN === nidn)) {
        showToast("Gagal: Dosen tersebut sudah terdaftar pada skripsi ini (UNIQUE id_skripsi + NIDN).", "danger");
        return;
      }
      if (db.pembimbing.some((p) => p.id_skripsi === s.id_skripsi && p.jenis_pembimbing === jenis)) {
        showToast(`Gagal: Slot ${jenis} sudah terisi (UNIQUE id_skripsi + jenis_pembimbing).`, "danger");
        return;
      }
      db.pembimbing.push({ id_pembimbing: nextId(db.pembimbing, "id_pembimbing"), id_skripsi: s.id_skripsi, NIDN: nidn, jenis_pembimbing: jenis });
      saveDatabase();
      renderAll();
      showDetailSkripsi(s.id_skripsi);
      showToast(`${jenis} berhasil ditugaskan!`, "success");
    });

    detailModal.show();
  }

  function showDetailSidang(idSidang) {
    const sd = db.sidang.find((x) => x.id_sidang === Number(idSidang));
    if (!sd) return;
    const s = getSkripsiById(sd.id_skripsi);
    const m = s ? getMahasiswaByNim(s.NIM) : null;
    const pengujiList = db.penguji.filter((u) => u.id_sidang === sd.id_sidang);
    const dsnOpts = db.dosen.map((d) => `<option value="${escapeHtml(d.NIDN)}">${escapeHtml(d.nama_dosen)}</option>`).join("");

    document.getElementById("detailModalTitle").innerHTML = `<i class="bi bi-calendar-check-fill me-2"></i>Detail Sidang #${sd.id_sidang} &amp; Kelola Penguji`;
    document.getElementById("detailModalBody").innerHTML = `
      <div class="p-3 rounded-4 bg-body-tertiary mb-3">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <h5 class="fw-bold mb-1">Sidang ${escapeHtml(sd.jenis_sidang)} — ${escapeHtml(m ? m.nama_mahasiswa : "-")}</h5>
            <div class="small text-muted">${escapeHtml(s ? s.judul : "-")}</div>
            <div class="small mt-1"><i class="bi bi-calendar me-1"></i>${formatDateIndo(sd.tanggal_sidang)} • <i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHtml(sd.ruang)}</div>
          </div>
          ${hasilSidangBadge(sd.hasil)}
        </div>
      </div>

      <h6 class="fw-bold mb-2">Tim Penguji (${pengujiList.length})</h6>
      <ul class="list-group mb-3">
        ${pengujiList.length ? pengujiList.map((u) => {
          const d = getDosenByNidn(u.NIDN);
          return `<li class="list-group-item d-flex justify-content-between align-items-center small">
            <span><span class="badge bg-danger me-2">${escapeHtml(u.peran_penguji)}</span><strong>${escapeHtml(d ? d.nama_dosen : u.NIDN)}</strong></span>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" data-del-uji="${u.id_penguji}" title="Hapus Penguji"><i class="bi bi-x-lg"></i></button>
          </li>`;
        }).join("") : `<li class="list-group-item small text-muted">Belum ada penguji terdaftar.</li>`}
      </ul>

      <form id="formInlineAddPenguji" class="row g-2 align-items-end p-3 rounded-3 border bg-body-tertiary">
        <div class="col-md-5">
          <label class="form-label small fw-semibold mb-1">Tambah Dosen Penguji</label>
          <select class="form-select form-select-sm" id="inlineUjiNidn">${dsnOpts}</select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">Peran Penguji</label>
          <select class="form-select form-select-sm" id="inlineUjiPeran">
            <option value="Ketua Penguji">Ketua Penguji</option>
            <option value="Penguji 1">Penguji 1</option>
            <option value="Penguji 2">Penguji 2</option>
          </select>
        </div>
        <div class="col-md-3">
          <button type="submit" class="btn btn-sm btn-navy w-100 rounded-pill"><i class="bi bi-plus-lg"></i> Tambahkan</button>
        </div>
      </form>
    `;

    document.querySelectorAll("[data-del-uji]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = Number(btn.dataset.delUji);
        db.penguji = db.penguji.filter((u) => u.id_penguji !== uid);
        saveDatabase();
        renderAll();
        showDetailSidang(sd.id_sidang);
        showToast("Penguji dihapus dari sidang.", "warning");
      });
    });

    document.getElementById("formInlineAddPenguji").addEventListener("submit", (e) => {
      e.preventDefault();
      const nidn = document.getElementById("inlineUjiNidn").value;
      const peran = document.getElementById("inlineUjiPeran").value;
      if (db.penguji.some((u) => u.id_sidang === sd.id_sidang && u.NIDN === nidn)) {
        showToast("Gagal: Dosen sudah terdaftar sebagai penguji di sidang ini (UNIQUE id_sidang + NIDN).", "danger");
        return;
      }
      db.penguji.push({ id_penguji: nextId(db.penguji, "id_penguji"), id_sidang: sd.id_sidang, NIDN: nidn, peran_penguji: peran });
      saveDatabase();
      renderAll();
      showDetailSidang(sd.id_sidang);
      showToast(`${peran} berhasil ditambahkan!`, "success");
    });

    detailModal.show();
  }

  // ======================== EDIT MODAL UNIVERSAL ========================
  function openEditModal(entity, id) {
    currentEditContext = { entity, id };
    const title = document.getElementById("editModalTitle");
    const body = document.getElementById("editModalBody");

    if (entity === "mhs") {
      const m = getMahasiswaByNim(id);
      if (!m) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Mahasiswa (${escapeHtml(m.NIM)})`;
      body.innerHTML = `
        <div class="mb-3"><label class="form-label fw-semibold">Nama Mahasiswa</label><input class="form-control" name="nama_mahasiswa" value="${escapeHtml(m.nama_mahasiswa)}" required></div>
        <div class="row g-2 mb-3">
          <div class="col-sm-6"><label class="form-label fw-semibold">Email</label><input type="email" class="form-control" name="email" value="${escapeHtml(m.email)}"></div>
          <div class="col-sm-6"><label class="form-label fw-semibold">No. HP</label><input class="form-control" name="no_hp" value="${escapeHtml(m.no_hp)}"></div>
        </div>
        <div class="mb-2"><label class="form-label fw-semibold">Program Studi</label>
          <select class="form-select" name="program_studi">
            ${["Informatika", "Sistem Informasi", "Teknik Elektro", "Teknik Sipil"].map((p) => `<option ${p === m.program_studi ? "selected" : ""}>${p}</option>`).join("")}
          </select>
        </div>`;
    } else if (entity === "dsn") {
      const d = getDosenByNidn(id);
      if (!d) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Dosen (${escapeHtml(d.NIDN)})`;
      body.innerHTML = `
        <div class="mb-3"><label class="form-label fw-semibold">Nama Dosen</label><input class="form-control" name="nama_dosen" value="${escapeHtml(d.nama_dosen)}" required></div>
        <div class="mb-2"><label class="form-label fw-semibold">Email</label><input type="email" class="form-control" name="email" value="${escapeHtml(d.email)}"></div>`;
    } else if (entity === "skp") {
      const s = getSkripsiById(id);
      if (!s) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Skripsi #${s.id_skripsi}`;
      body.innerHTML = `
        <div class="mb-3"><label class="form-label fw-semibold">Judul Skripsi</label><input class="form-control" name="judul" value="${escapeHtml(s.judul)}" required></div>
        <div class="row g-2">
          <div class="col-sm-6"><label class="form-label fw-semibold">Tanggal Pengajuan</label><input type="date" class="form-control" name="tanggal_pengajuan" value="${escapeHtml(s.tanggal_pengajuan)}" required></div>
          <div class="col-sm-6"><label class="form-label fw-semibold">Status</label>
            <select class="form-select" name="status">
              ${["Diajukan", "Bimbingan", "Selesai"].map((st) => `<option ${st === s.status ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </div>`;
    } else if (entity === "bimb") {
      const b = db.bimbingan.find((x) => x.id_bimbingan === Number(id));
      if (!b) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Sesi Bimbingan #${b.id_bimbingan}`;
      body.innerHTML = `
        <div class="row g-2 mb-3">
          <div class="col-sm-6"><label class="form-label fw-semibold">Tanggal</label><input type="date" class="form-control" name="tanggal_bimbingan" value="${escapeHtml(b.tanggal_bimbingan)}" required></div>
          <div class="col-sm-6"><label class="form-label fw-semibold">Status</label>
            <select class="form-select" name="status">
              ${["Selesai", "Revisi", "Dibatalkan"].map((st) => `<option ${st === b.status ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="mb-3"><label class="form-label fw-semibold">Topik</label><input class="form-control" name="topik" value="${escapeHtml(b.topik)}" required></div>
        <div class="mb-2"><label class="form-label fw-semibold">Catatan</label><textarea class="form-control" rows="3" name="catatan">${escapeHtml(b.catatan)}</textarea></div>`;
    } else if (entity === "sdg") {
      const sd = db.sidang.find((x) => x.id_sidang === Number(id));
      if (!sd) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Sidang #${sd.id_sidang}`;
      body.innerHTML = `
        <div class="row g-2 mb-3">
          <div class="col-sm-6"><label class="form-label fw-semibold">Jenis Sidang</label>
            <select class="form-select" name="jenis_sidang">
              ${["Proposal", "Hasil", "Pendadaran"].map((j) => `<option ${j === sd.jenis_sidang ? "selected" : ""}>${j}</option>`).join("")}
            </select>
          </div>
          <div class="col-sm-6"><label class="form-label fw-semibold">Tanggal Sidang</label><input type="date" class="form-control" name="tanggal_sidang" value="${escapeHtml(sd.tanggal_sidang)}" required></div>
        </div>
        <div class="row g-2">
          <div class="col-sm-6"><label class="form-label fw-semibold">Ruang</label><input class="form-control" name="ruang" value="${escapeHtml(sd.ruang)}" required></div>
          <div class="col-sm-6"><label class="form-label fw-semibold">Hasil</label>
            <select class="form-select" name="hasil">
              ${["Terjadwal", "Lulus", "Lulus dengan revisi", "Tidak Lulus"].map((h) => `<option ${h === sd.hasil ? "selected" : ""}>${h}</option>`).join("")}
            </select>
          </div>
        </div>`;
    } else if (entity === "hsl") {
      const h = db.hasil_skripsi.find((x) => x.NIM === id);
      if (!h) return;
      title.innerHTML = `<i class="bi bi-pencil-square me-2"></i>Edit Hasil Akhir (${escapeHtml(h.NIM)})`;
      body.innerHTML = `
        <div class="mb-3"><label class="form-label fw-semibold">Judul Akhir</label><input class="form-control" name="judul_akhir" value="${escapeHtml(h.judul_akhir)}" required></div>
        <div class="mb-3"><label class="form-label fw-semibold">Abstrak</label><textarea class="form-control" rows="3" name="abstrak" required>${escapeHtml(h.abstrak)}</textarea></div>
        <div class="row g-2 mb-3">
          <div class="col-sm-4"><label class="form-label fw-semibold">Tanggal Selesai</label><input type="date" class="form-control" name="tanggal_selesai" value="${escapeHtml(h.tanggal_selesai)}" required></div>
          <div class="col-sm-4"><label class="form-label fw-semibold">Nilai Akhir (0–100)</label><input type="number" step="0.01" min="0" max="100" class="form-control" name="nilai_akhir" value="${escapeHtml(h.nilai_akhir)}" required></div>
          <div class="col-sm-4"><label class="form-label fw-semibold">Status</label>
            <select class="form-select" name="status_kelulusan">
              ${["Lulus", "Lulus dengan revisi", "Belum Lulus"].map((st) => `<option ${st === h.status_kelulusan ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="row g-2">
          <div class="col-sm-6"><label class="form-label fw-semibold">Path File PDF</label><input class="form-control" name="file_skripsi" value="${escapeHtml(h.file_skripsi)}" required></div>
          <div class="col-sm-6"><label class="form-label fw-semibold">Catatan Akhir</label><input class="form-control" name="catatan_akhir" value="${escapeHtml(h.catatan_akhir)}"></div>
        </div>`;
    }
    editModal.show();
  }

  // ======================== DELETE DENGAN INTEGRITAS RELASIONAL ========================
  function handleDelete(entity, id) {
    if (entity === "mhs") {
      const m = getMahasiswaByNim(id);
      const hasSkp = db.skripsi.some((s) => s.NIM === id);
      const hasHsl = db.hasil_skripsi.some((h) => h.NIM === id);
      if (hasSkp || hasHsl) {
        showToast(`Ditolak (ON DELETE RESTRICT): Mahasiswa ${m?.nama_mahasiswa || id} masih memiliki data ${hasSkp ? "SKRIPSI" : ""}${hasSkp && hasHsl ? " & " : ""}${hasHsl ? "HASIL_SKRIPSI" : ""}. Hapus relasi terlebih dahulu.`, "danger");
        return;
      }
      openConfirm("Hapus Mahasiswa", `Hapus data mahasiswa <strong>${escapeHtml(m?.nama_mahasiswa || id)}</strong> (${escapeHtml(id)})?`, "Hapus", () => {
        db.mahasiswa = db.mahasiswa.filter((x) => x.NIM !== id);
        saveDatabase(); renderAll(); showToast("Mahasiswa berhasil dihapus.", "warning");
      });
    } else if (entity === "dsn") {
      const d = getDosenByNidn(id);
      const c1 = db.pembimbing.filter((x) => x.NIDN === id).length;
      const c2 = db.bimbingan.filter((x) => x.NIDN === id).length;
      const c3 = db.penguji.filter((x) => x.NIDN === id).length;
      if (c1 || c2 || c3) {
        showToast(`Ditolak (ON DELETE RESTRICT): Dosen masih terikat pada ${c1} pembimbing, ${c2} bimbingan, dan ${c3} penguji.`, "danger");
        return;
      }
      openConfirm("Hapus Dosen", `Hapus data dosen <strong>${escapeHtml(d?.nama_dosen || id)}</strong>?`, "Hapus", () => {
        db.dosen = db.dosen.filter((x) => x.NIDN !== id);
        saveDatabase(); renderAll(); showToast("Dosen berhasil dihapus.", "warning");
      });
    } else if (entity === "skp") {
      const s = getSkripsiById(id);
      if (!s) return;
      const cPemb = db.pembimbing.filter((p) => p.id_skripsi === s.id_skripsi).length;
      const cBimb = db.bimbingan.filter((b) => b.id_skripsi === s.id_skripsi).length;
      const sdIds = db.sidang.filter((x) => x.id_skripsi === s.id_skripsi).map((x) => x.id_sidang);
      const cUji = db.penguji.filter((u) => sdIds.includes(u.id_sidang)).length;
      openConfirm(
        "Hapus Skripsi (ON DELETE CASCADE)",
        `<p>Menghapus skripsi <strong>#${s.id_skripsi} — ${escapeHtml(s.judul)}</strong> akan ikut menghapus data turunan berikut:</p>
         <ul class="mb-0 small"><li><strong>${cPemb}</strong> penugasan pembimbing</li><li><strong>${cBimb}</strong> sesi bimbingan</li><li><strong>${sdIds.length}</strong> jadwal sidang</li><li><strong>${cUji}</strong> penugasan penguji</li></ul>`,
        "Hapus Semua (Cascade)",
        () => {
          db.pembimbing = db.pembimbing.filter((p) => p.id_skripsi !== s.id_skripsi);
          db.bimbingan = db.bimbingan.filter((b) => b.id_skripsi !== s.id_skripsi);
          db.penguji = db.penguji.filter((u) => !sdIds.includes(u.id_sidang));
          db.sidang = db.sidang.filter((x) => x.id_skripsi !== s.id_skripsi);
          db.skripsi = db.skripsi.filter((x) => x.id_skripsi !== s.id_skripsi);
          saveDatabase(); renderAll(); showToast("Skripsi dan seluruh relasi turunannya telah dihapus.", "warning");
        }
      );
    } else if (entity === "bimb") {
      openConfirm("Hapus Sesi Bimbingan", `Hapus catatan sesi bimbingan <strong>#${escapeHtml(id)}</strong>?`, "Hapus", () => {
        db.bimbingan = db.bimbingan.filter((b) => b.id_bimbingan !== Number(id));
        saveDatabase(); renderAll(); showToast("Sesi bimbingan dihapus.", "warning");
      });
    } else if (entity === "sdg") {
      const sd = db.sidang.find((x) => x.id_sidang === Number(id));
      const cUji = db.penguji.filter((u) => u.id_sidang === Number(id)).length;
      openConfirm(
        "Hapus Jadwal Sidang (CASCADE)",
        `Hapus sidang <strong>#${escapeHtml(id)} (${escapeHtml(sd?.jenis_sidang || "")})</strong> beserta <strong>${cUji}</strong> penugasan penguji?`,
        "Hapus",
        () => {
          db.penguji = db.penguji.filter((u) => u.id_sidang !== Number(id));
          db.sidang = db.sidang.filter((x) => x.id_sidang !== Number(id));
          saveDatabase(); renderAll(); showToast("Jadwal sidang & penguji dihapus.", "warning");
        }
      );
    } else if (entity === "hsl") {
      openConfirm("Hapus Hasil Akhir Skripsi", `Hapus arsip hasil akhir mahasiswa NIM <strong>${escapeHtml(id)}</strong>?`, "Hapus", () => {
        db.hasil_skripsi = db.hasil_skripsi.filter((h) => h.NIM !== id);
        saveDatabase(); renderAll(); showToast("Arsip hasil akhir dihapus.", "warning");
      });
    }
  }

  function openTransaksiTab(tabId) {
    navigateTo("transaksi");
    const btn = document.getElementById(`${tabId}-btn`);
    if (btn) bootstrap.Tab.getOrCreateInstance(btn).show();
  }

  function openFormTab(tabId) {
    navigateTo("formulir");
    const btn = document.getElementById(`${tabId}-btn`);
    if (btn) bootstrap.Tab.getOrCreateInstance(btn).show();
  }

  // ======================== EVENT LISTENERS ========================
  document.addEventListener("DOMContentLoaded", () => {
    detailModal = new bootstrap.Modal(document.getElementById("detailModal"));
    editModal = new bootstrap.Modal(document.getElementById("editModal"));
    confirmModal = new bootstrap.Modal(document.getElementById("confirmModal"));

    // Aktifkan Tooltip Bootstrap
    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));

    // Set tanggal hari ini sebagai default input date
    const todayIso = new Date().toISOString().slice(0, 10);
    ["skpTanggal", "bimbTanggal", "sdgTanggal", "hslTanggal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.value) el.value = todayIso;
    });

    // Jam hidup di Beranda
    const tickClock = () => {
      const now = new Date();
      document.getElementById("liveClock").textContent = now.toLocaleString("id-ID", {
        weekday: "long", day: "2-digit", month: "long", year: "numeric",
        hour: "2-digit", minute: "2-digit"
      }) + " WIB";
    };
    tickClock();
    setInterval(tickClock, 30000);

    // Muat tema tersimpan
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(savedTheme);

    // Navigasi SPA
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo(el.dataset.nav);
      });
    });

    document.querySelectorAll("[data-goto-form]").forEach((el) => {
      el.addEventListener("click", () => openFormTab(el.dataset.gotoForm));
    });

    document.querySelectorAll("[data-goto-transaksi]").forEach((el) => {
      el.addEventListener("click", () => openTransaksiTab(el.dataset.gotoTransaksi));
    });

    document.getElementById("btnShortcutAddMhs").addEventListener("click", () => {
      openFormTab("tab-form-master");
      setTimeout(() => document.getElementById("mhsNim").focus(), 200);
    });

    // Collapse Sidebar Desktop
    document.getElementById("btnToggleSidebar").addEventListener("click", () => {
      document.getElementById("desktopSidebar").classList.toggle("collapsed");
      document.getElementById("mainWrapper").classList.toggle("expanded");
    });

    // Toggle Dark / Light Mode
    document.getElementById("btnThemeToggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "dark" : "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Konfirmasi Ok button
    document.getElementById("btnConfirmOk").addEventListener("click", () => {
      confirmModal.hide();
      if (typeof confirmCallback === "function") confirmCallback();
      confirmCallback = null;
    });

    // Reset Data ke Awal
    const triggerReset = () => openConfirm(
      "Reset Data ke Awal",
      `Kembalikan seluruh 8 tabel (<code>MAHASISWA</code> s.d. <code>HASIL_SKRIPSI</code>) ke <strong>data awal Proyek SBD Part 2</strong>? Semua perubahan di <code>localStorage</code> akan diganti.`,
      "Ya, Reset Data",
      () => {
        localStorage.removeItem(STORAGE_KEY);
        db = window.getInitialSimbsData();
        reportDateFilter = { start: "", end: "" };
        document.getElementById("repDateStart").value = "";
        document.getElementById("repDateEnd").value = "";
        renderAll();
        showToast("Seluruh data berhasil dikembalikan ke kondisi awal!", "success");
      }
    );
    document.getElementById("btnTopReset").addEventListener("click", triggerReset);
    document.getElementById("btnLaporanReset").addEventListener("click", triggerReset);

    // Toggle Table / Card View
    document.getElementById("btnMhsViewTable").addEventListener("click", () => {
      viewMode.mhs = "table";
      document.getElementById("mhsTableWrap").classList.remove("d-none");
      document.getElementById("mhsCardWrap").classList.add("d-none");
      document.getElementById("btnMhsViewTable").classList.add("active");
      document.getElementById("btnMhsViewCard").classList.remove("active");
    });
    document.getElementById("btnMhsViewCard").addEventListener("click", () => {
      viewMode.mhs = "card";
      document.getElementById("mhsTableWrap").classList.add("d-none");
      document.getElementById("mhsCardWrap").classList.remove("d-none");
      document.getElementById("btnMhsViewCard").classList.add("active");
      document.getElementById("btnMhsViewTable").classList.remove("active");
    });
    document.getElementById("btnDsnViewTable").addEventListener("click", () => {
      viewMode.dsn = "table";
      document.getElementById("dsnTableWrap").classList.remove("d-none");
      document.getElementById("dsnCardWrap").classList.add("d-none");
      document.getElementById("btnDsnViewTable").classList.add("active");
      document.getElementById("btnDsnViewCard").classList.remove("active");
    });
    document.getElementById("btnDsnViewCard").addEventListener("click", () => {
      viewMode.dsn = "card";
      document.getElementById("dsnTableWrap").classList.add("d-none");
      document.getElementById("dsnCardWrap").classList.remove("d-none");
      document.getElementById("btnDsnViewCard").classList.add("active");
      document.getElementById("btnDsnViewTable").classList.remove("active");
    });

    // Live Search & Filters
    document.getElementById("searchMhs").addEventListener("input", renderMahasiswa);
    document.getElementById("filterProdiMhs").addEventListener("change", renderMahasiswa);
    document.getElementById("searchDosen").addEventListener("input", renderDosen);
    ["searchSkripsi", "filterStatusSkripsi", "filterSkripsiStart", "filterSkripsiEnd"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderSkripsi);
      document.getElementById(id).addEventListener("change", renderSkripsi);
    });
    document.getElementById("btnResetFilterSkripsi").addEventListener("click", () => {
      ["searchSkripsi", "filterStatusSkripsi", "filterSkripsiStart", "filterSkripsiEnd"].forEach((id) => document.getElementById(id).value = "");
      renderSkripsi();
    });
    ["searchBimbingan", "filterStatusBimbingan", "filterBimbinganStart", "filterBimbinganEnd"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderBimbingan);
      document.getElementById(id).addEventListener("change", renderBimbingan);
    });
    document.getElementById("btnResetFilterBimbingan").addEventListener("click", () => {
      ["searchBimbingan", "filterStatusBimbingan", "filterBimbinganStart", "filterBimbinganEnd"].forEach((id) => document.getElementById(id).value = "");
      renderBimbingan();
    });
    ["searchSidang", "filterJenisSidang"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderSidang);
      document.getElementById(id).addEventListener("change", renderSidang);
    });

    // Sorting klik header kolom
    document.querySelectorAll("th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const tbl = th.dataset.sortTable;
        const col = th.dataset.sortCol;
        if (sortState[tbl].col === col) sortState[tbl].dir = sortState[tbl].dir === "asc" ? "desc" : "asc";
        else { sortState[tbl].col = col; sortState[tbl].dir = "asc"; }
        if (tbl === "mhs") renderMahasiswa();
        if (tbl === "dsn") renderDosen();
        if (tbl === "skripsi") renderSkripsi();
        if (tbl === "bimbingan") renderBimbingan();
        if (tbl === "sidang") renderSidang();
      });
    });

    // Filter BETWEEN Laporan
    document.getElementById("btnApplyReportDate").addEventListener("click", () => {
      reportDateFilter.start = document.getElementById("repDateStart").value;
      reportDateFilter.end = document.getElementById("repDateEnd").value;
      renderLaporan();
      showToast("Filter rentang tanggal laporan diterapkan.", "info");
    });
    document.getElementById("btnResetReportDate").addEventListener("click", () => {
      reportDateFilter = { start: "", end: "" };
      document.getElementById("repDateStart").value = "";
      document.getElementById("repDateEnd").value = "";
      renderLaporan();
    });

    // Print Laporan
    document.getElementById("btnPrintReport").addEventListener("click", () => {
      document.getElementById("printTimestamp").textContent = new Date().toLocaleString("id-ID");
      window.print();
    });

    // Export CSV Buttons
    document.getElementById("btnExportMhsCsv").addEventListener("click", () =>
      downloadCsv("data_mahasiswa_simbs.csv", ["NIM", "Nama", "Email", "No HP", "Program Studi"],
        db.mahasiswa.map((m) => [m.NIM, m.nama_mahasiswa, m.email, m.no_hp, m.program_studi])));
    document.getElementById("btnExportDsnCsv").addEventListener("click", () =>
      downloadCsv("data_dosen_simbs.csv", ["NIDN", "Nama Dosen", "Email"],
        db.dosen.map((d) => [d.NIDN, d.nama_dosen, d.email])));
    document.getElementById("btnExportSkripsiCsv").addEventListener("click", () =>
      downloadCsv("data_skripsi_simbs.csv", ["ID", "NIM", "Mahasiswa", "Judul", "Tgl Pengajuan", "Status", "Pembimbing 1", "Pembimbing 2"],
        db.skripsi.map((s) => {
          const { p1, p2 } = getPembimbingBySkripsi(s.id_skripsi);
          return [s.id_skripsi, s.NIM, getMahasiswaByNim(s.NIM)?.nama_mahasiswa || "", s.judul, s.tanggal_pengajuan, s.status,
            p1 ? (getDosenByNidn(p1.NIDN)?.nama_dosen || p1.NIDN) : "", p2 ? (getDosenByNidn(p2.NIDN)?.nama_dosen || p2.NIDN) : ""];
        })));
    document.getElementById("btnExportBimbinganCsv").addEventListener("click", () =>
      downloadCsv("riwayat_bimbingan_simbs.csv", ["ID", "ID Skripsi", "Mahasiswa", "Dosen", "Tanggal", "Topik", "Catatan", "Status"],
        db.bimbingan.map((b) => {
          const s = getSkripsiById(b.id_skripsi);
          return [b.id_bimbingan, b.id_skripsi, s ? (getMahasiswaByNim(s.NIM)?.nama_mahasiswa || "") : "",
            getDosenByNidn(b.NIDN)?.nama_dosen || b.NIDN, b.tanggal_bimbingan, b.topik, b.catatan, b.status];
        })));
    document.getElementById("btnExportSidangCsv").addEventListener("click", () =>
      downloadCsv("jadwal_sidang_simbs.csv", ["ID", "ID Skripsi", "Mahasiswa", "Jenis", "Tanggal", "Ruang", "Hasil", "Tim Penguji"],
        db.sidang.map((sd) => {
          const s = getSkripsiById(sd.id_skripsi);
          const u = db.penguji.filter((x) => x.id_sidang === sd.id_sidang).map((x) => `${x.peran_penguji}: ${getDosenByNidn(x.NIDN)?.nama_dosen || x.NIDN}`).join("; ");
          return [sd.id_sidang, sd.id_skripsi, s ? (getMahasiswaByNim(s.NIM)?.nama_mahasiswa || "") : "", sd.jenis_sidang, sd.tanggal_sidang, sd.ruang, sd.hasil, u];
        })));
    document.getElementById("btnExportHasilCsv").addEventListener("click", () =>
      downloadCsv("hasil_skripsi_simbs.csv", ["NIM", "Mahasiswa", "Judul Akhir", "Tanggal Selesai", "Nilai", "Grade", "Status", "File PDF"],
        db.hasil_skripsi.map((h) => [h.NIM, getMahasiswaByNim(h.NIM)?.nama_mahasiswa || "", h.judul_akhir, h.tanggal_selesai, h.nilai_akhir, getGradeInfo(h.nilai_akhir).grade, h.status_kelulusan, h.file_skripsi])));
    const exportRekapMhs = () => downloadCsv("rekap_bimbingan_mahasiswa.csv", ["NIM", "Nama Mahasiswa", "Total Sesi", "Selesai", "Revisi"],
      db.mahasiswa.map((m) => {
        const skp = db.skripsi.find((s) => s.NIM === m.NIM);
        const list = skp ? getFilteredBimbinganForReport().filter((b) => b.id_skripsi === skp.id_skripsi) : [];
        return [m.NIM, m.nama_mahasiswa, list.length, list.filter((b) => b.status === "Selesai").length, list.filter((b) => b.status === "Revisi").length];
      }));
    document.getElementById("btnExportRekapMhsCsv").addEventListener("click", exportRekapMhs);
    document.getElementById("btnExportAllCsv").addEventListener("click", exportRekapMhs);
    document.getElementById("btnExportRekapDsnCsv").addEventListener("click", () =>
      downloadCsv("rekap_beban_dosen.csv", ["NIDN", "Nama Dosen", "Skripsi Dibimbing", "Sesi Bimbingan", "Sidang Diuji"],
        db.dosen.map((d) => [d.NIDN, d.nama_dosen, db.pembimbing.filter((p) => p.NIDN === d.NIDN).length,
          getFilteredBimbinganForReport().filter((b) => b.NIDN === d.NIDN).length, db.penguji.filter((u) => u.NIDN === d.NIDN).length])));

    // Event Delegation untuk Tombol Aksi Tabel & Kartu
    document.body.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (action === "detail-mhs") showDetailMahasiswa(id);
      else if (action === "detail-dsn") showDetailDosen(id);
      else if (action === "detail-skp") showDetailSkripsi(id);
      else if (action === "detail-sdg") showDetailSidang(id);
      else if (action.startsWith("edit-")) openEditModal(action.slice(5), id);
      else if (action.startsWith("del-")) handleDelete(action.slice(4), id);
    });

    // Cascading Dropdown Bimbingan & Real-Time Grade Preview
    document.getElementById("bimbSkripsi").addEventListener("change", updateBimbinganDosenOptions);
    document.getElementById("hslNilai").addEventListener("input", updateGradePreview);
    document.getElementById("hslNim").addEventListener("change", (e) => {
      const nim = e.target.value;
      const pathInput = document.getElementById("hslFilePath");
      if (nim && !pathInput.value) pathInput.value = `/arsip/skripsi/${nim}.pdf`;
    });

    // Form Submit: Tambah Mahasiswa
    document.getElementById("formAddMahasiswa").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.checkValidity()) { form.classList.add("was-validated"); return; }
      const nim = document.getElementById("mhsNim").value.trim();
      if (db.mahasiswa.some((m) => m.NIM === nim)) {
        showToast(`NIM ${nim} sudah terdaftar (melanggar PRIMARY KEY)!`, "danger"); return;
      }
      db.mahasiswa.push({
        NIM: nim,
        nama_mahasiswa: document.getElementById("mhsNama").value.trim(),
        email: document.getElementById("mhsEmail").value.trim(),
        no_hp: document.getElementById("mhsHp").value.trim(),
        program_studi: document.getElementById("mhsProdi").value
      });
      saveDatabase(); form.reset(); form.classList.remove("was-validated"); renderAll();
      showToast(`Mahasiswa ${nim} berhasil ditambahkan!`, "success");
    });

    // Form Submit: Tambah Dosen
    document.getElementById("formAddDosen").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.checkValidity()) { form.classList.add("was-validated"); return; }
      const nidn = document.getElementById("dsnNidn").value.trim();
      if (db.dosen.some((d) => d.NIDN === nidn)) {
        showToast(`NIDN ${nidn} sudah terdaftar (melanggar PRIMARY KEY)!`, "danger"); return;
      }
      db.dosen.push({
        NIDN: nidn,
        nama_dosen: document.getElementById("dsnNama").value.trim(),
        email: document.getElementById("dsnEmail").value.trim()
      });
      saveDatabase(); form.reset(); form.classList.remove("was-validated"); renderAll();
      showToast(`Dosen ${nidn} berhasil ditambahkan!`, "success");
    });

    // Form Submit: Ajukan Skripsi Baru
    document.getElementById("formAddSkripsi").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.checkValidity()) { form.classList.add("was-validated"); return; }
      const nim = document.getElementById("skpNim").value;
      const p1 = document.getElementById("skpPemb1").value;
      const p2 = document.getElementById("skpPemb2").value;
      if (!nim) { showToast("Tidak ada mahasiswa yang belum memiliki skripsi.", "warning"); return; }
      if (db.skripsi.some((s) => s.NIM === nim)) { showToast("Mahasiswa ini sudah memiliki skripsi (UNIQUE NIM).", "danger"); return; }
      if (p1 && p2 && p1 === p2) { showToast("Pembimbing 1 dan Pembimbing 2 harus dosen yang berbeda!", "danger"); return; }
      const newSkpId = nextId(db.skripsi, "id_skripsi");
      db.skripsi.push({
        id_skripsi: newSkpId,
        NIM: nim,
        judul: document.getElementById("skpJudul").value.trim(),
        tanggal_pengajuan: document.getElementById("skpTanggal").value,
        status: document.getElementById("skpStatus").value
      });
      if (p1) db.pembimbing.push({ id_pembimbing: nextId(db.pembimbing, "id_pembimbing"), id_skripsi: newSkpId, NIDN: p1, jenis_pembimbing: "Pembimbing 1" });
      if (p2) db.pembimbing.push({ id_pembimbing: nextId(db.pembimbing, "id_pembimbing"), id_skripsi: newSkpId, NIDN: p2, jenis_pembimbing: "Pembimbing 2" });
      saveDatabase(); form.reset(); document.getElementById("skpTanggal").value = todayIso; form.classList.remove("was-validated");
      renderAll(); showToast(`Skripsi #${newSkpId} berhasil diajukan!`, "success");
    });

    // Form Submit: Catat Sesi Bimbingan
    document.getElementById("formAddBimbingan").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      const idSkp = Number(document.getElementById("bimbSkripsi").value);
      const nidn = document.getElementById("bimbDosen").value;
      if (!nidn) { showToast("Tetapkan pembimbing untuk skripsi ini terlebih dahulu.", "danger"); return; }
      if (!form.checkValidity()) { form.classList.add("was-validated"); return; }
      const newId = nextId(db.bimbingan, "id_bimbingan");
      db.bimbingan.push({
        id_bimbingan: newId,
        id_skripsi: idSkp,
        NIDN: nidn,
        tanggal_bimbingan: document.getElementById("bimbTanggal").value,
        topik: document.getElementById("bimbTopik").value.trim(),
        catatan: document.getElementById("bimbCatatan").value.trim(),
        status: document.getElementById("bimbStatus").value
      });
      saveDatabase(); form.reset(); document.getElementById("bimbTanggal").value = todayIso; form.classList.remove("was-validated");
      renderAll(); showToast(`Sesi bimbingan #${newId} berhasil dicatat!`, "success");
    });

    // Form Submit: Jadwalkan Sidang & Penguji
    document.getElementById("formAddSidang").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.checkValidity()) { form.classList.add("was-validated"); return; }
      const roles = [
        { peran: "Ketua Penguji", nidn: document.getElementById("sdgKetua").value },
        { peran: "Penguji 1", nidn: document.getElementById("sdgP1").value },
        { peran: "Penguji 2", nidn: document.getElementById("sdgP2").value }
      ].filter((r) => r.nidn);
      const uniqueNidn = new Set(roles.map((r) => r.nidn));
      if (uniqueNidn.size !== roles.length) {
        showToast("Setiap dosen penguji harus unik dalam 1 sidang (UNIQUE id_sidang + NIDN)!", "danger"); return;
      }
      const newSdgId = nextId(db.sidang, "id_sidang");
      db.sidang.push({
        id_sidang: newSdgId,
        id_skripsi: Number(document.getElementById("sdgSkripsi").value),
        jenis_sidang: document.getElementById("sdgJenis").value,
        tanggal_sidang: document.getElementById("sdgTanggal").value,
        ruang: document.getElementById("sdgRuang").value.trim(),
        hasil: document.getElementById("sdgHasil").value
      });
      roles.forEach((r) => {
        db.penguji.push({ id_penguji: nextId(db.penguji, "id_penguji"), id_sidang: newSdgId, NIDN: r.nidn, peran_penguji: r.peran });
      });
      saveDatabase(); form.reset(); document.getElementById("sdgTanggal").value = todayIso; form.classList.remove("was-validated");
      renderAll(); showToast(`Jadwal sidang #${newSdgId} berhasil disimpan!`, "success");
    });

    // Form Submit: Hasil Akhir Skripsi
    document.getElementById("formAddHasil").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      const nilai = Number(document.getElementById("hslNilai").value);
      const filePath = document.getElementById("hslFilePath").value.trim();
      if (!form.checkValidity() || Number.isNaN(nilai) || nilai < 0 || nilai > 100) {
        form.classList.add("was-validated");
        showToast("Pastikan seluruh kolom terisi dan nilai berada di antara 0–100.", "danger"); return;
      }
      if (!filePath.toLowerCase().endsWith(".pdf")) {
        showToast("Path berkas arsip harus berakhiran .pdf!", "danger"); return;
      }
      const nim = document.getElementById("hslNim").value;
      if (db.hasil_skripsi.some((h) => h.NIM === nim)) {
        showToast("Mahasiswa ini sudah memiliki hasil akhir skripsi (PK NIM).", "danger"); return;
      }
      db.hasil_skripsi.push({
        NIM: nim,
        judul_akhir: document.getElementById("hslJudulAkhir").value.trim(),
        abstrak: document.getElementById("hslAbstrak").value.trim(),
        tanggal_selesai: document.getElementById("hslTanggal").value,
        nilai_akhir: Number(nilai.toFixed(2)),
        status_kelulusan: document.getElementById("hslStatus").value,
        file_skripsi: filePath,
        catatan_akhir: document.getElementById("hslCatatan").value.trim()
      });
      // Sinkron status skripsi jadi Selesai jika status kelulusan Lulus
      if (document.getElementById("hslStatus").value === "Lulus") {
        const skp = db.skripsi.find((s) => s.NIM === nim);
        if (skp) skp.status = "Selesai";
      }
      saveDatabase(); form.reset(); document.getElementById("hslTanggal").value = todayIso; form.classList.remove("was-validated");
      updateGradePreview(); renderAll();
      showToast(`Hasil akhir (${getGradeInfo(nilai).grade}) berhasil disimpan!`, "success");
    });

    // Submit Edit Modal Universal
    document.getElementById("editModalForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!currentEditContext) return;
      const fd = new FormData(e.target);
      const { entity, id } = currentEditContext;
      if (entity === "mhs") {
        const m = getMahasiswaByNim(id);
        m.nama_mahasiswa = String(fd.get("nama_mahasiswa")).trim();
        m.email = String(fd.get("email")).trim();
        m.no_hp = String(fd.get("no_hp")).trim();
        m.program_studi = String(fd.get("program_studi"));
      } else if (entity === "dsn") {
        const d = getDosenByNidn(id);
        d.nama_dosen = String(fd.get("nama_dosen")).trim();
        d.email = String(fd.get("email")).trim();
      } else if (entity === "skp") {
        const s = getSkripsiById(id);
        s.judul = String(fd.get("judul")).trim();
        s.tanggal_pengajuan = String(fd.get("tanggal_pengajuan"));
        s.status = String(fd.get("status"));
      } else if (entity === "bimb") {
        const b = db.bimbingan.find((x) => x.id_bimbingan === Number(id));
        b.tanggal_bimbingan = String(fd.get("tanggal_bimbingan"));
        b.status = String(fd.get("status"));
        b.topik = String(fd.get("topik")).trim();
        b.catatan = String(fd.get("catatan")).trim();
      } else if (entity === "sdg") {
        const sd = db.sidang.find((x) => x.id_sidang === Number(id));
        sd.jenis_sidang = String(fd.get("jenis_sidang"));
        sd.tanggal_sidang = String(fd.get("tanggal_sidang"));
        sd.ruang = String(fd.get("ruang")).trim();
        sd.hasil = String(fd.get("hasil"));
      } else if (entity === "hsl") {
        const nilai = Number(fd.get("nilai_akhir"));
        const filePdf = String(fd.get("file_skripsi")).trim();
        if (Number.isNaN(nilai) || nilai < 0 || nilai > 100) {
          showToast("Nilai akhir wajib antara 0 sampai 100.", "danger"); return;
        }
        if (!filePdf.toLowerCase().endsWith(".pdf")) {
          showToast("Path berkas arsip wajib berakhiran .pdf!", "danger"); return;
        }
        const h = db.hasil_skripsi.find((x) => x.NIM === id);
        h.judul_akhir = String(fd.get("judul_akhir")).trim();
        h.abstrak = String(fd.get("abstrak")).trim();
        h.tanggal_selesai = String(fd.get("tanggal_selesai"));
        h.nilai_akhir = Number(nilai.toFixed(2));
        h.status_kelulusan = String(fd.get("status_kelulusan"));
        h.file_skripsi = filePdf;
        h.catatan_akhir = String(fd.get("catatan_akhir")).trim();
      }
      saveDatabase(); editModal.hide(); renderAll();
      showToast("Perubahan data berhasil disimpan!", "success");
    });

    // Render awal seluruh halaman
    renderAll();
  });
})();

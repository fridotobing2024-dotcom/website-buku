'use strict';
/* ===== Konstanta & util ===== */
const FINE = 2000, MAX_LOAN = 3;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = n => 'Rp ' + n.toLocaleString('id-ID');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const fmtDate = s => s ? new Date(s + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';
const tbl = (cols, rows, empty) => rows.length ? `<div class="tw"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<p class="empty">${empty}</p>`;
const fillSel = (el, html) => { const v = el.value; el.innerHTML = html; if ([...el.options].some(o => o.value === v)) el.value = v; };

/* ===== Data awal (hanya di memori) ===== */
const SRC = [
  ['Arsitektur Enterprise dan TOGAF', 'Rahmat Hidayat', 'Sistem Informasi', 5], ['Rekayasa Perangkat Lunak', 'Sri Wahyuni', 'Perangkat Lunak', 6],
  ['Basis Data PostgreSQL', 'Dimas Aryanto', 'Basis Data', 4], ['Jaringan Komputer', 'Andi Pranata', 'Jaringan', 5],
  ['Kecerdasan Buatan: Pendekatan Modern', 'Lestari Putri', 'Kecerdasan Buatan', 4], ['Analisis dan Perancangan Sistem', 'Budi Santoso', 'Sistem Informasi', 5],
  ['Keamanan Informasi', 'Hendra Kusuma', 'Jaringan', 2], ['Pemrograman Web Modern', 'Nadia Ramadhani', 'Perangkat Lunak', 6],
  ['Struktur Data dan Algoritma', 'Teguh Wibowo', 'Perangkat Lunak', 5], ['Data Mining dan Machine Learning', 'Maya Anggraini', 'Kecerdasan Buatan', 3],
  ['Manajemen Proyek Teknologi Informasi', 'Fauzi Rahman', 'Sistem Informasi', 4], ['Interaksi Manusia dan Komputer', 'Yuni Astuti', 'Perangkat Lunak', 3],
  ['Sistem Operasi', 'Eko Prasetyo', 'Jaringan', 4], ['Komputasi Awan dan Virtualisasi', 'Ridwan Hakim', 'Jaringan', 3],
  ['Statistika untuk Informatika', 'Linda Marlina', 'Umum', 6], ['Etika Profesi dan Hukum Teknologi Informasi', 'Anita Sari', 'Umum', 4]
];
const books = SRC.map((b, i) => ({ id: i + 1, code: 'BK-' + String(i + 1).padStart(3, '0'), isbn: '978-602-1001-' + String(i + 1).padStart(2, '0') + '-' + (i % 10), title: b[0], author: b[1], cat: b[2], total: b[3], stock: b[3], res: 0 }));
const students = [
  { nim: '2210001', name: 'Aulia Rahma', prodi: 'Teknik Informatika' }, { nim: '2210002', name: 'Bima Pratama', prodi: 'Sistem Informasi' },
  { nim: '2210003', name: 'Citra Dewi', prodi: 'Teknik Informatika' }, { nim: '2210004', name: 'Dimas Saputra', prodi: 'Sistem Informasi' },
  { nim: '2210005', name: 'Eka Putri', prodi: 'Teknik Informatika' }, { nim: '2210006', name: 'Fajar Nugroho', prodi: 'Sistem Informasi' }
];
const t0 = today();
let loanSeq = 0, seq = 0, me = null, lrole = 'student';
const mk = (n, b, f, d, r) => ({ id: ++loanSeq, nim: n, bookId: b, from: addDays(t0, f), due: addDays(t0, d), returned: r == null ? null : addDays(t0, r), paid: 0, ext: false, purpose: 'Tugas kuliah', phone: '' });
const loans = [mk('2210002', 3, -12, -5, null), mk('2210003', 4, -2, 5, null), mk('2210003', 7, -5, 2, null), mk('2210004', 2, -20, -13, -10),
  mk('2210005', 1, -15, -8, -9), mk('2210001', 5, -30, -23, -23), mk('2210006', 8, -3, 4, null), mk('2210005', 5, -1, 6, null),
  mk('2210006', 9, -10, -3, -4), mk('2210001', 11, -9, -2, -3), mk('2210002', 1, -25, -18, -18), mk('2210005', 8, -14, -7, -8)];
loans.filter(l => !l.returned).forEach(l => books.find(b => b.id === l.bookId).stock--);
const resv = [], logs = [];

/* ===== Helper domain ===== */
const bookOf = id => books.find(b => b.id === id);
const stuOf = n => students.find(s => s.nim === String(n).trim());
const activeLoans = n => loans.filter(l => l.nim === n && !l.returned);
const lateDays = l => Math.max(0, dayDiff(l.due, l.returned || today()));
const loanFine = l => lateDays(l) * FINE;
const owed = l => Math.max(0, loanFine(l) - l.paid);
const totalOwed = n => loans.filter(l => l.nim === n).reduce((a, l) => a + owed(l), 0);
const status = b => b.stock > 0 ? ['Tersedia', 'ok'] : b.res > 0 ? ['Direservasi', 'res'] : ['Stok Habis', 'out'];

/* ===== Log arsitektur 4 layer ===== */
const LAYERS = {
  data: { name: 'Data Layer', cls: 'l-data', tech: 'PostgreSQL: katalog, anggota, transaksi' },
  app: { name: 'Application Layer', cls: 'l-app', tech: 'Web OPAC, modul sirkulasi, aturan denda' },
  int: { name: 'Integration Layer', cls: 'l-int', tech: 'API Gateway ke SIAKAD dan QRIS' },
  tech: { name: 'Technology Layer', cls: 'l-tech', tech: 'Redis cache, web server, container' }
};
function log(layer, msg) { logs.unshift({ layer, msg, t: new Date().toLocaleTimeString('id-ID') }); if (logs.length > 150) logs.pop(); renderLog(); }
function renderLog() {
  $('#log').innerHTML = logs.map(e => `<div><time>${e.t}</time><span class="t t-${e.layer}" title="${LAYERS[e.layer].name}"></span>${esc(e.msg)}</div>`).join('');
  $('#logCount').textContent = `(${logs.length} entri)`;
  $('#layers').innerHTML = Object.entries(LAYERS).map(([k, v]) => `<div class="layer ${v.cls}"><h3>${v.name}</h3><p>${v.tech}</p><div class="n">${logs.filter(e => e.layer === k).length}</div><p>permintaan tercatat</p></div>`).join('');
}
const cacheSync = () => log('tech', '[Redis Cache] UPDATE opac_catalog_stock -> Synced');

/* ===== SIAKAD ===== */
function siakad(n) {
  const s = stuOf(n);
  if (!s) { log('int', `[API Gateway] GET /siakad/v1/student-status?nim=${n} -> 404 Not Found (NIM tidak terdaftar)`); return { ok: false, s: null, msg: 'Ditolak: NIM tidak terdaftar di SIAKAD' }; }
  const debt = totalOwed(s.nim), cnt = activeLoans(s.nim).length;
  if (debt > 0) { log('int', `[API Gateway] GET /siakad/v1/student-status?nim=${s.nim} -> 403 Forbidden (Tunggakan ${rp(debt)})`); return { ok: false, s, debt, cnt, msg: `Ditolak: Memiliki Tunggakan Denda ${rp(debt)}` }; }
  if (cnt >= MAX_LOAN) { log('int', `[API Gateway] GET /siakad/v1/student-status?nim=${s.nim} -> 200 OK (Kuota ${MAX_LOAN} buku penuh)`); return { ok: false, s, debt, cnt, msg: `Ditolak: kuota pinjam ${MAX_LOAN} buku sudah terpakai` }; }
  log('int', `[API Gateway] GET /siakad/v1/student-status?nim=${s.nim} -> 200 OK (Mahasiswa Aktif)`);
  return { ok: true, s, debt, cnt, msg: 'Status: Mahasiswa Aktif - Bebas Tunggakan' };
}
function showSiakad(r) {
  $('#siakadCard').innerHTML = `<div class="sk ${r.ok ? '' : 'bad'}"><b>${esc(r.msg)}</b>` + (r.s ? `<span>${esc(r.s.name)}, ${esc(r.s.nim)}, ${esc(r.s.prodi)}<br>Pinjaman aktif: ${r.cnt} buku. Denda berjalan: ${rp(r.debt)}</span>` : '<span>Periksa kembali NIM yang dimasukkan.</span>') + '</div>';
}

/* ===== UI umum ===== */
function toast(m, err) { const t = $('#toast'); t.textContent = m; t.className = 'show' + (err ? ' err' : ''); clearTimeout(toast.h); toast.h = setTimeout(() => t.className = '', 3000); }
function modal(html, raw) { $('#modalBody').innerHTML = html + (raw ? '' : '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn ghost" data-close>Tutup</button></div>'); if (!$('#modal').open) $('#modal').showModal(); }
function setMsg(el, text, ok) { el.hidden = false; el.className = 'msg ' + (ok ? 'ok' : 'err'); el.textContent = text; }
function qr(text) {
  let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h = h || 1;
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  const N = 25, fin = (x, y) => { for (const [ox, oy] of [[0, 0], [N - 7, 0], [0, N - 7]]) { if (x >= ox - 1 && x <= ox + 7 && y >= oy - 1 && y <= oy + 7) { const lx = x - ox, ly = y - oy; if (lx < 0 || ly < 0 || lx > 6 || ly > 6) return 0; return (lx % 6 === 0 || ly % 6 === 0 || (lx > 1 && lx < 5 && ly > 1 && ly < 5)) ? 1 : 0; } } return null; };
  let r = ''; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const f = fin(x, y); if (f === 1 || (f === null && rnd() > .5)) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  return `<svg viewBox="0 0 ${N} ${N}" fill="#1B4F72" shape-rendering="crispEdges" role="img" aria-label="Kode QR simulasi">${r}</svg>`;
}

/* ===== Login & navigasi ===== */
const NAV = {
  student: [['catalog', 'Katalog'], ['loans', 'Pinjaman dan denda'], ['clear', 'Bebas pustaka']],
  admin: [['dash', 'Ringkasan'], ['circ', 'Sirkulasi'], ['students', 'Data mahasiswa'], ['books', 'Data buku'], ['loans', 'Riwayat peminjaman'], ['monitor', 'Monitor integrasi']]
};
function setLoginRole(r) {
  lrole = r;
  $$('#ltabs button').forEach(b => b.classList.toggle('on', b.dataset.lrole === r));
  $('#fStudent').hidden = r !== 'student'; $('#fAdmin').hidden = r !== 'admin';
}
function autofill() { const s = stuOf($('#lNim').value); if (s) { $('#lName').value = s.name; $('#lProdi').value = s.prodi; } }
function doLogin() {
  if (lrole === 'student') {
    const n = $('#lNim').value.trim(); let s = stuOf(n);
    if (!n) return toast('Isi NIM terlebih dahulu', true);
    if (!s) {
      const name = $('#lName').value.trim(); if (!name) return toast('NIM baru: isi nama lengkap', true);
      s = { nim: n, name, prodi: $('#lProdi').value.trim() || '-' }; students.push(s);
      log('int', `[SIAKAD Sync] POST /siakad/v1/students (NIM ${n}) -> 201 Created (mahasiswa baru)`);
    }
    me = { role: 'student', nim: s.nim, name: s.name };
    log('int', `[API Gateway] POST /auth/v1/login (mahasiswa ${s.nim}) -> 200 OK (SSO SIAKAD)`);
    $('#userChip').textContent = `${s.name} (${s.nim})`; $('#roleLabel').textContent = 'Portal Mahasiswa (Web OPAC)';
  } else {
    const u = $('#lUser').value.trim() || 'Pustakawan';
    me = { role: 'admin', name: u };
    log('app', `[Auth Service] POST /auth/v1/login (admin ${u}) -> 200 OK`);
    $('#userChip').textContent = `${u}, Admin`; $('#roleLabel').textContent = 'Konter Sirkulasi Pustakawan';
  }
  $('#login').hidden = true; $('#app').hidden = false;
  $('.logpanel').open = me.role === 'admin';
  $('#nav').innerHTML = NAV[me.role].map(([k, t]) => `<button data-nav="${k}">${t}</button>`).join('');
  $('#clearOut').innerHTML = ''; setTab(NAV[me.role][0][0]); window.scrollTo(0, 0);
}
function logout() { log('app', `[Auth Service] POST /auth/v1/logout (${me.name}) -> 200 OK`); me = null; $('#app').hidden = true; $('#login').hidden = false; $('#lPass').value = ''; }
function setTab(t) {
  me.tab = t;
  $$('.panel').forEach(p => p.hidden = p.id !== `p-${me.role}-${t}`);
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.nav === t));
  renderAll();
}
function renderAll() {
  if (!me) return; renderLog();
  $('#nimList').innerHTML = students.map(s => `<option value="${s.nim}">${esc(s.name)}</option>`).join('');
  if (me.role === 'student') { renderCats(); renderCatalog(); renderLoans(); } else { renderDash(); renderCirc(); renderStudents(); renderBooks(); renderAllLoans(); }
}

/* ===== Mahasiswa ===== */
function renderCats() {
  const cats = [...new Set(books.map(b => b.cat))], cur = $('#cat').value;
  $('#cat').innerHTML = '<option value="">Semua kategori</option>' + cats.map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('#catList').innerHTML = cats.map(c => `<option value="${esc(c)}">`).join('');
}
function renderCatalog() {
  const q = $('#q').value.toLowerCase().trim(), c = $('#cat').value;
  const list = books.filter(b => (!c || b.cat === c) && (b.title + b.author + b.isbn).toLowerCase().includes(q));
  $('#catalog').innerHTML = list.map(b => { const [st, cls] = status(b);
    const cv = [...new Set(books.map(x => x.cat))].indexOf(b.cat) % 6;
    return `<article class="card book"><span class="pill ${cls}">${st}</span><div class="cover cv${cv}"><span>${esc(b.cat)}</span><b>${esc(b.title.charAt(0))}</b></div><h3>${esc(b.title)}</h3><small>${esc(b.author)}<br>ISBN ${esc(b.isbn)}<br>${esc(b.cat)}</small>
    <div class="foot"><small>Stok ${b.stock} dari ${b.total}</small><button class="btn sm" data-act="req" data-id="${b.id}" ${b.stock < 1 ? 'disabled' : ''}>${b.stock < 1 ? 'Tidak tersedia' : 'Ajukan pinjam'}</button></div></article>`; }).join('')
    || '<p class="empty">Tidak ada buku yang cocok. Ubah kata kunci atau pilih Semua kategori.</p>';
}
function renderLoans() {
  const s = stuOf(me.nim), debt = totalOwed(s.nim), act = activeLoans(s.nim).length;
  $('#profile').innerHTML = `<div class="profile"><div><h2>${esc(s.name)}</h2><small>NIM ${s.nim}, ${esc(s.prodi)}</small></div>
    <div><span class="pill ${debt ? 'out' : 'ok'}">${debt ? 'Tertahan: ada denda' : 'Mahasiswa aktif'}</span><small>Pinjaman aktif ${act} dari ${MAX_LOAN}</small></div></div>`;
  const mine = loans.filter(l => l.nim === s.nim && (!l.returned || owed(l) > 0));
  $('#loans').innerHTML = tbl(['Judul', 'Dipinjam', 'Tenggat', 'Status', 'Denda', ''], mine.map(l => { const late = lateDays(l), o = owed(l);
    const st = l.returned ? `<span class="late">Kembali terlambat ${late} hari</span>` : late ? `<span class="late">Terlambat ${late} hari</span>` : `<span class="good">Sisa ${dayDiff(today(), l.due)} hari</span>`;
    const ext = !l.returned && !late && !l.ext ? `<button class="btn sm ghost" data-act="ext" data-id="${l.id}">Perpanjang 7 hari</button>` : '';
    return `<tr><td>${esc(bookOf(l.bookId).title)}</td><td>${fmtDate(l.from)}</td><td>${fmtDate(l.due)}</td><td>${st}</td><td>${o ? `<span class="late">${rp(o)}</span>` : rp(0)}</td><td>${ext}</td></tr>`; }),
    'Belum ada pinjaman. Buka tab Katalog dan ajukan peminjaman.');
  $('#myResv').innerHTML = resv.filter(r => r.nim === s.nim).map(r => `<p><span class="code">${r.code}</span> ${esc(bookOf(r.bookId).title)}, ambil ${fmtDate(r.start)} untuk ${r.days} hari
    <button class="btn sm ghost" data-act="showqr" data-code="${r.code}">Lihat QR</button></p>`).join('') || '<p class="empty">Tidak ada pengajuan yang menunggu.</p>';
  $('#fineBox').innerHTML = `<div class="fines"><div><h2>Total denda</h2><strong class="${debt ? 'late' : 'good'}">${rp(debt)}</strong><div class="hint">Tarif ${rp(FINE)} per hari keterlambatan</div></div>
    <button class="btn warn" data-act="pay" ${debt ? '' : 'disabled'}>Bayar denda via QRIS</button></div>`;
}
function openReq(id) {
  const s = stuOf(me.nim), av = books.filter(b => b.stock > 0);
  if (!av.length) return toast('Semua buku sedang tidak tersedia', true);
  modal(`<form id="reqForm"><h2>Formulir peminjaman</h2>
    <label>Nama<input value="${esc(s.name)}" readonly></label>
    <div class="two"><label>NIM<input value="${s.nim}" readonly></label><label>Program studi<input value="${esc(s.prodi)}" readonly></label></div>
    <label>Judul buku<select id="qBook">${av.map(b => `<option value="${b.id}" ${b.id === id ? 'selected' : ''}>${esc(b.title)} (stok ${b.stock})</option>`).join('')}</select></label>
    <div class="two"><label>Tanggal ambil<input id="qStart" type="date" value="${today()}" min="${today()}" max="${addDays(today(), 3)}" required></label>
    <label>Lama pinjam<select id="qDays"><option value="3">3 hari</option><option value="7" selected>7 hari</option><option value="14">14 hari</option></select></label></div>
    <p class="hint" id="qDue"></p>
    <label>Keperluan<select id="qPurpose"><option>Tugas kuliah</option><option>Skripsi atau tugas akhir</option><option>Referensi praktikum</option><option>Bacaan pribadi</option></select></label>
    <label>Nomor HP<input id="qPhone" inputmode="tel" placeholder="08xxxxxxxxxx"></label>
    <div class="row"><button class="btn" type="submit">Kirim pengajuan</button><button type="button" class="btn ghost" data-close>Batal</button></div></form>`, true);
  updateDue();
}
function updateDue() { const st = $('#qStart'), d = $('#qDays'); if (st && d) $('#qDue').textContent = `Tenggat pengembalian: ${fmtDate(addDays(st.value || today(), +d.value))}. Denda ${rp(FINE)} per hari jika terlambat.`; }
function submitReq() {
  const id = +$('#qBook').value, b = bookOf(id), start = $('#qStart').value || today(), days = +$('#qDays').value;
  const sk = siakad(me.nim);
  if (!sk.ok) { $('#modal').close(); return toast(sk.msg, true); }
  if (b.stock < 1) return toast('Stok buku ini baru saja habis', true);
  if (resv.some(r => r.nim === me.nim && r.bookId === id)) return toast('Anda sudah mengajukan buku ini', true);
  b.stock--; b.res++;
  const r = { code: 'RSV-' + String(++seq).padStart(4, '0'), nim: me.nim, bookId: id, start, days, purpose: $('#qPurpose').value, phone: $('#qPhone').value.trim() };
  resv.push(r);
  log('app', `[Web OPAC] POST /opac/v1/reservations (${r.code}) -> 201 Created`);
  log('data', `[PostgreSQL] INSERT reservations ${r.code}, UPDATE books SET stock=${b.stock} -> OK`);
  cacheSync(); log('app', `[Antrean Konter] ${r.code} masuk antrean pustakawan`);
  showQR(r); renderAll();
}
function showQR(r) {
  modal(`<div class="qrbox"><h2>Pengajuan terkirim</h2>${qr(r.code)}<div class="code">${r.code}</div>
    <p><b>${esc(bookOf(r.bookId).title)}</b><br>Ambil ${fmtDate(r.start)}, tenggat ${fmtDate(addDays(r.start, r.days))}<br>Tunjukkan kode ini ke pustakawan di konter.</p></div>`);
}
function extend(id) {
  const l = loans.find(x => x.id === id);
  if (!l || l.ext || l.returned || lateDays(l)) return toast('Perpanjangan tidak tersedia', true);
  l.due = addDays(l.due, 7); l.ext = true;
  log('app', `[Modul Sirkulasi] PATCH /circulation/v1/loans/${l.id}/extend -> 200 OK (tenggat ${l.due})`);
  log('data', `[PostgreSQL] UPDATE loans SET due_date='${l.due}' WHERE id=${l.id} -> OK`);
  toast('Peminjaman diperpanjang 7 hari'); renderAll();
}
function pay() {
  const d = totalOwed(me.nim);
  modal(`<div class="qrbox"><h2>Bayar denda via QRIS</h2>${qr('QRIS-' + me.nim + '-' + d)}<strong style="font-size:1.4rem">${rp(d)}</strong>
    <p>Pada demo ini, tekan tombol konfirmasi untuk mensimulasikan pembayaran berhasil.</p><button class="btn" data-act="confirmpay">Konfirmasi lunas</button></div>`);
}
function confirmPay() {
  const d = totalOwed(me.nim); loans.filter(l => l.nim === me.nim).forEach(l => l.paid = loanFine(l));
  log('int', `[Payment Gateway] POST /qris/fine-settlement (NIM ${me.nim}, ${rp(d)}) -> PAID`);
  log('data', `[PostgreSQL] UPDATE fines SET status='PAID' WHERE nim='${me.nim}' -> OK`);
  log('int', `[API Gateway] PATCH /siakad/v1/student-status?nim=${me.nim} -> 200 OK (Tunggakan dihapus)`);
  $('#modal').close(); toast('Pembayaran berhasil. Denda lunas.'); renderAll();
}
function checkClearance() {
  const s = stuOf(me.nim), act = activeLoans(s.nim).length, debt = totalOwed(s.nim);
  log('app', `[e-Clearance] Memeriksa syarat bebas pustaka NIM ${s.nim}`);
  if (act || debt) {
    log('int', `[SIAKAD Sync] POST /yudisium/bebas-pustaka?nim=${s.nim} -> 409 Conflict (Belum memenuhi syarat)`);
    const why = [act ? `${act} buku belum dikembalikan` : '', debt ? `denda ${rp(debt)} belum lunas` : ''].filter(Boolean).join(' dan ');
    $('#clearOut').innerHTML = `<div class="msg err">Belum memenuhi syarat: ${why}. Selesaikan dulu di tab Pinjaman dan denda.</div>`; return;
  }
  const code = `BP-${s.nim}-${today().replace(/-/g, '')}`;
  log('int', `[SIAKAD Sync] POST /yudisium/bebas-pustaka?nim=${s.nim} -> 200 OK (Verified)`);
  $('#clearOut').innerHTML = `<div class="letter"><div class="head"><h3>Surat Keterangan Bebas Pustaka</h3><div>Perpustakaan Universitas, Nomor ${code}</div></div>
    <p>Pustakawan menerangkan bahwa mahasiswa berikut:</p><p><b>${esc(s.name)}</b><br>NIM ${s.nim}, Program Studi ${esc(s.prodi)}</p>
    <p>tidak memiliki pinjaman buku yang belum kembali dan tidak memiliki tunggakan denda. Surat ini dapat dipakai sebagai syarat wisuda dan yudisium.</p>
    <div class="sign"><div>Diterbitkan ${fmtDate(today())}<br>Terverifikasi SIAKAD<div class="code">${code}</div></div>${qr(code)}</div></div>
    <button class="btn alt" onclick="window.print()">Cetak surat</button>`;
}

/* ===== Admin: sirkulasi ===== */
function makeLoan(n, id, start, days, o = {}) {
  const sk = siakad(n); if (!sk.ok) return { ok: false, msg: sk.msg, sk };
  const b = bookOf(id); if (!b) return { ok: false, msg: 'Buku tidak ditemukan', sk };
  if (!o.fromResv && b.stock < 1) return { ok: false, msg: `Stok "${b.title}" habis`, sk };
  o.fromResv ? b.res-- : b.stock--;
  const l = { id: ++loanSeq, nim: sk.s.nim, bookId: id, from: start, due: addDays(start, days), returned: null, paid: 0, ext: false, purpose: o.purpose || 'Layanan konter', phone: o.phone || '' };
  loans.push(l);
  log('app', `[Modul Sirkulasi] POST /circulation/v1/checkout (${l.nim}, ${b.code}, ${days} hari) -> 201 Created`);
  log('data', `[PostgreSQL] INSERT loans #${l.id}, UPDATE books SET stock=${b.stock} -> OK`); cacheSync();
  return { ok: true, msg: `Peminjaman disetujui: "${b.title}" untuk ${sk.s.name}. Tenggat ${fmtDate(l.due)}.`, sk, l };
}
function dirSubmit() {
  const r = makeLoan($('#dNim').value, +$('#dBook').value, $('#dStart').value || today(), +$('#dDays').value);
  showSiakad(r.sk); setMsg($('#borrowMsg'), r.msg, r.ok); renderAll();
}
function retSubmit() {
  const l = loans.find(x => x.id === +$('#retSel').value), date = $('#retDate').value || today(), msg = $('#returnMsg');
  if (!l) return setMsg(msg, 'Tidak ada peminjaman aktif untuk diproses', false);
  if (date < l.from) return setMsg(msg, 'Tanggal kembali tidak boleh sebelum tanggal pinjam', false);
  const b = bookOf(l.bookId); l.returned = date; b.stock++;
  const late = lateDays(l), fine = late * FINE;
  log('app', `[Modul Sirkulasi] POST /circulation/v1/return (${l.nim}, ${b.code}) -> 200 OK`);
  if (fine) log('app', `[Aturan Denda] ${late} hari x ${rp(FINE)} = ${rp(fine)} -> Fine created`);
  log('data', `[PostgreSQL] UPDATE loans SET returned_at='${date}', fine=${fine}; UPDATE books SET stock=${b.stock} -> OK`); cacheSync();
  setMsg(msg, fine ? `Kembali terlambat ${late} hari. Denda ${rp(fine)}. Status buku: Tersedia.` : 'Kembali tepat waktu. Status buku: Tersedia.', !fine);
  renderAll();
}
function hintReturn() {
  const l = loans.find(x => x.id === +$('#retSel').value), d = $('#retDate').value || today();
  if (!l) { $('#retHint').textContent = 'Tidak ada peminjaman aktif.'; return; }
  const late = Math.max(0, dayDiff(l.due, d));
  $('#retHint').textContent = `Tenggat ${fmtDate(l.due)}. Jika kembali ${fmtDate(d)}: ${late ? `terlambat ${late} hari, denda ${rp(late * FINE)}` : 'tepat waktu, tanpa denda'}.`;
}
function renderCirc() {
  fillSel($('#dBook'), books.map(b => `<option value="${b.id}" ${b.stock < 1 ? 'disabled' : ''}>${esc(b.title)} (stok ${b.stock})</option>`).join(''));
  if (!$('#dStart').value) $('#dStart').value = today(); if (!$('#retDate').value) $('#retDate').value = today();
  const act = loans.filter(l => !l.returned);
  fillSel($('#retSel'), act.map(l => `<option value="${l.id}">${esc(stuOf(l.nim).name)}: ${esc(bookOf(l.bookId).title)}</option>`).join('') || '<option value="">Tidak ada peminjaman aktif</option>');
  hintReturn();
  $('#resvTable').innerHTML = tbl(['Kode', 'Mahasiswa', 'Buku', 'Ambil', 'Lama', 'Keperluan', 'Aksi'], resv.map(r => `<tr><td class="code">${r.code}</td><td>${esc(stuOf(r.nim).name)}<br><small>${r.nim}${r.phone ? ', ' + esc(r.phone) : ''}</small></td>
    <td>${esc(bookOf(r.bookId).title)}</td><td>${fmtDate(r.start)}</td><td>${r.days} hari</td><td>${esc(r.purpose)}</td>
    <td><button class="btn sm" data-act="rproc" data-code="${r.code}">Setujui</button> <button class="btn sm ghost" data-act="rcancel" data-code="${r.code}">Tolak</button></td></tr>`),
    'Belum ada pengajuan. Buat dari akun mahasiswa dan pengajuannya langsung muncul di sini.');
}
function processResv(code, cancel) {
  const i = resv.findIndex(r => r.code === code); if (i < 0) return; const r = resv[i], b = bookOf(r.bookId);
  if (cancel) { b.res--; b.stock++; resv.splice(i, 1); log('data', `[PostgreSQL] DELETE reservations ${code}, UPDATE books SET stock=${b.stock} -> OK`); cacheSync(); toast('Pengajuan ditolak, stok dikembalikan'); return renderAll(); }
  const res = makeLoan(r.nim, r.bookId, r.start, r.days, { fromResv: true, purpose: r.purpose, phone: r.phone });
  if (res.ok) { resv.splice(i, 1); log('app', `[Antrean Konter] ${code} disetujui`); toast('Pengajuan disetujui'); } else toast(res.msg, true);
  renderAll();
}

/* ===== Admin: data terhubung ===== */
function renderDash() {
  const act = loans.filter(l => !l.returned), late = act.filter(l => lateDays(l) > 0), debt = loans.reduce((a, l) => a + owed(l), 0);
  const st = [[books.length, 'Judul buku'], [books.reduce((a, b) => a + b.total, 0), 'Total eksemplar'], [books.reduce((a, b) => a + b.stock, 0), 'Tersedia di rak'], [act.length, 'Sedang dipinjam'],
    [resv.length, 'Pengajuan menunggu'], [students.length, 'Mahasiswa terdaftar'], [late.length, 'Terlambat'], [rp(debt), 'Denda belum lunas']];
  $('#stats').innerHTML = st.map(s => `<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
  $('#lateList').innerHTML = tbl(['Mahasiswa', 'Buku', 'Terlambat'], late.map(l => `<tr><td>${esc(stuOf(l.nim).name)}</td><td>${esc(bookOf(l.bookId).title)}</td><td class="late">${lateDays(l)} hari, ${rp(loanFine(l))}</td></tr>`), 'Tidak ada peminjaman terlambat.');
  const cnt = books.map(b => [b, loans.filter(l => l.bookId === b.id).length]).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = Math.max(1, cnt[0][1]);
  $('#topBooks').innerHTML = `<div class="bars">${cnt.map(([b, n]) => `<div><span>${esc(b.title)}<i style="width:${n / mx * 100}%"></i></span><b>${n}x</b></div>`).join('')}</div>`;
}
function renderStudents() {
  const q = $('#sq').value.toLowerCase().trim();
  $('#stuTable').innerHTML = tbl(['NIM', 'Nama', 'Program studi', 'Status SIAKAD', 'Aktif', 'Total pinjam', 'Denda'], students.filter(s => (s.nim + s.name).toLowerCase().includes(q)).map(s => {
    const d = totalOwed(s.nim); return `<tr><td class="code">${s.nim}</td><td>${esc(s.name)}</td><td>${esc(s.prodi)}</td><td><span class="pill ${d ? 'out' : 'ok'}">${d ? 'Tertahan denda' : 'Aktif'}</span></td>
    <td>${activeLoans(s.nim).length}</td><td>${loans.filter(l => l.nim === s.nim).length}</td><td class="${d ? 'late' : ''}">${rp(d)}</td></tr>`; }), 'Tidak ada mahasiswa yang cocok.');
}
function renderBooks() {
  $('#catList').innerHTML = [...new Set(books.map(b => b.cat))].map(c => `<option value="${esc(c)}">`).join('');
  $('#bookTable').innerHTML = tbl(['Kode', 'Judul', 'Pengarang', 'Kategori', 'Stok', 'Dipinjam', 'Reservasi', 'Status', 'Tambah stok'], books.map(b => { const [s, c] = status(b);
    return `<tr><td class="code">${b.code}</td><td>${esc(b.title)}<br><small>ISBN ${esc(b.isbn)}</small></td><td>${esc(b.author)}</td><td>${esc(b.cat)}</td><td>${b.stock}/${b.total}</td>
    <td>${loans.filter(l => l.bookId === b.id && !l.returned).length}</td><td>${b.res}</td><td><span class="pill ${c}">${s}</span></td>
    <td><button class="btn sm ghost" data-act="stock" data-id="${b.id}" data-n="1">+1</button> <button class="btn sm ghost" data-act="stock" data-id="${b.id}" data-n="5">+5</button></td></tr>`; }), '');
}
function renderAllLoans() {
  const q = $('#lq').value.toLowerCase().trim(), f = $('#lf').value;
  const list = [...loans].reverse().filter(l => (stuOf(l.nim).name + l.nim + bookOf(l.bookId).title).toLowerCase().includes(q) && (!f || (f === 'active' ? !l.returned : f === 'late' ? lateDays(l) > 0 : !!l.returned)));
  $('#allLoans').innerHTML = tbl(['Mahasiswa', 'Buku', 'Tgl pinjam', 'Tenggat', 'Tgl kembali', 'Status', 'Denda'], list.map(l => { const late = lateDays(l);
    const st = l.returned ? (late ? `<span class="late">Selesai, terlambat ${late} hari</span>` : '<span class="good">Selesai tepat waktu</span>') : (late ? `<span class="late">Terlambat ${late} hari</span>` : 'Sedang dipinjam');
    return `<tr><td>${esc(stuOf(l.nim).name)}<br><small>${l.nim}</small></td><td>${esc(bookOf(l.bookId).title)}</td><td>${fmtDate(l.from)}</td><td>${fmtDate(l.due)}</td><td>${fmtDate(l.returned)}</td><td>${st}</td>
    <td>${loanFine(l) ? `<span class="late">${rp(loanFine(l))}</span>${owed(l) ? '' : ' <small>lunas</small>'}` : rp(0)}</td></tr>`; }), 'Tidak ada data yang cocok dengan filter.');
}
function addBook() {
  const n = +$('#nStock').value, i = books.length + 1;
  const b = { id: i, code: 'BK-' + String(i).padStart(3, '0'), isbn: $('#nIsbn').value.trim(), title: $('#nTitle').value.trim(), author: $('#nAuthor').value.trim(), cat: $('#nCat').value.trim(), total: n, stock: n, res: 0 };
  books.push(b); log('data', `[PostgreSQL] INSERT books ${b.code} "${b.title}" stok ${n} -> OK`); cacheSync();
  $('#addForm').reset(); $('#nStock').value = 1; toast(`Buku ditambahkan dengan kode ${b.code}`); renderAll();
}

/* ===== Event ===== */
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.lrole) setLoginRole(t.dataset.lrole);
  if (t.dataset.demo) { const [r, v] = t.dataset.demo.split(':'); setLoginRole(r); if (r === 'student') { $('#lNim').value = v; autofill(); } else $('#lUser').value = v; }
  if (t.dataset.nav) setTab(t.dataset.nav);
  if (t.dataset.close !== undefined) $('#modal').close();
  if (t.dataset.late !== undefined) { $('#retDate').value = addDays(today(), +t.dataset.late); hintReturn(); }
  const a = t.dataset.act, id = +t.dataset.id;
  if (a === 'req') openReq(id);
  if (a === 'showqr') showQR(resv.find(r => r.code === t.dataset.code));
  if (a === 'ext') extend(id);
  if (a === 'pay') pay();
  if (a === 'confirmpay') confirmPay();
  if (a === 'rproc') processResv(t.dataset.code, false);
  if (a === 'rcancel') processResv(t.dataset.code, true);
  if (a === 'stock') { const b = bookOf(id), n = +t.dataset.n; b.total += n; b.stock += n; log('data', `[PostgreSQL] UPDATE books SET total=${b.total}, stock=${b.stock} WHERE code='${b.code}' -> OK`); cacheSync(); toast(`Stok ${b.code} bertambah ${n}`); renderAll(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  ({ loginForm: doLogin, reqForm: submitReq, dirForm: dirSubmit, retForm: retSubmit, addForm: addBook })[e.target.id]?.();
});
let qt;
const H = { q: () => { renderCatalog(); clearTimeout(qt); qt = setTimeout(() => log('app', `[Web OPAC] GET /opac/v1/catalog?q=${$('#q').value} -> 200 OK`), 700); },
  cat: renderCatalog, sq: renderStudents, lq: renderAllLoans, lf: renderAllLoans, retSel: hintReturn, retDate: hintReturn, qStart: updateDue, qDays: updateDue, lNim: autofill };
['input', 'change'].forEach(ev => document.addEventListener(ev, e => H[e.target.id]?.()));
$('#dNim').onchange = () => $('#dNim').value.trim() && showSiakad(siakad($('#dNim').value));
$('#btnClear').onclick = checkClearance;
$('#btnLogout').onclick = logout;
$('#btnClearLog').onclick = () => { logs.length = 0; renderLog(); };

/* ===== Inisialisasi ===== */
$('#demoChips').innerHTML = [['student:2210001', 'Aulia, bersih'], ['student:2210002', 'Bima, terlambat'], ['student:2210003', 'Citra, 2 pinjaman'], ['student:2210004', 'Dimas, denda'], ['admin:pustakawan01', 'Admin']]
  .map(d => `<button type="button" data-demo="${d[0]}">${d[1]}</button>`).join('');
$('#nimList').innerHTML = students.map(s => `<option value="${s.nim}">${esc(s.name)}</option>`).join('');
$('#services').innerHTML = [['SIAKAD API v1', 'Validasi status mahasiswa'], ['Payment Gateway QRIS', 'Penyelesaian denda'], ['Redis Cache', 'Sinkronisasi stok OPAC'], ['PostgreSQL', 'Katalog dan transaksi']]
  .map(s => `<div class="svc"><span><i></i>${s[0]}</span><small>${s[1]}</small></div>`).join('');
log('tech', '[System] Web OPAC dan modul sirkulasi aktif, cache stok disinkronkan');

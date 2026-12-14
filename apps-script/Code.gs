/* ===== GOOGLE APPS SCRIPT - MANAJEMEN SEKOLAH (FLEXIBLE SHEET READER) ===== */
const TZ = Session.getScriptTimeZone() || 'Asia/Jakarta';

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || '').trim();
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'guru') return ok_(handleGuru_(ss));
    if (action === 'absensi') return ok_(handleAbsensi_(ss, p.from || '', p.to || ''));
    if (action === 'bootstrap') return ok_(handleBootstrap_(ss));
    if (action === 'diag') { verifyAdmin_(p.idToken); return ok_(handleDiag_(ss)); }

    return err_('Action GET tidak dikenal: ' + action);
  } catch (err) {
    return err_(err.message || String(err));
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '').trim();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    verifyAdmin_(body.idToken); // semua aksi tulis hanya untuk admin

    if (action === 'simpan') return ok_(handleSimpan_(ss, body.tanggal, body.rows || []));
    if (action === 'save_config') return ok_(handleSaveConfig_(ss, body.cfg || {}));
    if (action === 'save_piket_log') return ok_(handleSavePiketLog_(ss, body));
    if (action === 'save_denda_bayar') return ok_(handleSaveDendaBayar_(ss, body));
    if (action === 'save_denda_rekap') return ok_(handleSaveDendaRekap_(ss, body));
    if (action === 'scan') return ok_(handleScan_(ss, body));

    return err_('Action POST tidak dikenal: ' + action);
  } catch (err) {
    return err_(err.message || String(err));
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/* ===== AUTENTIKASI ADMIN (GOOGLE SIGN-IN) =====
   Isi Script Properties (Project Settings > Script properties):
     GOOGLE_CLIENT_ID = Client ID OAuth (berakhiran .apps.googleusercontent.com)
     ADMIN_EMAIL      = sdm2pekajangan@gmail.com
   Token dikirim dari halaman lalu diverifikasi ke Google di sini. */
function verifyAdmin_(idToken) {
  if (!idToken) throw new Error('AUTH: Login admin diperlukan untuk aksi ini');
  var res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );
  if (res.getResponseCode() !== 200) throw new Error('AUTH: Sesi login sudah habis, silakan login ulang');
  var t = JSON.parse(res.getContentText());
  var props = PropertiesService.getScriptProperties();
  var clientId = props.getProperty('GOOGLE_CLIENT_ID') || '';
  var adminEmail = String(props.getProperty('ADMIN_EMAIL') || '').trim().toLowerCase();
  if (!clientId || !adminEmail) throw new Error('Konfigurasi login belum lengkap (GOOGLE_CLIENT_ID / ADMIN_EMAIL)');
  if (String(t.aud || '') !== clientId) throw new Error('AUTH: Token tidak untuk aplikasi ini');
  if (String(t.email_verified) !== 'true') throw new Error('AUTH: Email belum terverifikasi');
  if (String(t.email || '').toLowerCase() !== adminEmail) throw new Error('AUTH: Akun ini bukan admin');
  return t.email;
}

/* ===== RESPONSE & HELPERS ===== */
function ok_(data) {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}
function err_(msg) {
  return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(msg) }))
    .setMimeType(ContentService.MimeType.JSON);
}
function normKey_(h) {
  return String(h || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function getSheet_(ss, names, headersIfCreate) {
  var all = ss.getSheets();
  var lowerNames = names.map(function (n) { return n.toLowerCase(); });
  for (var i = 0; i < all.length; i++) {
    if (lowerNames.indexOf(all[i].getName().toLowerCase()) !== -1) return all[i];
  }
  if (!headersIfCreate) return null;
  var sh = ss.insertSheet(names[0]);
  sh.appendRow(headersIfCreate);
  sh.getRange(1, 1, 1, headersIfCreate.length).setFontWeight('bold').setBackground('#e8f0eb');
  sh.setFrozenRows(1);
  return sh;
}

/* Pencari sheet cerdas: utamakan sheet yang SUDAH berisi data, lalu cek kemiripan header */
function findDataSheet_(ss, nameAliases, headerKeywords, createHeaders) {
  var all = ss.getSheets();
  var lowerAliases = nameAliases.map(function (n) { return n.toLowerCase(); });

  // 1. Cari nama alias yang sudah punya data (> 1 baris)
  for (var i = 0; i < all.length; i++) {
    if (lowerAliases.indexOf(all[i].getName().toLowerCase()) !== -1 && all[i].getLastRow() > 1) {
      return all[i];
    }
  }
  // 2. Scan semua sheet yang punya data, cari yang header-nya cocok (abaikan sheet sistem baru)
  var sysSheets = ['pengaturan', 'piket_jadwal', 'piket_log', 'denda_bayar', 'denda_rekap'];
  for (var j = 0; j < all.length; j++) {
    var sh = all[j];
    if (sysSheets.indexOf(sh.getName().toLowerCase()) !== -1) continue;
    if (sh.getLastRow() < 1 || sh.getLastColumn() < 2) continue;
    var hdrs = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(normKey_);
    var score = 0;
    for (var k = 0; k < headerKeywords.length; k++) {
      if (hdrs.indexOf(headerKeywords[k]) !== -1) score++;
    }
    if (score >= 2 && sh.getLastRow() > 1) return sh;
  }
  // 3. Fallback ke nama alias meski masih kosong, atau buat baru
  for (var m = 0; m < all.length; m++) {
    if (lowerAliases.indexOf(all[m].getName().toLowerCase()) !== -1) return all[m];
  }
  return createHeaders ? getSheet_(ss, nameAliases, createHeaders) : null;
}

function findGuruSheet_(ss, createIfMissing) {
  return findDataSheet_(
    ss,
    ['Guru', 'Data Guru', 'Daftar Guru', 'Pegawai', 'PTK'],
    ['id', 'nama', 'nama_guru', 'jabatan', 'id_mesin', 'no_hp'],
    createIfMissing ? ['id', 'nama', 'jabatan', 'no_hp', 'id_mesin'] : null
  );
}

function findAbsensiSheet_(ss, createIfMissing) {
  return findDataSheet_(
    ss,
    ['Absensi', 'Absen', 'Data Absensi', 'Data Absen', 'Presensi', 'Kehadiran', 'Log Absensi', 'Rekap Absensi'],
    ['tanggal', 'tgl', 'sd', 'status_datang', 'masuk', 'jam_datang', 'jam_masuk', 'sp', 'status_pulang', 'pulang', 'jam_pulang'],
    createIfMissing ? ['tanggal', 'id', 'nama', 'sd', 'masuk', 'sp', 'pulang', 'ket'] : null
  );
}

function fmtDate_(v) {
  if (!v && v !== 0) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{4}\/\d{2}\/\d{2}/.test(s)) return s.slice(0, 10).replace(/\//g, '-');
  var m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return s;
}

function fmtTime_(v) {
  if (!v && v !== 0) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm');
  var s = String(v).trim().replace('.', ':');
  var m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) return ('0' + m[1]).slice(-2) + ':' + m[2];
  return s;
}

function normStatus_(v) {
  var s = String(v || '').trim().toUpperCase();
  if (!s) return '';
  if (s === 'H' || s === 'HADIR' || s === 'MASUK') return 'H';
  if (s === 'I' || s === 'IZIN' || s === 'IJIN') return 'I';
  if (s === 'S' || s === 'SAKIT') return 'S';
  if (s === 'A' || s === 'ALPA' || s === 'ALPHA' || s === 'TK') return 'A';
  if (s === 'D' || s === 'DINAS' || s === 'DL' || s === 'TUGAS') return 'D';
  return s.charAt(0);
}

function findColIdx_(headers, aliases, fallbackIdx) {
  for (var a = 0; a < aliases.length; a++) {
    var idx = headers.indexOf(aliases[a]);
    if (idx !== -1) return idx;
  }
  return (fallbackIdx != null && fallbackIdx < headers.length) ? fallbackIdx : -1;
}

function readObjects_(sh) {
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  var headers = vals[0].map(normKey_);
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var row = vals[r];
    if (row.join('') === '') continue;
    var obj = { _row: r + 1, _raw: row };
    for (var c = 0; c < headers.length; c++) {
      if (headers[c]) obj[headers[c]] = row[c];
    }
    out.push(obj);
  }
  return out;
}

/* ===== 0. DIAGNOSA SHEET ===== */
function handleDiag_(ss) {
  var shG = findGuruSheet_(ss, false);
  var shA = findAbsensiSheet_(ss, false);
  return {
    sheets: ss.getSheets().map(function (s) { return s.getName() + ' (' + s.getLastRow() + ' baris)'; }),
    guruSheet: shG ? shG.getName() : '(tidak ditemukan)',
    guruHeaders: shG && shG.getLastRow() > 0 ? shG.getRange(1, 1, 1, shG.getLastColumn()).getValues()[0] : [],
    absensiSheet: shA ? shA.getName() : '(tidak ditemukan)',
    absensiHeaders: shA && shA.getLastRow() > 0 ? shA.getRange(1, 1, 1, shA.getLastColumn()).getValues()[0] : [],
    absensiRows: shA ? Math.max(0, shA.getLastRow() - 1) : 0
  };
}

/* ===== 1. GURU ===== */
function handleGuru_(ss) {
  var sh = findGuruSheet_(ss, true);
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  var h = vals[0].map(normKey_);
  var cId = findColIdx_(h, ['id', 'id_guru', 'kode', 'nip'], 0);
  var cNama = findColIdx_(h, ['nama', 'nama_guru', 'guru', 'name'], 1);
  var cJab = findColIdx_(h, ['jabatan', 'role', 'posisi'], -1);
  var cHp = findColIdx_(h, ['no_hp', 'hp', 'wa', 'telepon', 'telp', 'no_wa'], -1);
  var cMesin = findColIdx_(h, ['id_mesin', 'mesin', 'pin', 'finger_id'], -1);
  var cJenis = findColIdx_(h, ['jenis', 'status_guru', 'kategori'], -1);

  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var row = vals[r];
    var id = cId >= 0 ? String(row[cId] || '').trim() : '';
    var nama = cNama >= 0 ? String(row[cNama] || '').trim() : '';
    if (!id && !nama) continue;
    out.push({
      id: id || ('G' + ('0' + r).slice(-2)),
      nama: nama,
      jabatan: cJab >= 0 ? String(row[cJab] || 'Guru').trim() : 'Guru',
      no_hp: cHp >= 0 ? String(row[cHp] || '').trim() : '',
      id_mesin: cMesin >= 0 ? String(row[cMesin] || '').trim() : '',
      jenis: cJenis >= 0 ? String(row[cJenis] || '').trim() : ''
    });
  }
  return out;
}

/* ===== 2. ABSENSI ===== */
function absCols_(headers) {
  return {
    tgl:    findColIdx_(headers, ['tanggal', 'tgl', 'date', 'hari_tanggal'], 0),
    id:     findColIdx_(headers, ['id', 'id_guru', 'kode', 'nip', 'id_pegawai'], 1),
    nama:   findColIdx_(headers, ['nama', 'nama_guru', 'guru', 'name'], 2),
    sd:     findColIdx_(headers, ['sd', 'status_datang', 'st_datang', 'status_masuk', 'st_masuk', 'ket_datang', 'status', 'datang'], 3),
    masuk:  findColIdx_(headers, ['masuk', 'jam_datang', 'jam_masuk', 'waktu_datang', 'waktu_masuk', 'in'], 4),
    sp:     findColIdx_(headers, ['sp', 'status_pulang', 'st_pulang', 'ket_pulang', 'pulang_status'], 5),
    pulang: findColIdx_(headers, ['pulang', 'jam_pulang', 'jam_keluar', 'waktu_pulang', 'waktu_keluar', 'out'], 6),
    ket:    findColIdx_(headers, ['ket', 'keterangan', 'catatan', 'alasan', 'note'], 7)
  };
}

function handleAbsensi_(ss, from, to) {
  var sh = findAbsensiSheet_(ss, true);
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  var h = vals[0].map(normKey_);
  var c = absCols_(h);

  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var row = vals[r];
    if (row.join('') === '') continue;
    var tgl = c.tgl >= 0 ? fmtDate_(row[c.tgl]) : '';
    if (!tgl) continue;
    if (from && tgl < from) continue;
    if (to && tgl > to) continue;

    var masuk = c.masuk >= 0 ? fmtTime_(row[c.masuk]) : '';
    var pulang = c.pulang >= 0 ? fmtTime_(row[c.pulang]) : '';
    var sd = c.sd >= 0 ? normStatus_(row[c.sd]) : '';
    var sp = c.sp >= 0 ? normStatus_(row[c.sp]) : '';
    if (!sd && masuk) sd = 'H';
    if (!sp && pulang) sp = 'H';

    out.push({
      tanggal: tgl,
      id: c.id >= 0 ? String(row[c.id] || '').trim() : '',
      nama: c.nama >= 0 ? String(row[c.nama] || '').trim() : '',
      sd: sd,
      masuk: masuk,
      sp: sp,
      pulang: pulang,
      ket: c.ket >= 0 ? String(row[c.ket] || '').trim() : ''
    });
  }
  return out;
}

function handleSimpan_(ss, tanggal, rows) {
  if (!tanggal) throw new Error('Tanggal wajib diisi');
  var sh = findAbsensiSheet_(ss, true);
  var vals = sh.getDataRange().getValues();
  var h = vals.length > 0 ? vals[0].map(normKey_) : ['tanggal', 'id', 'nama', 'sd', 'masuk', 'sp', 'pulang', 'ket'];
  var c = absCols_(h);
  var maxCol = Math.max(8, h.length);

  var rowIndexByKey = {};
  for (var r = 1; r < vals.length; r++) {
    var k = (c.tgl >= 0 ? fmtDate_(vals[r][c.tgl]) : '') + '|' + (c.id >= 0 ? String(vals[r][c.id] || '').trim() : '');
    if (k !== '|') rowIndexByKey[k] = r + 1;
  }

  var toAppend = [];
  for (var j = 0; j < rows.length; j++) {
    var x = rows[j];
    var key = String(tanggal) + '|' + String(x.id || '').trim();
    var existingIdx = rowIndexByKey[key];
    var rec = existingIdx ? vals[existingIdx - 1].slice() : new Array(maxCol).fill('');
    while (rec.length < maxCol) rec.push('');

    if (c.tgl >= 0) rec[c.tgl] = String(tanggal);
    if (c.id >= 0) rec[c.id] = String(x.id || '');
    if (c.nama >= 0) rec[c.nama] = String(x.nama || '');
    if (c.sd >= 0) rec[c.sd] = String(x.sd || '');
    if (c.masuk >= 0) rec[c.masuk] = x.masuk ? "'" + String(x.masuk) : '';
    if (c.sp >= 0) rec[c.sp] = String(x.sp || '');
    if (c.pulang >= 0) rec[c.pulang] = x.pulang ? "'" + String(x.pulang) : '';
    if (c.ket >= 0) rec[c.ket] = String(x.ket || '');

    if (existingIdx) sh.getRange(existingIdx, 1, 1, rec.length).setValues([rec]);
    else toAppend.push(rec);
  }
  if (toAppend.length) {
    sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, maxCol).setValues(toAppend);
  }
  return true;
}

/* ===== 3. BOOTSTRAP (PENGATURAN + PIKET LOG + STATUS DENDA) ===== */
function handleBootstrap_(ss) {
  var shCfg = getSheet_(ss, ['Pengaturan'], ['kunci', 'nilai', 'updated_at']);
  var cfgRows = readObjects_(shCfg);
  var cfg = null;
  for (var i = 0; i < cfgRows.length; i++) {
    if (String(cfgRows[i].kunci || '') === 'config' && cfgRows[i].nilai) {
      try { cfg = JSON.parse(String(cfgRows[i].nilai)); } catch (_) {}
      break;
    }
  }

  var shPk = getSheet_(ss, ['Piket_Log'], ['tanggal', 'gerbang', 'bersih', 'kbm', 'catatan', 'updated_at']);
  var piketLogs = {};
  readObjects_(shPk).forEach(function (r) {
    var tgl = fmtDate_(r.tanggal);
    if (!tgl) return;
    piketLogs[tgl] = {
      gerbang: r.gerbang === true || String(r.gerbang).toLowerCase() === 'ya' || String(r.gerbang).toLowerCase() === 'true',
      bersih: r.bersih === true || String(r.bersih).toLowerCase() === 'ya' || String(r.bersih).toLowerCase() === 'true',
      kbm: r.kbm === true || String(r.kbm).toLowerCase() === 'ya' || String(r.kbm).toLowerCase() === 'true',
      catatan: String(r.catatan || '')
    };
  });

  var shDb = getSheet_(ss, ['Denda_Bayar'], ['periode', 'id_guru', 'nama_guru', 'kategori', 'total_denda', 'status', 'tgl_bayar', 'updated_at']);
  var dendaBayar = {};
  readObjects_(shDb).forEach(function (r) {
    var per = String(r.periode || '').trim();
    var gid = String(r.id_guru || '').trim();
    if (!per || !gid) return;
    if (String(r.status || '').toLowerCase() === 'lunas') {
      dendaBayar[per + '_' + gid] = {
        at: fmtDate_(r.tgl_bayar) || '',
        total: Number(r.total_denda || 0)
      };
    }
  });

  return { cfg: cfg, piketLogs: piketLogs, dendaBayar: dendaBayar };
}

/* ===== 4. SIMPAN PENGATURAN & JADWAL PIKET ===== */
function handleSaveConfig_(ss, cfg) {
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  var shCfg = getSheet_(ss, ['Pengaturan'], ['kunci', 'nilai', 'updated_at']);
  var rows = readObjects_(shCfg);
  var jsonStr = JSON.stringify(cfg);
  var targetRow = null;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].kunci || '') === 'config') { targetRow = rows[i]._row; break; }
  }
  if (targetRow) shCfg.getRange(targetRow, 1, 1, 3).setValues([['config', jsonStr, now]]);
  else shCfg.appendRow(['config', jsonStr, now]);

  if (cfg && cfg.piket) {
    var shJadwal = getSheet_(ss, ['Piket_Jadwal'], ['hari_ke', 'hari', 'tugas', 'daftar_id_guru', 'daftar_nama_guru', 'updated_at']);
    if (shJadwal.getLastRow() > 1) shJadwal.getRange(2, 1, shJadwal.getLastRow() - 1, 6).clearContent();
    var guruMap = {};
    handleGuru_(ss).forEach(function (g) { guruMap[g.id] = g.nama; });
    var hariNama = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    var out = [];
    for (var d = 1; d <= 6; d++) {
      var ids = (cfg.piket.jadwal && cfg.piket.jadwal[d]) || [];
      var names = ids.map(function (id) { return guruMap[id] || id; });
      out.push([d, hariNama[d], (cfg.piket.tugas && cfg.piket.tugas[d]) || '', ids.join(', '), names.join(', '), now]);
    }
    shJadwal.getRange(2, 1, out.length, 6).setValues(out);
  }
  return true;
}

/* ===== 5. SIMPAN LOGBOOK PIKET HARIAN ===== */
function handleSavePiketLog_(ss, b) {
  var tgl = fmtDate_(b.tanggal);
  if (!tgl) throw new Error('Tanggal log piket wajib diisi');
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  var sh = getSheet_(ss, ['Piket_Log'], ['tanggal', 'gerbang', 'bersih', 'kbm', 'catatan', 'updated_at']);
  var rows = readObjects_(sh);
  var targetRow = null;
  for (var i = 0; i < rows.length; i++) {
    if (fmtDate_(rows[i].tanggal) === tgl) { targetRow = rows[i]._row; break; }
  }
  var rec = [tgl, b.gerbang ? 'Ya' : 'Tidak', b.bersih ? 'Ya' : 'Tidak', b.kbm ? 'Ya' : 'Tidak', String(b.catatan || ''), now];
  if (targetRow) sh.getRange(targetRow, 1, 1, 6).setValues([rec]);
  else sh.appendRow(rec);
  return true;
}

/* ===== 6. SIMPAN STATUS PEMBAYARAN DENDA ===== */
function handleSaveDendaBayar_(ss, b) {
  var per = String(b.periode || '').trim();
  var gid = String(b.id || '').trim();
  if (!per || !gid) throw new Error('Periode & ID guru wajib diisi');
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  var sh = getSheet_(ss, ['Denda_Bayar'], ['periode', 'id_guru', 'nama_guru', 'kategori', 'total_denda', 'status', 'tgl_bayar', 'updated_at']);
  var rows = readObjects_(sh);
  var targetRow = null;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].periode || '').trim() === per && String(rows[i].id_guru || '').trim() === gid) {
      targetRow = rows[i]._row; break;
    }
  }
  var rec = [
    "'" + per, gid, String(b.nama || ''), String(b.kategori || ''), Number(b.total || 0),
    b.paid ? 'Lunas' : 'Belum',
    b.paid ? (String(b.tgl_bayar || '') || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')) : '',
    now
  ];
  if (targetRow) sh.getRange(targetRow, 1, 1, 8).setValues([rec]);
  else sh.appendRow(rec);
  return true;
}

/* ===== 7. SIMPAN REKAP DENDA PERIODE KE SHEET ===== */
function handleSaveDendaRekap_(ss, b) {
  var per = String(b.periode || '').trim();
  var items = b.rows || [];
  if (!per) throw new Error('Periode rekap wajib diisi');
  var now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  var headers = ['periode', 'label_periode', 'id_guru', 'nama_guru', 'kategori', 'telat', 'pulang_awal', 'alpa', 'piket', 'lainnya', 'total_denda', 'status_bayar', 'updated_at'];
  var sh = getSheet_(ss, ['Denda_Rekap'], headers);

  var all = readObjects_(sh).filter(function (r) { return String(r.periode || '').trim() !== per; });
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).clearContent();

  var out = all.map(function (r) {
    return [
      "'" + String(r.periode || ''), String(r.label_periode || ''), String(r.id_guru || ''),
      String(r.nama_guru || ''), String(r.kategori || ''), Number(r.telat || 0),
      Number(r.pulang_awal || 0), Number(r.alpa || 0), Number(r.piket || 0),
      Number(r.lainnya || 0), Number(r.total_denda || 0), String(r.status_bayar || ''), String(r.updated_at || '')
    ];
  });

  items.forEach(function (x) {
    out.push([
      "'" + per, String(b.label || per), String(x.id || ''), String(x.nama || ''), String(x.kategori || ''),
      Number(x.telat || 0), Number(x.pulangAwal || 0), Number(x.alpa || 0), Number(x.piket || 0),
      Number(x.lainnya || 0), Number(x.total || 0), String(x.status || 'Belum'), now
    ]);
  });

  if (out.length) sh.getRange(2, 1, out.length, headers.length).setValues(out);
  return true;
}

/* ===== 8. SCAN FOTO (OPSIONAL CLAUDE VISION) ===== */
function handleScan_(ss, b) {
  var props = PropertiesService.getScriptProperties();
  var pin = props.getProperty('SCAN_PIN') || '';
  if (pin && String(b.pin || '') !== pin) throw new Error('PIN scan salah');
  var apiKey = props.getProperty('ANTHROPIC_API_KEY');
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY belum diisi di Script Properties');

  var gurus = handleGuru_(ss);
  var promptText = 'Baca foto daftar hadir guru tanggal ' + (b.tanggal || '') + ' (' + (b.hari || '') + '). Cocokkan dengan daftar guru berikut: ' +
    JSON.stringify(gurus.map(function (g) { return { id: g.id, nama: g.nama }; })) +
    '. Balas HANYA JSON valid: {"rows":[{"id":"G01","sd":"H|I|S|A|D|","masuk":"HH:mm","sp":"H|I|S|A|D|","pulang":"HH:mm","ket":""}],"ragu":["id"],"catatan":""}';

  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: 'claude-3-5-sonnet-latest',
      max_tokens: 2048,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: b.mime || 'image/jpeg', data: b.image } },
          { type: 'text', text: promptText }
        ]
      }]
    })
  });
  var json = JSON.parse(res.getContentText());
  var txt = (json.content && json.content[0] && json.content[0].text) || '{}';
  var match = txt.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : '{}');
}
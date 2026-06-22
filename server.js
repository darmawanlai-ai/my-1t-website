const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT      = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'pendaftaran.json');

// ── Pastikan folder data & file JSON ada saat server pertama kali jalan ──
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]', 'utf8');
}

// ── Helper: baca semua pendaftar dari file ──
function bacaData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

// ── Helper: simpan array pendaftar ke file ──
function simpanData(arr) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

// ── Buat kode tiket unik, mis. WCC-1750123456789-A3F7 ──
function buatKodeTiket() {
  const acak = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `WCC-${Date.now()}-${acak}`;
}

// ── Tipe MIME untuk file statis ──
const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
};

// ── Handle POST /api/daftar ──
function handleDaftar(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sukses: false, pesan: 'Format data tidak valid.' }));
      return;
    }

    const { nama, email, jumlahTiket } = data;

    // Validasi sederhana di sisi server
    if (!nama || !email || !jumlahTiket) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sukses: false, pesan: 'Semua field wajib diisi.' }));
      return;
    }

    const pendaftar = {
      kodeTiket:   buatKodeTiket(),
      nama:        nama.trim(),
      email:       email.trim().toLowerCase(),
      jumlahTiket: Number(jumlahTiket),
      waktu:       new Date().toISOString(),
    };

    const semua = bacaData();
    semua.push(pendaftar);
    simpanData(semua);

    console.log(`[DAFTAR] ${pendaftar.nama} | ${pendaftar.email} | ${pendaftar.jumlahTiket} tiket → ${pendaftar.kodeTiket}`);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      sukses:    true,
      kodeTiket: pendaftar.kodeTiket,
      pesan:     `Pendaftaran berhasil! Kode tiket Anda: ${pendaftar.kodeTiket}`,
    }));
  });
}

// ── Sajikan file statis (HTML, CSS, JS) ──
function handleStatik(req, res) {
  // "/" → index.html
  const urlPath   = req.url === '/' ? '/index.html' : req.url;
  const filePath  = path.join(__dirname, urlPath);
  const ext       = path.extname(filePath);
  const mime      = MIME[ext] || 'text/plain';

  fs.readFile(filePath, (err, isi) => {
    if (err) {
      res.writeHead(404);
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime });
    res.end(isi);
  });
}

// ── Server utama ──
const server = http.createServer((req, res) => {
  // Izinkan request dari halaman yang sama (CORS tidak diperlukan karena satu origin)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/daftar') {
    handleDaftar(req, res);
  } else {
    handleStatik(req, res);
  }
});

server.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});

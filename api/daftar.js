// Vercel Serverless Function — POST /api/daftar
//
// CATATAN PRODUKSI:
// Vercel memiliki filesystem yang read-only kecuali /tmp.
// Data yang ditulis ke /tmp bersifat EPHEMERAL (hilang setelah fungsi dingin).
// Untuk produksi nyata, ganti penyimpanan ini dengan database
// (mis. Vercel Postgres, PlanetScale, Supabase, atau MongoDB Atlas).

const fs   = require('fs');
const path = require('path');

const DATA_FILE = '/tmp/pendaftaran.json';

function bacaData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function simpanData(arr) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

function buatKodeTiket() {
  const acak = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `WCC-${Date.now()}-${acak}`;
}

module.exports = function handler(req, res) {
  // Hanya terima POST
  if (req.method !== 'POST') {
    return res.status(405).json({ sukses: false, pesan: 'Method tidak diizinkan.' });
  }

  // Vercel sudah mem-parse body JSON secara otomatis
  const { nama, email, jumlahTiket } = req.body || {};

  if (!nama || !email || !jumlahTiket) {
    return res.status(400).json({ sukses: false, pesan: 'Semua field wajib diisi.' });
  }

  const pendaftar = {
    kodeTiket:   buatKodeTiket(),
    nama:        String(nama).trim(),
    email:       String(email).trim().toLowerCase(),
    jumlahTiket: Number(jumlahTiket),
    waktu:       new Date().toISOString(),
  };

  const semua = bacaData();
  semua.push(pendaftar);
  simpanData(semua);

  console.log(`[DAFTAR] ${pendaftar.nama} | ${pendaftar.email} | ${pendaftar.jumlahTiket} tiket → ${pendaftar.kodeTiket}`);

  return res.status(200).json({
    sukses:    true,
    kodeTiket: pendaftar.kodeTiket,
    pesan:     `Pendaftaran berhasil! Kode tiket Anda: ${pendaftar.kodeTiket}`,
  });
};

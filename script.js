// Daftar field form yang perlu divalidasi
const FIELDS = ['nama', 'email', 'tiket'];

// Harga per jumlah tiket (dalam rupiah)
const HARGA = { 1: 299000, 2: 549000, 3: 799000, 4: 999000, 5: 1199000 };

// Format angka ke format rupiah, misal: 299000 → "Rp 299.000"
function formatRupiah(angka) {
  return 'Rp ' + angka.toLocaleString('id-ID');
}

// Tampilkan/sembunyikan total harga saat pilihan tiket berubah
document.getElementById('tiket').addEventListener('change', function () {
  const totalBox = document.getElementById('totalBox');
  if (this.value) {
    document.getElementById('totalHarga').textContent = formatRupiah(HARGA[this.value]);
    totalBox.style.display = 'block';
  } else {
    totalBox.style.display = 'none';
  }
});

// Bersihkan semua pesan error di semua field
function clearErrors() {
  FIELDS.forEach(id => {
    document.getElementById('error-' + id).textContent = '';
    document.getElementById(id).classList.remove('invalid');
  });
}

// Tampilkan pesan error pada satu field tertentu
function showError(id, pesan) {
  document.getElementById('error-' + id).textContent = pesan;
  document.getElementById(id).classList.add('invalid');
}

// Ganti tampilan: form ↔ e-tiket
function toggleView(tampilkanForm) {
  document.getElementById('registrationForm').style.display = tampilkanForm ? 'block' : 'none';
  document.getElementById('etiket').style.display           = tampilkanForm ? 'none'  : 'block';
}

// Isi dan tampilkan e-tiket setelah pendaftaran berhasil
function tampilkanEtiket({ nama, jumlahTiket, total, kodeTiket }) {
  document.getElementById('tiket-nama').textContent   = nama;
  document.getElementById('tiket-jumlah').textContent = jumlahTiket + ' tiket';
  document.getElementById('tiket-total').textContent  = total;
  document.getElementById('tiket-kode').textContent   = kodeTiket;

  // QR code di-generate oleh api.qrserver.com — encode kode tiket sebagai data
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(kodeTiket)}`;
  document.getElementById('tiket-qr-img').src = qrUrl;

  toggleView(false);
}

// Validasi input di sisi klien sebelum dikirim ke server
function validasiForm(nama, email, tiket) {
  let valid = true;
  if (!nama.trim()) {
    showError('nama', 'Nama lengkap wajib diisi.');
    valid = false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email.trim()) {
    showError('email', 'Email wajib diisi.');
    valid = false;
  } else if (!emailRegex.test(email.trim())) {
    showError('email', 'Format email tidak valid.');
    valid = false;
  }
  if (!tiket) {
    showError('tiket', 'Pilih jumlah tiket terlebih dahulu.');
    valid = false;
  }
  return valid;
}

// Submit form → kirim ke /api/daftar → tampilkan sukses + kode tiket
document.getElementById('registrationForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  clearErrors();

  const nama  = document.getElementById('nama').value;
  const email = document.getElementById('email').value;
  const tiket = document.getElementById('tiket').value;

  if (!validasiForm(nama, email, tiket)) return;

  // Nonaktifkan tombol agar tidak klik ganda saat menunggu respons
  const tombol = this.querySelector('button[type="submit"]');
  tombol.disabled    = true;
  tombol.textContent = 'Memproses...';

  try {
    const res = await fetch('/api/daftar', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ nama, email, jumlahTiket: tiket }),
    });

    const hasil = await res.json();

    if (hasil.sukses) {
      tampilkanEtiket({
        nama:        nama.trim(),
        jumlahTiket: tiket,
        total:       formatRupiah(HARGA[tiket]),
        kodeTiket:   hasil.kodeTiket,
      });
    } else {
      alert('Pendaftaran gagal: ' + hasil.pesan);
    }
  } catch (err) {
    alert('Tidak dapat terhubung ke server. Pastikan server sedang berjalan.');
  } finally {
    tombol.disabled    = false;
    tombol.textContent = '🎟️ Beli Tiket';
  }
});

// Reset form ke kondisi awal dan kembali tampilkan form
function resetForm() {
  document.getElementById('registrationForm').reset();
  document.getElementById('totalBox').style.display = 'none';
  clearErrors();
  toggleView(true);
}

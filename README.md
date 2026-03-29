# Donation Milestone Documentation

Backend ini menyediakan API publik untuk mengambil data total donasi bulanan dan status milestone sehingga bisa ditampilkan di website manapun.

## Endpoint API

**URL:** `GET /api/donations/stats`  
**CORS:** Diizinkan dari semua origin (`*`).

### Contoh Response JSON:
```json
{
  "totalAmount": 75000,
  "milestones": [
    {
      "id": 1,
      "name": "Biaya Server Bulan Ini",
      "target_amount": 100000,
      "description": "Untuk biaya server bulan ini",
      "isUnlocked": false,
      "progressPercentage": 75
    }
  ]
}
```

## Implementasi di Website Lain

Gunakan contoh kode JavaScript berikut untuk menampilkan progress bar di website Anda:

```html
<!-- Struktur Dasar -->
<div class="donation-progress">
  <div id="milestone-label">Loading...</div>
  <div style="background:#eee; height:10px; border-radius:5px; overflow:hidden;">
    <div id="progress-bar" style="width:0%; height:100%; background:#5865F2; transition: width 0.5s;"></div>
  </div>
  <div id="total-collected">Rp 0 / Rp 100.000</div>
</div>

<script>
  async function updateDonationStats() {
    try {
      // Ganti URL ini dengan alamat server backend Anda
      const response = await fetch('http://localhost:3000/api/donations/stats');
      const data = await response.json();
      
      const milestone = data.milestones[0];
      const total = data.totalAmount;

      document.getElementById('milestone-label').innerText = milestone.name;
      document.getElementById('progress-bar').style.width = milestone.progressPercentage + '%';
      
      const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
      document.getElementById('total-collected').innerText = 
        `${formatter.format(total)} / ${formatter.format(milestone.target_amount)}`;
        
    } catch (err) {
      console.error('Gagal mengambil data donasi:', err);
    }
  }

  updateDonationStats();
  // Update data setiap 1 menit
  setInterval(updateDonationStats, 60000);
</script>
```

## Catatan Penting
1. **Keamanan**: Endpoint ini hanya bersifat Read-Only (hanya bisa melihat data).
2. **Reset Bulanan**: Data total akan otomatis kembali menjadi Rp 0 setiap awal bulan (berdasarkan jam server).
3. **CORS**: Jika backend dijalankan di domain berbeda dengan frontend, pastikan konfigurasi `cors()` di `index.js` sudah aktif (sudah diaktifkan secara default).

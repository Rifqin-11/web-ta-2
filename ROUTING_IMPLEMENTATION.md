# Implementasi Routing Multi-Modal dengan Google Maps API

## Fitur Baru

Sistem routing sekarang mendukung pencarian rute dari/ke lokasi manapun (tidak hanya halte), dengan kemampuan:

1. **Geocoding otomatis**: Input nama tempat atau alamat (contoh: "Geologi", "Fakultas Hukum", atau alamat lengkap)
2. **Rute multi-modal**:
   - Jalan kaki dari lokasi asal ke halte terdekat
   - Naik bus UNDIP Transit
   - Jalan kaki dari halte tujuan ke lokasi akhir
3. **Visualisasi peta**:
   - Garis putus-putus hijau untuk segmen jalan kaki
   - Garis solid oranye untuk rute bus
4. **Instruksi detail**: Jarak dan waktu tempuh untuk setiap segmen perjalanan

## Cara Penggunaan

1. Ketik **tujuan** di search bar (contoh: "Hukum" atau "Fakultas Hukum UNDIP")
2. Klik tombol search atau tekan Enter
3. Ketik **lokasi asal** (contoh: "Geologi" atau alamat lengkap)
4. Klik tombol search lagi
5. Sistem akan menampilkan:
   - Rute lengkap di peta dengan warna berbeda untuk jalan kaki dan bus
   - Panel instruksi detail di sidebar kiri
   - Informasi bus terdekat yang bisa dinaiki

## Konfigurasi

Pastikan environment variable berikut sudah diset:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

API key harus mengaktifkan:

- **Maps JavaScript API** (untuk peta)
- **Geocoding API** (untuk konversi nama tempat ke koordinat)
- **Directions API** (untuk rute jalan kaki)

## Struktur Kode

### 1. Google Maps Service (`infrastructure/services/google-maps-service.ts`)

- `geocodePlace()`: Konversi nama tempat/alamat ke koordinat
- `getWalkingDirections()`: Mendapatkan rute jalan kaki dari Google Directions API
- `findNearestHalte()`: Mencari halte terdekat dari koordinat
- `decodePolyline()`: Decode encoded polyline dari Google Maps

### 2. Komponen yang Diupdate

#### `public-monitoring-shell.tsx`

- Fungsi `handleDirectionSearch` sekarang async dan menggunakan Google Maps Service
- Menangani geocoding untuk origin dan destination
- Mencari halte terdekat jika input bukan nama halte
- Mendapatkan rute jalan kaki menggunakan Directions API

#### `map-canvas.tsx`

- Props baru: `walkingToHaltePath` dan `walkingFromHaltePath`
- Render polyline terpisah untuk segmen jalan kaki (garis putus-putus hijau)
- Polyline bus tetap solid oranye

#### `buggy-panel.tsx`

- UI baru untuk menampilkan instruksi multi-modal
- Visual timeline dengan icon untuk jalan kaki dan bus
- Menampilkan jarak dan durasi untuk setiap segmen
- Collapsible list untuk halte yang dilalui

#### `live-search-bar.tsx`

- Placeholder text diupdate untuk menunjukkan bahwa user bisa input alamat apapun
- Loading state saat melakukan geocoding dan routing

## Contoh Penggunaan

### Skenario 1: Dari Halte ke Halte

**Input:** "Hukum" → "Teknik Elektro"
**Hasil:** Rute langsung antar halte dengan bus

### Skenario 2: Dari Lokasi Non-Halte ke Halte

**Input:** "Geologi" → "Hukum"
**Hasil:**

1. Jalan kaki dari Geologi ke halte terdekat (misal: Halte Fakultas MIPA)
2. Naik bus dari Halte MIPA ke Halte Hukum

### Skenario 3: Dari Lokasi ke Lokasi

**Input:** "Geologi UNDIP" → "Rektorat UNDIP"
**Hasil:**

1. Jalan kaki dari Geologi ke halte terdekat
2. Naik bus antar halte
3. Jalan kaki dari halte tujuan ke Rektorat

## Catatan Teknis

- Semua API call ke Google Maps dilakukan dari client-side
- Geocoding dan Directions API memiliki quota limits, perhatikan usage
- Fallback behavior: Jika location tidak ditemukan, user akan mendapat alert untuk input yang lebih spesifik
- Polyline path di-decode menggunakan algoritma standar Google Maps
- Jarak dihitung menggunakan formula Haversine untuk akurasi

## Future Improvements

- [ ] Caching hasil geocoding untuk mengurangi API calls
- [ ] Alternatif rute jika ada multiple halte terdekat
- [ ] Estimasi waktu tunggu bus di halte
- [ ] Real-time update posisi bus sepanjang rute
- [ ] Voice navigation instructions
- [ ] Offline mode dengan pre-cached locations

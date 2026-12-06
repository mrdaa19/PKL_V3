# Modul Absensi Swafoto & Jurnal (Goravel / Go)

Modul siap pakai untuk proyek **Goravel** (framework Go bergaya Laravel) yang menyediakan upload swafoto absensi aman, penyimpanan storage privat, serta halaman `GET /absensi` dan `GET /jurnal`.

## Fitur Keamanan
- **Validasi MIME berbasis Magic Bytes**: Menggunakan `net/http.DetectContentType` (hanya mengizinkan `image/jpeg` dan `image/png`) dan mengabaikan header `Content-Type` atau ekstensi dari klien.
- **Validasi Dimensi Gambar**: Memeriksa struktur gambar lewat `image.DecodeConfig` (maksimal `4096x4096`) untuk mencegah file korup, *polyglot*, dan *decompression bomb*.
- **Batas Ukuran Berlapis**: `http.MaxBytesReader` di level request dan `io.LimitReader(2 MB + 1)` di service.
- **Anti Path Traversal & Storage Privat**: Nama file acak 16-byte hex disimpan pada disk `local` (`storage/app/private/swafoto/YYYY/MM/`), di luar direktori `public/`.
- **Otorisasi & Anti-IDOR**: Endpoint `GET /absensi`, `GET /jurnal`, dan `GET /absensi/{id}/swafoto` memeriksa kepemilikan data pengguna.

## Endpoint
| Method | Path | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/absensi` | Menampilkan halaman absensi & riwayat 30 hari terakhir |
| `POST` | `/absensi/swafoto` | Mengunggah swafoto absensi (`multipart/form-data`, field `swafoto`) |
| `GET` | `/absensi/{id}/swafoto` | Menyajikan file swafoto privat (khusus pemilik atau admin) |
| `GET` | `/jurnal` | Menampilkan halaman jurnal harian |
| `POST` | `/jurnal` | Menyimpan entri jurnal harian baru |

## Cara Integrasi & Upload ke GitHub

1. Ekstrak seluruh isi arsip ke root proyek Goravel Anda (atau buat repository baru).
2. Salin `.env.example` menjadi `.env` lalu isi konfigurasi database dan `APP_KEY` / `JWT_SECRET`.
3. Daftarkan migrasi di `database/kernel.go` lalu jalankan:
   ```bash
   go run . artisan migrate
   ```
4. Jalankan unit test keamanan service swafoto:
   ```bash
   go test -v ./app/services/...
   ```
5. Push ke GitHub:
   ```bash
   git init
   git add .
   git commit -m "feat: add secure swafoto attendance upload and journal module"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```

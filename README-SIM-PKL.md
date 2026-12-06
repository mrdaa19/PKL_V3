# Overlay Modul SIM-PKL SMK untuk Laravel Go (`go.laravel.com v0.2.0`)

Arsip ini dirancang sebagai **overlay** di atas kerangka resmi `github.com/laravel/go` tanpa menimpa `go.mod`, `main.go`, `package.json`, maupun file `routes/web.go` bawaan.

## Cara Memasang di GitHub Codespaces

1. Ekstrak overlay ke root kerangka resmi `laravel/go`:
   ```bash
   unzip -o sim-pkl-laravel-go-overlay.zip
   rm sim-pkl-laravel-go-overlay.zip
   ```
2. Sambungkan rute di `routes/web.go` bawaan dengan menambahkan 1 baris di dalam fungsi `Web(...)`:
   ```go
   RegisterPKL(route)
   ```
3. Sambungkan channel WebSocket di `routes/channels.go` bawaan dengan menambahkan 1 baris di dalam fungsi `Channels(...)`:
   ```go
   RegisterPKLChannels(channel)
   ```
4. Daftarkan migrasi `createSimPklTables` pada daftar migrasi di `database/migrations/`, lalu jalankan:
   ```bash
   go test -v ./services/...
   ```
5. Jalankan migrasi & server dev (`air` / `vite` + `laravel reverb:start`) sesuai konfigurasi `.env` Anda.

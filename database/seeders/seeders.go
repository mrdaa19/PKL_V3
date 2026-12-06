package seeders

import (
	"context"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/db"
	"golang.org/x/crypto/bcrypt"

	"app/database/factories"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	hashed, err := bcrypt.GenerateFromPassword([]byte("password"), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	pw := string(hashed)

	// 1. Akun Admin
	_, err = factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Admin SIM-PKL"
		u.Email = "admin@pkl.test"
		u.Role = "admin"
		u.Password = pw
	})
	if err != nil {
		return err
	}

	// 2. Akun Guru Pembimbing
	guru, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Budi Santoso, S.Kom."
		u.Email = "guru@pkl.test"
		u.Role = "guru"
		u.Password = pw
	})
	if err != nil {
		return err
	}

	// 3. Akun Pembimbing DUDI
	pembimbingDudi, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Andi Wijaya"
		u.Email = "dudi@pkl.test"
		u.Role = "pembimbing_dudi"
		u.Password = pw
	})
	if err != nil {
		return err
	}

	// 4. Akun Siswa
	siswa, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Rina Amelia"
		u.Email = "siswa@pkl.test"
		u.NISN = "0071234567"
		u.Kelas = "XII RPL 1"
		u.Role = "siswa"
		u.Password = pw
	})
	if err != nil {
		return err
	}

	now := time.Now()

	// 5. Data Instansi DUDI
	dudiID, err := db.Table("instansi_dudi").InsertGetID(ctx, db.Values{
		"nama":               "PT Teknologi Nusantara",
		"alamat":             "Jl. Pemuda No. 120, Semarang",
		"bidang_usaha":       "Pengembangan Perangkat Lunak",
		"latitude":           -6.966667,
		"longitude":          110.416664,
		"radius_meter":       150,
		"pembimbing_user_id": pembimbingDudi.ID,
		"created_at":         now,
		"updated_at":         now,
	})
	if err != nil {
		return err
	}

	// 6. Data Pengajuan PKL
	pengajuanID, err := db.Table("pengajuan_pkl").InsertGetID(ctx, db.Values{
		"nomor_surat":        "421.5/001/PKL/2026",
		"instansi_id":        dudiID,
		"ketua_user_id":      siswa.ID,
		"guru_pembimbing_id": guru.ID,
		"tanggal_mulai":      now.Format("2006-01-02"),
		"tanggal_selesai":    now.AddDate(0, 3, 0).Format("2006-01-02"),
		"fase_linimasa":      "pelaksanaan",
		"created_at":         now,
		"updated_at":         now,
	})
	if err != nil {
		return err
	}

	// 7. Data Anggota PKL
	anggotaID, err := db.Table("anggota_pkl").InsertGetID(ctx, db.Values{
		"pengajuan_id":  pengajuanID,
		"siswa_user_id": siswa.ID,
		"status":        "diterima",
		"created_at":    now,
		"updated_at":    now,
	})
	if err != nil {
		return err
	}

	// 8. Data Draf Laporan PKL
	return db.Table("laporan_pkl").Insert(ctx, db.Values{
		"anggota_pkl_id": anggotaID,
		"judul":          "Implementasi Sistem Informasi Manajemen PKL Berbasis Web",
		"bab_1":          "acc",
		"bab_2":          "draf",
		"bab_3":          "belum_mulai",
		"bab_4":          "belum_mulai",
		"bab_5":          "belum_mulai",
		"status_akhir":   "progres",
		"created_at":     now,
		"updated_at":     now,
	})
	return err
}

package penempatan

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"go.laravel.com/workflow"

	"app/models"
	"app/workflows"
)

type StorePengajuan struct {
	InstansiID     int64    `json:"instansi_id"`
	TanggalMulai   string   `json:"tanggal_mulai"`
	TanggalSelesai string   `json:"tanggal_selesai"`
	AnggotaNISN    []string `json:"anggota_nisn"`
}

func (f *StorePengajuan) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.InstansiID, rule.Required),
		rule.Field(&f.TanggalMulai, rule.Required),
		rule.Field(&f.TanggalSelesai, rule.Required),
		rule.Field(&f.AnggotaNISN, rule.Required, rule.Min(1), rule.Max(5)),
	)
}

func Store(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || (user.Role != "siswa" && user.Role != "admin") {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[StorePengajuan]()
	if err != nil {
		return web.Fail(err)
	}

	mulai, err := time.Parse("2006-01-02", form.TanggalMulai)
	if err != nil {
		return web.Abort(http.StatusUnprocessableEntity)
	}
	selesai, err := time.Parse("2006-01-02", form.TanggalSelesai)
	if err != nil || !selesai.After(mulai) {
		return web.Abort(http.StatusUnprocessableEntity)
	}

	siswaList, err := model.Query[models.User]().
		WhereEq("role", "siswa").
		WhereIn("nisn", form.AnggotaNISN).
		Get(r)
	if err != nil || len(siswaList) != len(form.AnggotaNISN) {
		return web.JSON(map[string]string{"error": "Sebagian NISN tidak valid"}).WithStatus(http.StatusUnprocessableEntity)
	}

	var pengajuanID int64
	err = db.Transaction(r, func(ctx context.Context) error {
		for _, s := range siswaList {
			aktif, qErr := model.Query[models.AnggotaPKL]().
				WhereEq("siswa_user_id", s.ID).
				WhereIn("status", []string{"menunggu_balasan", "diterima"}).
				Exists(ctx)
			if qErr != nil {
				return qErr
			}
			if aktif {
				return fmt.Errorf("siswa %s sudah terdaftar pada pengajuan aktif", s.NISN)
			}
		}

		p := models.PengajuanPKL{
			NomorSurat:     fmt.Sprintf("421.5/%d/PKL-SMK/%d", time.Now().Unix()%10000, time.Now().Year()),
			InstansiID:     form.InstansiID,
			KetuaUserID:    user.ID,
			TanggalMulai:   mulai,
			TanggalSelesai: selesai,
			FaseLinimasa:   "pengajuan",
		}
		if err := model.Create(ctx, &p); err != nil {
			return err
		}
		pengajuanID = p.ID

		for _, s := range siswaList {
			a := models.AnggotaPKL{
				PengajuanID: p.ID,
				SiswaUserID: s.ID,
				Status:      "menunggu_balasan",
			}
			if err := model.Create(ctx, &a); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	return web.RedirectRoute("penempatan.surat", "pengajuan", pengajuanID)
}

func Surat(r *web.Request) *web.Response {
	p, err := model.FromRoute[models.PengajuanPKL](r, "pengajuan")
	if err != nil {
		return web.Fail(err)
	}
	detail, err := model.Query[models.PengajuanPKL]().
		WhereEq("id", p.ID).
		With("instansi", "anggota.siswa").
		First(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Penempatan/SuratPermohonan", inertia.Props{
		"pengajuan": detail,
	})
}

type KonfirmasiBalasan struct {
	AnggotaDiterimaIDs []int64 `json:"anggota_diterima_ids"`
	GuruPembimbingID   int64   `json:"guru_pembimbing_id"`
}

func (f *KonfirmasiBalasan) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AnggotaDiterimaIDs, rule.Required, rule.Min(1)),
		rule.Field(&f.GuruPembimbingID, rule.Required),
	)
}

// Konfirmasi mendukung partial acceptance sekaligus inisialisasi laporan individu.
func Konfirmasi(r *web.Request) *web.Response {
	user := r.User[models.User]()
	p, err := model.FromRoute[models.PengajuanPKL](r, "pengajuan")
	if err != nil {
		return web.Fail(err)
	}
	if user == nil || (user.Role != "admin" && user.ID != p.KetuaUserID) {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[KonfirmasiBalasan]()
	if err != nil {
		return web.Fail(err)
	}

	accepted := make(map[int64]bool, len(form.AnggotaDiterimaIDs))
	for _, id := range form.AnggotaDiterimaIDs {
		accepted[id] = true
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		anggota, err := model.Query[models.AnggotaPKL]().WhereEq("pengajuan_id", p.ID).Get(ctx)
		if err != nil {
			return err
		}
		for _, a := range anggota {
			status := "ditolak_instansi"
			if accepted[a.ID] {
				status = "diterima"
				lap := models.LaporanPKL{
					AnggotaPKLID: a.ID,
					Judul:        "Draf Judul Laporan PKL",
					StatusAkhir:  "progres",
				}
				if err := model.Create(ctx, &lap); err != nil {
					return err
				}
			}
			if _, err := db.Table("anggota_pkl").WhereEq("id", a.ID).Update(ctx, map[string]any{
				"status": status,
			}); err != nil {
				return err
			}
		}

		_, err = db.Table("pengajuan_pkl").WhereEq("id", p.ID).Update(ctx, map[string]any{
			"fase_linimasa":      "pelepasan",
			"guru_pembimbing_id": form.GuruPembimbingID,
		})
		return err
	})

	if err != nil {
		return web.Fail(err)
	}

	if _, err := workflow.Start(r, workflows.LinimasaPKL{PengajuanID: p.ID}); err != nil {
		return web.Fail(err)
	}

	return web.RedirectRoute("penempatan.surat", "pengajuan", p.ID)
}

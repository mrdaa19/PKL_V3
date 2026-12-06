package laporan

import (
	"context"
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/events"
	"app/models"
)

func Show(r *web.Request) *web.Response {
	user := r.User[models.User]()
	lap, err := model.FromRoute[models.LaporanPKL](r, "laporan")
	if err != nil {
		return web.Fail(err)
	}

	if !canAccessLaporan(r, user, lap.ID) {
		return web.Abort(http.StatusForbidden)
	}

	revisiQuery := model.Query[models.RevisiLaporan]().
		WhereEq("laporan_id", lap.ID).
		With("pengirim").
		Latest("created_at")

	return inertia.Render("Laporan/Show", inertia.Props{
		"laporan": inertia.Lazy(func(ctx context.Context) (models.LaporanPKL, error) {
			return model.Query[models.LaporanPKL]().
				WhereEq("id", lap.ID).
				With("anggota.siswa", "anggota.pengajuan").
				First(ctx)
		}).Live(events.LaporanUpdated{LaporanID: lap.ID}),
		"revisi": inertia.Defer(revisiQuery.Get),
		"role":   user.Role,
	})
}

type StoreRevisi struct {
	BabTarget      string  `json:"bab_target"`
	StatusBab      string  `json:"status_bab"`
	FileAtauTautan *string `json:"file_atau_tautan"`
	Catatan        string  `json:"catatan"`
	AccAkhir       bool    `json:"acc_akhir"`
}

func (f *StoreRevisi) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.BabTarget, rule.Required, rule.In("bab_1", "bab_2", "bab_3", "bab_4", "bab_5")),
		rule.Field(&f.StatusBab, rule.Required, rule.In("draf", "revisi", "acc")),
		rule.Field(&f.Catatan, rule.Required),
	)
}

func AddRevisi(r *web.Request) *web.Response {
	user := r.User[models.User]()
	lap, err := model.FromRoute[models.LaporanPKL](r, "laporan")
	if err != nil {
		return web.Fail(err)
	}
	if !canAccessLaporan(r, user, lap.ID) {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[StoreRevisi]()
	if err != nil {
		return web.Fail(err)
	}

	statusBab := form.StatusBab
	if user.Role == "siswa" {
		statusBab = "draf"
	}

	statusAkhir := lap.StatusAkhir
	if user.Role == "guru" && form.AccAkhir {
		statusAkhir = "acc"
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		rev := models.RevisiLaporan{
			LaporanID:      lap.ID,
			PengirimUserID: user.ID,
			BabTarget:      form.BabTarget,
			FileAtauTautan: form.FileAtauTautan,
			Catatan:        form.Catatan,
		}
		if err := model.Create(ctx, &rev); err != nil {
			return err
		}

		_, err := db.Table("laporan_pkl").WhereEq("id", lap.ID).Update(ctx, map[string]any{
			form.BabTarget: statusBab,
			"status_akhir": statusAkhir,
		})
		return err
	})
	if err != nil {
		return web.Fail(err)
	}

	event.Dispatch(r, events.LaporanUpdated{
		LaporanID:   lap.ID,
		StatusAkhir: statusAkhir,
		BabTarget:   form.BabTarget,
	})

	return web.RedirectRoute("laporan.show", "laporan", lap.ID)
}

func canAccessLaporan(ctx context.Context, u *models.User, laporanID int64) bool {
	if u == nil {
		return false
	}
	if u.Role == "admin" {
		return true
	}
	lap, err := model.Query[models.LaporanPKL]().
		WhereEq("id", laporanID).
		With("anggota.pengajuan").
		First(ctx)
	if err != nil || lap.Anggota == nil {
		return false
	}
	if u.Role == "siswa" && lap.Anggota.SiswaUserID == u.ID {
		return true
	}
	if u.Role == "guru" && lap.Anggota.Pengajuan != nil && lap.Anggota.Pengajuan.GuruPembimbingID != nil && *lap.Anggota.Pengajuan.GuruPembimbingID == u.ID {
		return true
	}
	return false
}

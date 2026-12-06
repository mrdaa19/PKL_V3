package jurnal

import (
	"net/http"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// GET /jurnal
func Index(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "siswa" {
		return web.Abort(http.StatusForbidden)
	}

	anggota, err := model.Query[models.AnggotaPKL]().
		WhereEq("siswa_user_id", user.ID).
		WhereEq("status", "diterima").
		With("pengajuan").
		First(r)
	if err != nil {
		return inertia.Render("Jurnal/Index", inertia.Props{
			"aktif":  false,
			"jurnal": []models.JurnalPKL{},
		})
	}

	daftar, err := model.Query[models.JurnalPKL]().
		WhereEq("anggota_pkl_id", anggota.ID).
		Latest("tanggal").
		Limit(50).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Jurnal/Index", inertia.Props{
		"aktif":        anggota.Pengajuan != nil && anggota.Pengajuan.FaseLinimasa == "pelaksanaan",
		"jurnal":       daftar,
		"tanggal_kini": time.Now().Format("2006-01-02"),
	})
}

type StoreJurnal struct {
	KegiatanUtama     string `json:"kegiatan_utama"`
	UraianPekerjaan   string `json:"uraian_pekerjaan"`
	KompetensiTerkait string `json:"kompetensi_terkait"`
}

func (f *StoreJurnal) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.KegiatanUtama, rule.Required, rule.Max(200)),
		rule.Field(&f.UraianPekerjaan, rule.Required),
		rule.Field(&f.KompetensiTerkait, rule.Required, rule.Max(150)),
	)
}

func Store(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "siswa" {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[StoreJurnal]()
	if err != nil {
		return web.Fail(err)
	}

	anggota, err := model.Query[models.AnggotaPKL]().
		WhereEq("siswa_user_id", user.ID).
		WhereEq("status", "diterima").
		With("pengajuan").
		First(r)
	if err != nil || anggota.Pengajuan == nil || anggota.Pengajuan.FaseLinimasa != "pelaksanaan" {
		return web.Abort(http.StatusForbidden)
	}

	j := models.JurnalPKL{
		AnggotaPKLID:      anggota.ID,
		Tanggal:           time.Now().Format("2006-01-02"),
		KegiatanUtama:     form.KegiatanUtama,
		UraianPekerjaan:   form.UraianPekerjaan,
		KompetensiTerkait: form.KompetensiTerkait,
		StatusParaf:       "menunggu",
	}
	if err := model.Create(r, &j); err != nil {
		return web.Fail(err)
	}
	return web.RedirectRoute("jurnal.index")
}

type ParafMassal struct {
	JurnalIDs []int64 `json:"jurnal_ids"`
	Status    string  `json:"status"`
}

func (f *ParafMassal) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.JurnalIDs, rule.Required, rule.Min(1)),
		rule.Field(&f.Status, rule.Required, rule.In("diparaf", "perlu_perbaikan")),
	)
}

func BatchParafDudi(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "pembimbing_dudi" {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[ParafMassal]()
	if err != nil {
		return web.Fail(err)
	}

	_, err = db.Table("jurnal_pkl").
		WhereIn("id", form.JurnalIDs).
		WhereIn("anggota_pkl_id",
			db.Table("anggota_pkl").
				Join("pengajuan_pkl", "pengajuan_pkl.id", "=", "anggota_pkl.pengajuan_id").
				Join("instansi_dudi", "instansi_dudi.id", "=", "pengajuan_pkl.instansi_id").
				WhereEq("instansi_dudi.pembimbing_user_id", user.ID).
				Select("anggota_pkl.id"),
		).
		Update(r, map[string]any{
			"status_paraf":    form.Status,
			"diparaf_oleh_id": user.ID,
		})
	if err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/dudi/jurnal")
}

type StoreCatatanDudi struct {
	AnggotaPKLID int64  `json:"anggota_pkl_id"`
	SkorDisiplin int    `json:"skor_disiplin"`
	SkorTeknis   int    `json:"skor_teknis"`
	Catatan      string `json:"catatan"`
}

func (f *StoreCatatanDudi) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AnggotaPKLID, rule.Required),
		rule.Field(&f.SkorDisiplin, rule.Required, rule.Min(1), rule.Max(100)),
		rule.Field(&f.SkorTeknis, rule.Required, rule.Min(1), rule.Max(100)),
		rule.Field(&f.Catatan, rule.Required),
	)
}

func StoreCatatan(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "pembimbing_dudi" {
		return web.Abort(http.StatusForbidden)
	}
	form, err := r.Validate[StoreCatatanDudi]()
	if err != nil {
		return web.Fail(err)
	}

	c := models.CatatanPembimbingDudi{
		AnggotaPKLID:     form.AnggotaPKLID,
		PembimbingDudiID: user.ID,
		SkorDisiplin:     form.SkorDisiplin,
		SkorTeknis:       form.SkorTeknis,
		Catatan:          form.Catatan,
	}
	if err := model.Create(r, &c); err != nil {
		return web.Fail(err)
	}
	return web.Redirect("/dudi/bimbingan")
}

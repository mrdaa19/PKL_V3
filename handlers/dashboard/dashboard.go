package dashboard

import (
	"net/http"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil {
		return web.Redirect("/login")
	}

	props := inertia.Props{
		"user": user,
	}

	switch user.Role {
	case "siswa":
		anggota, err := model.Query[models.AnggotaPKL]().
			WhereEq("siswa_user_id", user.ID).
			WhereEq("status", "diterima").
			With("pengajuan.instansi", "pengajuan.guru_pembimbing", "laporan").
			First(r)
		if err == nil {
			props["anggota"] = anggota
		}
		instansiList, _ := model.Query[models.InstansiDudi]().Get(r)
		props["instansi_list"] = instansiList

	case "pembimbing_dudi":
		instansi, err := model.Query[models.InstansiDudi]().
			WhereEq("pembimbing_user_id", user.ID).
			First(r)
		if err == nil {
			props["instansi"] = instansi
			pengajuanList, _ := model.Query[models.PengajuanPKL]().
				WhereEq("instansi_id", instansi.ID).
				With("anggota.siswa", "anggota.laporan").
				Get(r)
			props["pengajuan_list"] = pengajuanList

			var anggotaIDs []int64
			for _, p := range pengajuanList {
				for _, a := range p.Anggota {
					anggotaIDs = append(anggotaIDs, a.ID)
				}
			}
			if len(anggotaIDs) > 0 {
				jurnalMenunggu, _ := model.Query[models.JurnalPKL]().
					WhereIn("anggota_pkl_id", anggotaIDs).
					WhereEq("status_paraf", "menunggu").
					Latest("tanggal").
					Get(r)
				props["jurnal_menunggu"] = jurnalMenunggu
			}
		}

	case "guru", "admin":
		pengajuanList, _ := model.Query[models.PengajuanPKL]().
			With("instansi", "guru_pembimbing", "anggota.siswa", "anggota.laporan").
			Latest("created_at").
			Get(r)
		props["pengajuan_list"] = pengajuanList

		instansiList, _ := model.Query[models.InstansiDudi]().Get(r)
		props["instansi_list"] = instansiList
	}

	return inertia.Render("Dashboard", props)
}

func RedirectHome(r *web.Request) *web.Response {
	if r.User[models.User]() != nil {
		return web.Redirect("/dashboard")
	}
	return web.Redirect("/login")
}

func EnsureAuth(r *web.Request) *web.Response {
	return web.Abort(http.StatusUnauthorized)
}

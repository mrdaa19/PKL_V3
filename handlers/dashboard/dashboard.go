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
		anggotaList, _ := model.Query[models.AnggotaPKL]().
			WhereEq("siswa_user_id", user.ID).
			With("pengajuan.instansi", "pengajuan.guru_pembimbing", "laporan").
			Latest("id").
			Get(r)
		props["anggota_list"] = anggotaList
		if len(anggotaList) > 0 {
			akt := anggotaList[0]
			props["anggota"] = akt

			catatanList, _ := model.Query[models.CatatanPembimbingDudi]().
				WhereEq("anggota_pkl_id", akt.ID).
				Latest("id").
				Get(r)
			props["catatan_dudi"] = catatanList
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

				absensiList, _ := model.Query[models.AbsensiPKL]().
					WhereIn("anggota_pkl_id", anggotaIDs).
					Latest("tanggal").
					Limit(30).
					Get(r)
				props["absensi_list"] = absensiList

				catatanList, _ := model.Query[models.CatatanPembimbingDudi]().
					WhereIn("anggota_pkl_id", anggotaIDs).
					Latest("id").
					Get(r)
				props["catatan_dudi"] = catatanList
			}
		}

	case "guru", "admin":
		pengajuanList, _ := model.Query[models.PengajuanPKL]().
			With("instansi", "guru_pembimbing", "anggota.siswa", "anggota.laporan").
			Latest("id").
			Get(r)
		props["pengajuan_list"] = pengajuanList

		instansiList, _ := model.Query[models.InstansiDudi]().Get(r)
		props["instansi_list"] = instansiList

		absensiList, _ := model.Query[models.AbsensiPKL]().
			Latest("tanggal").
			Limit(30).
			Get(r)
		props["absensi_list"] = absensiList

		jurnalList, _ := model.Query[models.JurnalPKL]().
			Latest("tanggal").
			Limit(30).
			Get(r)
		props["jurnal_list"] = jurnalList

		catatanList, _ := model.Query[models.CatatanPembimbingDudi]().
			Latest("id").
			Limit(30).
			Get(r)
		props["catatan_dudi"] = catatanList

		if user.Role == "admin" {
			usersList, _ := model.Query[models.User]().Latest("id").Get(r)
			props["users_list"] = usersList
		}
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

package routes

import (
	"go.laravel.com/routing"

	"app/handlers/absensi"
	"app/handlers/jurnal"
	"app/handlers/laporan"
	"app/handlers/penempatan"
)

// RegisterPKL dipanggil dari routes/web.go bawaan kerangka laravel/go.
func RegisterPKL(route *routing.Router) {
	route.Group(func(auth *routing.Router) {
		auth.Post("/penempatan", penempatan.Store).Name("penempatan.store")
		auth.Get("/penempatan/{pengajuan}/surat", penempatan.Surat).Name("penempatan.surat")
		auth.Post("/penempatan/{pengajuan}/konfirmasi", penempatan.Konfirmasi).Name("penempatan.konfirmasi")

		auth.Get("/absensi", absensi.Index).Name("absensi.index")
		auth.Post("/absensi/check-in", absensi.CheckIn).Name("absensi.checkin")
		auth.Get("/absensi/{absensi}/swafoto", absensi.ShowSwafoto).Name("absensi.swafoto")

		auth.Get("/jurnal", jurnal.Index).Name("jurnal.index")
		auth.Post("/jurnal", jurnal.Store).Name("jurnal.store")
		auth.Post("/dudi/jurnal/paraf", jurnal.BatchParafDudi).Name("dudi.jurnal.paraf")
		auth.Post("/dudi/catatan", jurnal.StoreCatatan).Name("dudi.catatan.store")

		auth.Get("/laporan/{laporan}", laporan.Show).Name("laporan.show")
		auth.Post("/laporan/{laporan}/revisi", laporan.AddRevisi).Name("laporan.revisi")
	})
}

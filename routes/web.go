package routes

import (
	"github.com/goravel/framework/contracts/route"
	"github.com/goravel/framework/facades"

	"goravel/app/http/controllers"
	"goravel/app/http/middleware"
)

func Web() {
	absensiController := controllers.NewAbsensiController()
	jurnalController := controllers.NewJurnalController()

	facades.Route().Middleware(middleware.Auth()).Group(func(router route.Router) {
		// Halaman & upload absensi swafoto
		router.Get("/absensi", absensiController.Index)
		router.Post("/absensi/swafoto", absensiController.UploadSwafoto)
		router.Get("/absensi/{id}/swafoto", absensiController.ShowSwafoto)

		// Halaman & simpan jurnal harian
		router.Get("/jurnal", jurnalController.Index)
		router.Post("/jurnal", jurnalController.Store)
	})
}

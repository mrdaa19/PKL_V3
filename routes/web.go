package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/admin"
	authHandler "app/handlers/auth"
	"app/handlers/dashboard"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", dashboard.RedirectHome)
	route.Get("/login", authHandler.ShowLogin).Name("login")
	route.Post("/login", authHandler.Login).Name("login.post")
	route.Post("/logout", authHandler.Logout).Name("logout")

	route.Group(func(protected *routing.Router) {
		protected.Middleware(auth.Authenticate{})
		protected.Get("/dashboard", dashboard.Index).Name("dashboard")

		// Route Master Data & Kontrol Linimasa (Admin / Guru)
		protected.Post("/admin/instansi", admin.CreateInstansi).Name("admin.instansi.store")
		protected.Post("/admin/users", admin.CreateUser).Name("admin.users.store")
		protected.Post("/admin/pengajuan/{pengajuan}/fase", admin.UpdateFase).Name("admin.pengajuan.fase")

		RegisterPKL(protected)
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}

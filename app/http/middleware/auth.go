package middleware

import (
	"github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/facades"

	"goravel/app/models"
)

// Auth memverifikasi sesi/token pengguna sebelum mengakses halaman absensi dan jurnal.
func Auth() http.Middleware {
	return func(ctx http.Context) {
		var user models.User
		if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
			if ctx.Request().Header("Accept", "") == "application/json" {
				ctx.Request().AbortWithStatusJson(http.StatusUnauthorized, http.Json{
					"message": "Sesi tidak valid. Silakan login kembali.",
				})
				return
			}
			ctx.Response().Redirect(http.StatusFound, "/login").Abort()
			return
		}

		ctx.WithValue("auth_user", user)
		ctx.Request().Next()
	}
}

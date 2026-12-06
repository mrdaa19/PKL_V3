package controllers

import (
	"strings"
	"time"

	"github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/facades"

	"goravel/app/models"
)

type JurnalController struct{}

func NewJurnalController() *JurnalController {
	return &JurnalController{}
}

// GET /jurnal
func (c *JurnalController) Index(ctx http.Context) http.Response {
	var user models.User
	if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
		return ctx.Response().Redirect(http.StatusFound, "/login")
	}

	var daftarJurnal []models.Jurnal
	if err := facades.Orm().Query().
		Where("user_id = ?", user.ID).
		Order("tanggal desc, created_at desc").
		Limit(50).
		Find(&daftarJurnal); err != nil {
		return ctx.Response().Status(http.StatusInternalServerError).String("Gagal memuat halaman jurnal.")
	}

	return ctx.Response().View().Make("jurnal/index.tmpl", map[string]any{
		"user":   user,
		"jurnal": daftarJurnal,
		"today":  time.Now().Format("2006-01-02"),
	})
}

// POST /jurnal
func (c *JurnalController) Store(ctx http.Context) http.Response {
	var user models.User
	if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
		return ctx.Response().Status(http.StatusUnauthorized).Json(http.Json{
			"message": "Sesi tidak valid. Silakan login kembali.",
		})
	}

	judul := strings.TrimSpace(ctx.Request().Input("judul", ""))
	kegiatan := strings.TrimSpace(ctx.Request().Input("kegiatan", ""))
	if len(judul) < 3 || len(judul) > 150 || len(kegiatan) < 5 {
		return ctx.Response().Status(http.StatusUnprocessableEntity).Json(http.Json{
			"message": "Judul (3-150 karakter) dan kegiatan (minimal 5 karakter) wajib diisi.",
		})
	}

	jurnal := models.Jurnal{
		UserID:   user.ID,
		Tanggal:  time.Now().Format("2006-01-02"),
		Judul:    judul,
		Kegiatan: kegiatan,
		Status:   "terkirim",
	}
	if err := facades.Orm().Query().Create(&jurnal); err != nil {
		return ctx.Response().Status(http.StatusInternalServerError).Json(http.Json{
			"message": "Gagal menyimpan jurnal.",
		})
	}

	return ctx.Response().Status(http.StatusCreated).Json(http.Json{
		"message":   "Jurnal berhasil disimpan.",
		"jurnal_id": jurnal.ID,
	})
}

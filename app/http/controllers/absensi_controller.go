package controllers

import (
	"errors"
	stdhttp "net/http"
	"time"

	"github.com/goravel/framework/contracts/http"
	"github.com/goravel/framework/facades"

	"goravel/app/models"
	"goravel/app/services"
)

type AbsensiController struct {
	swafotoService *services.SwafotoService
}

func NewAbsensiController() *AbsensiController {
	return &AbsensiController{
		swafotoService: services.NewSwafotoService(),
	}
}

// GET /absensi
func (c *AbsensiController) Index(ctx http.Context) http.Response {
	var user models.User
	if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
		return ctx.Response().Redirect(http.StatusFound, "/login")
	}

	var riwayat []models.Absensi
	if err := facades.Orm().Query().
		Where("user_id = ?", user.ID).
		Order("created_at desc").
		Limit(30).
		Find(&riwayat); err != nil {
		return ctx.Response().Status(http.StatusInternalServerError).String("Gagal memuat data absensi.")
	}

	return ctx.Response().View().Make("absensi/index.tmpl", map[string]any{
		"user":    user,
		"riwayat": riwayat,
		"today":   time.Now().Format("2006-01-02"),
	})
}

// POST /absensi/swafoto
func (c *AbsensiController) UploadSwafoto(ctx http.Context) http.Response {
	var user models.User
	if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
		return ctx.Response().Status(http.StatusUnauthorized).Json(http.Json{
			"message": "Sesi tidak valid. Silakan login kembali.",
		})
	}

	// Batasi total body request (+512 KB overhead untuk field multipart lain).
	originReq := ctx.Request().Origin()
	originReq.Body = stdhttp.MaxBytesReader(ctx.Response().Origin(), originReq.Body, services.MaxSwafotoBytes+(512<<10))

	if err := originReq.ParseMultipartForm(services.MaxSwafotoBytes); err != nil {
		return ctx.Response().Status(http.StatusRequestEntityTooLarge).Json(http.Json{
			"message": "Ukuran request melebihi batas maksimal 2 MB.",
		})
	}

	_, fileHeader, err := originReq.FormFile("swafoto")
	if err != nil {
		return ctx.Response().Status(http.StatusBadRequest).Json(http.Json{
			"message": "File swafoto wajib diunggah.",
		})
	}

	storagePath, err := c.swafotoService.Store(user.ID, fileHeader)
	if err != nil {
		status := http.StatusInternalServerError
		msg := "Terjadi kesalahan saat menyimpan swafoto."
		if errors.Is(err, services.ErrFileTooLarge) {
			status = http.StatusRequestEntityTooLarge
			msg = err.Error()
		} else if errors.Is(err, services.ErrInvalidMIME) || errors.Is(err, services.ErrCorruptImage) {
			status = http.StatusUnprocessableEntity
			msg = err.Error()
		}
		return ctx.Response().Status(status).Json(http.Json{"message": msg})
	}

	absensi := models.Absensi{
		UserID:      user.ID,
		Tanggal:     time.Now().Format("2006-01-02"),
		SwafotoPath: storagePath,
		Status:      "hadir",
	}
	if err := facades.Orm().Query().Create(&absensi); err != nil {
		_ = c.swafotoService.Delete(storagePath)
		return ctx.Response().Status(http.StatusInternalServerError).Json(http.Json{
			"message": "Gagal mencatat data absensi.",
		})
	}

	return ctx.Response().Status(http.StatusCreated).Json(http.Json{
		"message":    "Absensi swafoto berhasil dicatat.",
		"absensi_id": absensi.ID,
	})
}

// GET /absensi/{id}/swafoto
// Menyajikan file swafoto privat hanya kepada pemilik data atau admin.
func (c *AbsensiController) ShowSwafoto(ctx http.Context) http.Response {
	var user models.User
	if err := facades.Auth(ctx).User(&user); err != nil || user.ID == 0 {
		return ctx.Response().Status(http.StatusUnauthorized).String("Unauthorized")
	}

	absensiID := ctx.Request().RouteInt("id")
	if absensiID <= 0 {
		return ctx.Response().Status(http.StatusBadRequest).String("ID absensi tidak valid")
	}

	var absensi models.Absensi
	if err := facades.Orm().Query().Where("id = ?", absensiID).First(&absensi); err != nil || absensi.ID == 0 {
		return ctx.Response().Status(http.StatusNotFound).String("Data absensi tidak ditemukan")
	}

	if absensi.UserID != user.ID && user.Role != "admin" {
		return ctx.Response().Status(http.StatusForbidden).String("Akses ditolak")
	}

	data, mimeType, err := c.swafotoService.Read(absensi.SwafotoPath)
	if err != nil {
		return ctx.Response().Status(http.StatusNotFound).String("File swafoto tidak tersedia")
	}

	return ctx.Response().
		Header("X-Content-Type-Options", "nosniff").
		Header("Cache-Control", "private, no-store, max-age=0").
		Data(http.StatusOK, mimeType, data)
}

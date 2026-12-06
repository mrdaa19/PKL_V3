package absensi

import (
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/services"
)

var swafotoSvc = services.NewSwafotoService(services.DefaultBaseDir)

// GET /absensi
func Index(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "siswa" {
		return web.Abort(http.StatusForbidden)
	}

	anggota, err := model.Query[models.AnggotaPKL]().
		WhereEq("siswa_user_id", user.ID).
		WhereEq("status", "diterima").
		With("pengajuan.instansi").
		First(r)
	if err != nil {
		return inertia.Render("Absensi/Index", inertia.Props{
			"aktif":   false,
			"riwayat": []models.AbsensiPKL{},
		})
	}

	riwayat, err := model.Query[models.AbsensiPKL]().
		WhereEq("anggota_pkl_id", anggota.ID).
		Latest("tanggal").
		Limit(30).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Absensi/Index", inertia.Props{
		"aktif":        anggota.Pengajuan != nil && anggota.Pengajuan.FaseLinimasa == "pelaksanaan",
		"fase":         anggota.Pengajuan.FaseLinimasa,
		"instansi":     anggota.Pengajuan.Instansi,
		"riwayat":      riwayat,
		"tanggal_kini": time.Now().Format("2006-01-02"),
	})
}

// POST /absensi/check-in (multipart/form-data: status, latitude, longitude, keterangan, swafoto)
func CheckIn(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "siswa" {
		return web.Abort(http.StatusForbidden)
	}

	// Batasi total body request (+512 KB overhead multipart) sebelum parsing.
	r.Body = http.MaxBytesReader(nil, r.Body, services.MaxSwafotoBytes+(512<<10))
	if err := r.ParseMultipartForm(services.MaxSwafotoBytes); err != nil {
		return web.JSON(map[string]string{
			"error": "Ukuran request melebihi batas maksimal 2 MB",
		}).WithStatus(http.StatusRequestEntityTooLarge)
	}

	status := strings.TrimSpace(r.FormValue("status"))
	if status != "hadir" && status != "izin" && status != "sakit" {
		return web.JSON(map[string]string{"error": "Status harus hadir, izin, atau sakit"}).WithStatus(http.StatusUnprocessableEntity)
	}

	lat, errLat := strconv.ParseFloat(r.FormValue("latitude"), 64)
	lon, errLon := strconv.ParseFloat(r.FormValue("longitude"), 64)
	if errLat != nil || errLon != nil || lat < -90 || lat > 90 || lon < -180 || lon > 180 {
		return web.JSON(map[string]string{"error": "Koordinat GPS tidak valid"}).WithStatus(http.StatusUnprocessableEntity)
	}

	anggota, err := model.Query[models.AnggotaPKL]().
		WhereEq("siswa_user_id", user.ID).
		WhereEq("status", "diterima").
		With("pengajuan.instansi").
		First(r)
	if err != nil || anggota.Pengajuan == nil || anggota.Pengajuan.FaseLinimasa != "pelaksanaan" {
		return web.JSON(map[string]string{"error": "Absensi hanya dibuka pada fase pelaksanaan"}).WithStatus(http.StatusForbidden)
	}

	inst := anggota.Pengajuan.Instansi
	if status == "hadir" && inst != nil && inst.Latitude != nil && inst.Longitude != nil {
		jarak := haversineMeters(*inst.Latitude, *inst.Longitude, lat, lon)
		if jarak > float64(inst.RadiusMeter) {
			return web.JSON(map[string]any{
				"error":       "Lokasi berada di luar radius instansi DUDI",
				"jarak_meter": math.Round(jarak),
			}).WithStatus(http.StatusUnprocessableEntity)
		}
	}

	_, fileHeader, err := r.FormFile("swafoto")
	if err != nil {
		return web.JSON(map[string]string{"error": "File swafoto wajib diunggah"}).WithStatus(http.StatusBadRequest)
	}

	relPath, err := swafotoSvc.StoreMultipart(user.ID, fileHeader)
	if err != nil {
		code := http.StatusInternalServerError
		msg := "Gagal menyimpan swafoto"
		if errors.Is(err, services.ErrFileTooLarge) {
			code = http.StatusRequestEntityTooLarge
			msg = err.Error()
		} else if errors.Is(err, services.ErrInvalidMIME) || errors.Is(err, services.ErrCorruptImage) {
			code = http.StatusUnprocessableEntity
			msg = err.Error()
		}
		return web.JSON(map[string]string{"error": msg}).WithStatus(code)
	}

	ketStr := strings.TrimSpace(r.FormValue("keterangan"))
	var ketPtr *string
	if ketStr != "" {
		ketPtr = &ketStr
	}

	now := time.Now()
	absen := models.AbsensiPKL{
		AnggotaPKLID:    anggota.ID,
		Tanggal:         now.Format("2006-01-02"),
		Status:          status,
		JamMasuk:        &now,
		Latitude:        lat,
		Longitude:       lon,
		FotoSwafotoPath: relPath,
		Keterangan:      ketPtr,
	}
	if err := model.Create(r, &absen); err != nil {
		_ = swafotoSvc.Delete(relPath)
		return web.Fail(err)
	}

	return web.RedirectRoute("absensi.index")
}

// GET /absensi/{absensi}/swafoto
func ShowSwafoto(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	item, err := model.FromRoute[models.AbsensiPKL](r, "absensi")
	if err != nil {
		return web.Fail(err)
	}

	detail, err := model.Query[models.AbsensiPKL]().
		WhereEq("id", item.ID).
		With("anggota.pengajuan.instansi").
		First(r)
	if err != nil || detail.Anggota == nil {
		return web.Abort(http.StatusNotFound)
	}

	allowed := user.Role == "admin" ||
		detail.Anggota.SiswaUserID == user.ID ||
		(detail.Anggota.Pengajuan != nil && detail.Anggota.Pengajuan.GuruPembimbingID != nil && *detail.Anggota.Pengajuan.GuruPembimbingID == user.ID) ||
		(detail.Anggota.Pengajuan != nil && detail.Anggota.Pengajuan.Instansi != nil && detail.Anggota.Pengajuan.Instansi.PembimbingUserID != nil && *detail.Anggota.Pengajuan.Instansi.PembimbingUserID == user.ID)
	if !allowed {
		return web.Abort(http.StatusForbidden)
	}

	data, mimeType, err := swafotoSvc.Read(detail.FotoSwafotoPath)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	return (&web.Response{
		Status: http.StatusOK,
		Header: http.Header{"Content-Type": {mimeType}},
		Body:   data,
	}).
		WithHeader("X-Content-Type-Options", "nosniff").
		WithHeader("Cache-Control", "private, no-store, max-age=0")
}

func haversineMeters(lat1, lon1, lat2, lon2 float64) float64 {
	const R = 6371000
	dLat := (lat2 - lat1) * math.Pi / 180
	dLon := (lon2 - lon1) * math.Pi / 180
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*math.Pi/180)*math.Cos(lat2*math.Pi/180)*math.Sin(dLon/2)*math.Sin(dLon/2)
	return 2 * R * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}

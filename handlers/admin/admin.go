package admin

import (
	"net/http"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreInstansi struct {
	Nama             string   `json:"nama"`
	Alamat           string   `json:"alamat"`
	BidangUsaha      string   `json:"bidang_usaha"`
	Latitude         *float64 `json:"latitude"`
	Longitude        *float64 `json:"longitude"`
	RadiusMeter      int      `json:"radius_meter"`
	PembimbingUserID *int64   `json:"pembimbing_user_id"`
}

func (f *StoreInstansi) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Nama, rule.Required),
		rule.Field(&f.Alamat, rule.Required),
		rule.Field(&f.BidangUsaha, rule.Required),
	)
}

func CreateInstansi(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "admin" {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[StoreInstansi]()
	if err != nil {
		return web.Fail(err)
	}

	radius := form.RadiusMeter
	if radius <= 0 {
		radius = 150
	}

	now := time.Now()
	err = db.Table("instansi_dudi").Insert(r, db.Values{
		"nama":               form.Nama,
		"alamat":             form.Alamat,
		"bidang_usaha":       form.BidangUsaha,
		"latitude":           form.Latitude,
		"longitude":          form.Longitude,
		"radius_meter":       radius,
		"pembimbing_user_id": form.PembimbingUserID,
		"created_at":         now,
		"updated_at":         now,
	})
	if err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/dashboard")
}

type StoreUser struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     string `json:"role"`
	NISN     string `json:"nisn"`
	Kelas    string `json:"kelas"`
}

func (f *StoreUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required, rule.Min(6)),
		rule.Field(&f.Role, rule.Required, rule.In("admin", "guru", "pembimbing_dudi", "siswa")),
	)
}

func CreateUser(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || user.Role != "admin" {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[StoreUser]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	now := time.Now()
	vals := db.Values{
		"name":       form.Name,
		"email":      form.Email,
		"password":   hashed,
		"role":       form.Role,
		"created_at": now,
		"updated_at": now,
	}
	if form.NISN != "" {
		vals["nisn"] = form.NISN
	}
	if form.Kelas != "" {
		vals["kelas"] = form.Kelas
	}

	if err := db.Table("users").Insert(r, vals); err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/dashboard")
}

type UpdateFaseForm struct {
	FaseLinimasa string `json:"fase_linimasa"`
}

func UpdateFase(r *web.Request) *web.Response {
	user := r.User[models.User]()
	if user == nil || (user.Role != "admin" && user.Role != "guru") {
		return web.Abort(http.StatusForbidden)
	}

	p, err := model.FromRoute[models.PengajuanPKL](r, "pengajuan")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateFaseForm]()
	if err != nil {
		return web.Fail(err)
	}

	_, err = db.Table("pengajuan_pkl").WhereEq("id", p.ID).Update(r, map[string]any{
		"fase_linimasa": form.FaseLinimasa,
	})
	if err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/dashboard")
}

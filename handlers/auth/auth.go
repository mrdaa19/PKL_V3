package auth

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func ShowLogin(r *web.Request) *web.Response {
	if r.User[models.User]() != nil {
		return web.Redirect("/dashboard")
	}
	return inertia.Render("Auth/Login", inertia.Props{})
}

type LoginForm struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *LoginForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

func Login(r *web.Request) *web.Response {
	form, err := r.Validate[LoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Attempt(r, form.Email, form.Password, form.Remember); err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/dashboard")
}

func Logout(r *web.Request) *web.Response {
	_ = auth.Logout(r)
	return web.Redirect("/login")
}

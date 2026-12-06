package routes

import (
	"go.laravel.com/model"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/models"
)

// RegisterPKLChannels dipanggil dari routes/channels.go bawaan kerangka laravel/go.
func RegisterPKLChannels(channel *routing.Channels) {
	channel.Private("laporan.{laporan}", authorizeLaporan)
}

func authorizeLaporan(r *web.Request, user *models.User) (bool, error) {

	if user == nil {
		return false, nil
	}
	lap, err := model.FromRoute[models.LaporanPKL](r, "laporan")
	if err != nil {
		return false, err
	}
	detail, err := model.Query[models.LaporanPKL]().
		WhereEq("id", lap.ID).
		With("anggota.pengajuan").
		First(r)
	if err != nil || detail.Anggota == nil {
		return false, nil
	}
	return user.Role == "admin" ||
		detail.Anggota.SiswaUserID == user.ID ||
		(detail.Anggota.Pengajuan != nil && detail.Anggota.Pengajuan.GuruPembimbingID != nil && *detail.Anggota.Pengajuan.GuruPembimbingID == user.ID), nil
}

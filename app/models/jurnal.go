package models

import "github.com/goravel/framework/database/orm"

type Jurnal struct {
	orm.Model
	UserID   uint   `gorm:"index;not null" json:"user_id"`
	Tanggal  string `gorm:"size:10;index;not null" json:"tanggal"`
	Judul    string `gorm:"size:150;not null" json:"judul"`
	Kegiatan string `gorm:"type:text;not null" json:"kegiatan"`
	Status   string `gorm:"size:32;default:terkirim;not null" json:"status"`
}

package models

import "github.com/goravel/framework/database/orm"

type Absensi struct {
	orm.Model
	UserID      uint   `gorm:"index;not null" json:"user_id"`
	Tanggal     string `gorm:"size:10;index;not null" json:"tanggal"`
	SwafotoPath string `gorm:"size:255;not null" json:"-"`
	Status      string `gorm:"size:32;default:hadir;not null" json:"status"`
}

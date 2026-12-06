package models

import "github.com/goravel/framework/database/orm"

type User struct {
	orm.Model
	Name     string `gorm:"size:120;not null" json:"name"`
	Email    string `gorm:"size:180;uniqueIndex;not null" json:"email"`
	Password string `gorm:"size:255;not null" json:"-"`
	Role     string `gorm:"size:32;default:user;not null" json:"role"`
}

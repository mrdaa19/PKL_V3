package migrations

import (
	"github.com/goravel/framework/contracts/database/schema"
	"github.com/goravel/framework/facades"
)

type M20261206000001CreateAbsensisTable struct{}

func (r *M20261206000001CreateAbsensisTable) Signature() string {
	return "20261206000001_create_absensis_table"
}

func (r *M20261206000001CreateAbsensisTable) Up() error {
	if facades.Schema().HasTable("absensis") {
		return nil
	}

	return facades.Schema().Create("absensis", func(table schema.Blueprint) {
		table.ID()
		table.UnsignedBigInteger("user_id")
		table.String("tanggal", 10)
		table.String("swafoto_path", 255)
		table.String("status", 32).Default("hadir")
		table.Timestamps()

		table.Index("user_id")
		table.Index("tanggal")
	})
}

func (r *M20261206000001CreateAbsensisTable) Down() error {
	return facades.Schema().DropIfExists("absensis")
}

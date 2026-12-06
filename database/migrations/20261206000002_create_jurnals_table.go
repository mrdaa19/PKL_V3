package migrations

import (
	"github.com/goravel/framework/contracts/database/schema"
	"github.com/goravel/framework/facades"
)

type M20261206000002CreateJurnalsTable struct{}

func (r *M20261206000002CreateJurnalsTable) Signature() string {
	return "20261206000002_create_jurnals_table"
}

func (r *M20261206000002CreateJurnalsTable) Up() error {
	if facades.Schema().HasTable("jurnals") {
		return nil
	}

	return facades.Schema().Create("jurnals", func(table schema.Blueprint) {
		table.ID()
		table.UnsignedBigInteger("user_id")
		table.String("tanggal", 10)
		table.String("judul", 150)
		table.Text("kegiatan")
		table.String("status", 32).Default("terkirim")
		table.Timestamps()

		table.Index("user_id")
		table.Index("tanggal")
	})
}

func (r *M20261206000002CreateJurnalsTable) Down() error {
	return facades.Schema().DropIfExists("jurnals")
}

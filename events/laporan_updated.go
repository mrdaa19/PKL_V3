package events

import (
	"fmt"

	"go.laravel.com/broadcast"
)

type LaporanUpdated struct {
	LaporanID   int64  `json:"laporan_id"`
	StatusAkhir string `json:"status_akhir"`
	BabTarget   string `json:"bab_target"`
}

func (e LaporanUpdated) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("laporan.%d", e.LaporanID)),
	}
}

package workflows

import (
	"context"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/workflow"

	"app/models"
)

type LinimasaPKL struct {
	PengajuanID int64 `json:"pengajuan_id"`
}

func (w LinimasaPKL) Handle(run *workflow.Run) error {
	p, err := run.Step("load pengajuan", func(ctx context.Context) (models.PengajuanPKL, error) {
		return model.Find[models.PengajuanPKL](ctx, w.PengajuanID)
	})
	if err != nil {
		return err
	}

	if d := time.Until(p.TanggalMulai); d > 0 {
		if err := run.Sleep(d); err != nil {
			return err
		}
	}

	if err := run.Do("set pelaksanaan", func(ctx context.Context) error {
		_, err := db.Table("pengajuan_pkl").WhereEq("id", w.PengajuanID).Update(ctx, map[string]any{
			"fase_linimasa": "pelaksanaan",
		})
		return err
	}); err != nil {
		return err
	}

	if d := time.Until(p.TanggalSelesai); d > 0 {
		if err := run.Sleep(d); err != nil {
			return err
		}
	}

	return run.Do("set penarikan", func(ctx context.Context) error {
		_, err := db.Table("pengajuan_pkl").WhereEq("id", w.PengajuanID).Update(ctx, map[string]any{
			"fase_linimasa": "penarikan",
		})
		return err
	})
}

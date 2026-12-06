package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createSimPklTables(ctx context.Context) error {
	if err := schema.Alter(ctx, "users", func(t *schema.Blueprint) {
		t.String("nisn").Nullable()
		t.String("kelas").Nullable()
		t.String("role").Default("siswa")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "instansi_dudi", func(t *schema.Blueprint) {
		t.ID()
		t.String("nama")
		t.String("alamat")
		t.String("bidang_usaha")
		t.Float("latitude").Nullable()
		t.Float("longitude").Nullable()
		t.Integer("radius_meter").Default(150)
		t.ForeignID("pembimbing_user_id").Nullable().References("users", "id").NullOnDelete()
		t.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "pengajuan_pkl", func(t *schema.Blueprint) {
		t.ID()
		t.String("nomor_surat").Unique()
		t.ForeignID("instansi_id").References("instansi_dudi", "id").CascadeOnDelete()
		t.ForeignID("ketua_user_id").References("users", "id").CascadeOnDelete()
		t.ForeignID("guru_pembimbing_id").Nullable().References("users", "id").NullOnDelete()
		t.Date("tanggal_mulai")
		t.Date("tanggal_selesai")
		// pengajuan | pelepasan | pelaksanaan | penarikan | selesai
		t.String("fase_linimasa").Default("pengajuan")
		t.String("bukti_balasan_path").Nullable()
		t.Timestamps()
		t.Index("fase_linimasa", "tanggal_mulai")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "anggota_pkl", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("pengajuan_id").References("pengajuan_pkl", "id").CascadeOnDelete()
		t.ForeignID("siswa_user_id").References("users", "id").CascadeOnDelete()
		// menunggu_balasan | diterima | ditolak_instansi
		t.String("status").Default("menunggu_balasan")
		t.Timestamps()
		t.Unique("pengajuan_id", "siswa_user_id")
		t.Index("siswa_user_id", "status")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "absensi_pkl", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("anggota_pkl_id").References("anggota_pkl", "id").CascadeOnDelete()
		t.Date("tanggal")
		// hadir | izin | sakit | alpha
		t.String("status")
		t.Timestamp("jam_masuk").Nullable()
		t.Timestamp("jam_pulang").Nullable()
		t.Float("latitude")
		t.Float("longitude")
		t.String("foto_swafoto_path")
		t.Text("keterangan").Nullable()
		t.Timestamps()
		t.Unique("anggota_pkl_id", "tanggal")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "jurnal_pkl", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("anggota_pkl_id").References("anggota_pkl", "id").CascadeOnDelete()
		t.Date("tanggal")
		t.String("kegiatan_utama")
		t.Text("uraian_pekerjaan")
		t.String("kompetensi_terkait")
		// menunggu | diparaf | perlu_perbaikan
		t.String("status_paraf").Default("menunggu")
		t.ForeignID("diparaf_oleh_id").Nullable().References("users", "id").NullOnDelete()
		t.Text("komentar_guru").Nullable()
		t.Timestamps()
		t.Index("anggota_pkl_id", "tanggal")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "catatan_pembimbing_dudi", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("anggota_pkl_id").References("anggota_pkl", "id").CascadeOnDelete()
		t.ForeignID("pembimbing_dudi_id").References("users", "id").CascadeOnDelete()
		t.Integer("skor_disiplin")
		t.Integer("skor_teknis")
		t.Text("catatan")
		t.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "laporan_pkl", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("anggota_pkl_id").Unique().References("anggota_pkl", "id").CascadeOnDelete()
		t.String("judul")
		// belum_mulai | draf | revisi | acc
		t.String("bab_1").Default("belum_mulai")
		t.String("bab_2").Default("belum_mulai")
		t.String("bab_3").Default("belum_mulai")
		t.String("bab_4").Default("belum_mulai")
		t.String("bab_5").Default("belum_mulai")
		// progres | siap_sidang | acc
		t.String("status_akhir").Default("progres")
		t.Timestamps()
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "revisi_laporan", func(t *schema.Blueprint) {
		t.ID()
		t.ForeignID("laporan_id").References("laporan_pkl", "id").CascadeOnDelete()
		t.ForeignID("pengirim_user_id").References("users", "id").CascadeOnDelete()
		t.String("bab_target")
		t.String("file_atau_tautan").Nullable()
		t.Text("catatan")
		t.Timestamps()
		t.Index("laporan_id", "created_at")
	})
}

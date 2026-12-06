package models

import "time"

type InstansiDudi struct {
	ID               int64     `json:"id"`
	Nama             string    `json:"nama"`
	Alamat           string    `json:"alamat"`
	BidangUsaha      string    `json:"bidang_usaha"`
	Latitude         *float64  `json:"latitude"`
	Longitude        *float64  `json:"longitude"`
	RadiusMeter      int       `json:"radius_meter"`
	PembimbingUserID *int64    `json:"pembimbing_user_id"`
	Pembimbing       *User     `json:"pembimbing,omitzero" model:"belongs_to"`
	CreatedAt        time.Time `json:"created_at"`
}

type PengajuanPKL struct {
	ID               int64         `json:"id"`
	NomorSurat       string        `json:"nomor_surat"`
	InstansiID       int64         `json:"instansi_id"`
	KetuaUserID      int64         `json:"ketua_user_id"`
	GuruPembimbingID *int64        `json:"guru_pembimbing_id"`
	TanggalMulai     time.Time     `json:"tanggal_mulai"`
	TanggalSelesai   time.Time     `json:"tanggal_selesai"`
	FaseLinimasa     string        `json:"fase_linimasa"`
	BuktiBalasanPath *string       `json:"bukti_balasan_path"`
	CreatedAt        time.Time     `json:"created_at"`
	UpdatedAt        time.Time     `json:"updated_at"`
	Instansi         *InstansiDudi `json:"instansi,omitzero" model:"belongs_to"`
	GuruPembimbing   *User         `json:"guru_pembimbing,omitzero" model:"belongs_to"`
	Anggota          []AnggotaPKL  `json:"anggota,omitzero" model:"has_many"`
}

type AnggotaPKL struct {
	ID          int64         `json:"id"`
	PengajuanID int64         `json:"pengajuan_id"`
	SiswaUserID int64         `json:"siswa_user_id"`
	Status      string        `json:"status"`
	Pengajuan   *PengajuanPKL `json:"pengajuan,omitzero" model:"belongs_to"`
	Siswa       *User         `json:"siswa,omitzero" model:"belongs_to"`
	Laporan     *LaporanPKL   `json:"laporan,omitzero" model:"has_one"`
}

type AbsensiPKL struct {
	ID              int64       `json:"id"`
	AnggotaPKLID    int64       `json:"anggota_pkl_id"`
	Tanggal         string      `json:"tanggal"`
	Status          string      `json:"status"`
	JamMasuk        *time.Time  `json:"jam_masuk"`
	JamPulang       *time.Time  `json:"jam_pulang"`
	Latitude        float64     `json:"latitude"`
	Longitude       float64     `json:"longitude"`
	FotoSwafotoPath string      `json:"-"`
	Keterangan      *string     `json:"keterangan"`
	Anggota         *AnggotaPKL `json:"anggota,omitzero" model:"belongs_to"`
}

type JurnalPKL struct {
	ID                int64     `json:"id"`
	AnggotaPKLID      int64     `json:"anggota_pkl_id"`
	Tanggal           string    `json:"tanggal"`
	KegiatanUtama     string    `json:"kegiatan_utama"`
	UraianPekerjaan   string    `json:"uraian_pekerjaan"`
	KompetensiTerkait string    `json:"kompetensi_terkait"`
	StatusParaf       string    `json:"status_paraf"`
	DiparafOlehID     *int64    `json:"diparaf_oleh_id"`
	KomentarGuru      *string   `json:"komentar_guru"`
	CreatedAt         time.Time `json:"created_at"`
}

type CatatanPembimbingDudi struct {
	ID               int64     `json:"id"`
	AnggotaPKLID     int64     `json:"anggota_pkl_id"`
	PembimbingDudiID int64     `json:"pembimbing_dudi_id"`
	SkorDisiplin     int       `json:"skor_disiplin"`
	SkorTeknis       int       `json:"skor_teknis"`
	Catatan          string    `json:"catatan"`
	CreatedAt        time.Time `json:"created_at"`
}

type LaporanPKL struct {
	ID           int64           `json:"id"`
	AnggotaPKLID int64           `json:"anggota_pkl_id"`
	Judul        string          `json:"judul"`
	Bab1         string          `json:"bab_1"`
	Bab2         string          `json:"bab_2"`
	Bab3         string          `json:"bab_3"`
	Bab4         string          `json:"bab_4"`
	Bab5         string          `json:"bab_5"`
	StatusAkhir  string          `json:"status_akhir"`
	Anggota      *AnggotaPKL     `json:"anggota,omitzero" model:"belongs_to"`
	Revisi       []RevisiLaporan `json:"revisi,omitzero" model:"has_many"`
}

type RevisiLaporan struct {
	ID             int64     `json:"id"`
	LaporanID      int64     `json:"laporan_id"`
	PengirimUserID int64     `json:"pengirim_user_id"`
	BabTarget      string    `json:"bab_target"`
	FileAtauTautan *string   `json:"file_atau_tautan"`
	Catatan        string    `json:"catatan"`
	CreatedAt      time.Time `json:"created_at"`
	Pengirim       *User     `json:"pengirim,omitzero" model:"belongs_to"`
}

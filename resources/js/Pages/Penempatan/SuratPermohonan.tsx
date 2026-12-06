import React from 'react';

interface Anggota {
  id: number;
  status: string;
  siswa: { name: string; nisn: string; kelas: string };
}

interface Props {
  pengajuan: {
    id: number;
    nomor_surat: string;
    fase_linimasa: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    instansi: { nama: string; alamat: string };
    anggota: Anggota[];
  };
}

const FASE = ['pengajuan', 'pelepasan', 'pelaksanaan', 'penarikan', 'selesai'];

export default function SuratPermohonan({ pengajuan }: Props) {
  const activeIdx = FASE.indexOf(pengajuan.fase_linimasa);

  return (
    <div className="min-h-screen bg-stone-100 py-8 px-4 text-slate-900 print:bg-white print:p-0">
      <div className="mx-auto mb-6 max-w-3xl space-y-4 print:hidden">
        <div className="flex items-center justify-between border-b border-stone-300 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
              Dokumen Penempatan PKL
            </p>
            <h1 className="text-xl font-bold tracking-tight">{pengajuan.nomor_surat}</h1>
          </div>
          <button
            onClick={() => window.print()}
            className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Cetak Surat A4
          </button>
        </div>

        <ol className="grid grid-cols-5 gap-2">
          {FASE.map((step, i) => (
            <li
              key={step}
              className={`border-t-2 pt-2 text-xs font-medium capitalize ${
                i <= activeIdx
                  ? 'border-emerald-800 text-emerald-900'
                  : 'border-stone-300 text-stone-400'
              }`}
            >
              {i + 1}. {step}
            </li>
          ))}
        </ol>
      </div>

      <article className="mx-auto max-w-[210mm] bg-white p-12 shadow-sm print:shadow-none print:p-8 font-serif leading-relaxed">
        <header className="border-b-4 border-double border-slate-900 pb-4 text-center">
          <p className="text-sm font-bold uppercase tracking-wider">Pemerintah Provinsi Jawa Tengah</p>
          <h2 className="text-xl font-bold uppercase">SMK Negeri Percontohan</h2>
          <p className="text-xs">Jl. Pendidikan No. 1, Semarang — Telp. (024) 7654321</p>
        </header>

        <div className="mt-6 flex justify-between text-sm">
          <div>
            <p>Nomor : {pengajuan.nomor_surat}</p>
            <p>Perihal : <strong>Permohonan Praktik Kerja Lapangan (PKL)</strong></p>
          </div>
          <p>Kepada Yth. Pimpinan {pengajuan.instansi.nama}</p>
        </div>

        <p className="mt-6 text-sm">
          Dengan hormat, kami mengajukan permohonan pelaksanaan PKL periode{' '}
          <strong>{pengajuan.tanggal_mulai.slice(0, 10)}</strong> s.d.{' '}
          <strong>{pengajuan.tanggal_selesai.slice(0, 10)}</strong> bagi peserta didik berikut:
        </p>

        <table className="mt-4 w-full border-collapse border border-slate-800 text-sm">
          <thead>
            <tr className="bg-stone-100 text-left">
              <th className="border border-slate-800 px-3 py-2 w-10">No</th>
              <th className="border border-slate-800 px-3 py-2">Nama Siswa</th>
              <th className="border border-slate-800 px-3 py-2">NISN</th>
              <th className="border border-slate-800 px-3 py-2">Kelas</th>
            </tr>
          </thead>
          <tbody>
            {pengajuan.anggota.map((a, idx) => (
              <tr key={a.id}>
                <td className="border border-slate-800 px-3 py-1.5">{idx + 1}</td>
                <td className="border border-slate-800 px-3 py-1.5">{a.siswa.name}</td>
                <td className="border border-slate-800 px-3 py-1.5 font-mono">{a.siswa.nisn}</td>
                <td className="border border-slate-800 px-3 py-1.5">{a.siswa.kelas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </div>
  );
}

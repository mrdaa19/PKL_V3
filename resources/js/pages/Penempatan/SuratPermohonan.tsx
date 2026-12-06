import React, { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';

export default function SuratPermohonan({ auth, pengajuan }: any) {
    const anggotaList = pengajuan?.anggota ?? [];
    const [selectedAnggota, setSelectedAnggota] = useState<number[]>(
        anggotaList.map((a: any) => a.id)
    );

    const { data, setData, post, processing, errors } = useForm({
        anggota_diterima_ids: anggotaList.map((a: any) => a.id),
        guru_pembimbing_id: pengajuan?.guru_pembimbing_id || 2,
    });

    const toggleAnggota = (id: number) => {
        const next = selectedAnggota.includes(id)
            ? selectedAnggota.filter((x) => x !== id)
            : [...selectedAnggota, id];
        setSelectedAnggota(next);
        setData('anggota_diterima_ids', next);
    };

    const handleKonfirmasi = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/penempatan/${pengajuan.id}/konfirmasi`);
    };

    const user = auth?.user;
    const canConfirm =
        pengajuan?.fase_linimasa === 'pengajuan' &&
        (user?.role === 'admin' || user?.id === pengajuan?.ketua_user_id);

    return (
        <AppLayout user={user} title="Surat Permohonan & Konfirmasi Penempatan PKL">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <Link href="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
                    ← Kembali ke Dashboard
                </Link>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900"
                >
                    Cetak / Simpan PDF Surat
                </button>
            </div>

            {/* Pratinjau Dokumen Surat */}
            <div className="rounded-xl border border-slate-300 bg-white p-8 shadow-sm print:border-none print:shadow-none">
                <div className="border-b-2 border-slate-900 pb-4 text-center">
                    <div className="text-xs font-semibold uppercase tracking-widest text-slate-600">
                        Pemerintah Provinsi Jawa Tengah • Dinas Pendidikan dan Kebudayaan
                    </div>
                    <h2 className="mt-1 text-xl font-bold uppercase text-slate-900">
                        SMK Negeri Teknologi Nusantara
                    </h2>
                    <p className="text-xs text-slate-600">
                        Jl. Pendidikan No. 45, Semarang • Telp. (024) 7654321
                    </p>
                </div>

                <div className="mt-6 flex justify-between text-sm">
                    <div>
                        <p>Nomor : <strong>{pengajuan?.nomor_surat}</strong></p>
                        <p>Lamp. : 1 (Satu) Berkas</p>
                        <p>Hal : <strong>Permohonan Praktik Kerja Lapangan (PKL)</strong></p>
                    </div>
                    <div className="text-right">
                        <p>Fase Linimasa:</p>
                        <span className="inline-block rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold uppercase text-indigo-700">
                            {pengajuan?.fase_linimasa}
                        </span>
                    </div>
                </div>

                <div className="mt-6 text-sm">
                    <p>Kepada Yth.</p>
                    <p className="font-bold">Pimpinan {pengajuan?.instansi?.nama}</p>
                    <p>{pengajuan?.instansi?.alamat}</p>
                </div>

                <div className="mt-6 space-y-3 text-sm leading-relaxed text-slate-800">
                    <p>Dengan hormat,</p>
                    <p>
                        Sehubungan dengan program kurikulum Praktik Kerja Lapangan (PKL) Tahun Ajaran 2026,
                        bersama ini kami mengajukan permohonan agar siswa-siswi kami berikut dapat diterima
                        melaksanakan PKL pada instansi yang Bapak/Ibu pimpin mulai tanggal{' '}
                        <strong>{pengajuan?.tanggal_mulai?.slice(0, 10)}</strong> s.d.{' '}
                        <strong>{pengajuan?.tanggal_selesai?.slice(0, 10)}</strong>:
                    </p>

                    <table className="my-4 w-full border-collapse border border-slate-400 text-left text-sm">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="border border-slate-400 px-3 py-2">No</th>
                                <th className="border border-slate-400 px-3 py-2">NISN</th>
                                <th className="border border-slate-400 px-3 py-2">Nama Siswa</th>
                                <th className="border border-slate-400 px-3 py-2">Kelas</th>
                                <th className="border border-slate-400 px-3 py-2">Status Balasan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {anggotaList.map((a: any, idx: number) => (
                                <tr key={a.id}>
                                    <td className="border border-slate-400 px-3 py-2">{idx + 1}</td>
                                    <td className="border border-slate-400 px-3 py-2">{a.siswa?.nisn}</td>
                                    <td className="border border-slate-400 px-3 py-2 font-medium">{a.siswa?.name}</td>
                                    <td className="border border-slate-400 px-3 py-2">{a.siswa?.kelas}</td>
                                    <td className="border border-slate-400 px-3 py-2 uppercase text-xs font-semibold">
                                        {a.status}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <p>
                        Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu,
                        kami ucapkan terima kasih.
                    </p>
                </div>
            </div>

            {/* Form Konfirmasi Balasan DUDI */}
            {canConfirm && (
                <form
                    onSubmit={handleKonfirmasi}
                    className="mt-6 space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-6 shadow-sm print:hidden"
                >
                    <h3 className="text-lg font-bold text-slate-900">
                        Konfirmasi Surat Balasan dari DUDI
                    </h3>
                    <p className="text-sm text-slate-600">
                        Pilih siswa yang diterima oleh instansi DUDI dan tentukan ID Guru Pembimbing untuk
                        mengaktifkan fase pelepasan & draf laporan PKL.
                    </p>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                            Siswa yang Diterima (Partial / Penuh):
                        </label>
                        <div className="space-y-2">
                            {anggotaList.map((a: any) => (
                                <label
                                    key={a.id}
                                    className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedAnggota.includes(a.id)}
                                        onChange={() => toggleAnggota(a.id)}
                                    />
                                    <span>
                                        <strong>{a.siswa?.name}</strong> (NISN: {a.siswa?.nisn} • {a.siswa?.kelas})
                                    </span>
                                </label>
                            ))}
                        </div>
                        {errors.anggota_diterima_ids && (
                            <p className="mt-1 text-xs text-red-600">{errors.anggota_diterima_ids}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">
                            ID Guru Pembimbing (Default: 2 - Budi Santoso, S.Kom.)
                        </label>
                        <input
                            type="number"
                            value={data.guru_pembimbing_id}
                            onChange={(e) => setData('guru_pembimbing_id', Number(e.target.value))}
                            className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                            required
                        />
                        {errors.guru_pembimbing_id && (
                            <p className="mt-1 text-xs text-red-600">{errors.guru_pembimbing_id}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={processing || selectedAnggota.length === 0}
                        className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                        {processing ? 'Memproses Konfirmasi...' : 'Konfirmasi Diterima & Mulai Linimasa PKL'}
                    </button>
                </form>
            )}
        </AppLayout>
    );
}

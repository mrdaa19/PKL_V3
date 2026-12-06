import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '../components/AppLayout';

export default function Dashboard({ user, anggota, instansi, pengajuan_list = [], jurnal_menunggu = [] }: any) {
    const [selectedJurnal, setSelectedJurnal] = useState<number[]>([]);
    const [catatanForm, setCatatanForm] = useState({ anggota_pkl_id: '', skor_disiplin: 85, skor_teknis: 85, catatan: '' });

    const toggleJurnal = (id: number) => {
        setSelectedJurnal((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleParafBatch = (status: 'diparaf' | 'perlu_perbaikan') => {
        if (selectedJurnal.length === 0) return;
        router.post('/dudi/jurnal/paraf', { jurnal_ids: selectedJurnal, status });
        setSelectedJurnal([]);
    };

    const handleSimpanCatatan = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/dudi/catatan', {
            ...catatanForm,
            anggota_pkl_id: Number(catatanForm.anggota_pkl_id),
        });
        setCatatanForm({ anggota_pkl_id: '', skor_disiplin: 85, skor_teknis: 85, catatan: '' });
    };

    return (
        <AppLayout user={user} title={`Dashboard ${user?.role?.toUpperCase()}`}>
            {user?.role === 'siswa' && (
                <div className="space-y-6">
                    {anggota ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase text-emerald-700">
                                        Fase: {anggota.pengajuan?.fase_linimasa}
                                    </span>
                                    <h2 className="mt-2 text-xl font-bold text-slate-900">
                                        {anggota.pengajuan?.instansi?.nama}
                                    </h2>
                                    <p className="text-sm text-slate-600">{anggota.pengajuan?.instansi?.alamat}</p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        No. Surat: {anggota.pengajuan?.nomor_surat} • Guru Pembimbing:{' '}
                                        {anggota.pengajuan?.guru_pembimbing?.name ?? '-'}
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    <Link
                                        href="/absensi"
                                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                                    >
                                        Check-In Absensi
                                    </Link>
                                    <Link
                                        href="/jurnal"
                                        className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
                                    >
                                        Isi Jurnal Harian
                                    </Link>
                                    {anggota.laporan && (
                                        <Link
                                            href={`/laporan/${anggota.laporan.id}`}
                                            className="rounded-lg border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                                        >
                                            Bimbingan Laporan
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-800">
                            Anda belum terdaftar pada penempatan PKL aktif.
                        </div>
                    )}
                </div>
            )}

            {user?.role === 'pembimbing_dudi' && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-bold text-slate-900">Instansi: {instansi?.nama ?? '-'}</h2>
                        <p className="text-sm text-slate-600">{instansi?.alamat}</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-base font-bold">Jurnal Siswa Menunggu Paraf ({jurnal_menunggu.length})</h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleParafBatch('diparaf')}
                                    className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Paraf Terpilih
                                </button>
                                <button
                                    onClick={() => handleParafBatch('perlu_perbaikan')}
                                    className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                                >
                                    Minta Perbaikan
                                </button>
                            </div>
                        </div>
                        {jurnal_menunggu.length === 0 ? (
                            <p className="text-sm text-slate-500">Tidak ada jurnal menunggu paraf.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {jurnal_menunggu.map((j: any) => (
                                    <label key={j.id} className="flex items-start gap-3 py-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedJurnal.includes(j.id)}
                                            onChange={() => toggleJurnal(j.id)}
                                            className="mt-1"
                                        />
                                        <div>
                                            <div className="text-sm font-semibold">{j.kegiatan_utama}</div>
                                            <div className="text-xs text-slate-500">{j.tanggal} • {j.kompetensi_terkait}</div>
                                            <p className="mt-1 text-sm text-slate-700">{j.uraian_pekerjaan}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSimpanCatatan} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                        <h3 className="text-base font-bold">Input Penilaian / Catatan Pembimbing DUDI</h3>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium">ID Anggota PKL</label>
                                <input
                                    type="number"
                                    required
                                    value={catatanForm.anggota_pkl_id}
                                    onChange={(e) => setCatatanForm({ ...catatanForm, anggota_pkl_id: e.target.value })}
                                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                    placeholder="Contoh: 1"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">Skor Disiplin (0-100)</label>
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    required
                                    value={catatanForm.skor_disiplin}
                                    onChange={(e) => setCatatanForm({ ...catatanForm, skor_disiplin: Number(e.target.value) })}
                                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">Skor Teknis (0-100)</label>
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    required
                                    value={catatanForm.skor_teknis}
                                    onChange={(e) => setCatatanForm({ ...catatanForm, skor_teknis: Number(e.target.value) })}
                                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium">Catatan Evaluasi</label>
                            <textarea
                                required
                                value={catatanForm.catatan}
                                onChange={(e) => setCatatanForm({ ...catatanForm, catatan: e.target.value })}
                                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                rows={2}
                            />
                        </div>
                        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                            Simpan Evaluasi
                        </button>
                    </form>
                </div>
            )}

            {(user?.role === 'guru' || user?.role === 'admin') && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">Daftar Penempatan & Bimbingan PKL</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">No. Surat</th>
                                    <th className="px-4 py-3">Instansi DUDI</th>
                                    <th className="px-4 py-3">Fase</th>
                                    <th className="px-4 py-3">Peserta & Laporan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {pengajuan_list.map((p: any) => (
                                    <tr key={p.id}>
                                        <td className="px-4 py-3 font-medium">{p.nomor_surat}</td>
                                        <td className="px-4 py-3">{p.instansi?.nama}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                                {p.fase_linimasa}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {p.anggota?.map((a: any) => (
                                                <div key={a.id} className="flex items-center gap-2 py-1">
                                                    <span>{a.siswa?.name} ({a.siswa?.kelas})</span>
                                                    {a.laporan && (
                                                        <Link
                                                            href={`/laporan/${a.laporan.id}`}
                                                            className="text-xs font-semibold text-indigo-600 underline"
                                                        >
                                                            Review Laporan
                                                        </Link>
                                                    )}
                                                </div>
                                            ))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

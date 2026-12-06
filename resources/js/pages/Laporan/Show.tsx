import React from 'react';
import { useForm } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';

export default function LaporanShow({ auth, laporan, revisi = [], role }: any) {
    const { data, setData, post, processing, reset } = useForm({
        bab_target: 'bab_2',
        status_bab: role === 'guru' ? 'acc' : 'draf',
        file_atau_tautan: '',
        catatan: '',
        acc_akhir: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!laporan?.id) return;
        post(`/laporan/${laporan.id}/revisi`, {
            onSuccess: () => reset('catatan', 'file_atau_tautan'),
        });
    };

    const babs = [
        { key: 'bab_1', label: 'BAB I - Pendahuluan', status: laporan?.bab_1 },
        { key: 'bab_2', label: 'BAB II - Profil Instansi', status: laporan?.bab_2 },
        { key: 'bab_3', label: 'BAB III - Pelaksanaan PKL', status: laporan?.bab_3 },
        { key: 'bab_4', label: 'BAB IV - Pembahasan', status: laporan?.bab_4 },
        { key: 'bab_5', label: 'BAB V - Penutup', status: laporan?.bab_5 },
    ];

    return (
        <AppLayout user={auth?.user} title="Bimbingan & Progres Laporan PKL">
            {!laporan ? (
                <p className="text-sm text-slate-500">Memuat data laporan...</p>
            ) : (
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">{laporan.judul}</h2>
                                <p className="text-sm text-slate-600">
                                    Penyusun: {laporan.anggota?.siswa?.name} ({laporan.anggota?.siswa?.kelas})
                                </p>
                            </div>
                            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase text-indigo-700">
                                Status Akhir: {laporan.status_akhir}
                            </span>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-5">
                            {babs.map((b) => (
                                <div key={b.key} className="rounded-lg border border-slate-200 p-3">
                                    <div className="text-xs font-semibold text-slate-500">{b.label}</div>
                                    <div className="mt-1 text-sm font-bold uppercase text-indigo-700">{b.status}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="text-lg font-bold">
                                {role === 'guru' ? 'Beri Review / ACC Bab' : 'Kirim Draf / Perbaikan Bab'}
                            </h3>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Target Bab</label>
                                <select
                                    value={data.bab_target}
                                    onChange={(e) => setData('bab_target', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    {babs.map((b) => (
                                        <option key={b.key} value={b.key}>
                                            {b.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {role === 'guru' && (
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Keputusan Status Bab</label>
                                    <select
                                        value={data.status_bab}
                                        onChange={(e) => setData('status_bab', e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        <option value="acc">ACC Bab Ini</option>
                                        <option value="revisi">Perlu Revisi</option>
                                        <option value="draf">Draf</option>
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-sm font-medium">Tautan Dokumen (Google Docs / Drive)</label>
                                <input
                                    type="text"
                                    value={data.file_atau_tautan}
                                    onChange={(e) => setData('file_atau_tautan', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    placeholder="https://..."
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Catatan Bimbingan</label>
                                <textarea
                                    rows={3}
                                    value={data.catatan}
                                    onChange={(e) => setData('catatan', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            {role === 'guru' && (
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={data.acc_akhir}
                                        onChange={(e) => setData('acc_akhir', e.target.checked)}
                                    />
                                    <span>ACC Seluruh Laporan (Siap Sidang)</span>
                                </label>
                            )}

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {processing ? 'Mengirim...' : 'Kirim Catatan'}
                            </button>
                        </form>

                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-lg font-bold">Riwayat Bimbingan & Revisi</h3>
                            {!Array.isArray(revisi) || revisi.length === 0 ? (
                                <p className="text-sm text-slate-500">Belum ada riwayat revisi.</p>
                            ) : (
                                <div className="space-y-3">
                                    {revisi.map((rev: any) => (
                                        <div key={rev.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                                            <div className="flex justify-between text-xs text-slate-500">
                                                <span className="font-semibold uppercase text-indigo-700">{rev.bab_target}</span>
                                                <span>Oleh: {rev.pengirim?.name ?? 'Pengguna'}</span>
                                            </div>
                                            <p className="mt-1 text-slate-800">{rev.catatan}</p>
                                            {rev.file_atau_tautan && (
                                                <a
                                                    href={rev.file_atau_tautan}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="mt-1 inline-block text-xs text-indigo-600 underline"
                                                >
                                                    Buka Lampiran
                                                </a>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

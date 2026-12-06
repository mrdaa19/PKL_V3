import React from 'react';
import { useForm } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';

export default function JurnalIndex({ auth, aktif, jurnal = [], tanggal_kini }: any) {
    const { data, setData, post, processing, reset, errors } = useForm({
        kegiatan_utama: '',
        uraian_pekerjaan: '',
        kompetensi_terkait: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/jurnal', {
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout user={auth?.user} title="Jurnal Kegiatan Harian">
            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">Catat Kegiatan ({tanggal_kini})</h2>
                    {!aktif ? (
                        <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                            Pengisian jurnal hanya dibuka saat fase pelaksanaan PKL.
                        </div>
                    ) : (
                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Kegiatan Utama</label>
                                <input
                                    type="text"
                                    value={data.kegiatan_utama}
                                    onChange={(e) => setData('kegiatan_utama', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    placeholder="Contoh: Pengembangan API Modul Autentikasi"
                                    required
                                />
                                {errors.kegiatan_utama && <p className="mt-1 text-xs text-red-600">{errors.kegiatan_utama}</p>}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Kompetensi Terkait</label>
                                <input
                                    type="text"
                                    value={data.kompetensi_terkait}
                                    onChange={(e) => setData('kompetensi_terkait', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    placeholder="Contoh: Pemrograman Web & Basis Data"
                                    required
                                />
                                {errors.kompetensi_terkait && (
                                    <p className="mt-1 text-xs text-red-600">{errors.kompetensi_terkait}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Uraian Pekerjaan</label>
                                <textarea
                                    rows={4}
                                    value={data.uraian_pekerjaan}
                                    onChange={(e) => setData('uraian_pekerjaan', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                />
                                {errors.uraian_pekerjaan && (
                                    <p className="mt-1 text-xs text-red-600">{errors.uraian_pekerjaan}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {processing ? 'Menyimpan...' : 'Simpan Jurnal'}
                            </button>
                        </form>
                    )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">Riwayat Jurnal</h2>
                    {jurnal.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada catatan jurnal.</p>
                    ) : (
                        <div className="space-y-4">
                            {jurnal.map((item: any) => (
                                <div key={item.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500">{item.tanggal}</span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                item.status_paraf === 'diparaf'
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : item.status_paraf === 'perlu_perbaikan'
                                                    ? 'bg-red-100 text-red-700'
                                                    : 'bg-amber-100 text-amber-700'
                                            }`}
                                        >
                                            {item.status_paraf}
                                        </span>
                                    </div>
                                    <h3 className="mt-1 font-bold text-slate-900">{item.kegiatan_utama}</h3>
                                    <p className="text-xs text-indigo-600">{item.kompetensi_terkait}</p>
                                    <p className="mt-2 text-sm text-slate-700">{item.uraian_pekerjaan}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

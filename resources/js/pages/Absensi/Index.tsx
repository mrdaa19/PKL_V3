import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';

export default function AbsensiIndex({ auth, aktif, instansi, riwayat = [], tanggal_kini }: any) {
    const [status, setStatus] = useState('hadir');
    const [latitude, setLatitude] = useState(instansi?.latitude ? String(instansi.latitude) : '-6.966667');
    const [longitude, setLongitude] = useState(instansi?.longitude ? String(instansi.longitude) : '110.416664');
    const [keterangan, setKeterangan] = useState('');
    const [swafoto, setSwafoto] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

    const ambilGps = () => {
        if (!navigator.geolocation) {
            setFeedback({ type: 'err', msg: 'Browser tidak mendukung GPS.' });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLatitude(String(pos.coords.latitude));
                setLongitude(String(pos.coords.longitude));
                setFeedback({ type: 'ok', msg: 'Koordinat GPS perangkat berhasil diambil.' });
            },
            () => setFeedback({ type: 'err', msg: 'Gagal membaca GPS perangkat. Anda tetap bisa memakai koordinat simulasi.' })
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setFeedback(null);

        const fd = new FormData();
        fd.append('status', status);
        fd.append('latitude', latitude);
        fd.append('longitude', longitude);
        fd.append('keterangan', keterangan);
        if (swafoto) fd.append('swafoto', swafoto);

        try {
            const res = await fetch('/absensi/check-in', { method: 'POST', body: fd });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                setFeedback({ type: 'err', msg: json.error || 'Gagal melakukan check-in.' });
            } else {
                setFeedback({ type: 'ok', msg: 'Absensi berhasil tercatat!' });
                router.reload();
            }
        } catch {
            setFeedback({ type: 'err', msg: 'Kesalahan jaringan saat mengirim absensi.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <AppLayout user={auth?.user} title="Absensi Harian PKL">
            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">Check-In Hari Ini ({tanggal_kini})</h2>
                    <p className="mb-4 text-sm text-slate-500">
                        Lokasi DUDI: {instansi?.nama ?? '-'} (Radius maks {instansi?.radius_meter ?? 150}m)
                    </p>

                    {!aktif ? (
                        <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                            Absensi hanya aktif saat PKL berada pada fase pelaksanaan.
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {feedback && (
                                <div
                                    className={`rounded-lg p-3 text-sm ${
                                        feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                    }`}
                                >
                                    {feedback.msg}
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-sm font-medium">Status Kehadiran</label>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    <option value="hadir">Hadir</option>
                                    <option value="izin">Izin</option>
                                    <option value="sakit">Sakit</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">Latitude</label>
                                    <input
                                        type="text"
                                        value={latitude}
                                        onChange={(e) => setLatitude(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">Longitude</label>
                                    <input
                                        type="text"
                                        value={longitude}
                                        onChange={(e) => setLongitude(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={ambilGps}
                                className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                            >
                                Gunakan Lokasi GPS Perangkat
                            </button>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Swafoto Kehadiran (Maks 2MB)</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setSwafoto(e.target.files?.[0] ?? null)}
                                    className="w-full text-sm"
                                    required={status === 'hadir'}
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Keterangan (Opsional)</label>
                                <input
                                    type="text"
                                    value={keterangan}
                                    onChange={(e) => setKeterangan(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {loading ? 'Mengirim...' : 'Kirim Absensi'}
                            </button>
                        </form>
                    )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold">Riwayat Absensi (30 Terakhir)</h2>
                    {riwayat.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada data absensi.</p>
                    ) : (
                        <div className="divide-y">
                            {riwayat.map((item: any) => (
                                <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                                    <div>
                                        <div className="font-semibold">{item.tanggal}</div>
                                        <div className="text-xs text-slate-500">
                                            {item.keterangan || 'Tanpa keterangan'} • ({item.latitude}, {item.longitude})
                                        </div>
                                        {item.foto_swafoto_path && (
                                            <a
                                                href={`/absensi/${item.id}/swafoto`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-1 inline-block text-xs font-semibold text-indigo-600 underline"
                                            >
                                                Lihat Bukti Swafoto
                                            </a>
                                        )}
                                    </div>
                                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-700">
                                        {item.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

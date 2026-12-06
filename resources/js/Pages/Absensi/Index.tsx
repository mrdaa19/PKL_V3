import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';

interface RiwayatItem {
  id: number;
  tanggal: string;
  status: string;
}

interface Props {
  aktif: boolean;
  fase?: string;
  tanggal_kini?: string;
  instansi?: { nama: string; radius_meter: number };
  riwayat: RiwayatItem[];
}

export default function AbsensiIndex({ aktif, fase, tanggal_kini, instansi, riwayat }: Props) {
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { data, setData, post, processing } = useForm<{
    status: string;
    latitude: number;
    longitude: number;
    keterangan: string;
    swafoto: File | null;
  }>({
    status: 'hadir',
    latitude: 0,
    longitude: 0,
    keterangan: '',
    swafoto: null,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsError('Perangkat tidak mendukung GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }));
      },
      () => setGpsError('Izin lokasi wajib diaktifkan untuk absensi PKL.'),
      { enableHighAccuracy: true }
    );
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFileError(null);
    if (!f) {
      setData('swafoto', null);
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(f.type)) {
      setFileError('Hanya gambar JPEG atau PNG yang diizinkan.');
      setData('swafoto', null);
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setFileError('Ukuran swafoto maksimal 2 MB.');
      setData('swafoto', null);
      return;
    }
    setData('swafoto', f);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/absensi/check-in', { forceFormData: true });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-slate-900 space-y-6">
      <header className="border-b border-stone-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
          Presensi Harian PKL {tanggal_kini ? `• ${tanggal_kini}` : ''}
        </p>
        <h1 className="text-xl font-bold tracking-tight">
          {instansi ? instansi.nama : 'Absensi Siswa'}
        </h1>
        {!aktif && (
          <p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">
            Absensi terkunci. Status lini masa saat ini: <strong>{fase ?? 'belum aktif'}</strong>.
          </p>
        )}
      </header>

      {aktif && (
        <form onSubmit={submit} className="space-y-4 rounded-lg border border-stone-200 bg-white p-5">
          {gpsError && <p className="rounded bg-red-50 p-2 text-xs text-red-800">{gpsError}</p>}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700">Status</label>
            <select
              value={data.status}
              onChange={(e) => setData('status', e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="hadir">Hadir di Lokasi DUDI</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
            </select>
          </div>

          <div className="rounded bg-stone-100 p-2.5 font-mono text-xs">
            GPS: {data.latitude.toFixed(6)}, {data.longitude.toFixed(6)}
            {instansi ? ` (Radius maks ${instansi.radius_meter}m)` : ''}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700">
              Swafoto (JPEG/PNG, maks 2 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png"
              capture="user"
              required
              onChange={onFileChange}
              className="mt-1 block w-full text-sm"
            />
            {fileError && <p className="mt-1 text-xs text-red-700">{fileError}</p>}
          </div>

          <button
            type="submit"
            disabled={processing || !data.swafoto || data.latitude === 0}
            className="w-full rounded bg-emerald-800 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {processing ? 'Memverifikasi GPS & Swafoto...' : 'Kirim Presensi'}
          </button>
        </form>
      )}

      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Riwayat Presensi</h2>
        {riwayat.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada presensi tercatat.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 text-sm">
            {riwayat.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2.5">
                <span>{item.tanggal} — <strong className="capitalize">{item.status}</strong></span>
                <a
                  href={`/absensi/${item.id}/swafoto`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-emerald-800 underline"
                >
                  Lihat Swafoto
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

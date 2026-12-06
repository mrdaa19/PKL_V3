import React from 'react';
import { useForm } from '@inertiajs/react';

interface Revisi {
  id: number;
  bab_target: string;
  file_atau_tautan?: string;
  catatan: string;
  created_at: string;
  pengirim?: { name: string; role: string };
}

interface Props {
  laporan: {
    id: number;
    judul: string;
    bab_1: string;
    bab_2: string;
    bab_3: string;
    bab_4: string;
    bab_5: string;
    status_akhir: string;
  };
  revisi?: Revisi[];
  role: string;
}

const BAB_KEYS = ['bab_1', 'bab_2', 'bab_3', 'bab_4', 'bab_5'] as const;

export default function ShowLaporan({ laporan, revisi, role }: Props) {
  const { data, setData, post, processing, reset } = useForm({
    bab_target: 'bab_1',
    status_bab: role === 'guru' ? 'revisi' : 'draf',
    file_atau_tautan: '',
    catatan: '',
    acc_akhir: false,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(`/laporan/${laporan.id}/revisi`, { onSuccess: () => reset('catatan', 'file_atau_tautan') });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-slate-900">
      <div className="flex items-start justify-between border-b border-stone-200 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Bimbingan Laporan Individu • Live Sync
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{laporan.judul}</h1>
        </div>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase text-emerald-900">
          {laporan.status_akhir}
        </span>
      </div>

      <section className="mt-6 grid grid-cols-5 gap-3">
        {BAB_KEYS.map((key, i) => (
          <div key={key} className="rounded-md border border-stone-200 bg-white p-3">
            <p className="text-xs text-slate-500">Bab {i + 1}</p>
            <p className="mt-1 text-sm font-semibold capitalize text-slate-900">
              {laporan[key].replace('_', ' ')}
            </p>
          </div>
        ))}
      </section>

      <form onSubmit={submit} className="mt-6 space-y-3 rounded-md border border-stone-200 bg-stone-50 p-4">
        <div className="grid grid-cols-2 gap-3">
          <select
            value={data.bab_target}
            onChange={(e) => setData('bab_target', e.target.value)}
            className="rounded border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            {BAB_KEYS.map((k, i) => (
              <option key={k} value={k}>Bab {i + 1}</option>
            ))}
          </select>

          {role === 'guru' && (
            <select
              value={data.status_bab}
              onChange={(e) => setData('status_bab', e.target.value)}
              className="rounded border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="revisi">Minta Revisi</option>
              <option value="acc">ACC Bab Ini</option>
            </select>
          )}
        </div>

        <input
          type="url"
          placeholder="Tautan Google Docs / PDF draf (opsional)"
          value={data.file_atau_tautan}
          onChange={(e) => setData('file_atau_tautan', e.target.value)}
          className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm"
        />

        <textarea
          required
          rows={3}
          placeholder="Tulis ringkasan perubahan atau catatan bimbingan..."
          value={data.catatan}
          onChange={(e) => setData('catatan', e.target.value)}
          className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm"
        />

        {role === 'guru' && (
          <label className="flex items-center gap-2 text-sm font-medium text-emerald-900">
            <input
              type="checkbox"
              checked={data.acc_akhir}
              onChange={(e) => setData('acc_akhir', e.target.checked)}
            />
            Tandai Laporan Akhir ACC (Siap Kumpul / Sidang)
          </label>
        )}

        <button
          type="submit"
          disabled={processing}
          className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
        >
          Kirim Pembaruan
        </button>
      </form>

      <section className="mt-8 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Riwayat Bimbingan
        </h2>
        {!revisi ? (
          <p className="text-sm text-slate-400">Memuat riwayat revisi...</p>
        ) : revisi.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada catatan revisi.</p>
        ) : (
          revisi.map((item) => (
            <div key={item.id} className="rounded-md border border-stone-200 bg-white p-4">
              <div className="flex justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-800">
                  {item.pengirim?.name} ({item.pengirim?.role}) • {item.bab_target.toUpperCase()}
                </span>
                <span>{item.created_at.slice(0, 16).replace('T', ' ')}</span>
              </div>
              <p className="mt-2 text-sm text-slate-800">{item.catatan}</p>
              {item.file_atau_tautan && (
                <a
                  href={item.file_atau_tautan}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-medium text-emerald-800 underline"
                >
                  Buka Lampiran Draf →
                </a>
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}

import React from 'react';
import { useForm } from '@inertiajs/react';

interface JurnalItem {
  id: number;
  tanggal: string;
  kegiatan_utama: string;
  uraian_pekerjaan: string;
  kompetensi_terkait: string;
  status_paraf: string;
}

interface Props {
  aktif: boolean;
  tanggal_kini?: string;
  jurnal: JurnalItem[];
}

export default function JurnalIndex({ aktif, tanggal_kini, jurnal }: Props) {
  const { data, setData, post, processing, reset } = useForm({
    kegiatan_utama: '',
    uraian_pekerjaan: '',
    kompetensi_terkait: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/jurnal', { onSuccess: () => reset() });
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-slate-900 space-y-6">
      <header className="border-b border-stone-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">
          Jurnal Kegiatan Harian {tanggal_kini ? `• ${tanggal_kini}` : ''}
        </p>
        <h1 className="text-xl font-bold tracking-tight">Logbook Praktik Kerja Lapangan</h1>
      </header>

      {aktif && (
        <form onSubmit={submit} className="space-y-3 rounded-lg border border-stone-200 bg-white p-5">
          <input
            required
            placeholder="Kegiatan utama hari ini"
            value={data.kegiatan_utama}
            onChange={(e) => setData('kegiatan_utama', e.target.value)}
            className="w-full rounded border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Kompetensi keahlian terkait"
            value={data.kompetensi_terkait}
            onChange={(e) => setData('kompetensi_terkait', e.target.value)}
            className="w-full rounded border border-stone-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder="Uraian pekerjaan yang dilakukan..."
            value={data.uraian_pekerjaan}
            onChange={(e) => setData('uraian_pekerjaan', e.target.value)}
            className="w-full rounded border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={processing}
            className="rounded bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Simpan Jurnal
          </button>
        </form>
      )}

      <section className="space-y-3">
        {jurnal.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada jurnal tercatat.</p>
        ) : (
          jurnal.map((j) => (
            <article key={j.id} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{j.tanggal} • {j.kompetensi_terkait}</span>
                <span className="rounded bg-stone-100 px-2 py-0.5 font-semibold uppercase text-slate-700">
                  {j.status_paraf.replace('_', ' ')}
                </span>
              </div>
              <h2 className="mt-1 text-base font-semibold">{j.kegiatan_utama}</h2>
              <p className="mt-1 text-sm text-slate-700">{j.uraian_pekerjaan}</p>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

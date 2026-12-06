import React, { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../components/AppLayout';

const FASE_STEPS = ['pengajuan', 'pelepasan', 'pelaksanaan', 'penarikan', 'selesai'];

export default function Dashboard({
    user,
    anggota,
    instansi,
    instansi_list = [],
    pengajuan_list = [],
    jurnal_menunggu = [],
    absensi_list = [],
    jurnal_list = [],
    catatan_dudi = [],
    users_list = [],
}: any) {
    const [activeTab, setActiveTab] = useState<'utama' | 'monitoring' | 'master'>('utama');
    const [selectedJurnal, setSelectedJurnal] = useState<number[]>([]);
    const [catatanForm, setCatatanForm] = useState({
        anggota_pkl_id: '',
        skor_disiplin: 85,
        skor_teknis: 85,
        catatan: '',
    });

    const pengajuanForm = useForm({
        instansi_id: instansi_list[0]?.id ?? 1,
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
        nisn_input: user?.nisn ?? '',
    });

    const instansiForm = useForm({
        nama: '',
        alamat: '',
        bidang_usaha: '',
        latitude: '-6.966667',
        longitude: '110.416664',
        radius_meter: 150,
        pembimbing_user_id: '',
    });

    const userForm = useForm({
        name: '',
        email: '',
        password: 'password',
        role: 'siswa',
        nisn: '',
        kelas: '',
    });

    const handleAjukanPenempatan = (e: React.FormEvent) => {
        e.preventDefault();
        const anggota_nisn = pengajuanForm.data.nisn_input
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean);

        router.post('/penempatan', {
            instansi_id: Number(pengajuanForm.data.instansi_id),
            tanggal_mulai: pengajuanForm.data.tanggal_mulai,
            tanggal_selesai: pengajuanForm.data.tanggal_selesai,
            anggota_nisn,
        });
    };

    const handleCreateInstansi = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            '/admin/instansi',
            {
                ...instansiForm.data,
                latitude: instansiForm.data.latitude ? Number(instansiForm.data.latitude) : null,
                longitude: instansiForm.data.longitude ? Number(instansiForm.data.longitude) : null,
                radius_meter: Number(instansiForm.data.radius_meter),
                pembimbing_user_id: instansiForm.data.pembimbing_user_id
                    ? Number(instansiForm.data.pembimbing_user_id)
                    : null,
            },
            { onSuccess: () => instansiForm.reset() }
        );
    };

    const handleCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        userForm.post('/admin/users', {
            onSuccess: () => userForm.reset('name', 'email', 'nisn', 'kelas'),
        });
    };

    const handleChangeFase = (pengajuanId: number, fase: string) => {
        router.post(`/admin/pengajuan/${pengajuanId}/fase`, { fase_linimasa: fase });
    };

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

    const currentStepIdx = FASE_STEPS.indexOf(anggota?.pengajuan?.fase_linimasa ?? 'pengajuan');

    return (
        <AppLayout user={user} title={`Dashboard ${user?.role?.toUpperCase()}`}>
            {/* Navigasi Tab Dashboard */}
            {(user?.role === 'guru' || user?.role === 'admin' || user?.role === 'pembimbing_dudi') && (
                <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                    <button
                        onClick={() => setActiveTab('utama')}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                            activeTab === 'utama' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                    >
                        Ringkasan & Tugas
                    </button>
                    <button
                        onClick={() => setActiveTab('monitoring')}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                            activeTab === 'monitoring'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                    >
                        Rekap Absensi, Jurnal & Nilai DUDI
                    </button>
                    {user?.role === 'admin' && (
                        <button
                            onClick={() => setActiveTab('master')}
                            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                                activeTab === 'master'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-white text-slate-700 border border-slate-200'
                            }`}
                        >
                            Kelola Instansi DUDI & Akun
                        </button>
                    )}
                </div>
            )}

            {/* ==================== DASHBOARD SISWA ==================== */}
            {user?.role === 'siswa' && (
                <div className="space-y-6">
                    {anggota ? (
                        <>
                            {/* Stepper Linimasa 5 Fase */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                                <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Linimasa Otomatis PKL
                                </div>
                                <div className="grid grid-cols-5 gap-2">
                                    {FASE_STEPS.map((step, idx) => (
                                        <div
                                            key={step}
                                            className={`rounded-lg border p-2.5 text-center text-xs font-bold uppercase ${
                                                idx <= currentStepIdx
                                                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                                    : 'border-slate-200 bg-slate-50 text-slate-400'
                                            }`}
                                        >
                                            {idx + 1}. {step}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Kartu Status Penempatan */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <div>
                                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase text-emerald-700">
                                            Status: {anggota.status} • Fase: {anggota.pengajuan?.fase_linimasa}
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
                                        {anggota.pengajuan && (
                                            <Link
                                                href={`/penempatan/${anggota.pengajuan.id}/surat`}
                                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                            >
                                                Surat Permohonan
                                            </Link>
                                        )}
                                        {anggota.status === 'diterima' && (
                                            <>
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
                                            </>
                                        )}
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

                            {/* Riwayat Penilaian / Catatan Pembimbing DUDI */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                                <h3 className="mb-3 text-base font-bold">Evaluasi & Nilai dari Pembimbing DUDI</h3>
                                {catatan_dudi.length === 0 ? (
                                    <p className="text-sm text-slate-500">Belum ada penilaian dari pembimbing DUDI.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {catatan_dudi.map((c: any) => (
                                            <div key={c.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm">
                                                <div className="flex gap-4 font-semibold text-indigo-700">
                                                    <span>Skor Disiplin: {c.skor_disiplin}/100</span>
                                                    <span>Skor Teknis: {c.skor_teknis}/100</span>
                                                </div>
                                                <p className="mt-1 text-slate-700">{c.catatan}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <form
                            onSubmit={handleAjukanPenempatan}
                            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                        >
                            <h2 className="text-lg font-bold text-slate-900">Form Pengajuan Penempatan PKL</h2>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Instansi DUDI Tujuan</label>
                                <select
                                    value={pengajuanForm.data.instansi_id}
                                    onChange={(e) => pengajuanForm.setData('instansi_id', Number(e.target.value))}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                >
                                    {instansi_list.map((inst: any) => (
                                        <option key={inst.id} value={inst.id}>
                                            {inst.nama} — {inst.bidang_usaha}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal Mulai</label>
                                    <input
                                        type="date"
                                        value={pengajuanForm.data.tanggal_mulai}
                                        onChange={(e) => pengajuanForm.setData('tanggal_mulai', e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal Selesai</label>
                                    <input
                                        type="date"
                                        value={pengajuanForm.data.tanggal_selesai}
                                        onChange={(e) => pengajuanForm.setData('tanggal_selesai', e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">NISN Anggota Kelompok (pisah koma)</label>
                                <input
                                    type="text"
                                    value={pengajuanForm.data.nisn_input}
                                    onChange={(e) => pengajuanForm.setData('nisn_input', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                Ajukan & Buat Surat Permohonan
                            </button>
                        </form>
                    )}
                </div>
            )}

            {/* ==================== TAB MONITORING (DUDI / GURU / ADMIN) ==================== */}
            {activeTab === 'monitoring' && user?.role !== 'siswa' && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="mb-4 text-base font-bold">Rekap Absensi & Bukti Swafoto Siswa</h3>
                        {absensi_list.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada data absensi masuk.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                                        <tr>
                                            <th className="px-4 py-2">Tanggal</th>
                                            <th className="px-4 py-2">ID Anggota</th>
                                            <th className="px-4 py-2">Status</th>
                                            <th className="px-4 py-2">Koordinat GPS</th>
                                            <th className="px-4 py-2">Swafoto</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {absensi_list.map((a: any) => (
                                            <tr key={a.id}>
                                                <td className="px-4 py-2">{a.tanggal}</td>
                                                <td className="px-4 py-2">#{a.anggota_pkl_id}</td>
                                                <td className="px-4 py-2 uppercase font-semibold">{a.status}</td>
                                                <td className="px-4 py-2 text-xs text-slate-500">
                                                    {a.latitude}, {a.longitude}
                                                </td>
                                                <td className="px-4 py-2">
                                                    {a.foto_swafoto_path ? (
                                                        <a
                                                            href={`/absensi/${a.id}/swafoto`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-xs font-semibold text-indigo-600 underline"
                                                        >
                                                            Lihat Swafoto
                                                        </a>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {jurnal_list.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-bold">Rekap Jurnal Harian Siswa</h3>
                            <div className="divide-y">
                                {jurnal_list.map((j: any) => (
                                    <div key={j.id} className="py-3 text-sm">
                                        <div className="flex justify-between">
                                            <span className="font-semibold">
                                                {j.tanggal} — {j.kegiatan_utama} (Anggota #{j.anggota_pkl_id})
                                            </span>
                                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase">
                                                {j.status_paraf}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-slate-600">{j.uraian_pekerjaan}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="mb-4 text-base font-bold">Rekap Nilai & Catatan Pembimbing DUDI</h3>
                        {catatan_dudi.length === 0 ? (
                            <p className="text-sm text-slate-500">Belum ada catatan penilaian DUDI.</p>
                        ) : (
                            <div className="divide-y">
                                {catatan_dudi.map((c: any) => (
                                    <div key={c.id} className="py-3 text-sm">
                                        <div className="font-semibold text-indigo-700">
                                            Anggota #{c.anggota_pkl_id} • Disiplin: {c.skor_disiplin} • Teknis: {c.skor_teknis}
                                        </div>
                                        <p className="mt-1 text-slate-700">{c.catatan}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ==================== TAB MASTER DATA (KHUSUS ADMIN) ==================== */}
            {activeTab === 'master' && user?.role === 'admin' && (
                <div className="grid gap-6 md:grid-cols-2">
                    <form
                        onSubmit={handleCreateInstansi}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <h3 className="text-base font-bold">Tambah Instansi DUDI Baru</h3>
                        <input
                            type="text"
                            placeholder="Nama Instansi / Perusahaan"
                            value={instansiForm.data.nama}
                            onChange={(e) => instansiForm.setData('nama', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <input
                            type="text"
                            placeholder="Alamat Lengkap"
                            value={instansiForm.data.alamat}
                            onChange={(e) => instansiForm.setData('alamat', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <input
                            type="text"
                            placeholder="Bidang Usaha"
                            value={instansiForm.data.bidang_usaha}
                            onChange={(e) => instansiForm.setData('bidang_usaha', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <div className="grid grid-cols-3 gap-2">
                            <input
                                type="text"
                                placeholder="Latitude"
                                value={instansiForm.data.latitude}
                                onChange={(e) => instansiForm.setData('latitude', e.target.value)}
                                className="rounded border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="text"
                                placeholder="Longitude"
                                value={instansiForm.data.longitude}
                                onChange={(e) => instansiForm.setData('longitude', e.target.value)}
                                className="rounded border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="number"
                                placeholder="Radius (m)"
                                value={instansiForm.data.radius_meter}
                                onChange={(e) => instansiForm.setData('radius_meter', Number(e.target.value))}
                                className="rounded border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <select
                            value={instansiForm.data.pembimbing_user_id}
                            onChange={(e) => instansiForm.setData('pembimbing_user_id', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                        >
                            <option value="">-- Pilih Akun Pembimbing DUDI (Opsional) --</option>
                            {users_list
                                .filter((u: any) => u.role === 'pembimbing_dudi')
                                .map((u: any) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name} ({u.email})
                                    </option>
                                ))}
                        </select>
                        <button
                            type="submit"
                            className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            Simpan Instansi DUDI
                        </button>
                    </form>

                    <form
                        onSubmit={handleCreateUser}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                        <h3 className="text-base font-bold">Tambah Pengguna Baru (Siswa / Guru / DUDI)</h3>
                        <input
                            type="text"
                            placeholder="Nama Lengkap"
                            value={userForm.data.name}
                            onChange={(e) => userForm.setData('name', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <input
                            type="email"
                            placeholder="Alamat Email"
                            value={userForm.data.email}
                            onChange={(e) => userForm.setData('email', e.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                            required
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <select
                                value={userForm.data.role}
                                onChange={(e) => userForm.setData('role', e.target.value)}
                                className="rounded border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="siswa">Siswa</option>
                                <option value="guru">Guru Pembimbing</option>
                                <option value="pembimbing_dudi">Pembimbing DUDI</option>
                                <option value="admin">Admin</option>
                            </select>
                            <input
                                type="text"
                                placeholder="Password (min 6)"
                                value={userForm.data.password}
                                onChange={(e) => userForm.setData('password', e.target.value)}
                                className="rounded border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                        </div>
                        {userForm.data.role === 'siswa' && (
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="text"
                                    placeholder="NISN Siswa"
                                    value={userForm.data.nisn}
                                    onChange={(e) => userForm.setData('nisn', e.target.value)}
                                    className="rounded border border-slate-300 px-3 py-2 text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Kelas (mis. XII RPL 1)"
                                    value={userForm.data.kelas}
                                    onChange={(e) => userForm.setData('kelas', e.target.value)}
                                    className="rounded border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>
                        )}
                        <button
                            type="submit"
                            className="w-full rounded-lg bg-slate-800 py-2 text-sm font-semibold text-white hover:bg-slate-900"
                        >
                            Simpan Akun Pengguna
                        </button>
                    </form>
                </div>
            )}

            {/* ==================== TAB UTAMA (DUDI / GURU / ADMIN) ==================== */}
            {activeTab === 'utama' && user?.role === 'pembimbing_dudi' && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-bold text-slate-900">Instansi: {instansi?.nama ?? '-'}</h2>
                        <p className="text-sm text-slate-600">{instansi?.alamat}</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-base font-bold">
                                Jurnal Siswa Menunggu Paraf ({jurnal_menunggu.length})
                            </h3>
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
                                            <div className="text-xs text-slate-500">
                                                {j.tanggal} • {j.kompetensi_terkait}
                                            </div>
                                            <p className="mt-1 text-sm text-slate-700">{j.uraian_pekerjaan}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <form
                        onSubmit={handleSimpanCatatan}
                        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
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
                                    onChange={(e) =>
                                        setCatatanForm({ ...catatanForm, skor_disiplin: Number(e.target.value) })
                                    }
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
                                    onChange={(e) =>
                                        setCatatanForm({ ...catatanForm, skor_teknis: Number(e.target.value) })
                                    }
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
                        <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                        >
                            Simpan Evaluasi
                        </button>
                    </form>
                </div>
            )}

            {activeTab === 'utama' && (user?.role === 'guru' || user?.role === 'admin') && (
                <div className="space-y-6">
                    {user?.role === 'admin' && (
                        <form
                            onSubmit={handleAjukanPenempatan}
                            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                        >
                            <h2 className="text-lg font-bold text-slate-900">Buat Pengajuan Penempatan PKL Baru</h2>
                            <div className="grid gap-4 sm:grid-cols-4">
                                <div>
                                    <label className="mb-1 block text-xs font-medium">Instansi DUDI</label>
                                    <select
                                        value={pengajuanForm.data.instansi_id}
                                        onChange={(e) => pengajuanForm.setData('instansi_id', Number(e.target.value))}
                                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        {instansi_list.map((inst: any) => (
                                            <option key={inst.id} value={inst.id}>
                                                {inst.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">Tanggal Mulai</label>
                                    <input
                                        type="date"
                                        value={pengajuanForm.data.tanggal_mulai}
                                        onChange={(e) => pengajuanForm.setData('tanggal_mulai', e.target.value)}
                                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">Tanggal Selesai</label>
                                    <input
                                        type="date"
                                        value={pengajuanForm.data.tanggal_selesai}
                                        onChange={(e) => pengajuanForm.setData('tanggal_selesai', e.target.value)}
                                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium">NISN Siswa (pisah koma)</label>
                                    <input
                                        type="text"
                                        value={pengajuanForm.data.nisn_input}
                                        onChange={(e) => pengajuanForm.setData('nisn_input', e.target.value)}
                                        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                                        placeholder="0071234567"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                Buat Pengajuan & Surat
                            </button>
                        </form>
                    )}

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-bold">Daftar Penempatan & Kontrol Linimasa PKL</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                                    <tr>
                                        <th className="px-4 py-3">No. Surat</th>
                                        <th className="px-4 py-3">Instansi DUDI</th>
                                        <th className="px-4 py-3">Fase Linimasa</th>
                                        <th className="px-4 py-3">Surat & Konfirmasi</th>
                                        <th className="px-4 py-3">Peserta & Laporan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {pengajuan_list.map((p: any) => (
                                        <tr key={p.id}>
                                            <td className="px-4 py-3 font-medium">{p.nomor_surat}</td>
                                            <td className="px-4 py-3">{p.instansi?.nama}</td>
                                            <td className="px-4 py-3">
                                                <select
                                                    value={p.fase_linimasa}
                                                    onChange={(e) => handleChangeFase(p.id, e.target.value)}
                                                    className="rounded border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700"
                                                >
                                                    {FASE_STEPS.map((f) => (
                                                        <option key={f} value={f}>
                                                            {f}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={`/penempatan/${p.id}/surat`}
                                                    className="text-xs font-semibold text-slate-700 underline hover:text-indigo-600"
                                                >
                                                    Buka Surat / Konfirmasi
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3">
                                                {p.anggota?.map((a: any) => (
                                                    <div key={a.id} className="flex items-center gap-2 py-1">
                                                        <span>
                                                            {a.siswa?.name} ({a.status})
                                                        </span>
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
                </div>
            )}
        </AppLayout>
    );
}

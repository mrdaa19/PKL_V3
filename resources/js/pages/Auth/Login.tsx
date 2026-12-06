import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

const DEMO_ACCOUNTS = [
    { label: 'Siswa (Rina)', email: 'siswa@pkl.test' },
    { label: 'Pembimbing DUDI (Andi)', email: 'dudi@pkl.test' },
    { label: 'Guru Pembimbing (Budi)', email: 'guru@pkl.test' },
    { label: 'Admin', email: 'admin@pkl.test' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: 'siswa@pkl.test',
        password: 'password',
        remember: true,
    });
    const [copied, setCopied] = useState('');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const fillAccount = (email: string) => {
        setData({ ...data, email, password: 'password' });
        setCopied(email);
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
            <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-md">
                <div className="mb-6 text-center">
                    <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                        Sistem Informasi Manajemen PKL
                    </span>
                    <h1 className="mt-2 text-2xl font-bold text-slate-900">Masuk ke SIM-PKL</h1>
                    <p className="mt-1 text-sm text-slate-500">Gunakan akun sekolah atau instansi DUDI Anda</p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                        <input
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            required
                        />
                        {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
                        <input
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                            required
                        />
                        {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {processing ? 'Memproses...' : 'Masuk'}
                    </button>
                </form>

                <div className="mt-6 border-t border-slate-200 pt-4">
                    <p className="mb-2 text-xs font-medium text-slate-500">Akun Uji Coba Cepat (Password: password):</p>
                    <div className="grid grid-cols-2 gap-2">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.email}
                                type="button"
                                onClick={() => fillAccount(acc.email)}
                                className={`rounded border px-2.5 py-1.5 text-left text-xs transition ${
                                    copied === acc.email
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                        : 'border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <div className="font-semibold">{acc.label}</div>
                                <div className="truncate text-[11px] text-slate-500">{acc.email}</div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

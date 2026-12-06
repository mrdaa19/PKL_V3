import React from 'react';
import { Link, router } from '@inertiajs/react';

interface User {
    id: number;
    name: string;
    email: string;
    role: string;
    nisn?: string;
    kelas?: string;
}

interface Props {
    user?: User;
    title: string;
    children: React.ReactNode;
}

export default function AppLayout({ user, title, children }: Props) {
    const handleLogout = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/logout');
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <nav className="bg-indigo-700 text-white shadow">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-6">
                        <Link href="/dashboard" className="text-lg font-bold tracking-tight">
                            SIM-PKL
                        </Link>
                        <div className="hidden gap-4 text-sm sm:flex">
                            <Link href="/dashboard" className="rounded px-2.5 py-1.5 hover:bg-indigo-600">
                                Dashboard
                            </Link>
                            {user?.role === 'siswa' && (
                                <>
                                    <Link href="/absensi" className="rounded px-2.5 py-1.5 hover:bg-indigo-600">
                                        Absensi GPS
                                    </Link>
                                    <Link href="/jurnal" className="rounded px-2.5 py-1.5 hover:bg-indigo-600">
                                        Jurnal Harian
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    {user && (
                        <div className="flex items-center gap-3 text-sm">
                            <div className="text-right">
                                <div className="font-medium">{user.name}</div>
                                <div className="text-xs uppercase text-indigo-200">{user.role.replace('_', ' ')}</div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="rounded bg-indigo-900 px-3 py-1.5 text-xs font-medium hover:bg-indigo-800"
                            >
                                Keluar
                            </button>
                        </div>
                    )}
                </div>
            </nav>

            <main className="mx-auto max-w-6xl px-4 py-6">
                <h1 className="mb-6 text-2xl font-bold text-slate-900">{title}</h1>
                {children}
            </main>
        </div>
    );
}

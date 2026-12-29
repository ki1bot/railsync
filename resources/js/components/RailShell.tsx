import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export const field =
    'mt-1 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174b79]';

export const primary =
    'inline-flex min-h-11 items-center justify-center rounded-md bg-[#174b79] px-4 py-2 text-sm font-semibold text-white hover:bg-[#123b60] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174b79] disabled:cursor-not-allowed disabled:opacity-50';

export const secondary =
    'inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#174b79] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174b79] disabled:opacity-50';

export const panel = 'rounded-lg border border-slate-200 bg-white';

export const money = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

export function RailShell({
    children,
    signed = false,
    admin = false,
    operator = false,
}: {
    children: ReactNode;
    signed?: boolean;
    admin?: boolean;
    operator?: boolean;
}) {
    return (
        <main id="konten" className="min-h-screen bg-[#f3f5f7] font-sans text-[#172c40]">
            <a
                href="#isi-halaman"
                className="sr-only focus:not-sr-only focus:block focus:bg-white focus:p-4 focus:text-[#174b79]"
            >
                Lewati navigasi
            </a>
            <header className="border-b border-slate-200 bg-white print:hidden">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#174b79]">
                        <span aria-hidden="true" className="border-l-4 border-r-4 border-[#e28c31] px-1">
                            RS
                        </span>
                        RailSync
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="flex flex-wrap items-center gap-4 text-sm font-semibold"
                    >
                        <Link href="/" className="hover:underline">
                            Perjalanan
                        </Link>

                        {signed && (
                            <Link href="/#reservasi" className="hover:underline">
                                Reservasi
                            </Link>
                        )}

                        {admin && (
                            <Link href="/admin" className="hover:underline">
                                Operasional
                            </Link>
                        )}

                        {(admin || operator) && (
                            <Link href="/admin/data" className="hover:underline">
                                Data
                            </Link>
                        )}

                        <Link href={signed ? '/account' : '/login'} className={secondary}>
                            {signed ? 'Akun' : 'Masuk'}
                        </Link>
                    </nav>
                </div>
            </header>

            <div id="isi-halaman" tabIndex={-1}>
                {children}
            </div>

            <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-600 sm:px-6 print:hidden">
                RailSync · Sistem reservasi kereta simulasi
            </footer>
        </main>
    );
}

export function Notice({ value }: { value: unknown }) {
    return typeof value === 'string' ? (
        <p
            role="status"
            className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
            {value}
        </p>
    ) : null;
}

export function Errors({ errors }: { errors: Record<string, unknown> }) {
    return Object.keys(errors).length ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {Object.entries(errors).map(([key, value]) => (
                <p key={key}>{String(value)}</p>
            ))}
        </div>
    ) : null;
}

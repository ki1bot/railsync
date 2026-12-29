import { Link, usePage } from '@inertiajs/react';
import { cn } from 'cn';
import { TrainFront, User } from 'lucide-react';
import type { ReactNode } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { inputStyles } from '@/components/ui/input';

export const field = `mt-1 block ${inputStyles}`;

export const primary = cn(buttonVariants());

export const secondary = cn(buttonVariants({ variant: 'outline' }));

export const panel = cardSurface;

export const money = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

type SharedAuth = {
    signed?: boolean;
    admin?: boolean;
    operator?: boolean;
    inspector?: boolean;
    role?: string;
};

export function RailShell({
    children,
    signed,
    admin,
    operator,
    inspector,
}: {
    children: ReactNode;
    signed?: boolean;
    admin?: boolean;
    operator?: boolean;
    inspector?: boolean;
}) {
    const page = usePage<{ auth?: SharedAuth }>();
    const url = page.url;
    const shared = page.props.auth;
    const isSigned = signed ?? shared?.signed ?? false;
    const isAdminUser = admin ?? shared?.admin ?? false;
    const isOperatorUser = operator ?? shared?.operator ?? false;
    const isInspectorUser = inspector ?? shared?.inspector ?? false;

    const isHome = url === '/' || url.startsWith('/?');
    const isAdmin = url === '/admin';
    const isData = url.startsWith('/admin/data');

    const navLink = (active: boolean) =>
        cn(
            'inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-semibold transition-colors duration-100 focus-visible:rounded-sm',
            active
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:border-secondary hover:text-primary',
        );

    return (
        <div id="konten" className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
            <a
                href="#isi-halaman"
                className="sr-only focus:not-sr-only focus:block focus:bg-primary focus:p-4 focus:text-primary-foreground"
            >
                Lewati navigasi
            </a>
            <header className="sticky top-0 z-30 border-b border-border bg-card print:hidden">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
                    <Link
                        href="/"
                        className="inline-flex min-h-11 shrink-0 items-center gap-2 font-heading text-xl font-bold tracking-tight text-primary"
                    >
                        <TrainFront aria-hidden="true" className="size-6" strokeWidth={2} />
                        RailSync
                    </Link>

                    <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <Link href="/" aria-current={isHome ? 'page' : undefined} className={navLink(isHome)}>
                            Beranda
                        </Link>

                        {isSigned && (
                            <Link href="/#reservasi" className={navLink(false)}>
                                Tiket Saya
                            </Link>
                        )}

                        {isInspectorUser && (
                            <Link href="/#inspeksi" className={navLink(false)}>
                                Inspeksi
                            </Link>
                        )}

                        {isAdminUser && (
                            <Link
                                href="/admin"
                                aria-current={isAdmin ? 'page' : undefined}
                                className={navLink(isAdmin)}
                            >
                                Operasional
                            </Link>
                        )}

                        {(isAdminUser || isOperatorUser) && (
                            <Link
                                href="/admin/data"
                                aria-current={isData ? 'page' : undefined}
                                className={navLink(isData)}
                            >
                                Data
                            </Link>
                        )}

                        <Link href={isSigned ? '/account' : '/login'} className={`${secondary} gap-2`}>
                            <User aria-hidden="true" className="size-4" />
                            {isSigned ? 'Akun' : 'Masuk'}
                        </Link>
                    </nav>
                </div>
            </header>

            <main id="isi-halaman" tabIndex={-1} className="min-w-0 flex-1">
                {children}
            </main>

            <footer className="border-t border-border bg-card print:hidden">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs leading-5 text-muted-foreground sm:px-6">
                    <span>
                        RailSync — Sistem Simulasi Reservasi &amp; Tiket Kereta Api. Seluruh jadwal, tarif, dan
                        pembayaran bersifat simulasi.
                    </span>
                    <span className="font-mono">IDR · WIB</span>
                </div>
            </footer>
        </div>
    );
}

export function Notice({ value }: { value: unknown }) {
    return typeof value === 'string' ? (
        <p
            role="status"
            className="rounded-lg border border-success bg-success-container px-4 py-3 text-sm leading-5 text-success"
        >
            {value}
        </p>
    ) : null;
}

export function Errors({ errors }: { errors: Record<string, unknown> }) {
    return Object.keys(errors).length ? (
        <div
            role="alert"
            className="space-y-1 rounded-lg border border-destructive bg-error-container px-4 py-3 text-sm leading-5 text-destructive"
        >
            {Object.entries(errors).map(([key, value]) => (
                <p key={key}>{String(value)}</p>
            ))}
        </div>
    ) : null;
}

import { Link, usePage } from '@inertiajs/react';
import { cn } from 'cn';
import { AlertCircle, ArrowUpRight, CheckCircle2, Ticket, TrainFront, User } from 'lucide-react';
import { useEffect, useState } from 'react';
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
    name?: string;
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
    const shared = page.props.auth;
    const isSigned = signed ?? shared?.signed ?? false;
    const isAdmin = admin ?? shared?.admin ?? false;
    const isOperator = operator ?? shared?.operator ?? false;
    const isInspector = inspector ?? shared?.inspector ?? false;

    const [urlPart, initialHash = ''] = page.url.split('#');
    const path = urlPart.split('?')[0];
    const [activeHash, setActiveHash] = useState(initialHash);

    useEffect(() => {
        setActiveHash(window.location.hash.replace(/^#/, '') || initialHash);
        const onHashChange = () => setActiveHash(window.location.hash.replace(/^#/, ''));
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, [initialHash, page.url]);

    const isAuth = ['/login', '/register', '/forgot-password'].includes(path) || path.startsWith('/reset-password/');
    const view = isAuth ? 'auth' : path === '/account' ? 'account' : 'travel';

    const ticketHref = isSigned ? '/#reservasi' : '/login?next=%2F%23reservasi';
    const isTicketAnchor = path === '/' && (activeHash === 'reservasi' || activeHash === 'tiket');

    const staffPortal = isAdmin
        ? { href: '/admin', label: 'Buka Portal Administrator', role: 'ADMIN' }
        : isOperator
          ? { href: '/admin/data', label: 'Buka Portal Operator', role: 'OPERATOR' }
          : isInspector
            ? { href: '/inspector', label: 'Buka Portal Inspector', role: 'INSPECTOR' }
            : null;

    const firstName = shared?.name?.trim().split(/\s+/)[0];

    return (
        <div
            id="konten"
            data-view={view}
            data-portal="customer"
            className="rail-shell flex min-h-dvh flex-col bg-background font-sans text-foreground"
        >
            <a
                href="#isi-halaman"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
            >
                Lewati ke konten utama
            </a>

            {!isAuth && staffPortal && (
                <div className="border-b border-primary-container bg-primary text-xs text-primary-foreground print:hidden">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1 sm:px-6">
                        <span className="text-primary-container-foreground">
                            Anda sedang melihat <strong className="text-primary-foreground">Halaman Penumpang</strong>{' '}
                            sebagai akun petugas (<span className="font-mono">{staffPortal.role}</span>).
                        </span>
                        <Link
                            href={staffPortal.href}
                            className="inline-flex min-h-11 items-center gap-1 rounded px-2 font-semibold text-primary-foreground underline hover:text-primary-container-foreground"
                        >
                            <span>{staffPortal.label}</span>
                            <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </Link>
                    </div>
                </div>
            )}

            {!isAuth && (
                <header className="rail-header print:hidden">
                    <div className="rail-header-inner">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-1 font-heading text-xl font-bold tracking-tight text-primary"
                        >
                            <TrainFront aria-hidden="true" className="size-6" strokeWidth={2.2} />
                            <span>RailSync</span>
                        </Link>

                        <div className="flex items-center gap-2 sm:gap-6">
                            <nav aria-label="Navigasi penumpang" className="rail-desktop-nav">
                                <Link
                                    href="/"
                                    aria-current={path === '/' && !isTicketAnchor ? 'page' : undefined}
                                    className={cn(
                                        'rail-nav-link',
                                        path === '/' && !isTicketAnchor && 'rail-nav-active',
                                    )}
                                >
                                    Beranda
                                </Link>
                                <Link
                                    href={ticketHref}
                                    aria-current={isTicketAnchor ? 'page' : undefined}
                                    className={cn('rail-nav-link', isTicketAnchor && 'rail-nav-active')}
                                >
                                    Tiket Saya
                                </Link>
                            </nav>

                            <div className="flex items-center gap-1.5 md:hidden">
                                <Link
                                    href={ticketHref}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-primary"
                                >
                                    <Ticket aria-hidden="true" className="size-4" />
                                    <span>Tiket Saya</span>
                                </Link>
                            </div>

                            <Link
                                href={isSigned ? '/account' : '/login'}
                                aria-current={path === '/account' || path === '/login' ? 'page' : undefined}
                                className={cn(
                                    buttonVariants({ variant: 'outline' }),
                                    'gap-1.5 border-border bg-muted/60 px-3 text-foreground hover:bg-surface-container sm:px-4',
                                )}
                            >
                                <User aria-hidden="true" className="size-4 text-primary" />
                                <span>{isSigned ? firstName || 'Akun' : 'Masuk'}</span>
                            </Link>
                        </div>
                    </div>
                </header>
            )}

            <main id="isi-halaman" tabIndex={-1} className="min-w-0 flex-1 outline-none">
                {children}
            </main>

            {!isAuth && (
                <footer className="rail-footer print:hidden">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
                        <p className="text-xs leading-5 text-muted-foreground">
                            <span className="font-heading font-semibold text-primary">RailSync</span> · Sistem Simulasi
                            Reservasi Kereta Api. Seluruh jadwal, tarif, pembayaran, dan tiket bersifat simulasi serta
                            tidak berafiliasi dengan operator kereta api nyata.
                        </p>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                            v1.2.0 · IDR · WIB
                        </span>
                    </div>
                </footer>
            )}
        </div>
    );
}

export function Notice({ value }: { value: unknown }) {
    return typeof value === 'string' ? (
        <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success-container px-4 py-3 text-sm leading-5 text-on-success-container"
        >
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
            <p className="font-medium">{value}</p>
        </div>
    ) : null;
}

export function Errors({ errors }: { errors: Record<string, unknown> }) {
    return Object.keys(errors).length ? (
        <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-error-container px-4 py-3 text-sm leading-5 text-on-error-container"
        >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="space-y-1">
                {Object.entries(errors).map(([key, value]) => (
                    <p key={key} className="font-medium">
                        {String(value)}
                    </p>
                ))}
            </div>
        </div>
    ) : null;
}

import { Form, Link, usePage } from '@inertiajs/react';
import { cn } from 'cn';
import { ArrowUpRight, LogOut, Menu, TrainFront, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';

export type OperationalNavItem = {
    id: string;
    label: string;
    icon?: ReactNode;
    active?: boolean;
    badge?: string | number;
    href?: string;
    onClick?: () => void;
};

type SharedAuth = {
    signed?: boolean;
    admin?: boolean;
    operator?: boolean;
    inspector?: boolean;
    role?: string;
    name?: string;
    email?: string;
};

function initials(value?: string) {
    if (!value) return 'RS';
    const parts = value.trim().split(/\s+/).slice(0, 2);

    return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || 'RS';
}

export function OperationalShell({
    children,
    role,
    navItems,
    layout = 'sidebar',
    subtitle,
}: {
    children: ReactNode;
    role: 'ADMIN' | 'OPERATOR' | 'INSPECTOR';
    navItems: OperationalNavItem[];
    layout?: 'sidebar' | 'topbar';
    subtitle?: string;
}) {
    const page = usePage<{ auth?: SharedAuth }>();
    const auth = page.props.auth;
    const staffName = auth?.name || (role === 'ADMIN' ? 'Administrator' : `Petugas ${role}`);
    const roleTitle =
        role === 'ADMIN' ? 'Administrator Sistem' : role === 'OPERATOR' ? 'Operator Perjalanan' : 'Petugas Inspector';

    const [drawerOpen, setDrawerOpen] = useState(false);

    useEffect(() => {
        setDrawerOpen(false);
    }, [page.url]);

    useEffect(() => {
        if (!drawerOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setDrawerOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [drawerOpen]);

    function renderNavItem(item: OperationalNavItem, compact = false) {
        const classes = cn(
            'inline-flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm font-semibold transition-colors duration-100',
            compact ? 'shrink-0' : 'w-full justify-between text-left',
            item.active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        );

        const content = (
            <>
                <span className="inline-flex min-w-0 items-center gap-2.5">
                    {item.icon && <span className="shrink-0 [&_svg]:size-4">{item.icon}</span>}
                    <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                    <span
                        className={cn(
                            'rounded-full px-2 py-0.5 font-mono text-xs tabular-nums',
                            item.active
                                ? 'bg-primary-container text-primary-foreground'
                                : 'bg-surface-container text-muted-foreground',
                        )}
                    >
                        {item.badge}
                    </span>
                )}
            </>
        );

        if (item.href) {
            return (
                <Link
                    key={item.id}
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                    className={classes}
                >
                    {content}
                </Link>
            );
        }

        return (
            <button
                key={item.id}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                onClick={() => {
                    item.onClick?.();
                    setDrawerOpen(false);
                }}
                className={classes}
            >
                {content}
            </button>
        );
    }

    if (layout === 'topbar') {
        return (
            <div
                id="konten-operasional"
                data-portal={role.toLowerCase()}
                className="rail-shell flex min-h-dvh flex-col bg-background font-sans text-foreground"
            >
                <a
                    href="#isi-operasional"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
                >
                    Lewati ke panel operasional
                </a>

                <header className="sticky top-0 z-30 border-b border-border bg-card print:hidden">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <Link
                                href={role === 'INSPECTOR' ? '/inspector' : '/admin/data'}
                                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-1 font-heading text-xl font-bold tracking-tight text-primary"
                            >
                                <TrainFront aria-hidden="true" className="size-6" strokeWidth={2.2} />
                                <span>RailSync</span>
                            </Link>
                            <Badge variant="info" className="font-mono">
                                {role}
                            </Badge>
                        </div>

                        <nav aria-label={`Menu ${roleTitle}`} className="hidden items-center gap-1.5 lg:flex">
                            {navItems.map((item) => renderNavItem(item, true))}
                        </nav>

                        <div className="flex items-center gap-2">
                            <span className="hidden text-xs text-muted-foreground xl:inline">
                                Petugas: <strong className="font-semibold text-foreground">{staffName}</strong>
                            </span>
                            <Link
                                href="/"
                                className={cn(
                                    buttonVariants({ variant: 'ghost' }),
                                    'hidden gap-1.5 px-3 text-xs text-muted-foreground hover:text-primary sm:inline-flex',
                                )}
                            >
                                <span>Portal Penumpang</span>
                                <ArrowUpRight aria-hidden="true" className="size-3.5" />
                            </Link>
                            <Link
                                href="/account"
                                className={cn(
                                    buttonVariants({ variant: 'outline' }),
                                    'hidden gap-1.5 px-3 sm:inline-flex',
                                )}
                            >
                                <User aria-hidden="true" className="size-4 text-primary" />
                                <span>Profil</span>
                            </Link>
                            <Form action="/logout" method="post" className="hidden sm:block">
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className={cn(
                                            buttonVariants({ variant: 'outline' }),
                                            'gap-1.5 px-3 text-foreground',
                                        )}
                                    >
                                        <LogOut aria-hidden="true" className="size-4" />
                                        <span>{processing ? 'Keluar…' : 'Keluar'}</span>
                                    </button>
                                )}
                            </Form>

                            <button
                                type="button"
                                aria-expanded={drawerOpen}
                                aria-controls="operational-mobile-menu"
                                aria-label={drawerOpen ? 'Tutup menu petugas' : 'Buka menu petugas'}
                                onClick={() => setDrawerOpen((v) => !v)}
                                className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-card text-primary hover:bg-muted lg:hidden"
                            >
                                {drawerOpen ? (
                                    <X aria-hidden="true" className="size-5" />
                                ) : (
                                    <Menu aria-hidden="true" className="size-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {drawerOpen && (
                        <div
                            id="operational-mobile-menu"
                            className="space-y-3 border-t border-border bg-card px-4 py-3 lg:hidden"
                        >
                            <div className="flex items-center justify-between border-b border-dashed border-border pb-2.5 text-xs">
                                <div>
                                    <p className="font-semibold text-foreground">{staffName}</p>
                                    <p className="text-muted-foreground">{roleTitle}</p>
                                </div>
                                <Badge variant="info" className="font-mono">
                                    {role}
                                </Badge>
                            </div>
                            <nav aria-label={`Menu mobile ${roleTitle}`} className="grid gap-1">
                                {navItems.map((item) => renderNavItem(item))}
                            </nav>
                            <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-2.5">
                                <Link href="/account" className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}>
                                    Profil Petugas
                                </Link>
                                <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'flex-1 gap-1')}>
                                    <span>Portal Penumpang</span>
                                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                                </Link>
                                <Form action="/logout" method="post" className="w-full">
                                    {({ processing }) => (
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className={cn(buttonVariants({ variant: 'destructive' }), 'w-full gap-2')}
                                        >
                                            <LogOut aria-hidden="true" className="size-4" />
                                            <span>{processing ? 'Keluar…' : 'Keluar Sesi Petugas'}</span>
                                        </button>
                                    )}
                                </Form>
                            </div>
                        </div>
                    )}
                </header>

                <main id="isi-operasional" tabIndex={-1} className="min-w-0 flex-1 outline-none">
                    {children}
                </main>

                <footer className="border-t border-border bg-muted print:hidden">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
                        <span>
                            <strong className="font-heading text-primary">RailSync Operational Portal</strong> ·{' '}
                            {subtitle ?? `Lingkungan kerja ${roleTitle} (terpisah dari portal pemesanan penumpang).`}
                        </span>
                        <span className="font-mono tabular-nums">RBAC: {role} · WIB</span>
                    </div>
                </footer>
            </div>
        );
    }

    return (
        <div
            id="konten-operasional"
            data-portal="admin"
            className="rail-shell flex min-h-dvh flex-col bg-background font-sans text-foreground lg:flex-row"
        >
            <a
                href="#isi-operasional"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
            >
                Lewati ke konten administrator
            </a>

            <aside
                aria-label="Sidebar Administrator"
                className="flex shrink-0 flex-col justify-between border-b border-border bg-card lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:border-r lg:border-b-0 print:hidden"
            >
                <div className="space-y-5 p-4 lg:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <Link
                                href="/admin"
                                className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 font-heading text-xl font-bold tracking-tight text-primary"
                            >
                                <TrainFront aria-hidden="true" className="size-6" strokeWidth={2.2} />
                                <span>RailSync</span>
                            </Link>
                            <Badge variant="secondary" className="bg-accent font-mono text-primary">
                                {role}
                            </Badge>
                        </div>

                        <button
                            type="button"
                            aria-expanded={drawerOpen}
                            aria-controls="admin-mobile-nav"
                            aria-label={drawerOpen ? 'Tutup menu administrator' : 'Buka menu administrator'}
                            onClick={() => setDrawerOpen((v) => !v)}
                            className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-card text-primary hover:bg-muted lg:hidden"
                        >
                            {drawerOpen ? (
                                <X aria-hidden="true" className="size-5" />
                            ) : (
                                <Menu aria-hidden="true" className="size-5" />
                            )}
                        </button>
                    </div>

                    <nav aria-label="Menu Administrator" className="hidden flex-col gap-1 lg:flex">
                        {navItems.map((item) => renderNavItem(item))}
                    </nav>

                    {drawerOpen && (
                        <div id="admin-mobile-nav" className="space-y-3 border-t border-border pt-3 lg:hidden">
                            <nav aria-label="Menu Mobile Administrator" className="grid gap-1">
                                {navItems.map((item) => renderNavItem(item))}
                            </nav>
                            <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-3">
                                <Link href="/account" className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}>
                                    Profil Admin
                                </Link>
                                <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'flex-1 gap-1')}>
                                    <span>Portal Penumpang</span>
                                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                                </Link>
                                <Form action="/logout" method="post" className="w-full">
                                    {({ processing }) => (
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className={cn(buttonVariants({ variant: 'destructive' }), 'w-full gap-2')}
                                        >
                                            <LogOut aria-hidden="true" className="size-4" />
                                            <span>{processing ? 'Keluar…' : 'Keluar Sesi Admin'}</span>
                                        </button>
                                    )}
                                </Form>
                            </div>
                        </div>
                    )}
                </div>

                <div className="hidden space-y-3 border-t border-border p-5 lg:block">
                    <div className="flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-sm font-bold text-primary"
                        >
                            {initials(staffName)}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">{staffName}</p>
                            <p className="truncate text-xs text-muted-foreground">{roleTitle}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                        <Link href="/account" className={cn(buttonVariants({ variant: 'outline' }), 'px-2.5 text-xs')}>
                            Profil Akun
                        </Link>
                        <Form action="/logout" method="post">
                            {({ processing }) => (
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className={cn(
                                        buttonVariants({ variant: 'outline' }),
                                        'w-full gap-1 px-2.5 text-xs text-destructive hover:bg-error-container/50',
                                    )}
                                >
                                    <LogOut aria-hidden="true" className="size-3.5" />
                                    <span>{processing ? '…' : 'Keluar'}</span>
                                </button>
                            )}
                        </Form>
                    </div>

                    <Link
                        href="/"
                        className="inline-flex min-h-11 w-full items-center justify-between rounded-md border border-dashed border-border bg-muted/60 px-3 text-xs font-semibold text-muted-foreground transition-colors duration-100 hover:border-primary hover:text-primary"
                    >
                        <span>Lihat Portal Penumpang</span>
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                </div>
            </aside>

            <main
                id="isi-operasional"
                tabIndex={-1}
                className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8"
            >
                <div className="mx-auto max-w-6xl">{children}</div>
            </main>
        </div>
    );
}

import { Link } from '@inertiajs/react';
import { cn } from 'cn';
import { TrainFront } from 'lucide-react';
import type { ReactNode } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { cardSurface } from '@/components/ui/card';
import { inputStyles } from '@/components/ui/input';

export const field = `mt-1 block ${inputStyles}`;

export const primary = cn(buttonVariants());

export const secondary = cn(buttonVariants({ variant: 'outline' }));

export const panel = cardSurface;

const navigationLink =
    'inline-flex min-h-11 items-center border-b-2 border-transparent px-1 text-sm font-semibold text-primary transition-colors duration-100 hover:border-secondary focus-visible:rounded-sm';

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
        <div id="konten" className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
            <a
                href="#isi-halaman"
                className="sr-only focus:not-sr-only focus:block focus:bg-primary focus:p-4 focus:text-primary-foreground"
            >
                Lewati navigasi
            </a>
            <header className="border-b border-border bg-card print:hidden">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
                    <Link
                        href="/"
                        className="inline-flex min-h-11 shrink-0 items-center gap-2 font-heading text-xl font-bold tracking-tight text-primary"
                    >
                        <TrainFront aria-hidden="true" className="size-6" strokeWidth={1.8} />
                        RailSync
                    </Link>

                    <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <Link href="/" className={navigationLink}>
                            Perjalanan
                        </Link>

                        {signed && (
                            <Link href="/#reservasi" className={navigationLink}>
                                Reservasi
                            </Link>
                        )}

                        {admin && (
                            <Link href="/admin" className={navigationLink}>
                                Operasional
                            </Link>
                        )}

                        {(admin || operator) && (
                            <Link href="/admin/data" className={navigationLink}>
                                Data
                            </Link>
                        )}

                        <Link href={signed ? '/account' : '/login'} className={secondary}>
                            {signed ? 'Akun' : 'Masuk'}
                        </Link>
                    </nav>
                </div>
            </header>

            <main id="isi-halaman" tabIndex={-1} className="min-w-0 flex-1">
                {children}
            </main>

            <footer className="border-t border-border bg-card print:hidden">
                <div className="mx-auto max-w-6xl px-4 py-6 text-xs leading-5 text-muted-foreground sm:px-6">
                    RailSync · Sistem reservasi kereta simulasi
                </div>
            </footer>
        </div>
    );
}

export function Notice({ value }: { value: unknown }) {
    return typeof value === 'string' ? (
        <p
            role="status"
            className="rounded-md border border-success bg-success-container px-4 py-3 text-sm leading-5 text-success"
        >
            {value}
        </p>
    ) : null;
}

export function Errors({ errors }: { errors: Record<string, unknown> }) {
    return Object.keys(errors).length ? (
        <div
            role="alert"
            className="space-y-1 rounded-md border border-destructive bg-error-container px-4 py-3 text-sm leading-5 text-destructive"
        >
            {Object.entries(errors).map(([key, value]) => (
                <p key={key}>{String(value)}</p>
            ))}
        </div>
    ) : null;
}

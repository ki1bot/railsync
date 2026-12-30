import { ArrowRight, CheckCircle2, CircleX, Printer, Ticket as TicketIcon, TrainFront } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { panel, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';
import { statuses } from './types';
import type { Station, Ticket } from './types';

const ticketBadge: Record<string, { variant: 'info' | 'success' | 'destructive'; icon: typeof TicketIcon }> = {
    ISSUED: { variant: 'info', icon: TicketIcon },
    CHECKED_IN: { variant: 'success', icon: CheckCircle2 },
    CANCELLED: { variant: 'destructive', icon: CircleX },
};

function splitDateTime(value: string) {
    const parts = value.trim().split(/\s+/);
    if (parts.length >= 4) {
        return {
            date: parts.slice(0, 3).join(' '),
            time: parts.slice(3).join(' '),
        };
    }
    return { date: '', time: value };
}

function durationLabel(departure: string, arrival: string) {
    const start = Date.parse(departure);
    const end = Date.parse(arrival);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
    const mins = Math.round((end - start) / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;

    return h > 0 ? `${h}j ${m}m` : `${m}m`;
}

export default function TicketSection({ tickets, stations }: { tickets: Ticket[]; stations: Station[] }) {
    const station = (code: string) => stations.find((s) => s.code === code)?.name ?? code;

    return (
        <section id="tiket" aria-labelledby="judul-tiket" className="min-w-0 scroll-mt-20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div>
                    <h2 id="judul-tiket" className="font-heading text-xl font-semibold">
                        E-Ticket Digital &amp; Cetak QR
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Tunjukkan QR Code unik setiap penumpang kepada petugas Inspector saat boarding.
                    </p>
                </div>

                {!!tickets.length && (
                    <button type="button" className={`${secondary} gap-2`} onClick={() => window.print()}>
                        <Printer aria-hidden="true" />
                        <span>Cetak E-Ticket</span>
                    </button>
                )}
            </div>

            {!tickets.length && (
                <div className={`${panel} p-8 text-center`}>
                    <TicketIcon aria-hidden="true" className="mx-auto size-8 text-primary" />
                    <h3 className="mt-2 font-heading text-lg font-semibold">Belum ada e-ticket aktif</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                        E-ticket beserta QR Code terverifikasi server diterbitkan otomatis setelah pembayaran simulasi
                        berhasil.
                    </p>
                </div>
            )}

            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
                {tickets.map((t) => {
                    const badge = ticketBadge[t.status] ?? { variant: 'info' as const, icon: TicketIcon };
                    const BadgeIcon = badge.icon;
                    const dep = splitDateTime(t.departure);
                    const arr = splitDateTime(t.arrival);
                    const duration = durationLabel(t.departure, t.arrival);

                    return (
                        <article
                            key={t.token}
                            className="rail-ticket-card break-inside-avoid overflow-hidden print:border-foreground/40"
                        >
                            <header className="flex flex-wrap items-center justify-between gap-3 bg-primary px-4 py-3.5 text-primary-foreground sm:px-6 print:border-b print:border-border print:bg-card print:text-foreground">
                                <div className="flex items-center gap-2.5">
                                    <TrainFront aria-hidden="true" className="size-5 shrink-0" />
                                    <div>
                                        <p className="font-mono text-[11px] text-primary-container-foreground print:text-muted-foreground">
                                            E-Ticket Resmi Simulasi · KA #{t.trip}
                                        </p>
                                        <h3 className="font-heading text-base font-bold sm:text-lg">{t.train}</h3>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant={badge.variant}>
                                        <BadgeIcon aria-hidden="true" />
                                        <span>
                                            {t.status} · {statuses[t.status] ?? t.status}
                                        </span>
                                    </Badge>
                                </div>
                            </header>

                            <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[1fr_240px]">
                                <div className="min-w-0 space-y-5">
                                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg bg-muted/60 p-4">
                                        <div>
                                            <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
                                                {dep.time}
                                            </p>
                                            <p className="mt-0.5 font-heading text-base font-bold text-primary">
                                                {t.origin}
                                            </p>
                                            <p className="text-xs text-muted-foreground">{station(t.origin)}</p>
                                        </div>

                                        <div className="flex flex-col items-center gap-1 px-2">
                                            <ArrowRight aria-hidden="true" className="size-4 text-primary" />
                                            {duration && (
                                                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                                    {duration}
                                                </span>
                                            )}
                                        </div>

                                        <div className="text-right">
                                            <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
                                                {arr.time}
                                            </p>
                                            <p className="mt-0.5 font-heading text-base font-bold text-primary">
                                                {t.destination}
                                            </p>
                                            <p className="text-xs text-muted-foreground">{station(t.destination)}</p>
                                        </div>
                                    </div>

                                    <dl className="grid gap-4 border-t border-dashed border-border pt-4 text-sm sm:grid-cols-3">
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Penumpang</dt>
                                            <dd className="mt-0.5 font-heading text-base font-semibold">
                                                {t.passenger}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Nomor Kursi</dt>
                                            <dd className="mt-0.5">
                                                <span className="inline-flex rounded bg-accent px-2.5 py-0.5 font-mono text-sm font-bold text-primary">
                                                    Kursi {t.seat}
                                                </span>
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Tanggal Berangkat</dt>
                                            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums sm:text-sm">
                                                {dep.date || t.departure}
                                            </dd>
                                        </div>
                                    </dl>

                                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                                        <p className="text-[11px] text-muted-foreground">Token Validasi Server</p>
                                        <p className="break-all font-mono text-xs font-medium text-foreground">
                                            {t.token}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-muted/70 p-4 text-center">
                                    {t.status === 'ISSUED' ? (
                                        <>
                                            <div className="rounded-lg border border-border bg-card p-3">
                                                <QRCodeSVG value={t.token} size={132} marginSize={2} />
                                            </div>
                                            <p className="font-mono text-xs font-semibold text-foreground">
                                                REF: {t.token.slice(0, 8).toUpperCase()}
                                            </p>
                                            <p className="text-[11px] leading-4 text-muted-foreground">
                                                Tunjukkan QR ini ke petugas Inspector di gerbang boarding peron.
                                            </p>
                                        </>
                                    ) : (
                                        <div className="space-y-1.5 py-6">
                                            <Badge variant={badge.variant} className="mx-auto">
                                                <BadgeIcon aria-hidden="true" />
                                                <span>{statuses[t.status] ?? t.status}</span>
                                            </Badge>
                                            <p className="max-w-44 text-xs text-muted-foreground">
                                                {t.status === 'CHECKED_IN'
                                                    ? 'Tiket ini sudah divalidasi untuk boarding dan tidak dapat dipindai ulang.'
                                                    : 'Tiket ini telah dibatalkan dan tidak lagi berlaku untuk perjalanan.'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted px-4 py-2.5 text-[11px] text-muted-foreground sm:px-6">
                                <span>
                                    Catatan: Tiket ini hanya berlaku untuk simulasi sistem RailSync dan tidak dapat
                                    digunakan pada perjalanan kereta api komersial nyata.
                                </span>
                                <span className="font-mono">Validasi Token Unik</span>
                            </footer>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}

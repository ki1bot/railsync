import { CheckCircle2, CircleX, Printer, Ticket as TicketIcon, TrainFront } from 'lucide-react';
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

export default function TicketSection({ tickets, stations }: { tickets: Ticket[]; stations: Station[] }) {
    const station = (code: string) => stations.find((s) => s.code === code)?.name ?? code;

    return (
        <section id="tiket" aria-labelledby="judul-tiket" className="scroll-mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div>
                    <h2 id="judul-tiket" className="font-heading text-xl font-semibold">
                        E-ticket saya
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Tiket simulasi, bukan dokumen perjalanan resmi operator kereta api.
                    </p>
                </div>

                {!!tickets.length && (
                    <button type="button" className={`${secondary} gap-2`} onClick={() => window.print()}>
                        <Printer aria-hidden="true" />
                        Cetak e-ticket
                    </button>
                )}
            </div>

            {!tickets.length && (
                <div className={`${panel} p-6 text-center text-sm text-muted-foreground`}>
                    Tiket diterbitkan otomatis setelah pembayaran simulasi berhasil.
                </div>
            )}

            <div className="grid gap-4">
                {tickets.map((t) => {
                    const badge = ticketBadge[t.status] ?? { variant: 'info' as const, icon: TicketIcon };
                    const BadgeIcon = badge.icon;

                    return (
                        <article
                            key={t.token}
                            className={`${panel} break-inside-avoid overflow-hidden print:border-foreground/30`}
                        >
                            <header className="flex flex-wrap items-center justify-between gap-2 bg-primary px-4 py-3 text-primary-foreground sm:px-6 print:bg-card print:text-foreground print:border-b print:border-border">
                                <div className="flex items-center gap-2">
                                    <TrainFront aria-hidden="true" className="size-4 shrink-0" />
                                    <span className="font-heading text-base font-semibold">{t.train}</span>
                                    <span className="font-mono text-xs text-primary-container-foreground print:text-muted-foreground">
                                        · Perjalanan #{t.trip}
                                    </span>
                                </div>
                                <Badge variant={badge.variant}>
                                    <BadgeIcon aria-hidden="true" />
                                    {statuses[t.status] ?? t.status}
                                </Badge>
                            </header>

                            <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:p-6">
                                <div className="min-w-0 space-y-4">
                                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                                        <div>
                                            <p className="font-heading text-lg font-bold">
                                                {station(t.origin)}{' '}
                                                <span className="font-mono text-sm font-medium text-muted-foreground">
                                                    ({t.origin})
                                                </span>
                                            </p>
                                            <p className="font-mono text-xs text-muted-foreground">{t.departure}</p>
                                        </div>
                                        <span
                                            aria-hidden="true"
                                            className="h-px w-8 border-t border-dashed border-border sm:w-14"
                                        />
                                        <div className="text-right sm:text-left">
                                            <p className="font-heading text-lg font-bold">
                                                {station(t.destination)}{' '}
                                                <span className="font-mono text-sm font-medium text-muted-foreground">
                                                    ({t.destination})
                                                </span>
                                            </p>
                                            <p className="font-mono text-xs text-muted-foreground">{t.arrival}</p>
                                        </div>
                                    </div>

                                    <dl className="grid gap-3 border-t border-dashed border-border pt-3 text-sm sm:grid-cols-3">
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Penumpang</dt>
                                            <dd className="font-semibold">{t.passenger}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Kursi</dt>
                                            <dd className="font-mono font-semibold text-primary">{t.seat}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Nomor tiket</dt>
                                            <dd className="break-all font-mono text-xs">{t.token}</dd>
                                        </div>
                                    </dl>
                                </div>

                                <div className="flex flex-col items-center justify-center gap-2 border-t border-dashed border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                                    {t.status === 'ISSUED' ? (
                                        <>
                                            <div className="rounded-md border border-border bg-card p-2">
                                                <QRCodeSVG value={t.token} size={116} marginSize={2} />
                                            </div>
                                            <p className="text-center text-[11px] text-muted-foreground">
                                                Tunjukkan QR ke Inspector
                                            </p>
                                        </>
                                    ) : (
                                        <p className="max-w-32 text-center text-xs text-muted-foreground">
                                            {t.status === 'CHECKED_IN'
                                                ? 'Tiket telah digunakan untuk check-in.'
                                                : 'Tiket tidak lagi berlaku.'}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <footer className="border-t border-border bg-muted px-4 py-2 text-[11px] text-muted-foreground sm:px-6">
                                Dokumen simulasi RailSync · Validasi token unik dilakukan pada server.
                            </footer>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}

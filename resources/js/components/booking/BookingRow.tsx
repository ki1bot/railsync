import { Form, Link } from '@inertiajs/react';
import { CircleAlert, CircleCheck, CircleX, Clock, Landmark, QrCode, Ticket, Timer, Wallet } from 'lucide-react';
import { useState } from 'react';

import { money, primary, secondary } from '@/components/RailShell';
import RailwayExperience from '@/components/railway/RailwayExperience';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { paymentMethods, statuses } from './types';
import type { Booking, PaymentEvent, Station } from './types';

const methodInfo: Record<string, { hint: string; icon: typeof Landmark }> = {
    VIRTUAL_ACCOUNT: { hint: 'Konfirmasi instan melalui nomor virtual simulasi', icon: Landmark },
    QRIS: { hint: 'Simulasi pemindaian kode QR instan', icon: QrCode },
    EWALLET: { hint: 'Simulasi pembayaran dengan dompet digital', icon: Wallet },
    BANK_TRANSFER: { hint: 'Simulasi transfer antarbank', icon: Landmark },
};

const statusBadge: Record<
    string,
    { variant: 'warning' | 'success' | 'destructive' | 'secondary'; icon: typeof Clock }
> = {
    PENDING_PAYMENT: { variant: 'warning', icon: Clock },
    CONFIRMED: { variant: 'success', icon: CircleCheck },
    EXPIRED: { variant: 'destructive', icon: CircleX },
    CANCELLED: { variant: 'destructive', icon: CircleX },
};

export default function BookingRow({
    booking,
    stations = [],
    now,
    feePercent = 10,
    failure,
}: {
    booking: Booking;
    stations?: Station[];
    now: number;
    feePercent?: number;
    failure?: PaymentEvent;
}) {
    const [awaitingPayment, setAwaitingPayment] = useState(false);
    const [method, setMethod] = useState('VIRTUAL_ACCOUNT');
    const [confirming, setConfirming] = useState(false);
    const left = Math.max(0, booking.deadline_unix - now);

    const pending = booking.status === 'PENDING_PAYMENT' && left > 0;
    const status = booking.status === 'PENDING_PAYMENT' && !pending ? 'EXPIRED' : booking.status;
    const badge = statusBadge[status] ?? { variant: 'secondary' as const, icon: Clock };
    const BadgeIcon = badge.icon;

    const countdown = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    const estimatedRefund = booking.estimated_refund ?? Math.floor((booking.total * (100 - feePercent)) / 100);
    const canCancel = booking.can_cancel && (pending || status === 'CONFIRMED');
    const stationName = (code: string) => stations.find((s) => s.code === code)?.name ?? code;

    return (
        <article className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 border-t border-border p-4 sm:p-6">
            {awaitingPayment && booking.status === 'CONFIRMED' && booking.payment_reference && (
                <div className="space-y-3 rounded-xl border border-success/30 bg-success-container/60 p-4">
                    <p role="status" className="flex items-center gap-2 font-semibold text-on-success-container">
                        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                        <span>Pembayaran simulasi berhasil dan e-ticket telah diterbitkan.</span>
                    </p>
                    <RailwayExperience train={booking.train} departing />
                </div>
            )}

            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                            #{booking.id.slice(0, 8).toUpperCase()}
                        </span>
                        <Badge variant={badge.variant}>
                            <BadgeIcon aria-hidden="true" />
                            <span>{statuses[status] ?? status}</span>
                        </Badge>
                    </div>
                    <h3 className="font-heading text-lg font-semibold">{booking.train}</h3>
                    <p className="text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                            {stationName(booking.origin)} ({booking.origin})
                        </span>{' '}
                        →{' '}
                        <span className="font-medium text-foreground">
                            {stationName(booking.destination)} ({booking.destination})
                        </span>
                    </p>
                    <p className="break-all font-mono text-xs text-muted-foreground">ID Reservasi: {booking.id}</p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-muted-foreground">Total Nominal</p>
                    <p className="font-mono text-xl font-bold text-primary tabular-nums">
                        {money.format(booking.total)}
                    </p>
                </div>
            </header>

            {pending && (
                <div className="grid gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-warning/40 bg-warning-container p-4 text-on-warning-container">
                        <div className="flex items-start gap-3">
                            <Timer aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
                            <div>
                                <p className="font-heading text-base font-semibold">Menunggu Pembayaran Simulasi</p>
                                <p className="text-sm">
                                    Selesaikan simulasi sebelum {booking.deadline} agar kursi tidak dilepas kembali ke
                                    inventori.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-lg border border-warning/40 bg-card px-4 py-2 text-center">
                            <p className="text-[11px] font-semibold text-muted-foreground">Sisa Waktu</p>
                            <p
                                className="font-mono text-2xl font-bold text-warning tabular-nums"
                                aria-label={`Sisa waktu pembayaran ${countdown}`}
                            >
                                {countdown}
                            </p>
                        </div>
                    </div>

                    {failure && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-error-container p-3.5 text-sm text-on-error-container"
                        >
                            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
                            <span>
                                Percobaan pembayaran pada {failure.created} (
                                {paymentMethods[failure.method] ?? failure.method}) gagal. Reservasi masih menunggu
                                pembayaran dan Anda dapat mencoba kembali sebelum batas waktu berakhir.
                            </span>
                        </div>
                    )}

                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                        <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
                            <fieldset className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5">
                                <legend className="font-heading text-base font-semibold">Pilih Metode Simulasi</legend>
                                <p className="text-xs text-muted-foreground">
                                    Pembayaran ini bersifat simulasi dan tidak memerlukan nomor kartu, PIN, atau
                                    kredensial perbankan nyata.
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {Object.entries(paymentMethods).map(([value, label]) => {
                                        const Icon = methodInfo[value]?.icon ?? Landmark;
                                        const checked = method === value;

                                        return (
                                            <label
                                                key={value}
                                                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors duration-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                                                    checked
                                                        ? 'border-primary bg-muted ring-1 ring-primary'
                                                        : 'border-border bg-card hover:bg-muted/70'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name={`method-${booking.id}`}
                                                    value={value}
                                                    checked={checked}
                                                    onChange={() => setMethod(value)}
                                                    className="size-4 accent-primary"
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-sm font-semibold">{label}</span>
                                                    <span className="block text-xs text-muted-foreground">
                                                        {methodInfo[value]?.hint}
                                                    </span>
                                                </span>
                                                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                                            </label>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            <div className="grid gap-2.5 border-t border-dashed border-border pt-4 sm:grid-cols-2">
                                <Form
                                    action={`/reservations/${booking.id}/pay`}
                                    method="post"
                                    onBefore={() => setAwaitingPayment(true)}
                                >
                                    {({ processing }) => (
                                        <>
                                            <input type="hidden" name="method" value={method} />
                                            <button disabled={processing} className={`${primary} w-full gap-2`}>
                                                <CircleCheck aria-hidden="true" />
                                                <span>{processing ? 'Memproses…' : 'Simulasikan Bayar Berhasil'}</span>
                                            </button>
                                        </>
                                    )}
                                </Form>

                                <Form action={`/reservations/${booking.id}/pay`} method="post">
                                    {({ processing }) => (
                                        <>
                                            <input type="hidden" name="method" value={method} />
                                            <input type="hidden" name="simulate_fail" value="true" />
                                            <button
                                                disabled={processing}
                                                className={`${secondary} w-full gap-2 border-destructive/40 text-destructive hover:bg-error-container/50`}
                                            >
                                                <CircleAlert aria-hidden="true" />
                                                <span>
                                                    {processing ? 'Memproses…' : 'Simulasikan Pembayaran Gagal'}
                                                </span>
                                            </button>
                                        </>
                                    )}
                                </Form>
                            </div>
                        </div>

                        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted/60 p-4">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-heading text-base font-semibold">Detail Tagihan</h4>
                                    <span className="rounded bg-card px-2 py-0.5 font-mono text-xs font-semibold">
                                        #{booking.id.slice(0, 8).toUpperCase()}
                                    </span>
                                </div>
                                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-y border-dashed border-border py-3 text-xs">
                                    <dt className="text-muted-foreground">Kereta</dt>
                                    <dd className="text-right font-semibold">{booking.train}</dd>
                                    <dt className="text-muted-foreground">Rute</dt>
                                    <dd className="text-right font-mono">
                                        {booking.origin} → {booking.destination}
                                    </dd>
                                    <dt className="text-muted-foreground">Batas Bayar</dt>
                                    <dd className="text-right font-mono tabular-nums">{booking.deadline}</dd>
                                </dl>
                            </div>
                            <div className="flex items-baseline justify-between">
                                <span className="text-xs font-semibold">Total Nominal</span>
                                <strong className="font-mono text-xl font-bold text-primary tabular-nums">
                                    {money.format(booking.total)}
                                </strong>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {status === 'EXPIRED' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-error-container p-4 text-on-error-container">
                    <div className="flex items-start gap-3">
                        <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
                        <div>
                            <p className="font-semibold">Batas Waktu Pembayaran Berakhir</p>
                            <p className="text-sm">
                                Reservasi ini telah kedaluwarsa dan kursi dilepas kembali ke inventori jadwal.
                            </p>
                        </div>
                    </div>
                    <Link href="/#pencarian" className={secondary}>
                        Cari Jadwal Baru
                    </Link>
                </div>
            )}

            {booking.payment_reference && (
                <dl className="grid gap-x-6 gap-y-1.5 rounded-xl border border-dashed border-border bg-muted/70 p-4 text-sm sm:grid-cols-[auto_1fr]">
                    <dt className="text-muted-foreground">Referensi Pembayaran</dt>
                    <dd className="break-all font-mono text-xs font-semibold sm:text-sm">
                        {booking.payment_reference}
                    </dd>
                    {booking.payment_method && (
                        <>
                            <dt className="text-muted-foreground">Metode Simulasi</dt>
                            <dd>{paymentMethods[booking.payment_method] ?? booking.payment_method}</dd>
                        </>
                    )}
                    <dt className="text-muted-foreground">Waktu Konfirmasi</dt>
                    <dd className="font-mono text-xs tabular-nums sm:text-sm">{booking.paid_at}</dd>
                    {status === 'CANCELLED' && (
                        <>
                            <dt className="text-muted-foreground">Refund Simulasi Tercatat</dt>
                            <dd className="font-mono font-semibold text-success tabular-nums">
                                {money.format(booking.refund)}
                            </dd>
                        </>
                    )}
                </dl>
            )}

            {(status === 'CONFIRMED' || canCancel) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-3">
                    <div className="flex flex-wrap items-center gap-3">
                        {status === 'CONFIRMED' && (
                            <a href="#tiket" className={`${secondary} gap-2`}>
                                <Ticket aria-hidden="true" />
                                <span>Lihat E-Ticket &amp; QR</span>
                            </a>
                        )}

                        {canCancel && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setConfirming(true)}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-destructive/40 bg-card px-3.5 text-xs font-semibold text-destructive transition-colors duration-100 hover:bg-error-container/60"
                                >
                                    <CircleX aria-hidden="true" className="size-4" />
                                    <span>Batalkan Reservasi</span>
                                </button>

                                <Dialog open={confirming} onOpenChange={setConfirming}>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Batalkan reservasi ini?</DialogTitle>
                                            <DialogDescription>
                                                {status === 'CONFIRMED'
                                                    ? `Seluruh tiket pada reservasi ini akan dibatalkan dan kursi dilepas. Estimasi refund simulasi ${money.format(estimatedRefund)} (biaya pembatalan ${feePercent}%). Nilai final dihitung oleh server.`
                                                    : 'Reservasi beserta penahanan kursinya akan dibatalkan. Tidak ada refund untuk reservasi yang belum dibayar.'}
                                            </DialogDescription>
                                        </DialogHeader>
                                        <DialogFooter>
                                            <button
                                                type="button"
                                                className={secondary}
                                                onClick={() => setConfirming(false)}
                                            >
                                                Kembali
                                            </button>
                                            <Form
                                                action={`/reservations/${booking.id}/cancel`}
                                                method="post"
                                                onSuccess={() => setConfirming(false)}
                                            >
                                                {({ processing }) => (
                                                    <button
                                                        disabled={processing}
                                                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-destructive px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                                                    >
                                                        {processing ? 'Memproses…' : 'Ya, Batalkan Reservasi'}
                                                    </button>
                                                )}
                                            </Form>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </>
                        )}
                    </div>

                    {status === 'CONFIRMED' && canCancel && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                            Biaya pembatalan {feePercent}% · Estimasi refund{' '}
                            <span className="font-mono font-semibold text-foreground">
                                {money.format(estimatedRefund)}
                            </span>
                        </p>
                    )}
                </div>
            )}
        </article>
    );
}

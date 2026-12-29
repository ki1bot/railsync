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
import type { Booking, PaymentEvent } from './types';

const methodInfo: Record<string, { hint: string; icon: typeof Landmark }> = {
    VIRTUAL_ACCOUNT: { hint: 'Konfirmasi instan melalui nomor virtual simulasi', icon: Landmark },
    EWALLET: { hint: 'Simulasi pembayaran dengan dompet digital', icon: Wallet },
    BANK_TRANSFER: { hint: 'Simulasi transfer antarbank', icon: Landmark },
    QRIS: { hint: 'Simulasi pemindaian kode QR', icon: QrCode },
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
    now,
    feePercent = 10,
    failure,
}: {
    booking: Booking;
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

    return (
        <article className="grid gap-4 border-t border-border p-4 sm:p-6">
            {awaitingPayment && booking.status === 'CONFIRMED' && booking.payment_reference && (
                <div className="space-y-3 rounded-lg border border-success bg-success-container/40 p-4">
                    <p role="status" className="flex items-center gap-2 font-semibold text-success">
                        <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
                        Pembayaran simulasi berhasil &amp; e-ticket telah diterbitkan.
                    </p>
                    <RailwayExperience train={booking.train} departing />
                </div>
            )}

            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="font-heading text-lg font-semibold">{booking.train}</h3>
                    <p className="text-sm text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground">{booking.origin}</span> →{' '}
                        <span className="font-mono font-semibold text-foreground">{booking.destination}</span>
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                        Kode reservasi: {booking.id}
                    </p>
                </div>
                <div className="text-right">
                    <Badge variant={badge.variant}>
                        <BadgeIcon aria-hidden="true" />
                        {statuses[status] ?? status}
                    </Badge>
                    <p className="mt-2 font-mono text-lg font-semibold text-primary tabular-nums">
                        {money.format(booking.total)}
                    </p>
                </div>
            </header>

            {pending && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-warning bg-warning-container p-4 text-warning">
                        <div className="flex items-start gap-3">
                            <Timer aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                            <div>
                                <p className="font-semibold">Menunggu pembayaran simulasi</p>
                                <p className="text-sm">
                                    Selesaikan sebelum {booking.deadline} agar kursi tidak dilepas.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-md border border-warning bg-card px-3 py-1.5 text-center">
                            <p className="text-[11px] font-semibold">Sisa waktu</p>
                            <p
                                className="font-mono text-xl font-bold tabular-nums"
                                aria-label={`Sisa waktu ${countdown}`}
                            >
                                {countdown}
                            </p>
                        </div>
                    </div>

                    {failure && (
                        <p
                            role="alert"
                            className="flex items-start gap-2 rounded-md border border-destructive bg-error-container p-3 text-sm text-destructive"
                        >
                            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                            <span>
                                Percobaan pembayaran {failure.created} (
                                {paymentMethods[failure.method] ?? failure.method}) gagal. Reservasi tetap menunggu
                                pembayaran; Anda dapat mencoba kembali sebelum batas waktu.
                            </span>
                        </p>
                    )}

                    <fieldset className="grid gap-2">
                        <legend className="mb-1 text-sm font-semibold">Pilih metode simulasi</legend>
                        <p className="mb-1 text-xs text-muted-foreground">
                            Pembayaran bersifat simulasi dan tidak meminta nomor kartu, PIN, atau kredensial bank.
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {Object.entries(paymentMethods).map(([value, label]) => {
                                const Icon = methodInfo[value]?.icon ?? Landmark;
                                const checked = method === value;

                                return (
                                    <label
                                        key={value}
                                        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors duration-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                                            checked
                                                ? 'border-primary bg-muted ring-1 ring-primary'
                                                : 'border-border bg-card hover:bg-muted'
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

                    <div className="grid gap-2 border-t border-dashed border-border pt-4 sm:grid-cols-2">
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
                                        {processing ? 'Memproses…' : 'Simulasikan bayar berhasil'}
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
                                        className={`${secondary} w-full gap-2 text-destructive`}
                                    >
                                        <CircleAlert aria-hidden="true" />
                                        {processing ? 'Memproses…' : 'Simulasikan pembayaran gagal'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>
                </>
            )}

            {status === 'EXPIRED' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive bg-error-container p-4 text-destructive">
                    <div className="flex items-start gap-3">
                        <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <div>
                            <p className="font-semibold">Batas waktu pembayaran berakhir</p>
                            <p className="text-sm">
                                Reservasi tidak dapat dibayar dan kursi dilepas kembali ke inventori.
                            </p>
                        </div>
                    </div>
                    <Link href="/#pencarian" className={secondary}>
                        Cari jadwal ulang
                    </Link>
                </div>
            )}

            {booking.payment_reference && (
                <dl className="grid gap-x-6 gap-y-1.5 rounded-lg border border-dashed border-border bg-muted p-4 text-sm sm:grid-cols-[auto_1fr]">
                    <dt className="text-muted-foreground">Referensi pembayaran</dt>
                    <dd className="break-all font-mono text-xs sm:text-sm">{booking.payment_reference}</dd>
                    {booking.payment_method && (
                        <>
                            <dt className="text-muted-foreground">Metode</dt>
                            <dd>{paymentMethods[booking.payment_method] ?? booking.payment_method}</dd>
                        </>
                    )}
                    <dt className="text-muted-foreground">Dibayar</dt>
                    <dd>{booking.paid_at}</dd>
                    {status === 'CANCELLED' && (
                        <>
                            <dt className="text-muted-foreground">Refund simulasi</dt>
                            <dd className="font-mono font-semibold text-success">{money.format(booking.refund)}</dd>
                        </>
                    )}
                </dl>
            )}

            {(status === 'CONFIRMED' || canCancel) && (
                <div className="flex flex-wrap items-center gap-3">
                    {status === 'CONFIRMED' && (
                        <a href="#tiket" className={`${secondary} gap-2`}>
                            <Ticket aria-hidden="true" />
                            Lihat e-ticket
                        </a>
                    )}

                    {canCancel && (
                        <>
                            <button
                                type="button"
                                onClick={() => setConfirming(true)}
                                className="inline-flex min-h-11 items-center text-sm font-semibold text-destructive underline underline-offset-4"
                            >
                                Batalkan reservasi
                            </button>

                            <Dialog open={confirming} onOpenChange={setConfirming}>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Batalkan reservasi ini?</DialogTitle>
                                        <DialogDescription>
                                            {status === 'CONFIRMED'
                                                ? `Seluruh tiket dibatalkan dan kursi dilepas. Estimasi refund simulasi ${money.format(estimatedRefund)} (biaya pembatalan ${feePercent}%). Nilai final dihitung server.`
                                                : 'Reservasi beserta seluruh tiketnya dibatalkan dan kursi dilepas. Tidak ada refund untuk reservasi yang belum dibayar.'}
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
                                                    {processing ? 'Memproses…' : 'Ya, batalkan'}
                                                </button>
                                            )}
                                        </Form>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </>
                    )}
                </div>
            )}
        </article>
    );
}

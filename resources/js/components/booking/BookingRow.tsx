import { Form } from '@inertiajs/react';
import { useState } from 'react';

import { field, money, primary, secondary } from '@/components/RailShell';
import RailwayExperience from '@/components/railway/RailwayExperience';
import { paymentMethods, statuses } from './types';
import type { Booking } from './types';

export default function BookingRow({
    booking,
    now,
    feePercent = 10,
}: {
    booking: Booking;
    now: number;
    feePercent?: number;
}) {
    const [awaitingPayment, setAwaitingPayment] = useState(false);
    const [method, setMethod] = useState('VIRTUAL_ACCOUNT');
    const left = Math.max(0, booking.deadline_unix - now);

    const pending = booking.status === 'PENDING_PAYMENT' && left > 0;

    const status = booking.status === 'PENDING_PAYMENT' && !pending ? 'EXPIRED' : booking.status;

    const countdown = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const estimatedRefund = booking.estimated_refund ?? Math.floor((booking.total * (100 - feePercent)) / 100);

    return (
        <article className="grid gap-4 border-t border-slate-200 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
            {awaitingPayment && booking.status === 'CONFIRMED' && booking.payment_reference && (
                <div className="sm:col-span-2">
                    <p role="status" className="mb-3 font-semibold text-emerald-800">
                        Pembayaran terkonfirmasi. E-ticket tersedia di bawah.
                    </p>
                    <RailwayExperience train={booking.train} departing />
                </div>
            )}
            <div className="min-w-0 space-y-2">
                <p className="text-lg font-semibold">{booking.train}</p>

                <p className="text-sm">
                    {booking.origin} → {booking.destination} · {statuses[status] ?? status}
                </p>

                <p className="break-all font-mono text-xs text-slate-600">Kode reservasi: {booking.id}</p>

                {pending && (
                    <div className="space-y-1">
                        <p className="text-sm text-amber-900">
                            Bayar sebelum {booking.deadline} · <strong className="tabular-nums">{countdown}</strong>
                        </p>
                        <p className="text-xs text-slate-600">
                            Pembayaran bersifat simulasi dan tidak menggunakan uang sungguhan.
                        </p>
                    </div>
                )}

                {booking.payment_reference && (
                    <div className="space-y-1 text-sm text-slate-600">
                        <p className="break-all">Referensi pembayaran: {booking.payment_reference}</p>

                        {booking.payment_method && (
                            <p>Metode: {paymentMethods[booking.payment_method] ?? booking.payment_method}</p>
                        )}

                        <p>Dibayar: {booking.paid_at}</p>

                        {status === 'CANCELLED' && <p>Refund simulasi: {money.format(booking.refund)}</p>}
                    </div>
                )}
            </div>

            <div className="grid content-start gap-2 sm:text-right">
                <strong className="text-lg tabular-nums">{money.format(booking.total)}</strong>

                {pending && (
                    <div className="space-y-2">
                        <label className="block text-left text-xs font-medium text-slate-700 sm:text-right">
                            Metode simulasi
                            <select
                                value={method}
                                onChange={(e) => setMethod(e.target.value)}
                                className={`${field} text-xs`}
                            >
                                {Object.entries(paymentMethods).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div className="flex flex-wrap gap-2 sm:justify-end">
                            <Form
                                action={`/reservations/${booking.id}/pay`}
                                method="post"
                                onBefore={() => setAwaitingPayment(true)}
                            >
                                {({ processing }) => (
                                    <>
                                        <input type="hidden" name="method" value={method} />
                                        <button disabled={processing} className={primary}>
                                            {processing ? 'Memproses…' : 'Bayar simulasi'}
                                        </button>
                                    </>
                                )}
                            </Form>

                            <Form action={`/reservations/${booking.id}/pay`} method="post">
                                {({ processing }) => (
                                    <>
                                        <input type="hidden" name="method" value={method} />
                                        <input type="hidden" name="simulate_fail" value="true" />
                                        <button disabled={processing} className={secondary}>
                                            {processing ? 'Memproses…' : 'Simulasikan gagal'}
                                        </button>
                                    </>
                                )}
                            </Form>
                        </div>
                    </div>
                )}

                {booking.can_cancel && (pending || status === 'CONFIRMED') && (
                    <Form
                        action={`/reservations/${booking.id}/cancel`}
                        method="post"
                        onBefore={() => {
                            const message =
                                status === 'CONFIRMED'
                                    ? `Batalkan reservasi ini? Estimasi refund simulasi sebesar ${money.format(estimatedRefund)} (biaya pembatalan ${feePercent}%).`
                                    : 'Batalkan reservasi beserta seluruh tiketnya?';
                            return window.confirm(message);
                        }}
                    >
                        {({ processing }) => (
                            <button
                                disabled={processing}
                                className="min-h-10 text-sm font-medium text-red-700 underline"
                            >
                                Batalkan reservasi
                            </button>
                        )}
                    </Form>
                )}
            </div>
        </article>
    );
}

import { Form, Head, usePage } from '@inertiajs/react';

import { Errors, field, money, Notice, panel, primary, RailShell } from '@/components/RailShell';

type Stats = {
    users: number;
    reservations: number;
    payments: number;
    revenue: number;
    passengers: number;
    expired: number;
    booked_seats: number;
    total_seats: number;
};

type Payment = {
    reference: string;
    reservation: string;
    method: string;
    amount: number;
    paid_at: string;
};

type PaymentEvent = {
    id: number;
    reservation: string;
    method: string;
    outcome: string;
    amount: number;
    reason: string;
    created: string;
};

type Audit = {
    id: number;
    reservation: string;
    actor: string;
    action: string;
    created: string;
};

type SystemAudit = {
    id: number;
    actor: string;
    entity_type: string;
    entity_id: string;
    action: string;
    created: string;
};

type Settings = {
    max_passengers: number;
    hold_minutes: number;
    booking_cutoff_minutes: number;
    checkin_minutes: number;
    cancel_minutes: number;
    fee_percent: number;
};

export default function Admin({
    stats,
    payments,
    paymentEvents = [],
    audit,
    systemAudit = [],
    settings,
}: {
    stats: Stats;
    payments: Payment[];
    paymentEvents?: PaymentEvent[];
    audit: Audit[];
    systemAudit?: SystemAudit[];
    settings: Settings;
}) {
    const flash = usePage().flash as { notice?: string; error?: string } | undefined;
    const occupancy = stats.total_seats ? Math.round((stats.booked_seats / stats.total_seats) * 100) : 0;

    const metrics = [
        ['Pengguna', stats.users],
        ['Reservasi', stats.reservations],
        ['Pembayaran berhasil', stats.payments],
        ['Pendapatan bersih simulasi', money.format(stats.revenue)],
        ['Tiket tidak dibatalkan', stats.passengers],
        ['Reservasi kedaluwarsa', stats.expired],
    ];

    return (
        <RailShell signed admin>
            <Head title="Operasional RailSync" />

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight">Operasional</h1>

                    <p className="mt-1 text-sm text-slate-600">Ringkasan seluruh transaksi simulasi.</p>
                </div>

                {flash?.error && <Errors errors={{ error: flash.error }} />}
                <Notice value={flash?.notice} />

                <section className={`${panel} grid overflow-hidden sm:grid-cols-2 lg:grid-cols-3`}>
                    {metrics.map(([label, value]) => (
                        <div key={label} className="border-b border-r border-slate-200 p-5">
                            <p className="text-sm text-slate-600">{label}</p>

                            <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
                        </div>
                    ))}
                </section>

                <section className={`${panel} p-5`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-lg font-semibold">Okupansi jadwal mendatang</h2>

                        <strong className="tabular-nums">
                            {stats.total_seats ? `${occupancy}%` : 'Belum ada data'}
                        </strong>
                    </div>

                    <progress
                        aria-label="Okupansi"
                        className="mt-3 h-3 w-full accent-[#174b79]"
                        value={stats.booked_seats}
                        max={Math.max(1, stats.total_seats)}
                    />

                    <p className="mt-2 text-sm text-slate-600">
                        {stats.booked_seats} dari {stats.total_seats} kursi telah dikonfirmasi.
                    </p>
                </section>

                {settings && (
                    <section className={`${panel} p-5`}>
                        <h2 className="text-lg font-semibold">Konfigurasi bisnis</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Parameter transaksi pada tabel rail_settings berlaku langsung untuk reservasi baru.
                        </p>

                        <Form
                            action="/admin/settings"
                            method="post"
                            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {({ processing }) => (
                                <>
                                    <label className="text-sm font-medium">
                                        Maks. penumpang (1–32)
                                        <input
                                            type="number"
                                            name="max_passengers"
                                            min={1}
                                            max={32}
                                            defaultValue={settings.max_passengers}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-sm font-medium">
                                        Batas pembayaran (menit)
                                        <input
                                            type="number"
                                            name="hold_minutes"
                                            min={1}
                                            max={1440}
                                            defaultValue={settings.hold_minutes}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-sm font-medium">
                                        Booking cutoff (menit)
                                        <input
                                            type="number"
                                            name="booking_cutoff_minutes"
                                            min={0}
                                            max={1440}
                                            defaultValue={settings.booking_cutoff_minutes}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-sm font-medium">
                                        Window check-in (menit)
                                        <input
                                            type="number"
                                            name="checkin_minutes"
                                            min={1}
                                            max={1440}
                                            defaultValue={settings.checkin_minutes}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-sm font-medium">
                                        Cutoff pembatalan (menit)
                                        <input
                                            type="number"
                                            name="cancel_minutes"
                                            min={0}
                                            max={10080}
                                            defaultValue={settings.cancel_minutes}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-sm font-medium">
                                        Biaya pembatalan (%)
                                        <input
                                            type="number"
                                            name="fee_percent"
                                            min={0}
                                            max={100}
                                            defaultValue={settings.fee_percent}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <div className="sm:col-span-2 lg:col-span-3">
                                        <button type="submit" disabled={processing} className={primary}>
                                            {processing ? 'Menyimpan…' : 'Simpan konfigurasi'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </section>
                )}

                <section className={panel}>
                    <h2 className="border-b p-5 text-lg font-semibold">50 pembayaran terakhir</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Referensi</th>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">Metode</th>
                                    <th className="p-3">Jumlah</th>
                                    <th className="p-3">Waktu (WIB)</th>
                                </tr>
                            </thead>

                            <tbody>
                                {payments.map((p) => (
                                    <tr key={p.reference} className="border-t">
                                        <td className="p-3 font-mono text-xs">{p.reference}</td>

                                        <td className="p-3 font-mono text-xs">{p.reservation}</td>

                                        <td className="p-3 text-xs">{p.method}</td>

                                        <td className="whitespace-nowrap p-3 tabular-nums">{money.format(p.amount)}</td>

                                        <td className="whitespace-nowrap p-3">{p.paid_at}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!payments.length && <p className="p-5 text-sm text-slate-600">Belum ada pembayaran.</p>}
                </section>

                <section className={panel}>
                    <h2 className="border-b p-5 text-lg font-semibold">50 percobaan pembayaran terakhir</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Waktu (WIB)</th>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">Metode</th>
                                    <th className="p-3">Hasil</th>
                                    <th className="p-3">Nominal</th>
                                    <th className="p-3">Keterangan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paymentEvents.map((ev) => (
                                    <tr key={ev.id} className="border-t">
                                        <td className="whitespace-nowrap p-3">{ev.created}</td>
                                        <td className="p-3 font-mono text-xs">{ev.reservation.slice(0, 8)}</td>
                                        <td className="p-3 text-xs">{ev.method}</td>
                                        <td className="p-3 font-semibold">{ev.outcome}</td>
                                        <td className="whitespace-nowrap p-3 tabular-nums">
                                            {money.format(ev.amount)}
                                        </td>
                                        <td className="p-3 text-xs text-slate-600">{ev.reason || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!paymentEvents.length && (
                        <p className="p-5 text-sm text-slate-600">Belum ada event percobaan pembayaran.</p>
                    )}
                </section>

                <section className={panel}>
                    <h2 className="border-b p-5 text-lg font-semibold">50 aktivitas reservasi terakhir</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Waktu (WIB)</th>
                                    <th className="p-3">Aktivitas</th>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">ID pelaku</th>
                                </tr>
                            </thead>

                            <tbody>
                                {audit.map((a) => (
                                    <tr key={a.id} className="border-t">
                                        <td className="whitespace-nowrap p-3">{a.created}</td>

                                        <td className="p-3 font-medium">{a.action}</td>

                                        <td className="p-3 font-mono text-xs">{a.reservation}</td>

                                        <td className="p-3">{a.actor}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!audit.length && <p className="p-5 text-sm text-slate-600">Belum ada aktivitas.</p>}
                </section>

                <section className={panel}>
                    <h2 className="border-b p-5 text-lg font-semibold">50 audit master data dan peran terakhir</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Waktu (WIB)</th>
                                    <th className="p-3">Entitas</th>
                                    <th className="p-3">Target</th>
                                    <th className="p-3">Aksi</th>
                                    <th className="p-3">ID pelaku</th>
                                </tr>
                            </thead>

                            <tbody>
                                {systemAudit.map((item) => (
                                    <tr key={item.id} className="border-t">
                                        <td className="whitespace-nowrap p-3">{item.created}</td>
                                        <td className="p-3 text-xs font-semibold">{item.entity_type}</td>
                                        <td className="p-3 font-mono text-xs">{item.entity_id}</td>
                                        <td className="p-3 font-medium">{item.action}</td>
                                        <td className="p-3">{item.actor}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!systemAudit.length && (
                        <p className="p-5 text-sm text-slate-600">Belum ada catatan audit master data.</p>
                    )}
                </section>
            </div>
        </RailShell>
    );
}

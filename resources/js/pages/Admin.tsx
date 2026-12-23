import { Head } from '@inertiajs/react';
import { money, panel, RailShell } from '@/components/RailShell';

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
    amount: number;
    paid_at: string;
};

type Audit = {
    id: number;
    reservation: string;
    actor: string;
    action: string;
    created: string;
};

export default function Admin({ stats, payments, audit }: { stats: Stats; payments: Payment[]; audit: Audit[] }) {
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

                        <strong>{occupancy}%</strong>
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

                <section className={panel}>
                    <h2 className="border-b p-5 text-lg font-semibold">50 pembayaran terakhir</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Referensi</th>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">Jumlah</th>
                                    <th className="p-3">Waktu (WIB)</th>
                                </tr>
                            </thead>

                            <tbody>
                                {payments.map((p) => (
                                    <tr key={p.reference} className="border-t">
                                        <td className="p-3 font-mono text-xs">{p.reference}</td>

                                        <td className="p-3 font-mono text-xs">{p.reservation}</td>

                                        <td className="whitespace-nowrap p-3">{money.format(p.amount)}</td>

                                        <td className="whitespace-nowrap p-3">{p.paid_at}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!payments.length && <p className="p-5 text-sm text-slate-600">Belum ada pembayaran.</p>}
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
            </div>
        </RailShell>
    );
}

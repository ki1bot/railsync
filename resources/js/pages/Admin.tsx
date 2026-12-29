import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    CreditCard,
    Database,
    LayoutDashboard,
    Save,
    Settings,
    ShieldCheck,
    SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';

import { Errors, field, money, Notice, panel, primary, RailShell, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';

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

type SettingsData = {
    max_passengers: number;
    hold_minutes: number;
    booking_cutoff_minutes: number;
    checkin_minutes: number;
    cancel_minutes: number;
    fee_percent: number;
};

type Section = 'overview' | 'transactions' | 'audit';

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
    settings: SettingsData;
}) {
    const flash = usePage().flash as { notice?: string; error?: string } | undefined;
    const [section, setSection] = useState<Section>('overview');
    const [auditFilter, setAuditFilter] = useState('');

    const occupancy = stats.total_seats ? Math.round((stats.booked_seats / stats.total_seats) * 100) : 0;

    const metrics = [
        { label: 'Total akun terdaftar', value: stats.users, hint: 'Seluruh peran sistem' },
        { label: 'Total reservasi', value: stats.reservations, hint: `${stats.expired} kedaluwarsa` },
        { label: 'Pembayaran berhasil', value: stats.payments, hint: `${stats.passengers} tiket aktif` },
        { label: 'Pendapatan bersih simulasi', value: money.format(stats.revenue), hint: 'Setelah refund simulasi' },
    ];

    const filteredSystemAudit = systemAudit.filter((item) => {
        const q = auditFilter.trim().toLowerCase();

        return (
            !q ||
            item.action.toLowerCase().includes(q) ||
            item.entity_type.toLowerCase().includes(q) ||
            item.entity_id.toLowerCase().includes(q)
        );
    });

    const navItems: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
        { id: 'overview', label: 'Ringkasan sistem', icon: LayoutDashboard },
        { id: 'transactions', label: 'Transaksi & bayar', icon: CreditCard },
        { id: 'audit', label: 'Audit & konfigurasi', icon: SlidersHorizontal },
    ];

    return (
        <RailShell signed admin>
            <Head title="Dashboard Administrator" />

            <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[240px_1fr]">
                <aside aria-label="Navigasi administrator" className="space-y-4">
                    <div className={`${panel} p-3`}>
                        <div className="mb-3 flex items-center justify-between border-b border-border px-2 pb-3">
                            <span className="font-heading text-sm font-bold text-primary">Panel Administrator</span>
                            <Badge variant="default">ADMIN</Badge>
                        </div>

                        <nav className="grid gap-1">
                            {navItems.map(({ id, label, icon: Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setSection(id)}
                                    aria-current={section === id ? 'page' : undefined}
                                    className={`flex min-h-11 items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold transition-colors duration-100 ${
                                        section === id
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                                    {label}
                                </button>
                            ))}

                            <Link
                                href="/admin/data"
                                className="flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm font-semibold text-muted-foreground transition-colors duration-100 hover:bg-muted hover:text-foreground"
                            >
                                <Database aria-hidden="true" className="size-4 shrink-0" />
                                Master data &amp; pengguna
                            </Link>
                        </nav>
                    </div>
                </aside>

                <div className="min-w-0 space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="font-heading text-headline-mobile font-bold sm:text-headline">
                                {section === 'overview'
                                    ? 'Dashboard administrator'
                                    : section === 'transactions'
                                      ? 'Laporan transaksi & pembayaran'
                                      : 'Audit log & konfigurasi bisnis'}
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Pemantauan transaksi simulasi, okupansi jadwal mendatang, audit log, dan parameter{' '}
                                <code className="font-mono text-xs">rail_settings</code>.
                            </p>
                        </div>
                        <Link href="/admin/data" className={secondary}>
                            Kelola data operasional
                        </Link>
                    </div>

                    {flash?.error && <Errors errors={{ error: flash.error }} />}
                    <Notice value={flash?.notice} />

                    {section === 'overview' && (
                        <>
                            <section aria-label="Metrik utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {metrics.map((m) => (
                                    <div key={m.label} className={`${panel} p-5`}>
                                        <p className="text-xs font-semibold text-muted-foreground">{m.label}</p>
                                        <p className="mt-2 font-mono text-2xl font-bold text-primary tabular-nums">
                                            {m.value}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">{m.hint}</p>
                                    </div>
                                ))}
                            </section>

                            <section className={`${panel} space-y-3 p-5`}>
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <div>
                                        <h2 className="font-heading text-lg font-semibold">
                                            Okupansi jadwal mendatang
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Dihitung dari kursi terkonfirmasi dibagi total kapasitas jadwal yang belum
                                            berangkat.
                                        </p>
                                    </div>
                                    <strong className="font-mono text-xl text-primary tabular-nums">
                                        {stats.total_seats ? `${occupancy}%` : 'Belum ada data'}
                                    </strong>
                                </div>

                                <div
                                    role="progressbar"
                                    aria-label="Okupansi jadwal mendatang"
                                    aria-valuenow={stats.booked_seats}
                                    aria-valuemin={0}
                                    aria-valuemax={Math.max(1, stats.total_seats)}
                                    className="h-3 w-full overflow-hidden rounded-full bg-surface-container"
                                >
                                    <div
                                        className="h-full rounded-full bg-primary transition-[width] duration-200"
                                        style={{ width: `${stats.total_seats ? occupancy : 0}%` }}
                                    />
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    <span className="font-mono font-semibold text-foreground">
                                        {stats.booked_seats}
                                    </span>{' '}
                                    dari{' '}
                                    <span className="font-mono font-semibold text-foreground">{stats.total_seats}</span>{' '}
                                    kursi telah dikonfirmasi.
                                </p>
                            </section>

                            <div className="grid gap-6 xl:grid-cols-2">
                                <section className={`${panel} overflow-hidden`}>
                                    <div className="flex items-center justify-between border-b border-border p-4 sm:p-5">
                                        <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
                                            <Activity aria-hidden="true" className="size-4 text-primary" />
                                            Aktivitas reservasi terbaru
                                        </h2>
                                        <button
                                            type="button"
                                            onClick={() => setSection('audit')}
                                            className="text-xs font-semibold text-primary hover:underline"
                                        >
                                            Lihat audit
                                        </button>
                                    </div>
                                    <ul className="divide-y divide-border">
                                        {audit.slice(0, 6).map((a) => (
                                            <li
                                                key={a.id}
                                                className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
                                            >
                                                <div className="min-w-0">
                                                    <p className="font-semibold">{a.action}</p>
                                                    <p className="truncate font-mono text-xs text-muted-foreground">
                                                        {a.reservation} · Pelaku #{a.actor}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                                                    {a.created}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    {!audit.length && (
                                        <p className="p-5 text-sm text-muted-foreground">Belum ada aktivitas.</p>
                                    )}
                                </section>

                                {settings && (
                                    <section className={`${panel} overflow-hidden`}>
                                        <div className="flex items-center justify-between border-b border-border p-4 sm:p-5">
                                            <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
                                                <Settings aria-hidden="true" className="size-4 text-primary" />
                                                Parameter aktif (rail_settings)
                                            </h2>
                                            <button
                                                type="button"
                                                onClick={() => setSection('audit')}
                                                className="text-xs font-semibold text-primary hover:underline"
                                            >
                                                Ubah parameter
                                            </button>
                                        </div>
                                        <dl className="divide-y divide-border px-4 text-sm sm:px-5">
                                            {[
                                                ['Maks. penumpang', `${settings.max_passengers} orang (1–32)`],
                                                ['Batas pembayaran (hold)', `${settings.hold_minutes} menit`],
                                                [
                                                    'Booking cutoff',
                                                    `${settings.booking_cutoff_minutes} menit sblm berangkat`,
                                                ],
                                                [
                                                    'Jendela check-in',
                                                    `${settings.checkin_minutes} menit sblm berangkat`,
                                                ],
                                                [
                                                    'Cutoff pembatalan',
                                                    `${settings.cancel_minutes} menit sblm berangkat`,
                                                ],
                                                ['Biaya pembatalan', `${settings.fee_percent}%`],
                                            ].map(([label, val]) => (
                                                <div
                                                    key={label}
                                                    className="flex items-center justify-between gap-4 py-2.5"
                                                >
                                                    <dt className="text-muted-foreground">{label}</dt>
                                                    <dd className="font-mono text-xs font-semibold">{val}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </section>
                                )}
                            </div>
                        </>
                    )}

                    {section === 'transactions' && (
                        <>
                            <section className={`${panel} overflow-hidden`}>
                                <div className="border-b border-border p-4 sm:p-5">
                                    <h2 className="font-heading text-lg font-semibold">50 pembayaran terakhir</h2>
                                    <p className="text-xs text-muted-foreground">
                                        Menampilkan maksimal 50 pembayaran terkonfirmasi terbaru dari server.
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-muted text-xs text-muted-foreground">
                                            <tr>
                                                <th className="p-3 font-semibold">Referensi</th>
                                                <th className="p-3 font-semibold">Reservasi</th>
                                                <th className="p-3 font-semibold">Metode</th>
                                                <th className="p-3 font-semibold">Jumlah</th>
                                                <th className="p-3 font-semibold">Waktu (WIB)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {payments.map((p) => (
                                                <tr key={p.reference} className="border-t border-border">
                                                    <td className="p-3 font-mono text-xs">{p.reference}</td>
                                                    <td className="p-3 font-mono text-xs">{p.reservation}</td>
                                                    <td className="p-3 text-xs">{p.method}</td>
                                                    <td className="whitespace-nowrap p-3 font-mono font-semibold tabular-nums">
                                                        {money.format(p.amount)}
                                                    </td>
                                                    <td className="whitespace-nowrap p-3 text-xs text-muted-foreground">
                                                        {p.paid_at}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {!payments.length && (
                                    <p className="p-5 text-sm text-muted-foreground">Belum ada pembayaran.</p>
                                )}
                            </section>

                            <section className={`${panel} overflow-hidden`}>
                                <div className="border-b border-border p-4 sm:p-5">
                                    <h2 className="font-heading text-lg font-semibold">
                                        50 percobaan pembayaran terakhir
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Mencatat event pembayaran berhasil maupun simulasi gagal.
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-muted text-xs text-muted-foreground">
                                            <tr>
                                                <th className="p-3 font-semibold">Waktu (WIB)</th>
                                                <th className="p-3 font-semibold">Reservasi</th>
                                                <th className="p-3 font-semibold">Metode</th>
                                                <th className="p-3 font-semibold">Hasil</th>
                                                <th className="p-3 font-semibold">Nominal</th>
                                                <th className="p-3 font-semibold">Keterangan</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paymentEvents.map((ev) => (
                                                <tr key={ev.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-3 text-xs">{ev.created}</td>
                                                    <td className="p-3 font-mono text-xs">
                                                        {ev.reservation.slice(0, 8)}
                                                    </td>
                                                    <td className="p-3 text-xs">{ev.method}</td>
                                                    <td className="p-3">
                                                        <Badge
                                                            variant={
                                                                ev.outcome === 'SUCCEEDED' ? 'success' : 'destructive'
                                                            }
                                                        >
                                                            {ev.outcome}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap p-3 font-mono tabular-nums">
                                                        {money.format(ev.amount)}
                                                    </td>
                                                    <td className="p-3 text-xs text-muted-foreground">
                                                        {ev.reason || '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {!paymentEvents.length && (
                                    <p className="p-5 text-sm text-muted-foreground">
                                        Belum ada event percobaan pembayaran.
                                    </p>
                                )}
                            </section>
                        </>
                    )}

                    {section === 'audit' && (
                        <>
                            {settings && (
                                <section className={`${panel} p-5 sm:p-6`}>
                                    <h2 className="font-heading text-lg font-semibold">Konfigurasi aturan bisnis</h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Perubahan parameter pada{' '}
                                        <code className="font-mono text-xs">rail_settings</code> dicatat ke audit log
                                        dan berlaku untuk reservasi berikutnya.
                                    </p>

                                    <Form
                                        action="/admin/settings"
                                        method="post"
                                        className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                                    >
                                        {({ processing }) => (
                                            <>
                                                <label className="text-xs font-semibold">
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
                                                <label className="text-xs font-semibold">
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
                                                <label className="text-xs font-semibold">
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
                                                <label className="text-xs font-semibold">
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
                                                <label className="text-xs font-semibold">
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
                                                <label className="text-xs font-semibold">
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
                                                <div className="flex justify-end sm:col-span-2 lg:col-span-3">
                                                    <button
                                                        type="submit"
                                                        disabled={processing}
                                                        className={`${primary} gap-2`}
                                                    >
                                                        <Save aria-hidden="true" />
                                                        {processing ? 'Menyimpan…' : 'Simpan konfigurasi'}
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </Form>
                                </section>
                            )}

                            <section className={`${panel} overflow-hidden`}>
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
                                    <div>
                                        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
                                            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                                            50 audit master data &amp; peran terakhir
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Filter berlaku pada 50 baris terbaru yang dimuat.
                                        </p>
                                    </div>
                                    <input
                                        type="search"
                                        value={auditFilter}
                                        onChange={(e) => setAuditFilter(e.target.value)}
                                        placeholder="Filter entitas / aksi…"
                                        aria-label="Filter audit master data"
                                        className="min-h-10 rounded-md border border-input bg-card px-3 text-xs"
                                    />
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-muted text-xs text-muted-foreground">
                                            <tr>
                                                <th className="p-3 font-semibold">Waktu (WIB)</th>
                                                <th className="p-3 font-semibold">Entitas</th>
                                                <th className="p-3 font-semibold">Target</th>
                                                <th className="p-3 font-semibold">Aksi</th>
                                                <th className="p-3 font-semibold">ID pelaku</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredSystemAudit.map((item) => (
                                                <tr key={item.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-3 text-xs">{item.created}</td>
                                                    <td className="p-3">
                                                        <Badge variant="secondary">{item.entity_type}</Badge>
                                                    </td>
                                                    <td className="p-3 font-mono text-xs">{item.entity_id}</td>
                                                    <td className="p-3 text-xs font-semibold">{item.action}</td>
                                                    <td className="p-3 font-mono text-xs">{item.actor}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {!filteredSystemAudit.length && (
                                    <p className="p-5 text-sm text-muted-foreground">
                                        Tidak ada catatan audit master data yang sesuai.
                                    </p>
                                )}
                            </section>

                            <section className={`${panel} overflow-hidden`}>
                                <div className="border-b border-border p-4 sm:p-5">
                                    <h2 className="font-heading text-lg font-semibold">
                                        50 aktivitas reservasi terakhir
                                    </h2>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-muted text-xs text-muted-foreground">
                                            <tr>
                                                <th className="p-3 font-semibold">Waktu (WIB)</th>
                                                <th className="p-3 font-semibold">Aktivitas</th>
                                                <th className="p-3 font-semibold">Reservasi</th>
                                                <th className="p-3 font-semibold">ID pelaku</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {audit.map((a) => (
                                                <tr key={a.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-3 text-xs">{a.created}</td>
                                                    <td className="p-3">
                                                        <Badge variant="info">{a.action}</Badge>
                                                    </td>
                                                    <td className="p-3 font-mono text-xs">{a.reservation}</td>
                                                    <td className="p-3 font-mono text-xs">{a.actor}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {!audit.length && (
                                    <p className="p-5 text-sm text-muted-foreground">Belum ada aktivitas.</p>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </div>
        </RailShell>
    );
}

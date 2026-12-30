import { Form, Head, Link, usePage } from '@inertiajs/react';
import { Building2, CalendarClock, ClockAlert, LayoutDashboard, RefreshCw, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

import { OperationalShell } from '@/components/OperationalShell';
import { Errors, field, money, Notice, panel, primary, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/native-select';

type Station = {
    code: string;
    name: string;
    timezone: string;
    active: boolean;
    schedules: number;
};

type Schedule = {
    id: number;
    train: string;
    origin: string;
    destination: string;
    departs: string;
    arrives: string;
    departs_local: string;
    arrives_local: string;
    status: string;
    fare: number;
    seats: number;
    reservations: number;
};

type User = {
    id: number;
    name: string;
    email: string;
    role: string;
    active: boolean;
    reservations: number;
};

type Reservation = {
    id: string;
    user: string;
    email: string;
    train: string;
    origin: string;
    destination: string;
    departs: string;
    status: string;
    total: number;
    expires: string;
};

type Props = {
    is_admin: boolean;
    stations: Station[];
    schedules: Schedule[];
    users: User[];
    reservations: Reservation[];
};

type ScheduleForm = {
    train: string;
    origin: string;
    destination: string;
    departs: string;
    arrives: string;
    fare: string;
    seats: string;
};

type Tab = 'schedules' | 'stations' | 'reservations' | 'users';

const emptySchedule: ScheduleForm = {
    train: '',
    origin: '',
    destination: '',
    departs: '',
    arrives: '',
    fare: '',
    seats: '32',
};

const reservationBadge: Record<string, 'warning' | 'success' | 'destructive' | 'secondary'> = {
    PENDING_PAYMENT: 'warning',
    CONFIRMED: 'success',
    EXPIRED: 'destructive',
    CANCELLED: 'destructive',
};

export default function AdminData(p: Props) {
    const page = usePage();
    const flash = page.flash as { notice?: string; error?: string } | undefined;

    function resolveInitialTab(url: string): Tab {
        const query = url.split('?')[1]?.split('#')[0] ?? '';
        const requested = new URLSearchParams(query).get('tab');
        if (requested === 'stations' || requested === 'reservations' || requested === 'schedules') {
            return requested;
        }
        if (requested === 'users' && p.is_admin) {
            return 'users';
        }
        return 'schedules';
    }

    const [tab, setTabState] = useState<Tab>(() => resolveInitialTab(page.url));

    useEffect(() => {
        setTabState(resolveInitialTab(page.url));
    }, [page.url, p.is_admin]);

    function setTab(next: Tab) {
        setTabState(next);
        const url = next === 'schedules' ? '/admin/data' : `/admin/data?tab=${next}`;
        window.history.replaceState(window.history.state, '', url);
    }
    const [editingSchedule, setEditingSchedule] = useState<number | null>(null);
    const [schedule, setSchedule] = useState<ScheduleForm>(emptySchedule);
    const [editingStation, setEditingStation] = useState<string | null>(null);
    const [station, setStation] = useState({ code: '', name: '', timezone: 'Asia/Jakarta' });
    const [stationQuery, setStationQuery] = useState('');
    const [scheduleQuery, setScheduleQuery] = useState('');
    const [userQuery, setUserQuery] = useState('');
    const [reservationFilter, setReservationFilter] = useState('');
    const [confirmDelete, setConfirmDelete] = useState<{ action: string; title: string; description: string } | null>(
        null,
    );

    function updateSchedule(key: keyof ScheduleForm, value: string) {
        setSchedule((current) => ({ ...current, [key]: value }));
    }

    function editSchedule(item: Schedule) {
        setEditingSchedule(item.id);
        setSchedule({
            train: item.train,
            origin: item.origin,
            destination: item.destination,
            departs: item.departs_local,
            arrives: item.arrives_local,
            fare: String(item.fare),
            seats: String(item.seats),
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function resetSchedule() {
        setEditingSchedule(null);
        setSchedule(emptySchedule);
    }

    function editStation(item: Station) {
        setEditingStation(item.code);
        setStation({ code: item.code, name: item.name, timezone: item.timezone });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function resetStation() {
        setEditingStation(null);
        setStation({ code: '', name: '', timezone: 'Asia/Jakarta' });
    }

    const scheduleAction = editingSchedule ? `/admin/schedules/${editingSchedule}/update` : '/admin/schedules';
    const stationAction = editingStation ? `/admin/stations/${editingStation}/update` : '/admin/stations';
    const activeStations = p.stations.filter((item) => item.active !== false);

    const filteredStations = p.stations.filter((item) => {
        const q = stationQuery.trim().toLowerCase();

        return !q || item.code.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
    });

    const filteredSchedules = p.schedules.filter((item) => {
        const q = scheduleQuery.trim().toLowerCase();

        return (
            !q ||
            item.train.toLowerCase().includes(q) ||
            item.origin.toLowerCase().includes(q) ||
            item.destination.toLowerCase().includes(q)
        );
    });

    const filteredUsers = p.users.filter((item) => {
        const q = userQuery.trim().toLowerCase();

        return (
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.email.toLowerCase().includes(q) ||
            item.role.toLowerCase().includes(q)
        );
    });

    const filteredReservations = p.reservations.filter(
        (item) => !reservationFilter || item.status === reservationFilter,
    );

    const pendingHoldCount = p.reservations.filter((item) => item.status === 'PENDING_PAYMENT').length;

    const tabs: { id: Tab; label: string; count: number; icon: typeof CalendarClock }[] = [
        { id: 'schedules', label: 'Jadwal & Tarif', count: p.schedules.length, icon: CalendarClock },
        { id: 'stations', label: 'Stasiun', count: p.stations.length, icon: Building2 },
        { id: 'reservations', label: 'Reservasi & Kedaluwarsa', count: p.reservations.length, icon: ClockAlert },
        ...(p.is_admin
            ? [{ id: 'users' as const, label: 'Pengguna & Peran', count: p.users.length, icon: Users }]
            : []),
    ];

    const shellNavItems = [
        ...(p.is_admin
            ? [
                  {
                      id: 'admin-dashboard',
                      label: 'Ringkasan Sistem',
                      icon: <LayoutDashboard aria-hidden="true" />,
                      href: '/admin',
                  },
              ]
            : []),
        ...tabs.map(({ id, label, count, icon: Icon }) => ({
            id,
            label,
            badge: count,
            icon: <Icon aria-hidden="true" />,
            active: tab === id,
            onClick: () => setTab(id),
        })),
    ];

    return (
        <OperationalShell
            role={p.is_admin ? 'ADMIN' : 'OPERATOR'}
            layout={p.is_admin ? 'sidebar' : 'topbar'}
            navItems={shellNavItems}
            subtitle="Pengelolaan jadwal perjalanan, stasiun, dan pelepasan reservasi kedaluwarsa."
        >
            <Head title="Manajemen Data Operasional" />

            <div className={p.is_admin ? 'min-w-0 space-y-6' : 'mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6'}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="font-heading text-headline-mobile font-bold sm:text-headline">
                                Manajemen Data Operasional
                            </h1>
                            <Badge variant={p.is_admin ? 'default' : 'info'}>{p.is_admin ? 'ADMIN' : 'OPERATOR'}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {p.is_admin
                                ? 'Kelola stasiun, jadwal perjalanan, peran pengguna, dan pemantauan reservasi.'
                                : 'Kelola stasiun, jadwal perjalanan, dan pemantauan reservasi sesuai kewenangan operator.'}
                        </p>
                    </div>

                    {p.is_admin && (
                        <Link href="/admin" className={secondary}>
                            Dashboard Administrator
                        </Link>
                    )}
                </div>

                {flash?.error && <Errors errors={{ error: flash.error }} />}
                <Notice value={flash?.notice} />

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className={`${panel} p-4`}>
                        <p className="text-xs font-semibold text-muted-foreground">Jadwal Perjalanan</p>
                        <p className="mt-1 font-mono text-2xl font-bold text-primary tabular-nums">
                            {p.schedules.length}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Anti-overlap rangkaian aktif</p>
                    </div>
                    <div className={`${panel} p-4`}>
                        <p className="text-xs font-semibold text-muted-foreground">Master Stasiun Aktif</p>
                        <p className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums">
                            {activeStations.length} / {p.stations.length}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Zona waktu IANA terverifikasi</p>
                    </div>
                    <div className={`${panel} flex items-center justify-between gap-3 p-4`}>
                        <div>
                            <p className="text-xs font-semibold text-muted-foreground">Hold Menunggu Bayar</p>
                            <p className="mt-1 font-mono text-2xl font-bold text-warning tabular-nums">
                                {pendingHoldCount}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">Siap rekonsiliasi kedaluwarsa</p>
                        </div>
                        <Form action="/admin/expired" method="post">
                            {({ processing }) => (
                                <button type="submit" disabled={processing} className={`${secondary} gap-1.5 text-xs`}>
                                    <RefreshCw aria-hidden="true" className="size-3.5" />
                                    <span>{processing ? 'Proses…' : 'Lepas Hold'}</span>
                                </button>
                            )}
                        </Form>
                    </div>
                </div>

                <div
                    role="tablist"
                    aria-label="Modul data operasional"
                    className={`flex flex-wrap gap-2 border-b border-border pb-3 ${p.is_admin ? 'lg:hidden' : ''}`}
                >
                    {tabs.map(({ id, label, count, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={tab === id}
                            onClick={() => setTab(id)}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors duration-100 ${
                                tab === id
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-foreground hover:bg-muted'
                            }`}
                        >
                            <Icon aria-hidden="true" className="size-4" />
                            {label}
                            <span
                                className={`rounded-full px-2 py-0.5 font-mono text-xs ${
                                    tab === id
                                        ? 'bg-primary-container text-primary-foreground'
                                        : 'bg-muted text-muted-foreground'
                                }`}
                            >
                                {count}
                            </span>
                        </button>
                    ))}
                </div>

                {tab === 'schedules' && (
                    <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-heading text-lg font-semibold">
                                    {editingSchedule ? `Ubah jadwal #${editingSchedule}` : 'Jadwal perjalanan & tarif'}
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Sistem menolak jadwal bertumpang tindih pada kereta yang sama dan mengunci jadwal
                                    yang sudah memiliki reservasi.
                                </p>
                            </div>
                            <input
                                type="search"
                                value={scheduleQuery}
                                onChange={(e) => setScheduleQuery(e.target.value)}
                                placeholder="Cari kereta atau rute…"
                                aria-label="Cari jadwal"
                                className="min-h-11 rounded-md border border-input bg-card px-3 text-xs"
                            />
                        </div>

                        <Form
                            action={scheduleAction}
                            method="post"
                            onSuccess={resetSchedule}
                            className="grid gap-3 rounded-lg bg-muted p-4 sm:grid-cols-2 lg:grid-cols-4"
                        >
                            {({ processing }) => (
                                <>
                                    <label className="text-xs font-semibold">
                                        Nama kereta
                                        <input
                                            name="train"
                                            value={schedule.train}
                                            onChange={(e) => updateSchedule('train', e.target.value)}
                                            placeholder="Contoh: Argo Parahyangan"
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Stasiun asal
                                        <NativeSelect
                                            name="origin"
                                            value={schedule.origin}
                                            onChange={(e) => updateSchedule('origin', e.target.value)}
                                            className="mt-1"
                                            required
                                        >
                                            <option value="">Pilih asal</option>
                                            {activeStations.map((s) => (
                                                <option key={s.code} value={s.code}>
                                                    {s.name} ({s.code})
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Stasiun tujuan
                                        <NativeSelect
                                            name="destination"
                                            value={schedule.destination}
                                            onChange={(e) => updateSchedule('destination', e.target.value)}
                                            className="mt-1"
                                            required
                                        >
                                            <option value="">Pilih tujuan</option>
                                            {activeStations.map((s) => (
                                                <option key={s.code} value={s.code}>
                                                    {s.name} ({s.code})
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Tarif (IDR)
                                        <input
                                            name="fare"
                                            type="number"
                                            min={1}
                                            value={schedule.fare}
                                            onChange={(e) => updateSchedule('fare', e.target.value)}
                                            placeholder="95000"
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Waktu berangkat (WIB)
                                        <input
                                            name="departs"
                                            type="datetime-local"
                                            value={schedule.departs}
                                            onChange={(e) => updateSchedule('departs', e.target.value)}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Waktu tiba (WIB)
                                        <input
                                            name="arrives"
                                            type="datetime-local"
                                            value={schedule.arrives}
                                            onChange={(e) => updateSchedule('arrives', e.target.value)}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Kapasitas kursi (4–128)
                                        <input
                                            name="seats"
                                            type="number"
                                            min={4}
                                            max={128}
                                            value={schedule.seats}
                                            disabled={!!editingSchedule}
                                            onChange={(e) => updateSchedule('seats', e.target.value)}
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <div className="flex items-end gap-2">
                                        <button type="submit" disabled={processing} className={`${primary} flex-1`}>
                                            {editingSchedule ? 'Simpan jadwal' : 'Tambah jadwal'}
                                        </button>
                                        {editingSchedule && (
                                            <button type="button" onClick={resetSchedule} className={secondary}>
                                                Batal
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </Form>

                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted text-xs text-muted-foreground">
                                    <tr>
                                        <th className="p-3 font-semibold">Kereta</th>
                                        <th className="p-3 font-semibold">Rute</th>
                                        <th className="p-3 font-semibold">Waktu (WIB)</th>
                                        <th className="p-3 font-semibold">Status</th>
                                        <th className="p-3 font-semibold">Tarif</th>
                                        <th className="p-3 font-semibold">Kursi / Res.</th>
                                        <th className="p-3 font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredSchedules.map((item) => (
                                        <tr key={item.id} className="border-t border-border">
                                            <td className="p-3 font-semibold">{item.train}</td>
                                            <td className="whitespace-nowrap p-3 font-mono text-xs">
                                                {item.origin} → {item.destination}
                                            </td>
                                            <td className="whitespace-nowrap p-3 text-xs">
                                                <span className="font-mono">{item.departs}</span>
                                                <span className="block font-mono text-muted-foreground">
                                                    {item.arrives}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <Form
                                                    action={`/admin/schedules/${item.id}/status`}
                                                    method="post"
                                                    className="flex items-center gap-1.5"
                                                >
                                                    {({ processing }) => (
                                                        <>
                                                            <select
                                                                name="status"
                                                                defaultValue={item.status || 'SCHEDULED'}
                                                                disabled={processing}
                                                                aria-label={`Status jadwal ${item.train}`}
                                                                className="min-h-11 rounded-md border border-input bg-card px-2 text-xs"
                                                            >
                                                                <option value="SCHEDULED">SCHEDULED</option>
                                                                <option value="DEPARTED">DEPARTED</option>
                                                                <option value="CANCELLED">CANCELLED</option>
                                                            </select>
                                                            <button
                                                                type="submit"
                                                                disabled={processing}
                                                                className="min-h-11 px-2.5 text-xs font-semibold text-primary underline"
                                                            >
                                                                Set
                                                            </button>
                                                        </>
                                                    )}
                                                </Form>
                                            </td>
                                            <td className="whitespace-nowrap p-3 font-mono tabular-nums">
                                                {money.format(item.fare)}
                                            </td>
                                            <td className="p-3 font-mono text-xs tabular-nums">
                                                {item.seats} kursi · {item.reservations} res.
                                            </td>
                                            <td className="p-3">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {item.reservations === 0 ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => editSchedule(item)}
                                                            className="min-h-11 px-2 text-xs font-semibold text-primary underline"
                                                        >
                                                            Ubah
                                                        </button>
                                                    ) : (
                                                        <Badge variant="secondary">Terkunci</Badge>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setConfirmDelete({
                                                                action: `/admin/schedules/${item.id}/delete`,
                                                                title: `Hapus jadwal ${item.train}?`,
                                                                description:
                                                                    'Jadwal yang sudah memiliki reservasi akan ditolak oleh server.',
                                                            })
                                                        }
                                                        className="min-h-11 px-2 text-xs font-semibold text-destructive underline"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!filteredSchedules.length && (
                            <p className="text-center text-sm text-muted-foreground">Belum ada jadwal yang sesuai.</p>
                        )}
                    </section>
                )}

                {tab === 'stations' && (
                    <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-heading text-lg font-semibold">
                                    {editingStation ? `Ubah stasiun ${editingStation}` : 'Master stasiun'}
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Stasiun yang digunakan pada jadwal tidak dapat dihapus; gunakan nonaktifkan agar
                                    histori transaksi tetap aman.
                                </p>
                            </div>
                            <input
                                type="search"
                                value={stationQuery}
                                onChange={(e) => setStationQuery(e.target.value)}
                                placeholder="Cari kode atau nama stasiun…"
                                aria-label="Cari stasiun"
                                className="min-h-11 rounded-md border border-input bg-card px-3 text-xs"
                            />
                        </div>

                        <Form
                            action={stationAction}
                            method="post"
                            onSuccess={resetStation}
                            className="grid gap-3 rounded-lg bg-muted p-4 sm:grid-cols-[160px_1fr_220px_auto] sm:items-end"
                        >
                            {({ processing }) => (
                                <>
                                    <label className="text-xs font-semibold">
                                        Kode stasiun
                                        <input
                                            name="code"
                                            value={station.code}
                                            readOnly={!!editingStation}
                                            onChange={(e) =>
                                                setStation((c) => ({ ...c, code: e.target.value.toUpperCase() }))
                                            }
                                            placeholder="Mis. JKT"
                                            className={`${field} font-mono ${editingStation ? 'bg-surface-container text-muted-foreground' : ''}`}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Nama stasiun
                                        <input
                                            name="name"
                                            value={station.name}
                                            onChange={(e) => setStation((c) => ({ ...c, name: e.target.value }))}
                                            placeholder="Nama stasiun"
                                            className={field}
                                            required
                                        />
                                    </label>
                                    <label className="text-xs font-semibold">
                                        Zona waktu (IANA)
                                        <input
                                            name="timezone"
                                            value={station.timezone}
                                            onChange={(e) => setStation((c) => ({ ...c, timezone: e.target.value }))}
                                            className={`${field} font-mono`}
                                        />
                                    </label>
                                    <div className="flex gap-2">
                                        <button type="submit" disabled={processing} className={primary}>
                                            {processing
                                                ? 'Menyimpan…'
                                                : editingStation
                                                  ? 'Simpan stasiun'
                                                  : 'Tambah stasiun'}
                                        </button>
                                        {editingStation && (
                                            <button type="button" onClick={resetStation} className={secondary}>
                                                Batal
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </Form>

                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted text-xs text-muted-foreground">
                                    <tr>
                                        <th className="p-3 font-semibold">Kode</th>
                                        <th className="p-3 font-semibold">Nama</th>
                                        <th className="p-3 font-semibold">Zona waktu</th>
                                        <th className="p-3 font-semibold">Status</th>
                                        <th className="p-3 font-semibold">Jadwal</th>
                                        <th className="p-3 font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStations.map((item) => (
                                        <tr key={item.code} className="border-t border-border">
                                            <td className="p-3 font-mono text-xs font-semibold">{item.code}</td>
                                            <td className="p-3 font-medium">{item.name}</td>
                                            <td className="p-3 font-mono text-xs text-muted-foreground">
                                                {item.timezone}
                                            </td>
                                            <td className="p-3">
                                                <Badge variant={item.active !== false ? 'success' : 'secondary'}>
                                                    {item.active !== false ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                            </td>
                                            <td className="p-3 font-mono tabular-nums">{item.schedules}</td>
                                            <td className="p-3">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => editStation(item)}
                                                        className="min-h-11 px-2 text-xs font-semibold text-primary underline"
                                                    >
                                                        Ubah
                                                    </button>
                                                    <Form action={`/admin/stations/${item.code}/toggle`} method="post">
                                                        {({ processing }) => (
                                                            <button
                                                                type="submit"
                                                                disabled={processing}
                                                                className="min-h-11 px-2 text-xs font-semibold text-primary underline disabled:opacity-50"
                                                            >
                                                                {item.active !== false ? 'Nonaktifkan' : 'Aktifkan'}
                                                            </button>
                                                        )}
                                                    </Form>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setConfirmDelete({
                                                                action: `/admin/stations/${item.code}/delete`,
                                                                title: `Hapus stasiun ${item.code}?`,
                                                                description:
                                                                    'Penghapusan akan ditolak jika stasiun masih dipakai oleh jadwal.',
                                                            })
                                                        }
                                                        className="min-h-11 px-2 text-xs font-semibold text-destructive underline"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!filteredStations.length && (
                            <p className="text-center text-sm text-muted-foreground">Belum ada stasiun yang sesuai.</p>
                        )}
                    </section>
                )}

                {tab === 'reservations' && (
                    <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-heading text-lg font-semibold">
                                    Pemantauan reservasi &amp; kedaluwarsa
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Menampilkan 100 reservasi terbaru. Pelepasan kedaluwarsa memproses hingga 500
                                    kandidat per batch.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <NativeSelect
                                    value={reservationFilter}
                                    onChange={(e) => setReservationFilter(e.target.value)}
                                    aria-label="Filter status reservasi"
                                    className="w-48"
                                >
                                    <option value="">Semua status</option>
                                    <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                                    <option value="CONFIRMED">CONFIRMED</option>
                                    <option value="EXPIRED">EXPIRED</option>
                                    <option value="CANCELLED">CANCELLED</option>
                                </NativeSelect>

                                <Form action="/admin/expired" method="post">
                                    {({ processing }) => (
                                        <button type="submit" disabled={processing} className={`${secondary} gap-2`}>
                                            <RefreshCw aria-hidden="true" className="size-4" />
                                            {processing ? 'Memproses…' : 'Proses kedaluwarsa'}
                                        </button>
                                    )}
                                </Form>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted text-xs text-muted-foreground">
                                    <tr>
                                        <th className="p-3 font-semibold">Reservasi</th>
                                        <th className="p-3 font-semibold">Pengguna</th>
                                        <th className="p-3 font-semibold">Jadwal</th>
                                        <th className="p-3 font-semibold">Status</th>
                                        <th className="p-3 font-semibold">Total</th>
                                        <th className="p-3 font-semibold">Berlaku sampai</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredReservations.map((item) => (
                                        <tr key={item.id} className="border-t border-border">
                                            <td className="p-3 font-mono text-xs">{item.id.slice(0, 8)}</td>
                                            <td className="p-3">
                                                <span className="font-medium">{item.user}</span>
                                                {item.email && (
                                                    <span className="block font-mono text-xs text-muted-foreground">
                                                        {item.email}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3">
                                                <span className="font-medium">{item.train}</span>
                                                <span className="block font-mono text-xs text-muted-foreground">
                                                    {item.origin} → {item.destination} · {item.departs}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <Badge variant={reservationBadge[item.status] ?? 'secondary'}>
                                                    {item.status}
                                                </Badge>
                                            </td>
                                            <td className="whitespace-nowrap p-3 font-mono tabular-nums">
                                                {money.format(item.total)}
                                            </td>
                                            <td className="whitespace-nowrap p-3 font-mono text-xs text-muted-foreground">
                                                {item.expires}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!filteredReservations.length && (
                            <p className="text-center text-sm text-muted-foreground">
                                Tidak ada reservasi pada filter ini.
                            </p>
                        )}
                    </section>
                )}

                {tab === 'users' && p.is_admin && (
                    <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-heading text-lg font-semibold">Pengguna &amp; peran</h2>
                                <p className="text-xs text-muted-foreground">
                                    Khusus Administrator. Akun tidak dapat mengubah peran atau menonaktifkan dirinya
                                    sendiri.
                                </p>
                            </div>
                            <input
                                type="search"
                                value={userQuery}
                                onChange={(e) => setUserQuery(e.target.value)}
                                placeholder="Cari nama, email, atau peran…"
                                aria-label="Cari pengguna"
                                className="min-h-11 rounded-md border border-input bg-card px-3 text-xs"
                            />
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted text-xs text-muted-foreground">
                                    <tr>
                                        <th className="p-3 font-semibold">Nama</th>
                                        <th className="p-3 font-semibold">Email</th>
                                        <th className="p-3 font-semibold">Peran</th>
                                        <th className="p-3 font-semibold">Status</th>
                                        <th className="p-3 font-semibold">Reservasi</th>
                                        <th className="p-3 font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map((item) => (
                                        <tr key={item.id} className="border-t border-border">
                                            <td className="p-3 font-medium">{item.name}</td>
                                            <td className="p-3 font-mono text-xs text-muted-foreground">
                                                {item.email}
                                            </td>
                                            <td className="p-3">
                                                <Badge variant={item.role === 'ADMIN' ? 'default' : 'secondary'}>
                                                    {item.role}
                                                </Badge>
                                            </td>
                                            <td className="p-3">
                                                <Badge variant={item.active !== false ? 'success' : 'destructive'}>
                                                    {item.active !== false ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                            </td>
                                            <td className="p-3 font-mono tabular-nums">{item.reservations}</td>
                                            <td className="p-3">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Form
                                                        action={`/admin/users/${item.id}/role`}
                                                        method="post"
                                                        className="flex items-center gap-2"
                                                    >
                                                        {({ processing }) => (
                                                            <>
                                                                <select
                                                                    name="role"
                                                                    defaultValue={
                                                                        item.role === 'PENGGUNA' ? '' : item.role
                                                                    }
                                                                    aria-label={`Peran untuk ${item.name}`}
                                                                    className="min-h-11 rounded-md border border-input bg-card px-2 text-xs"
                                                                    disabled={processing}
                                                                >
                                                                    {item.role === 'PENGGUNA' ? (
                                                                        <>
                                                                            <option value="">Setel peran…</option>
                                                                            <option value="OPERATOR">Operator</option>
                                                                            <option value="INSPECTOR">Inspector</option>
                                                                            <option value="ADMIN">Admin</option>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <option value="PENGGUNA">Pengguna</option>
                                                                            <option value="ADMIN">Admin</option>
                                                                            <option value="OPERATOR">Operator</option>
                                                                            <option value="INSPECTOR">Inspector</option>
                                                                        </>
                                                                    )}
                                                                </select>
                                                                <button
                                                                    type="submit"
                                                                    disabled={processing}
                                                                    className="min-h-11 px-2 text-xs font-semibold text-primary underline disabled:opacity-50"
                                                                >
                                                                    Simpan
                                                                </button>
                                                            </>
                                                        )}
                                                    </Form>

                                                    <Form action={`/admin/users/${item.id}/status`} method="post">
                                                        {({ processing }) => (
                                                            <button
                                                                type="submit"
                                                                disabled={processing}
                                                                className="min-h-11 px-2 text-xs font-semibold text-destructive underline disabled:opacity-50"
                                                            >
                                                                {item.active !== false ? 'Nonaktifkan' : 'Aktifkan'}
                                                            </button>
                                                        )}
                                                    </Form>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!filteredUsers.length && (
                            <p className="text-center text-sm text-muted-foreground">Belum ada pengguna yang sesuai.</p>
                        )}
                    </section>
                )}
            </div>

            <Dialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{confirmDelete?.title}</DialogTitle>
                        <DialogDescription>{confirmDelete?.description}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <button type="button" className={secondary} onClick={() => setConfirmDelete(null)}>
                            Batal
                        </button>
                        {confirmDelete && (
                            <Form action={confirmDelete.action} method="post" onSuccess={() => setConfirmDelete(null)}>
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-destructive px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                                    >
                                        {processing ? 'Menghapus…' : 'Ya, hapus'}
                                    </button>
                                )}
                            </Form>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </OperationalShell>
    );
}

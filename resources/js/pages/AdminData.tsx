import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Errors, field, money, panel, primary, secondary, RailShell } from '@/components/RailShell';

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

const emptySchedule: ScheduleForm = {
    train: '',
    origin: '',
    destination: '',
    departs: '',
    arrives: '',
    fare: '',
    seats: '32',
};

function Flash({ notice, error }: { notice?: string; error?: string }) {
    return (
        <>
            {error && <Errors errors={{ error }} />}
            {notice && (
                <p
                    role="status"
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                >
                    {notice}
                </p>
            )}
        </>
    );
}

export default function AdminData(p: Props) {
    const flash = usePage().flash as { notice?: string; error?: string } | undefined;
    const [editing, setEditing] = useState<number | null>(null);
    const [schedule, setSchedule] = useState<ScheduleForm>(emptySchedule);
    const [station, setStation] = useState({ code: '', name: '', timezone: 'Asia/Jakarta' });
    const [stationQuery, setStationQuery] = useState('');
    const [scheduleQuery, setScheduleQuery] = useState('');
    const [userQuery, setUserQuery] = useState('');
    const [reservationFilter, setReservationFilter] = useState('');

    function updateSchedule(key: keyof ScheduleForm, value: string) {
        setSchedule((current) => ({ ...current, [key]: value }));
    }

    function editSchedule(schedule: Schedule) {
        setEditing(schedule.id);
        setSchedule({
            train: schedule.train,
            origin: schedule.origin,
            destination: schedule.destination,
            departs: schedule.departs_local,
            arrives: schedule.arrives_local,
            fare: String(schedule.fare),
            seats: String(schedule.seats),
        });
    }

    function resetSchedule() {
        setEditing(null);
        setSchedule(emptySchedule);
    }

    const scheduleAction = editing ? `/admin/schedules/${editing}/update` : '/admin/schedules';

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

    return (
        <RailShell signed admin={p.is_admin} operator={!p.is_admin}>
            <Head title="Data operasional" />

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-semibold tracking-tight">Data operasional</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            {p.is_admin
                                ? 'Kelola stasiun, jadwal, peran pengguna, dan reservasi terakhir.'
                                : 'Kelola stasiun, jadwal perjalanan, dan pemantauan reservasi.'}
                        </p>
                    </div>

                    {p.is_admin && (
                        <Link href="/admin" className={secondary}>
                            Ringkasan operasional
                        </Link>
                    )}
                </div>

                <Flash notice={flash?.notice} error={flash?.error} />

                <section className={`${panel} p-5`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-lg font-semibold">Stasiun</h2>
                        <div className="flex flex-wrap items-center gap-3">
                            <input
                                type="search"
                                value={stationQuery}
                                onChange={(e) => setStationQuery(e.target.value)}
                                placeholder="Cari stasiun..."
                                aria-label="Cari stasiun"
                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                            <span className="text-sm text-slate-600">{filteredStations.length} stasiun</span>
                        </div>
                    </div>

                    <Form
                        action="/admin/stations"
                        method="post"
                        className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr_220px_auto]"
                    >
                        {({ processing }) => (
                            <>
                                <input
                                    name="code"
                                    value={station.code}
                                    onChange={(event) =>
                                        setStation((current) => ({
                                            ...current,
                                            code: event.target.value.toUpperCase(),
                                        }))
                                    }
                                    placeholder="Kode (mis. JKT)"
                                    className={field}
                                    required
                                />
                                <input
                                    name="name"
                                    value={station.name}
                                    onChange={(event) =>
                                        setStation((current) => ({ ...current, name: event.target.value }))
                                    }
                                    placeholder="Nama stasiun"
                                    className={field}
                                    required
                                />
                                <input
                                    name="timezone"
                                    value={station.timezone}
                                    onChange={(event) =>
                                        setStation((current) => ({ ...current, timezone: event.target.value }))
                                    }
                                    className={field}
                                />
                                <button type="submit" disabled={processing} className={primary}>
                                    {processing ? 'Menyimpan...' : 'Tambah stasiun'}
                                </button>
                            </>
                        )}
                    </Form>

                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Kode</th>
                                    <th className="p-3">Nama</th>
                                    <th className="p-3">Zona waktu</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Jadwal</th>
                                    <th className="p-3">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStations.map((item) => (
                                    <tr key={item.code} className="border-t">
                                        <td className="p-3 font-mono text-xs">{item.code}</td>
                                        <td className="p-3">{item.name}</td>
                                        <td className="p-3">{item.timezone}</td>
                                        <td className="p-3">
                                            <span
                                                className={`rounded px-2 py-0.5 text-xs font-semibold ${
                                                    item.active !== false
                                                        ? 'bg-emerald-50 text-emerald-800'
                                                        : 'bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                {item.active !== false ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="p-3 tabular-nums">{item.schedules}</td>
                                        <td className="p-3">
                                            <div className="flex flex-wrap gap-3">
                                                <Form action={`/admin/stations/${item.code}/toggle`} method="post">
                                                    {({ processing }) => (
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            className="text-sm font-medium text-[#174b79] underline disabled:opacity-50"
                                                        >
                                                            {item.active !== false ? 'Nonaktifkan' : 'Aktifkan'}
                                                        </button>
                                                    )}
                                                </Form>
                                                <Form action={`/admin/stations/${item.code}/delete`} method="post">
                                                    {({ processing }) => (
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            onClick={(event) => {
                                                                if (!window.confirm(`Hapus stasiun ${item.code}?`)) {
                                                                    event.preventDefault();
                                                                }
                                                            }}
                                                            className="text-sm font-medium text-red-700 underline disabled:opacity-50"
                                                        >
                                                            Hapus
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

                    {!filteredStations.length && <p className="mt-4 text-sm text-slate-600">Belum ada stasiun.</p>}
                </section>

                <section className={`${panel} p-5`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-lg font-semibold">Jadwal</h2>
                        <div className="flex flex-wrap items-center gap-3">
                            <input
                                type="search"
                                value={scheduleQuery}
                                onChange={(e) => setScheduleQuery(e.target.value)}
                                placeholder="Cari kereta / rute..."
                                aria-label="Cari jadwal"
                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                            <span className="text-sm text-slate-600">{filteredSchedules.length} jadwal</span>
                        </div>
                    </div>

                    <Form
                        action={scheduleAction}
                        method="post"
                        className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_140px_100px_auto]"
                    >
                        {({ processing }) => (
                            <>
                                <input
                                    name="train"
                                    value={schedule.train}
                                    onChange={(event) => updateSchedule('train', event.target.value)}
                                    placeholder="Nama kereta"
                                    className={field}
                                    required
                                />
                                <select
                                    name="origin"
                                    value={schedule.origin}
                                    onChange={(event) => updateSchedule('origin', event.target.value)}
                                    className={field}
                                    required
                                >
                                    <option value="">Asal</option>
                                    {activeStations.map((station) => (
                                        <option key={station.code} value={station.code}>
                                            {station.name} ({station.code})
                                        </option>
                                    ))}
                                </select>
                                <select
                                    name="destination"
                                    value={schedule.destination}
                                    onChange={(event) => updateSchedule('destination', event.target.value)}
                                    className={field}
                                    required
                                >
                                    <option value="">Tujuan</option>
                                    {activeStations.map((station) => (
                                        <option key={station.code} value={station.code}>
                                            {station.name} ({station.code})
                                        </option>
                                    ))}
                                </select>
                                <input
                                    name="departs"
                                    type="datetime-local"
                                    value={schedule.departs}
                                    onChange={(event) => updateSchedule('departs', event.target.value)}
                                    className={field}
                                    required
                                />
                                <input
                                    name="arrives"
                                    type="datetime-local"
                                    value={schedule.arrives}
                                    onChange={(event) => updateSchedule('arrives', event.target.value)}
                                    className={field}
                                    required
                                />
                                <input
                                    name="fare"
                                    type="number"
                                    min={1}
                                    value={schedule.fare}
                                    onChange={(event) => updateSchedule('fare', event.target.value)}
                                    placeholder="Tarif"
                                    className={field}
                                    required
                                />
                                <input
                                    name="seats"
                                    type="number"
                                    min={4}
                                    max={128}
                                    value={schedule.seats}
                                    onChange={(event) => updateSchedule('seats', event.target.value)}
                                    className={field}
                                    required
                                />
                                <div className="flex gap-2">
                                    <button type="submit" disabled={processing} className={primary}>
                                        {editing ? 'Simpan' : 'Tambah jadwal'}
                                    </button>
                                    {editing && (
                                        <button type="button" onClick={resetSchedule} className={secondary}>
                                            Batal
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </Form>

                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Kereta</th>
                                    <th className="p-3">Rute</th>
                                    <th className="p-3">Berangkat</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Tarif</th>
                                    <th className="p-3">Kursi</th>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSchedules.map((item) => (
                                    <tr key={item.id} className="border-t">
                                        <td className="p-3">{item.train}</td>
                                        <td className="p-3 whitespace-nowrap">
                                            {item.origin} → {item.destination}
                                        </td>
                                        <td className="p-3 whitespace-nowrap">
                                            {item.departs}
                                            <span className="block text-xs text-slate-500">{item.arrives}</span>
                                        </td>
                                        <td className="p-3">
                                            <Form
                                                action={`/admin/schedules/${item.id}/status`}
                                                method="post"
                                                className="flex items-center gap-1"
                                            >
                                                {({ processing }) => (
                                                    <>
                                                        <select
                                                            name="status"
                                                            defaultValue={item.status || 'SCHEDULED'}
                                                            disabled={processing}
                                                            aria-label={`Status jadwal ${item.train}`}
                                                            className="rounded border border-slate-300 px-1.5 py-1 text-xs"
                                                        >
                                                            <option value="SCHEDULED">SCHEDULED</option>
                                                            <option value="DEPARTED">DEPARTED</option>
                                                            <option value="CANCELLED">CANCELLED</option>
                                                        </select>
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            className="text-xs font-medium text-[#174b79] underline"
                                                        >
                                                            Set
                                                        </button>
                                                    </>
                                                )}
                                            </Form>
                                        </td>
                                        <td className="p-3 whitespace-nowrap tabular-nums">
                                            {money.format(item.fare)}
                                        </td>
                                        <td className="p-3 tabular-nums">{item.seats}</td>
                                        <td className="p-3 tabular-nums">{item.reservations}</td>
                                        <td className="p-3">
                                            <div className="flex flex-wrap gap-3">
                                                {item.reservations === 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => editSchedule(item)}
                                                        className="text-sm font-medium text-[#174b79] underline"
                                                    >
                                                        Ubah
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-slate-500">Terkunci</span>
                                                )}
                                                <Form action={`/admin/schedules/${item.id}/delete`} method="post">
                                                    {({ processing }) => (
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            onClick={(event) => {
                                                                if (!window.confirm('Hapus jadwal ini?')) {
                                                                    event.preventDefault();
                                                                }
                                                            }}
                                                            className="text-sm font-medium text-red-700 underline disabled:opacity-50"
                                                        >
                                                            Hapus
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

                    {!filteredSchedules.length && <p className="mt-4 text-sm text-slate-600">Belum ada jadwal.</p>}
                </section>

                {p.is_admin && (
                    <section className={`${panel} p-5`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-lg font-semibold">Pengguna</h2>
                                <p className="text-sm text-slate-600">
                                    Kelola peran staf dan status aktif akun pengguna (khusus Administrator).
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <input
                                    type="search"
                                    value={userQuery}
                                    onChange={(e) => setUserQuery(e.target.value)}
                                    placeholder="Cari pengguna..."
                                    aria-label="Cari pengguna"
                                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                />
                                <span className="text-sm text-slate-600">{filteredUsers.length} pengguna</span>
                            </div>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th className="p-3">Nama</th>
                                        <th className="p-3">Email</th>
                                        <th className="p-3">Peran</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">Reservasi</th>
                                        <th className="p-3">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map((item) => (
                                        <tr key={item.id} className="border-t">
                                            <td className="p-3">{item.name}</td>
                                            <td className="p-3 font-mono text-xs">{item.email}</td>
                                            <td className="p-3">
                                                <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">
                                                    {item.role}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <span
                                                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                                                        item.active !== false
                                                            ? 'bg-emerald-50 text-emerald-800'
                                                            : 'bg-red-50 text-red-800'
                                                    }`}
                                                >
                                                    {item.active !== false ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="p-3 tabular-nums">{item.reservations}</td>
                                            <td className="p-3">
                                                <div className="flex flex-wrap items-center gap-3">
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
                                                                    className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                                                                    disabled={processing}
                                                                >
                                                                    {item.role === 'PENGGUNA' ? (
                                                                        <>
                                                                            <option value="">Setel peran...</option>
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
                                                                    className="text-sm font-medium text-[#174b79] underline disabled:opacity-50"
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
                                                                className="text-xs font-medium text-red-700 underline disabled:opacity-50"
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

                        {!filteredUsers.length && <p className="mt-4 text-sm text-slate-600">Belum ada pengguna.</p>}
                    </section>
                )}

                <section className={`${panel} p-5`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">Reservasi terakhir</h2>
                            <p className="text-sm text-slate-600">
                                Reservasi pending yang sudah lewat batas waktu akan otomatis kedaluwarsa oleh scheduler.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                value={reservationFilter}
                                onChange={(e) => setReservationFilter(e.target.value)}
                                aria-label="Filter status reservasi"
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs"
                            >
                                <option value="">Semua status</option>
                                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                                <option value="CONFIRMED">CONFIRMED</option>
                                <option value="EXPIRED">EXPIRED</option>
                                <option value="CANCELLED">CANCELLED</option>
                            </select>
                            <Form action="/admin/expired" method="post">
                                {({ processing }) => (
                                    <button type="submit" disabled={processing} className={secondary}>
                                        {processing ? 'Memproses...' : 'Tangani reservasi kedaluwarsa'}
                                    </button>
                                )}
                            </Form>
                        </div>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-3">Reservasi</th>
                                    <th className="p-3">Pengguna</th>
                                    <th className="p-3">Jadwal</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Total</th>
                                    <th className="p-3">Berlaku sampai</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredReservations.map((item) => (
                                    <tr key={item.id} className="border-t">
                                        <td className="p-3 font-mono text-xs">{item.id.slice(0, 8)}</td>
                                        <td className="p-3">
                                            {item.user}
                                            {item.email && (
                                                <span className="block text-xs text-slate-500">{item.email}</span>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            {item.train}
                                            <span className="block text-xs text-slate-500">
                                                {item.origin} → {item.destination} · {item.departs}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            <span className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold">
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="p-3 tabular-nums">{money.format(item.total)}</td>
                                        <td className="p-3 whitespace-nowrap">{item.expires}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!filteredReservations.length && (
                        <p className="mt-4 text-sm text-slate-600">Belum ada reservasi.</p>
                    )}
                </section>
            </div>
        </RailShell>
    );
}

import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    Eye,
    EyeOff,
    LayoutDashboard,
    Lock,
    LogOut,
    Mail,
    QrCode,
    ShieldCheck,
    TrainFront,
    User,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { OperationalShell } from '@/components/OperationalShell';
import { Errors, Notice, panel, primary, RailShell, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';
import { inputStyles } from '@/components/ui/input';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'profile';

type Props = {
    mode: Mode;
    name?: string;
    email?: string;
    token?: string;
    next?: string;
};

const titles: Record<Mode, string> = {
    login: 'Masuk Akun',
    register: 'Daftar Akun Baru',
    forgot: 'Pemulihan Kata Sandi',
    reset: 'Atur Ulang Kata Sandi',
    profile: 'Profil & Keamanan Akun',
};

const subtitles: Record<Mode, string> = {
    login: 'Masuk atau buat akun untuk mengelola reservasi dan e-ticket Anda.',
    register: 'Buat akun penumpang untuk menyimpan riwayat reservasi dan mengakses e-ticket digital.',
    forgot: 'Masukkan alamat email terdaftar untuk menerima tautan pemulihan kata sandi.',
    reset: 'Buat kata sandi baru minimal 8 karakter untuk mengamankan kembali akun Anda.',
    profile: 'Perbarui informasi profil akun dan kelola kata sandi sesi Anda.',
};

const actions: Record<Mode, string> = {
    login: '/login',
    register: '/register',
    forgot: '/forgot-password',
    reset: '/reset-password',
    profile: '/account/profile',
};

function initials(value?: string) {
    if (!value) return 'RS';
    const parts = value.trim().split(/\s+/).slice(0, 2);

    return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || 'RS';
}

function InputField({
    name,
    label,
    type = 'text',
    autoComplete,
    value,
    readOnly,
    placeholder,
    icon,
    rightAction,
}: {
    name: string;
    label: string;
    type?: string;
    autoComplete?: string;
    value?: string;
    readOnly?: boolean;
    placeholder?: string;
    icon?: ReactNode;
    rightAction?: ReactNode;
}) {
    const [visible, setVisible] = useState(false);
    const isPassword = type === 'password';
    const effectiveType = isPassword ? (visible ? 'text' : 'password') : type;

    return (
        <div className="block">
            <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor={`field-${name}`} className="text-xs font-semibold text-foreground">
                    {label}
                </label>
                {rightAction}
            </div>
            <div className="relative">
                {icon && (
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4"
                    >
                        {icon}
                    </span>
                )}
                <input
                    id={`field-${name}`}
                    name={name}
                    type={effectiveType}
                    autoComplete={autoComplete}
                    defaultValue={value}
                    readOnly={readOnly}
                    placeholder={placeholder}
                    required={!readOnly}
                    className={`${inputStyles} ${icon ? 'pl-10' : ''} ${isPassword ? 'pr-12' : ''} ${readOnly ? 'bg-muted text-muted-foreground' : ''}`}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
                        className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    >
                        {visible ? (
                            <EyeOff aria-hidden="true" className="size-4" />
                        ) : (
                            <Eye aria-hidden="true" className="size-4" />
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

const portalRoutes = [
    { label: 'Operator', href: '/login?next=%2Fadmin%2Fdata' },
    { label: 'Inspector', href: '/login?next=%2Finspector' },
    { label: 'Admin', href: '/login?next=%2Fadmin' },
];

export default function Account({ mode, name, email, token, next }: Props) {
    const page = usePage<{ auth?: { role?: string; admin?: boolean; operator?: boolean; inspector?: boolean } }>();
    const flash = page.flash;
    const auth = page.props.auth;
    const notice = flash?.notice;
    const error = typeof flash?.error === 'string' ? flash.error : undefined;

    const profile = mode === 'profile';
    const newPassword = mode === 'register' || mode === 'reset';
    const isAuthTab = mode === 'login' || mode === 'register';
    const nextQuery = next ? `?next=${encodeURIComponent(next)}` : '';
    const staffRole = auth?.admin ? 'ADMIN' : auth?.operator ? 'OPERATOR' : auth?.inspector ? 'INSPECTOR' : null;

    const staffNavItems =
        staffRole === 'ADMIN'
            ? [
                  { id: 'dashboard', label: 'Dashboard Admin', icon: <LayoutDashboard />, href: '/admin' },
                  { id: 'users', label: 'Pengguna & Role', icon: <Users />, href: '/admin/data?tab=users' },
                  { id: 'schedules', label: 'Jadwal & Stasiun', icon: <CalendarClock />, href: '/admin/data' },
                  { id: 'profile', label: 'Profil & Keamanan', icon: <User />, href: '/account', active: true },
              ]
            : staffRole === 'OPERATOR'
              ? [
                    { id: 'data', label: 'Data Operasional', icon: <CalendarClock />, href: '/admin/data' },
                    { id: 'profile', label: 'Profil Petugas', icon: <User />, href: '/account', active: true },
                ]
              : [
                    { id: 'inspector', label: 'Pemindai Check-In', icon: <QrCode />, href: '/inspector' },
                    { id: 'profile', label: 'Profil Inspector', icon: <User />, href: '/account', active: true },
                ];

    const profileContent = (
        <div
            className={staffRole === 'ADMIN' ? 'max-w-4xl space-y-6' : 'mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6'}
        >
            <div>
                <h1 className="font-heading text-headline-mobile font-bold sm:text-headline">{titles.profile}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{subtitles.profile}</p>
            </div>

            {error && <Errors errors={{ error }} />}
            <Notice value={notice} />

            <section className={`${panel} space-y-6 p-5 sm:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-border pb-5">
                    <div className="flex items-center gap-4">
                        <div
                            aria-hidden="true"
                            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-base font-bold text-primary-foreground"
                        >
                            {initials(name)}
                        </div>
                        <div className="min-w-0">
                            <h2 className="font-heading text-lg font-semibold">{name}</h2>
                            <p className="break-all font-mono text-xs text-muted-foreground">
                                Peran: {auth?.role ?? 'PENGGUNA'} · {email}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {auth?.role && <Badge variant={auth.admin ? 'default' : 'info'}>{auth.role}</Badge>}
                        <Badge variant="success">
                            <ShieldCheck aria-hidden="true" />
                            <span>Akun Aktif</span>
                        </Badge>
                        <Form action="/logout" method="post">
                            {({ processing }) => (
                                <button className={`${secondary} gap-2`} disabled={processing}>
                                    <LogOut aria-hidden="true" />
                                    <span>{processing ? 'Keluar…' : 'Keluar'}</span>
                                </button>
                            )}
                        </Form>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {!staffRole && (
                        <Link href="/#reservasi" className={secondary}>
                            Tiket &amp; Reservasi Saya
                        </Link>
                    )}
                    {auth?.admin && (
                        <Link href="/admin" className={secondary}>
                            Kembali ke Dashboard Administrator
                        </Link>
                    )}
                    {(auth?.admin || auth?.operator) && (
                        <Link href="/admin/data" className={secondary}>
                            Manajemen Data Operasional
                        </Link>
                    )}
                    {auth?.inspector && (
                        <Link href="/inspector" className={secondary}>
                            Portal Pemeriksaan Tiket
                        </Link>
                    )}
                </div>

                <Form key={mode} action={actions.profile} method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-4 md:grid-cols-2">
                                <InputField
                                    name="name"
                                    label="Nama Lengkap"
                                    autoComplete="name"
                                    value={name}
                                    icon={<User />}
                                />
                                <InputField
                                    name="email_display"
                                    label="Alamat Email"
                                    type="email"
                                    value={email}
                                    readOnly
                                    icon={<Mail />}
                                />
                            </div>

                            <Errors errors={errors} />

                            <div className="flex justify-end">
                                <button className={primary} disabled={processing}>
                                    {processing ? 'Menyimpan…' : 'Simpan Perubahan Profil'}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </section>

            <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                <div>
                    <h2 className="font-heading text-lg font-semibold">Ubah Kata Sandi</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Gunakan kombinasi huruf dan angka minimal 8 karakter untuk menjaga keamanan sesi.
                    </p>
                </div>

                <Form action="/account/password" method="post" resetOnSuccess className="space-y-4">
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-4 md:grid-cols-3">
                                <InputField
                                    name="current_password"
                                    label="Kata Sandi Saat Ini"
                                    type="password"
                                    autoComplete="current-password"
                                    icon={<Lock />}
                                />
                                <InputField
                                    name="password"
                                    label="Kata Sandi Baru"
                                    type="password"
                                    placeholder="Minimal 8 karakter"
                                    autoComplete="new-password"
                                    icon={<Lock />}
                                />
                                <InputField
                                    name="password_confirmation"
                                    label="Konfirmasi Kata Sandi"
                                    type="password"
                                    placeholder="Ulangi kata sandi baru"
                                    autoComplete="new-password"
                                    icon={<Lock />}
                                />
                            </div>

                            <Errors errors={errors} />

                            <div className="flex justify-end">
                                <button disabled={processing} className={secondary}>
                                    {processing ? 'Memproses…' : 'Perbarui Kata Sandi'}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </section>
        </div>
    );

    if (profile && staffRole) {
        return (
            <OperationalShell
                role={staffRole}
                layout={staffRole === 'ADMIN' ? 'sidebar' : 'topbar'}
                navItems={staffNavItems}
            >
                <Head title={titles[mode]} />
                {profileContent}
            </OperationalShell>
        );
    }

    return (
        <RailShell signed={profile}>
            <Head title={titles[mode]} />

            {profile ? (
                profileContent
            ) : (
                <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6 sm:py-14">
                    <div className="mb-6 text-center">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-heading text-2xl font-bold tracking-tight text-primary"
                        >
                            <TrainFront aria-hidden="true" className="size-7" />
                            <span>RailSync</span>
                        </Link>
                        {!isAuthTab && (
                            <h1 className="mt-2 font-heading text-xl font-bold tracking-tight">{titles[mode]}</h1>
                        )}
                        <p className="mt-1.5 text-sm text-muted-foreground">{subtitles[mode]}</p>
                    </div>

                    {error && (
                        <div className="mb-4">
                            <Errors errors={{ error }} />
                        </div>
                    )}

                    {typeof notice === 'string' && (
                        <div className="mb-4">
                            <Notice value={notice} />
                        </div>
                    )}

                    <section className={`${panel} overflow-hidden`}>
                        {isAuthTab ? <h1 className="sr-only">{titles[mode]}</h1> : null}

                        {isAuthTab && (
                            <nav
                                aria-label="Mode autentikasi"
                                className="grid grid-cols-2 border-b border-border px-4 pt-2 sm:px-6"
                            >
                                <Link
                                    href={`/login${nextQuery}`}
                                    aria-current={mode === 'login' ? 'page' : undefined}
                                    className={`flex min-h-11 items-center justify-center border-b-2 text-sm font-semibold transition-colors duration-100 ${
                                        mode === 'login'
                                            ? 'border-primary text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href={`/register${nextQuery}`}
                                    aria-current={mode === 'register' ? 'page' : undefined}
                                    className={`flex min-h-11 items-center justify-center border-b-2 text-sm font-semibold transition-colors duration-100 ${
                                        mode === 'register'
                                            ? 'border-primary text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Daftar Akun
                                </Link>
                            </nav>
                        )}

                        <Form key={mode} action={actions[mode]} method="post" className="grid gap-4 p-5 sm:p-6">
                            {({ errors, processing }) => (
                                <>
                                    {isAuthTab && next && <input type="hidden" name="next" value={next} />}
                                    {mode === 'register' && (
                                        <InputField
                                            name="name"
                                            label="Nama Lengkap"
                                            autoComplete="name"
                                            placeholder="Nama lengkap sesuai identitas"
                                            icon={<User />}
                                        />
                                    )}

                                    <InputField
                                        name="email"
                                        label="Alamat Email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="nama@email.id"
                                        value={mode === 'reset' ? email : undefined}
                                        readOnly={mode === 'reset' && !!email}
                                        icon={<Mail />}
                                    />

                                    {(mode === 'login' || newPassword) && (
                                        <InputField
                                            name="password"
                                            label={newPassword ? 'Kata Sandi Baru' : 'Kata Sandi'}
                                            type="password"
                                            placeholder={newPassword ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
                                            autoComplete={newPassword ? 'new-password' : 'current-password'}
                                            icon={<Lock />}
                                            rightAction={
                                                mode === 'login' ? (
                                                    <Link
                                                        href="/forgot-password"
                                                        className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline"
                                                    >
                                                        Lupa kata sandi?
                                                    </Link>
                                                ) : undefined
                                            }
                                        />
                                    )}

                                    {newPassword && (
                                        <InputField
                                            name="password_confirmation"
                                            label="Konfirmasi Kata Sandi"
                                            type="password"
                                            placeholder="Ulangi kata sandi baru"
                                            autoComplete="new-password"
                                            icon={<Lock />}
                                        />
                                    )}

                                    {mode === 'reset' && <input name="token" type="hidden" value={token} />}

                                    {mode === 'register' && (
                                        <p className="rounded-lg border border-border bg-muted p-3 text-xs leading-5 text-muted-foreground">
                                            RailSync merupakan sistem simulasi reservasi kereta api dan tidak
                                            berafiliasi dengan operator kereta api nyata.
                                        </p>
                                    )}

                                    <Errors errors={errors} />

                                    <button className={`${primary} w-full`} disabled={processing}>
                                        {processing
                                            ? 'Memproses…'
                                            : mode === 'forgot'
                                              ? 'Kirim Tautan Pemulihan'
                                              : mode === 'login'
                                                ? 'Masuk ke RailSync'
                                                : mode === 'register'
                                                  ? 'Buat Akun Penumpang'
                                                  : titles[mode]}
                                    </button>
                                </>
                            )}
                        </Form>
                    </section>

                    <div className="mt-5 flex flex-col items-center gap-3 text-xs font-semibold text-muted-foreground">
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            {!isAuthTab && (
                                <Link
                                    href="/login"
                                    className="inline-flex min-h-11 items-center gap-1.5 px-2 text-primary hover:underline"
                                >
                                    <ArrowLeft aria-hidden="true" className="size-3.5" />
                                    <span>Kembali ke Halaman Masuk</span>
                                </Link>
                            )}
                            <Link
                                href="/"
                                className="inline-flex min-h-11 items-center gap-1.5 px-2 hover:text-primary hover:underline"
                            >
                                <ArrowLeft aria-hidden="true" className="size-3.5" />
                                <span>Kembali ke Pencarian Sebagai Guest</span>
                            </Link>
                        </div>

                        {mode === 'login' && (
                            <div className="flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-dashed border-border pt-3">
                                <span className="text-muted-foreground">Tujuan Portal Petugas:</span>
                                {portalRoutes.map((portal) => (
                                    <Link
                                        key={portal.label}
                                        href={portal.href}
                                        className={`inline-flex min-h-11 items-center rounded-md border px-3 text-xs font-semibold transition-colors duration-100 ${
                                            next && decodeURIComponent(portal.href.split('next=')[1] ?? '') === next
                                                ? 'border-primary bg-accent text-primary'
                                                : 'border-border bg-muted text-foreground hover:border-primary'
                                        }`}
                                    >
                                        {portal.label}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </RailShell>
    );
}

import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, Lock, LogOut, Mail, ShieldCheck, TrainFront, User } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';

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
    login: 'Masuk',
    register: 'Daftar akun',
    forgot: 'Pemulihan kata sandi',
    reset: 'Atur ulang kata sandi',
    profile: 'Profil & keamanan akun',
};

const subtitles: Record<Mode, string> = {
    login: 'Masuk untuk mengelola reservasi, pembayaran simulasi, dan e-ticket Anda.',
    register: 'Buat akun untuk menyimpan riwayat reservasi dan mengakses e-ticket digital.',
    forgot: 'Masukkan alamat email terdaftar untuk menerima tautan pemulihan kata sandi.',
    reset: 'Buat kata sandi baru untuk mengamankan kembali akun Anda.',
    profile: 'Perbarui informasi profil dan kelola kata sandi sesi Anda.',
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
                    className={`${inputStyles} ${icon ? 'pl-10' : ''} ${isPassword ? 'pr-11' : ''} ${readOnly ? 'bg-muted text-muted-foreground' : ''}`}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
                        className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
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

    return (
        <RailShell signed={profile}>
            <Head title={titles[mode]} />

            {profile ? (
                <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
                    <div>
                        <h1 className="font-heading text-headline-mobile font-bold sm:text-headline">
                            {titles.profile}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">{subtitles.profile}</p>
                    </div>

                    {error && <Errors errors={{ error }} />}
                    <Notice value={notice} />

                    <section className={`${panel} space-y-6 p-5 sm:p-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
                            <div className="flex items-center gap-4">
                                <div
                                    aria-hidden="true"
                                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-base font-bold text-primary-foreground"
                                >
                                    {initials(name)}
                                </div>
                                <div className="min-w-0">
                                    <h2 className="font-heading text-lg font-semibold">{name}</h2>
                                    <p className="break-all font-mono text-xs text-muted-foreground">{email}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                {auth?.role && <Badge variant={auth.admin ? 'default' : 'info'}>{auth.role}</Badge>}
                                <Badge variant="success">
                                    <ShieldCheck aria-hidden="true" />
                                    Akun aktif
                                </Badge>
                                <Form action="/logout" method="post">
                                    {({ processing }) => (
                                        <button className={`${secondary} gap-2`} disabled={processing}>
                                            <LogOut aria-hidden="true" />
                                            {processing ? 'Keluar…' : 'Keluar'}
                                        </button>
                                    )}
                                </Form>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Link href="/#reservasi" className={secondary}>
                                Tiket &amp; Reservasi Saya
                            </Link>
                            {auth?.admin && (
                                <Link href="/admin" className={secondary}>
                                    Dashboard Administrator
                                </Link>
                            )}
                            {(auth?.admin || auth?.operator) && (
                                <Link href="/admin/data" className={secondary}>
                                    Manajemen Data Operasional
                                </Link>
                            )}
                            {auth?.inspector && (
                                <Link href="/#inspeksi" className={secondary}>
                                    Pemeriksaan Tiket
                                </Link>
                            )}
                        </div>

                        <Form key={mode} action={actions.profile} method="post" className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <InputField
                                            name="name"
                                            label="Nama lengkap"
                                            autoComplete="name"
                                            value={name}
                                            icon={<User />}
                                        />
                                        <InputField
                                            name="email_display"
                                            label="Alamat email"
                                            type="email"
                                            value={email}
                                            readOnly
                                            icon={<Mail />}
                                        />
                                    </div>

                                    <Errors errors={errors} />

                                    <div className="flex justify-end">
                                        <button className={primary} disabled={processing}>
                                            {processing ? 'Menyimpan…' : 'Simpan perubahan profil'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </section>

                    <section className={`${panel} space-y-5 p-5 sm:p-6`}>
                        <div>
                            <h2 className="font-heading text-lg font-semibold">Ubah kata sandi</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Gunakan kombinasi huruf dan angka yang kuat untuk menjaga keamanan sesi.
                            </p>
                        </div>

                        <Form action="/account/password" method="post" resetOnSuccess className="space-y-4">
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-4 md:grid-cols-3">
                                        <InputField
                                            name="current_password"
                                            label="Kata sandi saat ini"
                                            type="password"
                                            autoComplete="current-password"
                                            icon={<Lock />}
                                        />
                                        <InputField
                                            name="password"
                                            label="Kata sandi baru"
                                            type="password"
                                            autoComplete="new-password"
                                            icon={<Lock />}
                                        />
                                        <InputField
                                            name="password_confirmation"
                                            label="Konfirmasi kata sandi"
                                            type="password"
                                            autoComplete="new-password"
                                            icon={<Lock />}
                                        />
                                    </div>

                                    <Errors errors={errors} />

                                    <div className="flex justify-end">
                                        <button disabled={processing} className={secondary}>
                                            {processing ? 'Memproses…' : 'Perbarui kata sandi'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </section>
                </div>
            ) : (
                <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
                    <div className="mb-6 text-center">
                        <div className="inline-flex items-center gap-2 font-heading text-xl font-bold text-primary">
                            <TrainFront aria-hidden="true" className="size-6" />
                            RailSync
                        </div>
                        <h1 className="mt-3 font-heading text-2xl font-bold tracking-tight">{titles[mode]}</h1>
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
                        {isAuthTab && (
                            <nav
                                aria-label="Pilih masuk atau daftar"
                                className="grid grid-cols-2 border-b border-border"
                            >
                                <Link
                                    href={`/login${nextQuery}`}
                                    aria-current={mode === 'login' ? 'page' : undefined}
                                    className={`flex min-h-12 items-center justify-center border-b-2 text-sm font-semibold transition-colors duration-100 ${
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
                                    className={`flex min-h-12 items-center justify-center border-b-2 text-sm font-semibold transition-colors duration-100 ${
                                        mode === 'register'
                                            ? 'border-primary text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Daftar akun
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
                                            label="Nama lengkap"
                                            autoComplete="name"
                                            placeholder="Nama sesuai identitas"
                                            icon={<User />}
                                        />
                                    )}

                                    <InputField
                                        name="email"
                                        label="Alamat email"
                                        type="email"
                                        autoComplete="username"
                                        placeholder="nama@email.id"
                                        value={mode === 'reset' ? email : undefined}
                                        readOnly={mode === 'reset' && !!email}
                                        icon={<Mail />}
                                    />

                                    {(mode === 'login' || newPassword) && (
                                        <InputField
                                            name="password"
                                            label={newPassword ? 'Kata sandi baru' : 'Kata sandi'}
                                            type="password"
                                            autoComplete={newPassword ? 'new-password' : 'current-password'}
                                            icon={<Lock />}
                                            rightAction={
                                                mode === 'login' ? (
                                                    <Link
                                                        href="/forgot-password"
                                                        className="text-xs font-semibold text-primary hover:underline"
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
                                            label="Konfirmasi kata sandi"
                                            type="password"
                                            autoComplete="new-password"
                                            icon={<Lock />}
                                        />
                                    )}

                                    {mode === 'reset' && <input name="token" type="hidden" value={token} />}

                                    {mode === 'register' && (
                                        <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                                            RailSync adalah aplikasi simulasi reservasi kereta api dan tidak berafiliasi
                                            dengan operator kereta api nyata.
                                        </p>
                                    )}

                                    <Errors errors={errors} />

                                    <button className={`${primary} w-full`} disabled={processing}>
                                        {processing
                                            ? 'Memproses…'
                                            : mode === 'forgot'
                                              ? 'Kirim tautan pemulihan'
                                              : mode === 'login'
                                                ? 'Masuk ke RailSync'
                                                : titles[mode]}
                                    </button>
                                </>
                            )}
                        </Form>
                    </section>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-muted-foreground">
                        {!isAuthTab && (
                            <Link href="/login" className="inline-flex items-center gap-1 text-primary hover:underline">
                                <ArrowLeft aria-hidden="true" className="size-3.5" />
                                Kembali ke halaman masuk
                            </Link>
                        )}
                        <Link href="/" className="inline-flex items-center gap-1 hover:text-primary hover:underline">
                            <ArrowLeft aria-hidden="true" className="size-3.5" />
                            Kembali ke pencarian
                        </Link>
                    </div>
                </div>
            )}
        </RailShell>
    );
}

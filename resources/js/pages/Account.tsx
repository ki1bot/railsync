import { Form, Head, Link, usePage } from '@inertiajs/react';

import { Errors, field, Notice, panel, primary, RailShell, secondary } from '@/components/RailShell';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'profile';

type Props = {
    mode: Mode;
    name?: string;
    email?: string;
    token?: string;
};

const titles = {
    login: 'Masuk',
    register: 'Daftar akun',
    forgot: 'Pulihkan akun',
    reset: 'Atur ulang kata sandi',
    profile: 'Profil saya',
};

const actions = {
    login: '/login',
    register: '/register',
    forgot: '/forgot-password',
    reset: '/reset-password',
    profile: '/account/profile',
};

type FieldProps = {
    name: string;
    label: string;
    type?: string;
    autoComplete?: string;
    value?: string;
    readOnly?: boolean;
};

function Field({ label, value, ...input }: FieldProps) {
    return (
        <label className="block text-sm font-medium">
            {label}

            <input {...input} defaultValue={value} required className={field} />
        </label>
    );
}

export default function Account({ mode, name, email, token }: Props) {
    const flash = usePage().flash;
    const notice = flash?.notice;
    const error = typeof flash?.error === 'string' ? flash.error : undefined;

    const profile = mode === 'profile';

    const newPassword = mode === 'register' || mode === 'reset';

    return (
        <RailShell signed={profile}>
            <Head title={titles[mode]} />

            <div className={`mx-auto px-4 py-8 sm:px-6 ${profile ? 'max-w-5xl' : 'max-w-md'}`}>
                <h1 className="mb-5 text-3xl font-semibold tracking-tight">{titles[mode]}</h1>

                {error && (
                    <div className="mb-4">
                        <Errors errors={{ error }} />
                    </div>
                )}

                <Notice value={notice} />

                <div className={`mt-4 grid gap-5 ${profile ? 'md:grid-cols-2' : ''}`}>
                    <section className={`${panel} p-5 sm:p-6`}>
                        {profile && <h2 className="mb-5 text-lg font-semibold">Informasi akun</h2>}

                        <Form key={mode} action={actions[mode]} method="post" className="grid gap-4">
                            {({ errors, processing }) => (
                                <>
                                    {(profile || mode === 'register') && (
                                        <Field name="name" label="Nama lengkap" autoComplete="name" value={name} />
                                    )}

                                    {profile ? (
                                        <div>
                                            <p className="text-sm font-medium">Email akun</p>

                                            <p className="mt-1 break-all text-sm text-slate-600">{email}</p>
                                        </div>
                                    ) : (
                                        <Field
                                            name="email"
                                            label="Email"
                                            type="email"
                                            autoComplete="username"
                                            value={email}
                                            readOnly={mode === 'reset' && !!email}
                                        />
                                    )}

                                    {(mode === 'login' || newPassword) && (
                                        <Field
                                            name="password"
                                            label={newPassword ? 'Kata sandi baru' : 'Kata sandi'}
                                            type="password"
                                            autoComplete={newPassword ? 'new-password' : 'current-password'}
                                        />
                                    )}

                                    {newPassword && (
                                        <Field
                                            name="password_confirmation"
                                            label="Ulangi kata sandi"
                                            type="password"
                                            autoComplete="new-password"
                                        />
                                    )}

                                    {mode === 'reset' && <input name="token" type="hidden" value={token} />}

                                    <Errors errors={errors} />

                                    <button className={primary} disabled={processing}>
                                        {processing
                                            ? 'Memproses…'
                                            : profile
                                              ? 'Simpan profil'
                                              : mode === 'forgot'
                                                ? 'Kirim tautan pemulihan'
                                                : titles[mode]}
                                    </button>
                                </>
                            )}
                        </Form>

                        {!profile && (
                            <nav className="mt-6 flex flex-wrap gap-4 border-t pt-4 text-sm font-medium text-[#174b79]">
                                {mode !== 'login' ? (
                                    <Link href="/login">Kembali ke login</Link>
                                ) : (
                                    <>
                                        <Link href="/register">Buat akun</Link>

                                        <Link href="/forgot-password">Lupa kata sandi?</Link>
                                    </>
                                )}
                            </nav>
                        )}

                        {profile && (
                            <Form action="/logout" method="post" className="mt-5 border-t pt-5">
                                {({ processing }) => (
                                    <button className={secondary} disabled={processing}>
                                        Keluar dari akun
                                    </button>
                                )}
                            </Form>
                        )}
                    </section>

                    {profile && (
                        <section className={`${panel} p-5 sm:p-6`}>
                            <h2 className="mb-5 text-lg font-semibold">Ubah kata sandi</h2>

                            <Form action="/account/password" method="post" resetOnSuccess className="grid gap-4">
                                {({ processing, errors }) => (
                                    <>
                                        <Field
                                            name="current_password"
                                            label="Kata sandi saat ini"
                                            type="password"
                                            autoComplete="current-password"
                                        />

                                        <Field
                                            name="password"
                                            label="Kata sandi baru"
                                            type="password"
                                            autoComplete="new-password"
                                        />

                                        <Field
                                            name="password_confirmation"
                                            label="Ulangi kata sandi baru"
                                            type="password"
                                            autoComplete="new-password"
                                        />

                                        <Errors errors={errors} />

                                        <button disabled={processing} className={primary}>
                                            {processing ? 'Memproses…' : 'Simpan kata sandi'}
                                        </button>
                                    </>
                                )}
                            </Form>
                        </section>
                    )}
                </div>
            </div>
        </RailShell>
    );
}

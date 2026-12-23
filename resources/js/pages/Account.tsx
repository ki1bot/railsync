import { Form, Head, Link, usePage } from "@inertiajs/react";

type Mode = "login" | "register" | "forgot" | "reset" | "profile";

type Props = {
  mode: Mode;
  name?: string;
  email?: string;
  token?: string;
};

const titles = {
  login: "Masuk",
  register: "Daftar akun",
  forgot: "Pulihkan akun",
  reset: "Atur ulang kata sandi",
  profile: "Profil saya",
};

const actions = {
  login: "/login",
  register: "/register",
  forgot: "/forgot-password",
  reset: "/reset-password",
  profile: "/account/profile",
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
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input
        {...input}
        defaultValue={value}
        required
        className="rounded-lg border border-slate-300 px-3 py-2 focus:outline-teal-700"
      />
    </label>
  );
}

function Errors({ errors }: { errors: Record<string, unknown> }) {
  return (
    <div aria-live="polite" className="text-sm text-red-700">
      {Object.entries(errors).map(([key, value]) => (
        <p key={key}>{String(value)}</p>
      ))}
    </div>
  );
}

const button =
  "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";

export default function Account({ mode, name, email, token }: Props) {
  const notice = usePage().flash?.notice;
  const profile = mode === "profile";
  const newPassword = mode === "register" || mode === "reset";

  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900">
      <Head title={titles[mode]} />
      <section className="mx-auto mt-8 max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-sm">
        <Link href="/" className="font-bold text-teal-800">
          RailSync
        </Link>
        <h1 className="text-3xl font-bold">{titles[mode]}</h1>
        {typeof notice === "string" && <p role="status">{notice}</p>}

        <Form
          key={mode}
          action={actions[mode]}
          method="post"
          className="grid gap-4"
        >
          {({ errors, processing }) => (
            <>
              {(profile || mode === "register") && (
                <Field
                  name="name"
                  label="Nama lengkap"
                  autoComplete="name"
                  value={name}
                />
              )}
              {profile ? (
                <p className="text-sm">Email akun · {email}</p>
              ) : (
                <Field
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  readOnly={mode === "reset"}
                />
              )}
              {(mode === "login" || newPassword) && (
                <Field
                  name="password"
                  label={newPassword ? "Kata sandi baru" : "Kata sandi"}
                  type="password"
                  autoComplete={
                    newPassword ? "new-password" : "current-password"
                  }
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
              {mode === "reset" && (
                <input name="token" type="hidden" value={token} />
              )}
              <Errors errors={errors} />
              <button className={button} disabled={processing}>
                {profile
                  ? "Simpan profil"
                  : mode === "forgot"
                    ? "Kirim tautan pemulihan"
                    : titles[mode]}
              </button>
            </>
          )}
        </Form>

        {profile && (
          <>
            <h2 className="border-t pt-5 text-lg font-semibold">
              Ubah kata sandi
            </h2>
            <Form
              action="/account/password"
              method="post"
              resetOnSuccess
              className="grid gap-4"
            >
              {({ errors, processing }) => (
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
                  <button className={button} disabled={processing}>
                    Simpan kata sandi
                  </button>
                </>
              )}
            </Form>
            <Form action="/logout" method="post">
              <button className="underline">Keluar</button>
            </Form>
          </>
        )}

        {!profile && (
          <nav className="flex flex-wrap gap-4 text-sm text-teal-800 underline">
            {mode !== "login" && <Link href="/login">Masuk</Link>}
            {mode === "login" && (
              <>
                <Link href="/register">Buat akun</Link>
                <Link href="/forgot-password">Lupa kata sandi?</Link>
              </>
            )}
          </nav>
        )}
      </section>
    </main>
  );
}

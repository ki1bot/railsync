import { Form, Head, Link, usePage } from "@inertiajs/react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

type Trip = {
  id: number;
  train: string;
  origin: string;
  destination: string;
  departure: string;
  arrival: string;
  fare: number;
  free: number;
};

type Booking = {
  id: string;
  train: string;
  status: string;
  total: number;
  deadline: string;
  refund: number;
};

type Ticket = {
  token: string;
  train: string;
  passenger: string;
  seat: string;
  status: string;
};

type Filters = {
  origin: string;
  destination: string;
  date: string;
  count: number;
};

type Props = {
  signed: boolean;
  inspector: boolean;
  maximum: number;
  stations: { code: string; name: string }[];
  filters: Filters;
  trips: Trip[];
  trip: number;
  seats: string[];
  bookings: Booking[];
  tickets: Ticket[];
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const card = "rounded-xl border border-slate-200 bg-white p-5";
const input =
  "block w-full rounded-md border border-slate-400 bg-white p-2 text-slate-900";
const button =
  "rounded-md bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";

function SeatForm({
  trip,
  seats,
  maximum,
}: Pick<Props, "trip" | "seats" | "maximum">) {
  const [names, setNames] = useState<Record<string, string>>({});
  const [key, setKey] = useState("");
  const selected = Object.keys(names).sort();

  function change(values: Record<string, string>) {
    setNames(values);
    setKey(globalThis.crypto.randomUUID());
  }

  return (
    <Form action="/reservations" method="post" className="grid gap-4">
      {({ processing }) => (
        <>
          <input type="hidden" name="trip" value={trip} />
          <input type="hidden" name="request_key" value={key} />
          <input
            type="hidden"
            name="people"
            value={JSON.stringify(
              selected.map((seat) => ({ seat, name: names[seat] })),
            )}
          />
          <fieldset disabled={processing} className="grid gap-3">
            <legend>Pilih maksimal {maximum} kursi</legend>
            <div className="flex flex-wrap gap-2">
              {seats.map((seat) => (
                <button
                  key={seat}
                  type="button"
                  aria-pressed={seat in names}
                  disabled={!(seat in names) && selected.length >= maximum}
                  className={
                    seat in names ? button : "rounded-md border px-3 py-2"
                  }
                  onClick={() => {
                    const next = { ...names };
                    if (seat in next) delete next[seat];
                    else next[seat] = "";
                    change(next);
                  }}
                >
                  {seat}
                </button>
              ))}
            </div>
            {selected.map((seat) => (
              <label key={seat}>
                Nama penumpang · {seat}
                <input
                  className={input}
                  value={names[seat]}
                  required
                  maxLength={120}
                  onChange={(e) => change({ ...names, [seat]: e.target.value })}
                />
              </label>
            ))}
          </fieldset>
          <button className={button} disabled={!selected.length || processing}>
            Reservasi kursi
          </button>
        </>
      )}
    </Form>
  );
}

export default function Welcome(p: Props) {
  const notice = usePage().flash?.notice;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Head title="RailSync · Perjalanan kereta" />
      <header className="bg-teal-950 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between p-5">
          <Link href="/" className="text-2xl font-bold">
            RailSync
          </Link>
          <Link href={p.signed ? "/account" : "/login"}>
            {p.signed ? "Akun saya" : "Masuk / daftar"}
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-5 p-5">
        {typeof notice === "string" && (
          <p role="status" className="rounded-lg bg-teal-100 p-3 text-teal-950">
            {notice}
          </p>
        )}

        <section className={card}>
          <h1 className="mb-4 text-3xl font-bold">Cari perjalanan kereta</h1>
          <Form
            action="/"
            method="get"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            {(["origin", "destination"] as const).map((field, i) => (
              <label key={field}>
                {i ? "Tujuan" : "Asal"}
                <select
                  name={field}
                  defaultValue={p.filters[field]}
                  className={input}
                >
                  <option value="">Semua stasiun</option>
                  {p.stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Tanggal
              <input
                className={input}
                type="date"
                name="date"
                defaultValue={p.filters.date}
              />
            </label>
            <label>
              Penumpang
              <input
                className={input}
                type="number"
                name="count"
                min={1}
                max={p.maximum}
                defaultValue={p.filters.count}
                required
              />
            </label>
            <button className={button}>Cari jadwal</button>
          </Form>
        </section>

        <section className={card}>
          <h2 className="mb-3 text-xl font-bold">Jadwal tersedia</h2>
          {!p.trips.length && <p>Tidak ada jadwal yang cocok.</p>}
          {p.trips.map((t) => (
            <article
              className="grid gap-2 border-t py-4 sm:grid-cols-2"
              key={t.id}
            >
              <div>
                <h3 className="font-semibold">
                  {t.train} · {t.origin} → {t.destination}
                </h3>
                <p>
                  {t.departure} → {t.arrival}
                </p>
                <p className="text-sm text-slate-600">Perjalanan #{t.id}</p>
              </div>
              <div>
                <p>
                  {rupiah.format(t.fare)} / orang · {t.free} kursi
                </p>
                <Link
                  className="text-teal-800 underline"
                  href={
                    "/?" +
                    new URLSearchParams({
                      origin: p.filters.origin,
                      destination: p.filters.destination,
                      date: p.filters.date,
                      count: String(p.filters.count),
                      trip: String(t.id),
                    })
                  }
                >
                  Lihat kursi
                </Link>
              </div>
            </article>
          ))}
        </section>

        {p.trip > 0 && (
          <section className={card}>
            <h2 className="mb-3 text-xl font-bold">
              Kursi perjalanan #{p.trip}
            </h2>
            {p.signed ? (
              <SeatForm
                key={p.trip}
                trip={p.trip}
                seats={p.seats}
                maximum={p.maximum}
              />
            ) : (
              <>
                <p>{p.seats.join(" · ") || "Kursi habis"}</p>
                <Link className="underline" href="/login">
                  Masuk untuk memesan
                </Link>
              </>
            )}
          </section>
        )}

        {p.signed && (
          <section className={card}>
            <h2 className="text-xl font-bold">Reservasi saya</h2>
            {!p.bookings.length && <p>Belum ada reservasi.</p>}
            {p.bookings.map((b) => (
              <article key={b.id} className="grid gap-2 border-t py-3">
                <strong>
                  {b.train} · {rupiah.format(b.total)}
                </strong>
                <p>{b.status}</p>
                {b.status === "PENDING_PAYMENT" && (
                  <>
                    <p>Batas pembayaran {b.deadline}</p>
                    <Form
                      action={"/reservations/" + b.id + "/pay"}
                      method="post"
                    >
                      {({ processing }) => (
                        <button className={button} disabled={processing}>
                          Bayar simulasi
                        </button>
                      )}
                    </Form>
                  </>
                )}
                {["PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && (
                  <Form
                    action={"/reservations/" + b.id + "/cancel"}
                    method="post"
                    onBefore={() =>
                      window.confirm(
                        "Batalkan reservasi ini beserta seluruh tiketnya?",
                      )
                    }
                  >
                    {({ processing }) => (
                      <button className="underline" disabled={processing}>
                        Batalkan reservasi
                      </button>
                    )}
                  </Form>
                )}
                {b.status === "CANCELLED" && (
                  <p>Refund simulasi {rupiah.format(b.refund)}</p>
                )}
              </article>
            ))}
          </section>
        )}

        {!!p.tickets.length && (
          <section className={card}>
            <h2 className="text-xl font-bold">E-ticket saya</h2>
            {p.tickets.map((t) => (
              <article key={t.token} className="grid gap-2 border-t py-4">
                <strong>
                  {t.train} · {t.passenger} · Kursi {t.seat}
                </strong>
                <p>{t.status}</p>
                {t.status === "ISSUED" && (
                  <>
                    <QRCodeSVG value={t.token} size={128} marginSize={4} />
                    <code className="break-all">{t.token}</code>
                  </>
                )}
              </article>
            ))}
          </section>
        )}

        {p.inspector && (
          <section className={card}>
            <h2 className="text-xl font-bold">Check-in penumpang</h2>
            <Form action="/inspection" method="post" className="grid gap-3">
              <label>
                ID perjalanan
                <input
                  className={input}
                  type="number"
                  name="trip"
                  min={1}
                  required
                />
              </label>
              <label>
                Kode tiket
                <input className={input} name="token" required />
              </label>
              <button className={button}>Validasi dan check-in</button>
            </Form>
          </section>
        )}
      </div>
    </main>
  );
}

import { Form } from '@inertiajs/react';
import { Camera, CameraOff, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Errors, field, panel, primary, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/native-select';
import type { InspectionRecord, InspectorTrip } from './types';

type BarcodeDetectorResult = { rawValue: string };
type BarcodeDetectorInstance = {
    detect: (source: HTMLVideoElement) => Promise<BarcodeDetectorResult[]>;
};

const outcomeLabels: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' }> = {
    OK: { label: 'Check-in sah', variant: 'success' },
    CONFLICT: { label: 'Ditolak (konflik)', variant: 'destructive' },
    MISSING: { label: 'Tidak ditemukan', variant: 'destructive' },
    CLOSED: { label: 'Di luar jendela', variant: 'warning' },
    DENIED: { label: 'Akses ditolak', variant: 'destructive' },
};

export default function InspectorSection({
    trips,
    inspections,
    view = 'all',
}: {
    trips: InspectorTrip[];
    inspections: InspectionRecord[];
    view?: 'all' | 'scanner' | 'history';
}) {
    const [tripId, setTripId] = useState(trips[0] ? String(trips[0].id) : '');
    const [token, setToken] = useState('');
    const [scanning, setScanning] = useState(false);
    const [cameraMessage, setCameraMessage] = useState('');
    const [query, setQuery] = useState('');
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number>(0);

    function stopScanner() {
        window.cancelAnimationFrame(rafRef.current);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setScanning(false);
    }

    useEffect(() => {
        return () => stopScanner();
    }, []);

    async function startScanner() {
        setCameraMessage('');
        const DetectorCtor = (
            window as unknown as {
                BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorInstance;
            }
        ).BarcodeDetector;

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraMessage('Kamera tidak tersedia pada perangkat atau browser ini. Gunakan input kode manual.');
            return;
        }
        if (!DetectorCtor) {
            setCameraMessage('Pemindai QR otomatis belum didukung browser ini. Silakan masukkan kode tiket manual.');
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            streamRef.current = stream;
            setScanning(true);

            const detector = new DetectorCtor({ formats: ['qr_code'] });

            window.requestAnimationFrame(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    void videoRef.current.play();
                }
            });

            const scanLoop = async () => {
                if (!streamRef.current || !videoRef.current) return;
                if (videoRef.current.readyState >= 2) {
                    try {
                        const codes = await detector.detect(videoRef.current);
                        if (codes[0]?.rawValue) {
                            setToken(codes[0].rawValue.trim());
                            setCameraMessage('QR Code terdeteksi. Klik Validasi & catat check-in untuk memverifikasi.');
                            stopScanner();
                            return;
                        }
                    } catch {
                        // continue scanning
                    }
                }
                rafRef.current = window.requestAnimationFrame(() => {
                    void scanLoop();
                });
            };

            rafRef.current = window.requestAnimationFrame(() => {
                void scanLoop();
            });
        } catch {
            stopScanner();
            setCameraMessage('Izin kamera ditolak atau tidak dapat diakses. Gunakan input kode manual.');
        }
    }

    const filteredInspections = inspections.filter((item) => {
        const q = query.trim().toLowerCase();

        return (
            !q ||
            item.train.toLowerCase().includes(q) ||
            item.ticket_ref.toLowerCase().includes(q) ||
            item.outcome.toLowerCase().includes(q)
        );
    });

    const latestInspection = inspections[0];

    return (
        <section id="inspeksi" aria-labelledby="judul-inspeksi" className="min-w-0 scroll-mt-20 space-y-5 print:hidden">
            <div className={`${panel} flex flex-wrap items-end justify-between gap-4 p-4 sm:p-6`}>
                <div>
                    <div className="flex items-center gap-2">
                        <h2 id="judul-inspeksi" className="font-heading text-xl font-semibold">
                            Pemeriksaan tiket &amp; check-in
                        </h2>
                        <Badge variant="info">
                            <ShieldCheck aria-hidden="true" />
                            INSPECTOR
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Pindai QR Code atau masukkan token tiket manual. Keputusan check-in diverifikasi server.
                    </p>
                </div>

                <div className="w-full sm:w-80">
                    {trips.length > 0 ? (
                        <label className="block text-xs font-semibold">
                            Perjalanan yang diperiksa
                            <NativeSelect
                                value={tripId}
                                onChange={(e) => setTripId(e.target.value)}
                                className="mt-1"
                                required
                            >
                                {trips.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        #{t.id} · {t.train} ({t.origin}→{t.destination} · {t.departure})
                                    </option>
                                ))}
                            </NativeSelect>
                        </label>
                    ) : (
                        <label className="block text-xs font-semibold">
                            ID perjalanan
                            <input
                                className={field}
                                type="number"
                                min={1}
                                value={tripId}
                                onChange={(e) => setTripId(e.target.value)}
                                required
                            />
                        </label>
                    )}
                </div>
            </div>

            <div
                className={
                    view === 'all' || view === 'scanner'
                        ? 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2'
                        : 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6'
                }
            >
                {view !== 'history' && (
                    <div className={`${panel} min-w-0 space-y-4 p-4 sm:p-6`}>
                        <div className="overflow-hidden rounded-lg border border-border bg-foreground text-primary-foreground">
                            {scanning ? (
                                <video ref={videoRef} className="h-60 w-full object-cover" muted playsInline />
                            ) : (
                                <div className="flex h-60 flex-col items-center justify-center gap-2 p-6 text-center">
                                    <QrCode aria-hidden="true" className="size-10 text-primary-container-foreground" />
                                    <p className="text-sm font-semibold">Area pemindai kamera QR</p>
                                    <p className="max-w-xs text-xs text-primary-container-foreground">
                                        Aktifkan kamera untuk memindai QR e-ticket, atau masukkan token secara manual di
                                        bawah.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                                type="button"
                                className={`${secondary} gap-2`}
                                onClick={() => (scanning ? stopScanner() : void startScanner())}
                            >
                                {scanning ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
                                {scanning ? 'Tutup kamera' : 'Pindai QR kamera'}
                            </button>
                        </div>

                        {cameraMessage && (
                            <p
                                role="status"
                                className="rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground"
                            >
                                {cameraMessage}
                            </p>
                        )}

                        <Form
                            action="/inspection"
                            method="post"
                            className="space-y-4 border-t border-dashed border-border pt-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <input type="hidden" name="trip" value={tripId} />

                                    <label className="block text-xs font-semibold">
                                        Input kode / token tiket manual
                                        <input
                                            className={`${field} font-mono`}
                                            name="token"
                                            value={token}
                                            onChange={(e) => setToken(e.target.value)}
                                            placeholder="UUID token tiket"
                                            required
                                        />
                                    </label>

                                    <Errors errors={errors} />

                                    <button disabled={processing || !tripId} className={`${primary} w-full gap-2`}>
                                        <CheckCircle2 aria-hidden="true" />
                                        {processing ? 'Memvalidasi…' : 'Validasi & catat check-in'}
                                    </button>
                                </>
                            )}
                        </Form>
                    </div>
                )}

                <div className="space-y-5">
                    {latestInspection && (
                        <div
                            className={`rounded-xl border p-4 sm:p-5 ${
                                latestInspection.outcome === 'OK'
                                    ? 'border-success/40 bg-success-container text-on-success-container'
                                    : latestInspection.outcome === 'CLOSED'
                                      ? 'border-warning/40 bg-warning-container text-on-warning-container'
                                      : 'border-destructive/40 bg-error-container text-on-error-container'
                            }`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/15 pb-3">
                                <p className="flex items-center gap-2 font-heading text-base font-bold">
                                    <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
                                    <span>
                                        {latestInspection.outcome === 'OK'
                                            ? 'Tiket Sah: Check-In Berhasil'
                                            : `Pemeriksaan Terakhir: ${outcomeLabels[latestInspection.outcome]?.label ?? latestInspection.outcome}`}
                                    </span>
                                </p>
                                <span className="font-mono text-xs tabular-nums">{latestInspection.created} WIB</span>
                            </div>
                            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs sm:text-sm">
                                <dt className="opacity-80">Referensi Token</dt>
                                <dd className="text-right font-mono font-semibold">{latestInspection.ticket_ref}…</dd>
                                <dt className="opacity-80">Perjalanan</dt>
                                <dd className="text-right font-semibold">
                                    #{latestInspection.trip} · {latestInspection.train}
                                </dd>
                                <dt className="opacity-80">Status Pemeriksaan</dt>
                                <dd className="text-right font-mono font-bold">{latestInspection.outcome}</dd>
                            </dl>
                        </div>
                    )}

                    <div className={`${panel} flex flex-col overflow-hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-6">
                            <div>
                                <h3 className="font-heading text-lg font-semibold">Riwayat Pemeriksaan Terakhir</h3>
                                <p className="text-xs text-muted-foreground">
                                    Maksimal 30 catatan terbaru milik petugas; token disimpan terpotong.
                                </p>
                            </div>
                            {!!inspections.length && (
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Cari ref / kereta…"
                                    aria-label="Cari riwayat pemeriksaan"
                                    className="min-h-11 rounded-md border border-input bg-card px-3 text-xs"
                                />
                            )}
                        </div>

                        {filteredInspections.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-muted text-muted-foreground">
                                        <tr>
                                            <th className="p-3 font-semibold">Waktu (WIB)</th>
                                            <th className="p-3 font-semibold">Perjalanan</th>
                                            <th className="p-3 font-semibold">Ref tiket</th>
                                            <th className="p-3 font-semibold">Hasil</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredInspections.map((item) => {
                                            const info = outcomeLabels[item.outcome] ?? {
                                                label: item.outcome,
                                                variant: 'warning' as const,
                                            };

                                            return (
                                                <tr key={item.id} className="border-t border-border">
                                                    <td className="whitespace-nowrap p-3 font-mono">{item.created}</td>
                                                    <td className="p-3">
                                                        #{item.trip} · {item.train}
                                                    </td>
                                                    <td className="p-3 font-mono">{item.ticket_ref}…</td>
                                                    <td className="p-3">
                                                        <Badge variant={info.variant}>{info.label}</Badge>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="p-6 text-center text-sm text-muted-foreground">
                                {inspections.length
                                    ? 'Tidak ada catatan pemeriksaan yang sesuai.'
                                    : 'Belum ada catatan pemeriksaan pada sesi ini.'}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

import { Form } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { Errors, field, panel, primary, secondary } from '@/components/RailShell';
import type { InspectionRecord, InspectorTrip } from './types';

type BarcodeDetectorResult = { rawValue: string };
type BarcodeDetectorInstance = {
    detect: (source: HTMLVideoElement) => Promise<BarcodeDetectorResult[]>;
};

export default function InspectorSection({
    trips,
    inspections,
}: {
    trips: InspectorTrip[];
    inspections: InspectionRecord[];
}) {
    const [tripId, setTripId] = useState(trips[0] ? String(trips[0].id) : '');
    const [token, setToken] = useState('');
    const [scanning, setScanning] = useState(false);
    const [cameraMessage, setCameraMessage] = useState('');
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
                            setCameraMessage('QR Code terdeteksi. Klik Check-in untuk memvalidasi di server.');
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

    return (
        <section className={`${panel} space-y-5 p-4 sm:p-5 print:hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-semibold">Validasi tiket</h2>
                    <p className="text-sm text-slate-600">
                        Pindai QR Code atau masukkan kode tiket manual. Keputusan check-in diverifikasi server.
                    </p>
                </div>

                <button
                    type="button"
                    className={secondary}
                    onClick={() => (scanning ? stopScanner() : void startScanner())}
                >
                    {scanning ? 'Tutup kamera' : 'Pindai QR kamera'}
                </button>
            </div>

            {cameraMessage && (
                <p role="status" className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    {cameraMessage}
                </p>
            )}

            {scanning && (
                <div className="overflow-hidden rounded-md border border-slate-300 bg-slate-950">
                    <video ref={videoRef} className="max-h-72 w-full object-cover" muted playsInline />
                </div>
            )}

            <Form action="/inspection" method="post" className="grid items-end gap-3 sm:grid-cols-[240px_1fr_auto]">
                {({ processing, errors }) => (
                    <>
                        {trips.length > 0 ? (
                            <label className="text-sm font-medium">
                                Perjalanan
                                <select
                                    className={field}
                                    name="trip"
                                    value={tripId}
                                    onChange={(e) => setTripId(e.target.value)}
                                    required
                                >
                                    {trips.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            #{t.id} · {t.train} ({t.origin}→{t.destination} · {t.departure})
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <label className="text-sm font-medium">
                                ID perjalanan
                                <input
                                    className={field}
                                    type="number"
                                    name="trip"
                                    min={1}
                                    value={tripId}
                                    onChange={(e) => setTripId(e.target.value)}
                                    required
                                />
                            </label>
                        )}

                        <label className="text-sm font-medium">
                            Kode tiket
                            <input
                                className={field}
                                name="token"
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="UUID token tiket"
                                required
                            />
                        </label>

                        <button disabled={processing} className={primary}>
                            {processing ? 'Memvalidasi…' : 'Check-in'}
                        </button>

                        <Errors errors={errors} />
                    </>
                )}
            </Form>

            {inspections.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                    <h3 className="mb-3 text-sm font-semibold">Riwayat pemeriksaan terakhir</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-2">Waktu (WIB)</th>
                                    <th className="p-2">Perjalanan</th>
                                    <th className="p-2">Ref tiket</th>
                                    <th className="p-2">Hasil</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inspections.map((item) => (
                                    <tr key={item.id} className="border-t border-slate-200">
                                        <td className="whitespace-nowrap p-2">{item.created}</td>
                                        <td className="p-2">
                                            #{item.trip} · {item.train}
                                        </td>
                                        <td className="p-2 font-mono">{item.ticket_ref}…</td>
                                        <td className="p-2 font-semibold">{item.outcome}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </section>
    );
}

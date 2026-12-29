export type SignalAspect = 'red' | 'amber' | 'green';

export type StoryStageId = 'station' | 'search' | 'seat' | 'payment' | 'boarding' | 'departure';

export type StoryStage = {
    id: StoryStageId;
    index: number;
    stepLabel: string;
    tab: string;
    title: string;
    caption: string;
    description: string;
    anchor: string;
    actionLabel: string;
    signal: SignalAspect;
    headlightsBright: boolean;
    camera: {
        pos: [number, number, number];
        look: [number, number, number];
        mobilePullback: number;
    };
    trainOffsetX: number;
};

export const STORY_STAGES: readonly StoryStage[] = [
    {
        id: 'station',
        index: 0,
        stepLabel: '01 / 06',
        tab: 'Stasiun',
        title: 'Stasiun Keberangkatan',
        caption: '1. Stasiun · Rangkaian The Nusantara Explorer Siap di Jalur 1',
        description:
            'Establishing shot peron stasiun heritage Indonesia dengan kanopi besi, papan Jalur 1, dan lokomotif siap berangkat.',
        anchor: '#pencarian',
        actionLabel: 'Mulai Cari Jadwal',
        signal: 'green',
        headlightsBright: true,
        camera: {
            pos: [-32.5, 4.0, 23.8],
            look: [-5.8, 2.55, 6.4],
            mobilePullback: 9,
        },
        trainOffsetX: 13.5,
    },
    {
        id: 'search',
        index: 1,
        stepLabel: '02 / 06',
        tab: 'Cari Jadwal',
        title: 'Pencarian Perjalanan',
        caption: '2. Cari Jadwal · Periksa Rute, Tarif, dan Ketersediaan Kursi',
        description: 'Kamera mendekati area papan keberangkatan dan peron utama untuk memilih jadwal antar kota.',
        anchor: '#jadwal',
        actionLabel: 'Lihat Daftar Jadwal',
        signal: 'amber',
        headlightsBright: true,
        camera: {
            pos: [-20.5, 3.1, 15.8],
            look: [-10.5, 2.4, 5.8],
            mobilePullback: 7,
        },
        trainOffsetX: 13.5,
    },
    {
        id: 'seat',
        index: 2,
        stepLabel: '03 / 06',
        tab: 'Pilih Kursi',
        title: 'Pemilihan Kereta & Kursi',
        caption: '3. Pilih Kursi · Denah 2D & Interior Gerbong 3D Tersinkron',
        description:
            'Kamera menyusuri rangkaian gerbong penumpang menuju interior kursi yang terhubung langsung ke inventori server.',
        anchor: '#kursi',
        actionLabel: 'Buka Pemilihan Kursi',
        signal: 'amber',
        headlightsBright: true,
        camera: {
            pos: [6.0, 3.4, 16.8],
            look: [8.0, 2.2, 8.8],
            mobilePullback: 7,
        },
        trainOffsetX: 13.5,
    },
    {
        id: 'payment',
        index: 3,
        stepLabel: '04 / 06',
        tab: 'Pembayaran',
        title: 'Reservasi & Pembayaran',
        caption: '4. Pembayaran Simulasi · Penguncian Kursi Berbatas Waktu Server',
        description:
            'Sinyal kuning bersiap sementara reservasi menahan kursi secara atomik hingga pembayaran simulasi dikonfirmasi.',
        anchor: '#reservasi',
        actionLabel: 'Kelola Reservasi',
        signal: 'amber',
        headlightsBright: true,
        camera: {
            pos: [-24.5, 3.0, 16.2],
            look: [-11.0, 2.1, 9.2],
            mobilePullback: 7,
        },
        trainOffsetX: 13.5,
    },
    {
        id: 'boarding',
        index: 4,
        stepLabel: '05 / 06',
        tab: 'Boarding',
        title: 'E-Ticket & Boarding',
        caption: '5. E-Ticket QR · Verifikasi Peron dan Sinyal Hijau',
        description:
            'E-ticket diterbitkan setelah pembayaran terverifikasi. Sinyal jalur beralih hijau menyambut keberangkatan.',
        anchor: '#tiket',
        actionLabel: 'Lihat E-Ticket Saya',
        signal: 'green',
        headlightsBright: true,
        camera: {
            pos: [-27.0, 3.8, 18.8],
            look: [-7.0, 2.4, 6.8],
            mobilePullback: 8,
        },
        trainOffsetX: 11.0,
    },
    {
        id: 'departure',
        index: 5,
        stepLabel: '06 / 06',
        tab: 'Berangkat',
        title: 'Keberangkatan Kereta',
        caption: '6. Keberangkatan · Rangkaian Melaju Meninggalkan Stasiun',
        description:
            'Kamera mengikuti lokomotif dan rangkaian gerbong melaju meninggalkan peron melintasi lanskap Nusantara.',
        anchor: '#visual-3d',
        actionLabel: 'Eksplorasi Visual 3D',
        signal: 'green',
        headlightsBright: true,
        camera: {
            pos: [-36.0, 6.4, 24.5],
            look: [-16.0, 2.4, 9.2],
            mobilePullback: 10,
        },
        trainOffsetX: -14.0,
    },
] as const;

function smoothstep(t: number) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
}

export function clampProgress(value: number) {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(1, value));
}

export function progressForStage(index: number) {
    const max = STORY_STAGES.length - 1;
    const safe = Math.max(0, Math.min(max, index));
    return max === 0 ? 0 : safe / max;
}

export function stageIndexFromProgress(progress: number) {
    const p = clampProgress(progress);
    const max = STORY_STAGES.length - 1;
    return Math.min(max, Math.round(p * max));
}

export function stageFromBookingContext({
    hasSelectedTrip,
    hasPendingBooking,
    hasConfirmedTicket,
    departing,
}: {
    hasSelectedTrip: boolean;
    hasPendingBooking: boolean;
    hasConfirmedTicket: boolean;
    departing?: boolean;
}): number {
    if (departing) return 5;
    if (hasConfirmedTicket) return 4;
    if (hasPendingBooking) return 3;
    if (hasSelectedTrip) return 2;
    return 0;
}

export function sampleStoryPose(progress: number, viewportWidth: number) {
    const p = clampProgress(progress);
    const max = STORY_STAGES.length - 1;
    const scaled = p * max;
    const i0 = Math.min(max, Math.floor(scaled));
    const i1 = Math.min(max, i0 + 1);
    const t = smoothstep(scaled - i0);

    const a = STORY_STAGES[i0];
    const b = STORY_STAGES[i1];
    const isMobile = viewportWidth > 0 && viewportWidth < 640;
    const pullback = isMobile ? lerp(a.camera.mobilePullback, b.camera.mobilePullback, t) : 0;

    if (isMobile && p < 0.08) {
        return {
            stage: STORY_STAGES[0],
            position: [-36.8, 4.25, 28.0] as [number, number, number],
            lookAt: [-9.2, 2.65, 7.6] as [number, number, number],
            trainOffsetX: a.trainOffsetX,
            signal: a.signal,
            headlightsBright: a.headlightsBright,
        };
    }

    return {
        stage: STORY_STAGES[stageIndexFromProgress(p)],
        position: [
            lerp(a.camera.pos[0], b.camera.pos[0], t),
            lerp(a.camera.pos[1], b.camera.pos[1], t) + pullback * 0.2,
            lerp(a.camera.pos[2], b.camera.pos[2], t) + pullback,
        ] as [number, number, number],
        lookAt: [
            lerp(a.camera.look[0], b.camera.look[0], t),
            lerp(a.camera.look[1], b.camera.look[1], t),
            lerp(a.camera.look[2], b.camera.look[2], t),
        ] as [number, number, number],
        trainOffsetX: lerp(a.trainOffsetX, b.trainOffsetX, t),
        signal: t >= 0.5 ? b.signal : a.signal,
        headlightsBright: t >= 0.5 ? b.headlightsBright : a.headlightsBright,
    };
}

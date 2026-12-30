import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Home,
    LayoutDashboard,
    LogOut,
    MapPinOff,
    QrCode,
    ServerCrash,
    ShieldAlert,
    Ticket,
} from 'lucide-react';

import { panel, primary, RailShell, secondary } from '@/components/RailShell';
import { Badge } from '@/components/ui/badge';

const catalog: Record<
    number,
    {
        tag: string;
        title: string;
        description: string;
        variant: 'destructive' | 'info' | 'warning';
        icon: typeof ShieldAlert;
    }
> = {
    403: {
        tag: 'HTTP 403 · AKSES DIBATASI',
        title: 'Halaman tidak tersedia untuk peran Anda',
        description:
            'Akun Anda tidak memiliki kewenangan untuk mengakses halaman atau tindakan ini. Kembali ke portal kerja Anda atau masuk dengan akun yang sesuai.',
        variant: 'destructive',
        icon: ShieldAlert,
    },
    404: {
        tag: 'HTTP 404 · TIDAK DITEMUKAN',
        title: 'Halaman tidak tersedia',
        description:
            'Tautan yang Anda tuju tidak ditemukan atau sudah dipindahkan. Anda dapat kembali mencari jadwal kereta atau membuka reservasi Anda.',
        variant: 'info',
        icon: MapPinOff,
    },
    409: {
        tag: 'HTTP 409 · KONFLIK STATUS',
        title: 'Status data sudah berubah',
        description:
            'Kursi, jadwal, atau status reservasi sudah berubah sebelum permintaan diproses. Muat ulang data terbaru sebelum mencoba kembali.',
        variant: 'warning',
        icon: AlertTriangle,
    },
    422: {
        tag: 'HTTP 422 · DATA TIDAK VALID',
        title: 'Informasi yang dikirim tidak valid',
        description: 'Periksa kembali parameter pencarian, pilihan kursi, atau data yang dimasukkan.',
        variant: 'warning',
        icon: AlertTriangle,
    },
    500: {
        tag: 'HTTP 500 · GANGGUAN SISTEM',
        title: 'Terjadi gangguan pada sistem',
        description: 'Permintaan tidak dapat diselesaikan saat ini. Silakan coba beberapa saat lagi.',
        variant: 'destructive',
        icon: ServerCrash,
    },
};

type SharedAuth = {
    signed?: boolean;
    admin?: boolean;
    operator?: boolean;
    inspector?: boolean;
    role?: string;
};

export default function Error({
    error,
}: {
    error: {
        status: number;
        message: string;
    };
}) {
    const auth = usePage<{ auth?: SharedAuth }>().props.auth;
    const signed = auth?.signed ?? false;
    const info = catalog[error.status] ?? {
        tag: `HTTP ${error.status}`,
        title: 'Permintaan tidak dapat diproses',
        description: 'Terjadi kendala saat memproses halaman ini. Silakan kembali ke beranda.',
        variant: 'warning' as const,
        icon: AlertTriangle,
    };
    const Icon = info.icon;

    const primaryAction = auth?.admin
        ? { href: '/admin', label: 'Kembali ke Dashboard Admin', icon: LayoutDashboard }
        : auth?.operator
          ? { href: '/admin/data', label: 'Kembali ke Portal Operator', icon: LayoutDashboard }
          : auth?.inspector
            ? { href: '/inspector', label: 'Kembali ke Portal Inspector', icon: QrCode }
            : { href: '/', label: 'Kembali ke Beranda', icon: Home };
    const PrimaryIcon = primaryAction.icon;

    return (
        <RailShell>
            <Head title={`Kesalahan ${error.status}`} />

            <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 sm:py-20">
                <section className={`${panel} space-y-6 p-6 text-center sm:p-8`}>
                    <div
                        aria-hidden="true"
                        className={`mx-auto flex size-14 items-center justify-center rounded-full ${
                            info.variant === 'destructive'
                                ? 'bg-error-container text-destructive'
                                : info.variant === 'warning'
                                  ? 'bg-warning-container text-warning'
                                  : 'bg-info-container text-info'
                        }`}
                    >
                        <Icon className="size-7" />
                    </div>

                    <div className="space-y-2">
                        <Badge variant={info.variant} className="font-mono">
                            {info.tag}
                        </Badge>
                        <h1 className="font-heading text-2xl font-bold tracking-tight">{info.title}</h1>
                        <p className="text-sm leading-6 text-muted-foreground">{info.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 border-t border-dashed border-border pt-5">
                        {error.status === 403 && signed ? (
                            <Form action="/logout" method="post">
                                {({ processing }) => (
                                    <button disabled={processing} className={`${secondary} gap-2`}>
                                        <LogOut aria-hidden="true" />
                                        <span>{processing ? 'Keluar…' : 'Keluar & Ganti Akun'}</span>
                                    </button>
                                )}
                            </Form>
                        ) : error.status === 403 ? (
                            <Link href="/login" className={`${secondary} gap-2`}>
                                <ArrowLeft aria-hidden="true" />
                                <span>Masuk Akun Lain</span>
                            </Link>
                        ) : (
                            <Link
                                href={signed ? '/#reservasi' : '/login?next=%2F%23reservasi'}
                                className={`${secondary} gap-2`}
                            >
                                <Ticket aria-hidden="true" />
                                <span>Tiket &amp; Reservasi Saya</span>
                            </Link>
                        )}
                        <Link href={primaryAction.href} className={`${primary} gap-2`}>
                            <PrimaryIcon aria-hidden="true" />
                            <span>{primaryAction.label}</span>
                        </Link>
                    </div>
                </section>
            </div>
        </RailShell>
    );
}

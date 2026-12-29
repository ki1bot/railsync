import { Form, Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, Home, LogOut, MapPinOff, ServerCrash, ShieldAlert, Ticket } from 'lucide-react';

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
            'Akun Anda tidak memiliki kewenangan untuk mengakses halaman atau tindakan ini. Periksa kembali peran akun Anda atau kembali ke beranda.',
        variant: 'destructive',
        icon: ShieldAlert,
    },
    404: {
        tag: 'HTTP 404 · TIDAK DITEMUKAN',
        title: 'Halaman tidak tersedia',
        description:
            'Tautan yang Anda tuju tidak ditemukan atau sudah dipindahkan. Anda dapat kembali mencari jadwal kereta atau melihat reservasi Anda.',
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

export default function Error({
    error,
}: {
    error: {
        status: number;
        message: string;
    };
}) {
    const signed = usePage<{ auth?: { signed?: boolean } }>().props.auth?.signed ?? false;
    const info = catalog[error.status] ?? {
        tag: `HTTP ${error.status}`,
        title: 'Permintaan tidak dapat diproses',
        description: 'Terjadi kendala saat memproses halaman ini. Silakan kembali ke beranda.',
        variant: 'warning' as const,
        icon: AlertTriangle,
    };
    const Icon = info.icon;

    return (
        <RailShell>
            <Head title={`Kesalahan ${error.status}`} />

            <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 sm:py-20">
                <section className={`${panel} space-y-5 p-6 text-center sm:p-8`}>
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
                        <p className="text-sm text-muted-foreground">{info.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 border-t border-dashed border-border pt-5">
                        {error.status === 403 && signed ? (
                            <Form action="/logout" method="post">
                                {({ processing }) => (
                                    <button disabled={processing} className={`${secondary} gap-2`}>
                                        <LogOut aria-hidden="true" />
                                        {processing ? 'Keluar…' : 'Keluar & ganti akun'}
                                    </button>
                                )}
                            </Form>
                        ) : error.status === 403 ? (
                            <Link href="/login" className={secondary}>
                                Masuk akun lain
                            </Link>
                        ) : (
                            <Link href="/#reservasi" className={`${secondary} gap-2`}>
                                <Ticket aria-hidden="true" />
                                Reservasi saya
                            </Link>
                        )}
                        <Link href="/" className={`${primary} gap-2`}>
                            <Home aria-hidden="true" />
                            Kembali ke beranda
                        </Link>
                    </div>
                </section>
            </div>
        </RailShell>
    );
}

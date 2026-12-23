import { Head, Link } from '@inertiajs/react';
import { panel, primary, RailShell } from '@/components/RailShell';

const messages: Record<number, string> = {
    403: 'Anda tidak memiliki izin untuk membuka halaman ini.',
    404: 'Halaman atau data tidak ditemukan.',
    409: 'Status data sudah berubah. Periksa kembali jadwal atau reservasi Anda.',
    422: 'Informasi yang dikirim tidak valid. Periksa kembali data Anda.',
    500: 'Terjadi gangguan pada sistem. Silakan coba kembali.',
};

export default function Error({
    error,
}: {
    error: {
        status: number;
        message: string;
    };
}) {
    return (
        <RailShell>
            <Head title={`Kesalahan ${error.status}`} />

            <section className={`${panel} mx-4 my-12 max-w-xl p-6 sm:mx-auto sm:p-8`}>
                <p className="text-sm font-semibold text-slate-600">Kode {error.status}</p>

                <h1 className="my-3 text-2xl font-semibold">
                    {messages[error.status] ?? 'Permintaan tidak dapat diproses.'}
                </h1>

                <Link href="/" className={primary}>
                    Kembali ke perjalanan
                </Link>
            </section>
        </RailShell>
    );
}

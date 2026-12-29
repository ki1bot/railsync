const steps = ['Pilih jadwal', 'Pilih kursi', 'Pembayaran', 'E-ticket'];

export default function BookingSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
    return (
        <ol aria-label="Tahapan pemesanan" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {steps.map((label, index) => {
                const number = index + 1;
                const active = number === current;

                return (
                    <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
                        {index > 0 && (
                            <span aria-hidden="true" className="text-muted-foreground">
                                →
                            </span>
                        )}
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
                                active
                                    ? 'bg-accent text-primary'
                                    : number < current
                                      ? 'text-success'
                                      : 'text-muted-foreground'
                            }`}
                        >
                            <span className="font-mono tabular-nums">{number}</span>
                            {label}
                            {number < current && <span className="sr-only"> (selesai)</span>}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

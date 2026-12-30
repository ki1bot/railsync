import { Check } from 'lucide-react';

type StepDef = {
    number: 1 | 2 | 3 | 4;
    label: string;
    href: string;
};

const steps: StepDef[] = [
    { number: 1, label: 'Pilih Jadwal', href: '#jadwal' },
    { number: 2, label: 'Pilih Kursi', href: '#kursi' },
    { number: 3, label: 'Pembayaran', href: '#reservasi' },
    { number: 4, label: 'E-Ticket', href: '#tiket' },
];

export default function BookingSteps({
    current,
    hasTrip = false,
    signed = false,
}: {
    current: 1 | 2 | 3 | 4;
    hasTrip?: boolean;
    signed?: boolean;
}) {
    function isReachable(step: StepDef) {
        if (step.number === 1) return true;
        if (step.number === 2) return hasTrip;
        return signed;
    }

    return (
        <nav aria-label="Tahapan pemesanan">
            <ol className="flex flex-wrap items-center gap-2 text-xs">
                {steps.map((step, index) => {
                    const active = step.number === current;
                    const completed = step.number < current;
                    const reachable = isReachable(step);

                    const pillClasses = `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold transition-colors duration-100 ${
                        active
                            ? 'border-primary/35 bg-accent text-primary'
                            : completed
                              ? 'border-success/25 bg-success-container text-on-success-container hover:border-success/50'
                              : reachable
                                ? 'border-border bg-card text-foreground hover:border-primary hover:text-primary'
                                : 'border-transparent bg-muted text-muted-foreground'
                    }`;

                    const content = (
                        <>
                            {completed ? (
                                <Check aria-hidden="true" className="size-3.5 text-success" />
                            ) : (
                                <span className="font-mono tabular-nums">{step.number}</span>
                            )}
                            <span>{step.label}</span>
                            {completed && <span className="sr-only"> (selesai)</span>}
                        </>
                    );

                    return (
                        <li
                            key={step.label}
                            className="flex items-center gap-2"
                            aria-current={active ? 'step' : undefined}
                        >
                            {index > 0 && (
                                <span aria-hidden="true" className="hidden text-muted-foreground sm:inline">
                                    →
                                </span>
                            )}
                            {reachable ? (
                                <a href={step.href} className={pillClasses}>
                                    {content}
                                </a>
                            ) : (
                                <span className={pillClasses}>{content}</span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

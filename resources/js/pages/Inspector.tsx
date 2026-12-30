import { Head, usePage } from '@inertiajs/react';
import { History, QrCode } from 'lucide-react';
import { useState } from 'react';

import { OperationalShell } from '@/components/OperationalShell';
import { Errors, Notice } from '@/components/RailShell';
import InspectorSection from '@/components/booking/InspectorSection';
import type { InspectionRecord, InspectorTrip } from '@/components/booking/types';

export default function Inspector({ trips, inspections }: { trips: InspectorTrip[]; inspections: InspectionRecord[] }) {
    const page = usePage();
    const flash = page.flash as { notice?: string; error?: string } | undefined;
    const [activeView, setActiveViewState] = useState<'scanner' | 'history'>(() => {
        const q = page.url.split('?')[1]?.split('#')[0] ?? '';
        return new URLSearchParams(q).get('view') === 'history' ? 'history' : 'scanner';
    });

    function setActiveView(next: 'scanner' | 'history') {
        setActiveViewState(next);
        const url = next === 'scanner' ? '/inspector' : '/inspector?view=history';
        window.history.replaceState(window.history.state, '', url);
    }

    const navItems = [
        {
            id: 'scanner',
            label: 'Pemindai Check-In',
            icon: <QrCode aria-hidden="true" />,
            active: activeView === 'scanner',
            onClick: () => setActiveView('scanner'),
        },
        {
            id: 'history',
            label: 'Riwayat Boarding',
            icon: <History aria-hidden="true" />,
            badge: inspections.length,
            active: activeView === 'history',
            onClick: () => setActiveView('history'),
        },
    ];

    return (
        <OperationalShell
            role="INSPECTOR"
            layout="topbar"
            navItems={navItems}
            subtitle="Validasi QR Code e-ticket penumpang dan pencatatan check-in peron."
        >
            <Head title="Portal Pemeriksaan Tiket (Inspector)" />

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
                {flash?.error && <Errors errors={{ error: flash.error }} />}
                <Notice value={flash?.notice} />

                <InspectorSection trips={trips} inspections={inspections} view={activeView} />
            </div>
        </OperationalShell>
    );
}

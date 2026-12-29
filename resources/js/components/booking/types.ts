import type { Seat } from '@/components/railway/seat-layout';

export type Station = {
    code: string;
    name: string;
    active?: boolean;
};

export type Trip = {
    id: number;
    train: string;
    origin: string;
    destination: string;
    departure: string;
    arrival: string;
    fare: number;
    free: number;
};

export type Booking = {
    id: string;
    train: string;
    origin: string;
    destination: string;
    status: string;
    total: number;
    deadline: string;
    deadline_unix: number;
    can_cancel: boolean;
    refund: number;
    estimated_refund?: number;
    payment_reference: string;
    payment_method?: string;
    paid_at: string;
};

export type PaymentEvent = {
    id: number;
    reservation: string;
    method: string;
    outcome: string;
    amount: number;
    reason: string;
    created: string;
};

export type Ticket = {
    token: string;
    trip: number;
    train: string;
    origin: string;
    destination: string;
    departure: string;
    arrival: string;
    passenger: string;
    seat: string;
    status: string;
};

export type InspectorTrip = {
    id: number;
    train: string;
    origin: string;
    destination: string;
    departure: string;
};

export type InspectionRecord = {
    id: number;
    trip: number;
    train: string;
    ticket_ref: string;
    outcome: string;
    created: string;
};

export type Filters = {
    origin: string;
    destination: string;
    date: string;
    count: number;
};

export const paymentMethods: Record<string, string> = {
    VIRTUAL_ACCOUNT: 'Virtual Account (Simulasi)',
    EWALLET: 'E-Wallet (Simulasi)',
    BANK_TRANSFER: 'Transfer Bank (Simulasi)',
    QRIS: 'QRIS (Simulasi)',
};

export const statuses: Record<string, string> = {
    AVAILABLE: 'Tersedia',
    HELD: 'Ditahan',
    BOOKED: 'Terisi',
    UNAVAILABLE: 'Tidak tersedia',
    PENDING_PAYMENT: 'Menunggu pembayaran',
    CONFIRMED: 'Terkonfirmasi',
    EXPIRED: 'Kedaluwarsa',
    CANCELLED: 'Dibatalkan',
    ISSUED: 'Tiket aktif',
    CHECKED_IN: 'Sudah check-in',
    SUCCEEDED: 'Berhasil',
    FAILED: 'Gagal',
};

export const seatColors: Record<Seat['status'], string> = {
    AVAILABLE: 'border-input bg-card text-primary hover:border-primary hover:bg-accent',
    HELD: 'border-warning bg-warning-container text-warning',
    BOOKED: 'border-border bg-surface-container text-muted-foreground',
    UNAVAILABLE: 'border-destructive bg-error-container text-destructive',
};

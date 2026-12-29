export type Seat = {
    label: string;
    status: 'AVAILABLE' | 'HELD' | 'BOOKED' | 'UNAVAILABLE';
};

export function seatLayout(seats: Seat[]) {
    const standard = seats.every((seat) => /^\d+[A-D]$/.test(seat.label));
    const rows = [...new Set(seats.map((seat) => seat.label.slice(0, -1)))].sort((a, b) => Number(a) - Number(b));
    const rowCount = standard ? rows.length : Math.ceil(seats.length / 4);

    return {
        length: Math.max(4, rowCount * 1.3 + 2),
        seats: seats.map((seat, index) => {
            const column = standard ? 'ABCD'.indexOf(seat.label.slice(-1)) : index % 4;
            const row = standard ? rows.indexOf(seat.label.slice(0, -1)) : Math.floor(index / 4);
            return {
                ...seat,
                position: [[-1.65, -0.75, 0.75, 1.65][column], 0.6, (row - (rowCount - 1) / 2) * 1.3] as [
                    number,
                    number,
                    number,
                ],
            };
        }),
    };
}

export function canSelectSeat(seat: Seat, selected: string[], count: number, disabled: boolean) {
    return !disabled && seat.status === 'AVAILABLE' && (selected.includes(seat.label) || selected.length < count);
}

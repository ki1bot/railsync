import assert from 'node:assert/strict';
import test from 'node:test';

import { canSelectSeat, seatLayout } from '../resources/js/components/railway/seat-layout.ts';

test('layout preserves inventory, gaps and statuses from the backend', () => {
    const seats = [
        { label: '02D', status: 'BOOKED' },
        { label: '01A', status: 'AVAILABLE' },
        { label: '01C', status: 'HELD' },
    ];
    const result = seatLayout(seats);
    assert.deepEqual(
        result.seats.map(({ label, status }) => ({ label, status })),
        seats,
    );
    assert.equal(result.seats.length, 3);
    assert.ok(result.seats[1].position[0] < 0);
    assert.ok(result.seats[2].position[0] > 0);
    assert.ok(result.seats[0].position[2] > result.seats[1].position[2]);
});

test('nonstandard labels and empty inventory remain intact', () => {
    assert.deepEqual(seatLayout([]).seats, []);
    const labels = ['VIP-1', 'A-10', 'Wheelchair'];
    const result = seatLayout(labels.map((label) => ({ label, status: 'UNAVAILABLE' })));
    assert.deepEqual(
        result.seats.map((seat) => seat.label),
        labels,
    );
    assert.ok(result.seats.every((seat) => seat.position.every(Number.isFinite)));
});

test('selection guards apply equally to 2D and 3D interactions', () => {
    const available = { label: '01A', status: 'AVAILABLE' };
    assert.equal(canSelectSeat(available, [], 1, false), true);
    assert.equal(canSelectSeat(available, [], 1, true), false);
    assert.equal(canSelectSeat(available, ['01B'], 1, false), false);
    assert.equal(canSelectSeat(available, ['01A'], 1, false), true);
    for (const status of ['HELD', 'BOOKED', 'UNAVAILABLE']) {
        assert.equal(canSelectSeat({ ...available, status }, ['01A'], 1, false), false);
    }
});

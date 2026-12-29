import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(
    process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'
);
const base = process.env.RAILSYNC_TEST_URL;
assert.equal(base, 'http://localhost:8001', 'Use the isolated test application on port 8001');
const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
const failures = [];
const output = process.env.RAILSYNC_TEST_OUTPUT || '/tmp/railsync-browser';
await mkdir(output, { recursive: true });

try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.on('pageerror', (error) => failures.push(error.message));
    await page.addInitScript(() => {
        window.railDrawCalls = 0;
        for (const name of ['drawElements', 'drawArrays']) {
            const original = Reflect.get(WebGL2RenderingContext.prototype, name);
            WebGL2RenderingContext.prototype[name] = function (...args) {
                window.railDrawCalls += 1;
                return Reflect.apply(original, this, args);
            };
        }
    });
    await page.goto(base);
    await page.getByRole('button', { name: 'Cari jadwal', exact: true }).waitFor();
    await page.locator('figure').first().scrollIntoViewIfNeeded();
    await page.locator('canvas').waitFor();
    await page.getByRole('button', { name: 'Jeda animasi', exact: true }).click();
    await page.waitForTimeout(100);
    const frozen = await page.locator('canvas').screenshot();
    await page.waitForTimeout(300);
    assert.deepEqual(await page.locator('canvas').screenshot(), frozen);
    await page.getByRole('button', { name: 'Lanjutkan animasi', exact: true }).click();
    await page.waitForTimeout(4500);
    assert.notDeepEqual(await page.locator('canvas').screenshot(), frozen);
    await page.screenshot({ path: `${output}/landing.png`, fullPage: true });
    const draws = await page.evaluate(() => window.railDrawCalls);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.railDrawCalls), draws);
    assert.ok(draws > 0);
    console.log('PASS landing: actual WebGL canvas and usable search');

    await page.goto(`${base}/register`);
    await page.getByLabel('Nama lengkap').fill('RailSync Browser Test');
    const email = `railway-${Date.now()}@example.test`;
    await page.getByLabel('Email', { exact: true }).fill(email);
    const password = `RailSync-${crypto.randomUUID()}!`;
    await page.getByLabel('Kata sandi baru', { exact: true }).fill(password);
    await page.getByLabel('Ulangi kata sandi').fill(password);
    await page.getByRole('button', { name: 'Daftar akun', exact: true }).click();
    await page.getByRole('link', { name: 'Akun', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Perjalanan', exact: true }).click();
    await page.getByRole('link', { name: 'Pilih kereta', exact: true }).first().click();
    await page.getByRole('button', { name: 'Interior 3D', exact: true }).click();
    await page.locator('#kursi canvas').waitFor();
    assert.equal(await page.getByRole('button', { name: /^Kursi 3D / }).count(), 32);
    const first3d = page.getByRole('button', { name: 'Kursi 3D 01A: Tersedia', exact: true });
    await first3d.focus();
    await first3d.press('Enter');
    assert.equal(
        await page.getByRole('button', { name: 'Kursi 01A: dipilih', exact: true }).getAttribute('aria-pressed'),
        'true',
    );
    assert.equal(await page.getByRole('button', { name: 'Kursi 3D 01B: Tersedia', exact: true }).isDisabled(), true);
    await page.getByLabel('Nama penumpang · 01A').fill('Synthetic Passenger');
    await page.getByRole('button', { name: 'Denah 2D', exact: true }).click();
    assert.equal(await page.getByLabel('Nama penumpang · 01A').inputValue(), 'Synthetic Passenger');
    await page.getByRole('button', { name: 'Interior 3D', exact: true }).click();
    await page.locator('#kursi canvas').waitFor();
    await page.getByRole('button', { name: 'Perbesar', exact: true }).click();
    await page.getByRole('button', { name: 'Perkecil', exact: true }).click();
    await page.getByRole('button', { name: 'Reset kamera', exact: true }).click();
    await page.locator('#kursi').screenshot({ path: `${output}/seats.png` });
    console.log('PASS shared selection, passenger state, limit and camera controls');

    await page.getByRole('button', { name: 'Pesan kursi', exact: true }).click();
    await page.getByRole('button', { name: 'Bayar simulasi', exact: true }).waitFor();
    assert.equal(await page.getByText('Pembayaran terkonfirmasi. E-ticket tersedia di bawah.').count(), 0);
    await page.getByRole('button', { name: 'Bayar simulasi', exact: true }).click();
    await page.getByText('Pembayaran terkonfirmasi. E-ticket tersedia di bawah.').waitFor();
    await page.getByText(/Penumpang: Synthetic Passenger/).waitFor();
    await page.getByRole('button', { name: 'Cetak tiket', exact: true }).waitFor();
    await page.locator('#reservasi').screenshot({ path: `${output}/payment.png` });
    console.log('PASS reservation, server-confirmed payment, departure and e-ticket');

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Batalkan reservasi', exact: true }).click();
    await page.getByText(/Refund simulasi:/).waitFor();
    console.log('PASS cancellation and refund');

    const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    mobile.on('pageerror', (error) => failures.push(error.message));
    await mobile.goto(base);
    await mobile.locator('figure').first().scrollIntoViewIfNeeded();
    await mobile.locator('canvas').waitFor();
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await mobile.screenshot({ path: `${output}/mobile.png`, fullPage: true });
    await mobile.getByRole('link', { name: 'Pilih kereta', exact: true }).first().click();
    await mobile.getByRole('button', { name: 'Interior 3D', exact: true }).click();
    await mobile.locator('#kursi canvas').waitFor();
    assert.equal(await mobile.getByRole('button', { name: 'Kursi 3D 01A: Tersedia', exact: true }).isDisabled(), true);
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    console.log('PASS mobile, reduced motion and guest selection guard');
    for (const width of [320, 768]) {
        await mobile.setViewportSize({ width, height: 900 });
        assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    }

    const fallback = await page.context().newPage();
    await fallback.addInitScript(() => {
        const original = Reflect.get(HTMLCanvasElement.prototype, 'getContext');
        HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
            if (kind === 'webgl2' || kind === 'webgl') return null;
            return Reflect.apply(original, this, [kind, ...options]);
        };
    });
    await fallback.goto(base);
    await fallback.getByRole('link', { name: 'Pilih kereta', exact: true }).first().click();
    await fallback.getByRole('button', { name: 'Interior 3D', exact: true }).click();
    await fallback.getByRole('button', { name: 'Kursi 01A: Tersedia', exact: true }).waitFor();
    await fallback.getByRole('button', { name: 'Kursi 01A: Tersedia', exact: true }).click();
    await fallback.getByLabel('Nama penumpang · 01A').fill('Fallback Passenger');
    assert.equal(await fallback.getByRole('button', { name: 'Pesan kursi', exact: true }).isEnabled(), true);
    assert.equal(await fallback.locator('canvas').count(), 0);
    await fallback.locator('#kursi').screenshot({ path: `${output}/fallback.png` });
    console.log('PASS WebGL unavailable: HTML search and seat map survive');

    await mobile.locator('#kursi canvas').evaluate((canvas) => {
        canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
    });
    await mobile.locator('#kursi').getByRole('status').filter({ hasText: 'Visual 3D tidak aktif' }).waitFor();
    await mobile.getByRole('button', { name: 'Kursi 01A: Tersedia', exact: true }).waitFor();
    console.log('PASS context loss leaves HTML seat map available');

    for (const role of ['ADMIN', 'OPERATOR', 'INSPECTOR']) {
        execFileSync(
            'docker',
            [
                'compose',
                'exec',
                '-T',
                'postgres',
                'sh',
                '-c',
                'psql -U "$POSTGRES_USER" -d railsync_3d_test_20261228 -v ON_ERROR_STOP=1',
            ],
            {
                input: `insert into rail_staff(user_id,role) select id,'${role}' from users where email='${email}' on conflict(user_id) do update set role=excluded.role;`,
                stdio: ['pipe', 'pipe', 'pipe'],
            },
        );
        if (role === 'ADMIN') {
            assert.equal((await page.goto(`${base}/admin`)).status(), 200);
            await page.getByRole('heading', { name: 'Operasional', exact: true }).waitFor();
            await page.screenshot({ path: `${output}/admin.png`, fullPage: true });
        }
        if (role !== 'INSPECTOR') {
            assert.equal((await page.goto(`${base}/admin/data`)).status(), 200);
            assert.equal(await page.locator('canvas').count(), 0);
        } else {
            await page.goto(base);
            await page.getByRole('heading', { name: 'Validasi tiket', exact: true }).waitFor();
        }
    }
    await page.goto(`${base}/account`);
    await page.getByRole('heading', { name: 'Profil saya', exact: true }).waitFor();
    const guest = await browser.newPage();
    for (const path of ['/login', '/register', '/forgot-password', '/reset-password/synthetic-token']) {
        assert.equal((await guest.goto(`${base}${path}`)).status(), 200);
        assert.equal(await guest.locator('h1').count(), 1);
        assert.equal(await guest.locator('canvas').count(), 0);
    }
    console.log('PASS authentication pages, profile, admin, operational data and inspector interface');

    assert.deepEqual(failures, []);
    console.log('PASS no unexpected JavaScript errors');
} finally {
    await browser.close();
}

# RailSync

RailSync merupakan aplikasi website simulasi pemesanan
dan reservasi tiket kereta api yang dikembangkan menggunakan
Laravel Go, React, TypeScript, Inertia.js, dan PostgreSQL.

Project ini berfokus pada pengelolaan reservasi, inventori
kursi, konsistensi transaksi, serta pengembangan aplikasi
full-stack yang dapat diuji dan dipelihara.

## Features

- Landing stasiun dan kereta prosedural Three.js dengan animasi kedatangan.
- Discovery berdasarkan data perjalanan backend dan visualisasi ilustratif.
- Pemilihan kursi 2D/3D tersinkron, orbit, zoom, reset dan keyboard controls.
- Animasi keberangkatan setelah pembayaran dikonfirmasi backend.
- Lazy loading, reduced motion, demand rendering dan fallback tanpa WebGL.

- Authentication dan user profile.
- Train schedule search.
- Interactive seat selection.
- Passenger information.
- Reservation management.
- Reservation expiration.
- Simulated payment.
- E-ticket dan QR Code.
- Manual ticket check-in.
- Cancellation dan basic refund.
- Administrator dashboard.
- Station management.
- Schedule management.
- Staff role management.
- Reservation audit log.

Project masih dalam tahap pengembangan.

Master data kereta yang lebih lengkap, payment failure,
QR camera scanner, dan pengujian concurrency masih perlu
diselesaikan.

## Technology Stack

### Backend

- Go 1.27.
- Laravel Go 0.3.0.
- PostgreSQL 18.
- Redis 8.

### Frontend

- React 19.
- TypeScript 5.9.
- Inertia.js 3.
- Tailwind CSS 4.
- shadcn/ui.
- Base UI.
- Vite+.

### Development

- Docker.
- Docker Compose.
- npm.
- Air.
- Mailpit.

## Requirements

Untuk menjalankan melalui Docker:

- Docker Engine atau Docker Desktop.
- Docker Compose.
- Koneksi internet untuk mengambil dependency dan image.

Untuk menjalankan toolchain langsung pada host:

- Go 1.27.
- Node.js yang kompatibel dengan package.json.
- npm.
- PostgreSQL.
- Redis.

## Development Setup

Jalankan perintah dari root project.

### 1. Environment

Apabila file .env belum tersedia:

```bash
cp -n .env.example .env
```

Sesuaikan konfigurasi database dan password pada .env.

PostgreSQL credentials harus sesuai antara POSTGRES_USER,
POSTGRES_PASSWORD, dan DATABASE_URL.

Gunakan hostname postgres untuk koneksi dari container.

Pastikan APP_KEY sudah diatur sebelum menggunakan
authentication berbasis session.

### 2. Start Containers

```bash
docker compose up -d --build
```

Periksa container:

```bash
docker compose ps
```

Periksa application log:

```bash
docker compose logs --tail=100 app
```

### 3. Application Commands

Periksa command yang tersedia pada framework:

```bash
docker compose exec app go run . list
```

Untuk initial setup, periksa dan jalankan command
pembuatan application key apabila tersedia pada versi
framework terpasang.

Jangan mengganti APP_KEY pada aplikasi yang sudah
digunakan tanpa mempertimbangkan session dan data
terenkripsi yang bergantung pada key tersebut.

### 4. Database Migration

Pastikan DATABASE_URL menunjuk ke database development
yang benar.

```bash
docker compose exec app go run . migrate
```

Jangan menjalankan migration destruktif pada database
yang telah memiliki data.

### 5. Demo Data

Project memiliki seeder bernama rail-demo.

Periksa bantuan command seeder untuk menentukan opsi
pemilihan seeder pada versi Laravel Go yang digunakan.

```bash
docker compose exec app go run . db:seed --help
```

Jalankan seeder rail-demo pada database development
apabila data perjalanan simulasi belum tersedia.

Jangan menggunakan seeder untuk mereset data transaksi.

### 6. Application Access

| Service                  | URL atau port            |
| ------------------------ | ------------------------ |
| Application              | http://localhost:8000    |
| Vite                     | http://localhost:5173    |
| Health endpoint          | http://localhost:8000/up |
| Mailpit UI               | http://localhost:8025    |
| PostgreSQL host port     | 5433                     |
| PostgreSQL internal port | 5432                     |
| Redis internal port      | 6379                     |

Mailpit hanya menerima email aplikasi apabila mailer
dikonfigurasi agar menggunakan service tersebut.

MAIL_MAILER pada konfigurasi contoh menggunakan log.

## Docker Services

| Service   | Responsibility              |
| --------- | --------------------------- |
| app       | Laravel Go application      |
| vite      | Frontend development server |
| worker    | Queue processing            |
| scheduler | Scheduled tasks             |
| postgres  | Primary database            |
| redis     | Cache dan queue             |
| mailpit   | Local mail testing          |

## Development Commands

Application logs:

```bash
docker compose logs -f app
```

Vite logs:

```bash
docker compose logs -f vite
```

Queue logs:

```bash
docker compose logs -f worker
```

Scheduler logs:

```bash
docker compose logs -f scheduler
```

Restart application:

```bash
docker compose restart app
```

Stop containers tanpa menghapus named volume:

```bash
docker compose down
```

Jangan menambahkan opsi -v kecuali memang bermaksud
menghapus persistent volume dan telah memiliki backup.

## Code Quality

TypeScript:

```bash
docker compose exec app npm run types:check
```

Lint dan code quality:

```bash
docker compose exec app npm run check
```

Frontend build:

```bash
docker compose exec app npm run build
```

SSR build jika dibutuhkan:

```bash
docker compose exec app npm run build:ssr
```

Go vet:

```bash
docker compose exec app go vet ./...
```

## Testing

Test source tersedia pada tests/feature.

Test menggunakan Laravel Go RefreshDatabase.

Sebelum menjalankan Go test, siapkan database testing
yang terpisah dari database development.

Pastikan environment testing menggunakan database yang
boleh dibersihkan dan tidak menyimpan transaksi penting.

Perintah pengujian setelah environment test terverifikasi:

```bash
go test ./...
```

Menjalankan test menggunakan database development dapat
menimbulkan risiko perubahan atau reset data.

Pemeriksaan tambahan:

- Authentication dan authorization.
- Reservation consistency.
- Concurrent request.
- Duplicate payment.
- Duplicate check-in.
- Database persistence.
- Security dan responsive interface.

## Project Documentation

EXPERIENCE_3D.md menjelaskan requirement 3D-01 sampai 3D-10, scene architecture,
aset prosedural, rendering strategy dan acceptance criteria. Hasil pengujian
tanggal 28 Desember 2026 tercatat pada TASKS.md.

Unit test frontend tanpa dependency tambahan, dari root project:

```bash
docker compose exec -T app node --test tests/seat-layout.test.mjs
```

Test browser tersedia pada tests/railway-browser.mjs. Test hanya menerima
RAILSYNC_TEST_URL=http://localhost:8001 dan menggunakan database terpisah
railsync_3d_test_20261228 untuk fixture role sintetis. Jangan arahkan instance
port 8001 ke database development. Siapkan instance terisolasi dengan migration
dan rail-demo seeder, serta production build yang sama dengan source terbaru.
Playwright tidak ditambahkan ke dependency aplikasi; runner dapat menggunakan
instalasi Playwright lokal melalui PLAYWRIGHT_MODULE dan executable Chromium
melalui CHROMIUM_PATH. RAILSYNC_TEST_OUTPUT menentukan direktori screenshot.

```bash
RAILSYNC_TEST_URL=http://localhost:8001 node tests/railway-browser.mjs
```

Jika Playwright belum tersedia pada module resolution, tetapkan PLAYWRIGHT_MODULE
ke path absolut index.mjs dari instalasi Playwright yang digunakan untuk testing.
Test membuat akun dan transaksi sintetis, membatalkan transaksi uji, dan mengubah
role akun uji untuk membaca halaman operasional. Database uji tidak dihapus oleh runner.

| File            | Description              |
| --------------- | ------------------------ |
| AGENTS.md       | Development guidelines   |
| CLAUDE.md       | Claude Code instructions |
| PRD.md          | Product requirements     |
| TECH_STACK.md   | Technology specification |
| ARCHITECTURE.md | System architecture      |
| DATABASE.md     | Database design          |
| API.md          | Application contract     |
| DESIGN.md       | UI/UX design             |
| TASKS.md        | Development backlog      |

Dokumentasi perencanaan disimpan untuk penggunaan lokal.

## Project Structure

```text
bootstrap/     Application bootstrap
commands/      Console command dan scheduler
database/      Migration, schema, factory, dan seeder
events/        Application events
handlers/      HTTP request handlers
jobs/          Background jobs
listeners/     Event listeners
models/        Application models
resources/     Frontend dan application views
routes/        Web dan API routes
services/      Application services
storage/       Runtime storage
tests/         Automated tests
```

## Project Limitations

RailSync merupakan project simulasi untuk pembelajaran
dan portofolio.

Pembayaran tidak menggunakan uang sungguhan.

Data jadwal dan tiket bukan data perjalanan resmi.

Aplikasi tidak terhubung dengan infrastruktur operator
kereta api.

## Author

Rifqi Susanto

## License

Lihat LICENSE.md untuk ketentuan lisensi project.

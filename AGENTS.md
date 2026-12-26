# RailSync — Development Guidelines

## Project Overview

RailSync merupakan aplikasi website simulasi pemesanan dan reservasi tiket kereta api yang dikembangkan oleh Rifqi Susanto.

Pengembangan berfokus pada konsistensi transaksi, pengelolaan kursi, keamanan akses pengguna, dan kemudahan penggunaan aplikasi.

## Documentation

Baca dokumen berikut sebelum melakukan perubahan pada project:

- PRD.md: kebutuhan dan ruang lingkup produk.
- TECH_STACK.md: teknologi dan dependency.
- ARCHITECTURE.md: arsitektur dan tanggung jawab komponen.
- DATABASE.md: struktur database dan aturan transaksi.
- API.md: kontrak komunikasi aplikasi.
- DESIGN.md: rancangan antarmuka pengguna.
- TASKS.md: pekerjaan, prioritas, dan progres.
- README.md: panduan menjalankan aplikasi.

PRD.md merupakan acuan kebutuhan produk. Source code, migration, konfigurasi, dan hasil pengujian merupakan acuan kondisi implementasi aktual.

Jika ditemukan perbedaan antara rancangan dan implementasi, jelaskan perbedaan tersebut sebelum melakukan perubahan.

## Technology

Pertahankan teknologi yang digunakan:

- Go dan Laravel Go.
- React dan TypeScript.
- Inertia.js.
- Tailwind CSS dan shadcn/ui.
- PostgreSQL.
- Redis.
- Docker Compose.
- npm dan Vite+.

Jangan menggunakan Laravel PHP, menambahkan backend terpisah, atau mengganti arsitektur tanpa persetujuan pemilik project.

Periksa dokumentasi Laravel Go sesuai versi yang digunakan. Jangan mengasumsikan API Laravel PHP tersedia pada Laravel Go.

## Development Rules

1. Periksa struktur project dan kondisi source code sebelum mengerjakan fitur.
2. Kerjakan kebutuhan MVP terlebih dahulu.
3. Pertahankan fungsi yang sudah berjalan.
4. Hindari duplikasi business logic.
5. Gunakan solusi yang sederhana dan sesuai kebutuhan.
6. Jangan menambahkan dependency tanpa alasan teknis.
7. Jangan menggunakan mock sebagai pengganti implementasi transaksi.
8. Jangan menyimpan credential atau secret dalam source code.
9. Pertahankan kompatibilitas kontrak aplikasi yang sudah digunakan.
10. Jangan menambahkan komentar source code yang tidak diperlukan.
11. Lakukan perubahan secara bertahap dan terukur.

## Database and Transactions

PostgreSQL merupakan sumber utama kebenaran data reservasi.

Operasi reservasi, pembayaran, pembatalan, refund, dan check-in harus menjaga integritas transaksi.

Pastikan implementasi:

- Mencegah double booking dan overselling.
- Mencegah pembayaran dan penerbitan tiket duplikat.
- Mencegah check-in ganda.
- Memvalidasi kepemilikan reservasi.
- Menggunakan database transaction dan locking yang sesuai.
- Memvalidasi expiration berdasarkan waktu server.
- Menjaga histori transaksi ketika master data berubah.

Redis tidak boleh menjadi satu-satunya mekanisme pengamanan inventori kursi.

Gunakan migration baru untuk perubahan database yang sudah memiliki data.

Jangan menghapus tabel, mereset database, atau menghapus persistent volume tanpa persetujuan.

## Security

- Validasi seluruh input pada backend.
- Periksa authentication, role, dan permission pada setiap operasi yang dilindungi.
- Jangan mempercayai nominal pembayaran atau status transaksi dari frontend.
- Lindungi session, password, token tiket, dan data penumpang.
- Gunakan data sintetis untuk pengujian dan demonstrasi.

## Testing

Jalankan pengujian yang relevan setelah perubahan.

Pemeriksaan utama:

- Go test dan Go vet.
- TypeScript type checking.
- Vite+ check.
- Frontend production build.
- Database integration testing.
- Authorization dan concurrency testing.

Gunakan database testing yang terpisah.

Jangan menyatakan fitur selesai hanya karena halaman berhasil ditampilkan atau container berhasil dijalankan.

## Workflow

1. Analisis kebutuhan dan kondisi implementasi.
2. Tentukan perubahan serta acceptance criteria.
3. Implementasikan satu pekerjaan yang dapat diuji.
4. Jalankan pemeriksaan dan pengujian.
5. Perbaiki regression.
6. Perbarui TASKS.md berdasarkan hasil aktual.
7. Laporkan pekerjaan yang sudah selesai dan yang masih tertunda.

## Project Restrictions

Dilarang melakukan commit, push, membuat branch, pull request,
issue, atau deployment tanpa persetujuan pemilik project.

Dokumen perencanaan digunakan secara lokal dan tidak dimaksudkan
untuk dipublikasikan.

Jika source code hanya diberikan sebagai referensi, seluruh
aktivitas terhadap source tersebut harus bersifat read-only.

Jangan mengklaim hasil pengujian yang belum dilakukan.

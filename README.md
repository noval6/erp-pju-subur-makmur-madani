# Subur Makmur Madani — Web ERP Kontraktor PJU (PWA-Ready)

Aplikasi Web ERP responsif (Laptop & HP) untuk kontraktor pemasangan Penerangan Jalan Umum (PJU) klien pemerintah.

## Fitur Utama
- **Dashboard Portfolio & Laba Rugi Real-Time**: Saldo Kas Proyek Bersih (*exclude Prive*), Sisa Kasbon Mandor aktif, Estimasi Laba Bersih, grafik interaktif *Budget vs Aktual / Kontrak vs Laba*, serta indikator kesehatan budget (Hijau / Kuning / Merah).
- **Mode Terang & Gelap (Light / Dark Mode)** dengan micro-animations.
- **Master Proyek & RAB**: Kalkulasi otomatis potongan biaya konsultan pajak 1% dari nilai kontrak, serta tabel RAB dengan edit *inline* Qty Aktual Terpasang dan deteksi otomatis kerja tambah/kurang.
- **Dompet Virtual & Arus Kas**: Pemisahan kategori `Proyek`, `Operasional Kantor`, dan `Pribadi (Prive)` + toggle Rekonsiliasi Bank + **Form Input Massal bergaya Spreadsheet** (Desktop).
- **Kasbon & Laporan Mandor**: Cairkan kasbon (otomatis kurangi kas proyek), input cepat nota lapangan (otomatis potong utang mandor & masuk beban modal proyek), dan pengembalian sisa kasbon.
- **Gudang Material PJU & Cetak Surat Jalan**: Kelola stok tiang/lampu/kabel/angkur, mutasi `Masuk Supplier`, `Keluar ke Proyek`, `Pinjam Antar Proyek` (pindah beban modal otomatis Proyek A → Proyek B), `Retur`, serta halaman cetak Surat Jalan siap print/PDF.

## Tech Stack
- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Lucide Icons, Geist Font
- **Database**: Prisma ORM (SQLite untuk lokal, siap migrasi ke Supabase PostgreSQL)

## Menjalankan Secara Lokal
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```
Buka `http://localhost:3000`.

## Migrasi ke Supabase (PostgreSQL) & Deploy ke Vercel
1. Ubah `provider = "sqlite"` menjadi `provider = "postgresql"` di `prisma/schema.prisma`.
2. Set environment variable `DATABASE_URL` ke connection string Supabase PostgreSQL Anda.
3. Jalankan `npx prisma db push` (dan opsional `npm run db:seed`).
4. Hubungkan repositori GitHub ini ke Vercel dan tambahkan `DATABASE_URL` di Project Environment Variables.

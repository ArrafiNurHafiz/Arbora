# Matriks uji lokal

## Aktivitas dan obrolan sekolah · FR-020

- Dua putaran setelah penyesuaian beban gambar: ESLint, TypeScript, 134 uji unit, build produksi dan 26 uji Chromium (`life`, `eye`, `school`, `missions`, `explore`) lulus per putaran. Dua inti CPU, satu worker.
- Setelah penyesuaian posisi penanda terakhir: dua putaran ESLint, TypeScript, 134 uji unit, build dan 10 uji antarmuka terkait lulus. Desktop 1440 × 900 dan ponsel emulasi 390 × 844. Uji `life` memeriksa gerak kanvas setelah giliran bicara berganti, tombol E, sentuhan, Escape, dialog EN/ID, kuis, pembacaan angka zona, lalu lintas dan pejalan kaki SVG, jeda, perubahan bahasa, pengurangan gerak serta malam. Tombol percakapan tidak menutupi skala.
- Pratinjau lokal HD: aktivitas dijeda, obrolan dengan Rani dan Bima menunjukkan 90,6% kantin pada 12.00, aktivitas dilanjutkan di SVG. Burung pada peta misi bergerak, lalu berhenti saat **Diam**. Tidak ada error konsol atau halaman pada alur ini. [Tangkapan layar](chat-hd.png). Belum diuji di perangkat fisik.
- React Doctor luring: 64 peringatan, tanpa skor numerik. Impeccable `detect` menghasilkan `[]`. Tidak ada klaim skor audit atau FPS perangkat nyata.

## Living City · FR-014–019 dan regresi

Dua putaran terakhir, 2 inti CPU, satu worker, Chromium desktop 1440 × 900 dan emulasi sentuh 390 × 844. WebGL perangkat lunak dan fallback SVG. Bukan pengukuran FPS pada ponsel fisik.

| Perintah | Putaran 1 | Putaran 2 |
|---|---:|---:|
| `npm run lint` | lulus | lulus |
| `npm run typecheck` | lulus | lulus |
| `npm test -- --maxWorkers=1` | 119/119 | 119/119 |
| `npm run build` | lulus | lulus |
| `npm run e2e -- --reporter=line` | 34/34 | 34/34 |

- `seasons.spec.ts`: seri Juni, beda hasil Desember, jam bebas, 12 sampel, unduh JSON, penerapan, undo, bahasa dan pemulihan.
- `ecosystem.spec.ts` dan `eye.spec.ts`: batas kredit dan ruang, ganti jenis, muat ulang, kebun di kampus, kamera siswa, gerakan papan ketik, sentuhan dan keluar dari kamera tanpa mengubah skor. `school.spec.ts` mencakup pemulihan resolusi setelah orbit.
- `missions.spec.ts` dan `explore.spec.ts`: dua perjalanan hingga tahap 10, skor, penghargaan dan pemutaran ulang; perbandingan gedung saja, navigasi atlas dan perpindahan tampilan. Unit mencakup kelanjutan simpanan enam tahap.
- `editor.spec.ts` dan `field.spec.ts`: penolakan berkas palsu, PNG dan JPEG sintetis, kalibrasi dua titik lewat peta dan input keyboard, jalur 3 m, penolakan batang di jalur, lokasi UTC+00:00, pengamatan 25% terhadap 0% simulasi gedung, konfirmasi dan undo, muat ulang tanpa gambar. Tidak ada permintaan non-GET pada alur lapangan. PDF contoh satu halaman A4 pada kedua ukuran.
- React Doctor seluruh proyek secara luring: 111 berkas, 0 error, 59 peringatan (39 performa, 12 pemeliharaan, 8 potensi bug). Skor 90–100 tidak dapat dinyatakan tanpa skor numerik. Impeccable `detect` menghasilkan `[]`. Empat pemeriksaan diagram Archify lulus. Bundel WebGL asinkron melampaui peringatan ukuran 500 kB Vite.

## Five Trees to a Greener City · FR-009–013 dan regresi

Build produksi lokal, dua putaran berurutan tanpa retry, satu worker, dibatasi ke CPU 2–3 dengan `nice -n 12`. Chromium memakai WebGL perangkat lunak dan SVG. Ukuran 390 × 844 adalah emulasi dengan sentuhan, bukan ponsel fisik.

| Pemeriksaan | Putaran 1 | Putaran 2 |
|---|---:|---:|
| `npm run lint`, `npm run typecheck` | Lulus | Lulus |
| `npm test -- --maxWorkers=1` | 86/86 | 86/86 |
| `npm run build` | Lulus | Lulus |
| `npm run e2e -- --reporter=line` | 24/24 | 24/24 |

- `e2e/school.spec.ts` dan `e2e/missions.spec.ts`: alur sekolah dan enam misi biasa. Keterbacaan pilihan aktif diperiksa lewat tangkapan layar.
- `e2e/explore.spec.ts`: latihan, aktivasi suara, tur manual dan otomatis, Escape, pembanding SVG dan 3D (termasuk perbedaan piksel sebelum dan sesudah), profil tabebuya, JSON, muat ulang, enam tantangan, petunjuk, titik ditutup, pencapaian dan pemisahan progres. WebGL rute, pasar dan menara baru diperiksa di desktop. Kualitas suara tidak dinilai dengan pendengaran.
- `e2e/editor.spec.ts` : batas tidak valid, gedung, zona, titik baru lewat ketuk/klik, hapus, undo, pengaturan, persistensi, 969 kombinasi, JSON dan kembali ke skenario sekolah. `pdfinfo` dan `pdftotext` pada kedua layar: satu halaman A4, skor 43,3%, K2, K4 dan J2. [Contoh PDF](sketsa.pdf).
- Pemeriksaan terakhir React Doctor luring seluruh proyek: 82 berkas, 0 error, 47 peringatan, tanpa skor numerik. Impeccable `detect`: tidak ada temuan. Archify lulus validasi, pembuatan, pemeriksaan dan uji browser. Vite memperingatkan chunk 3D dinamis 972,52 kB (261,43 kB gzip).
- Bukti HD 2880 × 1800 diambil lewat UI dengan kepadatan piksel 2×, pengurangan gerak aktif. [Pembukaan](arbora-hd.png), [pembanding](shade-hd.png), [G2](g2-hd.png), [perjalanan biasa selesai](city-hd.png).

## Riwayat sebelum perluasan

Dua putaran berurutan pada build produksi, CPU 2–3, prioritas `nice 12`, satu worker pengujian. Browser Chromium Playwright lokal, WebGL perangkat lunak dan fallback SVG, bukan perangkat fisik.

| Lingkup | Bukti | Putaran 1 | Putaran 2 |
|---|---|---|---|
| Lint dan TypeScript strict | `npm run lint` dan `npm run typecheck` | lulus | lulus |
| Grid, matahari WIB, proyeksi, skor bobot, irisan, enumerasi, penyimpanan, menit-siswa, tanggal sampel, sel unik, pengganti satu pohon, jadwal figur dan kualitas grafis | `npm test -- --maxWorkers=1` | 52/52 | 52/52 |
| Kompilasi dan bundel | `npm run build` | lulus | lulus |
| Chromium 1440 × 900 dan 390 × 844 | `npm run e2e -- --reporter=line` | 12/12, 1,5 menit | 12/12, 1,5 menit |

Enam alur yang dijalankan per layar (`e2e/school.spec.ts`):

1. SVG tanpa WebGL: penyuntingan, undo, muat ulang, jam, tiga susunan, kerugian/kenaikan per zona, perubahan prioritas, kontribusi. PDF diperiksa di desktop.
2. Diorama WebGL: pembukaan, rekomendasi, detail, ekspor JSON, akses 2D/3D, fokus, reset kamera, ukuran tajuk.
3. Kunci, larangan, konflik anggaran, bobot nol, perubahan tanggal, pratinjau malam dan bahasa.

4. Dampak: kontribusi gedung dan pohon, tanggal dan ukuran tajuk pembanding tanpa perubahan susunan (tahun 1, 5, 7, 10), kontrol waktu, jeda, akhir pemutaran, pengembalian fokus dialog, bahasa. Alur SVG dan WebGL juga menguji fokus kehilangan teduh satu pohon.
5. Lokasi cadangan: J2 → J1, 13 pengganti valid, hasil awal dan manual tidak berubah. Uji K3 terkunci serta penggantian seri G2 → G3 saat istirahat. Cetak cadangan desktop diperiksa secara visual, dengan `pdfinfo` dan `pdftotext`: satu halaman A4, lima titik termasuk J1, skor 58,0%.
6. Uji mode hemat dan HD, resolusi saat dan setelah orbit, lima penanda, fokus kantin, kompas, skala, malam, persistensi kualitas, skor dan rekomendasi tidak berubah.

Pemeriksaan tambahan: naskah demo di Chromium WebGL dengan reduced motion, [sorotan G2 2880 × 1800](g2-hd.png), konsol dan keyboard. Empat PDF dari data nyata aplikasi diperiksa dengan `pdfinfo` dan `pdftotext`: [usulan Indonesia](usulan.pdf), masukan 1.000.000, malam, dan bobot nol tanpa pohon. Semuanya satu A4; dua pertama juga diperiksa secara visual. Perbandingan skor lintas tujuan dan tanggal dihitung ulang lewat modul mesin. React Doctor luring: 29 peringatan termasuk HTML Archify, tanpa skor. Vite memperingatkan ukuran modul 3D dinamis di atas 500 kB.

## FR-007–008 · perluasan kawasan · 28 Desember 2026

| Pemeriksaan | Putaran pertama | Putaran kedua |
|---|---:|---:|
| Regresi sekolah dan misi `npm run e2e -- --reporter=line` setelah perbaikan perpindahan WebGL | 16/16 (2,5 menit) | 16/16 (2,4 menit) |
| `npm run lint` dan `npm run typecheck` setelah perubahan kamera keyboard | Lulus | Lulus |
| `npm test -- --maxWorkers=1` | 61/61 | 61/61 |
| `npm run build` | Lulus | Lulus |
| `npm run e2e -- e2e/missions.spec.ts --reporter=line` termasuk zoom keyboard | 4/4 (57,0 detik) | 4/4 (57,8 detik) |

Pengujian serial pada dua inti, satu worker, Chromium desktop 1440 × 900 dan ponsel emulasi 390 × 844. Peta SVG tanpa WebGL: enam tahap, petunjuk bertingkat, anggaran, Enter, undo, muat ulang, perubahan jam dan bahasa, laporan JSON, kembali ke mode bebas, pengulangan. WebGL: masuk dari beranda, zoom, ekspansi, perubahan kamera, pilihan titik, peta gabungan, peralihan SVG lalu kembali ke WebGL, laporan kota serta navigasi kembali. Perubahan terakhir hanya menyentuh kamera keyboard misi dan tesnya; regresi 16 alur mendahului pemeriksaan terfokus tersebut.

Tur lokal terpisah di WebGL dengan pengurangan gerak dan kepadatan piksel 2×: bermain lewat 25 titik hingga 18/18 bintang, [hasil kota](city-hd.png), 36,09% dan 13.900 menit-orang tambahan setelah pembulatan. Satu sampel fungsi `solve` tanpa rendering: 0,85–32,32 ms per kawasan pada mesin pengembangan, bukan estimasi kinerja perangkat lain.

Pemeriksaan akhir React Doctor luring: 0 error, 33 peringatan, tanpa skor. Impeccable `detect` tidak menemukan pola pada `src`. Archify: validasi, pembuatan, pemeriksaan, browser dan provenance lulus untuk diagram konseptual. Vite memperingatkan modul 3D dinamis di atas 500 kB. Chromium perangkat lunak memperingatkan pembacaan bingkai saat tangkapan layar dan API `THREE.Clock` usang. Tidak diuji pada ponsel fisik atau di sekolah nyata.

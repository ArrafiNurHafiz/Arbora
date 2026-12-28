# ARBORA · 1.0.0

Aplikasi lokal dan demo berjalan. [Panduan](../README.md) · [Presentasi](../DEMO.md) · [Bukti uji](test_matrix.md) · [Regresi](error_log.md) · [Contoh cetak](usulan.pdf).

## Hosting Vercel

Atas permintaan hosting setelah FR-020, [demo publik](https://arbora-school.vercel.app/) menggunakan proyek `arbora-school`, rilis `deploy-38a949eaa8`. Hanya hasil build statis yang diunggah, tanpa push Git atau pengiriman ke Devpost. Untuk pemulihan, pilih deployment sebelumnya di Vercel setelah tersedia.

Verifikasi produksi: HTTP 200 tanpa login, 26 berkas identik dengan `dist/`. Chromium desktop dan emulasi ponsel menampilkan maket, hasil 8.568 kombinasi dengan skor 58,3%, dan penjelasan J2 tanpa galat konsol pada alur ini.

## Riwayat lokal sebelum hosting

Riwayat pengerjaan: inisialisasi workspace kosong dan perumusan skenario sintetis; mesin, pengujian dan peta SVG; perencana manual serta pencarian lengkap di worker; maket WebGL dan kontrol ponsel; ekspor, perbaikan sinkronisasi animasi dan tabel perbandingan; dua putaran pengujian lokal. Tidak ada publikasi atau push. Konfigurasi CI disiapkan, bukan bukti eksekusi pada layanan jarak jauh.

Status verifikasi internal **PARTIAL**. Pemeriksaan fungsional lokal lulus. Skor numerik React Doctor tidak tersedia tanpa pengiriman diagnostik eksternal, yang tidak diizinkan. Hasil simulasi bukan rekomendasi lapangan tanpa survei. Tidak ada basis data atau identitas siswa.

## Aktivitas dan obrolan · FR-020

Gerak lokal berkelanjutan menggantikan animasi satu kali. Percakapan berbasis pilihan di maket, sudut pandang siswa, dan peta sekolah SVG. Jam WIB dan skor tetap terpisah dari gerak. Catatan lama tentang berhenti otomatis saat diam berlaku untuk versi sebelumnya. [Bukti uji dan batasan](test_matrix.md) · [Contoh obrolan](chat-hd.png).

## Living City · FR-014–019

Kalender 12 sampel dan kebun campuran tersedia di Jelajahi. Kamera siswa tersedia pada sekolah 3D. Kedua perjalanan mendukung sepuluh tahap, pemulihan keputusan lama, evaluasi kota dan putar ulang. Editor menerima denah lokal dan mengeluarkan usulan beserta selisih pengamatan terhadap gedung saja. Gambar tidak masuk penyimpanan maupun laporan.

Dua putaran lint, TypeScript, 119 uji unit, build dan 34 skenario Chromium lulus per putaran. [Matriks](test_matrix.md) memisahkan bukti fungsional dari batas audit luring. Tidak ada video, unggahan, publikasi, push atau pengajuan lomba.

## Penyempurnaan presentasi · Mode B

FR-004–006: penjelasan dari menit-siswa hingga sorotan sel unik, uji tanggal dengan susunan tetap, pemutaran pratinjau, lembar tinjauan A4 dan pembaruan DEMO.md. [Verifikasi lokal](test_matrix.md).

Acuan [CrackleHacks](https://cracklehacks.devpost.com/) dan [peraturan](https://cracklehacks.devpost.com/rules): tema Plants. Perbandingan ukuran tajuk memperlihatkan mengapa bibit dan pohon dewasa memberi hasil berbeda. Uji pengganti satu titik menghubungkan simulasi dengan pemeriksaan lokasi sekolah. Tidak ada validasi dampak pada sekolah nyata. Hasil simulasi dan persentase tes lulus bukan estimasi peluang juara. Video ditunda atas permintaan pengguna; tidak ada publikasi atau pengiriman lomba.

## Grafis HD

Tiga agen pendamping membantu pada pohon, material sekolah dan figur siswa. Pencahayaan, gerak, kualitas adaptif, proyeksi penanda dan pengujian diintegrasikan secara lokal. [Maket HD](arbora-hd.png) dan [detail G2](g2-hd.png) berasal dari Chromium pada 2880 × 1800 piksel. Antialias WebGL aktif. Setelah animasi jam 07.00 berhenti, jumlah panggilan gambar yang diamati tetap 760 selama sampel satu detik. Ini bukan pengukuran FPS atau uji ponsel fisik.

Dua putaran lint, typecheck, 52 tes unit, build dan 12 tes Playwright lulus dengan satu pekerja uji dan dua inti CPU. React Doctor luring: 29 peringatan, skor tidak tersedia. Vite memperingatkan ukuran modul 3D. Pada tahap ini ekspansi masih berupa usulan.

## Ekspansi kawasan · 28 Desember 2026

FR-007–008 aktif lewat **Misi** (`/#missions`). Perjalanan tersimpan terpisah dari mode bebas. [Percobaan enam kawasan](../README.md#misi-dari-sekolah-ke-kota) menghasilkan 18 bintang. [Laporan kota HD](city-hd.png) diambil dari permainan lewat antarmuka, bukan dari progres yang disuntikkan. Lihat [matriks verifikasi](test_matrix.md) untuk rincian dan batas pengujian.

Status fungsional lokal **PASS**. Pemeriksaan internal lengkap **PARTIAL**: skor numerik React Doctor tidak tersedia secara luring. [Naskah presentasi](../DEMO.md) dan deskripsi untuk CrackleHacks diperbarui; tidak ada video, penerbitan, push atau pengiriman. Kelayakan tim dan orisinalitas dalam jendela lomba perlu diverifikasi oleh peserta.

## Five Trees to a Greener City · 28 Desember 2026

FR-009–013 aktif: aktivitas kota, tur dan suara opsional, pembanding geser, enam profil botani ilustratif, tutorial, tantangan, pencapaian dan editor SVG `/#editor`. Dua perjalanan terpisah dapat ditamatkan dengan 18 bintang. Usulan editor bisa diekspor sebagai JSON dan A4. Baca [cara mencoba](../README.md) dan [hasil pengujian](test_matrix.md).

**PASS fungsional lokal**: dua putaran lint, typecheck, 86 uji unit, build dan 24 alur Playwright per putaran. **PARTIAL untuk ambang internal:** React Doctor luring tidak memberi skor numerik. Tidak ada video, unggahan, publikasi, push atau pengiriman.

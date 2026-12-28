# ARBORA — Perencana pohon peneduh sekolah

[Live demo](https://arbora-school.vercel.app/) · [Two-minute walkthrough](DEMO.md)

**Five trees. Where would you plant them?** Uji penempatan sendiri, bandingkan dengan pencarian lengkap, lalu bawa peta usulan untuk survei. Semua denah dan jumlah siswa **bawaan bersifat sintetis**. Yogyakarta hanya titik referensi matahari. Tidak ada akun, basis data server, kunci API atau unggahan.

**For judges:** Run `npm ci && npm run dev` and open the printed local URL. Choose **Try the school demo → 15:00 → Find placement → Before & after → My plan**. Drag across the pick-up area. The gain comes at a cost to the canteen. Try **Missions → Challenges** to build a city under changing rules, or **Explore → Draw my school** to turn a measured sketch into a printable field proposal. No student identities are needed.

## Living City · tiga cara bereksperimen

[Bawah tajuk dari sudut pandang siswa](docs/student-hd.png) · [Kalender](docs/calendar-hd.png) · [Peta sepuluh kawasan](docs/city-hd.png) · [Putar ulang](docs/replay-hd.png) · [Contoh proposal survei sintetis A4](docs/field.pdf)

- **Jelajahi → Kalender teduh.** Pilih satu dari tiga susunan untuk memeriksa denah, bulan dan jam. Pencarian pertama memakai tanggal aktif; pencarian kedua menguji satu susunan tetap pada tanggal 21 setiap bulan dalam tahun yang sama. Gabungkan menit-siswa sebelum membagi, dengan jadwal, profil, batas, kunci dan larangan yang sama. Ini 12 sampel, bukan prakiraan setahun. Simpan kalender JSON atau terapkan pilihan ke rencana sekolah. Penerapan bisa diurungkan.
- **Jelajahi → Ekosistem.** Gunakan 27 kredit sebagai pengganti batas lima bibit. Trembesi 7, angsana 6, ketapang 5, mangga 4, tabebuya 3, pucuk merah 2. Jarak paling dekat adalah nilai terbesar antara 4 m dan jumlah dua radius model tahun ke-10. Angka ini aturan permainan, bukan harga, pertumbuhan riil atau rekomendasi jarak tanam. Jadwal, tanggal dan umur ilustrasi mengikuti sekolah, tetapi keputusan tersimpan terpisah (`arbora.ecosystem`). Pratinjau sekolah dan JSON memakai jenis masing-masing pohon.
- **Misi → Evolusi kota** setelah menamatkan sepuluh kawasan. Putar perjalanan atau seret penanda tahap, lalu bandingkan kondisi dengan pohon terhadap gedung saja pada tanggal, jadwal dan cakupan peta yang sama. Dampak penanaman tahap itu memakai pembanding berbeda: semua pohon terdahulu masih ada. Jangan menjumlahkan nilai lintas tahap.

**Percobaan kalender:** pakai contoh awal, ubah hanya tanggal simulasi menjadi 21 Desember 2026. Masing-masing pencarian menguji 8.568 susunan:

| Pilihan | Titik | 21 Desember | 12 sampel |
|---|---|---:|---:|
| Terbaik untuk 21 Desember | K1 K2 K3 K4 K5 | 12,15% | 28,15% |
| Terbaik lintas bulan | J2 J4 K1 K3 K5 | 11,46% | 33,68% |

Dalam contoh ini tambahan 5,53 poin pada 12 sampel mengorbankan 0,69 poin pada satu hari. Jika tanggal acuan dikembalikan ke 21 Juni, kedua pencarian memilih susunan sama.

**Kamera:** pada tampilan sekolah 3D, tekan **Student view**, pilih area, gunakan tombol layar atau panah, lalu Escape untuk kembali. Di kota 3D, gunakan tombol panah untuk mengorbit, Shift + panah untuk menggeser, dan +/− untuk memperbesar atau memperkecil tampilan. Tampilan SVG tetap tersedia tanpa WebGL.

## Menjalankan

Gunakan Node.js 24 LTS atau versi yang kompatibel dengan Vite 8 dan npm. Dari direktori proyek:

```sh
npm ci
npm run dev
```

Buka alamat lokal yang dicetak Vite. Modul Web Worker membutuhkan server HTTP, bukan membuka `index.html` melalui `file://`. Setelah memasang paket, aset, perhitungan dan font berjalan lokal. Untuk versi produksi:

```sh
npm run lint
npm run typecheck
npm test -- --maxWorkers=1
npm run build
npm run preview
```

Untuk alur browser, jalankan `npx playwright install chromium` sekali lalu `npm run e2e` setelah build. Playwright menjalankan preview sendiri di `127.0.0.1:4198`, memakai satu worker dan menulis gambar ke `test-results/`. Gunakan `npx playwright install --with-deps chromium` bila sistem Linux memerlukan pustaka tambahan. CI di `.github/workflows/ci.yml` memeriksa kode dan browser, tanpa deployment.

Hentikan proses `npm run preview` manual sebelum `npm run e2e` agar penguncian pratinjau Vite tidak berbenturan.

## Misi: dari sekolah ke kota

Buka **Missions / Misi** atau tambahkan `/#missions` pada alamat lokal. Berbeda dari contoh mode bebas, misi pertama dimulai dengan lahan kosong. Pilih jam untuk melihat jalur bayangan, ketuk lokasi atau gunakan daftar pada tombol jumlah bibit. Buka **Panduan lapangan** untuk melihat jadwal, ambang bintang dan asumsi. Setelah semua bibit terpakai, tekan **Periksa rencana**. Jika target lokal tercapai, buka kawasan berikutnya. Pohon dari kawasan sebelumnya tetap berada di peta. **Seluruh peta** memperlihatkan hasil gabungan.

Setiap area baru berukuran 60 × 48 m, dengan tiga zona dan 18 titik. Arah matahari, bangunan, ukuran tajuk, aktivitas dan anggaran berubah. Persentase target tidak harus naik: di pusat kota, tiga bibit harus mencapai skor dalam 0,06 poin dari nilai terbaik yang diuji. Satu bintang untuk sasaran lokal, satu bonus untuk kenaikan poin per pohon dari keadaan sebelum menanam, satu bonus untuk skor zona terendah. Bonus tidak wajib untuk maju.

Contoh yang bisa dimainkan ulang dari awal, satu pencarian lengkap **lokal** per tahap dengan pilihan sebelumnya tetap:

| Misi | Tanggal WIB | Titik yang ditanam | Diuji | Target | Hasil |
|---|---|---|---:|---:|---:|
| Sekolah | 21 Jun | J2 J4 K1 K3 K5 | 8.568 | 55% | 58,26% |
| Olahraga | 26 Jul | F2 F4 P4 T2 T4 | 8.568 | 32,9% | 33,65% |
| Rute sekolah | 21 Des | B4 C4 S2 S4 | 3.060 | 24,2% | 25,28% |
| Permukiman | 9 Mei | D4 R1 R2 R4 | 3.060 | 34,7% | 35,87% |
| Pasar | 25 Nov | A4 M4 M6 Q4 | 3.060 | 31,4% | 31,81% |
| Pusat kota | 11 Mei | V3 W2 W4 | 816 | 53,25% | 53,31% |
| Rumah sakit | 4 Jun | HP1 HP3 HP4 HP5 | 3.060 | 80% | 85,67% |
| Terminal bus | 16 Jun | TA3 TA5 TD2 TD4 | 3.060 | 45% | 51,04% |
| Industri | 23 Mei | IL2 IW1 IW4 | 286 | 54% | 56,05% |
| Metropolitan | 21 Jun | MP2 MP4 MT3 MT5 | 3.060 | 6% | 7,94% |

Hasil: 40 pohon, 30/30 bintang. **49,05%** dari waktu orang di 30 zona diperkirakan teduh pada 21 Juni 2026. Dibandingkan gedung saja, tambahan **34.857,89 menit-orang** untuk tiga observasi. Skor misi terakhir 7,94% mengukur bagian waktu yang masih terbuka sebelum empat pohon terakhir ditanam dan menjadi teduh berkat keempatnya. Seluruh area dihitung ulang dengan jadwal bersama tahap aktif, bukan rata-rata skor historis. Ini bukan optimasi global semua keputusan lintas misi. Tanggal adalah sampel terpisah tahun 2026, bukan kronologi. Setiap perluasan menambah dua tahun ukuran ilustratif pada pohon lama, hingga batas profil tahun ke-10.

**Perjalanan** menampilkan riwayat. Progres diperiksa saat dimuat dari `arbora.missions.v1` di `localStorage`, terpisah dari mode bebas. Di akhir, unduh catatan lapangan JSON sebelum memulai perjalanan baru. Pengulangan memerlukan konfirmasi.

### Tantangan dan pencapaian

**Misi → Tantangan** membuka perjalanan kedua. **Petunjuk → Lihat titik** memberi satu saran, bukan mengisi rencana. **Perjalanan → Pencapaian** menunjukkan target tambahan yang dapat dipertahankan saat mulai ulang. Mode biasa dan tantangan menyimpan keputusan secara terpisah (`arbora.missions.v1`, `arbora.challenges.v1`). `arbora.missions.mode` menandai mode terakhir.

Contoh yang dapat diulang dari perjalanan tantangan baru, tiga bintang per tahap:

| Kawasan | Keputusan yang diuji | Cara menilai |
|---|---|---|
| Sekolah | J1 J2 J4 K2 K4 | K3 ditutup karena perbaikan pipa. Skor memakai jadwal sekolah. |
| Olahraga | T1 T2 T3 T4 T5 | Naungi tribun untuk 150 penonton saat pertandingan pukul 15.30. |
| Rute sekolah | S1 S2 S3 S4 | Cari rentang teduh tanpa celah di jalur selebar 1 m pada tengah hari. Hasil: 16 dari 24 m. |
| Permukiman | R1 R2 R4 | Tiga bibit untuk area bermain, dibobot menurut waktu kunjungan. |
| Pasar | M4 Q1 Q3 Q5 | Q4 ditutup. Tingkatkan zona dengan skor terendah. |
| Pusat kota | V4 W2 W4 | Ada menara baru setinggi 19 m dan V3 ditutup. Naungi bagian waktu yang belum terlindungi gedung. |
| Rumah sakit | HP1 HP2 HP4 HP6 | Lindungi kedua waktu perpindahan pasien. |
| Terminal | TA3 TA5 TD1 TD3 | Nilai terendah dari antrean pada dua jam sibuk. |
| Industri | IL2 IW1 IW3 | Naikkan nilai terendah dari tiga area kerja. |
| Metropolitan | MC3 MC4 MP3 MT3 | Lindungi waktu terbuka di seluruh kota, dinilai pada jam terlemah. |

Hasil contoh: **39 pohon dan 30 bintang**. Angka tiap tahap memakai tujuan berbeda. Laporan akhir tantangan menghitung ulang seluruh kawasan dengan jadwal bersama 08.30, 12.00 dan 15.00 WIB. Populasi per slot mengikuti setiap kawasan. Jangan membandingkan skor tantangan dan biasa seolah kendala dan anggarannya sama.

## Cara memakai

1. Pilih **Try the school demo** atau **See recommendation**. EN/ID mengganti bahasa. Logo kembali ke pembukaan tanpa menghapus skenario. Jika sesi sebelumnya tersimpan, pilih **My plan → Restore example** untuk memulihkan parameter awal, lalu pilih 12:00 di garis waktu.
2. Ketuk pohon untuk memindahkan, mengunci atau menghapusnya. Gunakan **Planting sites** untuk pemilihan dengan Tab dan Enter serta pengecualian titik. Buka kunci sebelum menghapus. Menurunkan anggaran tidak menghapus pohon. **Undo** mengembalikan langkah skenario terakhir.
3. Di pengaturan ubah tanggal, anggaran 1–5, ukuran tajuk tahun 1–10, jumlah siswa atau durasi. Masukan angka 0–1.000.000; setidaknya satu bobot aktif harus positif. **All day** memakai tiga baris; **Break only** memakai 12:00 saja.
4. **Find placement** tidak menimpa rencana manual. **Compare** menampilkan selisih zona terhadap rencana manual pada jam pratinjau. Pilih baris untuk mengganti rencana tanpa menggerakkan kamera. Pilih ID rekomendasi atau **Why here?** untuk melihat perubahan jika satu pohon dilepas tanpa pengganti. Kontribusi ini tidak boleh dijumlahkan. Ganti tujuan lalu cari ulang untuk menilai kedua susunan menurut tujuan baru.
5. Geser diorama untuk orbit. Pilih nama zona untuk fokus, lalu pilih lagi atau gunakan reset. **2D** memakai SVG dan juga aktif otomatis jika WebGL 2 tidak tersedia. Grid menunjukkan cakupan terukur; bentuk tajuk, vegetasi dekoratif dan bayangan artistik 3D bukan acuan skor. **Export** menyediakan JSON lokal dan cetak A4.

6. **Putar jam sekolah** menjalankan pratinjau sampai 15.00 WIB dalam langkah 10 menit. Jika sudah pukul 15.00 atau di luar jam sekolah, pemutaran dimulai dari 07.00. Arah matahari dan bayangan memakai acuan utara geografis, bukan arah atas layar setelah kamera diputar. Pilih jam, buka dialog, atau jeda untuk berhenti.
7. **Lihat dampak** memisahkan menit-siswa teduh dari gedung dan tambahan pohon. Pilih **Tanggal** atau **Ukuran tajuk** untuk mengubah satu faktor tanpa mengubah lokasi, jadwal atau peta utama. Ukuran tahun 1, 5, 10 dan tahun aktif hanya ilustrasi. Di **Mengapa di sini?**, pilih lokasi dan jam untuk melihat sel jingga yang kehilangan teduh bila pohon tersebut dilepas. Grid pada peta selalu mengikuti jam pratinjau.
8. [Lembar survei A4](docs/usulan.pdf) menyertakan jadwal, koordinat dari sudut barat daya, kolom pemeriksaan akar, utilitas dan akses, serta ruang catatan. Pada ekspor JSON, `studentMinutes` memuat total, bagian teduh, bagian dari gedung, dan rincian tiap waktu aktif. Angka di JSON tidak dibulatkan seperti di layar.
9. Jika survei mendapati satu titik tidak bisa ditanami, pilih ID rekomendasi lalu **Jika … tidak tersedia**. Bandingkan peta awal dan cadangan, lalu cetak susunan yang sedang ditampilkan. Pencarian terpisah ini melarang titik tersebut, mempertahankan semua pohon lain, dan menghormati jarak serta larangan yang sudah ada. Titik terkunci tidak diganti. Rencana manual tetap utuh. Untuk mencari ulang secara menyeluruh, larang lokasi di daftar titik dan jalankan pencarian utama lagi.

Skenario manual, bahasa, jam dan status pembukaan tersimpan di `localStorage` pada kunci `arbora.school` versi 1 untuk origin aktif. Pembacaan memeriksa skema, ID, tanggal, nilai dan konflik. Data tidak valid kembali ke contoh. Riwayat undo dan hasil optimasi hanya di memori; cari ulang setelah muat ulang. Jangan masukkan identitas siswa.

### Latihan, pembanding dan tanaman

- **Jelajahi → Latihan satu pohon** membandingkan G3, K3 dan J3 pada tengah hari tanpa mengubah rencana. **Tur sekolah** menelusuri ketiga zona, lalu mengembalikan jam semula. Aktifkan **Suara alam** bila diinginkan; suara berhenti saat tab ditinggalkan.
- **Sebelum & sesudah** membandingkan dua keadaan pada jam dan skala yang sama. Geser pembatas dengan sentuhan, tetikus atau tombol panah. Setelah mencari, pilih **Rencana saya** di sebelah kiri agar perbandingannya dengan rekomendasi. **Lihat grid** membuka versi analitik.
- **Jelajahi → Ensiklopedia tanaman** menampilkan profil tahun 1, 5, 10. Menutup tanpa menerapkan tidak mengubah hasil. Menerapkan profil ke seluruh pohon sekolah memerlukan pencarian ulang. Sebagai contoh, pada barisan K1–K5 tanggal 21 Juni, tahun 10, profil tabebuya memberi 46,3% sepanjang hari. Angka tajuk hanyalah **skenario ilustratif**, bukan hasil pengukuran, prediksi tumbuh, atau dasar pemilihan spesies di lapangan. Misi dan editor tetap memakai profil generik.

### Gambar sekolah sendiri

Buka **Jelajahi → Gambar sekolah saya** atau `/#editor`. Editor SVG dimulai dengan salinan contoh, terpisah dari simulasi 3D. Ukur dari sudut barat daya; positif ke timur dan utara. Isi angka atau seret objek dan sudutnya. Opsi penskalaan ikut mengubah posisi dalam batas baru. Gunakan **Kosongkan gedung dan titik** bila ingin mulai dengan tiga zona saja.

- Batas persegi panjang 12–120 m per sisi; koordinat dalam kelipatan 0,5 m. Maksimal delapan gedung setinggi 1–30 m dan 24 kandidat. Ketiga zona berukuran minimal 1 m per sisi dan maksimal 400 m² per zona. Titik tidak boleh menyentuh zona atau gedung. Jarak minimum antarpohon terpilih 4 m.
- Gunakan denah datar berorientasi utara di atas. Pilih PNG atau JPEG lokal (maksimal 8 MiB, 16 juta piksel, 8.192 piksel per sisi), tandai dua titik dan masukkan jarak sebenarnya. Latar bukan hasil pengenalan otomatis: gambar sendiri gedung, tiga zona sasaran dan jalur. Berkas gambar tidak dikirim ke server.
- Atur lintang, bujur, offset UTC yang berlaku pada tanggal itu, 1–5 bibit, jumlah agregat 0–9.999 dan 0–180 menit per pengamatan. Tidak ada geolokasi otomatis. `arbora.sketch` mendukung sketsa awal v1 dan data lapangan v2. Hindari perangkat bersama dan denah sensitif; gunakan data agregat saja.
- Lewat keyboard, tekan Enter pada gambar kalibrasi atau peta jalur untuk menuju isian angka. Jalur boleh melewati zona, tetapi tidak boleh mengenai batang atau gedung. Gambar hanya di memori tab, tidak ikut JSON atau cetak. Buka kembali berkas yang sama setelah memuat ulang. Koordinat, skala dan pengamatan ikut tersimpan; periksa sebelum membagikan berkas.
- Catat persentase luas teduh yang diamati untuk zona dan jam yang sama. Selisih dalam poin persentase adalah pengamatan dikurangi simulasi **gedung saja**, bukan hasil usulan yang belum ditanam. Perbedaan dapat berasal dari denah, waktu, pohon yang tidak tergambar atau asumsi model.
- Tekan **Hitung usulan**, pilih jam, lalu simpan JSON atau cetak A4. Setelah perubahan atau muat ulang, hitung lagi. Gunakan peta sebagai daftar pemeriksaan di lapangan, bukan izin menanam.

[Contoh cetak dari editor](docs/sketsa.pdf): dari denah awal, ubah lebar sekolah menjadi 65 m tanpa penskalaan, tinggi B1 menjadi 10 m, lebar gerbang menjadi 23 m dan tambahkan titik (58, 6). Gunakan tiga bibit dan ubah durasi pukul 07.00 menjadi 10 menit. Hasilnya 969 susunan layak, usulan J2, K2 dan K4, skor 43,3%. Cetak saat pratinjau 15.00 WIB.

### Kualitas diorama

**Pengaturan → Kualitas 3D** tersedia bila WebGL 2 aktif. **Otomatis** mempertimbangkan layar, kepadatan piksel dan jumlah inti logis. **Resolusi tinggi** mempertajam detail tajuk, genteng dan bayangan untuk presentasi. **Hemat daya** menurunkan resolusi serta menonaktifkan animasi siswa dan angin. Saat kamera diputar, resolusi turun sementara bila perlu, lalu pulih setelah dilepas. Pilihan tersimpan terpisah di `arbora.graphics.v1`; perubahan kualitas saja tidak menghapus hasil pencarian.

**Kehidupan sekolah.** Biarkan jam di 12.00. Siswa tetap berjalan, bermain basket, dan bercakap-cakap. Amati mobil dan motor di belakang area jemput, atau buka misi untuk melihat bus dan trem di kawasan yang memiliki jalurnya. Jam aktivitas tetap berjalan ketika beralih antara peta 2D dan 3D. Gunakan **Jeda aktivitas** di alat peta atau **Diam** di misi untuk berhenti. Tombol putar di garis waktu hanya mengubah jam simulasi matahari.

**Ngobrol.** Ketuk pasangan siswa di peta 2D, penanda percakapan di maket 3D, atau tombol **Ngobrol**. Di **Sudut pandang siswa**, pilih area lalu ketuk balon ucapan atau tekan **E**. Sapa teman, tanyakan keteduhan atau jawab kuis. Jawaban memakai fraksi area yang teduh pada jam dan susunan pohon yang sedang terlihat, bukan skor sepanjang hari. Tekan Escape sekali untuk menutup percakapan, sekali lagi untuk kembali ke maket.

Tokoh dan dialog merupakan ilustrasi fiktif lokal, bukan obrolan daring. Banyaknya figur mengikuti pengamatan terdekat, bukan jumlah orang sebenarnya. Aktivitas sekolah tidak muncul saat malam atau ketika semua jumlah siswa pada pengamatan terdekat nol. Gerakan otomatis dijeda saat tab disembunyikan, saat perbandingan terbuka, serta dalam mode hemat daya atau pengurangan gerak. Ngobrol tetap tersedia saat gerak dijeda. Figur, bentuk daun dan bayangan artistik tidak mengubah skor.

## Percobaan yang bisa diulang

21 Juni 2026 WIB, tahun ilustrasi 10 (radius 3,5 m, tinggi pusat 5 m), lima pohon, jarak minimum 4 m, tanpa kunci/larangan. Observasi masing-masing 30 menit; urutan gerbang, kantin, jemput: 07:00 `[60,20,20]`, 12:00 `[20,60,20]`, 15:00 `[20,20,60]`. Hasil eksekusi `frameAt`, `optimize` dan `evaluate`:

| Susunan | Sepanjang hari | Istirahat saja |
|---|---:|---:|
| Tanpa pohon baru | 25,4340% | 0,0000% |
| K1 K2 K3 K4 K5 | 48,2639% | 54,3750% |
| J2 J4 K1 K3 K5 | 58,2639% | 58,5417% |
| G2 K1 K2 K4 K6 | 50,6597% | 58,6458% |

Setiap pencarian standar menguji 8.568 kombinasi valid. Kenaikan sepanjang hari terhadap barisan awal **+10,0 poin persentase**. Pada tujuan istirahat saja, mengganti usulan sepanjang hari memberi **+0,1042 poin persentase** pada bobot baru. Saat 12:00, gerbang naik dari 0 ke 27,6042%, kantin dari 79,1667 ke 88,5417%, area jemput turun dari 55,2083 ke 0%. Melepas G2 dari rekomendasi istirahat menurunkan skor menjadi 53,1250%. Tampilan membulatkan setelah perhitungan. Lihat [DEMO.md](DEMO.md) untuk presentasi.

Dari total 9.000 menit-siswa, perkiraan waktu teduh berubah dari 4.343,75 menjadi 5.243,75 menit-siswa. Kenaikan 900 terdiri atas 0 pada 07.00, 125 pada 12.00 dan 775 pada 15.00. Jika titik usulan sepanjang hari **tidak dipindah** dan hanya tanggal yang diubah, skor pada 21 Maret, 21 September, dan 21 Desember 2026 masing-masing 30,3%, 31,6%, dan 11,5%. Tanggal ini sampel pembanding, bukan nilai rata-rata setahun atau hasil optimasi terpisah.

Pada 21 Juni 2026 dengan usulan sepanjang hari yang sama, ukuran tajuk ilustratif tahun 1, 5 dan 10 menghasilkan skor **27,83%, 40,76% dan 58,26%**. Ini membedakan kebutuhan naungan saat penanaman dari skenario tajuk dewasa. Jika **J2** tidak tersedia pada skenario dewasa, pilihan terbaik dari 13 pengganti dengan empat pohon tetap adalah **J1** (20 m timur, 41 m utara). Skornya **58,02%** atau turun 0,24 poin persentase. Nilai tersebut tidak membuktikan kelayakan tanam di lapangan.

## Model dan batas

- Satuan meter, timur `e` dan utara `n` positif. Persegi panjang dimulai dari barat daya. Three.js memakai `(e, tinggi, -n)`; SVG membalik sumbu utara. Lokasi referensi `−7.80, 110.37`, Asia/Jakarta. Waktu dibuat dengan offset `+07:00`. **SunCalc 2.1.4** mengembalikan derajat, azimut searah jarum jam dari utara. Konversi ke radian sebelum trigonometri. Versi 1 memiliki konvensi berbeda.
- Di tanah datar, pusat bayangan cakram horizontal opak bergeser `(-H sin A / tan h, -H cos A / tan h)` dengan radius tetap. Untuk matahari nyaris sejajar tanah penyebut dibatasi minimal `10⁻⁶` agar proyeksi tetap berhingga. Elevasi `h ≤ 0` tidak dinilai. Gedung memakai convex hull empat sudut dasar dan proyeksi empat sudut atap. Interseksi diukur hanya pada pusat sel zona.
- Zona 24 × 4 m = 384 sel 0,5 × 0,5 m. OR bitset gedung dan pohon sebelum popcount, sehingga tumpang tindih dihitung sekali. Luas ≈ `jumlah pusat teduh × 0,25 m²`. Fraksi `f = pusat teduh / semua pusat`. Untuk `w = siswa × menit`, skor = `100 × Σ(w × f) / Σw` pada observasi aktif. Ini estimasi porsi **waktu siswa** yang teduh dengan sebaran merata dan durasi representatif, bukan persentase siswa unik.
- Worker menguji seluruh kombinasi tepat k dengan kunci, larangan dan jarak minimum inklusif. Seri diputus dengan urutan ID leksikografis. Hasil hanya terbaik di antara titik yang diuji untuk skenario tersebut, bukan model AI. Mask bergantung pada tanggal, waktu dan tajuk, bukan jumlah siswa. Pratinjau terpisah dari skor. Perubahan skenario membatalkan hasil lama.
- Interpolasi linear `(tahun, radius, tinggi pusat)` antara `(1,0.8,1.8)`, `(5,2.0,3.6)`, `(10,3.5,5.0)`. Bukan prediksi biologis, data spesies, temperatur, kesehatan, karbon atau jaminan tumbuh. Satu hari bukan representasi tahunan. Jarak 4 m hanya asumsi. Periksa utilitas bawah tanah, akar, akses dan kondisi tapak bersama tenaga setempat.

## Struktur dan modifikasi

- `src/editor/`: validasi dan perubahan sketsa, editor SVG, Worker dan proposal. `src/plants/`: profil tajuk, ilustrasi dan sumber botani. `src/ui/FieldLab.tsx`: latihan dan pembanding. `src/missions/challenges.ts`: aturan perjalanan kedua. Regresi: `e2e/editor.spec.ts` dan `e2e/explore.spec.ts`.

- `src/engine/model.ts`: konfigurasi `campus`, `initial` dan tipe. Ubah koordinat, kandidat, zona, gedung, acuan matahari atau jadwal di sini. Pertahankan ID unik berawalan zona dan kandidat di luar jalur; sesuaikan daftar awal. Bila mengganti sekolah, naikkan versi penyimpanan di `src/ui/state.ts`, perbarui label dan validasi, ilustrasi dan uji acuan.
- `src/engine/geometry.ts`: profil, posisi, proyeksi dan mask. `score.ts`: metrik dan enumerasi. `alternatives.ts`: penggantian satu pohon. `impact.ts`: menit-siswa, sampel tanggal, dan mask sel unik satu pohon. `search.worker.ts`: pesan pencarian. Berkas `*.test.ts` menguji geometri, kendala, dampak dan penyimpanan.
- `src/maps/`: `SchoolMap` untuk SVG dan cetak, `Scene` untuk kamera dan grid, `Daylight` untuk pencahayaan, `quality` untuk resolusi, `Trees` untuk tajuk dan cabang, `SchoolLife` dan `schoolSchedule` untuk figur, `CampusArt` dan `Details` untuk maket prosedural. Ilustrasi dibuat khusus denah ini. Perubahan jumlah/ukuran zona memerlukan penyesuaian kapasitas grid, validasi, komposisi, jalur siswa dan framing; jam istirahat dikonfigurasi di `score.ts` dan penjelasan `Results.tsx`.
- `src/ui/`: kontrol, skenario, perbandingan, dialog dan ekspor; `src/style.css` untuk responsivitas dan `src/ui/print.css` untuk cetak. `e2e/school.spec.ts` untuk Chromium. `docs/arsitektur/arsitektur.html` dapat dibuka lokal untuk meninjau modul.

- `src/missions/`: `districts.ts` dan `challenges.ts` untuk sepuluh kawasan di dua mode, `world.ts` untuk penggabungan, `assessment.ts` dan `solve.worker.ts` untuk perhitungan, `progress.ts` untuk aturan dan pemulihan. `Campaign.tsx`, `Journal.tsx`, `WorldMap.tsx`, `WorldScene.tsx` dan `Evolution.tsx` menampilkan perjalanan; `records.ts` mengekspor hasil. Pertahankan tiga zona per area, enam kandidat per zona, urutan slot yang sama, ID unik lintas area, koordinat global dan jarak legal. Perbarui ilustrasi, ambang bintang, versi simpanan dan pengujian bila data diganti.
- `src/engine/seasons.ts`, `seasons.worker.ts` dan `src/ui/Calendar.tsx`: pencarian lintas tanggal. `src/plants/mixed.ts`: anggaran dan profil per pohon. `src/editor/field.ts` dan `image.ts`: data survei, skala dan latar lokal.

Pada pembaruan Living City, lima agen pendamping AI membantu pengerjaan kawasan, visual kota, kamera dan lingkungan sekolah, ekosistem, serta editor lapangan. Kalender, pemutaran ulang, integrasi dan pengujian dikerjakan dengan bantuan AI juga. Semua angka contoh berasal dari simulasi sintetis, bukan survei pengguna.

## CrackleHacks · bahan presentasi

**Project name:** ARBORA — Five Trees to a Greener City

**Description:** Where should a school plant five seedlings? Plant trees on a model campus and follow the sun from the morning gate to afternoon pick-up. ARBORA checks all 8,568 five-site layouts against a synthetic timetable. In the example, moving two trees adds 900 shaded student-minutes. Try twelve sample dates, mix six plant types, then build a city across ten connected districts. Bring a scaled plan to school and compare the model with measured shade. The map estimates shade, not temperature or guaranteed tree survival.

[Baca tema dan penilaian](https://cracklehacks.devpost.com/) serta [peraturan resmi](https://cracklehacks.devpost.com/rules). Empat aspek berbobot sama: kreativitas (perluasan dari lima pohon), implementasi teknis (grid dan pencarian yang dapat diulang), dampak dan relevansi **Plants** (waktu teduh serta ukuran tajuk), desain dan presentasi (diorama, SVG dan panduan dua bahasa). Lihat [naskah bahasa Inggris](DEMO.md), [sekolah](docs/arbora-hd.png), [alasan memilih G2](docs/g2-hd.png) dan [laporan kota](docs/city-hd.png).

Sebelum mengirim: periksa kelayakan tiap anggota, jangka waktu pengerjaan, orisinalitas dan atribusi. Siapkan tautan kode sumber yang dapat diakses juri, nama, deskripsi, daftar teknologi dan gambar. Video demonstrasi 2–3 menit ditunda. Tidak ada publikasi atau pengiriman otomatis. Jangan mengklaim pengukuran lapangan atau kontribusi yang tidak dilakukan.

## Kredit

React, TypeScript, Vite, [Three.js r188](https://threejs.org/docs/), React Three Fiber, Drei, [SunCalc](https://github.com/mourner/suncalc), GSAP dan `@gsap/react`. Ikon Lucide, font DM Sans via Fontsource. Pengujian: Vitest, Playwright dan ESLint. Ilustrasi, geometri, marka dan logo dibuat secara prosedural untuk proyek ini. Asisten pemrograman AI digunakan secara ekstensif untuk implementasi, pengujian dan dokumentasi. Agen pendamping mengerjakan bagian geometri, optimasi, peta SVG, aset kampus 3D, pemutaran jam matahari, lembar survei dan perbandingan tajuk. Diagram dibuat dengan Archify. Tidak menggunakan foto sekolah, model 3D unduhan atau data siswa nyata.

Untuk ekspansi, empat agen AI pendamping membantu membuat penilaian spasial, atlas SVG, aset kawasan dan kamera WebGL. Integrasi, aturan permainan, kalibrasi target, pengujian serta penulisan bahan presentasi juga dibantu AI.

Untuk paket berikutnya, empat agen pendamping membantu membuat editor, ensiklopedia, aktivitas kota dan tantangan. Suara angin dan burung disintesis lokal dengan Web Audio, tanpa rekaman atau musik. Sumber deskripsi botani: NParks Flora & Fauna Web untuk [trembesi](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3106), [ketapang](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3181), [tabebuya](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3171), [angsana](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3093), [mangga](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3013) dan [pucuk merah](https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3156). Tautan ini bukan sumber angka simulasi.

# Regresi selama validasi

## Interaksi siswa

- Sesudah pratinjau berhenti berubah, langkah siswa berakhir setelah 2,4 detik dan kendaraan setelah 3,8 detik. Aktivitas kini punya jam tersendiri, dibagi oleh peta SVG dan maket, tanpa memajukan waktu penilaian.
- Dua pengujian desktop (pergantian kamera dan ekspansi) melewati 60 detik saat WebGL terus digambar pada dua inti CPU. Sampel awal 1,7 detik mencatat 4 callback animasi saat aktivitas berjalan dan 103 saat dijeda. Ini ukuran kesempatan browser menggambar, bukan FPS GPU. Saat bingkai lambat berulang, kurangi frekuensi penggambaran dan kepadatan piksel otomatis. Pertahankan resolusi HD pilihan pengguna dan batas waktu pengujian.

## Living City

- Kalender dan ensiklopedia kini berbagi gaya tombol. Selektor CSS lama mencocokkan dua tombol. Uji pemulihan jenis tanaman mencari nama aksesibel ensiklopedia, kemudian menguji teks Tabebuya setelah undo.
- Garis SVG mendatar mempunyai kotak tinggi nol. Tangkapan layar memperlihatkan dua penanda dan garis, tetapi pemeriksaan kotak menganggapnya tersembunyi. Uji baru mengukur panjang aktual 300 piksel dengan toleransi koordinat sentuh, memeriksa kedua penanda dan menerapkan skala ke peta.
- Peringatan jarak tanaman mewarisi ukuran huruf skor. Gunakan ukuran keterangan tanaman dan jaga ruang untuk label. Di peta kota ringkas, nomor kawasan dipindah dari jalur ukur dan legenda skala diberi ruang terpisah.
- Audit menandai pengatur waktu yang dipasang ulang saat orbit. Pemulihan resolusi memakai satu panggilan tertunda GSAP yang dijadwalkan ulang selama gerakan dan dihentikan ketika kamera dilepas. Peta kalibrasi dan jalur juga menyediakan Enter untuk membuka masukan angka.

Saat pemeriksaan bundel lama dihentikan, anak proses pratinjau Playwright masih mengikat port uji. Periksa identitas proses, hentikan hanya pratinjau milik pengujian itu, lalu jalankan ulang pengujian serial.

## Regresi terdahulu

| Gejala yang teramati | Penyebab dan koreksi | Uji penjaga |
|---|---|---|
| Angka rekomendasi masih tertulis sesudah kembali ke rencana sendiri atau mengatur durasi nol. | Pembersihan animasi menulis angka lama ke elemen yang sudah diperbarui React. Angka kini disinkronkan saat efek baru dimulai, tanpa penulisan dari pembersihan. | `e2e/school.spec.ts` memeriksa 58,3% → 48,3%, bobot nol → tanda pisah, dan pemulihan. |
| Pada render perangkat lunak dengan CPU dibatasi, pembukaan belum selesai dalam batas uji kamera. | Koreksi jeda animasi memperlambat jam pada frame yang panjang. Gerakan mengikuti waktu nyata; peta kedalaman bayangan tidak perlu dihitung ulang untuk perubahan kamera saja. | `WebGL intro, camera, growth, JSON and map switch` pada dua ukuran layar, dengan penanda kamera siap. |
| Tes peta cadangan menghitung delapan pohon, gambar menunjukkan lima. | Selektor gaya ikut menghitung tiga papan zona. Tes kini menghitung ID lokasi, memeriksa lima ID yang tepat, koordinat, skor dan keberadaan pohon terkunci. | `field check replaces only one unlocked tree and preserves the original plans` pada dua layar. |
| Pada Chromium perangkat lunak, setelah orbit dalam mode HD, pengujian kehabisan waktu saat menunggu resolusi pulih. | Jejak kanvas menunjukkan ukuran pulih saat kamera masih bergerak karena inersia, sehingga bingkai HD menumpuk. Tunda pemulihan sampai pergerakan berhenti; nonaktifkan inersia pada pengurangan gerak. | `graphics settings keep the search, preview and camera intact` memeriksa resolusi saat dan setelah drag, jarak antarpenanda serta skor tetap. |

Saat membuka rekomendasi langsung, penanda pertama (K1), kemudian kompas, bisa hilang dari lapisan HTML yang dipasang di dalam kanvas. Penanda dan kompas sekarang dikelola oleh React di luar kanvas; posisi diproyeksikan dengan kamera yang sama. Uji grafis memeriksa kelima ID, ketiga ID kantin setelah fokus, skala serta kompas.

Saat pratinjau lokal pada 4173 masih aktif, Vite menolak membuat proses pratinjau kedua untuk Playwright meskipun portnya berbeda. Hentikan pratinjau interaktif sebelum pengujian dan jalankan kembali setelahnya. Tidak perlu menonaktifkan penguncian Vite.

Tur WebGL dari pembukaan ke Misi sempat kembali ke SVG meskipun `/#missions` langsung berfungsi. `webglcontextlost` dari kanvas sekolah yang sudah terlepas memicu fallback global. Listener kini dilepas saat komponen dibongkar. Regresi `3D school expands` masuk dari pembukaan, menamatkan kota, lalu menguji mode bebas dan tombol kembali dengan 3D aktif.

Tes zoom awal mengukur jarak horizontal dua tombol pada baris yang sama. Di ponsel jarak itu dipertahankan agar tombol tidak bertumpuk sekalipun peta membesar. Tes mengukur jarak vertikal antarpusat dua baris pada kedua layar; memperbesar harus menambah jarak >10% dan memperkecil harus mengembalikannya.

Batas alat: React Doctor lokal hanya mengeluarkan diagnostik bila pengiriman data dinonaktifkan. Ambang skor numerik tidak dinyatakan lulus.

## Perluasan alat belajar dan sketsa

- Posisi simbol klinik berbeda antara SVG dan 3D. Keduanya kini memakai gedung di sisi selatan jalan pasar. Jalur, kios dan air mancur SVG mengikuti orientasi diorama. Di sekolah, kantin berada di koridor dengan kios dan meja, bukan di lapangan olahraga.
- Pada tangkapan layar sesaat setelah ketukan, teks pilihan sempat menyatu dengan latar karena transisi warna. Tombol pilihan kini langsung menukar pasangan warna, termasuk saat kursor masih di atasnya.
- React Doctor menandai pengatur waktu tur yang dibuat bersyarat meski ada `clearTimeout`. Pendaftaran listener dan timer dipisahkan agar perpindahan tahap tidak memasang ulang listener. Periksa tur manual, otomatis dan tombol Escape.
- Percobaan browser awal berhenti sekali pada `Page.captureScreenshot` di pembukaan SVG desktop, sebelum interaksi. Chromium melaporkan `Unable to capture screenshot`. Uji kini menunggu peta terlihat dan peramban selesai menggambar konten pertama sebelum mengambil gambar, tanpa melewatkan pemeriksaan atau mencoba ulang otomatis.

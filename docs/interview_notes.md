# ARBORA — ringkasan brief untuk konfirmasi

Sumber: permintaan pengguna, bagian 1–7. Tidak ada wawancara tambahan yang diasumsikan.

1. Tujuan: memilih lokasi untuk lima bibit agar teduh tersedia saat dibutuhkan, sebagai eksplorasi awal.
2. Pengguna: siswa yang bereksperimen dan pengelola yang membawa usulan ke lapangan. Asumsi: satu pengguna per peramban, tanpa kolaborasi langsung.
3. Inti: data kampus sintetis 60 × 48 m, 18 kandidat, geometri matahari dan gedung, skor berbobot, edit manual, pencarian lengkap, perbandingan, penjelasan numerik, peta 2D dan diorama WebGL.
4. Tambahan: editor jadwal, interpolasi tajuk, animasi, JSON dan cetak A4. Utamakan alur 2D bila WebGL tidak tersedia.
5. Di luar lingkup: prediksi biologis, suhu, karbon, kesehatan atau kelayakan tanam; bukan survei atau model AI terlatih.
6. Alur: pembukaan → K1–K5 atau rekomendasi langsung → edit dan kunci → optimasi → bandingkan → ubah fokus istirahat → cari ulang → jelaskan → ekspor.
7. Data: konfigurasi fiktif sesuai brief, matahari acuan Yogyakarta pada 21 Juni 2026 WIB, skenario lokal berversi dan tervalidasi, tanpa identitas siswa. Asumsi: durasi awal masing-masing 30 menit, istirahat = 12.00 saja, pratinjau awal 12.00.
8. Platform: web desktop dan ponsel; React, TypeScript strict, Vite, Three.js, R3F, Drei, SunCalc, GSAP, Vitest dan Playwright. Asumsi: npm karena belum ada lockfile.
9. Integrasi: dependensi lokal, Worker dan penyimpanan peramban. Tidak ada layanan eksternal untuk data.
10. Visual: maket tropis orisinal, hijau hutan, gading, terakota dan jingga. Inggris saat pembukaan, pilihan Indonesia. Label sintetis terlihat.
11. Nonfungsional: bitset dan cache, hasil lama diabaikan, render sesuai kebutuhan, akses keyboard, gerakan dapat dilewati, reduced motion, fallback SVG.
12. Akses: tanpa akun; pengunjung mengelola skenario pada perangkat sendiri.
13. Batas: kerja lokal tanpa server basis data, API berbayar, unggahan, publikasi, push atau kiriman kompetisi.
14. Penerimaan: kasus uji pada bagian 7 brief termasuk 8.568 kombinasi, skor contoh 40%, alur 1440 × 900 dan 390 × 844, pemeriksaan statis dan build, README serta DEMO.md berdasarkan eksekusi aktual.

Persetujuan lanjutan: pengguna menyetujui rekomendasi Five Trees to a Greener City, termasuk editor, ensiklopedia, tantangan, suasana, perbandingan dan presentasi web. Pengguna mendelegasikan pilihan implementasi dan meminta tidak diwawancarai ulang. Denah buatan sendiri merupakan sketsa awal, bukan data survei terverifikasi. Batas publikasi dan penundaan video tetap berlaku.

Living City: “Oke implementasi semuanya” mencakup kalender 12 bulan, peningkatan visual dan kamera siswa, kombinasi tanaman, sepuluh kawasan, putar ulang dan perluasan editor lapangan. Tetap lokal, tanpa publikasi atau produksi video.

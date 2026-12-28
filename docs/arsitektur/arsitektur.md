# ARBORA 1.3

React menyimpan skenario, bukan geometri turunan. Peta membaca snapshot waktu terpilih. Mask grid dikirim melalui structured clone ke Worker agar pencarian tidak memblokir input; biaya salin kecil untuk 18 kandidat. Hasil ditautkan ke revisi permintaan. Tidak ada layanan jarak jauh. Lihat arsitektur.json untuk batas modul.

Kualitas grafis disimpan terpisah dari skenario. `Scene` merender sesuai kebutuhan. Perubahan jam memasok arah dan elevasi ke `Daylight`, serta jadwal ilustratif ke `SchoolLife`. `Trees` menyesuaikan bentuk dengan profil tajuk. Hanya grid dari mesin geometri yang menentukan keteduhan; model, figur, bayangan kontak dan kepadatan piksel tidak masuk ke perhitungan.

Mode Misi (`src/missions`) berbagi data dan mesin sekolah. Setiap bab menambahkan satu kawasan sintetis ke koordinat dunia, bukan mengganti dunia. Pencarian Worker hanya mencakup bibit baru. Simpan ID keputusan yang lolos per bab dan pilihan yang sedang diedit, bukan nilai skor tepercaya. Kedua renderer mengambil keadaan dunia yang sama.

`lifeClock` memisahkan detik aktivitas dari WIB dan menjeda penggambaran saat tab tersembunyi. `crowd` dan `traffic` menghasilkan pose untuk `SchoolLife`, `StreetLife` dan `PaperLife`. Perpindahan renderer memakai kembali jam yang sama. Percakapan lokal memakai hasil zona saat ini dan mengubah arah hadap figur, bukan masukan optimasi. Mode cetak dan pemutaran ulang tidak menjalankan simulasi warga.

Mode Tantangan memakai koordinat yang sama dengan kendala dan tujuan per bab. Pencapaian disimpan sebagai urutan keputusan yang dapat diperiksa ulang. Pilihan dan medali kedua perjalanan terpisah.

`src/plants` memasok profil ilustratif dan ensiklopedia. Pembanding di `FieldLab` mengambil dua gambar dari kamera WebGL yang sama atau dua SVG berskala sama. Pergeseran pembatas hanya mengubah klip tampilan. Tur dan bunyi lokal tidak mengubah jadwal.

`src/editor` menyimpan sketsa tersendiri, bukan perubahan pada `campus`. Hanya sketsa valid yang masuk ke `frameForSite`, `evaluate` dan Worker `optimize`. Hasil dipakai bersama untuk peta, JSON dan cetak A4.

Kalender sekolah menjalankan dua pencarian di satu Worker: tanggal aktif dan 36 observasi dari 12 tanggal. Kalender menyimpan hasil sementara, bukan mask di storage. Hanya penerapan eksplisit mengganti pilihan manual. Ekosistem memasok profil per ID ke `frameForSite` dan kedua peta, bukan satu profil global. Pratinjau tidak menulis ulang rencana sekolah.

`Evolution` menyusun ulang tahap dari ID yang tersimpan dan membandingkannya dengan geometri yang sama tanpa pohon. Di editor, latar gambar lokal berbeda dari objek berskala meter yang dinilai. Jam diubah ke instan memakai offset UTC yang dipilih.

# Ruang — akun dan penyimpanan

Gunakan Node.js 24 dengan SQLite bawaan. Jika memakai nvm, jalankan `nvm install` dari folder proyek untuk memilih versi di `.nvmrc`.

## Memeriksa salinan baru

```sh
npm ci
npm test
npm run test:production
npm run dev
```

Buka alamat yang ditampilkan Vite di profil browser baru. Pastikan **Mode lokal** aktif, tambahkan satu tugas, lalu tandai selesai. Muat ulang halaman di alamat yang sama. Tugas harus tetap muncul satu kali dengan tanda selesai.

GitHub Actions menjalankan tiga perintah pertama pada setiap pull request dan push ke `main`. Uji API memakai SQLite di memori atau direktori sementara. Uji produksi membangun `dist/`, menjalankan server pada port lokal sementara, lalu memeriksa apakah data akun bertahan setelah server dimulai ulang. Pemeriksaan browser dilakukan terpisah.

## Cara kerja

- Mode lokal menyimpan tugas di browser. Siapa pun yang memakai profil browser yang sama dapat melihatnya.
- Pilih **Daftar** untuk membuat akun dengan nama pengguna dan kata sandi minimal 12 karakter. Nama pengguna mengabaikan huruf besar dan kecil. Belum tersedia pemulihan kata sandi.
- Centang opsi salin saat mendaftar jika ingin membawa tugas lokal ke akun. Salinan lokal tetap ada setelah keluar. Di perangkat bersama, hindari memasukkan informasi pribadi ke mode lokal.
- Tugas akun disimpan otomatis. Tunggu status **Tersimpan** sebelum menutup halaman. Sesi berlaku tujuh hari atau sampai pengguna keluar.
- Untuk memakai akun di perangkat lain, kedua perangkat perlu terhubung ke server yang sama. Gunakan tombol muat ulang untuk mengambil perubahan. Bila versi daftar berbeda, unduh salinan perubahan yang belum tersimpan sebelum memuat ulang. Gabungkan perubahan secara manual.

## Data server

SQLite menggunakan `.data/ruang.sqlite` secara default. Tetapkan `RUANG_DATA_DIR` ke direktori privat di luar folder proyek untuk menyimpan data di lokasi lain. Hentikan server sebelum menyalin berkas database untuk cadangan. Lindungi cadangan karena isi tugas tersimpan sebagai teks biasa.

Server Vite dan preview ditujukan untuk pengembangan lokal. API berjalan bersama server. Folder `dist/` saja tidak menyediakan akun. Untuk publikasi, sediakan server Node.js dengan HTTPS dan volume persisten privat. Jangan mengekspos server pengembangan ke internet.

## Menjalankan versi produksi

Pilih satu cara menjalankan aplikasi. Gunakan satu instans server untuk satu database SQLite.

### Docker Compose

Dari direktori proyek, jalankan perintah berikut.

    docker compose up -d --build
    docker compose ps
    curl --fail http://127.0.0.1:3000/healthz

Compose membuka port 3000 di localhost dan menyimpan database di volume bernama ruang-data pada direktori /data dalam container. Volume baru berawal kosong. Data pengembangan dari .data tidak disalin ke image. Jalankan docker compose down tanpa opsi penghapusan volume untuk menghentikan layanan dan mempertahankan data.

### Node.js 24

    npm ci
    npm test
    npm run test:production
    npm start

Server menyajikan hasil build dari dist dan API akun melalui port yang sama. Nilai bawaan HOST adalah 127.0.0.1 dan PORT adalah 3000. Jika platform container memerlukan semua antarmuka jaringan, atur HOST ke 0.0.0.0 di lingkungan privat yang dilindungi proxy HTTPS. Pastikan RUANG_DATA_DIR menunjuk ke volume persisten yang dapat ditulis pengguna server.

### Sebelum dibuka untuk umum

1. Hubungkan domain melalui reverse proxy HTTPS ke port internal aplikasi. Teruskan header Origin dan gunakan pembatasan laju per klien di proxy. Server membatasi 20 permintaan masuk atau daftar per menit per alamat koneksi, sehingga pengguna di balik satu proxy berbagi batas tersebut.
2. Atur pemeriksaan kesehatan HTTP ke /healthz. Pastikan server mengembalikan status 200.
3. Uji pendaftaran, penyimpanan satu tugas, restart, masuk kembali dan keluar. Gunakan database khusus uji.
4. Jadwalkan pencadangan privat dan uji pemulihan. Untuk menyalin database Compose, hentikan layanan lalu jalankan docker compose cp ruang:/data/ruang.sqlite diikuti lokasi tujuan privat di luar proyek. Mulai lagi dengan docker compose start. Untuk pemulihan gunakan volume kosong, pastikan berkas dimiliki pengguna node di dalam container, lalu verifikasi isi sebelum mengarahkan trafik.

### Dukungan sukarela

Tombol **Dukung Ruang** membuka halaman pembayaran eksternal. Seluruh fitur tetap gratis. Ruang tidak menerima data kartu, memverifikasi transaksi, atau mengelola langganan.

Atur RUANG_SUPPORT_URL ke URL HTTPS publik halaman dukungan milik pengelola. Untuk Compose, isi variabel tersebut di berkas .env lokal lalu jalankan docker compose up -d. Untuk Node.js, ekspor variabel di lingkungan proses sebelum menjalankan npm start. URL dikirim ke browser melalui /api/config. Jangan masukkan token privat. Jika variabel kosong, tombol disembunyikan. Pastikan domain serta penerima pembayaran benar sebelum memublikasikan tautan.

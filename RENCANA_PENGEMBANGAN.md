# Rancangan pengembangan Ruang

Usulan per 27 Desember 2026 untuk aplikasi pengelola tugas pribadi di N1.

**Sasaran rilis berikutnya** adalah agar pengguna bisa menemukan pekerjaan yang perlu diselesaikan hari ini dan memulihkan daftar tugas jika penyimpanan gagal. Mode lokal tetap bisa dipakai tanpa akun. Semua fitur inti tetap gratis dan dukungan sukarela tetap opsional.

## Titik awal

- Pengguna sudah bisa menambah, mengedit, menyelesaikan, menghapus, dan mengurungkan penghapusan tugas. Pencarian, kategori, prioritas, filter tenggat, dan tema sudah tersedia.
- Mode lokal memakai penyimpanan browser. Akun memakai Node.js dan SQLite. Server memeriksa versi seluruh daftar setiap kali menyimpan. Perangkat lain mengambil perubahan saat pengguna memuat ulang.
- Pengguna akun sudah bisa mengunduh salinan ketika penyimpanan gagal. Belum ada cara untuk mengimpor salinan itu melalui aplikasi. Filter **Hari ini** dan **Terlambat** juga masih harus dibuka secara terpisah.
- Sebelum tahap 1, Git hanya melacak `README.md` sehingga salinan baru belum bisa menjalankan aplikasi.

Pengujian awal mencakup 9 uji logika dan API serta 2 uji produksi. Pemulihan cadangan SQLite akan diuji pada tahap 4.

## Urutan pengerjaan

Perkiraan untuk satu pengembang adalah **9–15 hari kerja** hingga siap diuji pengguna. Waktu untuk merekrut peserta dan menunggu umpan balik dihitung terpisah.

| Tahap | Perkiraan | Hasil yang harus bisa diperagakan |
| --- | --- | --- |
| 1. Proyek bisa dijalankan ulang | 1–2 hari | Dari salinan Git baru, aplikasi bisa dipasang, diuji, dan dijalankan. |
| 2. Cadangan dan pemulihan | 4–6 hari | Pengguna bisa memulihkan daftar dan menyelamatkan perubahan saat dua perangkat berbeda versi. |
| 3. Fokus hari ini | 2–3 hari | Satu tindakan menampilkan tugas aktif yang terlambat atau jatuh tempo hari ini. |
| 4. Persiapan uji terbatas | 2–4 hari | Alur utama lolos uji browser dan cadangan server berhasil dipulihkan di lingkungan terpisah. |

Jika waktu terbatas, tunda tahap 3 dan uji pemulihan terlebih dahulu. Pertahankan pemeriksaan data dan pengujian rilis.

## 1. Proyek bisa dijalankan ulang

- [x] Tinjau dan masukkan kode aplikasi, aset, konfigurasi, berkas pengunci dependensi, pengujian, dan dokumentasi ke indeks Git. Kecualikan `.data/`, `.env*`, kredensial, `node_modules/`, dan `dist/`.
- [x] Dari salinan baru dengan Node.js 24, jalankan `npm ci`, `npm test`, dan `npm run test:production`. Jalankan `npm run dev` dan verifikasi bahwa tugas lokal tetap ada setelah halaman dimuat ulang.
- [x] Otomatiskan ketiga perintah instalasi dan pengujian pada setiap usulan perubahan kode. Gunakan database sementara untuk pengujian.

**Verifikasi lokal, 27 Desember 2026** — Instalasi bersih dan 11 pengujian lulus. Di Chromium, tugas lokal yang ditandai selesai tetap muncul satu kali dengan status yang benar setelah halaman dimuat ulang. Ikuti [langkah pemeriksaan](PANDUAN.md#memeriksa-salinan-baru) untuk mengulanginya. Pemeriksaan di GitHub baru berjalan setelah alur kerja masuk ke repositori melalui push atau pull request.

## 2. Cadangan dan pemulihan

**Alur pengguna** — Buka **Cadangan**, pilih **Unduh JSON** atau **Pulihkan dari berkas**. Sebelum mengganti daftar, tampilkan tujuan (mode lokal atau nama akun), jumlah tugas saat ini, jumlah tugas pengganti, serta pilihan untuk mengunduh daftar lama atau membatalkan.

- [ ] Sediakan unduhan kapan saja di kedua mode. Pertahankan format larik JSON dari `tugas.json` agar salinan lama bisa dibaca. Sertakan hanya data tugas. Ingatkan bahwa isi berkas dapat dibaca siapa pun yang memegangnya.
- [ ] Validasi seluruh berkas sebelum mengubah daftar. Tolak ID ganda, tanggal tidak sah, judul kosong atau lebih dari 180 karakter, dan kategori lebih dari 40 karakter. Untuk akun, periksa batas 1 MiB pada seluruh isi permintaan simpan.
- [ ] Minta konfirmasi eksplisit untuk mengganti daftar, termasuk jika berkas berisi daftar kosong. Tampilkan hasil baru setelah penyimpanan berhasil. Jika gagal, pertahankan daftar lama serta pilihan untuk mencoba lagi atau mengunduh salinan.
- [ ] Saat server mengembalikan `409`, pertahankan perubahan pengguna dan tawarkan unduhan sebelum mengambil versi server. Jangan kirim ulang daftar lama secara otomatis. Tampilkan peringatan jika pengguna memilih memuat ulang dengan perubahan yang belum tersimpan.

**Keputusan teknis** — Pakai kembali `readTasks` di `src/tasks.js` dan satukan aturan panjang teks dengan `server/api.js`. Pisahkan tampilan cadangan dari `src/Account.jsx`. Gunakan pemeriksaan versi yang ada untuk penyimpanan akun. Dua perangkat dapat menerbitkan ID angka yang sama untuk tugas berbeda, sehingga penggabungan otomatis ditunda.

**Uji penerimaan** — Ekspor dan pulihkan daftar berisi tugas lama dan tugas lengkap. Bandingkan urutan, judul, status, prioritas, tanggal, dan kategori. Ulangi dengan berkas rusak, pembatalan, penyimpanan lokal penuh, dan dua perangkat yang mengubah daftar dari versi sama. Pastikan pengguna selalu bisa mempertahankan salinan perubahan yang belum tersimpan.

## 3. Fokus hari ini

- [ ] Tambahkan tombol **Fokus hari ini** dengan jumlah tugas di dekat filter status. Saat dipilih, tampilkan tugas aktif yang terlambat terlebih dahulu, lalu yang jatuh tempo hari ini. Gunakan tanggal lokal perangkat.
- [ ] Pertahankan pencarian, kategori, dan prioritas. Selama fokus aktif, gantikan filter status dan tenggat dengan aturan fokus. Saat keluar, kembalikan pilihan sebelumnya. Jangan ubah urutan data yang disimpan.
- [ ] Jika semua tugas hari ini selesai dan tidak ada tunggakan, tampilkan **Semua beres untuk hari ini**. Jika filter lain menyembunyikan tugas, tawarkan **Hapus filter**.

**Uji penerimaan** — Siapkan lima tugas dengan tenggat kemarin, hari ini, besok, tanpa tanggal, dan satu tugas selesai bertenggat kemarin. Hanya dua tugas pertama yang muncul. Setelah tugas kemarin dicentang, hitungan turun menjadi satu. Uji juga pergantian hari tanpa memuat ulang halaman.

Gunakan `dueStatus` dan `filterTasks` di `src/tasks.js` untuk menyusun daftar. Tambahkan kasus tanggal di `src/tasks.test.js` dan hubungkan kontrol di `src/main.jsx` serta `src/TaskDetails.jsx`. Tahap ini tidak memerlukan perubahan skema SQLite.

## 4. Persiapan uji terbatas

- [ ] Uji di ponsel dan desktop, dengan keyboard serta tema terang dan gelap. Cakup tambah, edit, selesai, urungkan hapus, daftar dengan salinan tugas lokal, keluar, masuk kembali, serta pemulihan JSON.
- [ ] Ikuti [panduan produksi](PANDUAN.md) untuk menguji satu instans server, volume persisten, HTTPS, dan `/healthz`. Pulihkan cadangan SQLite ke direktori uji kosong dan cocokkan isi akun uji setelah server dimulai ulang.
- [ ] Catat versi aplikasi yang terakhir lulus uji. Jika rilis baru menyebabkan kehilangan data, hentikan penulisan, simpan salinan kondisi terakhir, lalu verifikasi versi sebelumnya dengan salinan database sebelum membuka akses kembali.
- [ ] Perbarui panduan pemulihan dan jelaskan kepada peserta bahwa pemulihan kata sandi belum tersedia. Gunakan data contoh selama uji coba.

**Usulan ukuran keberhasilan** — Minta lima peserta mencari tugas mendesak, menyelesaikan satu tugas, lalu memulihkan daftar dari salinan. Targetnya minimal empat peserta menuntaskan semua langkah tanpa bantuan dan tidak ada daftar yang tertimpa tanpa konfirmasi. Catat langkah yang membingungkan tanpa merekam isi tugas. Perbaiki dan uji ulang alur yang gagal sebelum memperluas akses.

## Setelah uji terbatas

Pilih pengembangan berikutnya berdasarkan kendala yang paling sering dialami peserta. Jika konflik antarperangkat dominan, rancang ID tugas yang stabil lintas perangkat dan migrasi data lama sebelum menambahkan penggabungan. Jika pekerjaan rutin paling banyak dikeluhkan, uji tugas berulang mingguan. Tunda kolaborasi tim dan langganan berbayar sampai ada kebutuhan yang terukur.

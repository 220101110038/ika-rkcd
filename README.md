# Database Anggota IKA-PMII Rayon "KAWAH" Chondrodimuko

Website pendataan Alumni & Kader dengan **Nomor Induk Anggota (NIA) otomatis** dan **Kartu Tanda Anggota (KTA) digital** ber-QR code.

## Fitur

**Halaman publik**

| Halaman | Isi |
| --- | --- |
| `/` | Beranda: statistik anggota, alur sistem, contoh NIA sesuai rumus aktif, cek cepat NIA, sebaran angkatan |
| `/daftar` | Formulir pendataan + pratinjau NIA langsung. Setelah dikirim, NIA & KTA (status *pending*) langsung tampil |
| `/cek-data` | Cari NIA → KTA dua sisi (klik untuk membalik), unduh PDF (depan + belakang) & JPG setelah terverifikasi |
| `/k/{NIA}` | Tautan pendek dari QR code KTA → halaman Cek Data |
| `/berita` · `/berita/{id}` | Daftar & isi berita (kategori Berita / Kegiatan / Opini, pencarian, tulisan lainnya) |
| `/berita/kirim` | Siapa pun bisa mengirim tulisan → masuk antrean redaktur, baru tampil setelah disetujui |
| `/pemilihan` · `/pemilihan/{id}` | Pemilihan ketua daring: profil kandidat (visi & misi), surat suara, hasil bila dibuka |
| `/struktur` | Struktur pengurus: pucuk pimpinan, pengurus harian, serta bidang & divisi |
| `/jurnal` · `/jurnal/arsip` · `/jurnal/terbitan/{id}` · `/jurnal/artikel/{id}` | Journal Sahabat (gaya OJS): terbitan terkini, arsip, daftar isi, halaman artikel (abstrak, DOI, PDF, sitasi APA/MLA/Chicago/IEEE/Harvard/BibTeX, ekspor RIS, bagikan, cetak, statistik dilihat/unduh, tag `citation_*` Google Scholar) |
| `/jurnal/tentang` · `/jurnal/pedoman` · `/jurnal/redaksi` · `/jurnal/kirim` | Kebijakan jurnal, pedoman penulis & daftar periksa, tim redaksi, langkah pengiriman naskah |
| `/jurnal/penulis` · `/jurnal/kontak` | Indeks penulis (otomatis dari artikel terbit) dan kontak redaksi |
| `/jurnal/cari` | Pencarian artikel (judul, penulis, kata kunci, abstrak) dengan saringan rubrik & tahun |
| `/jurnal/Template-Journal-Sahabat.docx` | Templat naskah Word bawaan (dapat diganti tautan lain dari admin) |

**Panel pengurus** (`/admin`, login Firebase Authentication)

- **Dashboard**: total, terverifikasi, menunggu, alumni/kader, grafik per angkatan.
- **Database Anggota**: cari & filter (angkatan/status), verifikasi satu klik atau massal, ubah data, hapus, tambah anggota (NIA otomatis), ekspor CSV. Pada ubah data tersedia pilihan NIA: *pertahankan*, *buat ulang dari rumus*, atau *isi manual* (untuk data lama).
- **Rumus NIA**: susun format dari token, pilih cakupan nomor urut, lihat simulasi, dan atur nomor urut berjalan (mis. melanjutkan nomor manual lama).
- **Formulir**: tambah/hapus/urutkan kolom, atur wajib & "tampil di Cek Data". Kolom INTI (nama, status, angkatan, tempat & tanggal lahir, jenis kelamin, foto) dipakai rumus NIA/KTA sehingga tidak bisa dihapus.
- **Berita** (meja redaksi): antrean *Menunggu tinjauan*, sunting + pratinjau, *Setujui & terbitkan*, *Tolak* (dengan catatan), draf, hapus. Kontak pengirim hanya terlihat di sini.
- **Pemilihan**: buat pemilihan, kandidat (maks. 10, foto/visi/misi), jadwal buka–tutup, syarat pemilih, kode pemilih (terbitkan massal, kirim lewat WhatsApp, ekspor CSV), hasil & daftar hadir, kosongkan suara.
- **Struktur Pengurus**: masa khidmat, pengurus harian (urutan pertama = Ketua), divisi (anggota pertama = koordinator); tiap pengurus berisi nama, foto, jabatan, dan divisi. Disimpan di `config/struktur`.
- **Journal Sahabat**: terbitan (volume, nomor, tahun, sampul; terbitkan/tarik), artikel (penulis & afiliasi, abstrak dua bahasa, kata kunci, DOI, halaman, tautan PDF, tanggal telaah, daftar pustaka), serta profil, ISSN, tim redaksi, dan kebijakan (teks bawaan dapat diedit).
- **Pengaturan**: buka/tutup pendataan, buka/tutup kiriman berita, teks beranda, kontak, isi KTA (judul, penanda tangan, keterangan) dengan pratinjau langsung.

## Rumus NIA

Rumus disusun dari token + teks tetap (huruf, angka, `.` `-` `_`):

| Token | Isi | Contoh |
| --- | --- | --- |
| `{ANGKATAN}` / `{ANGKATAN2}` | Tahun angkatan (MAPABA) | `2019` / `19` |
| `{LAHIR}` / `{LAHIR2}` | Tahun lahir | `2001` / `01` |
| `{BLNLAHIR}` / `{TGLLAHIR}` | Bulan / tanggal lahir | `08` / `17` |
| `{DAFTAR}` / `{DAFTAR2}` | Tahun pendaftaran | `2026` / `26` |
| `{JK}` | Jenis kelamin | `L` / `P` |
| `{URUT:n}` | Nomor urut, `n` digit (wajib, 1–8) | `007` |

Contoh bawaan: `{ANGKATAN}{LAHIR}{URUT:3}` → `20192001007`.

**Cakupan nomor urut**
- *Per angkatan* (bawaan): urutan kembali ke 001 di tiap angkatan.
- *Per kombinasi awalan*: urutan terpisah untuk tiap hasil awalan (mis. angkatan + tahun lahir).
- *Berlanjut (global)*: satu urutan untuk semua anggota.

Nomor urut dibuat di dalam **transaksi Firestore** (koleksi `counters`), jadi dua pendaftar bersamaan tidak mungkin mendapat nomor yang sama. `firestore.rules` mewajibkan pengunjung umum menaikkan nomor urut tepat 1 dan mengaitkan ketiga dokumen (counter, publik, anggota), sehingga nomor tidak bisa dilompati atau dipalsukan. Mengubah rumus **tidak** mengubah NIA yang sudah terbit.

## Struktur data Firestore

| Koleksi | Isi | Akses publik |
| --- | --- | --- |
| `anggota/{id}` | Data lengkap anggota | Hanya membuat (lewat pendaftaran) |
| `publik/{NIA}` | Ringkasan untuk Cek Data & KTA | Baca per NIA (tidak bisa melihat daftar) |
| `counters/{kunci}` | Nomor urut terakhir per angkatan/awalan | Baca; naik tepat 1 saat mendaftar |
| `config/site · nia · form · stats` | Pengaturan, rumus, formulir, statistik ringkas | Baca |
| `berita/{id}` | Tulisan (status Menunggu / Terbit / Draf / Ditolak) | Baca yang Terbit; membuat kiriman berstatus Menunggu |
| `berita_kontak/{id}` | Kontak pengirim tulisan | Hanya membuat (bersama kiriman) |
| `jurnal_terbitan/{id}` | Terbitan jurnal | Baca bila `terbit == true`; tulis admin |
| `jurnal_statistik/kunjungan` | Penghitung kunjungan jurnal | Baca publik; publik hanya membuat `total: 1` atau menaikkan +1 |
| `jurnal_artikel/{id}` | Artikel jurnal (`terbit` disalin dari terbitan) | Baca bila `terbit == true`; tulis admin; publik hanya boleh menaikkan `dilihat`/`diunduh` tepat +1 |
| `pemilihan/{id}` | Info pemilihan & kandidat | Baca bila Dibuka/Ditutup |
| `pemilihan/{id}/rekap/hasil` | Jumlah suara per kandidat | Baca bila hasil dibuka; naik tepat 1 per suara |
| `pemilihan/{id}/pemilih/{NIA}` | Tanda sudah memilih (tanpa pilihan) | Baca per NIA; dibuat saat memilih |
| `pemilihan/{id}/kode/{NIA}` | Kode pemilih rahasia | — |
| `admins/{UID}` | Daftar pengurus | — |

## Pemilihan ketua

- **Siapa yang boleh memilih**: hanya NIA yang terdaftar di `publik/{NIA}`, tidak nonaktif, dan (bila diaktifkan) sudah *Terverifikasi*. Tidak punya NIA = tidak bisa memilih.
- **Verifikasi pemilih**: *NIA + kode pemilih* (disarankan; kode 6 karakter dibagikan panitia lewat panel) atau *NIA + tanggal lahir* (praktis, tetapi tanggal lahir tercetak di KTA sehingga kurang aman).
- **Satu NIA satu suara & rahasia**: setiap suara adalah satu *batch* yang membuat `pemilih/{NIA}` dan menaikkan tepat satu kandidat di `rekap/hasil`. `firestore.rules` memeriksa keduanya (NIA belum pernah memilih, kode cocok, jadwal berlaku, hanya satu slot kandidat yang naik 1). Pilihan **tidak pernah** disimpan bersama NIA — pengurus hanya melihat siapa yang sudah memilih dan total per kandidat.

## Setup

### 1. Firebase
1. Buat project di <https://console.firebase.google.com>.
2. **Authentication** → aktifkan *Email/Password* → **Add user** untuk akun pengurus.
3. **Firestore Database** → *Create database* (lokasi `asia-southeast2`).
4. **Rules** → salin isi [`firestore.rules`](firestore.rules) → **Publish**.
5. Jadikan akun sebagai admin: salin *User UID* dari Authentication, lalu di Firestore buat koleksi `admins` dengan dokumen ber-ID UID tersebut (isi bebas, mis. `nama: "Admin"`).
6. **Project settings → Your apps → Web app**: salin konfigurasi ke `.env.local`.

### 2. Cloudinary (opsional)
Tanpa Cloudinary, pas foto otomatis dipotong 3×4 dan dikompres (±40 KB) lalu disimpan di Firestore — cukup untuk mulai. Untuk penyimpanan foto yang lebih besar/rapi, isi variabel `CLOUDINARY_*` (Settings → API Keys).

### 3. Jalankan
```bash
cp .env.local.example .env.local   # isi nilainya
npm install
npm run dev
```
Situs di <http://localhost:3000>, panel pengurus di <http://localhost:3000/admin>.

### 4. Deploy (Vercel)
1. Import repository ke Vercel, masukkan semua variabel `.env.local` ke *Environment Variables* (termasuk `NEXT_PUBLIC_SITE_URL` dan `ADMIN_SESSION_SECRET`).
2. Tambahkan domain ke **Firebase → Authentication → Settings → Authorized domains**.
3. Isi **Pengaturan → Alamat situs** di panel agar QR code KTA mengarah ke domain resmi.

## Teknologi
Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS 4 · Firebase (Auth + Firestore) · Cloudinary (opsional) · html-to-image + jsPDF (ekspor KTA) · qrcode.

"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";

/* =============================================================================
 * Journal Sahabat — jurnal ilmiah bergaya OJS.
 *   config/jurnal          profil, kebijakan, tim redaksi (publik baca, admin tulis)
 *   jurnal_terbitan/{id}   volume & nomor (publik baca bila terbit)
 *   jurnal_artikel/{id}    artikel; `terbit` disalin dari terbitannya
 * ========================================================================== */

export type Penulis = { nama: string; afiliasi: string; email: string; orcid: string };
export type AnggotaRedaksi = {
  nama: string;
  peran: string;
  afiliasi: string;
  /** ID atau tautan profil (boleh kosong). */
  orcid: string;
  sinta: string;
  scopus: string;
  scholar: string;
};

export const ANGGOTA_KOSONG: AnggotaRedaksi = { nama: "", peran: "", afiliasi: "", orcid: "", sinta: "", scopus: "", scholar: "" };

/** Peran yang dihitung sebagai mitra bestari (penelaah), bukan dewan redaksi. */
export const isPenelaah = (peran: string) => /mitra bestari|penelaah|reviewer/i.test(peran);
export type Pengindeks = { nama: string; url: string };
export type Pengumuman = { judul: string; tanggal: string; isi: string };

/** Templat naskah bawaan (public/jurnal). Admin dapat menggantinya dengan tautan sendiri. */
export const TEMPLAT_BAWAAN = "/jurnal/Template-Journal-Sahabat.docx";

export type KebijakanKey =
  | "fokus"
  | "rubrik"
  | "pedoman"
  | "checklist"
  | "telaah"
  | "etika"
  | "plagiarisme"
  | "ai"
  | "penarikan"
  | "akses"
  | "pengarsipan"
  | "hakCipta"
  | "biaya"
  | "privasi";

export const KEBIJAKAN: { key: KebijakanKey; label: string; anchor: string }[] = [
  { key: "fokus", label: "Fokus & Ruang Lingkup", anchor: "fokus" },
  { key: "rubrik", label: "Kebijakan Rubrik", anchor: "rubrik" },
  { key: "pedoman", label: "Pedoman Penulis", anchor: "pedoman" },
  { key: "checklist", label: "Daftar Periksa Pengiriman", anchor: "checklist" },
  { key: "telaah", label: "Proses Telaah Sejawat", anchor: "telaah" },
  { key: "etika", label: "Etika Publikasi", anchor: "etika" },
  { key: "plagiarisme", label: "Pemeriksaan Plagiarisme", anchor: "plagiarisme" },
  { key: "ai", label: "Kebijakan Penggunaan AI", anchor: "ai" },
  { key: "penarikan", label: "Koreksi, Penarikan & Retraksi", anchor: "penarikan" },
  { key: "akses", label: "Kebijakan Akses Terbuka", anchor: "akses" },
  { key: "pengarsipan", label: "Pengarsipan", anchor: "pengarsipan" },
  { key: "hakCipta", label: "Hak Cipta & Lisensi", anchor: "hak-cipta" },
  { key: "biaya", label: "Biaya Publikasi", anchor: "biaya" },
  { key: "privasi", label: "Pernyataan Privasi", anchor: "privasi" },
];

/** Kebijakan yang tampil di halaman Tentang (sisanya di Pedoman Penulis). */
export const KEBIJAKAN_TENTANG: KebijakanKey[] = [
  "fokus",
  "rubrik",
  "telaah",
  "etika",
  "plagiarisme",
  "ai",
  "penarikan",
  "akses",
  "pengarsipan",
  "hakCipta",
  "biaya",
  "privasi",
];
export const KEBIJAKAN_PEDOMAN: KebijakanKey[] = ["pedoman", "checklist"];

export type ProfilJurnal = {
  nama: string;
  singkatan: string;
  tagline: string;
  deskripsi: string;
  penerbit: string;
  issnCetak: string;
  issnOnline: string;
  doiPrefix: string;
  frekuensi: string;
  bahasa: string;
  lisensi: string;
  emailRedaksi: string;
  sampul: string;
  templatUrl: string;
  bagian: string[];
  kebijakan: Record<KebijakanKey, string>;
  tim: AnggotaRedaksi[];
  pengindeks: Pengindeks[];
  pengumuman: Pengumuman[];
  /** Peringkat akreditasi, mis. "SINTA 3". Kosong = belum terakreditasi (tidak ditampilkan). */
  akreditasi: string;
  skAkreditasi: string;
  sertifikatUrl: string;
  alamat: string;
  kontakNama: string;
  kontakTelepon: string;
};

export type Terbitan = {
  id: string;
  volume: number;
  nomor: number;
  tahun: number;
  bulan: string;
  judul: string;
  sampul: string;
  terbit: boolean;
  tanggalTerbit: string;
};

export type Artikel = {
  id: string;
  terbitanId: string;
  terbit: boolean;
  bagian: string;
  urutan: number;
  judul: string;
  judulEn: string;
  penulis: Penulis[];
  abstrak: string;
  abstract: string;
  kataKunci: string;
  keywords: string;
  halaman: string;
  doi: string;
  pdf: string;
  referensi: string;
  diterima: string;
  direvisi: string;
  disetujui: string;
  dilihat: number;
  diunduh: number;
};

export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/* ---------------------------------------------------------- isi bawaan --- */

export const DEFAULT_PROFIL: ProfilJurnal = {
  nama: "Journal Sahabat",
  singkatan: "J. Sahabat",
  tagline: "Jurnal Sains, Pendidikan, Sosial, Budaya, Keislaman, dan Pengabdian Masyarakat",
  deskripsi:
    "Journal Sahabat adalah jurnal ilmiah akses terbuka yang dikelola oleh IKA-PMII Rayon \u201cKAWAH\u201d Chondrodimuko. Jurnal ini menjadi ruang publikasi bagi alumni, kader, akademisi, dan peneliti untuk menyebarluaskan hasil penelitian, kajian konseptual, dan praktik pengabdian di bidang sains, pendidikan, sosial, budaya, dan keislaman yang memadukan ilmu pengetahuan dengan nilai-nilai keislaman.",
  penerbit: "IKA-PMII Rayon \u201cKAWAH\u201d Chondrodimuko",
  issnCetak: "",
  issnOnline: "",
  doiPrefix: "",
  frekuensi: "Dua kali setahun (Juni dan Desember)",
  bahasa: "Indonesia, Inggris",
  lisensi: "CC BY-SA 4.0",
  emailRedaksi: "",
  sampul: "",
  templatUrl: "",
  pengindeks: [],
  pengumuman: [],
  akreditasi: "",
  skAkreditasi: "",
  sertifikatUrl: "",
  alamat: "",
  kontakNama: "",
  kontakTelepon: "",
  bagian: ["Artikel Penelitian", "Kajian Konseptual", "Laporan Pengabdian"],
  tim: [],
  kebijakan: {
    fokus: `<p><strong>Journal Sahabat</strong> menerbitkan artikel orisinal yang belum pernah dipublikasikan dan tidak sedang dipertimbangkan oleh jurnal lain. Jurnal ini menekankan integrasi sains, pendidikan, ilmu sosial-budaya, dan nilai-nilai keislaman untuk kemaslahatan masyarakat.</p>
<h3>Ruang lingkup</h3>
<ol>
<li>Matematika, fisika, kimia, biologi, dan sains terapan.</li>
<li>Teknik informatika, sistem informasi, dan teknologi tepat guna.</li>
<li>Arsitektur, lingkungan binaan, dan pembangunan berkelanjutan.</li>
<li>Perpustakaan, ilmu informasi, dan literasi digital.</li>
<li>Pendidikan: kurikulum, pembelajaran, teknologi pendidikan, pendidikan Islam, dan manajemen pendidikan.</li>
<li>Ilmu sosial: sosiologi, politik, hukum, ekonomi, komunikasi, dan kebijakan publik.</li>
<li>Budaya: kebudayaan Nusantara, sejarah, seni, bahasa, sastra, dan tradisi pesantren.</li>
<li>Integrasi Islam dan sains, pendidikan, serta pemikiran keislaman.</li>
<li>Pengabdian dan pemberdayaan masyarakat, kepemimpinan, dan kaderisasi.</li>
</ol>`,
    pedoman: `<p>Naskah ditulis dalam bahasa Indonesia atau bahasa Inggris menggunakan <strong>templat Journal Sahabat</strong> (.docx) yang dapat diunduh di halaman ini.</p>
<h3>Format umum</h3>
<ul>
<li>Berkas Microsoft Word (.docx), ukuran A4, margin 2,5 cm, huruf Cambria 11 pt, spasi 1,15, satu kolom.</li>
<li>Panjang naskah 4.000–7.000 kata (± 10–20 halaman), termasuk tabel, gambar, dan daftar pustaka.</li>
<li>Nama penulis ditulis lengkap tanpa gelar, disertai afiliasi lengkap (program studi, fakultas, institusi, kota, negara) dan email penulis korespondensi.</li>
<li>Untuk telaah tanpa identitas, identitas penulis dikirim pada <em>Lembar Identitas Penulis</em> yang terpisah dari naskah utama.</li>
</ul>
<h3>Sistematika artikel penelitian (IMRaD)</h3>
<ol>
<li><strong>Judul</strong> — ringkas, spesifik, dan informatif; maksimal 15 kata; dalam bahasa Indonesia dan Inggris.</li>
<li><strong>Abstrak</strong> — satu paragraf 150–250 kata dalam bahasa Indonesia dan Inggris, memuat latar belakang singkat, tujuan, metode, hasil utama, dan simpulan; tanpa sitasi.</li>
<li><strong>Kata kunci</strong> — 3 sampai 5 kata atau frasa, dipisahkan titik koma.</li>
<li><strong>Pendahuluan</strong> — latar belakang, kajian pustaka mutakhir (<em>state of the art</em>), celah penelitian, kebaruan, dan tujuan.</li>
<li><strong>Metode</strong> — rancangan, subjek/bahan, instrumen, prosedur, dan teknik analisis yang dapat direplikasi.</li>
<li><strong>Hasil dan Pembahasan</strong> — temuan disertai analisis, interpretasi, dan perbandingan dengan penelitian terdahulu.</li>
<li><strong>Simpulan</strong> — menjawab tujuan penelitian, keterbatasan, dan saran.</li>
<li><strong>Pernyataan penulis</strong> — kontribusi penulis, konflik kepentingan, pendanaan, ketersediaan data, dan penggunaan AI generatif.</li>
<li><strong>Ucapan terima kasih</strong> (opsional) dan <strong>Daftar Pustaka</strong>.</li>
</ol>
<p>Artikel <em>Kajian Konseptual</em> dan <em>Laporan Pengabdian</em> menyesuaikan bagian Metode dan Hasil (mis. Metode Pelaksanaan, Hasil Kegiatan).</p>
<h3>Sitasi dan daftar pustaka</h3>
<ul>
<li>Gaya <strong>APA edisi ke-7</strong>, dikelola dengan aplikasi pengelola referensi (<strong>Mendeley, Zotero, atau EndNote</strong>) — wajib.</li>
<li>Minimal <strong>20 rujukan</strong>; sedikitnya <strong>80% sumber primer</strong> (artikel jurnal, prosiding, laporan penelitian) terbitan <strong>10 tahun terakhir</strong>.</li>
<li>Cantumkan DOI pada setiap rujukan yang memilikinya. Hindari rujukan dari blog, Wikipedia, dan sumber tanpa penulis jelas.</li>
</ul>
<h3>Tabel, gambar, dan persamaan</h3>
<ul>
<li>Tabel dan gambar diberi nomor urut dan judul, dirujuk dalam teks sebelum ditampilkan, serta mencantumkan sumber.</li>
<li>Tabel ditulis dengan garis horizontal saja (tanpa garis vertikal); gambar beresolusi minimal 300 dpi.</li>
<li>Persamaan ditulis dengan Equation Editor dan diberi nomor di sebelah kanan.</li>
</ul>`,
    checklist: `<p>Sebelum mengirim naskah, pastikan seluruh poin berikut terpenuhi. Naskah yang tidak memenuhi ketentuan akan dikembalikan kepada penulis.</p>
<ol>
<li>Naskah belum pernah diterbitkan dan tidak sedang diajukan ke jurnal lain.</li>
<li>Naskah ditulis di templat Journal Sahabat (.docx) dan sesuai dengan Fokus &amp; Ruang Lingkup.</li>
<li>Judul maksimal 15 kata; abstrak 150–250 kata dalam dua bahasa; 3–5 kata kunci.</li>
<li>Tingkat kemiripan (similarity) maksimal 20% (hasil pemeriksaan perangkat lunak antiplagiarisme dilampirkan bila ada).</li>
<li>Minimal 20 rujukan, 80% sumber primer 10 tahun terakhir, gaya APA 7 melalui aplikasi pengelola referensi; setiap sitasi tercantum di daftar pustaka dan sebaliknya.</li>
<li>Identitas penulis telah dihapus dari naskah utama dan dikirim di Lembar Identitas Penulis.</li>
<li>Pernyataan kontribusi, konflik kepentingan, pendanaan, dan penggunaan AI generatif sudah diisi.</li>
<li>Penulis menyetujui pernyataan hak cipta dan lisensi CC BY-SA 4.0.</li>
</ol>`,
    rubrik: `<p>Journal Sahabat menerima tiga jenis naskah. Seluruh rubrik melalui telaah sejawat tanpa identitas ganda.</p>
<ul>
<li><strong>Artikel Penelitian</strong> — hasil penelitian empiris orisinal (kuantitatif, kualitatif, atau campuran) dengan sistematika IMRaD.</li>
<li><strong>Kajian Konseptual</strong> — telaah teoretis atau tinjauan pustaka sistematis yang menawarkan sintesis atau gagasan baru.</li>
<li><strong>Laporan Pengabdian</strong> — hasil kegiatan pengabdian dan pemberdayaan masyarakat yang disertai evaluasi dampak.</li>
</ul>`,
    telaah: `<p>Journal Sahabat menerapkan <strong>telaah sejawat tanpa identitas ganda</strong> (double-blind peer review): identitas penulis dan penelaah saling dirahasiakan.</p>
<ol>
<li><strong>Penyaringan awal</strong> (1–2 minggu) — editor memeriksa kesesuaian ruang lingkup, format, dan tingkat kemiripan.</li>
<li><strong>Telaah sejawat</strong> (4–6 minggu) — setiap naskah ditelaah oleh minimal dua penelaah sesuai bidang keahliannya.</li>
<li><strong>Keputusan editor</strong> — diterima, revisi minor, revisi mayor, atau ditolak.</li>
<li><strong>Revisi</strong> — penulis memperbaiki naskah paling lambat 2 minggu disertai tanggapan atas setiap masukan.</li>
<li><strong>Penyuntingan dan tata letak</strong> — penyuntingan bahasa, tata letak, dan pemeriksaan cetak coba oleh penulis.</li>
<li><strong>Terbit</strong> — artikel diterbitkan pada nomor yang dijadwalkan dan dapat diakses bebas.</li>
</ol>`,
    etika: `<p>Pernyataan etika publikasi Journal Sahabat mengacu pada pedoman <em>Committee on Publication Ethics</em> (COPE) dan berlaku bagi penulis, editor, dan penelaah.</p>
<h3>Penulis</h3>
<ul>
<li>Menjamin keaslian karya, keakuratan data, dan mencantumkan semua sumber yang digunakan.</li>
<li>Tidak melakukan plagiarisme, fabrikasi, falsifikasi, maupun publikasi ganda.</li>
<li>Menyatakan sumber pendanaan dan potensi konflik kepentingan.</li>
</ul>
<h3>Editor</h3>
<ul>
<li>Menilai naskah secara objektif tanpa membedakan latar belakang penulis.</li>
<li>Menjaga kerahasiaan naskah selama proses telaah.</li>
</ul>
<h3>Penelaah</h3>
<ul>
<li>Memberikan telaah yang objektif, konstruktif, dan tepat waktu.</li>
<li>Menolak penugasan bila memiliki konflik kepentingan.</li>
</ul>
<p>Artikel yang terbukti melanggar etika publikasi setelah terbit akan ditarik (retraksi) disertai pemberitahuan resmi.</p>`,
    plagiarisme: `<p>Setiap naskah yang masuk diperiksa tingkat kemiripannya dengan perangkat lunak antiplagiarisme sebelum dikirim ke penelaah dan sekali lagi sebelum terbit.</p>
<ul>
<li>Kemiripan <strong>≤ 20%</strong> (tidak termasuk daftar pustaka dan kutipan langsung yang ditandai) dapat diproses lebih lanjut.</li>
<li>Kemiripan 21–30% dikembalikan kepada penulis untuk diperbaiki.</li>
<li>Kemiripan &gt; 30%, plagiarisme dari satu sumber, atau plagiarisme diri yang berlebihan menyebabkan naskah ditolak.</li>
</ul>`,
    ai: `<p>Journal Sahabat mengikuti pedoman COPE tentang penggunaan kecerdasan artifisial (AI) dalam publikasi ilmiah.</p>
<ul>
<li>Perangkat AI generatif <strong>tidak dapat dicantumkan sebagai penulis</strong>, karena tidak dapat bertanggung jawab atas isi karya.</li>
<li>Penggunaan AI untuk membantu penyuntingan bahasa diperbolehkan, tetapi penulis tetap bertanggung jawab penuh atas keakuratan dan keaslian naskah.</li>
<li>Penggunaan AI dalam penulisan, analisis data, atau pembuatan gambar <strong>wajib dinyatakan</strong> pada bagian Pernyataan Penggunaan AI Generatif.</li>
<li>Penelaah dan editor tidak boleh mengunggah naskah yang sedang ditelaah ke layanan AI karena melanggar kerahasiaan.</li>
</ul>`,
    penarikan: `<p>Untuk menjaga keutuhan catatan ilmiah, artikel yang sudah terbit tidak dihapus. Perubahan dilakukan melalui mekanisme berikut sesuai pedoman COPE.</p>
<ul>
<li><strong>Koreksi (erratum)</strong> — diterbitkan bila terdapat kesalahan yang tidak memengaruhi simpulan.</li>
<li><strong>Retraksi</strong> — dilakukan bila terbukti terjadi plagiarisme, fabrikasi atau falsifikasi data, publikasi ganda, atau pelanggaran etika berat. Artikel tetap dapat diakses dengan tanda RETRAKSI disertai pemberitahuan alasan.</li>
<li><strong>Penarikan oleh penulis</strong> — hanya dapat diajukan sebelum artikel diterima untuk terbit, melalui surat resmi kepada redaksi beserta alasannya.</li>
</ul>`,
    akses: `<p>Journal Sahabat menyediakan <strong>akses terbuka langsung</strong> terhadap seluruh isinya, berdasarkan prinsip bahwa penyebaran hasil penelitian secara bebas mendukung pertukaran pengetahuan secara global. Pembaca dapat membaca, mengunduh, menyalin, mendistribusikan, dan mencetak artikel tanpa meminta izin terlebih dahulu, selama sumbernya dikutip dengan benar.</p>`,
    pengarsipan: `<p>Seluruh artikel yang terbit disimpan secara permanen di server penerbit dan dapat diakses melalui halaman Arsip. Metadata setiap artikel disediakan dalam format yang dapat dipanen mesin pencari ilmiah (Google Scholar). Redaksi juga mendorong penulis menyimpan versi terbit di repositori institusinya masing-masing.</p>`,
    hakCipta: `<p>Penulis memegang hak cipta atas karyanya dan memberikan hak publikasi pertama kepada Journal Sahabat. Artikel dilisensikan di bawah <strong>Creative Commons Atribusi-BerbagiSerupa 4.0 Internasional (CC BY-SA 4.0)</strong>, sehingga pihak lain boleh berbagi dan mengadaptasi karya dengan mencantumkan atribusi kepada penulis dan publikasi pertamanya di jurnal ini.</p>`,
    biaya: `<p>Journal Sahabat <strong>tidak memungut biaya</strong> pengiriman naskah, telaah, maupun publikasi (APC Rp0) bagi penulis.</p>`,
    privasi: `<p>Nama dan alamat email yang dimasukkan ke jurnal ini hanya digunakan untuk keperluan penerbitan dan tidak akan diberikan kepada pihak lain atau digunakan untuk tujuan lain.</p>`,
  },
};

/* --------------------------------------------------------------- bantuan --- */

const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function toProfil(raw: Record<string, unknown> | undefined): ProfilJurnal {
  if (!raw) return DEFAULT_PROFIL;
  const d = DEFAULT_PROFIL;
  const keb = (raw.kebijakan ?? {}) as Record<string, unknown>;
  const pick = (k: keyof ProfilJurnal) => (typeof raw[k] === "string" ? (raw[k] as string) : (d[k] as string));
  return {
    nama: pick("nama") || d.nama,
    singkatan: pick("singkatan"),
    tagline: pick("tagline"),
    deskripsi: pick("deskripsi"),
    penerbit: pick("penerbit"),
    issnCetak: pick("issnCetak"),
    issnOnline: pick("issnOnline"),
    doiPrefix: pick("doiPrefix"),
    frekuensi: pick("frekuensi"),
    bahasa: pick("bahasa"),
    lisensi: pick("lisensi"),
    emailRedaksi: pick("emailRedaksi"),
    sampul: pick("sampul"),
    templatUrl: pick("templatUrl"),
    akreditasi: pick("akreditasi"),
    skAkreditasi: pick("skAkreditasi"),
    sertifikatUrl: pick("sertifikatUrl"),
    alamat: pick("alamat"),
    kontakNama: pick("kontakNama"),
    kontakTelepon: pick("kontakTelepon"),
    pengindeks: Array.isArray(raw.pengindeks)
      ? raw.pengindeks.map((x) => {
          const o = (x ?? {}) as Record<string, unknown>;
          return { nama: str(o.nama, 80), url: str(o.url, 400) };
        })
      : d.pengindeks,
    pengumuman: Array.isArray(raw.pengumuman)
      ? raw.pengumuman.map((x) => {
          const o = (x ?? {}) as Record<string, unknown>;
          return { judul: str(o.judul, 200), tanggal: str(o.tanggal, 10), isi: str(o.isi, 2000) };
        })
      : d.pengumuman,
    bagian: Array.isArray(raw.bagian) ? raw.bagian.filter((x): x is string => typeof x === "string") : d.bagian,
    tim: Array.isArray(raw.tim)
      ? raw.tim.map((t) => {
          const o = (t ?? {}) as Record<string, unknown>;
          return {
            nama: str(o.nama, 160),
            peran: str(o.peran, 120),
            afiliasi: str(o.afiliasi, 200),
            orcid: str(o.orcid, 200),
            sinta: str(o.sinta, 200),
            scopus: str(o.scopus, 200),
            scholar: str(o.scholar, 300),
          };
        })
      : d.tim,
    kebijakan: Object.fromEntries(
      KEBIJAKAN.map(({ key }) => [key, typeof keb[key] === "string" ? (keb[key] as string) : d.kebijakan[key]]),
    ) as Record<KebijakanKey, string>,
  };
}

function toTerbitan(id: string, v: Record<string, unknown>): Terbitan {
  return {
    id,
    volume: num(v.volume),
    nomor: num(v.nomor),
    tahun: num(v.tahun),
    bulan: str(v.bulan, 20),
    judul: str(v.judul, 200),
    sampul: str(v.sampul, 600),
    terbit: v.terbit === true,
    tanggalTerbit: str(v.tanggalTerbit, 10),
  };
}

function toArtikel(id: string, v: Record<string, unknown>): Artikel {
  return {
    id,
    terbitanId: str(v.terbitanId, 60),
    terbit: v.terbit === true,
    bagian: str(v.bagian, 80),
    urutan: num(v.urutan),
    judul: str(v.judul, 400),
    judulEn: str(v.judulEn, 400),
    penulis: Array.isArray(v.penulis)
      ? v.penulis.map((p) => {
          const o = (p ?? {}) as Record<string, unknown>;
          return { nama: str(o.nama, 160), afiliasi: str(o.afiliasi, 240), email: str(o.email, 160), orcid: str(o.orcid, 40) };
        })
      : [],
    abstrak: str(v.abstrak, 6000),
    abstract: str(v.abstract, 6000),
    kataKunci: str(v.kataKunci, 400),
    keywords: str(v.keywords, 400),
    halaman: str(v.halaman, 20),
    doi: str(v.doi, 200),
    pdf: str(v.pdf, 1000),
    referensi: str(v.referensi, 40000),
    diterima: str(v.diterima, 10),
    direvisi: str(v.direvisi, 10),
    disetujui: str(v.disetujui, 10),
    dilihat: num(v.dilihat),
    diunduh: num(v.diunduh),
  };
}

/** "Vol. 2 No. 1 (2026)" */
export const labelTerbitan = (t: Pick<Terbitan, "volume" | "nomor" | "tahun">) => `Vol. ${t.volume} No. ${t.nomor} (${t.tahun})`;

export const urutTerbitan = (list: Terbitan[]) =>
  [...list].sort((a, b) => b.tahun - a.tahun || b.volume - a.volume || b.nomor - a.nomor);

export const urutArtikel = (list: Artikel[], bagian: string[] = []) =>
  [...list].sort((a, b) => {
    const ia = bagian.indexOf(a.bagian);
    const ib = bagian.indexOf(b.bagian);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.urutan - b.urutan || a.judul.localeCompare(b.judul);
  });

export const daftarKata = (s: string) =>
  s
    .split(/[;,]/)
    .map((x) => x.trim())
    .filter(Boolean);

export const namaPenulis = (a: Pick<Artikel, "penulis">) => a.penulis.map((p) => p.nama).filter(Boolean);

export const doiUrl = (doi: string) => {
  const d = doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return d ? `https://doi.org/${d}` : "";
};

/** "Muhammad Fulan Hakim" → "Hakim, M. F." (format APA). */
function namaApa(nama: string): string {
  const w = nama.trim().split(/\s+/).filter(Boolean);
  if (w.length <= 1) return w[0] ?? "";
  const last = w.at(-1)!;
  return `${last}, ${w
    .slice(0, -1)
    .map((x) => `${x[0].toUpperCase()}.`)
    .join(" ")}`;
}

export function sitasiApa(a: Artikel, t: Terbitan, namaJurnal: string): string {
  const n = namaPenulis(a).map(namaApa);
  const penulis = n.length <= 1 ? (n[0] ?? "") : n.length === 2 ? `${n[0]}, & ${n[1]}` : `${n.slice(0, -1).join(", ")}, & ${n.at(-1)}`;
  const doi = doiUrl(a.doi);
  return `${penulis} (${t.tahun}). ${a.judul.replace(/\.$/, "")}. ${namaJurnal}, ${t.volume}(${t.nomor})${a.halaman ? `, ${a.halaman}` : ""}.${doi ? ` ${doi}` : ""}`;
}

export function sitasiBibtex(a: Artikel, t: Terbitan, namaJurnal: string): string {
  const first = (namaPenulis(a)[0] ?? "anonim").split(/\s+/).at(-1)!.toLowerCase().replace(/[^a-z]/g, "");
  const f = [
    `  title = {${a.judul}}`,
    `  author = {${namaPenulis(a).join(" and ")}}`,
    `  journal = {${namaJurnal}}`,
    `  volume = {${t.volume}}`,
    `  number = {${t.nomor}}`,
    a.halaman && `  pages = {${a.halaman.replace(/[–—-]/, "--")}}`,
    `  year = {${t.tahun}}`,
    a.doi && `  doi = {${a.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}}`,
  ].filter(Boolean);
  return `@article{${first}${t.tahun},\n${f.join(",\n")}\n}`;
}

/* --------------------------------------------------------------- publik --- */

export async function getProfilJurnal(): Promise<ProfilJurnal> {
  const snap = await getDoc(doc(db(), "config", "jurnal"));
  return toProfil(snap.exists() ? snap.data() : undefined);
}

export async function listTerbitanPublik(): Promise<Terbitan[]> {
  const snap = await getDocs(query(collection(db(), "jurnal_terbitan"), where("terbit", "==", true)));
  return urutTerbitan(snap.docs.map((d) => toTerbitan(d.id, d.data())));
}

const idSah = (id: string) => /^[A-Za-z0-9_-]{4,60}$/.test(id);

async function getOrNull<T>(path: string, id: string, map: (id: string, v: Record<string, unknown>) => T): Promise<T | null> {
  if (!idSah(id)) return null;
  try {
    const snap = await getDoc(doc(db(), path, id));
    return snap.exists() ? map(snap.id, snap.data()) : null;
  } catch (e) {
    if ((e as { code?: string })?.code === "permission-denied") return null;
    throw e;
  }
}

export const getTerbitan = (id: string) => getOrNull("jurnal_terbitan", id, toTerbitan);
export const getArtikel = (id: string) => getOrNull("jurnal_artikel", id, toArtikel);

export async function listArtikelTerbitan(terbitanId: string): Promise<Artikel[]> {
  const snap = await getDocs(
    query(collection(db(), "jurnal_artikel"), where("terbit", "==", true), where("terbitanId", "==", terbitanId)),
  );
  return snap.docs.map((d) => toArtikel(d.id, d.data()));
}

/** Seluruh artikel yang sudah terbit (untuk pencarian, kata kunci, dan terpopuler). */
export async function listArtikelPublik(): Promise<Artikel[]> {
  const snap = await getDocs(query(collection(db(), "jurnal_artikel"), where("terbit", "==", true)));
  return snap.docs.map((d) => toArtikel(d.id, d.data()));
}

/**
 * Catat satu kali dilihat/diunduh per sesi peramban. Aturan Firestore hanya
 * mengizinkan publik menaikkan satu penghitung tepat +1 pada artikel terbit.
 */
export async function catatStatistik(id: string, jenis: "dilihat" | "diunduh"): Promise<boolean> {
  const key = `jurnal:${jenis}:${id}`;
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    /* sessionStorage tidak tersedia */
  }
  try {
    await updateDoc(doc(db(), "jurnal_artikel", id), { [jenis]: increment(1) });
    return true;
  } catch {
    return false;
  }
}

/** Cocokkan kata pencarian dengan judul, penulis, kata kunci, dan abstrak. */
export function cocok(a: Artikel, q: string): boolean {
  const kata = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!kata.length) return true;
  const teks = [a.judul, a.judulEn, a.kataKunci, a.keywords, a.abstrak, a.abstract, ...a.penulis.map((p) => `${p.nama} ${p.afiliasi}`)]
    .join(" ")
    .toLowerCase();
  return kata.every((k) => teks.includes(k));
}

/** Tautan profil peneliti: terima ID polos atau URL lengkap. */
export function tautanProfil(jenis: "orcid" | "sinta" | "scopus" | "scholar", v: string): string {
  const x = v.trim();
  if (!x) return "";
  if (/^https?:\/\//i.test(x)) return x;
  switch (jenis) {
    case "orcid":
      return `https://orcid.org/${x}`;
    case "sinta":
      return `https://sinta.kemdiktisaintek.go.id/authors/profile/${x}`;
    case "scopus":
      return `https://www.scopus.com/authid/detail.uri?authorId=${x}`;
    case "scholar":
      return `https://scholar.google.com/citations?user=${x}`;
  }
}

/** Hitung satu kunjungan beranda jurnal per sesi peramban. */
export async function catatKunjungan(): Promise<void> {
  try {
    if (sessionStorage.getItem("jurnal:kunjungan")) return;
    sessionStorage.setItem("jurnal:kunjungan", "1");
  } catch {
    return;
  }
  const ref = doc(db(), "jurnal_statistik", "kunjungan");
  try {
    await updateDoc(ref, { total: increment(1) });
  } catch {
    // Dokumen belum ada: kunjungan pertama membuatnya
    await setDoc(ref, { total: 1 }).catch(() => undefined);
  }
}

export async function getKunjungan(): Promise<number> {
  const snap = await getDoc(doc(db(), "jurnal_statistik", "kunjungan"));
  return snap.exists() ? num(snap.data().total) : 0;
}

/* ------------------------------------------------- kesiapan akreditasi --- */

export type ButirKesiapan = { judul: string; ok: boolean; catatan: string; wajib: boolean };

/**
 * Pemeriksaan mandiri berdasarkan syarat dan unsur penilaian akreditasi yang
 * umum dipakai ARJUNA. Ini alat bantu, bukan penilaian resmi.
 */
export function cekKesiapan(p: ProfilJurnal, terbitan: Terbitan[], artikel: Artikel[]): ButirKesiapan[] {
  const terbit = terbitan.filter((t) => t.terbit);
  const artTerbit = artikel.filter((a) => a.terbit);
  const perNomor = terbit.map((t) => artTerbit.filter((a) => a.terbitanId === t.id).length);
  const redaksi = p.tim.filter((t) => !isPenelaah(t.peran));
  const penelaah = p.tim.filter((t) => isPenelaah(t.peran));
  const inst = (l: AnggotaRedaksi[]) => new Set(l.map((t) => t.afiliasi.trim().toLowerCase()).filter(Boolean)).size;
  const tanpaDoi = artTerbit.filter((a) => !a.doi.trim()).length;
  const tanpaPdf = artTerbit.filter((a) => !a.pdf.trim()).length;
  const tanpaAbstractEn = artTerbit.filter((a) => !a.abstract.trim()).length;
  const tahunIni = new Date().getFullYear();
  const pustakaBaru = artTerbit.map((a) => {
    const thn = [...a.referensi.matchAll(/\((\d{4})[a-z]?\)/g)].map((m) => Number(m[1]));
    return thn.length ? thn.filter((t) => t >= tahunIni - 10).length / thn.length : 1;
  });
  const rataBaru = pustakaBaru.length ? pustakaBaru.reduce((x, y) => x + y, 0) / pustakaBaru.length : 0;
  const indeks = p.pengindeks.map((x) => x.nama.toLowerCase()).join(" ");
  const keb = (k: KebijakanKey) => p.kebijakan[k].replace(/<[^>]+>/g, "").trim().length > 40;

  return [
    { judul: "e-ISSN terdaftar", ok: !!p.issnOnline.trim(), catatan: p.issnOnline || "Ajukan e-ISSN ke ISSN BRIN (issn.brin.go.id).", wajib: true },
    { judul: "DOI pada setiap artikel", ok: !!p.doiPrefix.trim() && artTerbit.length > 0 && tanpaDoi === 0, catatan: !p.doiPrefix ? "Isi prefiks DOI (mis. dari Crossref)." : tanpaDoi ? `${tanpaDoi} artikel terbit belum ber-DOI.` : "Lengkap.", wajib: true },
    { judul: "Dewan redaksi dari ≥ 2 institusi", ok: inst(redaksi) >= 2, catatan: `${redaksi.length} orang dari ${inst(redaksi)} institusi.`, wajib: true },
    { judul: "Etika publikasi tercantum di situs", ok: keb("etika"), catatan: "Halaman Tentang › Etika Publikasi.", wajib: true },
    { judul: "Telaah sejawat (proses review) dijelaskan", ok: keb("telaah"), catatan: "Halaman Tentang › Proses Telaah Sejawat.", wajib: true },
    { judul: "Fokus & ruang lingkup jelas", ok: keb("fokus"), catatan: "Halaman Tentang › Fokus & Ruang Lingkup.", wajib: true },
    { judul: "Mitra bestari dari beragam institusi", ok: inst(penelaah) >= 2, catatan: `${penelaah.length} penelaah dari ${inst(penelaah)} institusi. Makin beragam (termasuk luar negeri) makin baik.`, wajib: false },
    { judul: "Minimal 2 nomor sudah terbit", ok: terbit.length >= 2, catatan: `${terbit.length} nomor terbit.`, wajib: false },
    { judul: "Setiap nomor berisi ≥ 5 artikel", ok: perNomor.length > 0 && perNomor.every((n) => n >= 5), catatan: perNomor.length ? `Isi per nomor: ${perNomor.join(", ")} artikel.` : "Belum ada nomor terbit.", wajib: false },
    { judul: "Semua artikel punya PDF", ok: artTerbit.length > 0 && tanpaPdf === 0, catatan: tanpaPdf ? `${tanpaPdf} artikel tanpa PDF.` : artTerbit.length ? "Lengkap." : "Belum ada artikel.", wajib: false },
    { judul: "Abstrak bahasa Inggris tersedia", ok: artTerbit.length > 0 && tanpaAbstractEn === 0, catatan: tanpaAbstractEn ? `${tanpaAbstractEn} artikel tanpa abstract.` : artTerbit.length ? "Lengkap." : "Belum ada artikel.", wajib: false },
    { judul: "≥ 80% pustaka terbitan 10 tahun terakhir", ok: artTerbit.length > 0 && rataBaru >= 0.8, catatan: artTerbit.length ? `Rata-rata ${Math.round(rataBaru * 100)}% (dihitung dari tahun dalam kurung pada daftar pustaka).` : "Belum ada artikel.", wajib: false },
    { judul: "Terindeks Google Scholar", ok: indeks.includes("scholar"), catatan: "Tambahkan di Pengindeks setelah profil Google Scholar jurnal dibuat.", wajib: false },
    { judul: "Terindeks GARUDA", ok: indeks.includes("garuda"), catatan: "Daftarkan jurnal ke garuda.kemdiktisaintek.go.id.", wajib: false },
    { judul: "Email & alamat redaksi", ok: !!p.emailRedaksi.trim() && !!p.alamat.trim(), catatan: "Diperlukan pada halaman Kontak.", wajib: false },
    { judul: "Kebijakan plagiarisme, AI & retraksi", ok: keb("plagiarisme") && keb("ai") && keb("penarikan"), catatan: "Halaman Tentang.", wajib: false },
  ];
}

/* ------------------------------------------------------- gaya sitasi lain --- */

const bersihDoi = (doi: string) => doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");

function pisahNama(nama: string) {
  const w = nama.trim().split(/\s+/).filter(Boolean);
  return { depan: w.slice(0, -1), belakang: w.at(-1) ?? "" };
}

export type GayaSitasi = "apa" | "mla" | "chicago" | "ieee" | "harvard" | "bibtex";
export const GAYA_SITASI: { key: GayaSitasi; label: string }[] = [
  { key: "apa", label: "APA" },
  { key: "mla", label: "MLA" },
  { key: "chicago", label: "Chicago" },
  { key: "ieee", label: "IEEE" },
  { key: "harvard", label: "Harvard" },
  { key: "bibtex", label: "BibTeX" },
];

export function sitasi(gaya: GayaSitasi, a: Artikel, t: Terbitan, jurnal: string): string {
  const nama = namaPenulis(a);
  const judul = a.judul.replace(/\.$/, "");
  const doi = doiUrl(a.doi);
  const hlm = a.halaman;
  switch (gaya) {
    case "apa":
      return sitasiApa(a, t, jurnal);
    case "bibtex":
      return sitasiBibtex(a, t, jurnal);
    case "mla": {
      const n0 = nama[0] ? `${pisahNama(nama[0]).belakang}, ${pisahNama(nama[0]).depan.join(" ")}`.replace(/, $/, "") : "";
      const pen = nama.length > 2 ? `${n0}, et al.` : nama.length === 2 ? `${n0}, and ${nama[1]}` : n0;
      return `${pen}. \u201c${judul}.\u201d ${jurnal}, vol. ${t.volume}, no. ${t.nomor}, ${t.tahun}${hlm ? `, pp. ${hlm}` : ""}${doi ? `, ${doi}` : ""}.`;
    }
    case "chicago": {
      const n0 = nama[0] ? `${pisahNama(nama[0]).belakang}, ${pisahNama(nama[0]).depan.join(" ")}`.replace(/, $/, "") : "";
      const rest = nama.slice(1);
      const pen = !rest.length ? n0 : rest.length === 1 ? `${n0}, and ${rest[0]}` : `${n0}, ${rest.slice(0, -1).join(", ")}, and ${rest.at(-1)}`;
      return `${pen}. \u201c${judul}.\u201d ${jurnal} ${t.volume}, no. ${t.nomor} (${t.tahun})${hlm ? `: ${hlm}` : ""}.${doi ? ` ${doi}.` : ""}`;
    }
    case "ieee": {
      const ini = nama.map((n) => {
        const { depan, belakang } = pisahNama(n);
        return `${depan.map((x) => `${x[0]}.`).join(" ")} ${belakang}`.trim();
      });
      const pen = ini.length > 2 ? `${ini.slice(0, -1).join(", ")}, and ${ini.at(-1)}` : ini.join(" and ");
      return `${pen}, \u201c${judul},\u201d ${jurnal}, vol. ${t.volume}, no. ${t.nomor}${hlm ? `, pp. ${hlm}` : ""}, ${t.tahun}${a.doi ? `, doi: ${bersihDoi(a.doi)}` : ""}.`;
    }
    case "harvard": {
      const bel = nama.map((n) => {
        const { depan, belakang } = pisahNama(n);
        return `${belakang}, ${depan.map((x) => `${x[0]}.`).join("")}`.replace(/, $/, "");
      });
      const pen = bel.length > 1 ? `${bel.slice(0, -1).join(", ")} and ${bel.at(-1)}` : (bel[0] ?? "");
      return `${pen} (${t.tahun}) \u2018${judul}\u2019, ${jurnal}, ${t.volume}(${t.nomor})${hlm ? `, pp. ${hlm}` : ""}.${doi ? ` doi: ${bersihDoi(a.doi)}.` : ""}`;
    }
  }
}

/** Ekspor RIS (EndNote, Mendeley, Zotero). */
export function risArtikel(a: Artikel, t: Terbitan, jurnal: string): string {
  const [sp, ep] = a.halaman.split(/[–—-]/).map((x) => x.trim());
  const l = [
    "TY  - JOUR",
    `TI  - ${a.judul}`,
    ...namaPenulis(a).map((n) => {
      const { depan, belakang } = pisahNama(n);
      return `AU  - ${belakang}${depan.length ? `, ${depan.join(" ")}` : ""}`;
    }),
    `JO  - ${jurnal}`,
    `VL  - ${t.volume}`,
    `IS  - ${t.nomor}`,
    `PY  - ${t.tahun}`,
    sp && `SP  - ${sp}`,
    ep && `EP  - ${ep}`,
    a.doi && `DO  - ${bersihDoi(a.doi)}`,
    a.abstrak && `AB  - ${a.abstrak.replace(/\s+/g, " ")}`,
    ...daftarKata(a.kataKunci).map((k) => `KW  - ${k}`),
    a.pdf && `L1  - ${a.pdf}`,
    "ER  - ",
  ].filter(Boolean);
  return l.join("\r\n");
}

/* ----------------------------------------------------------------- admin --- */

export async function saveProfilJurnal(p: ProfilJurnal): Promise<void> {
  await setDoc(doc(db(), "config", "jurnal"), {
    ...p,
    bagian: p.bagian.map((b) => b.trim()).filter(Boolean),
    tim: p.tim
      .map((t) => ({
        nama: t.nama.trim(),
        peran: t.peran.trim(),
        afiliasi: t.afiliasi.trim(),
        orcid: t.orcid.trim(),
        sinta: t.sinta.trim(),
        scopus: t.scopus.trim(),
        scholar: t.scholar.trim(),
      }))
      .filter((t) => t.nama),
    pengindeks: p.pengindeks.map((x) => ({ nama: x.nama.trim(), url: x.url.trim() })).filter((x) => x.nama),
    pengumuman: p.pengumuman.map((x) => ({ judul: x.judul.trim(), tanggal: x.tanggal, isi: x.isi.trim() })).filter((x) => x.judul),
    templatUrl: p.templatUrl.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function listTerbitanAdmin(): Promise<Terbitan[]> {
  const snap = await getDocs(collection(db(), "jurnal_terbitan"));
  return urutTerbitan(snap.docs.map((d) => toTerbitan(d.id, d.data())));
}

export async function listArtikelAdmin(terbitanId: string): Promise<Artikel[]> {
  const snap = await getDocs(query(collection(db(), "jurnal_artikel"), where("terbitanId", "==", terbitanId)));
  return snap.docs.map((d) => toArtikel(d.id, d.data()));
}

export const newId = () => doc(collection(db(), "jurnal_terbitan")).id;

export async function saveTerbitan(t: Terbitan): Promise<void> {
  const { id, ...rest } = t;
  await setDoc(doc(db(), "jurnal_terbitan", id), { ...rest, judul: rest.judul.trim(), updatedAt: serverTimestamp() });
}

/** Terbitkan/tarik satu nomor beserta seluruh artikelnya dalam satu batch. */
export async function setTerbitTerbitan(t: Terbitan, terbit: boolean, artikel: Artikel[]): Promise<void> {
  const b = writeBatch(db());
  const tanggal = terbit && !t.tanggalTerbit ? new Date().toISOString().slice(0, 10) : t.tanggalTerbit;
  b.update(doc(db(), "jurnal_terbitan", t.id), { terbit, tanggalTerbit: tanggal, updatedAt: serverTimestamp() });
  for (const a of artikel) b.update(doc(db(), "jurnal_artikel", a.id), { terbit });
  await b.commit();
}

export async function hapusTerbitan(id: string): Promise<void> {
  await deleteDoc(doc(db(), "jurnal_terbitan", id));
}

export const EMPTY_ARTIKEL = (terbitanId: string, terbit: boolean, bagian: string): Artikel => ({
  id: "",
  terbitanId,
  terbit,
  bagian,
  urutan: 0,
  judul: "",
  judulEn: "",
  penulis: [{ nama: "", afiliasi: "", email: "", orcid: "" }],
  abstrak: "",
  abstract: "",
  kataKunci: "",
  keywords: "",
  halaman: "",
  doi: "",
  pdf: "",
  referensi: "",
  diterima: "",
  direvisi: "",
  disetujui: "",
  dilihat: 0,
  diunduh: 0,
});

export function validateArtikel(a: Artikel): string | null {
  if (!a.judul.trim()) return "Judul artikel wajib diisi.";
  if (!a.penulis.some((p) => p.nama.trim())) return "Minimal satu penulis wajib diisi.";
  if (!a.abstrak.trim()) return "Abstrak wajib diisi.";
  if (a.pdf && !/^https?:\/\//i.test(a.pdf.trim())) return "Tautan PDF harus diawali http:// atau https://.";
  return null;
}

export async function saveArtikel(a: Artikel): Promise<string> {
  const id = a.id || doc(collection(db(), "jurnal_artikel")).id;
  // Penghitung dilihat/diunduh tidak ikut ditulis agar tidak tertimpa
  const { id: _omit, dilihat: _v, diunduh: _d, ...rest } = a;
  void _omit;
  void _v;
  void _d;
  await setDoc(doc(db(), "jurnal_artikel", id), {
    ...rest,
    judul: rest.judul.trim(),
    judulEn: rest.judulEn.trim(),
    pdf: rest.pdf.trim(),
    doi: rest.doi.trim(),
    penulis: rest.penulis
      .map((p) => ({ nama: p.nama.trim(), afiliasi: p.afiliasi.trim(), email: p.email.trim(), orcid: p.orcid.trim() }))
      .filter((p) => p.nama),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  return id;
}

export async function hapusArtikel(id: string): Promise<void> {
  await deleteDoc(doc(db(), "jurnal_artikel", id));
}

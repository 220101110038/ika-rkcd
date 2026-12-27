export default function FirebaseNotice() {
  return (
    <div className="card p-6 text-sm leading-relaxed text-ink/80">
      <p className="font-display font-bold text-gold-700">Firebase belum dikonfigurasi</p>
      <p className="mt-2">
        Salin <code className="font-mono text-navy-700">.env.local.example</code> menjadi{" "}
        <code className="font-mono text-navy-700">.env.local</code>, isi variabel{" "}
        <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code>, lalu jalankan ulang server. Panduan lengkap ada di README.md.
      </p>
    </div>
  );
}

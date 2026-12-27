/* eslint-disable @next/next/no-img-element -- pas foto dari Cloudinary / data URL */
import Image from "next/image";
import type { CSSProperties, Ref } from "react";
import { LOGO } from "@/components/Logos";
import type { BlankoKartu } from "@/lib/blanko";
import { pasFotoUrl } from "@/lib/cloudinary";
import { isiKartu, qrValue } from "@/lib/kta";
import type { PublicAnggota, SiteSettings } from "@/lib/types";
import KartuBlanko from "./KartuBlanko";
import QrCode from "./QrCode";

/*
 * Desain mengikuti berkas resmi "KTA IKA-PMII Rayon Kawah Chondrodimuko".
 * Semua posisi memakai satuan kanvas desain (1378 × 868) yang dikonversi ke cqw,
 * sehingga kartu tetap proporsional di layar berapa pun dan tajam saat diekspor.
 */
const W = 1378;
const H = 868;
const u = (n: number) => `${((n / W) * 100).toFixed(3)}cqw`;

const C = {
  navy: "#0d1b5c",
  band: "#0f3d9e",
  sky: "#0a78e3",
  blue: "#0b3a9a",
  ink: "#0f1c3f",
  gold: "#fecc05",
  photo: "#dce8f7",
};

const OSWALD = "var(--font-oswald), 'Oswald', 'Arial Narrow', sans-serif";
const SOURCE = "var(--font-source), 'Source Sans 3', 'Segoe UI', sans-serif";

type Props = {
  data: PublicAnggota;
  settings: SiteSettings;
  origin: string;
  flipped?: boolean;
  frontRef?: Ref<HTMLDivElement>;
  backRef?: Ref<HTMLDivElement>;
  /** Blanko unggahan admin; bila kosong dipakai desain bawaan */
  blanko?: BlankoKartu | null;
};

/** KTA dua sisi (depan/belakang) berukuran ID-1 (85,6 × 54 mm). */
export default function KartuAnggota({ data, settings, origin, flipped = false, frontRef, backRef, blanko }: Props) {
  const isi = isiKartu(data);
  const watermark =
    data.status === "Terverifikasi" ? null : data.status === "Nonaktif" ? "NONAKTIF" : "BELUM TERVERIFIKASI";
  const ketentuan = settings.ktaKetentuan
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="flip-scene @container mx-auto w-full max-w-[560px]">
      <div className={`flip-card relative aspect-[1378/868] ${flipped ? "is-flipped" : ""}`}>
        {/* ================================ DEPAN ================================ */}
        <div className="flip-face absolute inset-0">
          <Face innerRef={frontRef} label={`KTA ${data.nama}, sisi depan`}>
            {blanko ? (
              <KartuBlanko blanko={blanko} sisi="depan" isi={isi} qr={qrValue(data.nia, origin)} />
            ) : (
              <>
                <FrontArt />

                <Logo left={57} top={37} size={157} />
                <Text left={243} top={40} size={70} font={OSWALD} weight={700} color={C.gold}>
                  IKA-PMII
                </Text>
                <Text left={243} top={117} size={37} font={OSWALD} weight={600} color="#fff">
                  RAYON &ldquo;KAWAH&rdquo; CHONDRODIMUKO
                </Text>
                <Text left={243} top={159} size={23} font={SOURCE} weight={600} color="#fff" italic width={760} nowrap>
                  Alamat: {settings.ktaAlamat}
                </Text>

                {/* Pas foto */}
                <div
                  className="absolute overflow-hidden"
                  style={{ left: u(57), top: u(332), width: u(302), height: u(403), border: `${u(6)} solid ${C.blue}`, background: C.photo }}
                >
                  {isi.foto ? (
                    <img
                      src={pasFotoUrl(isi.foto, 360)}
                      data-hd={pasFotoUrl(isi.foto, 1000, true)}
                      alt={`Pas foto ${data.nama}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-full w-full items-center justify-center"
                      style={{ fontFamily: SOURCE, fontWeight: 600, fontSize: u(24), color: C.blue }}
                    >
                      Foto 3 × 4
                    </span>
                  )}
                </div>

                <Text left={400} top={326} size={52} font={OSWALD} weight={700} color={C.blue} spacing="0.2em" nowrap>
                  {(settings.ktaJudul || "Kartu Tanda Anggota").toUpperCase()}
                </Text>

                <Row top={420} label="No. Anggota" value={data.nia} strong />
                <Row top={487} label="Nama" value={data.nama} strong />
                <Row top={554} label="Tempat/Tgl Lahir" value={isi.ttl} />
                <Row top={620} label="Alamat" value={isi.alamat} wrap />
                <Row top={687} label="Angkatan" value={isi.angkatan} />
              </>
            )}

            {watermark && <Watermark text={watermark} />}
          </Face>
        </div>

        {/* =============================== BELAKANG =============================== */}
        <div className="flip-face flip-back absolute inset-0">
          <Face innerRef={backRef} label={`KTA ${data.nama}, sisi belakang`}>
            {blanko ? (
              <KartuBlanko blanko={blanko} sisi="belakang" isi={isi} qr={qrValue(data.nia, origin)} />
            ) : (
              <>
                <BackArt />

                <Logo left={414} top={18} size={124} />
                <Text left={563} top={30} size={58} font={OSWALD} weight={700} color={C.gold}>
                  IKA-PMII
                </Text>
                <Text left={563} top={96} size={32} font={OSWALD} weight={600} color="#fff">
                  RAYON &ldquo;KAWAH&rdquo; CHONDRODIMUKO
                </Text>

                <Text left={0} top={228} width={W} size={48} font={OSWALD} weight={700} color={C.blue} spacing="0.2em" center>
                  {(settings.ktaTujuanJudul || "Tujuan PMII").toUpperCase()}
                </Text>
                <Text left={100} top={294} width={W - 200} size={27} font={SOURCE} weight={400} color={C.ink} center lineHeight={1.36}>
                  {settings.ktaTujuan}
                </Text>

                <Signer centerX={390} name={settings.ktaKetua || "[Nama Ketua]"} role={settings.ktaJabatanKetua} />
                <Signer centerX={988} name={settings.ktaSekretaris || "[Nama Sekretaris]"} role={settings.ktaJabatanSekretaris} />

                <ol
                  className="absolute"
                  style={{ left: u(62), top: u(642), width: u(1040), fontFamily: SOURCE, fontSize: u(24), lineHeight: 1.52, color: C.ink }}
                >
                  {ketentuan.map((k, i) => (
                    <li key={i} className="truncate">
                      {i + 1}. {k}
                    </li>
                  ))}
                </ol>

                {/* QR code verifikasi */}
                <div
                  className="absolute bg-white"
                  style={{ left: u(1127), top: u(617), width: u(196), height: u(196), border: `${u(6)} solid ${C.blue}`, padding: u(8) }}
                >
                  <QrCode value={qrValue(data.nia, origin)} className="block h-full w-full" label={`QR cek data ${data.nama}`} />
                </div>
              </>
            )}

            {watermark && <Watermark text={watermark} />}
          </Face>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- bagian kecil --- */

function Face({ innerRef, label, children }: { innerRef?: Ref<HTMLDivElement>; label: string; children: React.ReactNode }) {
  return (
    <div
      ref={innerRef}
      role="group"
      aria-label={label}
      className="@container relative isolate h-full w-full overflow-hidden rounded-[2.2cqw] bg-white shadow-[0_10px_30px_-12px_rgb(11_22_71/0.35)] ring-1 ring-ink/10"
    >
      {children}
    </div>
  );
}

function Text({
  left,
  top,
  size,
  font,
  weight,
  color,
  children,
  width,
  italic,
  spacing,
  center,
  nowrap,
  lineHeight = 1.15,
}: {
  left: number;
  top: number;
  size: number;
  font: string;
  weight: number;
  color: string;
  children: React.ReactNode;
  width?: number;
  italic?: boolean;
  spacing?: string;
  center?: boolean;
  nowrap?: boolean;
  lineHeight?: number;
}) {
  const style: CSSProperties = {
    left: u(left),
    top: u(top),
    width: width ? u(width) : undefined,
    fontFamily: font,
    fontWeight: weight,
    fontSize: u(size),
    lineHeight,
    color,
    fontStyle: italic ? "italic" : undefined,
    letterSpacing: spacing,
    textAlign: center ? "center" : undefined,
  };
  return (
    <p className={`absolute ${nowrap ? "truncate whitespace-nowrap" : ""}`} style={style}>
      {children}
    </p>
  );
}

function Row({ top, label, value, strong, wrap }: { top: number; label: string; value: string; strong?: boolean; wrap?: boolean }) {
  const base: CSSProperties = { fontFamily: SOURCE, color: C.ink, lineHeight: 1.15 };
  return (
    <div className="absolute flex items-start" style={{ left: u(400), top: u(top), width: u(950) }}>
      <span className="shrink-0" style={{ ...base, width: u(255), fontSize: u(33), fontWeight: 400 }}>
        {label}
      </span>
      <span className="shrink-0" style={{ ...base, width: u(28), fontSize: u(33), fontWeight: 600 }}>
        :
      </span>
      <span
        className={`min-w-0 flex-1 ${wrap ? "line-clamp-2" : "truncate"}`}
        style={{
          ...base,
          fontSize: wrap && value.length > 42 ? u(24) : u(31),
          fontWeight: strong ? 700 : 600,
          paddingTop: wrap && value.length > 42 ? u(2) : undefined,
          textTransform: strong && label === "Nama" ? "uppercase" : undefined,
        }}
      >
        {value || "-"}
      </span>
    </div>
  );
}

function Logo({ left, top, size }: { left: number; top: number; size: number }) {
  return (
    <span className="absolute" style={{ left: u(left), top: u(top), width: u(size), height: u(size) }}>
      {/* PNG transparan: jangan dipotong bulat, pita logo menjorok keluar lingkaran */}
      <Image src={LOGO.ika} alt="Logo IKA-PMII Rayon KAWAH" sizes="200px" className="h-full w-full object-contain" />
    </span>
  );
}

function Signer({ centerX, name, role }: { centerX: number; name: string; role: string }) {
  return (
    <div
      className="absolute text-center"
      style={{ left: u(centerX - 240), top: u(520), width: u(480), fontFamily: SOURCE, color: C.ink, lineHeight: 1.25 }}
    >
      <p className="truncate" style={{ fontSize: u(29), fontWeight: 700 }}>
        {name}
      </p>
      <p style={{ fontSize: u(28), fontWeight: 400 }}>{role}</p>
    </div>
  );
}

function Watermark({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span
        className="-rotate-[14deg] whitespace-nowrap"
        style={{
          fontFamily: OSWALD,
          fontWeight: 700,
          fontSize: u(64),
          letterSpacing: "0.14em",
          color: "rgb(220 38 38 / 0.55)",
          border: `${u(6)} solid rgb(220 38 38 / 0.55)`,
          padding: `${u(6)} ${u(28)}`,
          borderRadius: u(12),
        }}
      >
        {text}
      </span>
    </div>
  );
}

/* ----------------------------------------------------------------- ornamen --- */

const FLAME_BIG = "M1188 150C1166 112 1194 82 1212 60C1224 45 1222 36 1217 26C1247 48 1258 86 1243 116C1235 132 1228 142 1225 150Z";
const FLAME_SMALL = "M1234 150C1236 128 1246 116 1256 102C1263 92 1266 83 1264 72C1283 94 1282 128 1265 150Z";

function Stripes() {
  return (
    <>
      <rect x="0" y="841" width={W} height="10" fill={C.gold} />
      <rect x="0" y="851" width={W} height="17" fill="#0c2e86" />
    </>
  );
}

function FrontArt() {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 -z-10 h-full w-full">
      <rect width={W} height={H} fill="#fff" />
      <rect width={W} height="300" fill={C.navy} />
      <path d="M0 236L170 214L345 235L550 204L700 214L960 178L1050 86L1150 118L1262 92L1378 78V300H0Z" fill={C.band} />
      <ellipse cx="1208" cy="146" rx="100" ry="16" fill="#0a1650" />
      <path d={FLAME_BIG} fill={C.gold} />
      <path d={FLAME_SMALL} fill={C.gold} />
      <path d="M0 262L205 240L410 258L660 240L830 246L962 182L1052 200L1160 176L1270 166L1378 148V300H0Z" fill={C.sky} />
      <path d="M0 288L180 273L410 288L660 266L880 282L1020 228L1160 213L1240 246L1320 225L1378 242V868H0Z" fill="#fff" />
      <Stripes />
    </svg>
  );
}

function BackArt() {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 -z-10 h-full w-full">
      <rect width={W} height={H} fill="#fff" />
      {/* Gunung & api kawah samar */}
      <path d="M0 868V720L200 650L430 585L560 650L640 565H740L825 625L1000 612L1110 705L1240 645L1378 700V868Z" fill="#eef3fb" />
      <path d="M0 868V790L260 720L520 760L760 700L1040 770L1378 730V868Z" fill="#e6eef9" />
      <ellipse cx="689" cy="565" rx="96" ry="15" fill="#dbe6f6" />
      <g transform="translate(689 565) scale(1.05 1.3) translate(-1226 -150)" fill="#fdeeb3">
        <path d={FLAME_BIG} />
        <path d={FLAME_SMALL} />
      </g>
      {/* Kepala */}
      <rect width={W} height="230" fill={C.navy} />
      <path d="M0 125L120 85L290 140L520 155L760 145L1000 150L1160 110L1378 75V230H0Z" fill={C.band} />
      <path d="M0 155L150 128L290 165L520 172L760 165L1000 165L1160 135L1378 105V230H0Z" fill={C.sky} />
      <path d="M0 198L160 172L420 186L560 196L800 192L1040 205L1200 178L1378 195V240H0Z" fill="#fff" />
      <Stripes />
    </svg>
  );
}

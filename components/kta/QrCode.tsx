import QRCode from "qrcode";
import { useMemo } from "react";

/** QR code SVG murni (tajam saat dicetak, tanpa canvas). */
export default function QrCode({
  value,
  className,
  label,
  color = "#030617",
  background = "#ffffff",
}: {
  value: string;
  className?: string;
  label?: string;
  color?: string;
  background?: string;
}) {
  const { size, path } = useMemo(() => {
    if (!value) return { size: 0, path: "" };
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
      const n = qr.modules.size;
      const data = qr.modules.data;
      let d = "";
      for (let y = 0; y < n; y++) {
        let x = 0;
        while (x < n) {
          if (data[y * n + x]) {
            let run = 1;
            while (x + run < n && data[y * n + x + run]) run++;
            d += `M${x + 2} ${y + 2}h${run}v1h-${run}z`;
            x += run;
          } else x++;
        }
      }
      return { size: n + 4, path: d };
    } catch {
      return { size: 0, path: "" };
    }
  }, [value]);

  if (!size) return null;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label ?? `QR code ${value}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={size} height={size} fill={background} />
      <path d={path} fill={color} />
    </svg>
  );
}

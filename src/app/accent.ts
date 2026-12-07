import path from "node:path";
import sharp from "sharp";

// Couleur d’accent d’une image de public/, calculée au build : la teinte dominante de la photo,
// ramenée à une saturation et une luminosité fixes pour que le calque en `multiply` du survol
// teinte l’image sans la noircir.

const BINS = 36; // tranches de 10° sur la roue des teintes
const ACCENT_LIGHTNESS = 0.64;
const MIN_SATURATION = 0.45;
const MAX_SATURATION = 0.8;

function rgbToHsl(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

function hslToHex(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[f(0), f(8), f(4)]
    .map((v) => Math.round(v * 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

export async function dominantAccent(publicPath: string, fallback = "#888888") {
  const file = path.join(process.cwd(), "public", decodeURIComponent(publicPath));
  const { data, info } = await sharp(file)
    .resize(96, 96, { fit: "inside" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Histogramme des teintes, pondéré par la saturation : les gris et les noirs ne votent pas,
  // les pixels très sombres ou brûlés non plus.
  const weight = new Float64Array(BINS);
  const sinSum = new Float64Array(BINS);
  const cosSum = new Float64Array(BINS);
  const satSum = new Float64Array(BINS);
  for (let i = 0; i < data.length; i += info.channels) {
    const { h, s, l } = rgbToHsl(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
    if (l < 0.06 || l > 0.96 || s < 0.1) continue;
    const w = s * Math.min(1, l * 3); // les tons moyens comptent plus que les ombres
    const bin = Math.floor(h / (360 / BINS)) % BINS;
    const rad = (h * Math.PI) / 180;
    weight[bin] += w;
    sinSum[bin] += Math.sin(rad) * w;
    cosSum[bin] += Math.cos(rad) * w;
    satSum[bin] += s * w;
  }

  // Tranche la plus lourde, lissée avec ses deux voisines.
  let best = -1;
  let bestWeight = 0;
  for (let b = 0; b < BINS; b++) {
    const around = weight[(b + BINS - 1) % BINS] + weight[b] + weight[(b + 1) % BINS];
    if (around > bestWeight) {
      bestWeight = around;
      best = b;
    }
  }
  if (best < 0) return fallback; // image en noir et blanc

  let sin = 0;
  let cos = 0;
  let sat = 0;
  for (const b of [(best + BINS - 1) % BINS, best, (best + 1) % BINS]) {
    sin += sinSum[b];
    cos += cosSum[b];
    sat += satSum[b];
  }
  const hue = ((Math.atan2(sin, cos) * 180) / Math.PI + 360) % 360;
  const saturation = Math.min(MAX_SATURATION, Math.max(MIN_SATURATION, (sat / bestWeight) * 1.4));
  return hslToHex(hue, saturation, ACCENT_LIGHTNESS);
}

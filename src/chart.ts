// Grouped column chart written as SVG, then turned into PNG with sharp.
// Colours are the first two slots of a validated categorical palette (blue, orange); checked with a
// palette validator for colour-blind separation and contrast. Text uses ink colours, never the series colour.
import sharp from "sharp";

export type Series = { name: string; values: (number | null)[] }; // values are 0..1, null = not available

const SERIES = ["#2a78d6", "#eb6834"];
const SURFACE = "#fcfcfb", INK = "#0b0b0b", INK2 = "#52514e", MUTED = "#898781", GRID = "#e1e0d9", AXIS = "#c3c2b7";

// column with rounded top corners (radius 4) and a square base
const column = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(4, w / 2, h);
  return `<path d="M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z"`;
};

export async function chartPng(file: string, title: string, subtitle: string, labels: string[], series: Series[]) {
  const W = 900, H = 500, L = 56, R = 24, T = 96, B = 78;
  const pw = W - L - R, ph = H - T - B;
  const gw = pw / labels.length;
  const bw = 24, gap = 2; // bars are capped at 24px; 2px surface gap between neighbours
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial, sans-serif">` +
    `<rect width="${W}" height="${H}" fill="${SURFACE}"/>` +
    `<text x="${L}" y="30" font-size="18" font-weight="bold" fill="${INK}">${esc(title)}</text>` +
    `<text x="${L}" y="52" font-size="13" font-weight="bold" fill="${INK}">${esc(subtitle)}</text>`;
  // legend (two or more series): swatch + ink text
  let lx = L;
  series.forEach((se, i) => {
    s += `<rect x="${lx}" y="64" width="12" height="12" rx="2" fill="${SERIES[i % 2]}"/><text x="${lx + 18}" y="75" font-size="12" fill="${INK2}">${esc(se.name)}</text>`;
    lx += 40 + se.name.length * 7;
  });
  for (let i = 0; i <= 5; i++) {
    const y = T + ph - (ph * i) / 5;
    s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${i === 0 ? AXIS : GRID}" stroke-width="1"/>` +
      `<text x="${L - 8}" y="${y + 4}" font-size="11" text-anchor="end" fill="${MUTED}">${i * 20}%</text>`;
  }
  labels.forEach((lab, g) => {
    const total = bw * series.length + gap * (series.length - 1);
    const x0 = L + g * gw + (gw - total) / 2;
    series.forEach((se, i) => {
      const v = se.values[g];
      const x = x0 + i * (bw + gap);
      if (v === null) {
        s += `<text x="${x + bw / 2}" y="${T + ph - 6}" font-size="11" text-anchor="middle" fill="${MUTED}">n/a</text>`;
      } else {
        const h = Math.max(ph * v, 0.0001);
        s += `${column(x, T + ph - h, bw, h)} fill="${SERIES[i % 2]}"/>` +
          `<text x="${x + bw / 2}" y="${T + ph - h - 6}" font-size="11" text-anchor="middle" fill="${INK}">${Math.round(v * 100)}%</text>`;
      }
    });
    s += `<text x="${L + g * gw + gw / 2}" y="${T + ph + 20}" font-size="12" text-anchor="middle" fill="${INK2}">${esc(lab)}</text>`;
  });
  s += `<text x="${L}" y="${H - 14}" font-size="11" fill="${MUTED}">n/a = not measured in this run. Same 40 questions for both configs; one run each.</text>`;
  s += "</svg>";
  await sharp(Buffer.from(s)).png().toFile(file);
}

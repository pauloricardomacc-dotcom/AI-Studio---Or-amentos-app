// Extrai a paleta dominante de uma imagem (data URL ou URL).
// Algoritmo simples: amostragem em grade + quantização por buckets HSL,
// ignorando pixels quase brancos/pretos/transparentes.

type RGB = { r: number; g: number; b: number };

function rgbToHex({ r, g, b }: RGB): string {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h *= 60;
  }
  return { h, s, l };
}

/** Distância angular entre dois hues (0..180). */
function hueDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

const FALLBACK = { primaria: "#dc2626", accent: "#facc15" };

export type CoresLogo = { primaria: string; accent: string };

export async function extrairCoresDaLogo(src: string): Promise<CoresLogo> {
  if (!src) return FALLBACK;
  try {
    const img = await loadImage(src);
    const SIZE = 64;
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return FALLBACK;
    ctx.drawImage(img, 0, 0, SIZE, SIZE);
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

    // Buckets por hue (12 fatias de 30°)
    const buckets = new Map<number, { count: number; r: number; g: number; b: number; sumS: number; sumL: number; h: number }>();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 200) continue;

      const { h, s, l } = rgbToHsl({ r, g, b });
      // Ignora cinza/branco/preto
      if (s < 0.25) continue;
      if (l < 0.12 || l > 0.9) continue;

      const key = Math.round(h / 30) * 30;
      const cur = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0, sumS: 0, sumL: 0, h: key };
      cur.count += 1;
      cur.r += r;
      cur.g += g;
      cur.b += b;
      cur.sumS += s;
      cur.sumL += l;
      buckets.set(key, cur);
    }

    if (buckets.size === 0) return FALLBACK;

    const ranked = [...buckets.values()]
      .map((b) => ({
        hue: b.h,
        count: b.count,
        avgRgb: {
          r: Math.round(b.r / b.count),
          g: Math.round(b.g / b.count),
          b: Math.round(b.b / b.count),
        },
        score: b.count * (0.5 + b.sumS / b.count),
      }))
      .sort((a, b) => b.score - a.score);

    const primaria = ranked[0];
    // Accent: bucket mais distante em hue do primário (mín. 60°), para contraste.
    const accent =
      ranked.slice(1).find((c) => hueDist(c.hue, primaria.hue) >= 60) ??
      ranked[1] ??
      primaria;

    return {
      primaria: rgbToHex(primaria.avgRgb),
      accent: rgbToHex(accent.avgRgb),
    };
  } catch (e) {
    console.warn("Falha ao extrair cores da logo", e);
    return FALLBACK;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/** Converte File de imagem em data URL. */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

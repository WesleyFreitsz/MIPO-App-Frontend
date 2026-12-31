function channelToLinear(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [lighter, darker] = a > b ? [a, b] : [b, a];
  return (lighter + 0.05) / (darker + 0.05);
}

const AA_TEXT = 4.5;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function mix(hex: string, target: string, amount: number): string {
  const channel = (color: string, start: number) => parseInt(color.slice(start, start + 2), 16);
  return `#${[1, 3, 5]
    .map((start) => Math.round(channel(hex, start) + (channel(target, start) - channel(hex, start)) * amount))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function legibleOn(color: string, background: string, fallback: string): string {
  if (!HEX_COLOR.test(color)) return fallback;
  const target = contrastRatio("#000000", background) > contrastRatio("#FFFFFF", background) ? "#000000" : "#FFFFFF";
  for (let amount = 0; amount < 1; amount += 0.1) {
    const candidate = mix(color, target, amount);
    if (contrastRatio(candidate, background) >= AA_TEXT) return candidate;
  }
  return fallback;
}

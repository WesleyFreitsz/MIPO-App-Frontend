const INK = "#1E1414";
const NOTCHES = 8;

const ring = (radius: number, angle: number) => [50 + Math.cos(angle) * radius, 48 + Math.sin(angle) * radius].map((value) => value.toFixed(1)).join(" ");

function notch(index: number, fill: string): string {
  const center = (Math.PI * 2 * index) / NOTCHES + Math.PI / 8;
  const half = 0.17;
  return `<path d="M${ring(44, center - half)}A44 44 0 0 1 ${ring(44, center + half)}L${ring(34, center + half)}A34 34 0 0 0 ${ring(34, center - half)}z" fill="${fill}"/>`;
}

export interface TokenColors {
  rim: string;
  side: string;
  notch: string;
  face: string;
}

export function tokenSvg({ rim, side, notch: notchColor, face }: TokenColors, center: "empty" | "star" | "lock"): string {
  const mark =
    center === "star"
      ? `<path d="M50 27l6.200 13 14.300 1.800-10.500 9.900 2.700 14.200L50 59l-12.700 6.900 2.700-14.200-10.500-9.900L43.800 40z" fill="#F6E22D" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`
      : center === "lock"
        ? `<path d="M42 46v-7a8 8 0 0 1 16 0v7" fill="none" stroke="${INK}" stroke-width="4.5"/><rect x="36" y="45" width="28" height="21" rx="5" fill="${notchColor}" stroke="${INK}" stroke-width="2.6"/><path d="M50 52v6" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`
        : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
    <circle cx="50" cy="53" r="45" fill="${side}" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="50" cy="48" r="45" fill="${rim}" stroke="${INK}" stroke-width="2.8"/>
    ${Array.from({ length: NOTCHES }, (_, index) => notch(index, notchColor)).join("")}
    <circle cx="50" cy="48" r="33" fill="${face}" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="50" cy="48" r="28.500" fill="none" stroke="${rim}" stroke-width="2" stroke-dasharray="4 3.500"/>
    <path d="M17 32a37 37 0 0 1 15-16" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" opacity="0.8"/>
    ${mark}</svg>`;
}

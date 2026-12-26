export type Mood = "morning" | "afternoon" | "night";

export const SCENE = { width: 360, height: 200, tableTop: 108 } as const;

const INK = "#1E1414";
const PATH_COLORS = ["#E0262B", "#F6E22D", "#7CC8B4", "#C9B6F0", "#B9D531", "#F59A23", "#E3156B", "#4A6FD8"];
const COLUMNS = 8;
const ROWS = 5;

type Point = readonly [number, number];

export function moodAt(hour: number): Mood {
  if (hour >= 5 && hour < 12) return "morning";
  return hour >= 12 && hour < 18 ? "afternoon" : "night";
}

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

function onBoard(u: number, v: number): Point {
  const depth = v * 0.82 + v * v * 0.18;
  return [lerp(lerp(98, 62, depth), lerp(262, 298, depth), u), lerp(119, 182, depth)];
}

const points = (list: Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function pathCells(): Point[] {
  const cells: Point[] = [];
  for (let column = 0; column < COLUMNS; column++) cells.push([column, ROWS - 1]);
  for (let row = ROWS - 2; row > 0; row--) cells.push([COLUMNS - 1, row]);
  for (let column = COLUMNS - 1; column >= 0; column--) cells.push([column, 0]);
  for (let row = 1; row < ROWS - 1; row++) cells.push([0, row]);
  return cells;
}

const PAWN_STOPS = [2, 10, 20, 5, 16, 8];

export function pawnSpot(index: number): { x: number; y: number } {
  const [column, row] = pathCells()[PAWN_STOPS[index % PAWN_STOPS.length]];
  const [x, y] = onBoard((column + 0.5) / COLUMNS, (row + 0.55) / ROWS);
  return { x, y };
}

const svg = (width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;

const star = (cx: number, cy: number, radius: number, squash = 1) =>
  points(
    Array.from({ length: 10 }, (_, index): Point => {
      const reach = index % 2 === 0 ? radius : radius * 0.45;
      const angle = (Math.PI / 5) * index - Math.PI / 2;
      return [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach * squash];
    }),
  );

function skyInWindow(mood: Mood): string {
  if (mood === "morning") {
    return `<rect x="18" y="16" width="62" height="60" fill="#BFE6F0"/>
      <circle cx="36" cy="36" r="10" fill="#F59A23" stroke="${INK}" stroke-width="2"/>
      <path d="M44 62q0-8 8-8q3-7 11-5q8 1 8 8q6 1 6 6H44z" fill="#FFFFFF"/>`;
  }
  if (mood === "afternoon") {
    return `<rect x="18" y="16" width="62" height="60" fill="#FFB98F"/>
      <circle cx="58" cy="60" r="14" fill="#E0262B"/>
      <path d="M18 76V62h9v-8h10v12h8v-6h12v8h9V58h8v18z" fill="#8A3B4C"/>`;
  }
  return `<rect x="18" y="16" width="62" height="60" fill="#1C1B47"/>
    <path d="M60 24a12 12 0 1 0 10 18a10 10 0 0 1-10-18z" fill="#FFF3D6"/>
    <polygon points="${star(30, 30, 4)}" fill="#F6E22D"/><circle cx="42" cy="42" r="1.4" fill="#FFF3D6"/><circle cx="28" cy="48" r="1.4" fill="#FFF3D6"/>
    <path d="M18 76V62h9v-8h10v12h8v-6h12v8h9V58h8v18z" fill="#0E0D2B"/>
    <path d="M30 58h3v3h-3zM49 65h3v3h-3zM69 62h3v3h-3zM22 67h3v3h-3z" fill="#F6E22D"/>`;
}

function lamp(mood: Mood): string {
  const lit = mood === "night";
  const glow = lit ? `<polygon points="160,24 206,24 318,${SCENE.height} 40,${SCENE.height}" fill="#FFE98A" opacity="0.2"/>` : "";
  return `${glow}
    <path d="M183-6V8" stroke="${INK}" stroke-width="3"/>
    <circle cx="183" cy="25" r="7" fill="${lit ? "#FFF6B8" : "#FFF8E7"}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M174 7h18l13 17q-22 6-44 0z" fill="#E0262B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M175 12l-6 8" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.75"/>`;
}

export function roomSvg(mood: Mood): string {
  return svg(
    SCENE.width,
    SCENE.height,
    `${skyInWindow(mood)}
    <path d="M22 72L46 18M30 74L52 24" stroke="#FFFFFF" stroke-width="3" opacity="0.35"/>
    <path d="M49 14v64M16 46h66" stroke="${INK}" stroke-width="7"/><path d="M49 14v64M16 46h66" stroke="#FFF8E7" stroke-width="3"/>
    <rect x="16" y="14" width="66" height="64" rx="4" fill="none" stroke="${INK}" stroke-width="8"/>
    <rect x="16" y="14" width="66" height="64" rx="4" fill="none" stroke="#FFF8E7" stroke-width="4"/>
    <path d="M8 80h82v8H8z" fill="#FFF8E7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M66 67q-10-2-9-12q9 1 10 10q1-12 10-13q2 11-8 15z" fill="#7CC8B4" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M59 67h17l-3 13H62z" fill="#E3156B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    ${lamp(mood)}`,
  );
}

export function chairSvg(): string {
  return svg(
    64,
    64,
    `<path d="M8 64V22Q8 6 24 6h16q16 0 16 16v42" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
    <path d="M8 64V22Q8 6 24 6h16q16 0 16 16v42" fill="none" stroke="#B4682F" stroke-width="7" stroke-linejoin="round"/>
    <path d="M12 28h40v13H12z" fill="#D98C46" stroke="${INK}" stroke-width="2.5"/>
    <path d="M16 32h14" stroke="#FFE3B8" stroke-width="3" stroke-linecap="round"/>`,
  );
}

function drink(mood: Mood): string {
  if (mood === "night") {
    return `<path d="M318 120h22l-3 30h-16z" fill="#E3156B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M317 116h24v6h-24z" fill="#FFF8E7" stroke="${INK}" stroke-width="2.5"/>
      <path d="M331 116l5-17 8-2" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M331 116l5-17 8-2" fill="none" stroke="#F6E22D" stroke-width="2"/>
      <path d="M323 127l1 14" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`;
  }
  return `<path d="M340 126q12-2 10 9q-2 8-12 7" fill="none" stroke="${INK}" stroke-width="7"/><path d="M340 126q12-2 10 9q-2 8-12 7" fill="none" stroke="#FFF8E7" stroke-width="2.5"/>
    <path d="M314 120h27v22q0 7-7 7h-13q-7 0-7-7z" fill="#FFF8E7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="327.500" cy="120.500" rx="13.500" ry="3.500" fill="#6B3A22" stroke="${INK}" stroke-width="2.500"/>
    <path d="M322 112q-4-5 0-9t0-8M333 112q-4-5 0-9t0-8" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`;
}

function board(): string {
  const tiles = pathCells()
    .map(([column, row], index) => {
      const corners = [
        onBoard(column / COLUMNS, row / ROWS),
        onBoard((column + 1) / COLUMNS, row / ROWS),
        onBoard((column + 1) / COLUMNS, (row + 1) / ROWS),
        onBoard(column / COLUMNS, (row + 1) / ROWS),
      ];
      return `<polygon points="${points(corners)}" fill="${PATH_COLORS[index % PATH_COLORS.length]}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
    })
    .join("");
  const [[left, bottom], [right]] = [onBoard(0, 1), onBoard(1, 1)];
  const outline = points([onBoard(0, 0), onBoard(1, 0), onBoard(1, 1), onBoard(0, 1)]);
  return `<path d="M${left + 4} ${bottom + 12}H${right + 10}L${right + 2} 150L268 124z" fill="${INK}" opacity="0.28"/>
    <path d="M${left} ${bottom - 1}v7q0 2 2 2H${right - 2}q2 0 2-2v-7z" fill="#DDC79A" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="${outline}" fill="#FFF8E7" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${tiles}
    <polygon points="${star(180, 149, 17, 0.62)}" fill="#F6E22D" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M118 137h26M121 144h20M216 137h26M219 144h20" stroke="#DDC79A" stroke-width="3" stroke-linecap="round"/>`;
}

function cards(): string {
  const card = (x: number, y: number, fill: string) =>
    `<path d="M${x + 7} ${y}L${x + 38} ${y + 5}L${x + 31} ${y + 27}L${x} ${y + 21}z" fill="${fill}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  return `<path d="M16 172L46 178L58 150z" fill="${INK}" opacity="0.28"/>
    ${card(12, 147, "#FFF8E7")}${card(12, 144, "#FFF8E7")}${card(12, 141, "#FFF8E7")}${card(12, 138, "#E3156B")}
    <polygon points="${star(31, 151, 8, 0.7)}" fill="#F6E22D" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
}

export function tableSvg(mood: Mood): string {
  const light = mood === "night" ? `<ellipse cx="180" cy="156" rx="168" ry="42" fill="#FFE98A" opacity="0.22"/>` : "";
  return svg(SCENE.width, SCENE.height, `${light}${board()}${cards()}<ellipse cx="333" cy="151" rx="18" ry="5" fill="${INK}" opacity="0.28"/>${drink(mood)}`);
}

export const PAWN = { width: 24, height: 34 } as const;

export function pawnSvg(color: string, isMe = false): string {
  return svg(
    PAWN.width,
    PAWN.height,
    `<ellipse cx="14" cy="30" rx="10" ry="3.500" fill="${INK}" opacity="0.35"/>
    <path d="M9 13L3 27q-1 4 9 4t9-4L15 13z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="12" cy="8.500" r="6.800" fill="${color}" stroke="${INK}" stroke-width="2.2"/>
    <path d="M8.500 6q1.500-2 3.500-2" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.85"/>
    ${isMe ? `<polygon points="${star(12, 23, 5)}" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` : ""}`,
  );
}

const PIPS: Record<number, Point[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

export function dieSvg(value: number): string {
  const front = PIPS[value].map(([x, y]) => `<circle cx="${17 + x * 7.5}" cy="${25 + y * 7.5}" r="2.700" fill="${INK}"/>`).join("");
  const side = PIPS[(value % 6) + 1].map(([x, y]) => `<circle cx="${35.5 + x * 2.6}" cy="${20.5 + y * 6 - x * 2.6}" r="1.800" fill="${INK}"/>`).join("");
  return svg(
    44,
    44,
    `<path d="M3 11L14 3H41L32 11z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M32 11L41 3V30L32 40z" fill="#E7D3AE" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="2.500" y="10.500" width="29.500" height="30" rx="4" fill="#FFF8E7" stroke="${INK}" stroke-width="2.4"/>
    <ellipse cx="20" cy="7" rx="4" ry="1.700" fill="#E0262B"/>${side}${front}`,
  );
}

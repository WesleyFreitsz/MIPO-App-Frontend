const TOOTH = 12;
const DEPTH = 8;
const CORNER = 10;

export function comandaPath(width: number, height: number): string {
  const teeth = Math.max(1, Math.round(width / TOOTH));
  const step = width / teeth;
  const base = height - DEPTH;
  let path = `M0 ${CORNER}Q0 0 ${CORNER} 0H${width - CORNER}Q${width} 0 ${width} ${CORNER}V${base}`;
  for (let tooth = 0; tooth < teeth; tooth++) {
    const right = width - tooth * step;
    path += `L${(right - step / 2).toFixed(2)} ${height}L${(right - step).toFixed(2)} ${base}`;
  }
  return `${path}Z`;
}

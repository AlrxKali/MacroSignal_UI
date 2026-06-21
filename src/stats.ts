/**
 * Pearson correlation between two numeric fields of a list of rows, over the
 * rows where BOTH fields are present. Returns null if there aren't enough pairs.
 *
 * Interpretation for this app:
 *   +1  → the two series move together
 *   -1  → they move oppositely
 *    0  → no linear relationship
 */
export function pearson<T>(rows: T[], xKey: keyof T, yKey: keyof T): number | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const row of rows) {
    const x = row[xKey];
    const y = row[yKey];
    if (typeof x === "number" && typeof y === "number") {
      xs.push(x);
      ys.push(y);
    }
  }
  const n = xs.length;
  if (n < 3) return null;

  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
  }
  const mx = sx / n;
  const my = sy / n;

  let cov = 0;
  let vx = 0;
  let vy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    cov += dx * dy;
    vx += dx * dx;
    vy += dy * dy;
  }
  if (vx === 0 || vy === 0) return null;
  return cov / Math.sqrt(vx * vy);
}

export function describeCorrelation(r: number): string {
  const a = Math.abs(r);
  const strength =
    a < 0.2 ? "negligible" : a < 0.4 ? "weak" : a < 0.6 ? "moderate" : a < 0.8 ? "strong" : "very strong";
  const dir = r >= 0 ? "positive" : "negative";
  return `${strength} ${dir}`;
}

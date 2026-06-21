// Snap a [start, end] date interval onto a categorical (date) x-axis: the axis
// only knows the dates present in the data, so a ReferenceArea must land on
// existing category values. Returns null if the interval doesn't overlap.
export function snapInterval(
  start: string,
  end: string,
  sortedDates: string[]
): [string, string] | null {
  let x1: string | null = null;
  for (const d of sortedDates) {
    if (d >= start) {
      x1 = d;
      break;
    }
  }
  let x2: string | null = null;
  for (let i = sortedDates.length - 1; i >= 0; i--) {
    if (sortedDates[i] <= end) {
      x2 = sortedDates[i];
      break;
    }
  }
  if (x1 === null || x2 === null || x1 > x2) return null;
  return [x1, x2];
}

export interface Interval {
  start: string;
  end: string;
}

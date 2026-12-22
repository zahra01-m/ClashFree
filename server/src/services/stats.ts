const DAYS = 5;
const SLOTS = 8;

/** heatmap[day][slot] = how many classes (all sections together) are running in that hour. */
export function buildHeatmap(entries: { day: number; startSlot: number; duration: number }[]): number[][] {
  const grid = Array.from({ length: DAYS }, () => Array<number>(SLOTS).fill(0));
  for (const e of entries) {
    for (let s = e.startSlot; s < e.startSlot + e.duration; s++) {
      if (grid[e.day] && s >= 0 && s < SLOTS) grid[e.day][s]++;
    }
  }
  return grid;
}

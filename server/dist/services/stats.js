"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildHeatmap = buildHeatmap;
const DAYS = 5;
const SLOTS = 8;
/** heatmap[day][slot] = how many classes (all sections together) are running in that hour. */
function buildHeatmap(entries) {
    const grid = Array.from({ length: DAYS }, () => Array(SLOTS).fill(0));
    for (const e of entries) {
        for (let s = e.startSlot; s < e.startSlot + e.duration; s++) {
            if (grid[e.day] && s >= 0 && s < SLOTS)
                grid[e.day][s]++;
        }
    }
    return grid;
}

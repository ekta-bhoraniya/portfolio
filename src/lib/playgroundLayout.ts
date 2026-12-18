/*
 * Lays out the Playground strip automatically from the images' shapes, so new
 * designs need no positions. Designs alternate between a high row and a low row;
 * each one starts a little before the previous one ends (different rows, so they
 * never touch) and clear of the one before that (same row). All in design px.
 */
export type Slot = { x: number; y: number; w: number; h: number };

const HIGH = { top: 120, maxH: 560, maxW: 660 }; // ends at 680
const LOW = { top: 690, maxH: 310, maxW: 420 };  // ends at 1000
const TUCK = 60;   // how far a design starts under the previous one
const GAP = 80;    // space between two designs in the same row
const NUDGE = [0.05, 0.3, 0.6]; // where in the high row, cycling, for variety

export function layoutStrip(ratios: number[]): { slots: Slot[]; width: number } {
  const slots: Slot[] = [];
  ratios.forEach((r, i) => {
    const row = i % 2 === 0 ? HIGH : LOW;
    const w = Math.round(Math.min(row.maxW, row.maxH / r));
    const h = Math.round(w * r);
    const y = row === HIGH ? Math.round(row.top + (row.maxH - h) * NUDGE[(i / 2) % NUDGE.length]) : row.top;
    const prev = slots[i - 1];
    const twoBack = slots[i - 2];
    const x = Math.max(prev ? prev.x + prev.w - TUCK : 0, twoBack ? twoBack.x + twoBack.w + GAP : 0);
    slots.push({ x, y, w, h });
  });
  const width = Math.max(0, ...slots.map((s) => s.x + s.w));
  return { slots, width };
}

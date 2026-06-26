import type { TileId } from './tiles';
import { indexToKind, tileToIndex } from './tiles';

const NUM_INDICES = 34;

export function tilesToCounts(tiles: TileId[]): number[] {
  const counts = new Array<number>(NUM_INDICES).fill(0);
  for (const id of tiles) {
    counts[tileToIndex(id)]++;
  }
  return counts;
}

/** Standard shanten for regular hand (4 melds + pair). Returns -1 if winning. */
export function calculateShanten(tileIds: TileId[]): number {
  const counts = tilesToCounts(tileIds);
  if (canFormStandardHand(counts)) return -1;

  let min = 8;

  for (let pairIndex = 0; pairIndex < NUM_INDICES; pairIndex++) {
    if (counts[pairIndex] >= 2) {
      counts[pairIndex] -= 2;
      min = Math.min(min, shantenRecursive(counts, 0, 0));
      counts[pairIndex] += 2;
    }
  }

  // Seven pairs mode (chiitoitsu path)
  let pairs = 0;
  let kinds = 0;
  for (let i = 0; i < NUM_INDICES; i++) {
    if (counts[i] > 0) kinds++;
    if (counts[i] >= 2) pairs++;
    if (counts[i] === 4) pairs++;
  }
  const chiitoitsu = 6 - pairs + (kinds < 7 ? 7 - kinds : 0);
  min = Math.min(min, chiitoitsu);

  return min;
}

function shantenRecursive(counts: number[], melds: number, taatsu: number): number {
  let idx = 0;
  while (idx < NUM_INDICES && counts[idx] === 0) idx++;
  if (idx === NUM_INDICES) {
    const m = Math.min(melds, 4);
    const t = Math.min(taatsu, 4 - m);
    return 8 - 2 * m - t;
  }

  let best = 8;

  // Triplet
  if (counts[idx] >= 3) {
    counts[idx] -= 3;
    best = Math.min(best, shantenRecursive(counts, melds + 1, taatsu));
    counts[idx] += 3;
  }

  // Sequence (number tiles only)
  if (idx < 27 && idx % 9 <= 6 && counts[idx + 1] > 0 && counts[idx + 2] > 0) {
    counts[idx]--;
    counts[idx + 1]--;
    counts[idx + 2]--;
    best = Math.min(best, shantenRecursive(counts, melds + 1, taatsu));
    counts[idx]++;
    counts[idx + 1]++;
    counts[idx + 2]++;
  }

  // Taatsu: pair wait
  if (counts[idx] >= 2) {
    counts[idx] -= 2;
    best = Math.min(best, shantenRecursive(counts, melds, taatsu + 1));
    counts[idx] += 2;
  }

  // Taatsu: sequence wait
  if (idx < 27 && idx % 9 <= 7 && counts[idx + 1] > 0) {
    counts[idx]--;
    counts[idx + 1]--;
    best = Math.min(best, shantenRecursive(counts, melds, taatsu + 1));
    counts[idx]++;
    counts[idx + 1]++;
  }

  // Taatsu: kanchan / penchan
  if (idx < 27 && idx % 9 <= 6 && counts[idx + 2] > 0) {
    counts[idx]--;
    counts[idx + 2]--;
    best = Math.min(best, shantenRecursive(counts, melds, taatsu + 1));
    counts[idx]++;
    counts[idx + 2]++;
  }

  // Skip tile
  counts[idx]--;
  best = Math.min(best, shantenRecursive(counts, melds, taatsu));
  counts[idx]++;

  return best;
}

export function isWinningHand(tileIds: TileId[]): boolean {
  return calculateShanten(tileIds) === -1;
}

function canFormStandardHand(counts: number[]): boolean {
  for (let pair = 0; pair < NUM_INDICES; pair++) {
    if (counts[pair] >= 2) {
      const copy = [...counts];
      copy[pair] -= 2;
      if (canFormMelds(copy, 0, 4)) return true;
    }
  }
  return false;
}

function canFormMelds(counts: number[], idx: number, needed: number): boolean {
  if (needed === 0) return counts.every((c) => c === 0);

  let i = idx;
  while (i < NUM_INDICES && counts[i] === 0) i++;
  if (i === NUM_INDICES) return needed === 0;

  const copy = [...counts];

  if (copy[i] >= 3) {
    copy[i] -= 3;
    if (canFormMelds(copy, i, needed - 1)) return true;
    copy[i] += 3;
  }

  if (i < 27 && i % 9 <= 6 && copy[i + 1] >= 1 && copy[i + 2] >= 1) {
    copy[i]--;
    copy[i + 1]--;
    copy[i + 2]--;
    if (canFormMelds(copy, i, needed - 1)) return true;
  }

  return false;
}

export { indexToKind };

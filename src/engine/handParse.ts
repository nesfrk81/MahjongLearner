import type { TileId } from './tiles';
import { tileToIndex } from './tiles';

export const NUM_INDICES = 34;

export function isHonorIndex(i: number): boolean {
  return i >= 27;
}

export function isTerminalIndex(i: number): boolean {
  return i < 27 && (i % 9 === 0 || i % 9 === 8);
}

export function isTerminalOrHonorIndex(i: number): boolean {
  return isHonorIndex(i) || isTerminalIndex(i);
}

export function isDragonIndex(i: number): boolean {
  return i >= 31 && i <= 33;
}

export function isWindIndex(i: number): boolean {
  return i >= 27 && i <= 30;
}

export function suitOfIndex(i: number): number {
  // 0 = man, 1 = pin, 2 = sou, -1 = honor
  return i < 27 ? Math.floor(i / 9) : -1;
}

export type SetKind = 'sequence' | 'triplet' | 'pair';

export interface ParsedSet {
  kind: SetKind;
  /** Lowest tile index of the set (for a sequence this is the first of three). */
  start: number;
  /** True for fully concealed sets (no call, not completed by ron). */
  concealed: boolean;
}

export function tilesToCounts(tileIds: TileId[]): number[] {
  const counts = new Array<number>(NUM_INDICES).fill(0);
  for (const id of tileIds) counts[tileToIndex(id)]++;
  return counts;
}

/**
 * Returns every valid decomposition of a concealed tile multiset into
 * (n melds + 1 pair). Each result is an array of ParsedSet (melds followed by
 * the single pair). Returns an empty array when the tiles cannot form a
 * complete standard shape.
 */
export function parseStandardHands(counts: number[]): ParsedSet[][] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total < 2 || (total - 2) % 3 !== 0) return [];
  const meldsNeeded = (total - 2) / 3;

  const results: ParsedSet[][] = [];
  const work = [...counts];

  for (let p = 0; p < NUM_INDICES; p++) {
    if (work[p] >= 2) {
      work[p] -= 2;
      decompose(work, 0, meldsNeeded, [], results, { kind: 'pair', start: p, concealed: true });
      work[p] += 2;
    }
  }
  return results;
}

function decompose(
  counts: number[],
  idx: number,
  need: number,
  acc: ParsedSet[],
  results: ParsedSet[][],
  pair: ParsedSet,
): void {
  if (need === 0) {
    if (counts.every((c) => c === 0)) results.push([...acc, pair]);
    return;
  }

  let i = idx;
  while (i < NUM_INDICES && counts[i] === 0) i++;
  if (i === NUM_INDICES) return;

  // Triplet
  if (counts[i] >= 3) {
    counts[i] -= 3;
    acc.push({ kind: 'triplet', start: i, concealed: true });
    decompose(counts, i, need - 1, acc, results, pair);
    acc.pop();
    counts[i] += 3;
  }

  // Sequence (number suits only, not crossing suit boundary)
  if (i < 27 && i % 9 <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) {
    counts[i]--;
    counts[i + 1]--;
    counts[i + 2]--;
    acc.push({ kind: 'sequence', start: i, concealed: true });
    decompose(counts, i, need - 1, acc, results, pair);
    acc.pop();
    counts[i]++;
    counts[i + 1]++;
    counts[i + 2]++;
  }
}

export type WaitKind = 'ryanmen' | 'kanchan' | 'penchan' | 'tanki' | 'shanpon';

/**
 * Given a parse and the winning tile index, returns the possible wait shapes
 * for which set the winning tile completes. A tile can plausibly complete more
 * than one set in a parse, so all candidates are returned for the scorer to
 * pick the best.
 */
export function waitsForParse(parse: ParsedSet[], winning: number): WaitKind[] {
  const waits: WaitKind[] = [];
  for (const set of parse) {
    if (set.kind === 'pair' && set.start === winning) {
      waits.push('tanki');
    } else if (set.kind === 'triplet' && set.start === winning) {
      waits.push('shanpon');
    } else if (set.kind === 'sequence') {
      const s = set.start;
      if (winning === s + 1) {
        waits.push('kanchan');
      } else if (winning === s || winning === s + 2) {
        // Penchan: 1-2 waiting on 3, or 8-9 waiting on 7. Otherwise ryanmen.
        const isPenchan = (s % 9 === 0 && winning === s + 2) || (s % 9 === 6 && winning === s);
        waits.push(isPenchan ? 'penchan' : 'ryanmen');
      }
    }
  }
  return waits;
}

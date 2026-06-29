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

/**
 * Shanten for a concealed hand. Returns the minimum of the standard
 * (4 melds + pair), seven-pairs (chiitoitsu) and thirteen-orphans (kokushi)
 * decompositions. Returns -1 for a complete (winning) hand and 0 for tenpai.
 */
export function calculateShanten(tileIds: TileId[]): number {
  const counts = tilesToCounts(tileIds);
  return Math.min(
    standardShanten(counts),
    chiitoitsuShanten(counts),
    kokushiShanten(counts),
  );
}

/**
 * Standard form: 4 melds + 1 pair.
 *
 * Shanten = 8 - 2*melds - partials, where `partials` counts taatsu AND the
 * head pair, the total number of blocks (melds + partials) is capped at 5, and
 * a +1 penalty applies when 5 blocks are used without any pair to serve as the
 * head. This is the canonical Riichi shanten formula.
 */
function standardShanten(counts: number[]): number {
  let best = 8;

  const recurse = (idx: number, melds: number, partials: number, pairs: number): void => {
    let i = idx;
    while (i < NUM_INDICES && counts[i] === 0) i++;
    if (i === NUM_INDICES) {
      const blocks = melds + partials;
      let shanten = 8 - 2 * melds - partials;
      // Used all 5 blocks but none of them is a pair: a head still has to be formed.
      if (blocks === 5 && pairs === 0) shanten += 1;
      if (shanten < best) best = shanten;
      return;
    }

    const blocks = melds + partials;
    const canAddBlock = blocks < 5;

    // Triplet (complete meld)
    if (canAddBlock && counts[i] >= 3) {
      counts[i] -= 3;
      recurse(i, melds + 1, partials, pairs);
      counts[i] += 3;
    }

    // Sequence (complete meld, number tiles only)
    if (canAddBlock && i < 27 && i % 9 <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) {
      counts[i]--;
      counts[i + 1]--;
      counts[i + 2]--;
      recurse(i, melds + 1, partials, pairs);
      counts[i]++;
      counts[i + 1]++;
      counts[i + 2]++;
    }

    // Partial: pair (can become a triplet, or serve as the head)
    if (canAddBlock && counts[i] >= 2) {
      counts[i] -= 2;
      recurse(i, melds, partials + 1, pairs + 1);
      counts[i] += 2;
    }

    // Partial: ryanmen / penchan (adjacent)
    if (canAddBlock && i < 27 && i % 9 <= 7 && counts[i + 1] > 0) {
      counts[i]--;
      counts[i + 1]--;
      recurse(i, melds, partials + 1, pairs);
      counts[i]++;
      counts[i + 1]++;
    }

    // Partial: kanchan (one-gap)
    if (canAddBlock && i < 27 && i % 9 <= 6 && counts[i + 2] > 0) {
      counts[i]--;
      counts[i + 2]--;
      recurse(i, melds, partials + 1, pairs);
      counts[i]++;
      counts[i + 2]++;
    }

    // Skip a floating tile
    counts[i]--;
    recurse(i, melds, partials, pairs);
    counts[i]++;
  };

  recurse(0, 0, 0, 0);
  return best;
}

/** Seven pairs (chiitoitsu): needs 7 distinct pairs. */
function chiitoitsuShanten(counts: number[]): number {
  let pairs = 0;
  let kinds = 0;
  for (let i = 0; i < NUM_INDICES; i++) {
    if (counts[i] > 0) kinds++;
    if (counts[i] >= 2) pairs++; // a kind contributes at most one pair
  }
  // Missing pairs, plus a penalty when fewer than 7 distinct kinds are held.
  return 6 - pairs + (kinds < 7 ? 7 - kinds : 0);
}

/** Thirteen orphans (kokushi musou): one of each terminal/honor + a pair. */
function kokushiShanten(counts: number[]): number {
  const TERMINALS_HONORS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  let kinds = 0;
  let hasPair = false;
  for (const i of TERMINALS_HONORS) {
    if (counts[i] > 0) kinds++;
    if (counts[i] >= 2) hasPair = true;
  }
  return 13 - kinds - (hasPair ? 1 : 0);
}

export function isWinningHand(tileIds: TileId[]): boolean {
  return calculateShanten(tileIds) === -1;
}

/**
 * Shanten toward a standard 4-melds-plus-pair hand only (ignores chiitoitsu and
 * kokushi). Useful for steering coaching toward sequence/triplet hands rather
 * than drifting into a seven-pairs shape that keeps the same overall shanten.
 */
export function standardFormShanten(tileIds: TileId[]): number {
  return standardShanten(tilesToCounts(tileIds));
}

export { indexToKind };

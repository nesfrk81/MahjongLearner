import type { TileId } from './tiles';
import { indexToKind } from './tiles';
import { calculateShanten } from './shanten';
import { NUM_INDICES, tilesToCounts } from './handParse';

/** Tile kinds (34-index) that complete a tenpai hand. Empty if not tenpai. */
export function getWaitIndices(handIds: TileId[]): number[] {
  if (calculateShanten(handIds) !== 0) return [];
  const waits: number[] = [];
  for (let i = 0; i < NUM_INDICES; i++) {
    if (calculateShanten([...handIds, indexToKind(i)]) === -1) waits.push(i);
  }
  return waits;
}

/** Winning tile ids for a tenpai hand. */
export function getWaitTiles(handIds: TileId[]): TileId[] {
  return getWaitIndices(handIds).map(indexToKind);
}

export interface Ukeire {
  /** Distinct tile kinds that reduce shanten by one. */
  kinds: number;
  /** Total live copies of those tiles, accounting for seen tiles. */
  tiles: number;
}

/**
 * Counts the tiles that bring the hand one step closer to a win (lower shanten),
 * i.e. acceptance. For a tenpai hand these are the winning tiles. `seenIds`
 * should include tiles the player can see elsewhere (discards, dora indicators,
 * opponent melds) so copies already gone are not over-counted.
 */
export function countUkeire(handIds: TileId[], seenIds: TileId[] = []): Ukeire {
  const current = calculateShanten(handIds);
  if (current < 0) return { kinds: 0, tiles: 0 };

  const handCounts = tilesToCounts(handIds);
  const seenCounts = tilesToCounts(seenIds);
  let kinds = 0;
  let tiles = 0;
  for (let i = 0; i < NUM_INDICES; i++) {
    if (calculateShanten([...handIds, indexToKind(i)]) === current - 1) {
      const available = Math.max(0, 4 - handCounts[i] - seenCounts[i]);
      if (available > 0) {
        kinds++;
        tiles += available;
      }
    }
  }
  return { kinds, tiles };
}

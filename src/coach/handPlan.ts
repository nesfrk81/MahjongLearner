import type { Tile, TileId } from '@/engine/tiles';
import { indexToKind, tileToIndex } from '@/engine/tiles';
import { calculateShanten } from '@/engine/shanten';
import { getWaitTiles } from '@/engine/ukeire';
import { NUM_INDICES, isTerminalOrHonorIndex, tilesToCounts } from '@/engine/handParse';
import { evaluateHand, type Wind, type WinContext, type YakuResult } from '@/engine/yaku';

export interface TargetHandProjection {
  /** A complete 14-tile hand (sorted) representing one efficient finishing line. */
  tiles: TileId[];
  /** The tile that completes the projected hand. */
  winningTile: TileId;
}

/** Render-ready view of a projected target hand for the coaching UI. */
export interface TargetHandView {
  tiles: Tile[];
  winningTileKey: string;
  yaku: { name: string; han: number }[];
  note: string;
}

const MAX_ITERATIONS = 12;

/** Prefer simple tiles (2-8) for tanyao/pinfu-friendly shapes, then lowest index. */
function preferIndex(indices: number[]): number {
  return [...indices].sort(
    (a, b) =>
      Number(isTerminalOrHonorIndex(a)) - Number(isTerminalOrHonorIndex(b)) || a - b,
  )[0]!;
}

/** 34-indices whose draw lowers shanten by exactly one. */
function acceptanceIndices(hand: TileId[], current: number): number[] {
  const counts = tilesToCounts(hand);
  const result: number[] = [];
  for (let i = 0; i < NUM_INDICES; i++) {
    if (counts[i]! >= 4) continue;
    if (calculateShanten([...hand, indexToKind(i)]) === current - 1) result.push(i);
  }
  return result;
}

function removeOneByIndex(hand: TileId[], index: number): TileId[] {
  const out = [...hand];
  const pos = out.findIndex((id) => tileToIndex(id) === index);
  if (pos >= 0) out.splice(pos, 1);
  return out;
}

/** Pick a tile to discard that keeps shanten at the target, tossing dead weight first. */
function pickDropIndex(hand14: TileId[], targetShanten: number): number | null {
  const counts = tilesToCounts(hand14);
  const candidates: number[] = [];
  for (let i = 0; i < NUM_INDICES; i++) {
    if (counts[i] === 0) continue;
    if (calculateShanten(removeOneByIndex(hand14, i)) === targetShanten) candidates.push(i);
  }
  if (candidates.length === 0) return null;
  // Drop terminals/honors first, then the lowest index.
  return [...candidates].sort(
    (a, b) =>
      Number(isTerminalOrHonorIndex(b)) - Number(isTerminalOrHonorIndex(a)) || a - b,
  )[0]!;
}

function sortTileIds(ids: TileId[]): TileId[] {
  return [...ids].sort((a, b) => tileToIndex(a) - tileToIndex(b));
}

/**
 * Projects one concrete, reasonably efficient finished hand from the current
 * 13-tile hand by greedily drawing the best acceptance tile and discarding dead
 * weight until tenpai, then completing the wait. Returns null if the hand is not
 * a 3n+1 shape or no efficient line is found within the iteration budget.
 */
export function projectTargetHand(handIds: TileId[]): TargetHandProjection | null {
  if (calculateShanten(handIds) === -1) {
    const tiles = sortTileIds(handIds);
    return { tiles, winningTile: tiles[tiles.length - 1]! };
  }
  if (handIds.length % 3 !== 1) return null;

  let hand = [...handIds];
  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const current = calculateShanten(hand);
    if (current === 0) {
      const waits = getWaitTiles(hand);
      if (waits.length === 0) return null;
      const winningTile = indexToKind(preferIndex(waits.map(tileToIndex)));
      return { tiles: sortTileIds([...hand, winningTile]), winningTile };
    }
    const acceptance = acceptanceIndices(hand, current);
    if (acceptance.length === 0) return null;
    hand = [...hand, indexToKind(preferIndex(acceptance))];
    const drop = pickDropIndex(hand, current - 1);
    if (drop === null) return null;
    hand = removeOneByIndex(hand, drop);
  }
  return null;
}

/**
 * Structural yaku for a projected hand (excludes situational riichi/ippatsu/tsumo
 * which depend on how the hand is actually won).
 */
export function summarizeTargetYaku(
  tiles: TileId[],
  winningTile: TileId,
  roundWind: Wind,
  seatWind: Wind,
): YakuResult[] {
  const hand: Tile[] = tiles.map((id, instance) => ({ id, instance }));
  const ctx: WinContext = {
    hand,
    melds: [],
    winningTile: { id: winningTile, instance: -1 },
    isTsumo: false,
    isRiichi: false,
    isIppatsu: false,
    isClosed: true,
    roundWind,
    seatWind,
  };
  return evaluateHand(ctx).yaku;
}

/** Build a render-ready target-hand view (projection + yaku + closing note). */
export function buildTargetHandView(
  handIds: TileId[],
  roundWind: Wind,
  seatWind: Wind,
): TargetHandView | null {
  const projection = projectTargetHand(handIds);
  if (!projection) return null;

  const tiles: Tile[] = projection.tiles.map((id, instance) => ({ id, instance }));
  const winPos = tiles.findIndex((t) => t.id === projection.winningTile);
  const winningTileKey =
    winPos >= 0 ? `${tiles[winPos]!.id}-${tiles[winPos]!.instance}` : '';

  const yaku = summarizeTargetYaku(
    projection.tiles,
    projection.winningTile,
    roundWind,
    seatWind,
  ).map((y) => ({ name: y.name, han: y.han }));

  const note =
    yaku.length === 0
      ? 'No standard yaku yet — keep shaping the hand. Riichi (+1) and self-draw tsumo (+1) are available on a closed hand.'
      : 'Plus Riichi (+1) and self-draw tsumo (+1) when you win on a closed hand.';

  return { tiles, winningTileKey, yaku, note };
}

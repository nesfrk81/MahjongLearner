import type { Tile, TileId } from '@/engine/tiles';
import { isTerminalOrHonor } from '@/engine/tiles';
import { doraFromIndicator } from '@/engine/dora';
import { calculateShanten, standardFormShanten } from '@/engine/shanten';
import { countUkeire } from '@/engine/ukeire';
import { describeTile, tileDisplayName } from './terminology';

export function getDoraBonusIds(indicators: { id: TileId }[]): TileId[] {
  return indicators.map((i) => doraFromIndicator(i.id));
}

export function isDoraTile(id: TileId, doraIds: TileId[]): boolean {
  return doraIds.some((d) => id === d || (d.endsWith('5') && id === `0${d[1]}`));
}

function remainingAfterDiscard(hand: Tile[], discard: Tile): TileId[] {
  return hand
    .filter((t) => !(t.id === discard.id && t.instance === discard.instance))
    .map((t) => t.id);
}

function shantenAfterDiscard(hand: Tile[], discard: Tile): number {
  return calculateShanten(remainingAfterDiscard(hand, discard));
}

function sortKey(
  shantenAfter: number,
  ukeireTiles: number,
  standardShantenAfter: number,
  isDora: boolean,
  isTerminal: boolean,
  atTenpai: boolean,
): number {
  // Lower is better. Priority: get closer to winning, keep the widest acceptance,
  // favour a real (standard) hand shape over drifting into seven pairs, and only
  // then prefer holding onto dora. Efficiency must beat dora retention so we never
  // recommend breaking a sequence just to keep an isolated bonus tile.
  let key = shantenAfter * 1_000_000;
  key -= ukeireTiles * 1_000;
  key += standardShantenAfter * 100;
  if (isDora) key += 20;
  if (atTenpai) {
    if (!isTerminal) key += 5; // at tenpai, nudge toward pitching safer terminals/honors
  } else if (isTerminal) {
    key += 2;
  }
  return key;
}

export interface RankedDiscard {
  tile: Tile;
  tileKey: string;
  label: string;
  shantenAfter: number;
  /** Live tiles that advance the hand (winning tiles when the result is tenpai). */
  ukeireTiles: number;
  /** Distinct kinds that advance the hand. */
  ukeireKinds: number;
  isDora: boolean;
  sortKey: number;
  impact: string;
}

export function explainDiscardImpact(
  beforeShanten: number,
  afterShanten: number,
  tileName: string,
  isDora: boolean,
  ukeireTiles: number,
): string {
  const accept =
    afterShanten === 0
      ? ` ${ukeireTiles} tile${ukeireTiles === 1 ? '' : 's'} complete your hand.`
      : ukeireTiles > 0
        ? ` ${ukeireTiles} tile${ukeireTiles === 1 ? '' : 's'} improve your hand.`
        : '';

  if (beforeShanten === 0 && afterShanten === 0) {
    if (isDora) {
      return `Still ready to win, but ${tileName} is a dora bonus tile — prefer a non-dora discard if you have one.${accept}`;
    }
    return `Keeps you ready to win (tenpai).${accept}`;
  }
  if (afterShanten < beforeShanten) {
    if (isDora) {
      return `Improves shape (${beforeShanten} → ${afterShanten} shanten) but throws away a dora tile.${accept}`;
    }
    return `Improves your hand (${beforeShanten} → ${afterShanten} shanten).${accept}`;
  }
  if (isDora) {
    return `Same shanten (${afterShanten}), but ${tileName} is a dora bonus tile — keep it if you can.${accept}`;
  }
  if (afterShanten === beforeShanten) {
    return `Same shanten (${afterShanten}) — ${tileName} does not connect to your sequences or pairs.${accept}`;
  }
  return `${tileName} would slow your hand (${beforeShanten} → ${afterShanten} shanten).`;
}

export function rankDiscards(
  hand: Tile[],
  discards: Tile[],
  doraIndicators: { id: TileId }[],
  currentShanten: number,
  seen: TileId[] = [],
): RankedDiscard[] {
  const doraIds = getDoraBonusIds(doraIndicators);
  const atTenpai = currentShanten === 0;

  const ranked = discards.map((tile) => {
    const remaining = remainingAfterDiscard(hand, tile);
    const shantenAfter = calculateShanten(remaining);
    const standardShantenAfter = standardFormShanten(remaining);
    const ukeire = countUkeire(remaining, [...seen, tile.id]);
    const isDora = isDoraTile(tile.id, doraIds);
    const isTerminal = isTerminalOrHonor(tile.id);
    const name = describeTile(tile.id).name;
    return {
      tile,
      tileKey: `${tile.id}-${tile.instance}`,
      label: tileDisplayName(tile.id),
      shantenAfter,
      ukeireTiles: ukeire.tiles,
      ukeireKinds: ukeire.kinds,
      isDora,
      sortKey: sortKey(
        shantenAfter,
        ukeire.tiles,
        standardShantenAfter,
        isDora,
        isTerminal,
        atTenpai || shantenAfter === 0,
      ),
      impact: explainDiscardImpact(currentShanten, shantenAfter, name, isDora, ukeire.tiles),
    };
  });

  ranked.sort(
    (a, b) =>
      a.sortKey - b.sortKey ||
      a.label.localeCompare(b.label) ||
      a.tile.instance - b.tile.instance,
  );

  return ranked;
}

/** Best discard that keeps tenpai (shanten 0 after discard). */
export function rankTenpaiDiscards(
  hand: Tile[],
  discards: Tile[],
  doraIndicators: { id: TileId }[],
  seen: TileId[] = [],
): RankedDiscard[] {
  const safe = discards.filter((d) => shantenAfterDiscard(hand, d) === 0);
  const pool = safe.length > 0 ? safe : discards;
  return rankDiscards(hand, pool, doraIndicators, 0, seen);
}

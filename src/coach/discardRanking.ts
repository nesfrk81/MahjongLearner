import type { Tile, TileId } from '@/engine/tiles';
import { isTerminalOrHonor } from '@/engine/tiles';
import { doraFromIndicator } from '@/engine/dora';
import { calculateShanten } from '@/engine/shanten';
import { describeTile, tileDisplayName } from './terminology';

export function getDoraBonusIds(indicators: { id: TileId }[]): TileId[] {
  return indicators.map((i) => doraFromIndicator(i.id));
}

export function isDoraTile(id: TileId, doraIds: TileId[]): boolean {
  return doraIds.some((d) => id === d || (d.endsWith('5') && id === `0${d[1]}`));
}

function shantenAfterDiscard(hand: Tile[], discard: Tile): number {
  const ids = hand
    .filter((t) => !(t.id === discard.id && t.instance === discard.instance))
    .map((t) => t.id);
  return calculateShanten(ids);
}

function sortKey(
  shantenAfter: number,
  isDora: boolean,
  isTerminal: boolean,
  atTenpai: boolean,
): number {
  let key = shantenAfter * 10_000;
  if (isDora) key += 5_000;
  if (atTenpai) {
    if (!isTerminal) key += 200;
  } else if (isTerminal) {
    key += 100;
  }
  return key;
}

export interface RankedDiscard {
  tile: Tile;
  tileKey: string;
  label: string;
  shantenAfter: number;
  isDora: boolean;
  sortKey: number;
  impact: string;
}

export function explainDiscardImpact(
  beforeShanten: number,
  afterShanten: number,
  tileName: string,
  isDora: boolean,
): string {
  if (beforeShanten === 0 && afterShanten === 0) {
    if (isDora) {
      return `Still ready to win, but ${tileName} is a dora bonus tile — prefer a non-dora discard if you have one.`;
    }
    return `Keeps you ready to win (tenpai).`;
  }
  if (afterShanten < beforeShanten) {
    if (isDora) {
      return `Improves shape (${beforeShanten} → ${afterShanten} shanten) but throws away a dora tile.`;
    }
    return `Improves your hand (${beforeShanten} → ${afterShanten} shanten).`;
  }
  if (isDora) {
    return `Same shanten (${afterShanten}), but ${tileName} is a dora bonus tile — keep it if you can.`;
  }
  if (afterShanten === beforeShanten) {
    return `Same shanten (${afterShanten}) — ${tileName} does not connect to your sequences or pairs.`;
  }
  return `${tileName} would slow your hand (${beforeShanten} → ${afterShanten} shanten).`;
}

export function rankDiscards(
  hand: Tile[],
  discards: Tile[],
  doraIndicators: { id: TileId }[],
  currentShanten: number,
): RankedDiscard[] {
  const doraIds = getDoraBonusIds(doraIndicators);
  const atTenpai = currentShanten === 0;

  const ranked = discards.map((tile) => {
    const shantenAfter = shantenAfterDiscard(hand, tile);
    const isDora = isDoraTile(tile.id, doraIds);
    const isTerminal = isTerminalOrHonor(tile.id);
    const name = describeTile(tile.id).name;
    return {
      tile,
      tileKey: `${tile.id}-${tile.instance}`,
      label: tileDisplayName(tile.id),
      shantenAfter,
      isDora,
      sortKey: sortKey(shantenAfter, isDora, isTerminal, atTenpai || shantenAfter === 0),
      impact: explainDiscardImpact(currentShanten, shantenAfter, name, isDora),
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
): RankedDiscard[] {
  const safe = discards.filter((d) => shantenAfterDiscard(hand, d) === 0);
  const pool = safe.length > 0 ? safe : discards;
  return rankDiscards(hand, pool, doraIndicators, 0);
}

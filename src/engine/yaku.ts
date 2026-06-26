import type { Tile, TileId } from './tiles';
import { isSimple, isTerminalOrHonor, sortTiles } from './tiles';

export type Wind = 'E' | 'S' | 'W' | 'N';

export interface Meld {
  type: 'chi' | 'pon' | 'kan';
  tiles: Tile[];
  open: boolean;
}

export interface YakuResult {
  id: string;
  name: string;
  han: number;
}

export interface WinContext {
  hand: Tile[];
  melds: Meld[];
  winningTile: Tile;
  isTsumo: boolean;
  isRiichi: boolean;
  isIppatsu: boolean;
  isClosed: boolean;
  roundWind: Wind;
  seatWind: Wind;
}

export function detectYaku(ctx: WinContext): YakuResult[] {
  const yaku: YakuResult[] = [];
  const allIds = [...ctx.melds.flatMap((m) => m.tiles.map((t) => t.id)), ...ctx.hand.map((t) => t.id)];

  if (ctx.isRiichi) yaku.push({ id: 'riichi', name: 'Riichi', han: 1 });
  if (ctx.isIppatsu) yaku.push({ id: 'ippatsu', name: 'Ippatsu', han: 1 });
  if (ctx.isTsumo && ctx.isClosed) yaku.push({ id: 'tsumo', name: 'Menzenchin tsumo', han: 1 });

  if (allIds.every(isSimple)) {
    yaku.push({ id: 'tanyao', name: 'Tanyao', han: 1 });
  }

  const closedChiiOnly =
    ctx.isClosed &&
    ctx.melds.length === 0 &&
    !hasOpenMelds(ctx.melds) &&
    isPinfuShape(ctx.hand, ctx.winningTile);

  if (closedChiiOnly) {
    yaku.push({ id: 'pinfu', name: 'Pinfu', han: 1 });
  }

  for (const m of ctx.melds) {
    if (m.type === 'pon' || m.type === 'kan') {
      const id = m.tiles[0].id;
      if (id === '5z' || id === '6z' || id === '7z') {
        yaku.push({ id: `yakuhai-${id}`, name: 'Yakuhai (dragon)', han: 1 });
      }
      if (id === windToTile(ctx.roundWind)) {
        yaku.push({ id: 'yakuhai-round', name: 'Yakuhai (round wind)', han: 1 });
      }
      if (id === windToTile(ctx.seatWind)) {
        yaku.push({ id: 'yakuhai-seat', name: 'Yakuhai (seat wind)', han: 1 });
      }
    }
  }

  // Closed triplets in hand
  const counts = countKinds(ctx.hand);
  for (const [id, n] of counts) {
    if (n >= 3) {
      if (id === '5z' || id === '6z' || id === '7z') {
        yaku.push({ id: `yakuhai-${id}`, name: 'Yakuhai (dragon)', han: 1 });
      }
      if (id === windToTile(ctx.roundWind)) {
        yaku.push({ id: 'yakuhai-round', name: 'Yakuhai (round wind)', han: 1 });
      }
      if (id === windToTile(ctx.seatWind)) {
        yaku.push({ id: 'yakuhai-seat', name: 'Yakuhai (seat wind)', han: 1 });
      }
    }
  }

  return dedupeYaku(yaku);
}

export function hasMinimumYaku(yaku: YakuResult[]): boolean {
  return yaku.reduce((sum, y) => sum + y.han, 0) >= 1;
}

function dedupeYaku(yaku: YakuResult[]): YakuResult[] {
  const seen = new Set<string>();
  return yaku.filter((y) => {
    if (seen.has(y.id)) return false;
    seen.add(y.id);
    return true;
  });
}

function hasOpenMelds(melds: Meld[]): boolean {
  return melds.some((m) => m.open);
}

function windToTile(w: Wind): TileId {
  return ({ E: '1z', S: '2z', W: '3z', N: '4z' } as const)[w];
}

function countKinds(tiles: Tile[]): Map<TileId, number> {
  const m = new Map<TileId, number>();
  for (const t of tiles) m.set(t.id, (m.get(t.id) ?? 0) + 1);
  return m;
}

/** Simplified pinfu shape check */
function isPinfuShape(hand: Tile[], winningTile: Tile): boolean {
  const ids = sortTiles([...hand, winningTile]).map((t) => t.id);
  if (ids.some(isTerminalOrHonor)) return false;
  return true;
}

export function totalHan(yaku: YakuResult[], doraCount: number): number {
  return yaku.reduce((s, y) => s + y.han, 0) + doraCount;
}

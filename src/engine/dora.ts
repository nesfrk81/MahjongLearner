import type { Tile, TileId } from './tiles';

/** Tile that counts as +1 dora for each copy in the winning hand */
export function doraFromIndicator(indicatorId: TileId): TileId {
  if (indicatorId.startsWith('0')) {
    const suit = indicatorId[1] as 'm' | 'p' | 's';
    return `${5}${suit}` as TileId;
  }
  if (indicatorId.endsWith('z')) {
    const n = parseInt(indicatorId[0], 10);
    if (n <= 4) return `${(n % 4) + 1}z` as TileId;
    if (n === 7) return '5z';
    return `${n + 1}z` as TileId;
  }
  const num = parseInt(indicatorId[0], 10);
  const suit = indicatorId[1] as 'm' | 'p' | 's';
  const next = num === 9 ? 1 : num + 1;
  return `${next}${suit}` as TileId;
}

export function countDoraInTiles(tiles: Tile[], indicators: Tile[]): number {
  let total = 0;
  for (const indicator of indicators) {
    const doraId = doraFromIndicator(indicator.id);
    for (const t of tiles) {
      if (t.id === doraId || (doraId.endsWith('5') && t.id === `0${doraId[1]}`)) {
        total += 1;
      }
    }
  }
  return total;
}

export type Suit = 'm' | 'p' | 's';

/** Standard riichi tile id: 1-9 + suit, 0+suit = red five, 1z-7z = honors */
export type TileId =
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}${Suit}`
  | `0${Suit}`
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7}z`;

export interface Tile {
  id: TileId;
  /** Unique instance id within a wall */
  instance: number;
}

export const ALL_TILE_KINDS: TileId[] = [
  '1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m',
  '1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p',
  '1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s',
  '1z', '2z', '3z', '4z', '5z', '6z', '7z',
];

export const RED_FIVE_KINDS: TileId[] = ['0m', '0p', '0s'];

export function tileKindLabel(id: TileId): string {
  if (id.endsWith('z')) {
    const map: Record<string, string> = {
      '1z': 'East',
      '2z': 'South',
      '3z': 'West',
      '4z': 'North',
      '5z': 'White',
      '6z': 'Green',
      '7z': 'Red',
    };
    return map[id] ?? id;
  }
  if (id.startsWith('0')) {
    return `Red ${id[1] === 'm' ? 'Man' : id[1] === 'p' ? 'Pin' : 'Sou'} 5`;
  }
  const num = id[0];
  const suit = id[1] === 'm' ? 'Man' : id[1] === 'p' ? 'Pin' : 'Sou';
  return `${num}-${suit}`;
}

export function tileSortKey(id: TileId): number {
  if (id.startsWith('0')) {
    const suit = id[1];
    return (suit === 'm' ? 0 : suit === 'p' ? 1 : 2) * 10 + 4.5;
  }
  if (id.endsWith('z')) {
    return 100 + parseInt(id[0], 10);
  }
  const num = parseInt(id[0], 10);
  const suit = id[1];
  return (suit === 'm' ? 0 : suit === 'p' ? 1 : 2) * 10 + num;
}

export function sortTiles(tiles: Tile[]): Tile[] {
  return [...tiles].sort((a, b) => tileSortKey(a.id) - tileSortKey(b.id));
}

export function createWall(redFives: boolean, rng: () => number): Tile[] {
  const kinds: TileId[] = [];
  for (const kind of ALL_TILE_KINDS) {
    if (redFives && kind === '5m') kinds.push('0m', '5m', '5m', '5m');
    else if (redFives && kind === '5p') kinds.push('0p', '5p', '5p', '5p');
    else if (redFives && kind === '5s') kinds.push('0s', '5s', '5s', '5s');
    else {
      for (let i = 0; i < 4; i++) kinds.push(kind);
    }
  }

  const shuffled = [...kinds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.map((id, instance) => ({ id, instance }));
}

export function tilesEqual(a: Tile, b: Tile): boolean {
  return a.id === b.id && a.instance === b.instance;
}

export function countByKind(tiles: Tile[]): Map<TileId, number> {
  const map = new Map<TileId, number>();
  for (const t of tiles) {
    map.set(t.id, (map.get(t.id) ?? 0) + 1);
  }
  return map;
}

export function isTerminalOrHonor(id: TileId): boolean {
  if (id.endsWith('z')) return true;
  const num = id.startsWith('0') ? 5 : parseInt(id[0], 10);
  return num === 1 || num === 9;
}

export function isSimple(id: TileId): boolean {
  return !isTerminalOrHonor(id);
}

export function tileToIndex(id: TileId): number {
  if (id.endsWith('z')) return 27 + parseInt(id[0], 10) - 1;
  if (id.startsWith('0')) {
    const suit = id[1];
    return (suit === 'm' ? 0 : suit === 'p' ? 9 : 18) + 4;
  }
  const num = parseInt(id[0], 10) - 1;
  const suit = id[1];
  return (suit === 'm' ? 0 : suit === 'p' ? 9 : 18) + num;
}

export function indexToKind(index: number): TileId {
  if (index >= 27) return `${(index - 27 + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7}z`;
  const suitIndex = Math.floor(index / 9);
  const num = (index % 9) + 1;
  const suit = suitIndex === 0 ? 'm' : suitIndex === 1 ? 'p' : 's';
  return `${num as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}${suit}`;
}

/** FluffyStuff Regular SVG filename (without extension) */
export function tileAssetName(id: TileId): string {
  if (id.endsWith('z')) {
    const map: Record<string, string> = {
      '1z': 'Ton',
      '2z': 'Nan',
      '3z': 'Shaa',
      '4z': 'Pei',
      '5z': 'Haku',
      '6z': 'Hatsu',
      '7z': 'Chun',
    };
    return map[id] ?? 'Haku';
  }
  if (id.startsWith('0')) {
    const suit = id[1];
    return `${suit === 'm' ? 'Man' : suit === 'p' ? 'Pin' : 'Sou'}5-Dora`;
  }
  const suit = id[1] === 'm' ? 'Man' : id[1] === 'p' ? 'Pin' : 'Sou';
  const num = id[0];
  return `${suit}${num}`;
}

export function tileAssetPath(id: TileId, theme: 'regular' | 'black' = 'regular'): string {
  const base = import.meta.env.BASE_URL;
  return `${base}tiles/${theme}/${tileAssetName(id)}.svg`;
}

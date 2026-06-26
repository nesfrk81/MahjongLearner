import { describe, expect, it } from 'vitest';
import type { GameState } from '@/engine/game';
import { getWaits, isFuriten } from '@/engine/game';
import type { Tile, TileId } from '@/engine/tiles';

function tiles(ids: string[]): Tile[] {
  return ids.map((id, i) => ({ id: id as TileId, instance: i }));
}

function stateWith(hand: string[], discards: string[], furiten = false): GameState {
  return {
    hands: [tiles(hand), []],
    discards: [tiles(discards), []],
    melds: [[], []],
    furiten: [furiten, false],
  } as unknown as GameState;
}

const TENPAI = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','2p','3p','9s','9s'];

describe('furiten', () => {
  it('reports the correct waits', () => {
    expect(getWaits(stateWith(TENPAI, []), 0).sort()).toEqual(['1p', '4p']);
  });

  it('is furiten when a wait tile sits in your own discards', () => {
    expect(isFuriten(stateWith(TENPAI, ['4p']), 0)).toBe(true);
  });

  it('treats a discarded red five as the same wait', () => {
    const handWaiting5 = ['2m','3m','4m','6m','7m','2p','3p','4p','5p','6p','7p','9s','9s'];
    // waits on 5m / 8m; discarding the red five (0m) must still cause furiten
    expect(getWaits(stateWith(handWaiting5, []), 0)).toContain('5m');
    expect(isFuriten(stateWith(handWaiting5, ['0m']), 0)).toBe(true);
  });

  it('is not furiten when no wait tile was discarded', () => {
    expect(isFuriten(stateWith(TENPAI, ['1z', '5s']), 0)).toBe(false);
  });

  it('respects the stored furiten flag (e.g. missed ron / riichi pass)', () => {
    expect(isFuriten(stateWith(TENPAI, [], true), 0)).toBe(true);
  });
});

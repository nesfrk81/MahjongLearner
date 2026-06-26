import { describe, expect, it } from 'vitest';
import { basePoints, calculatePoints } from '@/engine/score';
import { countUkeire, getWaitTiles } from '@/engine/ukeire';
import type { TileId } from '@/engine/tiles';

describe('base points', () => {
  it('caps small han/fu at mangan base', () => {
    expect(basePoints(3, 40)).toBe(1280); // 40 * 2^5
    expect(basePoints(4, 40)).toBe(2000); // 40 * 2^6 = 2560 -> capped
    expect(basePoints(5, 30)).toBe(2000); // mangan
  });

  it('uses limit-hand tiers', () => {
    expect(basePoints(6, 30)).toBe(3000); // haneman
    expect(basePoints(8, 30)).toBe(4000); // baiman
    expect(basePoints(11, 30)).toBe(6000); // sanbaiman
    expect(basePoints(13, 30)).toBe(8000); // yakuman
  });
});

describe('calculatePoints (2-player full-value model)', () => {
  it('non-dealer values round up to 100', () => {
    expect(calculatePoints(3, 40, false, false)).toBe(5200); // 1280*4 = 5120 -> 5200
    expect(calculatePoints(5, 30, false, false)).toBe(8000); // mangan
    expect(calculatePoints(6, 30, false, false)).toBe(12000); // haneman
    expect(calculatePoints(13, 30, false, false)).toBe(32000); // yakuman
  });

  it('dealer values use the 6x multiplier', () => {
    expect(calculatePoints(5, 30, false, true)).toBe(12000); // dealer mangan
    expect(calculatePoints(4, 30, true, true)).toBe(11600); // 1920*6 = 11520 -> 11600
  });
});

describe('ukeire / waits', () => {
  it('reports both waiting tiles of a ryanmen tenpai', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','2p','3p','9s','9s'];
    expect(getWaitTiles(hand).sort()).toEqual(['1p', '4p']);
    const u = countUkeire(hand);
    expect(u.kinds).toBe(2);
    expect(u.tiles).toBe(8); // four of each, none seen
  });

  it('subtracts seen copies from acceptance', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','2p','3p','9s','9s'];
    const u = countUkeire(hand, ['1p', '1p', '4p']);
    expect(u.tiles).toBe(5); // 1p: 2 left, 4p: 3 left
  });

  it('reports a three-sided wait correctly', () => {
    const hand: TileId[] = ['2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','9s','9s'];
    expect(getWaitTiles(hand).sort()).toEqual(['1p', '4p', '7p']);
  });
});

import { describe, expect, it } from 'vitest';
import type { Tile } from '@/engine/tiles';
import { rankDiscards, rankTenpaiDiscards } from '@/coach/discardRanking';

function tile(id: Tile['id'], instance: number): Tile {
  return { id, instance };
}

describe('discardRanking', () => {
  it('prefers non-dora discards at equal shanten', () => {
    const hand = [
      tile('8m', 1),
      tile('9m', 1),
      tile('2m', 1),
      tile('3m', 1),
      tile('4m', 1),
      tile('5m', 1),
      tile('6m', 1),
      tile('7m', 1),
      tile('2p', 1),
      tile('3p', 1),
      tile('4p', 1),
      tile('5p', 1),
      tile('6p', 1),
    ];
    const discards = [hand[0]!, hand[1]!];
    const indicators = [tile('7m', 99)];

    const ranked = rankDiscards(hand, discards, indicators, 1);
    expect(ranked[0]!.tile.id).toBe('9m');
    expect(ranked[0]!.isDora).toBe(false);
    expect(ranked.some((r) => r.tile.id === '8m' && r.isDora)).toBe(true);
  });

  it('ranks tenpai discards without recommending dora first', () => {
    const hand = [
      tile('8m', 1),
      tile('9m', 1),
      tile('2m', 1),
      tile('3m', 1),
      tile('4m', 1),
      tile('5m', 1),
      tile('6m', 1),
      tile('7m', 1),
      tile('2p', 1),
      tile('3p', 1),
      tile('4p', 1),
      tile('5p', 1),
      tile('6p', 1),
      tile('7p', 1),
    ];
    const discards = [hand[0]!, hand[1]!];
    const indicators = [tile('7m', 99)];

    const ranked = rankTenpaiDiscards(hand, discards, indicators);
    expect(ranked[0]!.tile.id).toBe('9m');
    expect(ranked.find((r) => r.tile.id === '8m')?.isDora).toBe(true);
  });
});

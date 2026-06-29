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

  it('recommends discarding a dora when it is the more efficient play', () => {
    // 4 complete melds + two floaters: 5m (dora) and 9p. The 5m tanki is dead
    // (all other copies are visible), so keeping the dora would leave a 0-tile
    // wait. Efficiency must win over dora retention.
    const hand = [
      tile('5m', 1),
      tile('9p', 1),
      tile('2p', 1),
      tile('3p', 1),
      tile('4p', 1),
      tile('5p', 1),
      tile('6p', 1),
      tile('7p', 1),
      tile('2s', 1),
      tile('3s', 1),
      tile('4s', 1),
      tile('6s', 1),
      tile('7s', 1),
      tile('8s', 1),
    ];
    const discards = [hand[0]!, hand[1]!];
    const indicators = [tile('4m', 99)]; // dora is 5m
    const seen: Tile['id'][] = ['5m', '5m', '5m']; // the dora's tanki is dead

    const ranked = rankDiscards(hand, discards, indicators, 0, seen);
    expect(ranked[0]!.tile.id).toBe('5m');
    expect(ranked[0]!.isDora).toBe(true);
    expect(ranked[0]!.ukeireTiles).toBeGreaterThan(
      ranked.find((r) => r.tile.id === '9p')!.ukeireTiles,
    );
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

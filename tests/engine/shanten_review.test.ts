import { describe, expect, it } from 'vitest';
import { calculateShanten, isWinningHand } from '@/engine/shanten';
import type { TileId } from '@/engine/tiles';

describe('shanten correctness', () => {
  it('detects tanki tenpai (4 melds + floating tile)', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','1p','2p','3p','5s'];
    expect(calculateShanten(hand)).toBe(0);
  });

  it('detects ryanmen tenpai with a pair head', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','5p','5p','3p','4p'];
    expect(calculateShanten(hand)).toBe(0);
  });

  it('detects kanchan tenpai with a pair head', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','5p','5p','3p','5p'];
    expect(calculateShanten(hand)).toBe(0);
  });

  it('counts 1-shanten with a pair', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','5p','5p','2p','9s'];
    expect(calculateShanten(hand)).toBe(1);
  });

  it('counts 1-shanten for a no-pair shape (3 melds + 2 taatsu)', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','1p','2p','3p','7m','8m','4p','5p'];
    expect(calculateShanten(hand)).toBe(1);
  });

  it('counts chiitoitsu tenpai', () => {
    const hand: TileId[] = ['1m','1m','3m','3m','5m','5m','7m','7m','9m','9m','2p','2p','4p'];
    expect(calculateShanten(hand)).toBe(0);
  });

  it('does not over-credit four-of-a-kind for chiitoitsu', () => {
    // Five usable pairs (the quad only counts once) and just 6 distinct kinds,
    // so chiitoitsu is 2-shanten. The old code double-counted the quad as two
    // pairs and wrongly reported 1.
    const hand: TileId[] = ['1m','1m','1m','1m','3m','3m','5m','5m','7m','7m','9m','9m','2p'];
    expect(calculateShanten(hand)).toBe(2);
  });

  it('recognises complete standard hands', () => {
    const hand: TileId[] = ['1m','2m','3m','4m','5m','6m','7m','8m','9m','1p','2p','3p','5s','5s'];
    expect(calculateShanten(hand)).toBe(-1);
    expect(isWinningHand(hand)).toBe(true);
  });

  it('counts kokushi shanten', () => {
    const hand: TileId[] = ['1m','9m','1p','9p','1s','9s','1z','2z','3z','4z','5z','6z','6z'];
    expect(calculateShanten(hand)).toBe(0);
  });
});

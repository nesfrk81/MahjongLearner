import { describe, expect, it } from 'vitest';
import { projectTargetHand, summarizeTargetYaku } from '@/coach/handPlan';
import { calculateShanten } from '@/engine/shanten';
import type { TileId } from '@/engine/tiles';

describe('projectTargetHand', () => {
  it('completes a tenpai hand into a 14-tile winning hand', () => {
    const hand: TileId[] = [
      '2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','7p','9s',
    ];
    const result = projectTargetHand(hand);
    expect(result).not.toBeNull();
    expect(result!.tiles).toHaveLength(14);
    expect(calculateShanten(result!.tiles)).toBe(-1);
    expect(result!.tiles).toContain(result!.winningTile);
  });

  it('projects a complete hand from a 1-shanten hand', () => {
    const hand: TileId[] = [
      '2m','3m','4m','5m','6m','7m','2p','3p','5p','6p','9s','9s','1z',
    ];
    const result = projectTargetHand(hand);
    expect(result).not.toBeNull();
    expect(result!.tiles).toHaveLength(14);
    expect(calculateShanten(result!.tiles)).toBe(-1);
  });

  it('is stable across repeated calls (deterministic)', () => {
    const hand: TileId[] = [
      '2m','3m','4m','5m','6m','7m','2p','3p','5p','6p','9s','9s','1z',
    ];
    expect(projectTargetHand(hand)).toEqual(projectTargetHand(hand));
  });

  it('returns null for a non 3n+1 hand', () => {
    const hand: TileId[] = ['2m', '3m', '4m']; // 3 tiles, not 13/10/7
    expect(projectTargetHand(hand)).toBeNull();
  });
});

describe('summarizeTargetYaku', () => {
  it('reports Tanyao for an all-simples finished hand', () => {
    const tiles: TileId[] = [
      '2m','3m','4m','3p','4p','5p','5p','6p','7p','3s','4s','5s','6s','6s',
    ];
    const yaku = summarizeTargetYaku(tiles, '6s', 'E', 'W');
    expect(yaku.some((y) => y.id === 'tanyao')).toBe(true);
  });
});

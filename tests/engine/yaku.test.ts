import { describe, expect, it } from 'vitest';
import type { Tile, TileId } from '@/engine/tiles';
import { evaluateHand, type Wind, type WinContext } from '@/engine/yaku';

function tiles(ids: TileId[]): Tile[] {
  return ids.map((id, i) => ({ id, instance: i }));
}

function ctx(partial: {
  hand: TileId[];
  winning: TileId;
  isTsumo?: boolean;
  isRiichi?: boolean;
  isIppatsu?: boolean;
  isClosed?: boolean;
  roundWind?: Wind;
  seatWind?: Wind;
}): WinContext {
  return {
    hand: tiles(partial.hand),
    melds: [],
    winningTile: { id: partial.winning, instance: 99 },
    isTsumo: partial.isTsumo ?? false,
    isRiichi: partial.isRiichi ?? false,
    isIppatsu: partial.isIppatsu ?? false,
    isClosed: partial.isClosed ?? true,
    roundWind: partial.roundWind ?? 'E',
    seatWind: partial.seatWind ?? 'W',
  };
}

function ids(e: { yaku: { id: string }[] }): string[] {
  return e.yaku.map((y) => y.id);
}

describe('yaku detection', () => {
  it('detects pinfu (closed, all sequences, ryanmen, non-yakuhai pair) — ron 30 fu', () => {
    const e = evaluateHand(
      ctx({ hand: ['2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','9s','9s'], winning: '7p' }),
    );
    expect(ids(e)).toContain('pinfu');
    expect(ids(e)).not.toContain('tanyao');
    expect(e.fu).toBe(30);
  });

  it('detects tanyao + pinfu + tsumo (20 fu)', () => {
    const e = evaluateHand(
      ctx({
        hand: ['2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','7p','8s','8s'],
        winning: '7p',
        isTsumo: true,
      }),
    );
    expect(ids(e)).toContain('pinfu');
    expect(ids(e)).toContain('tanyao');
    expect(ids(e)).toContain('tsumo');
    expect(e.fu).toBe(20);
  });

  it('detects yakuhai (dragon) on a shanpon ron', () => {
    const e = evaluateHand(
      ctx({ hand: ['7z','7z','2m','3m','4m','5m','6m','7m','2p','3p','4p','5s','5s'], winning: '7z' }),
    );
    expect(ids(e)).toContain('yakuhai-33');
  });

  it('detects sanshoku doujun (closed = 2 han)', () => {
    const e = evaluateHand(
      ctx({
        hand: ['2m','3m','4m','2p','3p','4p','2s','3s','4s','5m','6m','5z','5z'],
        winning: '7m',
        isTsumo: true,
      }),
    );
    const sanshoku = e.yaku.find((y) => y.id === 'sanshoku');
    expect(sanshoku?.han).toBe(2);
  });

  it('detects toitoi + sanankou on a closed tsumo of four triplets', () => {
    const e = evaluateHand(
      ctx({
        hand: ['2m','2m','2m','5m','5m','5m','3p','3p','3p','7s','7s','7s','9s','9s'],
        winning: '9s',
        isTsumo: true,
      }),
    );
    expect(ids(e)).toContain('toitoi');
    expect(ids(e)).toContain('sanankou');
  });

  it('detects ittsu (closed = 2 han)', () => {
    const e = evaluateHand(
      ctx({
        hand: ['1m','2m','3m','4m','5m','6m','7m','8m','9m','2p','3p','5s','5s'],
        winning: '4p',
        isTsumo: true,
      }),
    );
    const ittsu = e.yaku.find((y) => y.id === 'ittsu');
    expect(ittsu?.han).toBe(2);
  });

  it('detects chiitoitsu (2 han, 25 fu)', () => {
    const e = evaluateHand(
      ctx({
        hand: ['1m','1m','3m','3m','5m','5m','7m','7m','9m','9m','2p','2p','4p'],
        winning: '4p',
        isTsumo: true,
      }),
    );
    expect(ids(e)).toContain('chiitoitsu');
    expect(e.fu).toBe(25);
  });

  it('detects honitsu (closed = 3 han)', () => {
    const e = evaluateHand(
      ctx({
        hand: ['1m','2m','3m','4m','5m','6m','7m','8m','9m','5z','5z','5z','1m'],
        winning: '1m',
        isTsumo: true,
      }),
    );
    const honitsu = e.yaku.find((y) => y.id === 'honitsu');
    expect(honitsu?.han).toBe(3);
  });

  it('counts riichi + ippatsu flags', () => {
    const e = evaluateHand(
      ctx({
        hand: ['2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','9s','9s'],
        winning: '7p',
        isRiichi: true,
        isIppatsu: true,
      }),
    );
    expect(ids(e)).toContain('riichi');
    expect(ids(e)).toContain('ippatsu');
  });
});

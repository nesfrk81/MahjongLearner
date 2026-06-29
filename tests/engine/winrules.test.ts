import { describe, expect, it } from 'vitest';
import {
  canRon,
  canTsumo,
  canWinOnTile,
  isMatchOver,
  matchWinner,
  type GameState,
} from '@/engine/game';
import type { Tile, TileId } from '@/engine/tiles';

function tiles(ids: string[]): Tile[] {
  return ids.map((id, i) => ({ id: id as TileId, instance: i }));
}

// A complete 14-tile hand (234m 567m 234p 567p 99s) just drawn by player 0.
const COMPLETE_14 = [
  '2m','3m','4m','5m','6m','7m','2p','3p','4p','5p','6p','7p','9s','9s',
];

function baseState(overrides: Partial<GameState>): GameState {
  return {
    phase: 'discard',
    currentPlayer: 0,
    hands: [tiles(COMPLETE_14), []],
    melds: [[], []],
    discards: [[], []],
    riichi: [false, false],
    ippatsu: [false, false],
    furiten: [false, false],
    doraIndicators: [],
    roundWind: 'E',
    seatWind: ['E', 'W'],
    drawnTile: { id: '9s' as TileId, instance: 13 },
    lastDiscard: { id: '1z' as TileId, instance: 200 },
    lastDiscardPlayer: 1,
    scores: [25000, 25000],
    ...overrides,
  } as unknown as GameState;
}

describe('win rules', () => {
  it('allows tsumo but NOT ron while holding a freshly drawn winning tile', () => {
    const state = baseState({ phase: 'discard', currentPlayer: 0 });
    expect(canTsumo(state, 0)).toBe(true);
    expect(canRon(state, 0)).toBe(false);
  });

  it('canWinOnTile rejects a 14-tile hand (would be a tsumo, not a ron)', () => {
    const state = baseState({ phase: 'call' });
    expect(canWinOnTile(state, 0, state.lastDiscard!)).toBe(false);
  });
});

describe('match end', () => {
  it('ends when a player goes below zero', () => {
    expect(isMatchOver(baseState({ scores: [25000, 25000] }))).toBe(false);
    expect(isMatchOver(baseState({ scores: [-500, 50500] }))).toBe(true);
  });

  it('awards the match to the solvent player', () => {
    expect(matchWinner(baseState({ scores: [-500, 50500] }))).toBe(1);
    expect(matchWinner(baseState({ scores: [30000, -1000] }))).toBe(0);
    expect(matchWinner(baseState({ scores: [25000, 25000] }))).toBeNull();
  });
});

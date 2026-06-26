import { describe, expect, it } from 'vitest';
import { createWall, ALL_TILE_KINDS } from '@/engine/tiles';
import { calculateShanten, isWinningHand } from '@/engine/shanten';
import { createGame, getShanten, wallRemaining } from '@/engine/game';
import { createRng } from '@/engine/rng';

describe('tiles', () => {
  it('creates a 136-tile wall', () => {
    const wall = createWall(true, createRng('test'));
    expect(wall).toHaveLength(136);
  });

  it('includes red fives when enabled', () => {
    const wall = createWall(true, createRng('red'));
    const ids = wall.map((t) => t.id);
    expect(ids.filter((id) => id === '0m')).toHaveLength(1);
  });
});

describe('shanten', () => {
  it('returns -1 for a complete 14-tile hand', () => {
    const hand = [
      '2m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m', '9m', '9m', '5p', '5p', '5p',
    ] as const;
    expect(calculateShanten([...hand])).toBe(-1);
    expect(isWinningHand([...hand])).toBe(true);
  });

  it('returns low shanten for tenpai-like hand (13 tiles)', () => {
    const hand = [
      '2m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m', '9m', '9m', '5p', '5p',
    ] as const;
    expect(calculateShanten([...hand])).toBeLessThanOrEqual(1);
  });
});

describe('game', () => {
  it('starts with dealer ready to discard', () => {
    const game = createGame({ redFives: false, seed: 'deal-test' });
    expect(game.hands[0]).toHaveLength(14);
    expect(game.hands[1]).toHaveLength(13);
    expect(game.currentPlayer).toBe(0);
    expect(game.phase).toBe('discard');
    expect(wallRemaining(game)).toBe(136 - 27);
  });

  it('calculates shanten for player hand', () => {
    const game = createGame({ redFives: false, seed: 'shanten-test' });
    const shanten = getShanten(game, 0);
    expect(shanten).toBeGreaterThanOrEqual(-1);
    expect(shanten).toBeLessThanOrEqual(8);
  });
});

describe('tile kinds', () => {
  it('has 34 unique kinds', () => {
    expect(ALL_TILE_KINDS).toHaveLength(34);
  });
});

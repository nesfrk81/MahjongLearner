import type { GameState } from '@/engine/game';
import { getLegalDiscards } from '@/engine/game';
import type { Tile } from '@/engine/tiles';
import { calculateShanten } from '@/engine/shanten';
import type { Difficulty } from '@/engine/game';

function tileKey(tile: Tile): string {
  return `${tile.id}-${tile.instance}`;
}

function shantenAfterDiscard(hand: Tile[], discard: Tile): number {
  const ids = hand
    .filter((t) => !(t.id === discard.id && t.instance === discard.instance))
    .map((t) => t.id);
  return calculateShanten(ids);
}

export function pickAiDiscard(state: GameState, difficulty: Difficulty): Tile {
  const discards = getLegalDiscards(state, 1);
  if (discards.length === 0) return state.hands[1][0]!;

  const hand = state.hands[1];
  const scored = discards.map((d) => ({
    tile: d,
    shanten: shantenAfterDiscard(hand, d),
    isTerminal: d.id.endsWith('z') || d.id[0] === '1' || d.id[0] === '9',
  }));

  scored.sort((a, b) => a.shanten - b.shanten || (a.isTerminal ? -1 : 1));

  const mistakeRate =
    difficulty === 'beginner' ? 0.25 : difficulty === 'intermediate' ? 0.1 : 0.02;

  if (Math.random() < mistakeRate && scored.length > 1) {
    const worse = scored.filter((s) => s.shanten > scored[0]!.shanten);
    if (worse.length > 0) {
      return worse[Math.floor(Math.random() * worse.length)]!.tile;
    }
    return scored[scored.length - 1]!.tile;
  }

  return scored[0]!.tile;
}

export function aiDelayMs(speed: 'instant' | 'normal' | 'slow'): number {
  if (speed === 'instant') return 200;
  if (speed === 'slow') return 1200;
  return 600;
}

export { tileKey };

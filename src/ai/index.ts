import type { GameState, Difficulty } from '@/engine/game';
import { getLegalDiscards, getShanten } from '@/engine/game';
import type { Tile, TileId } from '@/engine/tiles';
import { rankDiscards } from '@/coach/discardRanking';
import { buildTargetHandView, type TargetHandView } from '@/coach/handPlan';

function aiSeenTiles(state: GameState): TileId[] {
  return [
    ...state.discards[0].map((t) => t.id),
    ...state.discards[1].map((t) => t.id),
    ...state.doraIndicators.map((t) => t.id),
    ...state.melds[0].flatMap((m) => m.tiles.map((t) => t.id)),
    ...state.melds[1].flatMap((m) => m.tiles.map((t) => t.id)),
  ];
}

export function pickAiDiscard(state: GameState, difficulty: Difficulty): Tile {
  const discards = getLegalDiscards(state, 1);
  if (discards.length === 0) return state.hands[1][0]!;

  const hand = state.hands[1];
  const shanten = getShanten(state, 1);
  const ranked = rankDiscards(hand, discards, state.doraIndicators, shanten, aiSeenTiles(state));

  const mistakeRate =
    difficulty === 'beginner' ? 0.25 : difficulty === 'intermediate' ? 0.1 : 0.02;

  if (Math.random() < mistakeRate && ranked.length > 1) {
    const bestShanten = ranked[0]!.shantenAfter;
    const worse = ranked.filter((r) => r.shantenAfter > bestShanten);
    if (worse.length > 0) {
      return worse[Math.floor(Math.random() * worse.length)]!.tile;
    }
    return ranked[ranked.length - 1]!.tile;
  }

  return ranked[0]!.tile;
}

export interface AiInsight {
  shanten: number;
  /** What the AI would throw next, set only while it is holding a 14th tile. */
  intendedDiscard: { tile: Tile; reason: string } | null;
  /** Example finished hand the AI is steering toward. */
  target: TargetHandView | null;
}

/**
 * A learning-aid read of the AI's current plan: how far it is from ready, what
 * it would discard if acting now, and an example hand it is building toward.
 */
export function computeAiInsight(state: GameState): AiInsight {
  const hand = state.hands[1];
  const shanten = getShanten(state, 1);

  let baseIds = hand.map((t) => t.id);
  let intendedDiscard: AiInsight['intendedDiscard'] = null;

  const legal = getLegalDiscards(state, 1);
  if (legal.length > 0) {
    const ranked = rankDiscards(hand, legal, state.doraIndicators, shanten, aiSeenTiles(state));
    const best = ranked[0];
    if (best) {
      intendedDiscard = { tile: best.tile, reason: best.impact };
      baseIds = hand
        .filter((t) => !(t.id === best.tile.id && t.instance === best.tile.instance))
        .map((t) => t.id);
    }
  }

  const target =
    baseIds.length % 3 === 1
      ? buildTargetHandView(baseIds, state.roundWind, state.seatWind[1])
      : null;

  return { shanten, intendedDiscard, target };
}

function tileKey(tile: Tile): string {
  return `${tile.id}-${tile.instance}`;
}

export function aiDelayMs(speed: 'instant' | 'normal' | 'slow'): number {
  if (speed === 'instant') return 200;
  if (speed === 'slow') return 1200;
  return 600;
}

export { tileKey };

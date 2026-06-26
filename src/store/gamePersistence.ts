import type { GameState } from '@/engine/game';

/** Ensure persisted games from older builds load safely */
export function normalizeGameState(game: unknown): GameState | null {
  if (!game || typeof game !== 'object') return null;

  const g = game as Partial<GameState>;

  if (!Array.isArray(g.hands) || g.hands.length !== 2) return null;
  if (!Array.isArray(g.hands[0]) || !Array.isArray(g.hands[1])) return null;
  if (g.hands[0].length === 0 && g.hands[1].length === 0) return null;
  if (!Array.isArray(g.discards) || g.discards.length !== 2) return null;
  if (!Array.isArray(g.melds) || g.melds.length !== 2) return null;
  if (typeof g.phase !== 'string') return null;

  return {
    seed: g.seed ?? 'restored',
    roundWind: g.roundWind ?? 'E',
    seatWind: g.seatWind ?? ['E', 'W'],
    dealer: g.dealer ?? 0,
    currentPlayer: g.currentPlayer ?? 0,
    phase: g.phase,
    hands: g.hands as GameState['hands'],
    melds: g.melds as GameState['melds'],
    discards: g.discards as GameState['discards'],
    wall: Array.isArray(g.wall) ? g.wall : [],
    doraIndicators: Array.isArray(g.doraIndicators) ? g.doraIndicators : [],
    riichi: g.riichi ?? [false, false],
    riichiDiscardIndex: g.riichiDiscardIndex ?? [null, null],
    ippatsu: g.ippatsu ?? [false, false],
    riichiSticks: g.riichiSticks ?? 0,
    honba: g.honba ?? 0,
    scores: g.scores ?? [25000, 25000],
    lastDiscard: g.lastDiscard ?? null,
    lastDiscardPlayer: g.lastDiscardPlayer ?? null,
    furiten: g.furiten ?? [false, false],
    turnCount: g.turnCount ?? 0,
    handResult: g.handResult ?? null,
    pendingCall: g.pendingCall ?? null,
    drawnTile: g.drawnTile ?? null,
  };
}

export function isPlayableGameState(game: GameState | null): game is GameState {
  if (!game) return false;
  return game.hands[0].length > 0 || game.hands[1].length > 0;
}

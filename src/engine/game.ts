import type { Tile, TileId } from './tiles';
import { createWall, sortTiles } from './tiles';
import { createRng, randomSeed } from './rng';
import { calculateShanten, isWinningHand } from './shanten';
import { countDoraInTiles } from './dora';
import { calculatePoints, formatScoreSummary } from './score';
import { getWaitTiles } from './ukeire';
import {
  detectYaku,
  evaluateHand,
  hasMinimumYaku,
  totalHan,
  type Meld,
  type Wind,
  type YakuResult,
} from './yaku';

export type PlayerIndex = 0 | 1;
export type Phase = 'draw' | 'discard' | 'call' | 'ended';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'auto';

export interface PendingCall {
  type: 'chi' | 'pon' | 'kan';
  tile: Tile;
  options?: TileId[][];
}

export interface GameState {
  seed: string;
  roundWind: Wind;
  seatWind: [Wind, Wind];
  dealer: PlayerIndex;
  currentPlayer: PlayerIndex;
  phase: Phase;
  hands: [Tile[], Tile[]];
  melds: [Meld[], Meld[]];
  discards: [Tile[], Tile[]];
  wall: Tile[];
  doraIndicators: Tile[];
  riichi: [boolean, boolean];
  /** Index in discards[] of the sideways riichi declaration discard, if any */
  riichiDiscardIndex: [number | null, number | null];
  /** Ippatsu window: win before this player's next discard (and before a call). */
  ippatsu: [boolean, boolean];
  riichiSticks: number;
  honba: number;
  scores: [number, number];
  lastDiscard: Tile | null;
  lastDiscardPlayer: PlayerIndex | null;
  furiten: [boolean, boolean];
  turnCount: number;
  handResult: HandResult | null;
  pendingCall: PendingCall | null;
  drawnTile: Tile | null;
}

export interface HandResult {
  type: 'tsumo' | 'ron' | 'draw';
  winner: PlayerIndex | null;
  loser: PlayerIndex | null;
  yaku: YakuResult[];
  han: number;
  fu: number;
  points: number;
  summary: string;
}

export interface GameConfig {
  redFives: boolean;
  seed?: string;
}

export function createGame(config: GameConfig): GameState {
  const seed = config.seed ?? randomSeed();
  const rng = createRng(seed);
  const wall = createWall(config.redFives, rng);

  const hands: [Tile[], Tile[]] = [[], []];
  for (let i = 0; i < 26; i++) {
    hands[i % 2].push(wall.pop()!);
  }
  hands[0] = sortTiles(hands[0]);
  hands[1] = sortTiles(hands[1]);

  const dealerDraw = wall.pop()!;
  hands[0].push(dealerDraw);
  hands[0] = sortTiles(hands[0]);

  const doraIndicators = [wall[wall.length - 5]!];

  return {
    seed,
    roundWind: 'E',
    seatWind: ['E', 'W'],
    dealer: 0,
    currentPlayer: 0,
    phase: 'discard',
    hands,
    melds: [[], []],
    discards: [[], []],
    wall,
    doraIndicators,
    riichi: [false, false],
    riichiDiscardIndex: [null, null],
    ippatsu: [false, false],
    riichiSticks: 0,
    honba: 0,
    scores: [25000, 25000],
    lastDiscard: null,
    lastDiscardPlayer: null,
    furiten: [false, false],
    turnCount: 0,
    handResult: null,
    pendingCall: null,
    drawnTile: dealerDraw,
  };
}

export function getHandTileIds(state: GameState, player: PlayerIndex): TileId[] {
  return state.hands[player].map((t) => t.id);
}

export function getAllTileIds(state: GameState, player: PlayerIndex): TileId[] {
  return [
    ...state.hands[player].map((t) => t.id),
    ...state.melds[player].flatMap((m) => m.tiles.map((t) => t.id)),
  ];
}

export function getShanten(state: GameState, player: PlayerIndex): number {
  const ids = getHandTileIds(state, player);
  const shanten = calculateShanten(ids);
  return shanten;
}

export function isTenpai(state: GameState, player: PlayerIndex): boolean {
  return getShanten(state, player) === 0;
}

export function canDeclareRiichi(state: GameState, player: PlayerIndex): boolean {
  if (state.riichi[player]) return false;
  if (state.melds[player].some((m) => m.open)) return false;
  if (!isTenpai(state, player)) return false;
  if (state.scores[player] < 1000) return false;
  if (state.wall.length < 4) return false; // need at least one more draw left
  return state.phase === 'discard' && state.currentPlayer === player;
}

/** Winning tile ids (kinds) the player is waiting on, or [] if not tenpai. */
export function getWaits(state: GameState, player: PlayerIndex): TileId[] {
  return getWaitTiles(getHandTileIds(state, player));
}

function normalizeKind(id: TileId): TileId {
  return id.startsWith('0') ? (`5${id[1]}` as TileId) : id;
}

/**
 * A player is furiten when any of their waits sits in their own discard pile, or
 * when a missed-ron flag is set (riichi pass or temporary furiten). Furiten
 * forbids winning by ron (tsumo is still allowed).
 */
export function isFuriten(state: GameState, player: PlayerIndex): boolean {
  if (state.furiten[player]) return true;
  const waits = new Set(getWaits(state, player).map(normalizeKind));
  if (waits.size === 0) return false;
  return state.discards[player].some((t) => waits.has(normalizeKind(t.id)));
}

export function getLegalDiscards(state: GameState, player: PlayerIndex): Tile[] {
  if (state.phase !== 'discard' || state.currentPlayer !== player) return [];
  const hand = state.hands[player];
  if (state.riichi[player]) {
    if (state.drawnTile) return [state.drawnTile];
    return hand.length > 0 ? [hand[hand.length - 1]!] : [];
  }
  const seen = new Set<string>();
  const unique: Tile[] = [];
  for (const t of hand) {
    const key = `${t.id}-${t.instance}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(t);
    }
  }
  return unique;
}

export function canWinOnTile(state: GameState, player: PlayerIndex, tile: Tile): boolean {
  const handIds = getHandTileIds(state, player);
  // The completing tile must be added to a 13-tile (3n+1) concealed hand. If the
  // player is already holding a drawn 14th tile, a ron is not possible — without
  // this guard the shanten parser would drop the extra tile and report a win.
  if (handIds.length % 3 !== 1) return false;
  const testIds = [...handIds, tile.id];
  if (!isWinningHand(testIds)) return false;

  const ctx = buildWinContext(state, player, tile, false);
  const yaku = detectYaku(ctx);
  return hasMinimumYaku(yaku);
}

export function canTsumo(state: GameState, player: PlayerIndex): boolean {
  if (state.phase !== 'discard' || state.currentPlayer !== player) return false;
  const handIds = getHandTileIds(state, player);
  if (!isWinningHand(handIds)) return false;
  const tile = state.drawnTile ?? state.hands[player][state.hands[player].length - 1];
  if (!tile) return false;
  const ctx = buildWinContext(state, player, tile, true);
  return hasMinimumYaku(detectYaku(ctx));
}

export function canRon(state: GameState, player: PlayerIndex): boolean {
  // Ron only happens in the call window on an opponent's discard, never on your
  // own turn (that would be a tsumo).
  if (state.phase !== 'call') return false;
  if (!state.lastDiscard || state.lastDiscardPlayer === player) return false;
  if (isFuriten(state, player)) return false;
  return canWinOnTile(state, player, state.lastDiscard);
}

function buildWinContext(
  state: GameState,
  player: PlayerIndex,
  winningTile: Tile,
  isTsumo: boolean,
): Parameters<typeof detectYaku>[0] {
  return {
    hand: state.hands[player],
    melds: state.melds[player],
    winningTile,
    isTsumo,
    isRiichi: state.riichi[player],
    isIppatsu: state.ippatsu[player],
    isClosed: !state.melds[player].some((m) => m.open),
    roundWind: state.roundWind,
    seatWind: state.seatWind[player],
  };
}

export function getWinPreviewContext(
  state: GameState,
  player: PlayerIndex,
): { winningTile: Tile; ctx: ReturnType<typeof buildWinContext> } | null {
  if (canTsumo(state, player)) {
    const winningTile =
      state.drawnTile ?? state.hands[player][state.hands[player].length - 1]!;
    return { winningTile, ctx: buildWinContext(state, player, winningTile, true) };
  }
  if (canRon(state, player) && state.lastDiscard) {
    return {
      winningTile: state.lastDiscard,
      ctx: buildWinContext(state, player, state.lastDiscard, false),
    };
  }
  return null;
}

export function discardTile(state: GameState, player: PlayerIndex, tile: Tile): GameState {
  const next = cloneState(state);
  const hand = next.hands[player];
  const idx = hand.findIndex((t) => t.id === tile.id && t.instance === tile.instance);
  if (idx === -1) throw new Error('Tile not in hand');

  const [removed] = hand.splice(idx, 1);
  next.discards[player].push(removed);
  next.lastDiscard = removed;
  next.lastDiscardPlayer = player;
  next.drawnTile = null;
  next.turnCount++;
  next.phase = 'call';
  next.pendingCall = null;
  next.currentPlayer = opponent(player);

  // Discarding closes this player's ippatsu window. Temporary furiten also
  // clears once a non-riichi player takes their own turn again.
  next.ippatsu[player] = false;
  if (!next.riichi[player]) next.furiten[player] = false;

  return next;
}

function opponent(player: PlayerIndex): PlayerIndex {
  return player === 0 ? 1 : 0;
}

function drawForPlayer(state: GameState, player: PlayerIndex): void {
  if (state.wall.length === 0) {
    endDraw(state);
    return;
  }
  const tile = state.wall.pop()!;
  state.hands[player].push(tile);
  state.hands[player] = sortTiles(state.hands[player]);
  state.drawnTile = tile;
  state.phase = 'discard';
  state.currentPlayer = player;
}

export function passCall(state: GameState): GameState {
  const next = cloneState(state);
  if (next.phase !== 'call') return next;

  const passer = next.currentPlayer;
  // Passing on a tile you could have ronned causes furiten: permanent while in
  // riichi, otherwise temporary until your next discard.
  if (
    next.lastDiscard &&
    next.lastDiscardPlayer !== passer &&
    !isFuriten(next, passer) &&
    canWinOnTile(next, passer, next.lastDiscard)
  ) {
    next.furiten[passer] = true;
  }

  drawForPlayer(next, passer);
  return next;
}

export function declareRiichi(state: GameState, player: PlayerIndex, discard: Tile): GameState {
  if (!canDeclareRiichi(state, player)) throw new Error('Cannot declare riichi');
  let next = cloneState(state);
  next.riichi[player] = true;
  next.scores[player] -= 1000;
  next.riichiSticks += 1;
  next = discardTile(next, player, discard);
  next.riichiDiscardIndex[player] = next.discards[player].length - 1;
  // Open the ippatsu window now (the riichi discard itself does not consume it).
  next.ippatsu[player] = true;
  return next;
}

export function winTsumo(state: GameState, player: PlayerIndex): GameState {
  const next = cloneState(state);
  const tile = next.drawnTile ?? next.hands[player][next.hands[player].length - 1]!;
  const ctx = buildWinContext(next, player, tile, true);
  const { yaku, fu } = evaluateHand(ctx);
  const doraCount = countDoraInTiles(
    [...next.hands[player], ...next.melds[player].flatMap((m) => m.tiles)],
    next.doraIndicators,
  );
  const han = totalHan(yaku, doraCount);
  const points = calculatePoints(han, fu, true, player === next.dealer);
  applyWin(next, player, null, 'tsumo', yaku, han, fu, points);
  return next;
}

export function winRon(state: GameState, player: PlayerIndex): GameState {
  const next = cloneState(state);
  const tile = next.lastDiscard!;
  const loser = next.lastDiscardPlayer!;
  const ctx = buildWinContext(next, player, tile, false);
  const { yaku, fu } = evaluateHand(ctx);
  const doraCount = countDoraInTiles(
    [...next.hands[player], ...next.melds[player].flatMap((m) => m.tiles), tile],
    next.doraIndicators,
  );
  const han = totalHan(yaku, doraCount);
  const points = calculatePoints(han, fu, false, player === next.dealer);
  applyWin(next, player, loser, 'ron', yaku, han, fu, points);
  return next;
}

function applyWin(
  state: GameState,
  winner: PlayerIndex,
  loser: PlayerIndex | null,
  type: 'tsumo' | 'ron',
  yaku: YakuResult[],
  han: number,
  fu: number,
  points: number,
): void {
  if (type === 'ron' && loser !== null) {
    state.scores[loser] -= points;
    state.scores[winner] += points + state.riichiSticks * 1000 + state.honba * 300;
  } else {
    const opponent: PlayerIndex = winner === 0 ? 1 : 0;
    state.scores[opponent] -= points;
    state.scores[winner] += points + state.riichiSticks * 1000 + state.honba * 300;
  }
  state.riichiSticks = 0;
  state.handResult = {
    type,
    winner,
    loser,
    yaku,
    han,
    fu,
    points,
    summary: formatScoreSummary(yaku, han, fu, points),
  };
  state.phase = 'ended';
}

function endDraw(state: GameState): void {
  state.handResult = {
    type: 'draw',
    winner: null,
    loser: null,
    yaku: [],
    han: 0,
    fu: 0,
    points: 0,
    summary: 'Exhaustive draw (ryuukyoku)',
  };
  state.phase = 'ended';
}

export function startNextHand(state: GameState, config: GameConfig): GameState {
  const dealer = state.handResult?.winner ?? state.dealer;
  const nextDealer: PlayerIndex = state.handResult?.type === 'draw' ? state.dealer : (dealer as PlayerIndex);
  const newGame = createGame({ ...config, seed: randomSeed() });
  newGame.dealer = nextDealer;
  newGame.scores = [...state.scores] as [number, number];
  newGame.honba = state.handResult?.type === 'draw' ? state.honba + 1 : 0;
  newGame.currentPlayer = nextDealer;
  newGame.phase = 'discard';
  if (nextDealer === 1) {
    drawForPlayer(newGame, 1);
  }
  return newGame;
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function wallRemaining(state: GameState): number {
  return state.wall.length;
}

/** The match ends when either player is bankrupt (score below zero). */
export function isMatchOver(state: GameState): boolean {
  return state.scores.some((s) => s < 0);
}

/** Winner of the match once it is over, or null while play continues. */
export function matchWinner(state: GameState): PlayerIndex | null {
  if (!isMatchOver(state)) return null;
  return state.scores[0] >= state.scores[1] ? 0 : 1;
}

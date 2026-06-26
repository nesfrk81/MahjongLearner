import type { Tile } from './tiles';
import { tileToIndex } from './tiles';
import {
  isDragonIndex,
  isTerminalOrHonorIndex,
  parseStandardHands,
  tilesToCounts,
  type ParsedSet,
  type SetKind,
} from './handParse';

export type Wind = 'E' | 'S' | 'W' | 'N';

export interface Meld {
  type: 'chi' | 'pon' | 'kan';
  tiles: Tile[];
  open: boolean;
}

export interface YakuResult {
  id: string;
  name: string;
  han: number;
}

export interface WinContext {
  hand: Tile[];
  melds: Meld[];
  winningTile: Tile;
  isTsumo: boolean;
  isRiichi: boolean;
  isIppatsu: boolean;
  isClosed: boolean;
  roundWind: Wind;
  seatWind: Wind;
}

export interface HandEvaluation {
  yaku: YakuResult[];
  fu: number;
}

function windToIndex(w: Wind): number {
  return { E: 27, S: 28, W: 29, N: 30 }[w];
}

/** A resolved set used for scoring: concealment reflects ron completion. */
type ScoredSet = ParsedSet;

function meldToSet(m: Meld): ParsedSet {
  const indices = m.tiles.map((t) => tileToIndex(t.id)).sort((a, b) => a - b);
  if (m.type === 'chi') return { kind: 'sequence', start: indices[0]!, concealed: false };
  // pon / kan both score as triplets here (kan fu handled separately if needed)
  return { kind: 'triplet', start: indices[0]!, concealed: m.type === 'kan' ? !m.open : false };
}

/**
 * Full win evaluation: decomposes the hand, scores every interpretation, and
 * returns the highest-scoring one (most han, ties broken by most fu).
 */
export function evaluateHand(ctx: WinContext): HandEvaluation {
  const winningIndex = tileToIndex(ctx.winningTile.id);
  const calledSets = ctx.melds.map(meldToSet);

  // Build the concealed multiset, ensuring the winning tile is present.
  const counts = tilesToCounts(ctx.hand.map((t) => t.id));
  const concealedTotal = counts.reduce((a, b) => a + b, 0);
  const expectedConcealed = 14 - calledSets.length * 3;
  if (concealedTotal < expectedConcealed) counts[winningIndex]++;

  let best: HandEvaluation | null = null;
  const consider = (evalResult: HandEvaluation) => {
    const han = sumHan(evalResult.yaku);
    if (han <= 0 && evalResult.yaku.length === 0) return;
    if (
      !best ||
      han > sumHan(best.yaku) ||
      (han === sumHan(best.yaku) && evalResult.fu > best.fu)
    ) {
      best = evalResult;
    }
  };

  // Standard form (4 melds + pair), one entry per decomposition / wait.
  for (const parse of parseStandardHands(counts)) {
    for (const result of scoreStandardParse([...calledSets, ...parse], ctx, winningIndex)) {
      consider(result);
    }
  }

  // Seven pairs.
  const chiitoi = scoreChiitoitsu(counts, ctx);
  if (chiitoi) consider(chiitoi);

  // Thirteen orphans (yakuman).
  const kokushi = scoreKokushi(counts);
  if (kokushi) consider(kokushi);

  return best ?? { yaku: [], fu: 0 };
}

export function detectYaku(ctx: WinContext): YakuResult[] {
  return evaluateHand(ctx).yaku;
}

export function hasMinimumYaku(yaku: YakuResult[]): boolean {
  return sumHan(yaku) >= 1;
}

function sumHan(yaku: YakuResult[]): number {
  return yaku.reduce((s, y) => s + y.han, 0);
}

export function totalHan(yaku: YakuResult[], doraCount: number): number {
  return sumHan(yaku) + doraCount;
}

/** Yaku that apply independent of the chosen wait / decomposition. */
function flagYaku(ctx: WinContext): YakuResult[] {
  const yaku: YakuResult[] = [];
  if (ctx.isRiichi) yaku.push({ id: 'riichi', name: 'Riichi', han: 1 });
  if (ctx.isIppatsu) yaku.push({ id: 'ippatsu', name: 'Ippatsu', han: 1 });
  if (ctx.isTsumo && ctx.isClosed) {
    yaku.push({ id: 'tsumo', name: 'Menzenchin tsumo', han: 1 });
  }
  return yaku;
}

/** Score one standard decomposition, returning one evaluation per wait shape. */
function scoreStandardParse(
  sets: ParsedSet[],
  ctx: WinContext,
  winningIndex: number,
): HandEvaluation[] {
  const results: HandEvaluation[] = [];

  // Each plausible "completing set" for the winning tile yields a wait shape and
  // determines whether a ron-completed triplet counts as concealed.
  const completions = waitCompletions(sets, winningIndex, ctx);

  for (const completion of completions) {
    const resolved: ScoredSet[] = sets.map((s, i) =>
      i === completion.setIndex && completion.breaksConcealment
        ? { ...s, concealed: false }
        : { ...s },
    );

    const yaku = [...flagYaku(ctx), ...patternYaku(resolved, ctx, completion.wait)];
    if (sumHan(yaku) === 0) continue;
    const fu = computeFu(resolved, ctx, completion.wait, yaku);
    results.push({ yaku, fu });
  }

  return results;
}

interface Completion {
  setIndex: number;
  wait: WaitKind;
  /** True when ron completes a concealed triplet (it becomes minko). */
  breaksConcealment: boolean;
}

type WaitKind = 'ryanmen' | 'kanchan' | 'penchan' | 'tanki' | 'shanpon';

function waitCompletions(sets: ParsedSet[], winning: number, ctx: WinContext): Completion[] {
  const out: Completion[] = [];
  sets.forEach((set, setIndex) => {
    if (set.kind === 'pair' && set.start === winning) {
      out.push({ setIndex, wait: 'tanki', breaksConcealment: false });
    } else if (set.kind === 'triplet' && set.start === winning && set.concealed) {
      out.push({ setIndex, wait: 'shanpon', breaksConcealment: !ctx.isTsumo });
    } else if (set.kind === 'sequence' && set.concealed) {
      const s = set.start;
      if (winning === s + 1) {
        out.push({ setIndex, wait: 'kanchan', breaksConcealment: false });
      } else if (winning === s || winning === s + 2) {
        const isPenchan = (s % 9 === 0 && winning === s + 2) || (s % 9 === 6 && winning === s);
        out.push({ setIndex, wait: isPenchan ? 'penchan' : 'ryanmen', breaksConcealment: false });
      }
    }
  });
  // Fallback: if no completion matched (e.g. winning tile only in an open meld),
  // treat as tanki-equivalent with no bonus so scoring still proceeds.
  if (out.length === 0) out.push({ setIndex: -1, wait: 'shanpon', breaksConcealment: false });
  return out;
}

function setContainsTerminalOrHonor(set: ParsedSet): boolean {
  if (set.kind === 'sequence') return set.start % 9 === 0 || set.start % 9 === 6;
  return isTerminalOrHonorIndex(set.start);
}

function setContainsTerminal(set: ParsedSet): boolean {
  if (set.kind === 'sequence') return set.start % 9 === 0 || set.start % 9 === 6;
  return set.start < 27 && (set.start % 9 === 0 || set.start % 9 === 8);
}

function patternYaku(sets: ParsedSet[], ctx: WinContext, wait: WaitKind): YakuResult[] {
  const yaku: YakuResult[] = [];
  const closed = ctx.isClosed;
  const melds = sets.filter((s) => s.kind !== 'pair');
  const pair = sets.find((s) => s.kind === 'pair')!;
  const sequences = melds.filter((s) => s.kind === 'sequence');
  const triplets = melds.filter((s) => s.kind === 'triplet');

  const allIndices: number[] = [];
  for (const s of sets) {
    if (s.kind === 'sequence') allIndices.push(s.start, s.start + 1, s.start + 2);
    else {
      const n = s.kind === 'pair' ? 2 : 3;
      for (let k = 0; k < n; k++) allIndices.push(s.start);
    }
  }
  const hasHonor = allIndices.some((i) => i >= 27);
  const numberSuits = new Set(allIndices.filter((i) => i < 27).map((i) => Math.floor(i / 9)));

  // Tanyao — all simples
  if (allIndices.every((i) => !isTerminalOrHonorIndex(i))) {
    yaku.push({ id: 'tanyao', name: 'Tanyao', han: 1 });
  }

  // Yakuhai — dragon / round wind / seat wind triplets
  for (const t of triplets) {
    if (isDragonIndex(t.start)) {
      yaku.push({ id: `yakuhai-${t.start}`, name: 'Yakuhai (dragon)', han: 1 });
    }
    if (t.start === windToIndex(ctx.roundWind)) {
      yaku.push({ id: 'yakuhai-round', name: 'Yakuhai (round wind)', han: 1 });
    }
    if (t.start === windToIndex(ctx.seatWind)) {
      yaku.push({ id: 'yakuhai-seat', name: 'Yakuhai (seat wind)', han: 1 });
    }
  }

  // Pinfu — closed, all sequences, non-yakuhai pair, ryanmen wait
  if (
    closed &&
    sequences.length === 4 &&
    wait === 'ryanmen' &&
    !isDragonIndex(pair.start) &&
    pair.start !== windToIndex(ctx.roundWind) &&
    pair.start !== windToIndex(ctx.seatWind)
  ) {
    yaku.push({ id: 'pinfu', name: 'Pinfu', han: 1 });
  }

  // Iipeikou / Ryanpeikou — identical sequences (closed only)
  if (closed) {
    const seqCounts = new Map<number, number>();
    for (const s of sequences) seqCounts.set(s.start, (seqCounts.get(s.start) ?? 0) + 1);
    const doubles = [...seqCounts.values()].filter((c) => c >= 2).length;
    if (doubles >= 2) {
      yaku.push({ id: 'ryanpeikou', name: 'Ryanpeikou', han: 3 });
    } else if (doubles === 1) {
      yaku.push({ id: 'iipeikou', name: 'Iipeikou', han: 1 });
    }
  }

  // Sanshoku doujun — same sequence number in all three suits
  for (let n = 0; n <= 6; n++) {
    const suits = new Set(sequences.filter((s) => s.start % 9 === n).map((s) => Math.floor(s.start / 9)));
    if (suits.size === 3) {
      yaku.push({ id: 'sanshoku', name: 'Sanshoku doujun', han: closed ? 2 : 1 });
      break;
    }
  }

  // Ittsu — 123 456 789 in one suit
  for (let suit = 0; suit < 3; suit++) {
    const starts = new Set(sequences.filter((s) => Math.floor(s.start / 9) === suit).map((s) => s.start % 9));
    if (starts.has(0) && starts.has(3) && starts.has(6)) {
      yaku.push({ id: 'ittsu', name: 'Ittsu', han: closed ? 2 : 1 });
      break;
    }
  }

  // Sanshoku doukou — same triplet number in all three suits
  for (let n = 0; n < 9; n++) {
    const suits = new Set(
      triplets.filter((t) => t.start < 27 && t.start % 9 === n).map((t) => Math.floor(t.start / 9)),
    );
    if (suits.size === 3) {
      yaku.push({ id: 'sanshoku-doukou', name: 'Sanshoku doukou', han: 2 });
      break;
    }
  }

  // Toitoi — all four melds are triplets
  if (triplets.length === 4) {
    yaku.push({ id: 'toitoi', name: 'Toitoi', han: 2 });
  }

  // Sanankou — three concealed triplets
  const concealedTriplets = triplets.filter((t) => t.concealed).length;
  if (concealedTriplets >= 3) {
    yaku.push({ id: 'sanankou', name: 'Sanankou', han: 2 });
  }

  // Shousangen — two dragon triplets + dragon pair
  const dragonTriplets = triplets.filter((t) => isDragonIndex(t.start)).length;
  if (dragonTriplets === 2 && isDragonIndex(pair.start)) {
    yaku.push({ id: 'shousangen', name: 'Shousangen', han: 2 });
  }

  // Chanta / Junchan — every set touches a terminal/honor (needs a sequence)
  if (sequences.length >= 1 && sets.every(setContainsTerminalOrHonor)) {
    if (!hasHonor && sets.every(setContainsTerminal)) {
      yaku.push({ id: 'junchan', name: 'Junchan', han: closed ? 3 : 2 });
    } else if (hasHonor) {
      yaku.push({ id: 'chanta', name: 'Chanta', han: closed ? 2 : 1 });
    }
  }

  // Honitsu / Chinitsu — single suit (+/- honors)
  if (numberSuits.size === 1) {
    if (hasHonor) {
      yaku.push({ id: 'honitsu', name: 'Honitsu', han: closed ? 3 : 2 });
    } else {
      yaku.push({ id: 'chinitsu', name: 'Chinitsu', han: closed ? 6 : 5 });
    }
  }

  return dedupeYaku(yaku);
}

function computeFu(
  sets: ParsedSet[],
  ctx: WinContext,
  wait: WaitKind,
  yaku: YakuResult[],
): number {
  const isPinfu = yaku.some((y) => y.id === 'pinfu');
  if (isPinfu) return ctx.isTsumo ? 20 : 30;

  let fu = 20;
  if (ctx.isClosed && !ctx.isTsumo) fu += 10; // menzen ron
  if (ctx.isTsumo) fu += 2;
  if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') fu += 2;

  const pair = sets.find((s) => s.kind === 'pair')!;
  if (isDragonIndex(pair.start)) fu += 2;
  if (pair.start === windToIndex(ctx.roundWind)) fu += 2;
  if (pair.start === windToIndex(ctx.seatWind)) fu += 2;

  for (const s of sets) {
    if (s.kind !== 'triplet') continue;
    const honorOrTerminal = isTerminalOrHonorIndex(s.start);
    let value = s.concealed ? 4 : 2;
    if (honorOrTerminal) value *= 2;
    fu += value;
  }

  let rounded = Math.ceil(fu / 10) * 10;
  // Open all-sequence hand that scores the bare minimum ("open pinfu") is 30 fu.
  if (!ctx.isClosed && rounded === 20) rounded = 30;
  return rounded;
}

function scoreChiitoitsu(counts: number[], ctx: WinContext): HandEvaluation | null {
  let pairs = 0;
  let kinds = 0;
  const tileIndices: number[] = [];
  for (let i = 0; i < 34; i++) {
    if (counts[i] > 0) kinds++;
    if (counts[i] === 2) {
      pairs++;
      tileIndices.push(i, i);
    } else if (counts[i] !== 0) {
      return null; // chiitoitsu requires exactly seven distinct pairs
    }
  }
  if (pairs !== 7 || kinds !== 7) return null;

  const yaku: YakuResult[] = [...flagYaku(ctx), { id: 'chiitoitsu', name: 'Chiitoitsu', han: 2 }];
  const hasHonor = tileIndices.some((i) => i >= 27);
  const numberSuits = new Set(tileIndices.filter((i) => i < 27).map((i) => Math.floor(i / 9)));
  if (tileIndices.every((i) => !isTerminalOrHonorIndex(i))) {
    yaku.push({ id: 'tanyao', name: 'Tanyao', han: 1 });
  }
  if (numberSuits.size === 1) {
    if (hasHonor) yaku.push({ id: 'honitsu', name: 'Honitsu', han: ctx.isClosed ? 3 : 2 });
    else yaku.push({ id: 'chinitsu', name: 'Chinitsu', han: ctx.isClosed ? 6 : 5 });
  }
  return { yaku: dedupeYaku(yaku), fu: 25 };
}

function scoreKokushi(counts: number[]): HandEvaluation | null {
  const TERMINALS_HONORS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  let total = 0;
  for (let i = 0; i < 34; i++) {
    if (counts[i] > 0 && !TERMINALS_HONORS.includes(i)) return null;
    total += counts[i];
  }
  if (total !== 14) return null;
  const distinct = TERMINALS_HONORS.filter((i) => counts[i] > 0).length;
  if (distinct !== 13) return null;
  return {
    yaku: [{ id: 'kokushi', name: 'Kokushi musou', han: 13 }],
    fu: 25,
  };
}

function dedupeYaku(yaku: YakuResult[]): YakuResult[] {
  const seen = new Set<string>();
  return yaku.filter((y) => {
    if (seen.has(y.id)) return false;
    seen.add(y.id);
    return true;
  });
}

export type { SetKind };

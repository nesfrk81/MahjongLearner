import type { GameState } from '@/engine/game';
import {
  canDeclareRiichi,
  canRon,
  canTsumo,
  getLegalDiscards,
  getShanten,
  getWinPreviewContext,
} from '@/engine/game';
import type { Tile, TileId } from '@/engine/tiles';
import { detectYaku } from '@/engine/yaku';
import {
  describeTile,
  explainDiscardReason,
  explainShanten,
  explainTsumo,
  explainYakuBasics,
  explainYakuOnThisHand,
  formatYakuListForBeginner,
  tileDisplayName,
} from './terminology';
import {
  rankDiscards,
  rankTenpaiDiscards,
  type RankedDiscard,
} from './discardRanking';
import { buildTargetHandView, type TargetHandView } from './handPlan';
import { calculateShanten } from '@/engine/shanten';

export interface DiscardAlternative {
  tile: Tile;
  tileKey: string;
  label: string;
  impact: string;
  role: 'recommended' | 'alternative';
}

export interface CoachHint {
  goal: string;
  shanten: number;
  shantenHeadline: string;
  shantenGoal: string;
  shantenHelp: string;
  termSummary: string;
  suggestionLead: string;
  suggestedTile?: Tile;
  suggestedLabel: string;
  rationale: string;
  recommendedTileKey?: string;
  steps?: string[];
  /** Primary + alternative discards, shown under the player's hand */
  discardSuggestions?: DiscardAlternative[];
  /** Example finished hand the recommended discard is steering toward */
  targetHand?: TargetHandView;
  /** Optional collapsible glossary entries */
  extraHelp?: { summary: string; body: string }[];
}

const MAX_ALTERNATIVES = 3;
/** Beyond this distance an example finishing line is too speculative to be useful. */
const MAX_TARGET_SHANTEN = 4;

/**
 * Builds the "aiming for" example hand from the tiles that remain after the
 * recommended discard. Skipped when the hand is too far from a win.
 */
function buildTargetForHand(handIds: TileId[], state: GameState): TargetHandView | undefined {
  if (calculateShanten(handIds) > MAX_TARGET_SHANTEN) return undefined;
  return buildTargetHandView(handIds, state.roundWind, state.seatWind[0]) ?? undefined;
}

function handAfterDiscard(hand: Tile[], discard: Tile): TileId[] {
  return hand
    .filter((t) => !(t.id === discard.id && t.instance === discard.instance))
    .map((t) => t.id);
}

/** Tiles the player can see elsewhere, used to gauge how many waits remain live. */
function collectSeenTiles(state: GameState): TileId[] {
  return [
    ...state.discards[0].map((t) => t.id),
    ...state.discards[1].map((t) => t.id),
    ...state.doraIndicators.map((t) => t.id),
    ...state.melds[0].flatMap((m) => m.tiles.map((t) => t.id)),
    ...state.melds[1].flatMap((m) => m.tiles.map((t) => t.id)),
  ];
}

function buildDiscardSuggestions(ranked: RankedDiscard[]): DiscardAlternative[] {
  const best = ranked[0];
  if (!best) return [];

  const primary: DiscardAlternative = {
    tile: best.tile,
    tileKey: best.tileKey,
    label: best.label,
    impact: best.impact,
    role: 'recommended',
  };

  const alternatives = ranked
    .slice(1)
    .filter((r) => r.shantenAfter <= best.shantenAfter + 1)
    .slice(0, MAX_ALTERNATIVES)
    .map((r) => ({
      tile: r.tile,
      tileKey: r.tileKey,
      label: r.label,
      impact: r.impact,
      role: 'alternative' as const,
    }));

  return [primary, ...alternatives];
}

function singleDiscardSuggestion(
  tile: Tile,
  impact: string,
): DiscardAlternative[] {
  return [
    {
      tile,
      tileKey: `${tile.id}-${tile.instance}`,
      label: tileDisplayName(tile.id),
      impact,
      role: 'recommended',
    },
  ];
}

function findDiscardSuggestion(
  suggestions: DiscardAlternative[],
  tileKey: string | null | undefined,
): DiscardAlternative | undefined {
  if (!tileKey) return undefined;
  return suggestions.find((s) => s.tileKey === tileKey);
}

function buildPrimaryDiscardRationale(
  shanten: number,
  best: RankedDiscard,
  tenpai: boolean,
  canRiichi: boolean,
): string {
  const bestDesc = describeTile(best.tile.id);
  if (best.isDora) {
    return tenpai
      ? `${bestDesc.name} keeps you tenpai, but it is a dora bonus tile — check other safe discards below your hand.`
      : `${bestDesc.name} is the least bad option right now, but it is a dora bonus tile — compare options below your hand.`;
  }
  if (tenpai) {
    return canRiichi
      ? `Throw away ${bestDesc.name} — you stay tenpai (one tile from winning). Riichi (リーチ) adds +1 han and shows you are ready, but locks your hand.`
      : `Throw away ${bestDesc.name} — you stay tenpai and keep waiting for your winning tile.`;
  }
  return explainDiscardReason(shanten, best.shantenAfter, bestDesc.name);
}

function buildDiscardSelectionCopy(
  suggestions: DiscardAlternative[],
  selectedTileKey: string | null | undefined,
  primaryRationale: string,
  options: { canRiichi: boolean; tenpai: boolean },
): { suggestionLead: string; steps: string[]; rationale: string } {
  const primary = suggestions.find((s) => s.role === 'recommended');
  const selected = findDiscardSuggestion(suggestions, selectedTileKey);
  const hasSelection = !!selectedTileKey;

  if (!hasSelection) {
    return {
      suggestionLead: options.tenpai
        ? 'Pick a discard — click a tile in your hand or choose below:'
        : 'Pick a discard — click a highlighted tile in your hand or choose below:',
      steps: options.canRiichi
        ? [
            'Press Riichi (リーチ) in the button bar to declare ready and discard (+1 han, costs 1000).',
            'Or press "Discard selected tile" under your hand to discard without riichi (hidden tenpai).',
          ]
        : ['Press "Discard selected tile" under your hand when ready.'],
      rationale: primaryRationale,
    };
  }

  if (selected?.role === 'recommended') {
    return {
      suggestionLead: options.tenpai
        ? 'Good choice — that discard keeps you ready to win:'
        : 'Good choice — best discard for your hand right now:',
      steps: options.canRiichi
        ? [
            'Press Riichi (リーチ) (recommended for beginners), or',
            'Press "Discard selected tile" to discard without declaring riichi.',
          ]
        : ['Press "Discard selected tile" under your hand now.'],
      rationale: primaryRationale,
    };
  }

  if (selected?.role === 'alternative') {
    return {
      suggestionLead: options.tenpai
        ? `Alternative chosen — ${selected.label} still keeps you ready:`
        : `Alternative chosen — ${selected.label} is still a solid discard:`,
      steps: options.canRiichi
        ? ['Press Riichi (リーチ) or "Discard selected tile" under your hand.']
        : ['Press "Discard selected tile" under your hand now.'],
      rationale: selected.impact,
    };
  }

  const primaryLabel = primary?.label ?? 'the recommended tile';
  return {
    suggestionLead: options.tenpai
      ? `That tile may break your wait — pick ${primaryLabel} instead:`
      : `That discard is weaker — consider ${primaryLabel} instead:`,
    steps: options.canRiichi
      ? ['Then press Riichi (リーチ) or "Discard selected tile".']
      : ['Then press "Discard selected tile".'],
    rationale: primaryRationale,
  };
}

function buildDiscardHint(
  shanten: number,
  best: RankedDiscard,
  ranked: RankedDiscard[],
  selectedTileKey: string | null | undefined,
  hand: Tile[],
  state: GameState,
): CoachHint {
  const shantenInfo = explainShanten(shanten);
  const discardSuggestions = buildDiscardSuggestions(ranked);
  const targetHand = buildTargetForHand(handAfterDiscard(hand, best.tile), state);
  const primaryRationale = buildPrimaryDiscardRationale(
    shanten,
    best,
    false,
    false,
  );
  const { suggestionLead, steps, rationale } = buildDiscardSelectionCopy(
    discardSuggestions,
    selectedTileKey,
    primaryRationale,
    { canRiichi: false, tenpai: false },
  );

  return {
    goal: shantenInfo.goal,
    shanten,
    shantenHeadline: shantenInfo.headline,
    shantenGoal: shantenInfo.goal,
    shantenHelp: shantenInfo.termHelp,
    termSummary: 'What is shanten?',
    suggestionLead,
    suggestedTile: best.tile,
    suggestedLabel: tileDisplayName(best.tile.id),
    rationale,
    recommendedTileKey: best.tileKey,
    discardSuggestions,
    targetHand,
    steps,
  };
}

function buildTenpaiHint(
  hand: Tile[],
  discards: Tile[],
  canRiichi: boolean,
  selectedTileKey: string | null | undefined,
  doraIndicators: GameState['doraIndicators'],
  seen: TileId[],
  state: GameState,
): CoachHint {
  const shantenInfo = explainShanten(0);
  const ranked = rankTenpaiDiscards(hand, discards, doraIndicators, seen);
  const best = ranked[0]!;
  const recommendedKey = best.tileKey;
  const discardSuggestions = buildDiscardSuggestions(ranked);
  const targetHand = buildTargetForHand(handAfterDiscard(hand, best.tile), state);
  const primaryRationale = buildPrimaryDiscardRationale(0, best, true, canRiichi);
  const { suggestionLead, steps, rationale } = buildDiscardSelectionCopy(
    discardSuggestions,
    selectedTileKey,
    primaryRationale,
    { canRiichi, tenpai: true },
  );

  return {
    goal: canRiichi
      ? 'You have 14 tiles and must throw one away. Pick a discard that keeps you ready, then optionally declare riichi.'
      : 'You have 14 tiles and must throw one away without breaking your ready hand.',
    shanten: 0,
    shantenHeadline: canRiichi
      ? 'Ready to win — choose a discard, then riichi?'
      : shantenInfo.headline,
    shantenGoal: shantenInfo.goal,
    shantenHelp: shantenInfo.termHelp,
    termSummary: 'What is tenpai?',
    suggestionLead,
    suggestedTile: best.tile,
    suggestedLabel: tileDisplayName(best.tile.id),
    recommendedTileKey: recommendedKey,
    discardSuggestions,
    targetHand,
    steps,
    rationale,
  };
}

function buildRiichiWaitingHint(
  state: GameState,
  discards: Tile[],
): CoachHint {
  const onYourTurn = state.currentPlayer === 0 && state.phase === 'discard';
  const legal = discards;
  const mustDiscard = legal.length === 1 ? legal[0] : null;

  if (onYourTurn && mustDiscard && !canTsumo(state, 0)) {
    const key = `${mustDiscard.id}-${mustDiscard.instance}`;
    return {
      goal: 'Riichi locks your hand — you can only discard the tile you just drew (unless you win).',
      shanten: 0,
      shantenHeadline: 'Riichi active — discard your draw',
      shantenGoal: 'Select the tile you drew, then discard it. Keep waiting for your winning tile.',
      shantenHelp:
        'Riichi does not end the hand. You paid 1000 points and locked your hand. Play continues until you win by Tsumo (self-draw) or Ron (on a discard), or the wall runs out.',
      termSummary: 'What happens after riichi?',
      suggestionLead: 'Click this tile (your only legal discard):',
      suggestedTile: mustDiscard,
      suggestedLabel: tileDisplayName(mustDiscard.id),
      recommendedTileKey: key,
      discardSuggestions: singleDiscardSuggestion(
        mustDiscard,
        'Your only legal discard after riichi — discard this tile.',
      ),
      steps: ['Press "Discard selected tile" — you cannot change your hand anymore.'],
      rationale:
        'After riichi, every turn you draw one tile: win with Tsumo if it completes your hand, otherwise discard that same tile.',
    };
  }

  if (onYourTurn) {
    return {
      goal: 'You are in riichi and ready to win.',
      shanten: 0,
      shantenHeadline: 'Riichi active — your turn',
      shantenGoal: 'If your draw completes your hand, press Tsumo (ツモ). Otherwise discard as allowed.',
      shantenHelp:
        'Riichi does not end the hand. The game continues until someone wins or tiles run out. You already paid 1000 and cannot change your hand.',
      termSummary: 'What happens after riichi?',
      suggestionLead: 'Check your hand and the action buttons below.',
      suggestedLabel: 'Waiting to win',
      rationale: 'Stay tenpai. Winning now scores riichi (+1 han) plus any other yaku.',
    };
  }

  return {
    goal: 'You declared riichi — the hand keeps going until you win or the wall is empty.',
    shanten: 0,
    shantenHeadline: 'Riichi declared — waiting…',
    shantenGoal: 'Opponent\'s turn. If they discard your winning tile, press Ron (ロン).',
    shantenHelp:
      'This is normal. Riichi is a declaration that you are ready, not an instant win. Your hand is locked and the +1 han riichi yaku is recorded when you win.',
    termSummary: 'What happens after riichi?',
    suggestionLead: 'No action needed right now — watch the opponent.',
    suggestedLabel: '—',
    rationale:
      'You will draw each turn until you win (tsumo), someone discards your tile (ron), or the hand ends in a draw.',
    steps: [
      'Your riichi discard is shown sideways in your discard row.',
      '1000 points moved to the riichi stick on the table.',
    ],
  };
}

function buildTsumoHint(state: GameState): CoachHint {
  const preview = getWinPreviewContext(state, 0);
  const winningTile =
    preview?.winningTile ?? state.drawnTile ?? state.hands[0][state.hands[0].length - 1]!;
  const yaku = preview ? detectYaku(preview.ctx) : [];
  const yakuLine = formatYakuListForBeginner(yaku);

  return {
    goal:
      'You drew the winning tile — it is highlighted in your hand. Press Tsumo to claim the win.',
    shanten: -1,
    shantenHeadline: 'You can win now!',
    shantenGoal: 'Press Tsumo (ツモ) in the button bar below.',
    shantenHelp: explainTsumo(),
    termSummary: 'What is Tsumo?',
    suggestionLead: 'This tile you just drew completes your hand:',
    suggestedTile: winningTile,
    suggestedLabel: tileDisplayName(winningTile.id),
    rationale: `Your hand qualifies to win. Yaku on this hand: ${yakuLine}.`,
    steps: ['Press Tsumo (ツモ) in the button bar below.'],
    extraHelp: [
      {
        summary: 'What are yaku and han?',
        body: `${explainYakuBasics()}\n\n${explainYakuOnThisHand(yaku)}`,
      },
    ],
  };
}

function buildRonHint(state: GameState): CoachHint {
  const preview = getWinPreviewContext(state, 0);
  const tile = preview?.winningTile ?? state.lastDiscard!;
  const yaku = preview ? detectYaku(preview.ctx) : [];
  const yakuLine = formatYakuListForBeginner(yaku);

  return {
    goal: 'The tile the AI just discarded completes your hand!',
    shanten: -1,
    shantenHeadline: state.riichi[0] ? 'Riichi win — call Ron!' : 'You can win on this discard!',
    shantenGoal: 'Press Ron (ロン) in the button bar below.',
    shantenHelp:
      'Ron (ロン) means winning on a tile another player discarded. Tsumo is winning on your own draw instead.',
    termSummary: 'What is Ron?',
    suggestionLead: 'This discard from the AI completes your hand:',
    suggestedTile: tile,
    suggestedLabel: tileDisplayName(tile.id),
    rationale: `Their ${describeTile(tile.id).name} is your winning tile. Yaku: ${yakuLine}.`,
    steps: ['Press Ron (ロン) in the button bar below.'],
    extraHelp: [
      {
        summary: 'What are yaku and han?',
        body: `${explainYakuBasics()}\n\n${explainYakuOnThisHand(yaku)}`,
      },
    ],
  };
}

export function getCoachHint(
  state: GameState,
  selectedTileKey?: string | null,
): CoachHint {
  const hand = state.hands[0];
  const shanten = getShanten(state, 0);
  const discards = getLegalDiscards(state, 0);
  const shantenInfo = explainShanten(shanten);
  const seen = collectSeenTiles(state);

  if (canTsumo(state, 0)) {
    return buildTsumoHint(state);
  }

  if (canRon(state, 0)) {
    return buildRonHint(state);
  }

  if (state.riichi[0]) {
    return buildRiichiWaitingHint(state, discards);
  }

  if (canDeclareRiichi(state, 0)) {
    return buildTenpaiHint(hand, discards, true, selectedTileKey, state.doraIndicators, seen, state);
  }

  if (shanten === 0 && discards.length > 0) {
    return buildTenpaiHint(hand, discards, false, selectedTileKey, state.doraIndicators, seen, state);
  }

  if (discards.length === 0) {
    return {
      goal: 'Wait for your turn',
      shanten,
      shantenHeadline: shantenInfo.headline,
      shantenGoal: shantenInfo.goal,
      shantenHelp: shantenInfo.termHelp,
      termSummary: 'What is shanten?',
      suggestionLead: 'No action needed right now.',
      suggestedLabel: '—',
      rationale: 'You cannot discard until it is your turn.',
    };
  }

  const ranked = rankDiscards(hand, discards, state.doraIndicators, shanten, seen);
  return buildDiscardHint(shanten, ranked[0]!, ranked, selectedTileKey, hand, state);
}

export { describeTile, explainShanten, tileDisplayName } from './terminology';

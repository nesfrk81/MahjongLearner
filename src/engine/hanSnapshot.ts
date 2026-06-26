import type { GameState, PlayerIndex } from './game';
import { getShanten, getWinPreviewContext } from './game';
import { countDoraInTiles, doraFromIndicator } from './dora';
import type { Tile } from './tiles';
import { detectYaku, totalHan } from './yaku';
import { formatYakuListForBeginner } from '@/coach/terminology';

export interface HanSnapshot {
  /** Han total if the player won on the current turn (null if not winnable now) */
  winNowHan: number | null;
  /** Short line for the han bar */
  headline: string;
  /** Detail lines shown under the headline */
  details: string[];
}

function doraDetail(state: GameState, player: PlayerIndex, extraTiles: Tile[] = []): string | null {
  if (state.doraIndicators.length === 0) return null;
  const allTiles = [
    ...state.hands[player],
    ...state.melds[player].flatMap((m) => m.tiles),
    ...extraTiles,
  ];
  const doraCount = countDoraInTiles(allTiles, state.doraIndicators);
  if (doraCount === 0) {
    const bonus = doraFromIndicator(state.doraIndicators[0]!.id);
    return `Dora bonus tile: ${bonus} — none in your hand yet (+0 han)`;
  }
  return `Dora tiles in hand: ${doraCount} (+${doraCount} han if you win)`;
}

export function getPlayerHanSnapshot(state: GameState, player: PlayerIndex): HanSnapshot {
  const preview = getWinPreviewContext(state, player);
  if (preview) {
    const yaku = detectYaku(preview.ctx);
    // For tsumo the winning tile is already in the hand; only ron adds it.
    const winTiles = preview.ctx.isTsumo
      ? [...state.hands[player], ...state.melds[player].flatMap((m) => m.tiles)]
      : [...state.hands[player], ...state.melds[player].flatMap((m) => m.tiles), preview.winningTile];
    const doraCount = countDoraInTiles(winTiles, state.doraIndicators);
    const han = totalHan(yaku, doraCount);
    const details = [
      `Yaku: ${formatYakuListForBeginner(yaku)}`,
      doraCount > 0 ? `Dora bonus: +${doraCount} han` : 'Dora bonus: +0 han',
    ];
    return {
      winNowHan: han,
      headline: `If you win now: ${han} han total`,
      details,
    };
  }

  if (state.riichi[player]) {
    const doraLine = doraDetail(state, player);
    return {
      winNowHan: null,
      headline: 'Secured when you win: at least 1 han (riichi)',
      details: [
        'Riichi (+1 han) is already locked in from your declaration.',
        ...(doraLine ? [doraLine] : []),
      ],
    };
  }

  if (getShanten(state, player) === 0) {
    const doraLine = doraDetail(state, player);
    return {
      winNowHan: null,
      headline: 'Tenpai — han depends on how you win',
      details: [
        'Declare riichi for +1 han, or win with a yaku like all simples (tanyao).',
        'Self-draw (Tsumo) on a closed hand adds +1 han.',
        ...(doraLine ? [doraLine] : []),
      ],
    };
  }

  const doraLine = doraDetail(state, player);
  return {
    winNowHan: null,
    headline: 'Han so far: 0 — you need at least 1 yaku to win',
    details: doraLine ? [doraLine] : ['Build your hand toward a yaku such as riichi or all simples.'],
  };
}

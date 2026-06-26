import type { YakuResult } from './yaku';

function roundUp100(n: number): number {
  return Math.ceil(n / 100) * 100;
}

/** Standard base points from han/fu, including the limit-hand tiers. */
export function basePoints(han: number, fu: number): number {
  if (han >= 13) return 8000; // yakuman
  if (han >= 11) return 6000; // sanbaiman
  if (han >= 8) return 4000; // baiman
  if (han >= 6) return 3000; // haneman
  if (han >= 5) return 2000; // mangan
  const base = fu * Math.pow(2, 2 + han);
  return Math.min(base, 2000); // 4han30 / 3han60 etc. cap at mangan
}

/**
 * Total value of a winning hand. For this 2-player adaptation the loser (ron) or
 * the single opponent (tsumo) pays the full hand value, so both win types return
 * the same total derived from the standard non-dealer/dealer multipliers.
 */
export function calculatePoints(
  han: number,
  fu: number,
  _isTsumo: boolean,
  isDealer: boolean,
): number {
  const base = basePoints(han, fu);
  return roundUp100(base * (isDealer ? 6 : 4));
}

export function formatScoreSummary(yaku: YakuResult[], han: number, fu: number, points: number): string {
  const names = yaku.map((y) => y.name).join(', ');
  const limit = limitLabel(han, fu);
  const suffix = limit ? ` (${limit})` : '';
  return `${names} — ${han} han, ${fu} fu, ${points} points${suffix}`;
}

function limitLabel(han: number, fu: number): string | null {
  if (han >= 13) return 'yakuman';
  if (han >= 11) return 'sanbaiman';
  if (han >= 8) return 'baiman';
  if (han >= 6) return 'haneman';
  if (han >= 5 || (han === 4 && fu >= 40) || (han === 3 && fu >= 70)) return 'mangan';
  return null;
}

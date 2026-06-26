import type { YakuResult } from './yaku';

/** Simplified 2-player base points from han/fu (MVP) */
export function calculatePoints(han: number, fu: number, isTsumo: boolean, isDealer: boolean): number {
  let base: number;
  if (han >= 5) base = 2000;
  else if (han === 4 && fu >= 40) base = 2000;
  else if (han === 4 && fu >= 30) base = 770;
  else if (han === 3 && fu >= 70) base = 2000;
  else if (han === 3 && fu >= 60) base = 1160;
  else if (han === 3 && fu >= 40) base = 770;
  else if (han === 2 && fu >= 40) base = 770;
  else if (han === 2 && fu >= 30) base = 390;
  else if (han === 1 && fu >= 70) base = 770;
  else if (han === 1 && fu >= 40) base = 390;
  else base = 1000;

  if (isTsumo) {
    return isDealer ? base * 2 : Math.ceil(base * 1.5);
  }
  return base;
}

export function estimateFu(isTsumo: boolean, isClosed: boolean, hasTriplet: boolean): number {
  let fu = 30;
  if (isTsumo) fu += 2;
  if (isClosed && !isTsumo) fu += 10;
  if (hasTriplet) fu += 10;
  return Math.ceil(fu / 10) * 10;
}

export function formatScoreSummary(yaku: YakuResult[], han: number, fu: number, points: number): string {
  const names = yaku.map((y) => y.name).join(', ');
  return `${names} — ${han} han, ${fu} fu, ${points} points`;
}

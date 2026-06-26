import en from './en.json';
import ja from './ja.json';

export type UiLanguage = 'english' | 'japanese' | 'bilingual';
export type BilingualLayout = 'inline' | 'stacked';

export type LabelKey =
  | `actions.${keyof typeof en.actions}`
  | `app.${keyof typeof en.app}`
  | `game.${keyof typeof en.game}`
  | `coach.${keyof typeof en.coach}`
  | `settings.${keyof typeof en.settings}`
  | `winds.${keyof typeof en.winds}`;

export interface LocalizedLabel {
  english: string;
  japanese: string;
}

function getNested(obj: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return path;
    }
  }
  return typeof cur === 'string' ? cur : path;
}

export function getLabel(key: LabelKey): LocalizedLabel {
  return {
    english: getNested(en as Record<string, unknown>, key),
    japanese: getNested(ja as Record<string, unknown>, key),
  };
}

export function formatLabel(
  label: LocalizedLabel,
  language: UiLanguage,
  layout: BilingualLayout,
): string {
  if (language === 'english') return label.english;
  if (language === 'japanese') return label.japanese;
  if (layout === 'stacked') return `${label.english}\n${label.japanese}`;
  return `${label.english} (${label.japanese})`;
}

export { en, ja };

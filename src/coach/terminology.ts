import type { TileId } from '@/engine/tiles';

export interface TileDescription {
  /** Primary name shown to beginners, e.g. "1 Bamboo" */
  name: string;
  /** What kind of tile this is */
  category: string;
  /** Japanese name / character label */
  japanese: string;
  /** Romaji reading */
  romaji: string;
}

const SUIT_INFO = {
  m: {
    suitName: 'Characters',
    japaneseSuit: '萬子 (man)',
    hint: 'Tiles with Chinese numbers — the "character" suit',
  },
  p: {
    suitName: 'Circles',
    japaneseSuit: '筒子 (pin)',
    hint: 'Round dots — the "circle" suit',
  },
  s: {
    suitName: 'Bamboo',
    japaneseSuit: '索子 (sou)',
    hint: 'Bamboo sticks — the "bamboo" suit',
  },
} as const;

const HONOR_INFO: Record<string, Omit<TileDescription, never>> = {
  '1z': {
    name: 'East wind',
    category: 'Wind tile (honor)',
    japanese: '東 (ton)',
    romaji: 'ton',
  },
  '2z': {
    name: 'South wind',
    category: 'Wind tile (honor)',
    japanese: '南 (nan)',
    romaji: 'nan',
  },
  '3z': {
    name: 'West wind',
    category: 'Wind tile (honor)',
    japanese: '西 (shaa)',
    romaji: 'shaa',
  },
  '4z': {
    name: 'North wind',
    category: 'Wind tile (honor)',
    japanese: '北 (pei)',
    romaji: 'pei',
  },
  '5z': {
    name: 'White dragon',
    category: 'Dragon tile (honor) — blank or framed tile',
    japanese: '白 (haku)',
    romaji: 'haku',
  },
  '6z': {
    name: 'Green dragon',
    category: 'Dragon tile (honor) — green 發 character',
    japanese: '發 (hatsu)',
    romaji: 'hatsu',
  },
  '7z': {
    name: 'Red dragon',
    category: 'Dragon tile (honor) — red 中 character',
    japanese: '中 (chun)',
    romaji: 'chun',
  },
};

export function describeTile(id: TileId): TileDescription {
  if (id.endsWith('z')) {
    return HONOR_INFO[id] ?? HONOR_INFO['5z']!;
  }

  if (id.startsWith('0')) {
    const suit = id[1] as 'm' | 'p' | 's';
    const info = SUIT_INFO[suit];
    return {
      name: `Red five ${info.suitName.toLowerCase()}`,
      category: `Red dora tile — ${info.hint}`,
      japanese: `赤五${suit === 'm' ? '萬' : suit === 'p' ? '筒' : '索'}`,
      romaji: `aka go ${suit === 'm' ? 'man' : suit === 'p' ? 'pin' : 'sou'}`,
    };
  }

  const num = id[0];
  const suit = id[1] as 'm' | 'p' | 's';
  const info = SUIT_INFO[suit];
  return {
    name: `${num} ${info.suitName}`,
    category: `${info.suitName} suit — ${info.hint}`,
    japanese: `${info.japaneseSuit}, number ${num}`,
    romaji: `${num} ${suit === 'm' ? 'man' : suit === 'p' ? 'pin' : 'sou'}`,
  };
}

/** One-line label: "1 Bamboo (一索)" */
export function tileDisplayName(id: TileId): string {
  const d = describeTile(id);
  return `${d.name} (${d.japanese.split(' ')[0]?.replace(/,/g, '') ?? d.japanese})`;
}

export interface ShantenExplanation {
  /** Plain-language status, no jargon */
  headline: string;
  /** What the player should focus on */
  goal: string;
  /** Short glossary for "shanten" */
  termHelp: string;
}

export function explainShanten(shanten: number): ShantenExplanation {
  if (shanten < 0) {
    return {
      headline: 'Your hand is complete!',
      goal: 'You can win — press Ron or Tsumo.',
      termHelp: 'A complete hand has four sets (sequences or triplets) plus one pair.',
    };
  }

  if (shanten === 0) {
    return {
      headline: 'Ready to win (tenpai)',
      goal: 'You are one tile away from a winning hand. Protect your wait or declare riichi.',
      termHelp:
        'Tenpai means one tile completes your hand. Shanten 0 = you are at tenpai.',
    };
  }

  if (shanten === 1) {
    return {
      headline: 'Almost ready — 1 step away from tenpai',
      goal: 'One good draw could put you in tenpai. Keep tiles that connect (e.g. 4-5 waiting for 3 or 6).',
      termHelp:
        'Shanten counts steps until tenpai. At 1 shanten, you need one more useful tile before you are ready to win.',
    };
  }

  if (shanten === 2) {
    return {
      headline: 'Getting there — 2 steps from tenpai',
      goal: 'Build sequences (like 2-3-4) and triplets. Discard tiles that do not connect to the rest of your hand.',
      termHelp:
        'Shanten measures how close you are to tenpai (ready). Lower is better — 0 means ready to win.',
    };
  }

  return {
    headline: `Still building — ${shanten} steps from tenpai`,
    goal: 'Focus on connected tiles: runs (1-2-3), pairs, and triplets. Throw away isolated tiles.',
    termHelp: `Shanten (${shanten}): how many steps until your hand is "tenpai" (one tile from winning). A winning hand needs four sets + one pair.`,
  };
}

const YAKU_EXPLAINED: Record<string, string> = {
  riichi:
    'Riichi (リーチ) — you were one tile from winning, pressed Riichi, paid 1000 points, and locked your hand. That counts as a yaku when you win.',
  ippatsu:
    'Ippatsu (一発) — you won on the very next turn after declaring riichi, before anyone called a tile.',
  tsumo:
    'Self-draw — you finished your hand with a tile you picked from the wall (Tsumo), not a tile the AI threw away (Ron).',
  tanyao:
    'All simples / tanyao (タンヤオ) — every tile in your winning hand is a number tile from 2 through 8. No 1s, 9s, winds, or dragons.',
  pinfu:
    'Pinfu (平和) — your closed hand is made of sequences only (like 2-3-4), with a simple non-scoring pair and a two-sided wait.',
  iipeikou:
    'Iipeikou (一盃口) — two identical sequences in the same suit (e.g. 2-3-4 and 2-3-4). Closed hands only.',
  ryanpeikou:
    'Ryanpeikou (二盃口) — two separate pairs of identical sequences. Closed hands only; worth 3 han.',
  sanshoku:
    'Sanshoku doujun (三色同順) — the same sequence in all three suits (e.g. 2-3-4 of man, pin, and sou).',
  ittsu:
    'Ittsu (一気通貫) — the full 1-2-3, 4-5-6, 7-8-9 run in a single suit.',
  'sanshoku-doukou':
    'Sanshoku doukou (三色同刻) — the same triplet in all three suits.',
  toitoi:
    'Toitoi (対々和) — every set is a triplet; no sequences.',
  sanankou:
    'Sanankou (三暗刻) — three concealed triplets (not completed by an opponent\'s discard).',
  shousangen:
    'Shousangen (小三元) — two dragon triplets plus a pair of the third dragon.',
  chanta:
    'Chanta (チャンタ) — every set contains a terminal (1 or 9) or an honor tile.',
  junchan:
    'Junchan (純全帯么九) — every set contains a terminal (1 or 9); no honors.',
  honitsu:
    'Honitsu (混一色) — one suit plus honor tiles only.',
  chinitsu:
    'Chinitsu (清一色) — a single suit, no honors. Worth 6 han closed.',
  chiitoitsu:
    'Chiitoitsu (七対子) — seven distinct pairs instead of the usual four sets and a pair.',
  kokushi:
    'Kokushi musou (国士無双) — one of every terminal and honor plus a pair of one of them. A yakuman.',
  'yakuhai-31': 'Dragon set — you have a triplet of white dragons.',
  'yakuhai-32': 'Dragon set — you have a triplet of green dragons.',
  'yakuhai-33': 'Dragon set — you have a triplet of red dragons.',
  'yakuhai-round': 'Round wind set — you have a triplet of the round wind tile.',
  'yakuhai-seat': 'Seat wind set — you have a triplet of your seat wind tile.',
};

export function explainYakuBasics(): string {
  return [
    'Yaku (役) are extra rules your hand must satisfy to win — on top of having 14 tiles in the right shape. Think of them as checkboxes: "Did I do something special?" Each checkbox you tick is one yaku.',
    'Examples of what counts as a yaku:',
    '• Riichi (リーチ) — You pressed the Riichi button when you were one tile from winning. You paid 1000 points and locked your hand. That declaration is a yaku when you win later.',
    '• All simples / tanyao (タンヤオ) — Your winning hand uses only number tiles 2–8. No 1s, 9s, winds, or dragons anywhere.',
    '• Self-draw — You won with a tile you picked from the wall yourself (press Tsumo), not with a tile the opponent discarded (Ron).',
    'Han (翻) is the score each yaku adds. Most yaku add 1 han. Two yaku that each add 1 han give you 2 han total. You need at least 1 han to win — meaning at least one yaku must apply.',
  ].join('\n\n');
}

export function formatYakuListForBeginner(
  yaku: { id: string; name: string; han: number }[],
): string {
  if (yaku.length === 0) {
    return 'This hand qualifies to win.';
  }
  return yaku
    .map((y) => {
      const label = YAKU_EXPLAINED[y.id]?.split(' — ')[0] ?? y.name;
      return `${label} (${y.han} han)`;
    })
    .join(' · ');
}

export function explainYakuOnThisHand(
  yaku: { id: string; name: string; han: number }[],
): string {
  if (yaku.length === 0) {
    return 'This hand qualifies to win.';
  }
  const lines = yaku.map((y) => {
    const explanation = YAKU_EXPLAINED[y.id] ?? y.name;
    return `• ${explanation} Worth ${y.han} han.`;
  });
  return ['Which yaku apply here:', ...lines].join('\n');
}

export function explainTsumo(): string {
  return 'Tsumo (ツモ) means winning on a tile you drew from the wall yourself — a self-draw. Press the Tsumo button to claim the win. Ron (ロン) is the opposite: winning on someone else\'s discard.';
}

export function explainDiscardReason(
  before: number,
  after: number,
  tileName: string,
): string {
  if (after < before) {
    return `Removing ${tileName} brings you closer to a winning shape (${before} → ${after} shanten). Fewer shanten is better.`;
  }
  return `${tileName} does not help your sequences or pairs right now, so it is a safe tile to throw away.`;
}

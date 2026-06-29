import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UiLanguage, BilingualLayout } from '@/i18n/labels';
import type { Difficulty, GameState } from '@/engine/game';
import { createGame } from '@/engine/game';
import { normalizeGameState } from './gamePersistence';

export interface UserSettings {
  difficulty: Difficulty;
  learningModeDefault: boolean;
  learningModeActive: boolean;
  redFivesEnabled: boolean;
  tileTheme: 'regular' | 'black';
  aiSpeed: 'instant' | 'normal' | 'slow';
  matchLength: 'east' | 'east-south';
  soundEnabled: boolean;
  uiLanguage: UiLanguage;
  bilingualLayout: BilingualLayout;
  /** Learning aid: reveal the AI's concealed hand and its current reasoning. */
  revealAiHand: boolean;
}

export interface UserStats {
  handsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  recentResults: ('win' | 'loss' | 'draw')[];
}

interface SettingsStore extends UserSettings {
  set: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  toggleLearningMode: () => void;
}

interface GameStore {
  game: GameState | null;
  selectedTileKey: string | null;
  _hasHydrated: boolean;
  newGame: (redFives: boolean) => void;
  setGame: (game: GameState) => void;
  selectTile: (key: string | null) => void;
  clearGame: () => void;
  setHasHydrated: (value: boolean) => void;
}

interface StatsStore extends UserStats {
  recordHand: (result: 'win' | 'loss' | 'draw') => void;
  reset: () => void;
}

const defaultSettings: UserSettings = {
  difficulty: 'beginner',
  learningModeDefault: true,
  learningModeActive: true,
  redFivesEnabled: true,
  tileTheme: 'regular',
  aiSpeed: 'normal',
  matchLength: 'east',
  soundEnabled: false,
  uiLanguage: 'bilingual',
  bilingualLayout: 'inline',
  revealAiHand: false,
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      set: (key, value) => set({ [key]: value }),
      toggleLearningMode: () =>
        set((s) => ({ learningModeActive: !s.learningModeActive })),
    }),
    { name: 'mahjong-learner:settings' },
  ),
);

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      game: null,
      selectedTileKey: null,
      _hasHydrated: false,
      newGame: (redFives) =>
        set({ game: createGame({ redFives }), selectedTileKey: null }),
      setGame: (game) => set({ game: normalizeGameState(game) }),
      selectTile: (key) => set({ selectedTileKey: key }),
      clearGame: () => set({ game: null, selectedTileKey: null }),
      setHasHydrated: (value) => set({ _hasHydrated: value }),
    }),
    {
      name: 'mahjong-learner:save',
      partialize: (state) => ({
        game: state.game,
        selectedTileKey: state.selectedTileKey,
      }),
      merge: (persisted, current) => {
        if (!persisted) return { ...current, _hasHydrated: false };
        const saved = persisted as Partial<Pick<GameStore, 'game' | 'selectedTileKey'>>;
        return {
          ...current,
          game: normalizeGameState(saved.game),
          selectedTileKey: saved.selectedTileKey ?? null,
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          state?.clearGame();
        } else if (state?.game) {
          const normalized = normalizeGameState(state.game);
          if (!normalized) {
            state.clearGame();
          } else if (normalized !== state.game) {
            state.setGame(normalized);
          }
        }
        state?.setHasHydrated(true);
      },
    },
  ),
);

export { isPlayableGameState, normalizeGameState } from './gamePersistence';

const defaultStats: UserStats = {
  handsPlayed: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  recentResults: [],
};

export const useStatsStore = create<StatsStore>()(
  persist(
    (set) => ({
      ...defaultStats,
      recordHand: (result) =>
        set((s) => ({
          handsPlayed: s.handsPlayed + 1,
          wins: s.wins + (result === 'win' ? 1 : 0),
          losses: s.losses + (result === 'loss' ? 1 : 0),
          draws: s.draws + (result === 'draw' ? 1 : 0),
          recentResults: [...s.recentResults, result].slice(-20),
        })),
      reset: () => set(defaultStats),
    }),
    { name: 'mahjong-learner:stats' },
  ),
);

export function exportAllData(): string {
  const settings = localStorage.getItem('mahjong-learner:settings');
  const stats = localStorage.getItem('mahjong-learner:stats');
  const save = localStorage.getItem('mahjong-learner:save');
  return JSON.stringify(
    {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appVersion: '0.1.0',
      settings: settings ? JSON.parse(settings) : null,
      stats: stats ? JSON.parse(stats) : null,
      savedGame: save ? JSON.parse(save) : null,
    },
    null,
    2,
  );
}

export function importAllData(json: string, mode: 'replace' | 'merge'): void {
  const data = JSON.parse(json) as {
    settings?: { state: unknown };
    stats?: { state: unknown };
    savedGame?: { state: unknown };
  };
  if (mode === 'replace' || data.settings) {
    if (data.settings) {
      localStorage.setItem('mahjong-learner:settings', JSON.stringify(data.settings));
    }
  }
  if (mode === 'replace' || data.stats) {
    if (data.stats) {
      localStorage.setItem('mahjong-learner:stats', JSON.stringify(data.stats));
    }
  }
  if (data.savedGame) {
    localStorage.setItem('mahjong-learner:save', JSON.stringify(data.savedGame));
  }
  window.location.reload();
}

import { Link } from 'react-router-dom';
import { BookOpen, BarChart3, Play, Settings } from 'lucide-react';
import { useGameStore, useSettingsStore, isPlayableGameState } from '@/store';
import { getLabel, formatLabel } from '@/i18n/labels';
import styles from './HomePage.module.css';

export function HomePage() {
  const { game, newGame, clearGame, _hasHydrated } = useGameStore();
  const { redFivesEnabled, uiLanguage, bilingualLayout } = useSettingsStore();

  const title = formatLabel(getLabel('app.title'), uiLanguage, bilingualLayout);
  const subtitle = getLabel('app.subtitle').english;

  function handleNewGame() {
    clearGame();
    newGame(redFivesEnabled);
  }

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <h1>{title.includes('\n') ? getLabel('app.title').english : title}</h1>
        <p>{subtitle}</p>
      </header>

      <div className={styles.actions}>
        <Link to="/game" className={styles.primaryBtn} onClick={handleNewGame}>
          <Play size={20} />
          {getLabel('app.newGame').english}
        </Link>
        {_hasHydrated && isPlayableGameState(game) && (
          <Link to="/game" className={styles.secondaryBtn}>
            {getLabel('app.continue').english}
          </Link>
        )}
      </div>

      <nav className={styles.grid}>
        <Link to="/stats" className={styles.card}>
          <BarChart3 size={24} />
          <span>{getLabel('app.stats').english}</span>
        </Link>
        <Link to="/settings" className={styles.card}>
          <Settings size={24} />
          <span>{getLabel('app.settings').english}</span>
        </Link>
        <Link to="/help" className={styles.card}>
          <BookOpen size={24} />
          <span>{getLabel('app.help').english}</span>
        </Link>
      </nav>
    </div>
  );
}

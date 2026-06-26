import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStatsStore } from '@/store';
import styles from './StatsPage.module.css';

export function StatsPage() {
  const stats = useStatsStore();
  const winRate =
    stats.handsPlayed > 0 ? Math.round((stats.wins / stats.handsPlayed) * 100) : 0;

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <ArrowLeft size={18} /> Home
      </Link>
      <h1>Statistics</h1>
      <dl className={styles.grid}>
        <div>
          <dt>Hands played</dt>
          <dd>{stats.handsPlayed}</dd>
        </div>
        <div>
          <dt>Wins</dt>
          <dd>{stats.wins}</dd>
        </div>
        <div>
          <dt>Losses</dt>
          <dd>{stats.losses}</dd>
        </div>
        <div>
          <dt>Draws</dt>
          <dd>{stats.draws}</dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>{winRate}%</dd>
        </div>
      </dl>
    </div>
  );
}

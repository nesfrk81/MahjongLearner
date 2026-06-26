import type { HanSnapshot } from '@/engine/hanSnapshot';
import styles from './HanBar.module.css';

interface Props {
  snapshot: HanSnapshot;
}

export function HanBar({ snapshot }: Props) {
  const showNumeric = snapshot.winNowHan !== null;

  return (
    <div className={styles.bar} aria-live="polite">
      <span className={styles.label}>Your han (翻)</span>
      <div className={styles.content}>
        <strong className={styles.headline}>
          {showNumeric ? `${snapshot.winNowHan} han` : snapshot.headline}
        </strong>
        {showNumeric && <span className={styles.sub}>{snapshot.headline}</span>}
        {snapshot.details.length > 0 && (
          <ul className={styles.details}>
            {snapshot.details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

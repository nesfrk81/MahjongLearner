import type { TargetHandView } from '@/coach/handPlan';
import { Tile } from '@/components/Tile';
import styles from './TargetHand.module.css';

interface Props {
  view: TargetHandView;
  tileTheme: 'regular' | 'black';
  heading?: string;
}

export function TargetHand({ view, tileTheme, heading = 'Aiming for (example)' }: Props) {
  return (
    <div className={styles.wrap} aria-label="Example target hand">
      <p className={styles.heading}>{heading}</p>
      <div className={styles.tiles}>
        {view.tiles.map((t, i) => {
          const key = `${t.id}-${t.instance}`;
          return (
            <Tile
              key={`${key}-${i}`}
              tile={t}
              theme={tileTheme}
              small
              displayOnly
              recommended={key === view.winningTileKey}
            />
          );
        })}
      </div>

      <p className={styles.yaku}>
        {view.yaku.length > 0 ? (
          view.yaku.map((y) => (
            <span key={y.name} className={styles.chip}>
              {y.name} {y.han}
            </span>
          ))
        ) : (
          <span className={styles.none}>No standard yaku yet</span>
        )}
      </p>

      <p className={styles.note}>{view.note}</p>
    </div>
  );
}

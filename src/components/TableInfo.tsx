import type { GameState } from '@/engine/game';
import { doraFromIndicator } from '@/engine/dora';
import { tileDisplayName } from '@/coach/terminology';
import { Tile } from '@/components/Tile';
import styles from './TableInfo.module.css';

interface Props {
  game: GameState;
  tileTheme: 'regular' | 'black';
  showTooltips: boolean;
}

function describeDoraIndicator(indicatorId: import('@/engine/tiles').TileId) {
  const bonusId = doraFromIndicator(indicatorId);
  return {
    bonusName: tileDisplayName(bonusId),
    help:
      'The face-up tile is the dora indicator. The bonus tile is the next tile in sequence — each copy in your winning hand adds +1 han. Red fives count if the bonus is a five.',
  };
}

export function TableInfo({ game, tileTheme, showTooltips }: Props) {
  const indicator = game.doraIndicators[0];
  const doraInfo = indicator ? describeDoraIndicator(indicator.id) : null;
  const potPoints = game.riichiSticks * 1000;

  return (
    <div className={styles.wrap}>
      {indicator && doraInfo && (
        <div className={styles.card}>
          <p className={styles.title}>Dora indicator (ドラ)</p>
          <p className={styles.help}>{doraInfo.help}</p>
          <div className={styles.doraRow}>
            <Tile
              tile={indicator}
              theme={tileTheme}
              small
              displayOnly
              showTooltip={showTooltips}
              tooltipPlacement="bottom"
            />
            <span className={styles.arrow} aria-hidden>
              →
            </span>
            <div className={styles.bonus}>
              <span className={styles.bonusLabel}>Bonus tile</span>
              <strong>{doraInfo.bonusName}</strong>
            </div>
          </div>
        </div>
      )}

      {game.riichiSticks > 0 && (
        <div className={styles.card}>
          <p className={styles.title}>Riichi pot</p>
          <p className={styles.help}>
            {potPoints} points placed on the table when someone declared riichi. Whoever wins
            this hand collects the pot on top of their score.
          </p>
          <p className={styles.potValue}>
            {game.riichiSticks} stick{game.riichiSticks > 1 ? 's' : ''} × 1000 = {potPoints} pts
          </p>
        </div>
      )}
    </div>
  );
}

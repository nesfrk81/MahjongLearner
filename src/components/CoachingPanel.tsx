import type { CoachHint } from '@/coach';
import { describeTile } from '@/coach';
import { Tile } from '@/components/Tile';
import styles from './CoachingPanel.module.css';

interface Props {
  hint: CoachHint;
  visible: boolean;
  tileTheme?: 'regular' | 'black';
}

function TileSuggestion({
  tile,
  theme,
}: {
  tile: import('@/engine/tiles').Tile;
  theme: 'regular' | 'black';
}) {
  const desc = describeTile(tile.id);
  return (
    <div className={styles.tileSuggestion}>
      <Tile tile={tile} theme={theme} small displayOnly recommended />
      <div className={styles.tileCaption}>
        <strong>{desc.name}</strong>
        <span>{desc.category}</span>
        <span className={styles.japanese}>{desc.japanese}</span>
      </div>
    </div>
  );
}

export function CoachingPanel({ hint, visible, tileTheme = 'regular' }: Props) {
  if (!visible) return null;

  return (
    <aside className={styles.panel} aria-live="polite">
      <p className={styles.label}>Suggested</p>

      <h3 className={styles.goal}>{hint.shantenHeadline}</h3>

      <p className={styles.progress}>{hint.goal}</p>

      <details className={styles.termBox}>
        <summary>{hint.termSummary}</summary>
        <p>{hint.shantenHelp}</p>
      </details>

      {hint.extraHelp?.map((entry) => (
        <details key={entry.summary} className={styles.termBox}>
          <summary>{entry.summary}</summary>
          <p>{entry.body}</p>
        </details>
      ))}

      <div className={styles.actionBlock}>
        <p className={styles.suggestionLead}>{hint.suggestionLead}</p>

        {hint.suggestedTile ? (
          <TileSuggestion tile={hint.suggestedTile} theme={tileTheme} />
        ) : hint.suggestedLabel !== '—' && !hint.steps ? (
          <p className={styles.suggestion}>{hint.suggestedLabel}</p>
        ) : null}

        {hint.steps && hint.steps.length > 0 && (
          <ol className={styles.steps}>
            {hint.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
      </div>

      <p className={styles.rationale}>
        <strong>Why: </strong>
        {hint.rationale}
      </p>

      {hint.alternativeTile && hint.alternativeLabel && (
        <div className={styles.alt}>
          <p className={styles.altLead}>
            <strong>Also consider: </strong>
            discarding this tile instead
          </p>
          <TileSuggestion tile={hint.alternativeTile} theme={tileTheme} />
        </div>
      )}
    </aside>
  );
}

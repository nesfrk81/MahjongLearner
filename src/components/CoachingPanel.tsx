import type { CoachHint } from '@/coach';
import { describeTile } from '@/coach';
import { Tile } from '@/components/Tile';
import { TargetHand } from '@/components/TargetHand';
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

        {hint.suggestedTile && !hint.discardSuggestions ? (
          <TileSuggestion tile={hint.suggestedTile} theme={tileTheme} />
        ) : hint.suggestedLabel !== '—' && !hint.steps && !hint.discardSuggestions ? (
          <p className={styles.suggestion}>{hint.suggestedLabel}</p>
        ) : null}

        {hint.steps && hint.steps.length > 0 && (
          <ul className={styles.steps}>
            {hint.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        )}
      </div>

      <p className={styles.rationale}>
        <strong>Why: </strong>
        {hint.rationale}
      </p>

      {hint.targetHand && <TargetHand view={hint.targetHand} tileTheme={tileTheme} />}
    </aside>
  );
}

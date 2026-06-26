import type { DiscardAlternative } from '@/coach';
import { Tile } from '@/components/Tile';
import styles from './DiscardRecommendations.module.css';

interface Props {
  suggestions: DiscardAlternative[];
  tileTheme: 'regular' | 'black';
  selectedTileKey: string | null;
  onSelect: (tileKey: string | null) => void;
}

function SuggestionRow({
  item,
  tileTheme,
  selectedTileKey,
  onSelect,
}: {
  item: DiscardAlternative;
  tileTheme: 'regular' | 'black';
  selectedTileKey: string | null;
  onSelect: (tileKey: string | null) => void;
}) {
  const selected = selectedTileKey === item.tileKey;
  return (
    <button
      type="button"
      className={`${styles.option} ${item.role === 'recommended' ? styles.recommended : ''} ${selected ? styles.selected : ''}`}
      onClick={() => onSelect(selected ? null : item.tileKey)}
      aria-pressed={selected}
    >
      <Tile
        tile={item.tile}
        theme={tileTheme}
        small
        displayOnly
        recommended={item.role === 'recommended'}
      />
      <span className={styles.text}>
        <strong>{item.label}</strong>
        <span className={styles.impact}>{item.impact}</span>
      </span>
    </button>
  );
}

export function DiscardRecommendations({
  suggestions,
  tileTheme,
  selectedTileKey,
  onSelect,
}: Props) {
  const primary = suggestions.find((s) => s.role === 'recommended');
  const alternatives = suggestions.filter((s) => s.role === 'alternative');

  if (!primary) return null;

  return (
    <div className={styles.wrap} aria-label="Discard recommendations">
      <p className={styles.heading}>Recommended discard</p>
      <SuggestionRow
        item={primary}
        tileTheme={tileTheme}
        selectedTileKey={selectedTileKey}
        onSelect={onSelect}
      />

      {alternatives.length > 0 && (
        <>
          <p className={styles.subheading}>Also consider</p>
          <ul className={styles.list}>
            {alternatives.map((alt) => (
              <li key={alt.tileKey} className={styles.item}>
                <SuggestionRow
                  item={alt}
                  tileTheme={tileTheme}
                  selectedTileKey={selectedTileKey}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

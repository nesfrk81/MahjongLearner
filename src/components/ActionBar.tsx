import type { UiLanguage, BilingualLayout, LabelKey } from '@/i18n/labels';
import { LocalizedLabel } from './LocalizedLabel';
import styles from './ActionBar.module.css';

interface Action {
  key: LabelKey;
  enabled: boolean;
  onClick: () => void;
  variant?: 'primary' | 'danger';
}

interface Props {
  actions: Action[];
  language: UiLanguage;
  layout: BilingualLayout;
}

export function ActionBar({ actions, language, layout }: Props) {
  return (
    <div className={styles.bar}>
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          className={`${styles.btn} ${action.variant === 'primary' ? styles.primary : ''} ${action.variant === 'danger' ? styles.danger : ''}`}
          disabled={!action.enabled}
          onClick={action.onClick}
        >
          <LocalizedLabel labelKey={action.key} language={language} layout={layout} />
        </button>
      ))}
    </div>
  );
}

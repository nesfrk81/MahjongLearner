import type { UiLanguage, BilingualLayout, LabelKey } from '@/i18n/labels';
import { formatLabel, getLabel } from '@/i18n/labels';
import styles from './LocalizedLabel.module.css';

interface Props {
  labelKey: LabelKey;
  language: UiLanguage;
  layout: BilingualLayout;
  className?: string;
}

export function LocalizedLabel({ labelKey, language, layout, className }: Props) {
  const label = getLabel(labelKey);
  const text = formatLabel(label, language, layout);
  const stacked = language === 'bilingual' && layout === 'stacked';

  if (stacked) {
    const [english, japanese] = text.split('\n');
    return (
      <span className={`${styles.stacked} ${className ?? ''}`}>
        <span>{english}</span>
        <span className={styles.ja}>{japanese}</span>
      </span>
    );
  }

  return <span className={className}>{text}</span>;
}

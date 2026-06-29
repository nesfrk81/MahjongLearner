import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Upload } from 'lucide-react';
import { useSettingsStore, exportAllData, importAllData } from '@/store';
import type { UiLanguage, BilingualLayout } from '@/i18n/labels';
import type { Difficulty } from '@/engine/game';
import { getLabel } from '@/i18n/labels';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const settings = useSettingsStore();

  function handleExport() {
    const blob = new Blob([exportAllData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mahjong-learner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const mode = window.confirm('Replace all data? Cancel to merge stats.') ? 'replace' : 'merge';
      importAllData(reader.result as string, mode);
    };
    reader.readAsText(file);
  }

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <ArrowLeft size={18} /> Home
      </Link>
      <h1>{getLabel('settings.title').english}</h1>

      <label className={styles.field}>
        {getLabel('settings.uiLanguage').english}
        <select
          value={settings.uiLanguage}
          onChange={(e) => settings.set('uiLanguage', e.target.value as UiLanguage)}
        >
          <option value="english">{getLabel('settings.languageEnglish').english}</option>
          <option value="japanese">{getLabel('settings.languageJapanese').english}</option>
          <option value="bilingual">{getLabel('settings.languageBilingual').english}</option>
        </select>
      </label>

      {settings.uiLanguage === 'bilingual' && (
        <label className={styles.field}>
          {getLabel('settings.bilingualLayout').english}
          <select
            value={settings.bilingualLayout}
            onChange={(e) => settings.set('bilingualLayout', e.target.value as BilingualLayout)}
          >
            <option value="inline">{getLabel('settings.layoutInline').english}</option>
            <option value="stacked">{getLabel('settings.layoutStacked').english}</option>
          </select>
        </label>
      )}

      <label className={styles.field}>
        {getLabel('settings.difficulty').english}
        <select
          value={settings.difficulty}
          onChange={(e) => settings.set('difficulty', e.target.value as Difficulty)}
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="auto">Auto</option>
        </select>
      </label>

      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={settings.learningModeDefault}
          onChange={(e) => settings.set('learningModeDefault', e.target.checked)}
        />
        {getLabel('settings.learningDefault').english}
      </label>

      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={settings.redFivesEnabled}
          onChange={(e) => settings.set('redFivesEnabled', e.target.checked)}
        />
        {getLabel('settings.redFives').english}
      </label>

      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={settings.revealAiHand}
          onChange={(e) => settings.set('revealAiHand', e.target.checked)}
        />
        Reveal AI hand (learning aid)
      </label>

      <label className={styles.field}>
        {getLabel('settings.tileTheme').english}
        <select
          value={settings.tileTheme}
          onChange={(e) => settings.set('tileTheme', e.target.value as 'regular' | 'black')}
        >
          <option value="regular">Regular</option>
          <option value="black">Black</option>
        </select>
      </label>

      <div className={styles.row}>
        <button type="button" className={styles.btn} onClick={handleExport}>
          <Download size={16} /> {getLabel('settings.export').english}
        </button>
        <label className={styles.btn}>
          <Upload size={16} /> {getLabel('settings.import').english}
          <input type="file" accept=".json" hidden onChange={handleImport} />
        </label>
      </div>

      <button
        type="button"
        className={styles.danger}
        onClick={() => {
          if (window.confirm('Reset all saved data?')) {
            localStorage.clear();
            window.location.reload();
          }
        }}
      >
        {getLabel('settings.reset').english}
      </button>
    </div>
  );
}

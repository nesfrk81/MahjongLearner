import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import styles from './HelpPage.module.css';

export function HelpPage() {
  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <ArrowLeft size={18} /> Home
      </Link>
      <h1>Help & Rules</h1>
      <section>
        <h2>San Hako 2-player Riichi</h2>
        <p>
          Mahjong Learner uses the San Hako two-player variant: full 136 tiles, standard yaku,
          riichi, dora, and furiten. You play against one AI opponent.
        </p>
      </section>
      <section>
        <h2>Quick glossary</h2>
        <ul>
          <li><strong>Riichi (リーチ)</strong> — Declare a ready closed hand; costs 1000 points.</li>
          <li><strong>Yaku (役)</strong> — Scoring pattern; you need at least one to win.</li>
          <li><strong>Dora (ドラ)</strong> — Bonus tiles shown by the indicator.</li>
          <li><strong>Furiten (フリテン)</strong> — Cannot win by ron on a tile you discarded.</li>
          <li><strong>Tenpai (テンパイ)</strong> — One tile away from a winning hand.</li>
        </ul>
      </section>
      <section>
        <h2>External resources</h2>
        <ul>
          <li>
            <a href="https://riichi.wiki/San_Hako_Mahjong" target="_blank" rel="noreferrer">
              San Hako Mahjong — Riichi Wiki
            </a>
          </li>
          <li>
            <a href="https://riichi.wiki/Yaku" target="_blank" rel="noreferrer">
              Yaku — Riichi Wiki
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}

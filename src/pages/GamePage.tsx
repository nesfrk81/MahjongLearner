import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, Home } from 'lucide-react';
import {
  canDeclareRiichi,
  canRon,
  canTsumo,
  declareRiichi,
  discardTile,
  getLegalDiscards,
  isMatchOver,
  matchWinner,
  passCall,
  startNextHand,
  wallRemaining,
  winRon,
  winTsumo,
  type GameState,
} from '@/engine/game';
import { getPlayerHanSnapshot } from '@/engine/hanSnapshot';
import { aiDelayMs, computeAiInsight, pickAiDiscard, tileKey } from '@/ai';
import { getCoachHint } from '@/coach';
import { Tile } from '@/components/Tile';
import { ActionBar } from '@/components/ActionBar';
import { CoachingPanel } from '@/components/CoachingPanel';
import { DiscardRecommendations } from '@/components/DiscardRecommendations';
import { TargetHand } from '@/components/TargetHand';
import { HanBar } from '@/components/HanBar';
import { TableInfo } from '@/components/TableInfo';
import { useGameStore, useSettingsStore, useStatsStore, isPlayableGameState } from '@/store';
import { getLabel, type LabelKey } from '@/i18n/labels';
import styles from './GamePage.module.css';

const WIND_LABEL: Record<'E' | 'S' | 'W' | 'N', LabelKey> = {
  E: 'winds.east',
  S: 'winds.south',
  W: 'winds.west',
  N: 'winds.north',
};

const STARTING_POINTS = 25000;

function formatScoreDelta(score: number): string {
  const delta = score - STARTING_POINTS;
  if (delta === 0) return '';
  const sign = delta > 0 ? '+' : '';
  return ` (${sign}${delta.toLocaleString()})`;
}

export function GamePage() {
  const { game, setGame, selectedTileKey, selectTile, newGame, _hasHydrated } = useGameStore();
  const settings = useSettingsStore();
  const recordHand = useStatsStore((s) => s.recordHand);
  const aiRunning = useRef(false);
  const recordedHandRef = useRef<string | null>(null);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isPlayableGameState(game)) {
      newGame(settings.redFivesEnabled);
    }
  }, [_hasHydrated, game, newGame, settings.redFivesEnabled]);

  const hint = useMemo(
    () => (game ? getCoachHint(game, selectedTileKey) : null),
    [game, selectedTileKey],
  );

  const hanSnapshot = useMemo(
    () => (game ? getPlayerHanSnapshot(game, 0) : null),
    [game],
  );

  const aiInsight = useMemo(
    () => (game && settings.revealAiHand ? computeAiInsight(game) : null),
    [game, settings.revealAiHand],
  );

  const legalDiscardKeys = useMemo(() => {
    if (!game || !game.riichi[0] || game.currentPlayer !== 0) return null;
    return new Set(getLegalDiscards(game, 0).map(tileKey));
  }, [game]);

  const resolvedDifficulty =
    settings.difficulty === 'auto' ? 'intermediate' : settings.difficulty;

  const runAiTurn = useCallback(
    async (state: GameState) => {
      if (aiRunning.current) return;
      aiRunning.current = true;
      await new Promise((r) => setTimeout(r, aiDelayMs(settings.aiSpeed)));

      let next = { ...state };

      if (next.phase === 'call' && next.currentPlayer === 0 && canRon(next, 0)) {
        // Player must act — don't auto
        aiRunning.current = false;
        return;
      }

      if (next.phase === 'call' && next.currentPlayer === 1 && canRon(next, 1)) {
        // AI almost always takes a winning ron; weaker tiers miss it occasionally.
        const ronChance =
          resolvedDifficulty === 'advanced'
            ? 1
            : resolvedDifficulty === 'intermediate'
              ? 0.9
              : 0.6;
        if (Math.random() < ronChance) {
          next = winRon(next, 1);
          setGame(next);
          aiRunning.current = false;
          return;
        }
      }

      if (next.phase === 'call') {
        next = passCall(next);
      }

      if (next.phase === 'ended') {
        setGame(next);
        aiRunning.current = false;
        return;
      }

      if (next.currentPlayer === 1 && next.phase === 'discard') {
        if (canTsumo(next, 1)) {
          next = winTsumo(next, 1);
        } else {
          const discard = pickAiDiscard(next, resolvedDifficulty);
          next = discardTile(next, 1, discard);
        }
        setGame(next);
      }

      aiRunning.current = false;
    },
    [resolvedDifficulty, setGame, settings.aiSpeed],
  );

  useEffect(() => {
    if (!game || game.phase === 'ended') return;
    const aiTurn =
      game.currentPlayer === 1 || (game.phase === 'call' && game.lastDiscardPlayer === 0);
    if (aiTurn) void runAiTurn(game);
  }, [game, runAiTurn]);

  // After the AI discards, skip the call window when Ron/chi/pon/kan aren't possible
  useEffect(() => {
    if (!game || game.phase !== 'call' || game.currentPlayer !== 0) return;
    if (canRon(game, 0)) return;
    setGame(passCall(game));
  }, [game, setGame]);

  useEffect(() => {
    if (!game?.handResult) return;
    const key = `${game.seed}-${game.turnCount}-${game.handResult.type}`;
    if (recordedHandRef.current === key) return;
    recordedHandRef.current = key;
    const w = game.handResult.winner;
    if (w === 0) recordHand('win');
    else if (w === 1) recordHand('loss');
    else recordHand('draw');
  }, [game?.handResult, game?.seed, game?.turnCount, recordHand]);

  if (!_hasHydrated) {
    return <div className={styles.loading}>Loading saved game…</div>;
  }

  if (!isPlayableGameState(game)) {
    return <div className={styles.loading}>Loading game…</div>;
  }

  const g = game;
  const playerHand = g.hands[0];
  const drawnKey = g.drawnTile ? tileKey(g.drawnTile) : null;
  const recommendedKey = settings.learningModeActive ? hint?.recommendedTileKey : null;
  const tooltips = settings.learningModeActive;

  function handleDiscard() {
    if (!selectedTileKey || g.currentPlayer !== 0 || g.phase !== 'discard') return;
    const tile = playerHand.find((t) => tileKey(t) === selectedTileKey);
    if (!tile) return;
    setGame(discardTile(g, 0, tile));
    selectTile(null);
  }

  function handlePass() {
    if (g.phase !== 'call') return;
    setGame(passCall(g));
  }

  const actions = [
    {
      key: 'actions.ron' as const,
      enabled: canRon(g, 0),
      onClick: () => setGame(winRon(g, 0)),
      variant: 'primary' as const,
    },
    {
      key: 'actions.tsumo' as const,
      enabled: canTsumo(g, 0),
      onClick: () => setGame(winTsumo(g, 0)),
      variant: 'primary' as const,
    },
    {
      key: 'actions.riichi' as const,
      enabled: canDeclareRiichi(g, 0) && !!selectedTileKey,
      onClick: () => {
        const tile = playerHand.find((t) => tileKey(t) === selectedTileKey);
        if (tile) {
          setGame(declareRiichi(g, 0, tile));
          selectTile(null);
        }
      },
    },
    {
      key: 'actions.pass' as const,
      enabled: g.phase === 'call' && g.currentPlayer === 0 && canRon(g, 0),
      onClick: handlePass,
    },
    {
      key: 'actions.chi' as const,
      enabled: false,
      onClick: () => {},
    },
    {
      key: 'actions.pon' as const,
      enabled: false,
      onClick: () => {},
    },
    {
      key: 'actions.kan' as const,
      enabled: false,
      onClick: () => {},
    },
  ];

  const layout =
    window.innerWidth < 480 && settings.bilingualLayout === 'inline'
      ? 'stacked'
      : settings.bilingualLayout;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.info}>
          <span>
            {getLabel('game.round').english} {getLabel(WIND_LABEL[g.roundWind]).english}{' '}
            · {getLabel('game.yourScore').english}: {g.scores[0].toLocaleString()}
            {formatScoreDelta(g.scores[0])}
            {' · '}
            {getLabel('game.aiScore').english}: {g.scores[1].toLocaleString()}
            {formatScoreDelta(g.scores[1])}
          </span>
          {settings.learningModeActive && (
            <span className={styles.scoreHint}>{getLabel('game.scoreHint').english}</span>
          )}
          <span>
            {getLabel('game.wall').english}: {wallRemaining(g)}
          </span>
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            className={`${styles.iconBtn} ${settings.learningModeActive ? styles.active : ''}`}
            onClick={() => settings.toggleLearningMode()}
            title={getLabel('game.learningMode').english}
          >
            <GraduationCap size={18} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${settings.revealAiHand ? styles.active : ''}`}
            onClick={() => settings.set('revealAiHand', !settings.revealAiHand)}
            title="Reveal AI hand (learning aid)"
            aria-pressed={settings.revealAiHand}
          >
            {settings.revealAiHand ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
          <Link to="/" className={styles.iconBtn}>
            <Home size={18} />
          </Link>
        </div>
      </header>

      {hanSnapshot && g.phase !== 'ended' && <HanBar snapshot={hanSnapshot} />}

      {g.riichi[0] && g.phase !== 'ended' && (
        <div className={styles.riichiBanner} role="status">
          <strong>Riichi (リーチ) declared</strong>
          <span>
            The hand continues until you win — press Tsumo (ツモ) on your winning draw or Ron (ロン) if
            the AI discards your tile. Your hand is locked.
          </span>
        </div>
      )}

      <section className={styles.opponent}>
        <p className={styles.label}>AI · {g.discards[1].length} discards</p>
        <div className={styles.concealed}>
          {settings.revealAiHand
            ? g.hands[1].map((t, i) => (
                <Tile key={`${tileKey(t)}-${i}`} tile={t} theme={settings.tileTheme} small displayOnly />
              ))
            : g.hands[1].length > 0 &&
              Array.from({ length: g.hands[1].length }, (_, i) => (
                <Tile key={i} tile={g.hands[1][0]!} faceDown small />
              ))}
        </div>
        {settings.revealAiHand && aiInsight && g.phase !== 'ended' && (
          <div className={styles.aiInsight}>
            <p className={styles.aiInsightLine}>
              <strong>AI read:</strong>{' '}
              {aiInsight.shanten <= 0
                ? 'ready to win (tenpai).'
                : `${aiInsight.shanten} away from ready (shanten ${aiInsight.shanten}).`}
              {aiInsight.intendedDiscard && (
                <>
                  {' '}
                  Would discard <strong>{aiInsight.intendedDiscard.tile.id}</strong> —{' '}
                  {aiInsight.intendedDiscard.reason}
                </>
              )}
            </p>
            {aiInsight.target && (
              <TargetHand
                view={aiInsight.target}
                tileTheme={settings.tileTheme}
                heading="AI is aiming for (example)"
              />
            )}
          </div>
        )}
        <div className={styles.river}>
          {g.discards[1].map((t) => (
            <Tile
              key={tileKey(t)}
              tile={t}
              theme={settings.tileTheme}
              small
              showTooltip={tooltips}
              tooltipPlacement="bottom"
            />
          ))}
        </div>
      </section>

      <section className={styles.center}>
        {g.phase !== 'ended' && (
          <TableInfo game={g} tileTheme={settings.tileTheme} showTooltips={tooltips} />
        )}
        {g.handResult && (
          <div className={styles.result}>
            <p>{g.handResult.summary}</p>
            {isMatchOver(g) ? (
              <>
                <p>
                  <strong>
                    {matchWinner(g) === 0 ? 'You win the match!' : 'The AI wins the match.'}
                  </strong>{' '}
                  {matchWinner(g) === 0 ? 'AI' : 'You'} dropped below zero points.
                </p>
                <button
                  type="button"
                  className={styles.nextBtn}
                  onClick={() => newGame(settings.redFivesEnabled)}
                >
                  New game
                </button>
              </>
            ) : (
              <button
                type="button"
                className={styles.nextBtn}
                onClick={() =>
                  setGame(startNextHand(g, { redFives: settings.redFivesEnabled }))
                }
              >
                {getLabel('game.nextHand').english}
              </button>
            )}
          </div>
        )}
      </section>

      <div className={styles.main}>
        <section className={styles.player}>
          <p className={styles.label}>
            {g.riichi[0]
              ? g.currentPlayer === 0 && g.phase !== 'ended'
                ? 'Riichi — your turn (hand locked)'
                : 'Riichi — waiting to win'
              : g.currentPlayer === 0 && g.phase !== 'ended'
                ? getLabel('game.yourTurn').english
                : getLabel('game.opponentTurn').english}
          </p>
          <div className={styles.river}>
            {g.discards[0].map((t, i) => (
              <Tile
                key={tileKey(t)}
                tile={t}
                theme={settings.tileTheme}
                small
                sideways={(g.riichiDiscardIndex?.[0] ?? null) === i}
                showTooltip={tooltips}
                tooltipPlacement="top"
              />
            ))}
          </div>
          <div className={styles.hand}>
            {playerHand.map((t) => {
              const key = tileKey(t);
              const canSelect =
                g.currentPlayer === 0 &&
                g.phase === 'discard' &&
                (!legalDiscardKeys || legalDiscardKeys.has(key));
              return (
                <Tile
                  key={key}
                  tile={t}
                  theme={settings.tileTheme}
                  selected={selectedTileKey === key}
                  recommended={recommendedKey === key}
                  justDrawn={
                    drawnKey === key && g.currentPlayer === 0 && g.phase === 'discard'
                  }
                  showTooltip={tooltips}
                  tooltipPlacement="top"
                  onClick={
                    canSelect
                      ? () => selectTile(selectedTileKey === key ? null : key)
                      : undefined
                  }
                />
              );
            })}
          </div>
          {settings.learningModeActive &&
            hint?.discardSuggestions &&
            hint.discardSuggestions.length > 0 &&
            g.currentPlayer === 0 &&
            g.phase === 'discard' && (
              <DiscardRecommendations
                suggestions={hint.discardSuggestions}
                tileTheme={settings.tileTheme}
                selectedTileKey={selectedTileKey}
                onSelect={(key) => selectTile(key)}
              />
            )}
          {g.currentPlayer === 0 && g.phase === 'discard' && selectedTileKey && (
            <button type="button" className={styles.discardBtn} onClick={handleDiscard}>
              {canDeclareRiichi(g, 0)
                ? 'Discard selected tile (without riichi)'
                : 'Discard selected tile'}
            </button>
          )}
        </section>

        {hint && (
          <CoachingPanel
            hint={hint}
            visible={settings.learningModeActive}
            tileTheme={settings.tileTheme}
          />
        )}
      </div>

      {g.phase !== 'ended' && (
        <ActionBar actions={actions} language={settings.uiLanguage} layout={layout} />
      )}
    </div>
  );
}

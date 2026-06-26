# Mahjong Learner — Product Requirements Document

**Version:** 1.2  
**Status:** Active — MVP **0.1.0** implemented in repo; San Hako rules and coaching partially complete (see [§5.7](#57-implementation-status-v010))  
**Last updated:** June 2025  
**Repository:** [nesfrk81/MahjongLearner](https://github.com/nesfrk81/MahjongLearner) · **Live demo:** [GitHub Pages](https://nesfrk81.github.io/MahjongLearner/)

---

## Table of contents

1. [Overview](#1-overview)
2. [Goals and non-goals](#2-goals-and-non-goals)
3. [User personas](#3-user-personas)
4. [Game rules — San Hako 2-player Riichi](#4-game-rules--san-hako-2-player-riichi)
5. [Features](#5-features) — includes [§5.7 Implementation status](#57-implementation-status-v010)
6. [UX and information architecture](#6-ux-and-information-architecture)
7. [Technical requirements](#7-technical-requirements)
8. [Data model and persistence](#8-data-model-and-persistence)
9. [PWA and deployment](#9-pwa-and-deployment)
10. [Assets and licensing](#10-assets-and-licensing)
11. [Roadmap](#11-roadmap)
12. [Appendix](#12-appendix) (includes [UI label translations](#appendix-f--ui-label-translations))

---

## 1. Overview

### 1.1 Vision

**Mahjong Learner** is a browser-based Japanese Riichi Mahjong practice game whose primary purpose is to **teach new players how to play**. Players face a single AI opponent in a full 2-player Riichi ruleset, with contextual coaching that can be turned on or off at any time during a match.

The product should feel approachable to absolute beginners while remaining faithful to real Riichi Mahjong — not a stripped-down puzzle game with Mahjong-themed tiles.

### 1.1.1 Product summary

| Attribute | Value |
|-----------|-------|
| Platform | Web (desktop and mobile browsers) |
| Install | Progressive Web App (PWA) |
| Hosting | GitHub Pages (static, no backend) |
| Opponents | 1 AI player (1v1) |
| Rules variant | San Hako Mahjong (2-player full Riichi) |
| Tile set | Standard Japanese Riichi tiles (136 tiles) |
| Persistence | Browser localStorage; export/import JSON backup |
| UI languages | English, Japanese, or bilingual (English + Japanese) |
| Tech stack | React 19, TypeScript 5.x, Vite 6 |
| **Shipped version** | **0.1.0** (browser MVP) |

### 1.2 Problem statement

Japanese Riichi Mahjong has a steep learning curve: hand shapes, yaku requirements, dora, riichi, furiten, scoring, and defensive play all interact. New players often quit before understanding *why* a discard or call is good or bad. Existing online clients assume prior knowledge and offer little in-game teaching.

Mahjong Learner fills that gap with **playable practice** plus **optional, always-available coaching** that explains the next best action and the reasoning behind it.

### 1.3 High-level architecture

```mermaid
flowchart TB
  subgraph client [Browser Client]
    UI[React UI]
    Engine[Mahjong Rules Engine]
    Coach[Coaching Advisor]
    AI[AI Opponent]
    Store[Settings and Stats Store]
  end
  UI --> Engine
  UI --> Coach
  Engine --> AI
  Coach --> Engine
  Store --> localStorage
  Store --> ExportImport[JSON Export Import]
```

### 1.4 Core game loop

```mermaid
flowchart LR
  subgraph gameLoop [Hand Loop]
    Deal --> CoachHint
    CoachHint --> PlayerTurn
    PlayerTurn --> AITurn
    AITurn --> PlayerTurn
    PlayerTurn --> WinOrDraw
  end
  WinOrDraw --> UpdateStats
  UpdateStats --> AutoDifficulty
  AutoDifficulty --> Deal
```

---

## 2. Goals and non-goals

### 2.1 Goals

| ID | Goal | Success indicator |
|----|------|-------------------|
| G1 | Teach hand structure (melds + pair) and legal winning shapes | Player completes first win within 10 hands (median new user) |
| G2 | Teach standard yaku recognition | Player can name 5+ yaku after 20 hands |
| G3 | Teach riichi, dora, and furiten basics | Player correctly explains furiten in post-hand summary |
| G4 | Provide adjustable AI challenge | Player can win at Beginner; Advanced feels competitive |
| G5 | Allow learning mode on/off without leaving the table | Toggle works mid-hand; state persists |
| G6 | Run entirely in the browser with offline-capable install | PWA install succeeds; core assets load offline |
| G7 | Preserve progress across sessions and devices | Export/import restores settings and stats |
| G8 | Teach real Japanese Mahjong terminology | Player recognizes action buttons (チー, ポン, リーチ, etc.) in bilingual mode |

### 2.2 Non-goals (v1)

- Online multiplayer or matchmaking
- Ranked competitive ladder
- Full yakuman / competitive-complete rules (all local yaku, complex optional rules)
- Anime-style narrative campaign
- Server-side accounts or cloud sync
- Voice chat or social features
- 4-player Mahjong (future phase only)

---

## 3. User personas

### 3.1 Alex — Complete beginner

- **Age:** 25–45  
- **Background:** Heard about Riichi from anime or friends; never played any Mahjong variant  
- **Needs:** Step-by-step guidance every turn; glossary for terms; forgiving AI  
- **Behavior:** Learning mode always on; Beginner or Auto difficulty; **Bilingual** UI labels to pick up Japanese action names  

### 3.2 Sam — Cross-variant player

- **Background:** Played Chinese or American Mahjong; knows melds but not yaku/riichi  
- **Needs:** Focus on Riichi-specific rules (riichi, dora, furiten, scoring)  
- **Behavior:** Learning mode on for first sessions; toggles off once comfortable  

### 3.3 Jordan — Returning casual

- **Background:** Played Riichi years ago; rusty on scoring and defense  
- **Needs:** Quick practice hands; stats to track improvement  
- **Behavior:** Learning mode off; Intermediate/Advanced AI; uses export to sync phone and desktop  

---

## 4. Game rules — San Hako 2-player Riichi

### 4.1 Why San Hako?

There is **no single worldwide official 2-player Riichi standard**. Mahjong Learner adopts **[San Hako Mahjong](https://riichi.wiki/San_Hako_Mahjong)** (also called Couples Mahjong) as the primary ruleset because it:

- Uses the **full 136-tile set** (all suits and honors)
- Permits **chii** (unlike 3-player sanma)
- Preserves standard **yaku, dora, riichi, furiten, and scoring**
- Introduces a **dummy player** only for payment simulation (invisible to the UI)
- Includes established **wall and draw rules** suited to 2-player pacing

**Reference links:**

- [San Hako Mahjong — Riichi Wiki](https://riichi.wiki/San_Hako_Mahjong)
- [San Hako rules blog](https://san-hako-mahjong.blogspot.com/)
- [Yaku — Riichi Wiki](https://riichi.wiki/Yaku)
- [Scoring — Riichi Wiki](https://riichi.wiki/Scoring)

### 4.2 Optional Quick Match variant (v1.2)

A simpler **BGG-style 2-player adaptation** may be added later:

- ~18–25 draws per player per hand (wall break marker)
- East and South seat winds only (no North/West rotation)
- Otherwise standard 4-player scoring adapted for 2 seats

This mode is **not** in MVP; documented here for roadmap clarity.

### 4.3 Tile set

| Component | Count | Notes |
|-----------|-------|-------|
| Manzu (characters) | 36 | 1–9 × 4 copies |
| Pinzu (circles) | 36 | 1–9 × 4 copies |
| Souzu (bamboo) | 36 | 1–9 × 4 copies |
| Honors — winds | 16 | East, South, West, North × 4 |
| Honors — dragons | 12 | White, Green, Red × 4 |
| **Total** | **136** | Standard Japanese set |

**Red fives (aka dora):** Optional user setting. When enabled, one 5-man, one 5-pin, and one 5-sou are replaced with red variants (still count as 5; add +1 han each when part of winning hand).

**Default appearance:** Standard Japanese Riichi tile graphics (see [Section 10](#10-assets-and-licensing)).

### 4.4 Players and winds

- **2 live players:** Human (default East) and AI (default West)
- **1 dummy player:** Used only internally for score transfers representing the two missing seats
- Seat winds alternate between hands per standard honba/renchan flow
- Round winds: East round (required); South round (optional match setting)

### 4.5 Hand flow

1. **Shuffle and build wall** — Full 136 tiles; 2-player wall layout per San Hako (two walls of 17 stacks × 2 tiles, or equivalent documented layout in implementation spec)
2. **Deal** — 13 tiles each; East draws first (14th tile)
3. **Turn loop** — Draw (except after call), optionally call/chii/pon/kan/riichi, discard
4. **End condition** — Ron, tsumo, ryuukyoku (exhaustive draw), or San Hako-specific sudden-death (see 4.9)
5. **Score** — Apply han/fu, transfers including dummy; update totals
6. **Next hand** — Rotate winds; repeat until match end

### 4.6 Calls and melds

| Action | Condition | Open/Closed |
|--------|-----------|-------------|
| **Chii** | Complete sequence from previous player's discard only | Open |
| **Pon** | Triplet from any player's discard | Open |
| **Closed kan** | Four identical tiles in hand | Closed (reveals kan dora) |
| **Open kan** | Add to existing pon | Open |
| **Riichi** | Closed tenpai; 1000-point stick | Closed; hand locked |

**Kan dora:** Each kan reveals an additional dora indicator tile.

### 4.7 Winning

A winning hand requires:

1. **4 melds + 1 pair** (standard shape), OR valid special shape (chiitoitsu, kokushi — if included in v1 yaku list)
2. **At least one yaku** (except when riichi satisfies minimum)
3. **Valid wait** — ron on opponent discard or tsumo on self-draw

**Win types:**

- **Ron** — Win on opponent's discard
- **Tsumo** — Win on self-draw (both players pay in 2p scoring)

### 4.8 Yaku (v1 scope)

v1 implements the **standard han table subset** (~20 common yaku). See [Appendix A](#appendix-a--v1-yaku-list) for the full list.

**Excluded from v1:** Obscure local yaku, most yakuman (optional future), uumensai, kaidan, etc.

**v0.1.0 implemented in code:** Riichi, Menzenchin tsumo (closed self-draw), Tanyao, Pinfu (simplified shape check), Yakuhai (dragon and wind triplets in hand or open melds). Ippatsu flag exists in engine types but is not awarded. Remaining Appendix A yaku are **not** detected yet.

### 4.9 Dora

- **Dora indicator:** Tile flipped at start of dead wall; dora is the **next** tile in sequence (honors wrap: East→South→West→North→East; dragons White→Green→Red→White)
- **Ura-dora:** Revealed only when winner declared riichi; additional indicators under flipped dora
- **Red fives:** +1 han each (if enabled in settings)
- **Kan dora:** Extra indicators per kan

**v0.1.0 implemented:** One dora indicator shown in **TableInfo** with arrow to **bonus tile** name; dora tile copies in winning hand add +1 han each at win (`src/engine/dora.ts`). Ura-dora, red-five han, and kan dora **not** implemented.

### 4.10 Riichi

- Declare when **closed tenpai** (one tile away from winning with valid yaku, or riichi itself counts as yaku)
- Pay **1000 points** into riichi pool (sticks on table)
- Discard sideways on riichi declaration
- Hand **locked** — no further tile changes except added kan under standard rules
- **Ippatsu** (+1 han) if win within one uninterrupted turn cycle before any call (implementation follows San Hako / standard riichi)

### 4.11 Furiten

| Type | Rule |
|------|------|
| **Tile furiten** | If your discard is any of your winning tiles, you cannot ron until you change hand composition |
| **Riichi furiten** | After riichi, if you pass on a winning discard, you cannot ron for rest of hand (tsumo still allowed if not in tile furiten) |

The coaching system must **warn before furiten-causing discards** when learning mode is on.

### 4.12 Scoring overview

Standard Riichi **han** and **fu** calculation, converted to points via standard tables:

- **Fu** from wait type, closed/open hand, triplets, honors, etc.
- **Han** from yaku + dora + riichi + ippatsu etc.
- **Limit hands:** Mangan (5 han / 4 han 40+ fu), haneman, baiman, sanbaiman, yakuman thresholds

**2-player payments:**

- Ron: discarder pays full score; dummy player simulates remaining seats' payments per San Hako
- Tsumo: opponent pays full combined score (simplified 2p tsumo payment table — implementation must match San Hako dummy rules)

**Starting points:** 25,000 each (50,000 total including dummy's virtual pool if needed)

**Match end:** Player below 0 points OR after configured round (East only or East+South hanchan) OR optional point target (30,000+).

### 4.13 Draws and ryuukyoku

- **Exhaustive draw** when live wall empty (or San Hako wall-depletion rule triggers)
- **Noten penalty:** Tenpai players receive payment from noten players (standard split adapted for 2p + dummy)
- **San Hako discard-row rule:** When a player has **4 full rows of 6 tiles** in their discard pool, ryuukyoku may be triggered on opponent's next turn, OR **sudden death** if both tenpai and agree (riichi player forced to agree). In sudden death, no hand changes; draw until win or wall empty
- **West/North quick discard:** Wind tiles West and North may be **quick-discarded** to a separate pile and immediately draw replacement (similar to sanma north dora nuki but **without dora bonus**); calls still allowed on these discards

### 4.14 Honba and riichi sticks

- **Honba counter:** +300 points per honba stick to winner (or split on draw)
- **Riichi sticks:** Awarded to winner; carry over on draw

---

## 5. Features

### 5.1 Play vs AI (1 opponent)

#### 5.1.1 Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| F-AI-1 | Single human vs single AI; no other visible players | P0 |
| F-AI-2 | AI executes legal discards, calls, riichi, kan, ron, tsumo | P0 |
| F-AI-3 | AI turn delay configurable (instant / normal / slow) for readability | P1 |
| F-AI-4 | Visible game state: both hands (AI concealed except discards/melds), ordered discard pools, dora indicators, riichi sticks, scores, round/seat wind, tiles remaining | P0 |
| F-AI-5 | Action log (collapsible): last N moves with tile names | P1 |
| F-AI-6 | Undo not supported (authentic Mahjong) | — |

#### 5.1.2 AI decision pipeline

```mermaid
flowchart TD
  Start[AI Turn Start] --> Legal[Generate legal actions]
  Legal --> Eval[Score each action with engine]
  Eval --> Optimal[Pick optimal action]
  Optimal --> Noise[Apply difficulty noise]
  Noise --> Execute[Execute action]
```

1. **Generate legal actions** — All valid discards, calls, riichi, kan, win
2. **Score candidates** — Hand efficiency (shanten reduction), yaku potential, dora value, safety (when opponent riichi)
3. **Pick optimal** — Highest-scored action (same engine core as coach)
4. **Apply difficulty noise** — Beginner/Intermediate inject mistakes (see 5.2)
5. **Execute** — Commit to game state

**Seedable RNG:** Match seed stored in game state for reproducible debugging.

### 5.2 Difficulty system

#### 5.2.1 Manual tiers

| Tier | Shanten / efficiency | Calling behavior | Defense | Mistake rate |
|------|---------------------|------------------|---------|--------------|
| **Beginner** | Often misses best discard; keeps redundant pairs | Rarely calls chii/pon; ignores kan | Does not avoid dangerous tiles when opponent riichi | ~25% suboptimal move |
| **Intermediate** | Reasonable tile efficiency; builds toward common yaku | Calls when clearly beneficial | Basic safe tiles (genbutsu, some suji) when opponent riichi | ~10% suboptimal |
| **Advanced** | Strong efficiency; pursues high-value hands | Smart call/pass decisions | Proper defense: riichi chase vs fold | ~2% noise only |

#### 5.2.2 Auto difficulty

**Purpose:** Adjust AI tier based on player performance so the game stays challenging but winnable.

**Inputs (from persisted stats):**

| Signal | Weight | Description |
|--------|--------|-------------|
| Win rate (last 20 hands) | High | Primary skill indicator |
| Consecutive wins / losses | Medium | Streak detection |
| Average point margin on wins | Low | Dominance signal |
| Coaching override rate | Medium | If player often ignores suggestions and still wins, increase tier |
| Tutorial completion % | Low | Caps max auto tier until basics complete |

**Output:** Recommended tier: Beginner | Intermediate | Advanced

**Hysteresis rules (prevent flip-flopping):**

- Promote tier only after **3 consecutive hands** above promotion threshold
- Demote tier only after **5 consecutive hands** below demotion threshold
- Player manual override **locks** auto until user re-enables Auto or selects Auto again
- Minimum 10 hands played before first auto adjustment

**Thresholds (initial tuning):**

| Transition | Condition |
|------------|-----------|
| Beginner → Intermediate | Win rate ≥ 35% over last 20 hands |
| Intermediate → Advanced | Win rate ≥ 50% over last 20 hands |
| Advanced → Intermediate | Win rate < 40% over last 20 hands |
| Intermediate → Beginner | Win rate < 25% over last 20 hands |

**UI:** Difficulty selector on Home and in-game pause menu: `Beginner | Intermediate | Advanced | Auto (→ Intermediate)`. When Auto is active, show small badge with current resolved tier.

### 5.3 Toggleable learning mode

#### 5.3.1 Behavior

| State | UI | Coaching | Highlights |
|-------|-----|----------|------------|
| **Learning ON** | Coaching panel visible; glossary links active | Full per-turn guidance | Recommended tiles highlighted (soft glow) |
| **Learning OFF** | Clean competitive layout | None | None; illegal moves show toast only |

#### 5.3.2 Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| F-LM-1 | Toggle in game HUD (icon + label); reachable within 1 tap/click | P0 |
| F-LM-2 | Toggle effective **immediately** mid-hand | P0 |
| F-LM-3 | Default state from Settings (`learningModeDefault`) | P0 |
| F-LM-4 | Persist last toggle state in localStorage | P0 |
| F-LM-5 | When OFF, never reveal AI hidden tiles or wall order | P0 |
| F-LM-6 | When ON, label all advice as **"Suggested"** — never auto-play | P0 |

#### 5.3.3 Illegal action feedback (both modes)

When player attempts illegal action:

- **Learning ON:** Explain *why* (e.g. "You cannot chii — the discard is not from the player before you")
- **Learning OFF:** Short toast ("Illegal move")

### 5.4 Per-hand coaching engine

#### 5.4.1 Architecture

```mermaid
flowchart LR
  State[Game State Snapshot] --> Tags[Tag Extractor]
  Tags --> Templates[Hint Template Matcher]
  Templates --> Rank[Action Ranker]
  Rank --> UI[Coaching Panel]
```

- **Deterministic rule-based advisor** in v1 (no LLM)
- Structured hint content keyed by **game state tags**
- Shares scoring logic with AI optimal play; coach shows truth, AI may deviate by tier

#### 5.4.2 Always-visible context (learning mode ON)

> **v0.1.0:** Partially implemented via coaching panel headline + **Han bar** (§5.7.3). Progress bar and yaku chips not yet built.

| Element | Description | Example |
|---------|-------------|---------|
| **Current goal** | One-line strategic objective | "Build toward pinfu — keep your hand closed" |
| **Shanten display** | Tiles away from tenpai | "2-shanten" (shown as plain-language headline, e.g. "Almost ready — 1 step away from tenpai") |
| **Han display** | Estimated han if win now / secured riichi | **"2 han"** with yaku + dora breakdown *(shipped v0.1.0)* |
| **Progress indicator** | Visual bar: incomplete → tenpai → agari | *Planned* — not a cheat; based on player's own hand analysis |
| **Potential yaku** | Chips for achievable yaku | *Planned* — riichi, tanyao, pinfu (pending) |

Goals update every turn based on hand analysis.

#### 5.4.3 Turn-level guidance

> **v0.1.0:** Implemented with plain-language copy, tile images for suggestions, numbered steps for tenpai/riichi/tsumo/ron, and collapsible glossary sections. JSON template system (§5.4.6) not used yet — hints are TypeScript in `src/coach/`.

Each player turn, coaching panel shows:

1. **Recommended action** — Primary suggestion (bold)
2. **Rationale** — 1–2 sentences (tile efficiency, yaku path, or defense)
3. **Alternatives** — Up to 2 other reasonable actions with brief why-not
4. **Deeper tip** — Collapsible section for beginners (optional read)

**Example:**

> **Suggested:** Discard 9-man  
> **Why:** You don't need the terminal; keeping 4-5-6-man improves pinfu chances. 9-man is safe if opponent declared riichi.  
> **Also consider:** Discard East — you'd lose tanyao but gain safe tile.  
> **Learn more:** What is pinfu? → [Glossary]

#### 5.4.4 Event-triggered tips

> **v0.1.0:** Not implemented as dismissible banners. Riichi and win states are handled in the main coaching panel instead (§5.7.2).

| Event | Trigger | Tip content |
|-------|---------|-------------|
| `FIRST_CHII` | Player's first chii ever (or session) | Explain open meld tradeoffs |
| `FIRST_PON` | First pon | When pon helps vs hurts flexibility |
| `FIRST_KAN` | First kan | Kan dora vs hand lock |
| `FIRST_RIICHI` | First riichi declaration | Riichi benefits, risks, ippatsu |
| `DORA_CHANGED` | New dora indicator | Which tiles in hand gained value |
| `OPPONENT_RIICHI` | AI declares riichi | Defense briefing: genbutsu, fold vs push |
| `FURITEN_RISK` | Discard would cause tile furiten | Warning + alternative discards |
| `TENPAI_REACHED` | Player reaches tenpai | Riichi vs damaten (hidden tenpai) tradeoff |
| `WIN_CHANCE` | Player can ron/tsumo | Confirm win; show yaku breakdown preview |
| `RYUUKYOKU_NEAR` | Wall ≤ 8 tiles | Tenpai push vs stability |

Tips appear as dismissible banner above coaching panel; logged in action log.

#### 5.4.5 Post-hand summary (learning mode ON)

After each hand:

- Win/loss/draw explanation
- Yaku earned (with han values) or "what you were missing"
- Key teaching moment: best discard retrospect (one insight, not full replay)
- Optional: "Was this tip helpful?" thumbs up/down (feeds future tuning)

#### 5.4.6 Coaching content maintenance

Hints stored as JSON templates:

```typescript
interface CoachingHint {
  id: string;
  tags: string[];           // e.g. ["TENPAI", "CLOSED_HAND", "PINFU_PATH"]
  priority: number;
  title: string;
  body: string;
  deeperTip?: string;
  glossaryRefs?: string[];
}
```

New tags added as rules engine matures; no code deploy needed for copy tweaks if content externalized.

### 5.5 Language and terminology display

Players learning Riichi Mahjong benefit from seeing the **same terms used in Japanese clients and tables**. Mahjong Learner exposes configurable UI language for buttons, menus, and key game labels so users can study Japanese action names while still reading explanations in a language they understand.

#### 5.5.1 Display modes

| Mode | Description | Best for |
|------|-------------|----------|
| **English** | All UI labels in English only | First-time players with no Japanese interest |
| **Japanese** | All UI labels in Japanese (kana/kanji as used in real Riichi apps) | Players preparing for Japanese-only clients |
| **Bilingual** | English primary label with Japanese term visible alongside | Default; learning Japanese game vocabulary |

**Default:** Bilingual.

When **Bilingual** is selected, a secondary sub-setting controls layout:

| Sub-mode | Example (Ron button) | Notes |
|----------|----------------------|-------|
| **Inline** | `Ron (ロン)` | Japanese in parentheses on the same line; compact |
| **Stacked** | `Ron`<br>`ロン` | Japanese on a second line below; easier to read on narrow buttons |

**Default sub-mode:** Inline on desktop; Stacked on mobile viewports under 480px (auto), overridable in Settings.

#### 5.5.2 Scope of localized UI

| Category | Localized? | Notes |
|----------|------------|-------|
| **Action buttons** (Chi, Pon, Kan, Riichi, Ron, Tsumo, Pass) | Yes | Highest priority; see [Appendix F](#appendix-f--ui-label-translations) |
| **Wind / round labels** (East, South, seat wind) | Yes | Include Japanese: 東, 南, etc. |
| **Yaku names** in score breakdown | Yes | Bilingual chips in learning mode; English-only option in competitive view |
| **Coaching panel body text** | English (v0.1.0) | Plain-language coaching with inline Japanese for key terms (リーチ, ツモ, etc.); collapsible yaku/han glossary |
| **Glossary entries** | Bilingual | Term, romaji, Japanese script, definition |
| **Settings / Home / Stats** | Follow UI language mode | Full translation for Japanese mode |
| **Tile faces** | Unchanged | Always standard Japanese tile graphics |

Coaching explanations remain in **English in v1** even when UI is Japanese-only, so beginners are not blocked by unread copy. v1.2 may add Japanese coaching strings.

#### 5.5.3 Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| F-LANG-1 | Settings → UI language: English \| Japanese \| Bilingual | P0 |
| F-LANG-2 | Bilingual sub-setting: Inline (parentheses) \| Stacked (line below) | P0 |
| F-LANG-3 | Action bar buttons update immediately without leaving the table | P0 |
| F-LANG-4 | Language preference persists in localStorage and export/import | P0 |
| F-LANG-5 | Japanese labels use standard Riichi client conventions (ポン not 碰, チー not 吃) | P0 |
| F-LANG-6 | Screen reader announces both languages in bilingual mode | P1 |
| F-LANG-7 | Glossary always shows romaji + Japanese script for each term | P0 |

#### 5.5.4 Action button examples

**English mode:**

```
[ Chi ]  [ Pon ]  [ Kan ]  [ Riichi ]  [ Ron ]  [ Tsumo ]  [ Pass ]
```

**Japanese mode:**

```
[ チー ]  [ ポン ]  [ カン ]  [ リーチ ]  [ ロン ]  [ ツモ ]  [ 見送り ]
```

**Bilingual — inline:**

```
[ Chi (チー) ]  [ Pon (ポン) ]  [ Riichi (リーチ) ]  [ Ron (ロン) ]
```

**Bilingual — stacked (mobile):**

```
┌─────────┐
│  Riichi │
│  リーチ  │
└─────────┘
```

#### 5.5.5 Learning integration

- First time a Japanese action label appears (per session), optional tooltip: romaji pronunciation + one-line meaning (learning mode ON)
- Post-hand summary lists yaku with bilingual names when Bilingual or Japanese mode active
- Stats track `termsRecognized` optionally via glossary views (progress object)

---

### 5.7 Implementation status (v0.1.0)

This section records what the **current codebase** delivers versus what earlier PRD sections describe as the full vision. Use it to keep specs, QA, and roadmap aligned.

#### 5.7.1 Summary

| Area | Status | Notes |
|------|--------|-------|
| **Core loop** | ✅ Done | New game, deal, draw, discard, win (ron/tsumo), next hand, 2-player scores |
| **Calls (chi/pon/kan)** | ❌ Not yet | Action buttons present but disabled; no open melds in play |
| **Call window / Pass** | ✅ Done | Auto-pass when player cannot ron; Pass only when ron is possible |
| **Riichi** | ✅ Done | Declaration (−1000), hand lock, sideways discard, riichi sticks, banner |
| **Furiten** | ⚠️ Partial | Flag in engine; limited coaching/UI |
| **Yaku detection** | ⚠️ Partial | Riichi, menzenchin tsumo, tanyao, pinfu (simplified), yakuhai (dragons/winds) |
| **Dora** | ⚠️ Partial | Indicator + bonus tile explained in UI; dora tiles counted in han at win; no kan-driven dora reveal |
| **Scoring** | ⚠️ Partial | Simplified han/fu/points table for 2p; not full San Hako dummy-player math |
| **AI** | ⚠️ Partial | Discard heuristics + difficulty noise; occasional ron; no chi/pon/kan/riichi |
| **Coaching** | ✅ Done (iter. 1) | Plain-language shanten, tenpai, riichi, tsumo, ron, yaku, han; tile images; step hints |
| **Han display** | ✅ Done | **Han bar** — live estimate (secured riichi, tenpai guidance, full total when win available) |
| **Table center UI** | ✅ Done | **TableInfo** — dora indicator → bonus tile; riichi pot explanation |
| **Score header** | ✅ Done | `Round East · You: 30,930 (+5,930) · AI: 19,070 (−5,930)` + learning-mode hint |
| **Tile tooltips** | ✅ Done | Viewport-safe fixed tooltips when learning mode ON |
| **Drawn tile highlight** | ✅ Done | Gold border on latest draw during player discard phase |
| **Learning mode toggle** | ✅ Done | Mid-hand; persists via settings store |
| **UI language** | ✅ Done | EN / JA / bilingual action bar; inline vs stacked layout |
| **Continue game** | ✅ Done | `localStorage` save with **schema normalization** for older saves |
| **Stats** | ⚠️ Partial | Hands played, W/L/D, win rate (basic); no yaku chart or difficulty history |
| **Export / import** | ✅ Done | JSON backup of settings, stats, saved game |
| **Auto difficulty** | ❌ Not yet | Setting value `auto` exists; resolves to Intermediate in code |
| **Pause menu** | ❌ Not yet | Home icon only; no in-game pause sheet |
| **Post-hand teaching** | ⚠️ Partial | Score/yaku summary string; no structured “what you missed” panel |
| **Event-triggered tips** | ❌ Not yet | No `FIRST_RIICHI` banners etc. |
| **PWA + GitHub Pages** | ✅ Done | `vite-plugin-pwa`, `.github/workflows/deploy.yml` |
| **Tests** | ⚠️ Partial | Vitest: tile engine tests; yaku/scoring coverage minimal |

#### 5.7.2 Coaching engine — shipped behavior (v0.1.0)

Replaces the aspirational copy in §5.4.2–5.4.4 for the current release:

| Situation | Coaching behavior |
|-----------|-------------------|
| **Building hand** | Plain-language shanten headline + goal; suggested discard with **tile image**; “Why” rationale |
| **Tenpai (shanten 0)** | Step 1: click suggested discard; Step 2: Riichi or discard; explains riichi tradeoff |
| **Riichi declared** | Explains hand continues until win/draw; sideways discard hint; post-riichi discard/tsumo guidance |
| **Can tsumo** | Shows **winning drawn tile** (image + highlight in hand); Tsumo glossary; **yaku + han breakdown** |
| **Can ron** | Shows AI’s completing discard tile; Ron glossary; yaku + han breakdown |
| **Yaku / han glossary** | Collapsible **“What are yaku and han?”** with full-sentence definitions (not jargon-first) |
| **Tile hover** | Name, category, Japanese label (learning mode ON) |

**Source files:** `src/coach/`, `src/components/CoachingPanel.tsx`, `src/engine/hanSnapshot.ts`

#### 5.7.3 Game table UI — shipped layout (v0.1.0)

In addition to §6.2.2 wireframe:

1. **Header** — Round wind; **You / AI scores** with comma formatting and **± delta from 25,000**; wall count; learning toggle; home link  
2. **Han bar** (below header, active hand) — “Your han (翻)” with total when win is available, or secured/pending guidance  
3. **Riichi banner** (when applicable) — Red status strip explaining hand continues until win  
4. **Table center** — `TableInfo` cards for dora and riichi pot (not bare “Dora” label)  
5. **Coaching panel** — Right column (desktop) / below hand (mobile)  
6. **Action bar** — Ron, Tsumo, Riichi, Pass, Chi, Pon, Kan (calls disabled)

#### 5.7.4 Known gaps vs San Hako PRD

Prioritize these for **v0.2.0**:

1. Chi / pon / kan calls and open melds  
2. Full yaku table (Appendix A) + test coverage  
3. Accurate 2-player San Hako scoring and honba flow  
4. Auto difficulty (§5.2.2)  
5. Post-hand coaching summary (§5.4.5)  
6. Pause menu, action log, keyboard controls (§6.3)  
7. Japanese coaching strings (optional v1.2)

---

## 6. UX and information architecture

### 6.1 Screen map

```mermaid
flowchart TD
  Home[Home] --> NewGame[New Game Setup]
  Home --> Continue[Continue Game]
  Home --> Stats[Stats]
  Home --> Settings[Settings]
  Home --> Help[Help and Rules]
  NewGame --> Game[Game Table]
  Continue --> Game
  Game --> Pause[Pause Menu]
  Pause --> Settings
  Pause --> Home
  Stats --> Home
  Settings --> Home
  Help --> Home
```

### 6.2 Screen specifications

#### 6.2.1 Home

- **New Game** — Starts immediately with settings from Settings page (red fives, difficulty, learning mode default)
- **Continue** — Resume saved in-progress match (if valid playable state exists after hydration)
- **Stats** — Summary metrics
- **Settings** — Full preferences + export/import
- **Help** — Rules summary + glossary
- **Install PWA** prompt (when eligible) — *via vite-plugin-pwa; no custom home prompt yet*

#### 6.2.2 Game table

**Layout (desktop) — as implemented in v0.1.0:**

```
┌─────────────────────────────────────────────────────────┐
│  Round · You: 25,000 · AI: 25,000  [Learning] [Home]    │
│  (learning mode: score hint line)                        │
├─────────────────────────────────────────────────────────┤
│  YOUR HAN (翻) — e.g. "2 han" or "at least 1 (riichi)"  │
├─────────────────────────────────────────────────────────┤
│  [Riichi banner when active]                             │
├─────────────────────────────────────────────────────────┤
│              AI concealed hand + discard river           │
├─────────────────────────────────────────────────────────┤
│  TableInfo: Dora indicator → bonus tile                  │
│             Riichi pot (when sticks > 0)                 │
├──────────────────────────┬──────────────────────────────┤
│  Player discard river    │  COACHING PANEL (if ON)      │
│  Player hand (highlight  │  - Headline + goal           │
│   drawn tile in gold)    │  - Tile suggestion + steps  │
│  [Discard selected]      │  - Yaku/han glossary         │
└──────────────────────────┴──────────────────────────────┘
│  [Ron / Tsumo / Riichi / Pass / Chi* / Pon* / Kan*]     │
│  *Chi, Pon, Kan disabled in v0.1.0                       │
└─────────────────────────────────────────────────────────┘
```

**Layout (mobile):** Coaching panel below hand; TableInfo cards stack; bilingual buttons use stacked layout on narrow screens.

#### 6.2.3 Pause menu

> **v0.1.0:** Not implemented. Player uses **Home** icon in game header (match state persisted via Continue).

- Resume, Settings (subset), Quit to Home (confirm if match in progress)
- Current difficulty and learning state displayed

#### 6.2.4 Stats

> **v0.1.0:** Basic metrics only (hands played, wins, losses, draws, win rate).

| Metric | Display | v0.1.0 |
|--------|---------|--------|
| Hands played | Total count | ✅ |
| Win / loss / draw | Counts + percentages | ✅ |
| Win rate | Last 20 / all time | ✅ (all time) |
| Yaku frequency | Bar chart top 10 | ❌ |
| Difficulty history | Timeline of manual/auto tier | ❌ |
| Best hand | Highest point hand summary | ❌ |
| Learning mode usage | % hands with coaching on | ❌ |

#### 6.2.5 Settings

| Setting | Type | Default |
|---------|------|---------|
| UI language | Select | Bilingual |
| Bilingual layout | Select | Inline (Stacked on small screens) |
| Difficulty | Select | Auto |
| Learning mode default | Toggle | On |
| Red fives | Toggle | On |
| Tile theme | Select | Regular (FluffyStuff) |
| AI speed | Select | Normal |
| Sound effects | Toggle | Off (MVP) |
| Match length | Select | East round |
| Export data | Button | — |
| Import data | File picker | — |
| Reset all data | Button (confirm) | — |

#### 6.2.6 Help and rules

- San Hako summary (player-facing)
- Interactive glossary (riichi, furiten, dora, shanten, etc.)
- Link to external Riichi Wiki

### 6.3 Accessibility

| Requirement | Implementation | v0.1.0 |
|-------------|----------------|--------|
| Keyboard play | Arrow keys select tile; Enter discard; number keys for calls | ❌ |
| Focus indicators | Visible focus ring on interactive tiles | ⚠️ Tile focus ring when tooltips enabled |
| Color contrast | WCAG AA minimum for text and UI | ⚠️ Not audited |
| Scalable tiles | Tile size scales with viewport; min 44×44px touch targets | ✅ |
| Screen reader | Tile names announced; coaching text in live region | ⚠️ `aria-live` on coaching panel |
| Reduced motion | Respect `prefers-reduced-motion`; disable tile animations | ❌ |

### 6.4 Wireframe notes (Appendix C)

Detailed ASCII wireframes for mobile and desktop are in [Appendix C](#appendix-c--wireframe-descriptions).

---

## 7. Technical requirements

### 7.1 Stack

| Layer | Technology | Version target |
|-------|------------|----------------|
| UI framework | React | 19.x |
| Language | TypeScript | 5.x (strict mode) |
| Build tool | Vite | 6.x |
| Routing | React Router (`HashRouter`) | 7.x |
| State management | Zustand | 5.x |
| PWA | vite-plugin-pwa | latest |
| Unit tests | Vitest | latest |
| Linting | ESLint + typescript-eslint | latest |
| Formatting | Prettier | optional |

**Rationale for HashRouter:** GitHub Pages serves static files without server-side fallback. Hash-based routing (`/#/game`) avoids 404 on refresh without a custom `404.html` redirect hack.

**Rationale for CSS Modules:** Zero extra build config on GitHub Pages; scoped styles without Tailwind pipeline.

### 7.2 Internationalization (i18n)

| Aspect | Approach |
|--------|----------|
| Library | Lightweight custom hook or `react-i18next` with static JSON bundles |
| Bundles | `src/i18n/en.json`, `src/i18n/ja.json` — no runtime fetch (offline/PWA friendly) |
| Keys | Namespaced: `actions.chi`, `actions.ron`, `winds.east`, `yaku.pinfu` |
| Bilingual rendering | `<Label key="actions.ron" mode={uiLanguage} layout={bilingualLayout} />` composes EN + JA from both bundles |
| Coaching copy | English strings in `coach/` templates; `{term:riichi}` placeholders inject bilingual term spans |
| Tests | Snapshot tests for all three modes on action bar component |

**Label component contract:**

```typescript
type UiLanguage = 'english' | 'japanese' | 'bilingual';
type BilingualLayout = 'inline' | 'stacked';

interface LocalizedLabel {
  english: string;
  japanese: string;
  romaji?: string;   // glossary / tooltips
}
```

No full app localization beyond English + Japanese in v1.

### 7.3 Project structure (as built in v0.1.0)

```
MahjongLearner/
├── public/tiles/           # FluffyStuff SVG (regular/, black/)
├── src/
│   ├── engine/             # tiles, shanten, yaku, score, game, dora, hanSnapshot, rng
│   ├── coach/              # getCoachHint, terminology (plain-language coaching)
│   ├── ai/                 # pickAiDiscard, difficulty noise
│   ├── store/              # Zustand persist: settings, game, stats; gamePersistence.ts
│   ├── components/         # Tile, ActionBar, CoachingPanel, HanBar, TableInfo, LocalizedLabel
│   ├── pages/              # Home, Game, Settings, Stats, Help
│   ├── hooks/              # useTileTooltip
│   ├── i18n/               # en.json, ja.json, labels.ts
│   ├── App.tsx
│   └── main.tsx
├── tests/engine/           # Vitest (tiles.test.ts)
├── .github/workflows/deploy.yml
├── vite.config.ts          # base path, vite-plugin-pwa
├── PRD.md
└── package.json
```

*Planned files from earlier PRD drafts (`sanhako.ts`, `hand.ts`, coach JSON templates) were consolidated into `game.ts` and TypeScript coaching modules.*

### 7.4 Rules engine requirements

| ID | Requirement |
|----|-------------|
| ENG-1 | Pure TypeScript; no DOM/React imports |
| ENG-2 | Deterministic given seed |
| ENG-3 | 100% unit test coverage on scoring and shanten |
| ENG-4 | Validates all legal actions before UI enables buttons |
| ENG-5 | Exposes game state snapshot for coach and AI |
| ENG-6 | Implements San Hako 2p rules including dummy scoring |

**Core types (sketch):**

```typescript
type Suit = 'm' | 'p' | 's';
type Honor = 'E' | 'S' | 'W' | 'N' | 'P' | 'F' | 'C'; // East South West North Pei Fa Chun
type Tile = /* encoded tile id 0–135 or semantic struct */;

interface GameState {
  seed: string;
  roundWind: 'E' | 'S';
  seatWind: [PlayerWind, PlayerWind];
  hands: [Tile[], Tile[]];
  discards: [Tile[], Tile[]];
  melds: [Meld[], Meld[]];
  doraIndicators: Tile[];
  riichi: [boolean, boolean];
  scores: [number, number];
  honba: number;
  riichiSticks: number;
  wallRemaining: number;
  phase: 'draw' | 'discard' | 'call' | 'win' | 'draw_game';
  currentPlayer: 0 | 1;
}
```

### 7.5 Performance

| Metric | Target |
|--------|--------|
| First contentful paint | < 2s on 3G |
| Time to interactive | < 4s on 3G |
| AI move computation | < 100ms |
| Coach hint generation | < 50ms |
| Bundle size (gzip) | < 500 KB excluding tile images |

Tile images lazy-loaded; SVG preferred for scaling.

### 7.6 Browser support

| Browser | Minimum version |
|---------|-----------------|
| Chrome / Edge | Last 2 versions |
| Firefox | Last 2 versions |
| Safari (iOS/macOS) | Last 2 versions |
| Samsung Internet | Last version |

---

## 8. Data model and persistence

### 8.1 Storage mechanism

All user data stored in **`localStorage`** under namespaced keys. No cookies; no server.

**Key prefix:** `mahjong-learner:`

### 8.2 Schema version

Current schema version: **`1`**

Every persisted blob includes:

```json
{
  "schemaVersion": 1,
  "exportedAt": "2025-06-25T12:00:00.000Z",
  "appVersion": "0.1.0"
}
```

Import rejects unknown future versions with clear error; supports migration functions for version upgrades.

### 8.3 Settings object

```typescript
interface UserSettings {
  schemaVersion: 1;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'auto';
  autoDifficultyEnabled: boolean;
  learningModeDefault: boolean;
  learningModeLastUsed: boolean;
  redFivesEnabled: boolean;
  tileTheme: 'regular' | 'black';
  aiSpeed: 'instant' | 'normal' | 'slow';
  matchLength: 'east' | 'east-south';
  soundEnabled: boolean;
  uiLanguage: 'english' | 'japanese' | 'bilingual';
  bilingualLayout: 'inline' | 'stacked';
}
```

**Storage key:** `mahjong-learner:settings`

**v0.1.0 note:** Persisted object matches the interface above except `autoDifficultyEnabled` and `learningModeLastUsed` are not separate fields — `learningModeActive` is toggled in-session; `difficulty: 'auto'` falls back to Intermediate in game code.

### 8.4 Stats object

```typescript
interface UserStats {
  schemaVersion: 1;
  handsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRateLast20: number;
  recentResults: ('win' | 'loss' | 'draw')[];  // max 20
  consecutiveWins: number;
  consecutiveLosses: number;
  yakuCounts: Record<string, number>;
  highestHand: { han: number; fu: number; points: number; yaku: string[] } | null;
  difficultyHistory: { tier: string; at: string; trigger: 'manual' | 'auto' }[];
  autoResolvedTier: 'beginner' | 'intermediate' | 'advanced';
  coachingOverrides: number;      // times player ignored top suggestion
  coachingAccepted: number;
  handsWithLearningOn: number;
}
```

**Storage key:** `mahjong-learner:stats`

**v0.1.0 note:** Only `handsPlayed`, `wins`, `losses`, `draws`, and `recentResults` (max 20) are persisted. Extended fields in the interface above are **planned** for v0.2.0.

### 8.5 Progress object

```typescript
interface UserProgress {
  schemaVersion: 1;
  tutorialStepsCompleted: string[];
  glossaryTermsViewed: string[];
  eventTipsSeen: string[];        // e.g. "FIRST_RIICHI"
}
```

**Storage key:** `mahjong-learner:progress`

**v0.1.0:** Not implemented — no progress store yet.

### 8.6 In-progress game

```typescript
interface SavedGame {
  schemaVersion: 1;
  savedAt: string;
  gameState: GameState;           // serialized engine state
}
```

**Storage key:** `mahjong-learner:save`

**v0.1.0 implemented:**

- Auto-save on every state change via Zustand `persist`
- **Continue** on Home only when `isPlayableGameState()` passes
- **`normalizeGameState()`** in `src/store/gamePersistence.ts` — upgrades saves missing fields (e.g. `riichiDiscardIndex`) and rejects corrupt hands
- **`_hasHydrated` flag** — Game page waits for localStorage rehydration before rendering or starting a new game
- Game page auto-starts new hand if saved state is invalid after normalization

Offline resume: works when PWA has cached assets; no separate offline strategy beyond localStorage + service worker shell.

### 8.7 Export / import

#### Export

- **Trigger:** Settings → "Export backup"
- **Format:** Single JSON file
- **Filename:** `mahjong-learner-backup-YYYY-MM-DD.json`
- **Contents:**

```json
{
  "schemaVersion": 1,
  "exportedAt": "2025-06-25T12:00:00.000Z",
  "appVersion": "0.1.0",
  "settings": { },
  "stats": { },
  "progress": { },
  "savedGame": null
}
```

#### Import

- **Trigger:** Settings → "Import backup" (file picker)
- **Validation:** JSON parse → schema version check → type validation
- **Conflict resolution dialog:**
  - **Replace all** — Overwrite local data
  - **Merge stats** — Take max counts, union progress arrays; settings from import
  - **Cancel**
- **Success toast** with summary ("Imported 142 hands of stats")

#### Security

- No secrets or PII in export files
- Safe to share between browsers/devices
- Import does not execute code — data only

---

## 9. PWA and deployment

### 9.1 PWA requirements

| Requirement | Detail |
|-------------|--------|
| Manifest | `name`, `short_name`, `description`, `start_url`, `display: standalone`, theme/background colors |
| Icons | 192×192 and 512×512 PNG; maskable variant |
| Service worker | `vite-plugin-pwa` with `registerType: 'autoUpdate'` |
| Offline | Cache static assets (JS, CSS, tiles, fonts) on install |
| Update UX | Toast when new version available: "Update" reloads |
| Install prompt | Custom banner on Home after engagement (2+ visits or 1 completed hand) |

**Offline scope (MVP):** App shell + tile assets cached on first visit; **in-progress game resumes from localStorage** when offline after initial load.

**Offline scope (v1.2):** Dedicated offline-first save/sync polish; tutorial assets bundled.

### 9.2 vite.config.ts (deployment)

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/MahjongLearner/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Mahjong Learner',
        short_name: 'Mahjong',
        description: 'Learn Japanese Riichi Mahjong through play',
        theme_color: '#1a472a',
        background_color: '#0f2818',
        display: 'standalone',
        icons: [/* 192, 512 */],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
});
```

Use environment variable `VITE_BASE_PATH` if repository is renamed.

### 9.3 GitHub Pages deployment

#### Option A — GitHub Actions (recommended)

`.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

#### Repository settings

- **Source:** GitHub Actions
- **URL:** `https://<user>.github.io/MahjongLearner/`

#### Local deploy (alternative)

```bash
npm run build
npx gh-pages -d dist
```

### 9.4 Testing PWA locally

```bash
npm run build
npm run preview
```

Service workers register in production build only; use preview to verify install flow.

---

## 10. Assets and licensing

### 10.1 Primary tile graphics

**Recommended:** [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)

| Attribute | Detail |
|-----------|--------|
| Format | SVG and PNG |
| Variants | Regular (default) and black |
| License | [CC0 1.0 Public Domain](https://creativecommons.org/publicdomain/zero/1.0/) |
| Attribution | Not required; credit appreciated in app Credits screen |

**Alternative with React components:** [SakaiTaka23/riichi-mahjong-tiles](https://github.com/SakaiTaka23/riichi-mahjong-tiles) — fork with SVGR-generated React SVG components; same CC0 tile art.

**Implementation note:** Copy required SVG/PNG into `public/tiles/` at build setup; do not hotlink to GitHub raw URLs (offline/PWA requirement).

### 10.2 UI icons

**[Lucide React](https://lucide.dev/)** — ISC License

Used for: settings, pause, help, export, learning toggle, difficulty indicator.

### 10.3 Table and background

| Asset | Source | License |
|-------|--------|---------|
| Table felt texture | CSS gradient fallback (MVP) | N/A |
| Wood border | Optional CC0 texture from [OpenGameArt](https://opengameart.org/) | Verify per asset |
| PWA icons | Generated via `@vite-pwa/assets-generator` from tile motif | Project-owned |

### 10.4 Credits screen (in-app)

Required entries:

- Riichi mahjong tile graphics — FluffyStuff (CC0)
- Icons — Lucide (ISC)
- Rules reference — San Hako Mahjong by MansterSoft; Riichi Wiki contributors

### 10.5 Sound (v1.2)

Use royalty-free SFX (e.g. Kenney.nl CC0 packs) for discard, call, win, riichi.

---

## 11. Roadmap

### 11.1 Phase overview

| Phase | Version | Focus | Key deliverables | Status |
|-------|---------|-------|------------------|--------|
| **MVP** | 0.1.0 | Playable core | Engine, 1v1 AI, learning toggle, coaching v1, UI language, tiles, localStorage, PWA, GitHub Pages | **Shipped** — see §5.7 |
| **v0.2.0** | 0.2.0 | Rules + teaching | Chi/pon/kan, fuller yaku/scoring, auto difficulty, richer stats, post-hand summaries | Planned |
| **v1.2** | 0.3.0 | Polish | Tutorial campaign, Quick Match mode, sound, event-triggered tips, pause menu | Planned |
| **Future** | 1.x | Expansion | 4-player, yakuman, replays, Japanese coaching strings | Planned |

*Previous roadmap label “v1.1” merged into v0.2.0 above to match semver in `package.json`.*

### 11.2 MVP acceptance criteria (v0.1.0)

- [x] User can complete a full hand against AI (draw, discard, riichi, ron, tsumo, next hand)
- [ ] All v1 yaku score correctly in test suite *(partial yaku only; minimal tests)*
- [x] Learning mode toggle works mid-hand
- [x] Coach shows suggested discard with rationale every turn (learning on)
- [x] Three manual AI difficulties behave observably different *(Beginner/Intermediate/Advanced; Auto → Intermediate)*
- [x] Settings persist across refresh
- [x] PWA installable; app loads from GitHub Pages URL
- [x] Tile graphics use Japanese Riichi FluffyStuff set
- [x] UI language switches between English, Japanese, and bilingual on action buttons without reload
- [x] Continue game restores in-progress hand *(with save normalization)*
- [x] Han estimate visible during play *(Han bar)*
- [x] Dora and riichi pot explained on table *(TableInfo)*

**Not required for 0.1.0 sign-off but tracked in §5.7:** chi/pon/kan, full San Hako scoring, auto difficulty, post-hand teaching panel.

### 11.3 Risks and mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| San Hako rules complexity overwhelms beginners | High | Learning mode defaults ON; progressive event tips |
| Coaching suggestions incorrect | Medium | Rule-based engine shared with AI; user feedback loop; tests |
| GitHub Pages base path break on rename | Low | Env-driven `VITE_BASE_PATH` |
| Large tile assets slow first load | Medium | SVG + lazy load; service worker cache |
| 2p scoring bugs vs dummy player | High | Extensive unit tests; cross-check with San Hako examples |
| Bilingual buttons cramped on mobile | Medium | Stacked layout default on narrow viewports; abbreviate where needed |

---

## 12. Appendix

### Appendix A — v1 yaku list

| Yaku | Han | Notes |
|------|-----|-------|
| Riichi | 1 | Open riichi declaration |
| Ippatsu | 1 | Win within one turn after riichi before interruption |
| Menzenchin tsumo | 1 | Closed self-draw |
| Tanyao | 1 | All simples (2–8) |
| Pinfu | 1 | All chii + pair; closed; non-yakuhai pair; ryanmen wait |
| Iipeikou | 1 | One identical chii twice; closed |
| Yakuhai | 1 each | Round wind, seat wind, dragon pon |
| Sanshoku doujun | 2 | Same chii sequence in all three suits |
| Ittsu | 2 | 1-9 sequence in one suit |
| Chanta | 2 | All sets contain terminals/honors |
| Sanshoku doukou | 2 | Same triplet in all three suits |
| Toitoi | 2 | All triplets |
| Sanankou | 2 | Three closed triplets |
| Shousangen | 2 | Two dragon triplets + chii pair of third |
| Honitsu | 3 | One suit + honors |
| Junchan | 3 | All sets contain terminals (no honor-only sets) |
| Ryanpeikou | 3 | Two pairs of identical chii; closed |
| Chinitsu | 6 | One suit only |
| Chiitoitsu | 2 | Seven pairs |
| Kokushi musou | Yakuman | Thirteen orphans (optional v1.1) |

*Implementation prioritizes 1-han yaku first; add higher han incrementally.*

### Appendix B — Glossary (in-app subset)

| Term | Short definition |
|------|------------------|
| **Riichi** | Declare ready hand; pay 1000; lock hand; riichi counts as yaku |
| **Yaku** | Extra rule your hand must meet to win (e.g. riichi, all simples, self-draw) |
| **Han (翻)** | Scoring unit from yaku and dora; need ≥1 han to win |
| **Dora** | Bonus tile indicator; matching tiles add han |
| **Furiten** | Cannot win by ron due to own discard or passed win |
| **Tenpai** | One tile away from winning |
| **Shanten** | Number of tiles away from tenpai (-1 = winning) |
| **Ron** | Win on opponent's discard |
| **Tsumo** | Win on self-draw |
| **Kan** | Four-of-a-kind meld; adds dora indicator |
| **Pon** | Triplet from discard |
| **Chii** | Sequence from left player's discard |
| **Ryuukyoku** | Draw; exhaustive wall or noten |
| **Honba** | Repeat counter; adds 300 to winner |
| **Hanchan** | Half-game (East round or East+South) |

### Appendix C — Wireframe descriptions

#### Desktop game screen (learning ON)

- **Header:** Round wind; **You / AI scores** with ± from 25,000; wall count; learning toggle; home
- **Han bar:** Live han estimate and breakdown
- **Riichi banner (when active):** Explains hand continues until win
- **Opponent area (~30%):** Face-down hand; discard river
- **Center:** TableInfo cards (dora indicator → bonus tile; riichi pot)
- **Player area (~30%):** Discard river; hand with drawn-tile highlight; discard button
- **Coaching panel (right ~25%):** Headline, tile suggestion, steps, yaku/han glossary
- **Action bar (bottom):** Ron, Tsumo, Riichi, Pass; Chi/Pon/Kan disabled in v0.1.0

#### Mobile game screen

- Opponent area compressed to discards + melds only
- Player hand fixed bottom; thumb-reachable
- Coaching: bottom sheet (40% height); drag handle
- Floating learning toggle FAB top-right

#### Home screen

- Hero: "Learn Riichi Mahjong by playing"
- Primary CTA: "New Game"
- Secondary: Continue (disabled if no save)
- Grid: Stats | Settings | Help
- Footer: version; GitHub link

### Appendix D — Auto difficulty algorithm (pseudocode)

```
function resolveAutoTier(stats: UserStats): Tier {
  if (stats.handsPlayed < 10) return 'beginner'

  const winRate = stats.winRateLast20
  const current = stats.autoResolvedTier

  if (current === 'beginner' && winRate >= 0.35 && stats.consecutiveWins >= 0) {
    if (promotionCounter('beginner→intermediate') >= 3) return 'intermediate'
  }
  if (current === 'intermediate' && winRate >= 0.50) {
    if (promotionCounter('intermediate→advanced') >= 3) return 'advanced'
  }
  if (current === 'advanced' && winRate < 0.40) {
    if (demotionCounter('advanced→intermediate') >= 5) return 'intermediate'
  }
  if (current === 'intermediate' && winRate < 0.25) {
    if (demotionCounter('intermediate→beginner') >= 5) return 'beginner'
  }

  // Coaching override: if player ignores advice but wins > 40%, bump one tier
  const overrideRate = stats.coachingOverrides / max(stats.handsWithLearningOn, 1)
  if (overrideRate > 0.5 && winRate > 0.40) {
    return bumpTier(current, +1)
  }

  return current
}
```

Promotion/demotion counters stored in stats; reset on tier change.

### Appendix E — Success metrics

| Metric | Target (90 days post-launch) | Measurement |
|--------|------------------------------|-------------|
| First win within 10 hands | ≥ 60% of new users | Stats: wins + handsPlayed |
| D7 retention | ≥ 20% | localStorage firstVisit vs return |
| Learning mode usage | ≥ 70% of first 5 hands | handsWithLearningOn |
| Export/import usage | ≥ 5% of active users | Settings event (optional analytics-free counter) |
| PWA install rate | ≥ 10% on mobile | beforeinstallprompt acceptance (if tracked locally) |

*All metrics computable locally without external analytics for privacy.*

### Appendix F — UI label translations

Standard labels for action buttons and common UI. Implementations must use these strings unless noted.

#### Action buttons

| Key | English | Japanese | Romaji | Notes |
|-----|---------|----------|--------|-------|
| `actions.chi` | Chi | チー | chī | Open sequence call |
| `actions.pon` | Pon | ポン | pon | Open triplet call |
| `actions.kan` | Kan | カン | kan | Quad meld |
| `actions.riichi` | Riichi | リーチ | rīchi | Ready declaration |
| `actions.ron` | Ron | ロン | ron | Win on discard |
| `actions.tsumo` | Tsumo | ツモ | tsumo | Win on draw |
| `actions.pass` | Pass | 見送り | miōkuri | Skip call / continue |

#### Winds and rounds

| Key | English | Japanese |
|-----|---------|----------|
| `winds.east` | East | 東 |
| `winds.south` | South | 南 |
| `winds.west` | West | 西 |
| `winds.north` | North | 北 |
| `round.east` | East round | 東場 |
| `round.south` | South round | 南場 |

#### Common game terms (glossary / chips)

| English | Japanese | Romaji |
|---------|----------|--------|
| Dora | ドラ | dora |
| Furiten | フリテン | furiten |
| Tenpai | テンパイ | tenpai |
| Yaku | 役 | yaku |
| Han | 飜 | han |
| Fu | 符 | fu |
| Draw | 流局 | ryūkyoku |
| Reach stick | リーチ棒 | rīchibō |

#### Bilingual rendering rules

1. **Inline:** `{english} ({japanese})` — e.g. `Pon (ポン)`
2. **Stacked:** English on first line, Japanese on second (smaller type, 85% size)
3. **Japanese-only mode:** Japanese only on buttons; tooltips may show English when learning mode ON
4. **Do not translate** tile identifiers in logs (keep `5m`, `E`, `Red` notation)

---

## Document history

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-06-25 | — | Initial PRD |
| 1.1 | 2025-06-25 | — | UI language options (EN/JA/bilingual) for buttons and terminology |
| 1.2 | 2025-06-25 | — | **Implementation alignment for MVP 0.1.0:** §5.7 status tables; coaching/han/dora/riichi UX; TableInfo + HanBar; score header; save normalization; updated wireframes, persistence notes, acceptance criteria, and roadmap |

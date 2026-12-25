# Codebase Refactoring Plan

Goal: Eliminate remaining SoC/DRY violations and improve code maintainability.

Priority: P1 = critical quick wins, P2 = important refactors, P3 = polish.

---

## Category A: Quick Wins (P1)

| # | Action | Effort | Est. Lines Removed | Status |
|---|--------|--------|--------------------|--------|
| A4 | Extract mainMenuScreen inline HTML dialogs (3 overlays, ~60 lines) to template files | M | -60 | done |
| A5 | Extract app.js loading screen + error screen HTML/CSS to templates | M | -88 | done |
| A6 | Extract screenManager.js global styles (79 lines) to CSS file | S | -79 | done |
| A7 | Use `addEventListenerSafe` in mainMenuScreen for dynamically created overlays | S | - | done |
| | **Total Category A remaining** | | **0 lines** | |

## Category B: Combat Logic Extraction (P2)

| # | Action | Effort | Est. Lines Removed | Status |
|---|--------|--------|--------------------|--------|
| B1 | Extract `applySpellEffect()` to SpellResolverComponent (hybrid: shared chain-lightning/AOE/random helpers + per-screen callbacks) | L | ~120 | done |
| B2 | Extract `castSpell()` to GameplayScreenBase (~70/60 lines) | M | ~50 | done |
| B3 | Extract `handleCardClick()` / `handleEnemyClick()` to base class (~35/46 lines) | M | ~30 | done |
| B4 | Extract `endTurn()` / `startNewTurn()` to base class (~40/32 lines) | M | ~30 | done |
| | **Total Category B** | | **~260 lines** | |

## Category C: Unification & Polish (P2-P3)

| # | Action | Effort | Status |
|---|--------|--------|--------|
| C1 | Unify naming: `endTurn`/`endPlayerTurn`, `damageEnemyWithEffects`/`damageEnemy`, `checkGameEnd`/`checkWinCondition` | M | done |
| C2 | Replace `var` with `let`/`const` across older files | M | done (gameScreen.js, arenaAdventureScreen.js) |
| C3 | Extract duplicated constants (30 HP, 10 cap, enemy types, CSS paths) into named constants | S | done (GameConstants: MAX_HEALTH/MAX_MANA/ENEMY_DAMAGE_CAP in gameScreen + arena) |
| C4 | Add null guards on `querySelector` calls in critical paths | M | done (combat spell-effect paths in gameScreen + arena) |

## Category D: Architectural (P3 - needs discussion)

| # | Action | Effort | Status |
|---|--------|--------|--------|
| D1 | Adopt ES6 modules - replace `window.*` exports with `export`/`import` | XL | deferred (user decision) |

---

## Card Display Unification (UI Phase)

Goal: one source of truth for game card display (CSS and JS class names) across all screens.

### Phase 1 - Canonical card component (DONE 2026-12-25)
- [x] `screens/components/spell-card/spellCardComponent.css`: single canonical card stylesheet. Deduplicated rarity borders (card + mulligan-card), added `.card.selected`, `.card.casting` + `cardCast`, `.card.unplayable`, `.card.card-compact-hover` (CSS variables), and shared 1200px + 768px responsive breakpoints. Removed dead `.mulligan-replacing` rule.
- [x] `screens/components/spell-card/spellCardComponent.js`: added `options.unplayable` to centralize state classes.
- [x] `screens/components/player-hand/playerHandComponent.js`: uses `unplayable` factory option instead of inline `style.opacity` / `style.cursor`.
- [x] `screens/arena/arenaAdventureScreen.css`: removed duplicated card CSS (base sizing, hover, selected, rarities, unplayable selector, casting keyframes, responsive card overrides).
- [x] `screens/deckbuilder/deckBuilderScreen.css`, `screens/arena/arenaBuilderScreen.css`, `screens/shared/gameCommon.css`: removed per-screen card hover overrides. Deck builder grid tracks aligned to card breakpoints (120px / 100px).
- [x] `screens/deckBuilderScreen.js`, `screens/arena/arenaBuilderScreen.js`: pass `card-compact-hover` via `extraClasses`.
- [x] `screens/gameplayBase.js`: upgrade choice card uses `extraClasses: ['choice-card-preview']` (no inline style, no post-creation class add).

### Phase 2 - Visual verification (DONE 2026-12-25)
- [x] Automated headless Chrome (CDP) check at 1440x900, 1100x850, 700x850: 51/51 assertions passed, 0 runtime/console errors.
- [x] Game hand, arena adventure hand, mulligan (game + arena), deck builder grid, arena builder choices, add-card and upgrade choices all use the same base card style from `spellCardComponent.css`.
- [x] Breakpoints verified: cards are 140x200 (>1200px), 120x170 (<=1200px), 100x140 (<=768px) in all card contexts including mulligan.
- [x] States verified: hover lift (-40px scale 1.25 in hand, compact -8px scale 1.08 in grid/choices), selected (gold border, -15px lift), casting (`cardCast` animation), unplayable (opacity 0.5, grayscale, not-allowed cursor, no inline styles), disabled and locked (opacity 0.5, pointer-events none).
- [x] Screenshots saved in temp test folder: `C:\Users\graph\AppData\Local\Temp\opencode\spellcraft_test\` (report in `report.json`).

### Phase 3 - Remaining duplication audit (DONE 2026-12-25)
- [x] Dead CSS in `screens/deckbuilder/deckBuilderScreen.css`: removed `.card-detail-modal`, `.modal-*`, `.card-preview`, `.card-details`, `.card-description`, `.modal-btn`, and the 768px `.modal-content` rule.
- [x] `screens/gameScreen.js` and `screens/arena/arenaAdventureScreen.js`: shared component setup now goes through `GameplayScreenBase.createSharedComponents()` with `getHeaderMode()`, `getGameOverOptions()`, and `getEnemyBoardSelector()` hooks; removed duplicated manual construction.
- [x] Inline HTML strings: `mulliganComponent._render()` builds its shell via DOM APIs; deck builder and arena builder card lists clone `<template>` elements and fill text with `textContent`. Also scoped deck builder header selector rules to `.deck-builder` to stop them leaking into arena builder.
- [x] Shared visual shells: added `screens/shared/screenCommon.css` with `.screen-shell`, `.screen-shell-dark`, `.screen-shell-blue`, `.screen-shell-header`, `.screen-shell-title`, `.screen-shell-stats`, and `.back-button`. Applied to achievements, quests, shop, arena builder, and arena adventure; removed duplicated CSS. Loaded via `templateLoader.loadCSS()` before screen-specific CSS.
- [x] Shared button variants: added `.sc-btn` base with `.sc-btn-dark`, `.sc-btn-primary`, `.sc-btn-danger`, `.sc-btn-cancel`, and `:disabled` state in `screenCommon.css` (`.sc-btn` prefix avoids collision with existing game UI `.ui-btn`). Applied to main menu buttons/audio buttons, main menu dialogs, class select footer, and arena builder buttons; removed duplicated rules.
- [x] Verification: `node --check` passes for all changed JS. Headless Chrome/CDP Phase 3 check: 30/30 assertions passed, 0 runtime/console errors (screenshots and `report_p3.json` in `C:\Users\graph\AppData\Local\Temp\opencode\spellcraft_test\`).

---

## Post-Phase 3 Audit Remediation

Scope validated by user: implement P1, then P2, then P3. Task tracking can be resumed from here.

### P1 - Correctness and Global CSS Leaks (DONE 2026-12-25)
- [x] Error screen: `app.js showErrorMessage()` now loads `screens/loading/errorScreen.css` via templateLoader, `errorScreen.html` exposes `#app-error-message`, and fallback DOM uses error CSS classes (no inline styles).
- [x] Removed duplicate global `.hidden` rule from `screens/arena/arenaBuilderScreen.css`; `style.css` remains the single source.
- [x] Scoped duplicated generic selectors to their screen roots: arena builder and deck list header/title rules, deck builder and main menu `.stat-label`/`.stat-value`, arena builder and deck builder `.mana-*`/`.section-title`/`.mana-curve-section`, deck builder `.deck-info` and `gameCommon` `.deck-info` (`game-screen`/`arena-adventure`), arena adventure `.deck-card-item:hover`/`.deck-empty-message`, achievements detail `.progress-text`.
- [x] Removed dead rules: `.empty-deck-message` and `.deck-card-item` from `deckBuilderScreen.css`; fixed deck list empty message (`hidden` class toggling, no inline style).
- [x] Removed inline `!important` `.hero-stats` hack from `arenaAdventureScreen.js` and forced override from `gameScreen.css`; shared `.hero-stats` rule now applies.
- [x] Verification: `node --check` passes; headless Chrome/CDP P1/P2a test 30/30 assertions, 0 runtime/console errors (`report_p1.json` in temp test folder).

### P2 - Duplication and Maintainability (DONE 2026-12-25)
#### P2a - Shared CSS loading, dedupe and button subparts (DONE 2026-12-25)
- [x] `TemplateLoader.getCSSId(cssPath)` + `loadCSSList(cssPaths)` added. All repeated CSS-loading loops replaced (`app.js`, `screenManager.js`, main menu, class select, shop, achievements, quests, deck builder, deck list, arena builder, gameplay base). Path-based style ids are now consistent; legacy ids like `deck-list-screen-css` and `screens-shared-screenCommon-css` removed.
- [x] Deduplicated keyframes: `screenShake`, `spin`, `fadeIn` now live only in `style.css`.
- [x] Removed duplicate `.damage-number`/`.healing-number`/`.shield-number` and unused damage/healing keyframes from `style.css`; visual effects CSS is the single source.
- [x] Shared button subparts added to `screenCommon.css` as `.sc-btn-icon`, `.sc-btn-text`, `.sc-btn-description`; removed generic `.btn-*` rules from `mainMenuScreen.css`; updated HTML, JS selectors and screen overrides (shop, arena builder, main menu).

#### P2b - Shared runtime helpers and inline-style cleanup (DONE 2026-12-25)
- [x] Extracted SoundManager bootstrap to `SoundManager.getOrCreateGlobalInstance()` and audio preference application to `AudioController.applySavedPreferences()`; updated main menu, game, arena adventure, and class select.
- [x] Centralized storage access through `StateManager` (`KEYS`, `getItem`/`setItem`/`removeItem`, `getBoolean`/`setBoolean`, `getNumber`/`setNumber`) for `bestWave`, `spellsCast`, `soundEnabled`, `musicEnabled`, `historyVisible`, `deckVisible`.
- [x] Replaced inline styles with CSS classes/custom properties: main menu floating particles (`.floating-particle` + CSS variables), shop parchment placeholder modal (`.shop-placeholder-*`), deck builder error message (`.deck-builder .error-message`).
- [x] Verification: `node --check` passes; headless Chrome/CDP test 40/40 assertions, 0 runtime/console errors.

#### P2c - Screen folder normalization (DONE 2026-12-25)
- [x] Moved root screen JS files beside their assets: `screens/mainMenuScreen.js` -> `screens/mainmenu/`, `screens/deckBuilderScreen.js` -> `screens/deckbuilder/`, `screens/gameScreen.js` -> `screens/game/`.
- [x] Created `screens/classselect/` and moved `classSelectScreen.{js,html,css}` there; updated `loadScreenTemplate('screens/classselect', 'classSelectScreen')`.
- [x] Updated `index.html` script paths accordingly.
- [x] Verification: `node --check` passes for moved files; headless Chrome/CDP test 41/41 assertions including class-select load, 0 runtime/console errors.

### P3 - Cleanup and Optional Polish (DONE 2026-12-25)
- [x] Removed leftover test files: `animation_test_playground.html` and untracked `tmp_rovodev_test_deck_loading.html`.
- [x] Cleaned lost-encoding artifacts: removed literal `??` prefix from templateLoader `loadCSSList` warning; verified no literal `??` tokens remain in JS/HTML/CSS.
- [x] Added CSS palette variables in `style.css` (`--sc-gold`, `--sc-sky`, `--sc-danger`, `--sc-success`, `--sc-warning`, `--sc-bg-deep`, `--sc-bg-mid`, `--sc-bg-navy`, `--sc-text-muted`, `--sc-text-soft`) and replaced repeated hex colors across screen CSS.
- [x] Dead code/CSS cleanup: removed unused `ScreenManager.setupGlobalStyles()`; fixed dead deck builder hover selectors to actual `save-deck-btn`, `delete-deck-btn`, `new-deck-btn` classes.
- [x] Accessibility pass: added global `:focus-visible` outline; deck list items, class cards, arena builder choice cards, and deck builder cards expose `role="button"`, `tabindex="0"`, and Enter/Space activation.
- [x] Verification: `node --check` passes for all modified JS; headless Chrome/CDP test 44/44 assertions, 0 runtime/console errors.
- [ ] Optional (deferred): split large gameplay files (`gameScreen.js`, `arenaAdventureScreen.js`, `gameplayBase.js`); current behavior is verified and the split can be scheduled as a separate task.

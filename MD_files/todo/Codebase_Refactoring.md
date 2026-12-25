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

# Codebase Refactoring Plan

Goal: Eliminate remaining SoC/DRY violations and improve code maintainability.

Priority: P1 = critical quick wins, P2 = important refactors, P3 = polish.

---

## Category A: Quick Wins (P1)

| # | Action | Effort | Est. Lines Removed | Status |
|---|--------|--------|--------------------|--------|
| A1 | Call `loadSharedCSS()` + `createSharedComponents()` from both subclasses | S | -80 | done |
| A2 | Remove dead code: `enemyAttackPhase()`, `getExtraCSSFiles()`, `TESTING_MODE`, commented-out registrations | S | -30 | done |
| A3 | Extract mainMenuScreen inline CSS (4 style blocks, 652 lines removed from JS, 330 added to CSS) | M | -322 | done |
| A4 | Extract mainMenuScreen inline HTML dialogs (3 overlays, ~60 lines) to template files | M | -60 | pending |
| A5 | Extract app.js loading screen + error screen HTML/CSS to templates | M | -88 | pending |
| A6 | Extract screenManager.js global styles (79 lines) to CSS file | S | -79 | pending |
| A7 | Use `addEventListenerSafe` in mainMenuScreen for dynamically created overlays | S | - | pending |
| | **Total Category A** | | **~659 lines** | |

## Category B: Combat Logic Extraction (P2)

| # | Action | Effort | Est. Lines Removed | Status |
|---|--------|--------|--------------------|--------|
| B1 | Extract `applySpellEffect()` to SpellResolverComponent (~235/166 lines) | L | ~150 | pending |
| B2 | Extract `castSpell()` to GameplayScreenBase (~70/60 lines) | M | ~50 | pending |
| B3 | Extract `handleCardClick()` / `handleEnemyClick()` to base class (~35/46 lines) | M | ~30 | pending |
| B4 | Extract `endTurn()` / `startNewTurn()` to base class (~40/32 lines) | M | ~30 | pending |
| | **Total Category B** | | **~260 lines** | |

## Category C: Unification & Polish (P2-P3)

| # | Action | Effort | Status |
|---|--------|--------|--------|
| C1 | Unify naming: `endTurn`/`endPlayerTurn`, `damageEnemyWithEffects`/`damageEnemy`, `checkGameEnd`/`checkWinCondition` | M | pending |
| C2 | Replace `var` with `let`/`const` across older files | M | pending |
| C3 | Extract duplicated constants (30 HP, 10 cap, enemy types, CSS paths) into named constants | S | pending |
| C4 | Add null guards on `querySelector` calls in critical paths | M | pending |

## Category D: Architectural (P3 - needs discussion)

| # | Action | Effort | Status |
|---|--------|--------|--------|
| D1 | Adopt ES6 modules - replace `window.*` exports with `export`/`import` | XL | pending |

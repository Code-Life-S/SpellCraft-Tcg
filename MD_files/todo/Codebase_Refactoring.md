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

# Codebase Refactoring - Completed Phases

## Category A: Quick Wins (P1)

| # | Action | Lines Removed | Date |
|---|--------|--------------|------|
| A1 | Call `loadSharedCSS()` + `createSharedComponents()` from both subclasses | -80 | 2026-07-14 |
| A2 | Remove dead code: `enemyAttackPhase()`, `getExtraCSSFiles()`, `TESTING_MODE`, commented-out registrations | -30 | 2026-07-14 |
| A3 | Extract mainMenuScreen inline CSS (4 style blocks, 652 lines removed from JS, 330 added to CSS) | -322 | 2026-07-14 |
| A4 | Extract mainMenuScreen inline HTML dialogs (3 overlays) to template files | -60 | 2026-07-14 |
| A5 | Extract app.js loading + error screen HTML/CSS to template files (screens/loading/) | -88 | 2026-07-14 |
| A6 | Extract screenManager.js global styles to screens/screenManager.css | -79 | 2026-07-14 |
| A7 | Use `addEventListenerSafe` for dynamically created overlays in mainMenuScreen | - | 2026-07-14 |
| | **Total completed** | **-571 lines** | |

## Category C: Unification & Polish

| # | Action | Date |
|---|--------|------|
| C1 | Unify naming in arenaAdventureScreen: `endPlayerTurn`->`endTurn`, `startPlayerTurn`->`startNewTurn`, `checkWinCondition`->`checkGameEnd`, `damageEnemy`->`damageEnemyWithEffects` (alias `damageEnemy` kept) | 2026-07-14 |

## Category B: Combat Logic Extraction

| # | Action | Lines Removed | Date |
|---|--------|--------------|------|
| B4 | `endTurn()`/`startNewTurn()` in GameplayScreenBase with hooks `getCombatOptions`, `getEndTurnDelay`, `onEndTurnWithNoEnemies`, `getOnTurnStart`; subclasses supply only hooks | ~70 | 2026-07-14 |
| B3 | `handleCardClick`/`handleEnemyClick`/`enableEnemyTargeting`/`disableEnemyTargeting`/`showTargetingInstruction`/`hideTargetingInstruction` in GameplayScreenBase; subclasses supply `onCardSelected`/`onEnemyTargeted` | ~60 | 2026-07-14 |
| B2 | `castSpell()` in GameplayScreenBase with hooks `onCastVisuals`, `onAfterCast`, `getCastResolutionDelay`, `getAutoEndTurnDelay` | ~110 | 2026-07-14 |
| B1 | Hybrid extraction of `applySpellEffect`: added `SpellResolverComponent.resolveChainLightning`/`resolveAoe`/`resolveRandom` shared helpers (chain-lightning, AOE stagger, random-hit loops) called from both screens; divergent per-target behavior kept in per-screen callbacks; self-target blocks left per-screen | ~120 | 2026-07-14 |
| | **Total completed** | **~360 lines** |

## Category C: Unification & Polish (cont.)

| # | Action | Date |
|---|--------|------|
| C4 | Null guards on critical `querySelector` derefs: gameScreen `.player-hero` / `#current-mana` in lifesteal/heal/mana/shield paths (`if (el && this.visualEffects)`); arena `.hero-portrait` derefs already guarded | 2026-07-14 |
| C2 | `var`->`let`/`const` in gameScreen.js (58 decls) and arenaAdventureScreen.js (42 decls); conservative all-`let` to avoid false-const reassignment errors | 2026-07-14 |
| C3 | Added screens/gameConstants.js (`window.GameConstants`: MAX_HEALTH=30, MAX_MANA=10, ENEMY_DAMAGE_CAP=999), wired in index.html; replaced health `||30`, mana-cap `,10)`, damage-cap `999` magic numbers in gameScreen + arena (hand-limit `<10` left intentionally) | 2026-07-14 |

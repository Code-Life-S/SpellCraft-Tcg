# Game Modes Unification Plan

Goal: Unify Arena and Adventure mode visuals, animations, and between-round upgrades so they share maximum code.

---

## Phase 1 - Uniformiser visuels et animations (COMPLETED)

| # | Action | Files | Status |
|---|--------|-------|--------|
| 1A | Deplacer `onCastVisuals()` de `gameScreen.js` vers `gameplayBase.js` | `gameScreen.js`, `gameplayBase.js` | done |
| 1B | Remplacer `startSimpleDeathEffect()` par `startDeathAnimation()` dans l'arena | `arenaAdventureScreen.js` | done |
| 1C | Deplacer `showTargetingInstruction()` / `hideTargetingInstruction()` de `gameScreen.js` vers `gameplayBase.js` | `gameScreen.js`, `gameplayBase.js` | done |
| 1D | Standardiser ID bouton End Turn (`#end-turn-btn` -> `#end-turn`) + ajout `showTargetingInstruction` dans `onCardSelected` arena | `arenaAdventureScreen.html`, `arenaAdventureScreen.js` | done |
| 1E | Standardiser les delais (`getEndTurnDelay`, `getAutoEndTurnDelay`) | `gameScreen.js`, `arenaAdventureScreen.js`, `gameplayBase.js` | done |

---

## Phase 2 - Partager le systeme d'upgrade (COMPLETED)

| # | Action | Files | Status |
|---|--------|-------|--------|
| 2A | Ajouter template `round-overlay` dans `gameScreen.html` + CSS partage | `gameScreen.html`, `gameCommon.css`, `arenaAdventureScreen.css` | done |
| 2B | Extraire methodes upgrade (`showAddCardPhase`, `showUpgradePhase`, `renderChoiceCards`, `handleChoiceClick`, `pickAddCard`, `pickUpgrade`) dans `gameplayBase.js` | `arenaAdventureScreen.js`, `gameplayBase.js` | done |
| 2C | Adapter flux `gameScreen.onWaveVictory()` / `startNextWave()` pour upgrade overlay | `gameScreen.js` | done |
| 2D | Sauvegarde/restauration `runDeckCards` + `deckUpgrades` dans l'aventure | `gameScreen.js` | done |

---

## Phase 3 - Nettoyage (COMPLETED)

| # | Action | Files | Status |
|---|--------|-------|--------|
| 3A | Suppression des methodes upgrade dupliquees dans `arenaAdventureScreen.js` | `arenaAdventureScreen.js` | done |
| 3B | Ajout `roundTransitioning` + `phase` dans le constructeur de `gameplayBase.js` | `gameplayBase.js` | done |

# Quality Pass 2 - Post-Audit Fixes

Status: IN PROGRESS
Started: 2026-12-25

Scope validated by user: Phase A (bug fixes), Phase B (shared toast/modal + a11y), Phase C (CSS/storage/dead code cleanup), Phase D (docs).

## Phase A - Correctness fixes (DONE 2026-12-25)
- [x] Fixed app.js error screen reload listener binding (query within root before/after moving it to body).
- [x] Added BaseScreen.onDestroy() hook; destroy() now runs subclass cleanup then removes tracked listeners and DOM, clearing element/state.
- [x] Converted AchievementsScreen, QuestsScreen cleanup to onDestroy() and removed redundant ShopScreen destroy override.
- [x] DeckBuilderScreen and DeckListScreen now load screenCommon.css before their screen CSS.
- [x] Verification: node --check passes; headless Chrome/CDP 47/47 assertions, 0 runtime/console errors.

## Phase B - Shared UI and accessibility (DONE 2026-12-26)
- [x] Created shared toast stack component (ToastStack/ToastComponent); migrated quest and achievement toasts; removed old toast CSS and fixed overlap via stacked container.
- [x] Created shared ModalHelper and modal CSS (dialog role, aria-modal, focus trap, Escape/overlay close, focus restore, persistent overlay mode). Migrated main menu adventure/arena/deck dialogs, options/boss-test overlays and shop placeholder; old overlay styling removed and dialog listeners cleaned up on close.
- [x] Added keyboard accessibility (role=button, tabindex=0, Enter/Space, aria-pressed): gameplay hand cards, mulligan cards, upgrade choices; verified deck selection, class select and arena builder cards.
- [x] Guarded main menu Enter/Escape shortcuts while a modal is open or an interactive control is focused.
- [x] Verification: node --check passes; p1 CDP suite 58/58, p3 CDP suite 30/30, 0 runtime/console errors.

## Phase C - Shared loading, storage and dead code cleanup (PENDING)
- [ ] Centralize shared CSS loading at app boot and remove redundant per-screen loads.
- [ ] Unify localStorage/JSON persistence helpers and guard DeckStorageManager.
- [ ] Remove dead code (playerHand bindClick, TemplateLoader legacy param and unused methods).
- [ ] Replace inline HTML/styles in error fallbacks/messages and progress bars where practical; escape deck names in main menu dialog.

## Phase D - Documentation (PENDING)
- [ ] Move completed Codebase_Refactoring.md to done with COMPLETED status.
- [ ] Align ARCHITECTURE.md and CODING_STANDARDS.md with current structure and conventions.
- [ ] Final syntax check and headless Chrome/CDP regression test.

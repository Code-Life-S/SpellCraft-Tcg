# Menu Bar Unification and Global Options

Status: DONE (pending user UI testing and commit approval)
Started: 2026-12-26
Completed: 2026-12-26

## Goal
- One shared, sober menu bar on every gameplay screen, with a single Options button on the right.
- Screen-specific title, context and actions remain available in the shared bar.
- Global Options modal contains Sound, Music, Action History, Deck Tracker and navigation actions.
- Sound/Music state and playback are managed by one global audio service.
- Test a Boss action is available only in the Options modal on the Main Menu.

## Phases
### Phase 1 - Shared components and audio service (DONE)
- [x] Create ScreenHeaderComponent (template, JS, CSS) with title/icon, context slot, screen action slot and Options button.
- [x] Create OptionsMenuComponent (template, JS, CSS) using ModalHelper, with contextual toggles and actions.
- [x] Centralize audio initialization, persistence and music playback in AudioController; decouple sound and music in SoundManager.

### Phase 2 - Screen migration (DONE)
- [x] Migrate Main Menu, Quests, Achievements, Shop, Deck List, Deck Builder, Arena Builder, Class Select, Game and Arena Adventure to the shared header.
- [x] Move all back/audio/history/deck/test-boss controls out of screen headers into Options; keep screen-specific actions in the header.
- [x] Update BaseScreen with header/options lifecycle hooks and per-screen options config.

### Phase 3 - Cleanup and verification (DONE)
- [x] Remove obsolete header markup, CSS and GameHeaderComponent; update index.html script/style loading.
- [x] Run node --check on modified JS files and review diff.
- [x] Report changes; user handles UI testing.

## Follow-up - Header Back Button and Readable Icons (DONE)
- [x] Add a Back to Main Menu button next to Options in the shared header on all screens except Main Menu.
- [x] Keep screen-specific actions in a separate custom actions slot; screen-header-screen-actions now holds Back to Main Menu and Options.
- [x] Keep Back to Main Menu in the Options popup and align Deck Builder / Arena Builder options with the direct Main Menu return.
- [x] Replace unicode escape icon values in header/options configs with literal readable icons in JS/HTML.
- [x] Make the header back button icon-only using the same arrow icon as Options (no visible label), and remove the arena and adventure return-to-menu confirmations while keeping state saves.
- [x] Play the main menu button click sound for Daily Quests and Shop navigation handlers.

## Verification Notes
- Fixed wrapper class collisions with content root classes on Main Menu, Class Select, Deck List, Deck Builder, Arena Builder, Arena Adventure, Achievements, Quests and Shop (wrapper classes now use view-* names; screen IDs unchanged). This keeps the shared header full-width and keeps layout roots filling the remaining viewport height.
- node --check passes on all 18 modified/new JS files.
- Headless Chrome UI smoke test: 123/123 checks passed, 0 runtime errors, 0 console errors. Covered all screens, shared header layout at 1440x900, Options open/close/toggles, boss test flow, sidebar toggles, audio toggles/persistence across reload, and destroyed-screen recreation (Quests).
- No commit made; awaiting user UI testing and approval.

## Follow-up Verification
- node --check passes on modified header, arena adventure and game JS files.
- Headless Chrome check: 7/7 checks passed, 0 runtime/console errors. Verified icon-only back button using popup arrow, click returns on class select, game and arena adventure, and no confirmation dialogs are triggered.

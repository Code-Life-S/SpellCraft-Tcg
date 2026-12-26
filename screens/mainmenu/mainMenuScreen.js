/**
 * MainMenuScreen - The main menu of the game
 * Provides navigation to different game modes and options
 */
class MainMenuScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.soundManager = null;
        this.backgroundMusicStarted = false;
        this.cardManager = null;
        this.activeDialogModal = null;
        this.optionsModal = null;
        this.bossTestModal = null;
    }

    async setupContent() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
                await window.templateLoader.loadCSSList([
                    'screens/shared/screenCommon.css',
                    'screens/components/modal/modalComponent.css'
                ]);
            }
            // Load HTML template from external file
            const html = await window.templateLoader.loadScreenTemplate('screens/mainmenu', 'mainMenuScreen');
            this.element.innerHTML = html;
        } catch (error) {
            console.error('Failed to load main menu template, using fallback:', error);
            this.element.innerHTML = '<div class="main-menu"><div class="menu-content"><h1 style="color:#FFD700;text-align:center;padding:40px;">Failed to load main menu. Please refresh.</h1></div></div>';
        }
        
        // Initialize sound manager
        this.initializeSoundManager();
        

        
        // Create background effects
        this.createBackgroundEffects();
    }
    bindEvents() {
        // Menu navigation buttons
        this.addEventListenerSafe(
            this.element.querySelector('#start-adventure'),
            'click',
            () => this.startAdventure()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#arena-mode'),
            'click',
            () => this.openArenaMode()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#deck-builder'),
            'click',
            () => this.openDeckBuilder()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#options'),
            'click',
            () => this.openOptions()
        );

        // Test Boss button
        this.addEventListenerSafe(
            this.element.querySelector('#test-boss'),
            'click',
            () => this.openTestBossMenu()
        );

        // Boss test overlay click + keyboard delegation
        var bossOverlay = this.element.querySelector('#boss-test-overlay');
        if (bossOverlay) {
            bossOverlay.querySelectorAll('.boss-test-card').forEach(function(card) {
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
            });

            this.addEventListenerSafe(bossOverlay, 'click', (e) => {
                var card = e.target.closest('.boss-test-card');
                if (card) {
                    this.launchTestBoss(card.dataset.bossId);
                }
            });

            this.addEventListenerSafe(bossOverlay, 'keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                var card = e.target.closest('.boss-test-card');
                if (!card) return;
                e.preventDefault();
                this.launchTestBoss(card.dataset.bossId);
            });
        }

        this.addEventListenerSafe(
            this.element.querySelector('#boss-test-cancel'),
            'click',
            () => this.closeTestBossMenu()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#daily-quests'),
            'click',
            () => this.navigateTo('quests')
        );

        this.addEventListenerSafe(
            this.element.querySelector('#shop'),
            'click',
            () => this.navigateTo('shop')
        );

        this.addEventListenerSafe(
            this.element.querySelector('#achievements'),
            'click',
            () => this.openAchievements()
        );

        // Options overlay
        this.addEventListenerSafe(
            this.element.querySelector('#options-close'),
            'click',
            () => this.closeOptions()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#options-exit'),
            'click',
            () => this.exitGame()
        );

        // Audio controls
        this.addEventListenerSafe(
            this.element.querySelector('#menu-toggle-sound'),
            'click',
            () => this.toggleSound()
        );

        this.addEventListenerSafe(
            this.element.querySelector('#menu-toggle-music'),
            'click',
            () => this.toggleMusic()
        );

        // Keyboard navigation
        this.addEventListenerSafe(document, 'keydown', (e) => this.handleKeyboard(e));
    }

    async onAfterShow() {
        // Start background music after a short delay
        if (!this.backgroundMusicStarted) {
            setTimeout(() => {
                this.startBackgroundMusic();
            }, 1000);
        }

        // Update audio button states
        this.updateAudioButtons();

        // Update quest button state
        this.updateQuestButton();
    }

    initializeSoundManager() {
        if (window.SoundManager) {
            // Use global sound manager instance to prevent multiple background music
            this.soundManager = SoundManager.getOrCreateGlobalInstance();
            
            // Load and apply saved audio preferences
            this.initializeAudioPreferences();
        } else {
            console.warn('SoundManager not available');
        }
    }

    initializeAudioPreferences() {
        if (this.soundManager && window.AudioController) {
            AudioController.applySavedPreferences(this.soundManager);
        }
    }

    startBackgroundMusic() {
        if (this.soundManager && !this.backgroundMusicStarted) {
            const shouldPlayMusic = StateManager.getBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
            
            if (shouldPlayMusic) {
                this.soundManager.playBackgroundMusic();
            }
            
            this.backgroundMusicStarted = true;
        }
    }

    updateAudioButtons() {
        const soundBtn = this.element.querySelector('#menu-toggle-sound');
        const musicBtn = this.element.querySelector('#menu-toggle-music');

        if (this.soundManager && soundBtn && musicBtn) {
            // Update sound button
            const soundEnabled = this.soundManager.enabled;
            soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
            soundBtn.classList.toggle('disabled', !soundEnabled);

            // Update music button
            const musicEnabled = StateManager.getBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
            const isPlaying = this.soundManager.backgroundMusicPlaying;
            musicBtn.textContent = (musicEnabled && isPlaying) ? '🎶' : '🎵';
            musicBtn.classList.toggle('disabled', !musicEnabled);
        }
    }

    updateQuestButton() {
        var btn = this.element.querySelector('#daily-quests');
        if (!btn) return;

        var iconEl = btn.querySelector('.sc-btn-icon');
        var descEl = btn.querySelector('.sc-btn-description');
        if (!iconEl || !descEl) return;

        if (!window.QuestManager) return;

        var quests = QuestManager.getAllQuests();
        var allClaimed = quests.length > 0 && quests.every(function(q) { return q.claimed; });

        if (allClaimed) {
            iconEl.textContent = '✅';
            descEl.textContent = 'All quests completed!';
        } else {
            iconEl.textContent = '📋';
            descEl.textContent = 'Complete challenges for rewards';
        }
    }

    createBackgroundEffects() {
        // Add some dynamic particle effects
        const particlesContainer = this.element.querySelector('.floating-particles');
        const colors = ['#FFD700', '#87CEEB', '#FF69B4', '#98FB98'];
        
        // Create additional floating elements
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.className = 'floating-particle';
            const size = (2 + Math.random() * 4) + 'px';
            particle.style.setProperty('--particle-size', size);
            particle.style.setProperty('--particle-color', colors[Math.floor(Math.random() * colors.length)]);
            particle.style.setProperty('--particle-left', (Math.random() * 100) + '%');
            particle.style.setProperty('--particle-top', (Math.random() * 100) + '%');
            particle.style.setProperty('--particle-duration', (10 + Math.random() * 20) + 's');
            particle.style.setProperty('--particle-opacity', (0.3 + Math.random() * 0.4).toString());
            particlesContainer.appendChild(particle);
        }
    }

    // Menu Action Methods
    async startAdventure() {
        this.playButtonSound();

        var savedState = typeof AdventureStateManager !== 'undefined' ? AdventureStateManager.getState() : null;

        if (savedState && savedState.phase === 'adventure' && savedState.runResult !== 'lost') {
            await this.showAdventureChoiceDialog(savedState);
        } else {
            // No saved state — show deck selection for a new run
            await this.showDeckSelectionDialog();
        }
    }

    openDialogOverlay(overlay, initialFocusSelector) {
        var modal = window.ModalHelper.open(overlay, {
            initialFocusSelector: initialFocusSelector,
            onClose: () => {
                this.removeTrackedEventListeners(overlay);
                if (this.activeDialogModal === modal) {
                    this.activeDialogModal = null;
                }
            }
        });
        this.activeDialogModal = modal;
        return modal;
    }

    closeAllModals() {
        if (this.activeDialogModal) this.activeDialogModal.close();
        if (this.optionsModal) this.optionsModal.close();
        if (this.bossTestModal) this.bossTestModal.close();
    }

    async onBeforeHide() {
        this.closeAllModals();
    }

    onDestroy() {
        this.closeAllModals();
    }

    async showAdventureChoiceDialog(state) {
        var progress = 'Wave ' + (state.currentWave || 1);
        var html = await window.templateLoader.loadHTML('screens/mainmenu/adventureChoiceDialog.html');
        var overlay = document.createElement('div');
        overlay.innerHTML = html.replace('{{progress}}', progress);
        overlay = overlay.firstElementChild;

        document.body.appendChild(overlay);

        var modal = this.openDialogOverlay(overlay, '#adventure-continue');

        var continueBtn = overlay.querySelector('#adventure-continue');
        var newRunBtn = overlay.querySelector('#adventure-new-run');
        var cancelBtn = overlay.querySelector('#adventure-cancel');

        this.addEventListenerSafe(continueBtn, 'click', () => {
            modal.close();
            this.playButtonSound();
            this.navigateTo('game', { resume: true });
        });

        this.addEventListenerSafe(newRunBtn, 'click', () => {
            modal.close();
            AdventureStateManager.clearState();
            this.playButtonSound();
            this.showDeckSelectionDialog();
        });

        this.addEventListenerSafe(cancelBtn, 'click', () => {
            modal.close();
            this.playButtonSound();
        });
    }

    async showDeckSelectionDialog() {
        // Initialize card manager to get available decks
        if (!this.cardManager) {
            this.cardManager = new CardManager();
            await this.cardManager.loadCards();
        }
        
        const availableDecks = this.cardManager.deckStorage.getAllDecks();
        
        if (availableDecks.length === 0) {
            this.showMessage('No decks available! Please create a deck first.', 'error');
            await this.navigateTo('deck-list');
            return;
        }

        var html = await window.templateLoader.loadHTML('screens/mainmenu/deckSelectionDialog.html');
        var overlay = document.createElement('div');
        overlay.innerHTML = html;
        overlay = overlay.firstElementChild;

        // Build deck items safely with DOM APIs
        var listEl = overlay.querySelector('#deck-selection-list');
        availableDecks.forEach((deck) => {
            const classInfo = window.getClassById && deck.class ? window.getClassById(deck.class) : null;
            const classIcon = classInfo ? classInfo.art : '?';

            const item = document.createElement('div');
            item.className = 'deck-selection-item';
            item.dataset.deckId = deck.id;
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', '0');
            item.setAttribute('aria-pressed', 'false');

            const nameEl = document.createElement('div');
            nameEl.className = 'deck-selection-name';
            nameEl.textContent = deck.name;

            const infoEl = document.createElement('div');
            infoEl.className = 'deck-selection-info';
            infoEl.appendChild(document.createTextNode(this.calculateDeckSize(deck) + ' cards '));

            const iconEl = document.createElement('span');
            iconEl.className = 'deck-class-icon';
            iconEl.textContent = classIcon;
            infoEl.appendChild(iconEl);
            infoEl.appendChild(document.createTextNode(deck.isDefault ? ' (Default)' : ' (Custom)'));

            item.appendChild(nameEl);
            item.appendChild(infoEl);
            listEl.appendChild(item);
        });

        // Add to page
        document.body.appendChild(overlay);

        // Bind events
        this.bindDeckSelectionEvents(overlay);
    }

    calculateDeckSize(deck) {
        if (deck.cards && Array.isArray(deck.cards)) {
            return deck.cards.reduce((total, cardDef) => total + (cardDef.count || 1), 0);
        }
        return 0;
    }

    bindDeckSelectionEvents(overlay) {
        let selectedDeckId = null;
        var modal = this.openDialogOverlay(overlay, '.deck-selection-item');
        var listEl = overlay.querySelector('#deck-selection-list');
        var confirmBtn = overlay.querySelector('#confirm-deck-selection');

        var selectItem = (item) => {
            listEl.querySelectorAll('.deck-selection-item').forEach(i => {
                i.classList.remove('selected');
                i.setAttribute('aria-pressed', 'false');
            });
            item.classList.add('selected');
            item.setAttribute('aria-pressed', 'true');
            selectedDeckId = item.dataset.deckId;
            confirmBtn.disabled = false;
            this.playButtonSound();
        };

        this.addEventListenerSafe(listEl, 'click', (e) => {
            const item = e.target.closest('.deck-selection-item');
            if (item) selectItem(item);
        });

        this.addEventListenerSafe(listEl, 'keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const item = e.target.closest('.deck-selection-item');
            if (!item) return;
            e.preventDefault();
            selectItem(item);
        });

        // Cancel button
        this.addEventListenerSafe(overlay.querySelector('#cancel-deck-selection'), 'click', () => {
            modal.close();
            this.playButtonSound();
        });

        // Confirm button
        this.addEventListenerSafe(confirmBtn, 'click', async () => {
            if (!selectedDeckId) return;
            modal.close();

            // Get deck class and set it as active
            var deck = this.cardManager.deckStorage.getDeck(selectedDeckId);
            var classId = deck && deck.class ? deck.class : 'pyromancer';
            ClassManager.setActiveClass(classId);

            // Navigate directly to game
            await this.navigateTo('game', { deckId: selectedDeckId });
        });
    }

    async openArenaMode() {
        this.playButtonSound();

        const savedState = ArenaStateManager.getState();

        if (!savedState || savedState.phase === 'completed') {
            await this.navigateTo('class-select', { mode: 'arena' });
            return;
        }

        await this.showArenaChoiceDialog(savedState);
    }

    async showArenaChoiceDialog(state) {
        const isBuilder = state.phase === 'builder' || !state.phase;
        const progress = isBuilder
            ? (state.arenaCards ? state.arenaCards.length : 0) + '/10 cards'
            : 'Round ' + (state.currentRound || 1) + '/12';
        const cls = window.getClassById ? window.getClassById(state.chosenClass) : null;
        const classIcon = cls ? cls.art : '?';

        var html = await window.templateLoader.loadHTML('screens/mainmenu/arenaChoiceDialog.html');
        var overlay = document.createElement('div');
        overlay.innerHTML = html.replace('{{classIcon}}', classIcon).replace('{{progress}}', progress);
        overlay = overlay.firstElementChild;

        document.body.appendChild(overlay);

        var modal = this.openDialogOverlay(overlay, '#arena-continue');

        const continueBtn = overlay.querySelector('#arena-continue');
        const newArenaBtn = overlay.querySelector('#arena-new-arena');
        const cancelBtn = overlay.querySelector('#arena-cancel');

        this.addEventListenerSafe(continueBtn, 'click', () => {
            modal.close();
            this.playButtonSound();
            if (state.phase === 'adventure') {
                this.navigateTo('arena-adventure');
            } else {
                this.navigateTo('arena-builder');
            }
        });

        this.addEventListenerSafe(newArenaBtn, 'click', () => {
            modal.close();
            ArenaStateManager.clearState();
            this.playButtonSound();
            this.navigateTo('class-select', { mode: 'arena' });
        });

        this.addEventListenerSafe(cancelBtn, 'click', () => {
            modal.close();
            this.playButtonSound();
        });
    }

    async openDeckBuilder() {
        this.playButtonSound();
        await this.navigateTo('deck-list');
    }

    async openOptions() {
        this.playButtonSound();
        if (this.optionsModal && this.optionsModal.isOpen()) return;
        var overlay = this.element.querySelector('#options-overlay');
        if (!overlay) return;
        var modal = window.ModalHelper.open(overlay, {
            removeOnClose: false,
            initialFocusSelector: '#options-close',
            onClose: () => {
                if (this.optionsModal === modal) this.optionsModal = null;
            }
        });
        this.optionsModal = modal;
    }

    closeOptions() {
        if (this.optionsModal) {
            this.optionsModal.close();
            return;
        }
        var overlay = this.element.querySelector('#options-overlay');
        if (overlay) overlay.classList.add('hidden');
    }

    async openAchievements() {
        this.playButtonSound();
        await this.navigateTo('achievements');
    }


    exitGame() {
        this.playButtonSound();
        
        const confirmExit = confirm('Are you sure you want to exit the game?');
        if (confirmExit) {
            // In a web browser, we can't actually close the window
            // But we can show a message or redirect
            this.showMessage('Thanks for playing! Close this tab to exit.', 'info', 5000);
        }
    }

    toggleSound() {
        if (this.soundManager) {
            const enabled = this.soundManager.toggle();
            const button = this.element.querySelector('#menu-toggle-sound');
            button.textContent = enabled ? '🔊' : '🔇';
            button.classList.toggle('disabled', !enabled);
            
            // Save preference to localStorage
            StateManager.setBoolean(StateManager.KEYS.SOUND_ENABLED, enabled);
            this.playButtonSound();
        }
    }

    toggleMusic() {
        const button = this.element.querySelector('#menu-toggle-music');
        const isPlaying = !button.classList.contains('disabled');
        
        if (isPlaying) {
            if (this.soundManager) {
                this.soundManager.stopBackgroundMusic();
            }
            button.textContent = '🎵';
            button.classList.add('disabled');
            // Save preference to localStorage
            StateManager.setBoolean(StateManager.KEYS.MUSIC_ENABLED, false);
        } else {
            if (this.soundManager) {
                this.soundManager.playBackgroundMusic();
            }
            button.textContent = '🎶';
            button.classList.remove('disabled');
            // Save preference to localStorage
            StateManager.setBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
        }
        
        this.playButtonSound();
    }

    openTestBossMenu() {
        this.playButtonSound();
        if (this.bossTestModal && this.bossTestModal.isOpen()) return;
        var overlay = this.element.querySelector('#boss-test-overlay');
        if (!overlay) return;
        var modal = window.ModalHelper.open(overlay, {
            removeOnClose: false,
            initialFocusSelector: '.boss-test-card',
            onClose: () => {
                if (this.bossTestModal === modal) this.bossTestModal = null;
            }
        });
        this.bossTestModal = modal;
    }

    closeTestBossMenu() {
        if (this.bossTestModal) {
            this.bossTestModal.close();
            return;
        }
        var overlay = this.element.querySelector('#boss-test-overlay');
        if (overlay) overlay.classList.add('hidden');
    }

    async launchTestBoss(bossId) {
        this.playButtonSound();
        this.closeTestBossMenu();

        // Get random class from all available
        var allClasses = window.CLASSES || [];
        if (allClasses.length === 0) return;
        var chosenClass = allClasses[Math.floor(Math.random() * allClasses.length)].id;

        ClassManager.setActiveClass(chosenClass);

        // Build deck: class cards + neutral cards
        var cardManager = window.cardManagerInstance;
        if (!cardManager && window.CardManager) {
            cardManager = new CardManager();
            await cardManager.loadCards();
        }
        var allSpells = cardManager ? cardManager.allSpells : [];
        if (allSpells.length === 0) return;

        var classSpells = allSpells.filter(function(c) { return c.class === chosenClass; });
        var neutralSpells = allSpells.filter(function(c) { return !c.class; });

        var arenaCards = [];

        // Add class spells (up to count)
        classSpells.forEach(function(c) {
            if (arenaCards.length < 20) {
                arenaCards.push(JSON.parse(JSON.stringify(c)));
            }
        });

        // Fill remaining with neutral spells
        var shuffledNeutrals = neutralSpells.slice().sort(function() { return Math.random() - 0.5; });
        shuffledNeutrals.forEach(function(c) {
            if (arenaCards.length < 20) {
                arenaCards.push(JSON.parse(JSON.stringify(c)));
            }
        });

        // Shuffle
        arenaCards = arenaCards.sort(function() { return Math.random() - 0.5; });

        // Apply random upgrades (simulate ~11 upgrades from rounds 1-11)
        var deckUpgrades = {};
        var upgradeTypes = ['damageBonus', 'healBonus', 'shieldBonus', 'manaReduction'];
        var upgradeCount = Math.min(11, arenaCards.length);
        for (var i = 0; i < upgradeCount; i++) {
            var card = arenaCards[i];
            if (!deckUpgrades[card.id]) deckUpgrades[card.id] = {};
            var type = upgradeTypes[Math.floor(Math.random() * upgradeTypes.length)];
            deckUpgrades[card.id][type] = (deckUpgrades[card.id][type] || 0) + 1;
        }

        // Build arena state
        var arenaState = {
            arenaCards: arenaCards,
            chosenClass: chosenClass,
            phase: 'adventure',
            currentRound: 12,
            playerHealth: 30,
            maxHealth: 30,
            deckUpgrades: deckUpgrades,
            minHealBonus: 0,
            currentShield: 0,
            testBossId: bossId,
            runResult: null,
            timestamp: Date.now()
        };

        ArenaStateManager.saveState(arenaState);

        await this.navigateTo('arena-adventure');
    }

    handleKeyboard(e) {
        // Ignore shortcuts while a modal is open; ModalHelper owns modal keyboard handling.
        if (document.querySelector('.sc-modal-overlay:not(.hidden)')) return;

        if (e.key === 'Enter') {
            var target = e.target;
            if (target && typeof target.closest === 'function' &&
                target.closest('button, a, input, select, textarea, [role="button"], [contenteditable="true"]')) {
                return;
            }
            this.startAdventure();
        } else if (e.key === 'Escape') {
            this.exitGame();
        }
    }

    playButtonSound() {
        if (this.soundManager) {
            this.soundManager.play('button_click');
        }
    }

    getScreenClass() {
        return 'main-menu';
    }

    getScreenId() {
        return 'main-menu';
    }
}

// Export to global scope
window.MainMenuScreen = MainMenuScreen;


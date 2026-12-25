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
    }

    async setupContent() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                try {
                    await window.templateLoader.loadCSS('screens/shared/screenCommon.css', 'screens-shared-screenCommon-css');
                } catch (error) {
                    console.warn('Failed to load shared CSS:', error);
                }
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

        // Boss test overlay click delegation
        this.addEventListenerSafe(
            this.element.querySelector('#boss-test-overlay'),
            'click',
            (e) => {
                var card = e.target.closest('.boss-test-card');
                if (card) {
                    this.launchTestBoss(card.dataset.bossId);
                }
            }
        );

        this.addEventListenerSafe(
            this.element.querySelector('#boss-test-cancel'),
            'click',
            () => {
                var overlay = this.element.querySelector('#boss-test-overlay');
                if (overlay) overlay.classList.add('hidden');
            }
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

        // Close overlay on background click
        this.addEventListenerSafe(
            this.element.querySelector('#options-overlay'),
            'click',
            (e) => {
                if (e.target === e.currentTarget) {
                    this.closeOptions();
                }
            }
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
            if (window.globalSoundManager) {
                this.soundManager = window.globalSoundManager;
            } else {
                this.soundManager = new SoundManager();
                this.soundManager.setAsGlobalInstance();
            }
            
            // Load and apply saved audio preferences
            this.initializeAudioPreferences();
        } else {
            console.warn('SoundManager not available');
        }
    }

    initializeAudioPreferences() {
        // Load saved audio preferences
        const soundEnabled = localStorage.getItem('soundEnabled');
        const musicEnabled = localStorage.getItem('musicEnabled');
        
        // Apply sound preference
        if (soundEnabled !== null && this.soundManager) {
            const enabled = soundEnabled === 'true';
            // Set sound manager state to match saved preference
            if (this.soundManager.enabled !== enabled) {
                this.soundManager.toggle();
            }
        }
        
        // Music preference will be applied when startBackgroundMusic is called
    }

    startBackgroundMusic() {
        if (this.soundManager && !this.backgroundMusicStarted) {
            const musicEnabled = localStorage.getItem('musicEnabled');
            const shouldPlayMusic = musicEnabled === null || musicEnabled === 'true';
            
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
            const musicEnabled = localStorage.getItem('musicEnabled') !== 'false';
            const isPlaying = this.soundManager.backgroundMusicPlaying;
            musicBtn.textContent = (musicEnabled && isPlaying) ? '🎶' : '🎵';
            musicBtn.classList.toggle('disabled', !musicEnabled);
        }
    }

    updateQuestButton() {
        var btn = this.element.querySelector('#daily-quests');
        if (!btn) return;

        var iconEl = btn.querySelector('.btn-icon');
        var descEl = btn.querySelector('.btn-description');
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
        
        // Create additional floating elements
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: absolute;
                width: ${2 + Math.random() * 4}px;
                height: ${2 + Math.random() * 4}px;
                background: ${['#FFD700', '#87CEEB', '#FF69B4', '#98FB98'][Math.floor(Math.random() * 4)]};
                border-radius: 50%;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                animation: float ${10 + Math.random() * 20}s linear infinite;
                opacity: ${0.3 + Math.random() * 0.4};
            `;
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

    async showAdventureChoiceDialog(state) {
        var progress = 'Wave ' + (state.currentWave || 1);
        var html = await window.templateLoader.loadHTML('screens/mainmenu/adventureChoiceDialog.html');
        var overlay = document.createElement('div');
        overlay.innerHTML = html.replace('{{progress}}', progress);
        overlay = overlay.firstElementChild;

        document.body.appendChild(overlay);

        var continueBtn = overlay.querySelector('#adventure-continue');
        var newRunBtn = overlay.querySelector('#adventure-new-run');
        var cancelBtn = overlay.querySelector('#adventure-cancel');

        continueBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            this.playButtonSound();
            this.navigateTo('game', { resume: true });
        });

        newRunBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            AdventureStateManager.clearState();
            this.playButtonSound();
            this.showDeckSelectionDialog();
        });

        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            this.playButtonSound();
        });

        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                document.body.removeChild(overlay);
            }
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
        
        // Create deck selection overlay
        var deckListHtml = availableDecks.map(function(deck) {
            var cls = window.getClassById && deck.class ? window.getClassById(deck.class) : null;
            var classIcon = cls ? cls.art : '?';
            return '<div class="deck-selection-item" data-deck-id="' + deck.id + '">' +
                '<div class="deck-selection-name">' + deck.name + '</div>' +
                '<div class="deck-selection-info">' +
                    this.calculateDeckSize(deck) + ' cards' +
                    ' <span class="deck-class-icon">' + classIcon + '</span>' +
                    (deck.isDefault ? ' (Default)' : ' (Custom)') +
                '</div>' +
            '</div>';
        }, this).join('');

        var html = await window.templateLoader.loadHTML('screens/mainmenu/deckSelectionDialog.html');
        var overlay = document.createElement('div');
        overlay.innerHTML = html.replace('{{deckList}}', deckListHtml);
        overlay = overlay.firstElementChild;
        
        // Add to page
        document.body.appendChild(overlay);
        
        // Bind events
        this.bindDeckSelectionEvents(overlay, availableDecks);
    }

    calculateDeckSize(deck) {
        if (deck.cards && Array.isArray(deck.cards)) {
            return deck.cards.reduce((total, cardDef) => total + (cardDef.count || 1), 0);
        }
        return 0;
    }

    bindDeckSelectionEvents(overlay, availableDecks) {
        let selectedDeckId = null;
        
        // Deck item selection
        overlay.querySelectorAll('.deck-selection-item').forEach(item => {
            this.addEventListenerSafe(item, 'click', () => {
                // Remove previous selection
                overlay.querySelectorAll('.deck-selection-item').forEach(i => i.classList.remove('selected'));
                
                // Select this item
                item.classList.add('selected');
                selectedDeckId = item.dataset.deckId;
                
                // Enable confirm button
                overlay.querySelector('#confirm-deck-selection').disabled = false;
                
                this.playButtonSound();
            });
        });
        
        // Cancel button
        this.addEventListenerSafe(overlay.querySelector('#cancel-deck-selection'), 'click', () => {
            document.body.removeChild(overlay);
            this.playButtonSound();
        });
        
        // Confirm button
        this.addEventListenerSafe(overlay.querySelector('#confirm-deck-selection'), 'click', async () => {
            if (selectedDeckId) {
                document.body.removeChild(overlay);
                
                // Get deck class and set it as active
                var deck = this.cardManager.deckStorage.getDeck(selectedDeckId);
                var classId = deck && deck.class ? deck.class : 'pyromancer';
                ClassManager.setActiveClass(classId);
                
                // Navigate directly to game
                await this.navigateTo('game', { deckId: selectedDeckId });
            }
        });
        
        // Close on overlay click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                document.body.removeChild(overlay);
            }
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

        const continueBtn = overlay.querySelector('#arena-continue');
        const newArenaBtn = overlay.querySelector('#arena-new-arena');
        const cancelBtn = overlay.querySelector('#arena-cancel');

        continueBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            this.playButtonSound();
            if (state.phase === 'adventure') {
                this.navigateTo('arena-adventure');
            } else {
                this.navigateTo('arena-builder');
            }
        });

        newArenaBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            ArenaStateManager.clearState();
            this.playButtonSound();
            this.navigateTo('class-select', { mode: 'arena' });
        });

        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(overlay);
            this.playButtonSound();
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                document.body.removeChild(overlay);
            }
        });
    }

    async openDeckBuilder() {
        this.playButtonSound();
        await this.navigateTo('deck-list');
    }

    async openOptions() {
        this.playButtonSound();
        var overlay = this.element.querySelector('#options-overlay');
        if (overlay) overlay.classList.remove('hidden');
    }

    closeOptions() {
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
            localStorage.setItem('soundEnabled', enabled.toString());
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
            localStorage.setItem('musicEnabled', 'false');
        } else {
            if (this.soundManager) {
                this.soundManager.playBackgroundMusic();
            }
            button.textContent = '🎶';
            button.classList.remove('disabled');
            // Save preference to localStorage
            localStorage.setItem('musicEnabled', 'true');
        }
        
        this.playButtonSound();
    }

    openTestBossMenu() {
        this.playButtonSound();
        var overlay = this.element.querySelector('#boss-test-overlay');
        if (overlay) overlay.classList.remove('hidden');
    }

    async launchTestBoss(bossId) {
        this.playButtonSound();
        var overlay = this.element.querySelector('#boss-test-overlay');
        if (overlay) overlay.classList.add('hidden');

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
        // Handle keyboard shortcuts
        switch(e.key) {
            case 'Enter':
                // Start adventure with Enter key
                this.startAdventure();
                break;
            case 'Escape':
                // Exit game with Escape key
                this.exitGame();
                break;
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


/**
 * GameScreen - The main gameplay screen
 * Contains the spell casting wave defense game logic
 */
class GameScreen extends GameplayScreenBase {
    constructor(screenManager) {
        super(screenManager);

        this.playerHealth = 30;
        this.maxHealth = 30;
        this.currentTurn = 1;
        this.currentWave = 0;
        this.totalEnemiesKilled = 0;
        this._totalSpellsCast = 0;
        this.backgroundMusicStarted = false;
        this.gameXPAccumulator = 0;
        this.runDeckCards = [];
    }

    getDeckCards() { return this.runDeckCards; }
    getChosenClassId() { return ClassManager.getActiveClassId(); }
    getWaveNumber() { return this.currentWave; }
    getMinHealBonus() { return 0; }

    shouldIncreaseMaxHP() {
        return this.currentWave > 0 && this.currentWave % 10 === 0;
    }

    isFinalWave() { return false; }

    saveGameState() {
        this.saveAdventureState();
    }

    applyUpgradeToState(choice) {
        switch (choice.type) {
            case 'add_card': {
                const newCard = {
                    ...choice.card,
                    instanceId: choice.card.id + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)
                };
                this.runDeckCards.push(newCard);
                this.additionalCards = this.additionalCards || [];
                this.additionalCards.push(newCard);
                break;
            }
            case 'upgrade_card': {
                if (!this.deckUpgrades[choice.cardId]) {
                    this.deckUpgrades[choice.cardId] = {};
                }
                const upgradeMap = {
                    damageBoost: 'damageBonus',
                    healBoost: 'healBonus',
                    shieldBonus: 'shieldBonus',
                    manaReduction: 'manaReduction',
                    cardDrawBonus: 'cardDrawBonus',
                    bonusHealEffect: 'bonusHealEffect',
                    extraHitBonus: 'extraHitBonus'
                };
                const key = upgradeMap[choice.subType] || choice.subType;
                this.deckUpgrades[choice.cardId][key] = (this.deckUpgrades[choice.cardId][key] || 0) + choice.value;
                break;
            }
        }
        this.saveGameState();
    }

    onUpgradesComplete() {
        this.startNextWave();
    }

    async setupContent() {
        try {
            // Load HTML template from external file
            if (window.templateLoader && typeof window.templateLoader.loadScreenTemplate === 'function') {
                const html = await window.templateLoader.loadScreenTemplate('screens/game', 'gameScreen');
                this.element.innerHTML = html;
            } else {
                console.warn('Template loader not available, using fallback HTML');
                this.loadFallbackHTML();
            }
        } catch (error) {
            console.error('Failed to load game screen template, using fallback:', error);
            this.loadFallbackHTML();
        }

        await this.loadSharedCSS();

        // Create shared component instances
        this.headerComp = new GameHeaderComponent({
            mode: 'adventure',
            onHomeClick: () => this.backToMenu(),
            onToggleHistory: () => this.sidebarManager.toggle('history'),
            onToggleDeck: () => this.sidebarManager.toggle('deck'),
            onToggleSound: () => this.audioCtrl.toggleSound(),
            onToggleMusic: () => this.audioCtrl.toggleMusic()
        });
        const gameBoard = this.element.querySelector('.game-board');
        if (gameBoard) {
            gameBoard.prepend(this.headerComp.render());
        }
        this.visualEffects = new VisualEffectsComponent(this.element);
        this.enemyBoard = new EnemyBoardComponent(this.element, '#enemy-battlefield');
        this.enemyInfoPanel = new EnemyInfoPanelComponent(this.element, '#enemy-info-panel');
        this.sidebarManager = new SidebarManagerComponent(this.element, {
            getHistoryButton: () => this.headerComp?.getHistoryButton(),
            getDeckButton: () => this.headerComp?.getDeckButton()
        });
        this.audioCtrl = new AudioController(this.soundManager);
        this.gameOverOverlay = new GameOverOverlayComponent(this.element, {
            defaultTitle: 'Defeated!',
            defaultMessage: 'Your adventure has ended.',
            buttonText: 'Back to Menu',
            onButtonClick: () => {
                AdventureStateManager.clearState();
                if (this.soundManager) {
                    this.soundManager.stopBackgroundMusic();
                }
                this.backToMenu();
            }
        });
        let gameBoardEl = this.element.querySelector('.game-board');
        if (gameBoardEl) {
            gameBoardEl.appendChild(this.gameOverOverlay.render());
        }
        this.mulliganComp = new MulliganComponent(this.element);
        this.playerHandComp = new PlayerHandComponent(this.element, '#player-hand');
        this.deckTracker = new DeckTrackerComponent(this.element, '.deck-tracker');
        this.actionHistoryComp = new ActionHistoryComponent(this.element, '#action-history');

        // Initialize managers
        await this.initializeManagers();
        
        // Set up deck tracker data sources
        this.deckTracker.setDataSources(
            () => this.cardManager.getDeckInfo(),
            () => this.cardManager.getRemainingCardCounts(),
            (id) => this.cardManager.getCardById(id)
        );

        // Initialize game
        await this.initializeGame();
        
        // Don't start mulligan yet - wait for deck to be loaded in onBeforeShow
    }

    loadFallbackHTML() {
        this.element.innerHTML = '<div class="game-container" style="display:flex;align-items:center;justify-content:center;height:100%;color:#FFD700;font-size:20px;">Failed to load game screen. Please refresh.</div>';
    }


    async initializeManagers() {
        // Initialize card manager
        if (window.CardManager) {
            this.cardManager = new CardManager();
            await this.cardManager.loadCards();
        } else {
            throw new Error('CardManager not available');
        }

        // Initialize sound manager - use global instance if available
        if (window.SoundManager) {
            if (window.globalSoundManager) {
                this.soundManager = window.globalSoundManager;
            } else {
                this.soundManager = new SoundManager();
                this.soundManager.setAsGlobalInstance();
            }
        } else {
            console.warn('SoundManager not available');
        }
    }

    async onBeforeShow(data) {
        if (data && data.resume) {
            await this._resumeAdventureRun();
        } else {
            await this._startNewAdventureRun(data);
        }
    }

    async _startNewAdventureRun(data) {
        // Reset state for a new run
        this.playerHand = [];
        this.currentMana = 1;
        this.maxMana = 1;
        this.playerHealth = 30;
        this.maxHealth = 30;
        this.playerShield = 0;
        this.currentTurn = 1;
        this.currentWave = 0;
        this.enemies = [];
        this.enemyIdCounter = 1;
        this.gameState = 'playing';
        this.isPlayerTurn = true;
        this.totalEnemiesKilled = 0;
        this.selectedCard = null;
        this.selectedCardIndex = null;
        this.gameXPAccumulator = 0;
        this._pendingWaveTransition = false;
        this._spellsCastThisTurn = 0;
        this._turnStartHealth = 30;
        this._combatReactions = 0;
        this._combatFrozenEnemies = new Set();
        this._combatEnemiesFrozenThisTurn = 0;
        this._currentDeckId = null;
        this.actionHistoryComp?.clear();

        // Hide game over overlay if visible from previous run
        this.gameOverOverlay.hide();

        // Clear any saved adventure state
        AdventureStateManager.clearState();

        let deckId = 'starter_deck';
        if (data && data.deckId) {
            deckId = data.deckId;
        }

        // Ensure active class is set (from deck if available)
        if (this.cardManager) {
            let deck = this.cardManager.deckStorage.getDeck(deckId);
            if (deck && deck.class) {
                ClassManager.setActiveClass(deck.class);
            }

            let success = this.cardManager.loadDeck(deckId);
            if (success) {
                console.log('Loaded deck for adventure: ' + deckId);
            } else {
                console.warn('Failed to load deck ' + deckId + ', using starter deck');
                this.cardManager.loadDeck('starter_deck');
            }
            this._currentDeckId = deckId;
            this.runDeckCards = [...this.cardManager.currentDeck];
            this.deckUpgrades = {};
            this.additionalCards = [];
        }
        
        // Spawn initial enemies for wave 1
        this.spawnInitialEnemies();
        this.updateUI();
        this.updateHistoryDisplay();

        // Now that deck is loaded, create cards and start mulligan
        this.createSpellCards();
        this.renderPlayerHand();
        this.updateDeckTracker();

        let _this = this;
        this.gameState = 'mulligan';
        this.isPlayerTurn = false;
        this.mulliganComp.start(this.playerHand, {
            returnCards: function(cards) { _this.cardManager.returnCardsToDeck(cards); },
            drawCards: function(count) {
                let drawn = [];
                for (var i = 0; i < count; i++) {
                    let card = _this.cardManager.getRandomCard();
                    if (card) drawn.push(card);
                }
                return drawn;
            }
        }, {
            onComplete: function(newHand) {
                _this.playerHand = newHand;
                _this.gameState = 'playing';
                _this.isPlayerTurn = true;
                _this.renderPlayerHand();
                _this.updateDeckTracker();
                _this.updateUI();
                _this.addToHistory('Mulligan complete - Game begins!', true);
            }
        });
    }

    async _resumeAdventureRun() {
        let savedState = AdventureStateManager.getState();
        if (!savedState || savedState.phase !== 'adventure') {
            console.log('No saved adventure state found, starting fresh');
            await this._startNewAdventureRun({ deckId: 'starter_deck' });
            return;
        }

        console.log('Resuming adventure run, wave ' + savedState.currentWave);

        this._currentDeckId = savedState.deckId || 'starter_deck';

        // Restore deck state
        if (this.cardManager) {
            this.cardManager.loadDeck(this._currentDeckId);
            this.cardManager.remainingDeck = savedState.remainingDeck || [];

            let deck = this.cardManager.deckStorage.getDeck(this._currentDeckId);
            if (deck && deck.class) {
                ClassManager.setActiveClass(deck.class);
            }
        }

        // Restore game state
        this.currentWave = savedState.currentWave || 1;
        this.currentTurn = savedState.currentTurn || 1;
        this.playerHealth = savedState.playerHealth != null ? savedState.playerHealth : 30;
        this.maxHealth = savedState.maxHealth || GameConstants.MAX_HEALTH;
        this.playerShield = savedState.playerShield || 0;
        this.currentMana = savedState.currentMana || 1;
        this.maxMana = savedState.maxMana || 1;
        this.totalEnemiesKilled = savedState.totalEnemiesKilled || 0;
        this.gameXPAccumulator = savedState.gameXPAccumulator || 0;
        this.enemies = savedState.enemies || [];
        this.enemyIdCounter = savedState.enemyIdCounter || 1;
        this.playerHand = savedState.playerHand || [];
        this.runDeckCards = savedState.runDeckCards || [...this.cardManager.currentDeck];
        this.deckUpgrades = savedState.deckUpgrades || {};
        this.additionalCards = savedState.additionalCards || [];
        this.selectedCard = null;
        this.selectedCardIndex = null;
        this.gameState = 'playing';
        this.isPlayerTurn = true;
        this._pendingWaveTransition = false;

        // Hide overlays
        this.gameOverOverlay.hide();
        let roundOverlay = this.element.querySelector('#round-overlay');
        if (roundOverlay) roundOverlay.classList.add('hidden');

        // Restore UI
        this.renderPlayerHand();
        this.renderEnemies();
        this.updateUI();
        this.updateDeckTracker();
        this.updateHistoryDisplay();
        this.updateGameStatus('Your Turn');
    }

    async initializeGame() {
        // Initialize UI toggles
        this.sidebarManager.init();
        
        // Initialize audio
        this.audioCtrl.init();
        this.audioCtrl.updateButtons(this.headerComp);
    }

    bindEvents() {
        // Card and enemy click events
        this.addEventListenerSafe(document, 'click', (e) => {
            // Start background music on first click
            this.startBackgroundMusicIfNeeded();
            
            if (e.target.closest('.card')) {
                const card = e.target.closest('.card');
                this.handleCardClick(card);
            }
            
            if (e.target.closest('.enemy')) {
                const enemy = e.target.closest('.enemy');
                this.handleEnemyClick(enemy);
            }
        });

        // End turn button
        this.addEventListenerSafe(
            this.element.querySelector('#end-turn'),
            'click',
            () => {
                this.soundManager?.play('button_click');
                this.endTurn();
            }
        );

        // HP to Mana button (Ombrelumiere)
        this.addEventListenerSafe(
            this.element.querySelector('#hp-to-mana-btn'),
            'click',
            () => this.handleHpToMana()
        );

        // Upgrade choice clicks
        const upgradeChoices = this.element.querySelector('#upgrade-choices');
        if (upgradeChoices) {
            this.addEventListenerSafe(upgradeChoices, 'click', (e) => {
                const choiceEl = e.target.closest('.upgrade-choice');
                if (choiceEl && this.roundTransitioning) {
                    this.handleChoiceClick(parseInt(choiceEl.dataset.index));
                }
            });
        }

        // Animation system is working properly!

        // Card hover effects
        this.addEventListenerSafe(document, 'mouseover', (e) => {
            if (e.target.closest('.card')) {
                this.showCardDetails(e.target.closest('.card'));
            }
        });

        // Enemy hover: show info panel
        this.addEventListenerSafe(document, 'mouseover', (e) => {
            let enemyEl = e.target.closest('.enemy');
            if (enemyEl) {
                let enemyId = parseInt(enemyEl.dataset.enemyId);
                let enemy = this.enemies.find(function(e) { return e.id === enemyId; });
                if (enemy && this.enemyInfoPanel) {
                    this.enemyInfoPanel.update(enemy);
                }
            }
        });

        // Window resize handler for sidebar visibility
        this.addEventListenerSafe(window, 'resize', () => {
            this.sidebarManager.handleResize();
        });
    }

    handleHpToMana() {
        if (ClassManager.getActiveClassId() !== 'ombrelumiere') return;
        if (!ClassManager.canUseHpToMana()) return;
        if (this.playerHealth <= 2) {
            this.showMessage('Not enough health!');
            return;
        }
        if (this.currentMana >= 10) {
            this.showMessage('Mana is already full!');
            return;
        }
        ClassManager.useHpToMana();
        this.playerHealth -= 2;
        this.currentMana = Math.min(this.currentMana + 1, GameConstants.MAX_MANA);
        this.updateUI();
        this._updateHpToManaButton();
        let heroEl = this.element.querySelector('.hero-portrait');
        if (heroEl && this.visualEffects) {
            this.visualEffects.showDamageNumber(heroEl, 2);
            this.visualEffects.showManaBoostEffect(this.element.querySelector('#current-mana'));
        }
        this.addToHistory('\u{1F489} Sacrifice 2 HP for 1 Mana', true);
    }

    async onAfterShow() {
        // Stop any existing background music from other screens
        if (this.soundManager) {
            this.soundManager.stopBackgroundMusic();
        }
        
        // Start background music if needed
        this.startBackgroundMusicIfNeeded();
        
        // Update audio button states
        this.audioCtrl.updateButtons(this.headerComp);
        
        // Update sidebar visibility
        this.sidebarManager.updateVisibility();
    }

    // Game Logic Methods (extracted from original script.js)
    createSpellCards() {
        // Get starting hand from deck (4 cards for mulligan)
        this.playerHand = this.cardManager.getStartingHand(4);
        
        // Set initial game state to mulligan phase
        this.gameState = 'mulligan';
        this.isPlayerTurn = false; // Disable normal gameplay during mulligan
    }

    spawnInitialEnemies() {
        this.currentWave = 1;
        this.spawnWave(this.currentWave);
    }

    spawnWave(wave) {
        this.enemies = [];
        this.currentWave = wave;

        // Boss every 10 waves
        if (wave % 10 === 0 && typeof getRandomBoss === 'function') {
            let bossTemplate = getRandomBoss();
            let boss = {
                id: this.enemyIdCounter++,
                name: bossTemplate.name,
                art: bossTemplate.art,
                health: bossTemplate.health,
                maxHealth: bossTemplate.health,
                attack: bossTemplate.attack,
                ability: bossTemplate.ability || null,
                isBoss: true,
                bossId: bossTemplate.id,
                bossMechanics: bossTemplate.bossMechanics,
                isDying: false,
                resurrected: false,
                venomStacks: 0
            };
            this.enemies.push(boss);
            this.renderEnemies();
            this.addToHistory('👑 BOSS: ' + boss.name + ' appears!', false);
            return;
        }

        // Enemy count: 2-3 base, +1 every 10 waves
        let baseCount = 2;
        let bonusCount = Math.floor(wave / 10);
        let enemyCount = Math.min(7, baseCount + bonusCount + Math.floor(Math.random() * 2));

        // Scaling bonuses
        let hpBonus = Math.floor(wave / 10);
        let atkBonus = Math.floor(wave / 20);

        let enemyTypes = [
            { name: "Goblin", art: "👹", health: 3, attack: 2 },
            { name: "Orc", art: "👿", health: 5, attack: 3 },
            { name: "Skeleton", art: "💀", health: 2, attack: 1 },
            { name: "Wolf", art: "🐺", health: 4, attack: 2 },
            { name: "Bandit", art: "🗡️", health: 3, attack: 2 },
            { name: "Spider", art: "🕷️", health: 2, attack: 1 },
            { name: "Dark Mage", art: "🧙‍♂️", health: 4, attack: 3 },
            { name: "Minotaur", art: "🐂", health: 6, attack: 4 },
            { name: "Wraith", art: "👻", health: 3, attack: 2 },
            { name: "Gargoyle", art: "🗿", health: 5, attack: 2 },
            { name: "Demon", art: "😈", health: 4, attack: 3 },
            { name: "Vampire", art: "🧛", health: 4, attack: 3 }
        ];

        for (var i = 0; i < enemyCount; i++) {
            let type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            let ability = typeof getRandomAbilityChance === 'function' ? getRandomAbilityChance(this.currentWave) : null;
            this.enemies.push({
                id: this.enemyIdCounter++,
                name: type.name,
                art: type.art,
                health: type.health + hpBonus,
                maxHealth: type.health + hpBonus,
                attack: type.attack + atkBonus,
                ability: ability,
                divineShieldActive: ability === 'divineShield' ? true : undefined,
                shrouded: ability === 'shroud' ? false : undefined
            });
        }

        this.renderEnemies();
    }

    onWaveVictory() {
        let newWave = this.currentWave + 1;

        // Disable end turn button during transition
        let btn = this.element.querySelector('#end-turn');
        if (btn) btn.disabled = true;

        // Heal between waves
        let healAmount = CombatEngineComponent.calculateHealAmount(
            newWave, this.playerHealth, this.maxHealth, this.getMinHealBonus()
        );
        if (healAmount > 0) {
            this.playerHealth = Math.min(this.maxHealth, this.playerHealth + healAmount);
        }

        // Max HP upgrade at milestones
        let hpIncrease = this.shouldIncreaseMaxHP();
        if (hpIncrease) {
            this.maxHealth += 10;
        }

        // Increment wave now
        this.currentWave = newWave;

        // Save state
        this.saveGameState();

        // Sync deck upgrades and show upgrade overlay
        this.showAddCardPhase(healAmount, hpIncrease);
    }

    startNextWave() {
        // Reset mana to 1 for fresh start (ramps each turn from here)
        this.currentTurn = 1;
        this.maxMana = 1;
        this.currentMana = 1;

        // Build deck with upgrades and draw hand
        if (this.cardManager) {
            const upgradedCards = this.runDeckCards.map(card =>
                ArenaStateManager.getUpgradedCard({ ...card }, this.deckUpgrades)
            );
            this.cardManager.currentDeck = upgradedCards;
            this.cardManager.resetDeck();
            this.playerHand = this.cardManager.drawMultipleCardsFromDeck(4);
        }

        // Short delay before spawning next wave
        let _this = this;
        setTimeout(function() {
            _this.spawnWave(_this.currentWave);
            _this.renderPlayerHand();
            _this.updateUI();
            _this.updateDeckTracker();
            _this.isPlayerTurn = true;

            let endTurnBtn = _this.element.querySelector('#end-turn');
            if (endTurnBtn) endTurnBtn.disabled = false;

            // Save state after wave spawn for resume support
            _this.saveAdventureState();
        }, 1500);
    }

    renderEnemies() {
        let firstAlive = null;
        for (var i = 0; i < this.enemies.length; i++) {
            if (!this.enemies[i].isDying && this.enemies[i].health > 0) {
                firstAlive = this.enemies[i];
                break;
            }
        }
        if (this.enemyInfoPanel) {
            this.enemyInfoPanel.update(firstAlive);
        }
        let dyingEnemies = this.enemies.filter(function(e) { return e.isDying; });
        if (dyingEnemies.length === 0) {
            this.enemyBoard.renderEnemies(this.enemies);
        } else {
            // Selective update: only update non-dying enemies
            this.enemies.forEach(enemy => {
                if (!enemy.isDying) {
                    const existingElement = this.enemyBoard.container.querySelector(`[data-enemy-id="${enemy.id}"]`);
                    if (existingElement) {
                        const healthDiv = existingElement.querySelector('.enemy-health');
                        if (healthDiv) healthDiv.textContent = enemy.health;
                    } else {
                        const el = this.enemyBoard.createEnemyElement(enemy);
                        this.enemyBoard.container.appendChild(el);
                    }
                }
            });
            this.enemyBoard.updateAllStatusOverlays(this.enemies);
        }
    }

    // UI Management Methods
    async backToMenu() {
        this.soundManager?.play('button_click');
        
        const confirmExit = confirm('Are you sure you want to return to the main menu? Your progress will be saved.');
        if (confirmExit) {
            // Save current state before leaving (mid-wave save)
            this.saveAdventureState();
            
            // Stop background music before leaving
            if (this.soundManager) {
                this.soundManager.stopBackgroundMusic();
            }
            
            // Navigate back to main menu
            await this.navigateTo('mainmenu');
        }
    }

    saveGameStats() {
        // Save current game stats to localStorage
        const currentBest = parseInt(localStorage.getItem('bestWave') || '0');
        if (this.currentWave > currentBest) {
            localStorage.setItem('bestWave', this.currentWave.toString());
        }
        
        // Save total spells cast (include spells from the current/last turn)
        var totalSpells = this._totalSpellsCast + (this._spellsCastThisTurn || 0);
        var currentSpellsCast = parseInt(localStorage.getItem('spellsCast') || '0');
        localStorage.setItem('spellsCast', (currentSpellsCast + totalSpells).toString());
    }

    saveAdventureState() {
        if (!this.cardManager || this.gameState === 'mulligan') return;
        let state = {
            phase: 'adventure',
            deckId: this._currentDeckId,
            currentWave: this.currentWave,
            currentTurn: this.currentTurn,
            playerHealth: this.playerHealth,
            maxHealth: this.maxHealth,
            playerShield: this.playerShield,
            currentMana: this.currentMana,
            maxMana: this.maxMana,
            totalEnemiesKilled: this.totalEnemiesKilled,
            gameXPAccumulator: this.gameXPAccumulator,
            enemies: this.enemies.map(function(e) {
                return {
                    id: e.id,
                    name: e.name,
                    art: e.art,
                    health: e.health,
                    maxHealth: e.maxHealth,
                    attack: e.attack,
                    ability: e.ability,
                    divineShieldActive: e.divineShieldActive,
                    shrouded: e.shrouded,
                    isDying: e.isDying,
                    isBoss: e.isBoss,
                    skipAttack: e.skipAttack,
                    bossMechanics: e.bossMechanics
                };
            }),
            enemyIdCounter: this.enemyIdCounter,
            playerHand: JSON.parse(JSON.stringify(this.playerHand)),
            remainingDeck: JSON.parse(JSON.stringify(this.cardManager.remainingDeck)),
            runDeckCards: JSON.parse(JSON.stringify(this.runDeckCards)),
            deckUpgrades: JSON.parse(JSON.stringify(this.deckUpgrades)),
            additionalCards: JSON.parse(JSON.stringify(this.additionalCards || [])),
            runResult: null
        };
        AdventureStateManager.saveState(state);
    }

    startBackgroundMusicIfNeeded() {
        if (!this.backgroundMusicStarted && this.soundManager) {
            // Always stop any existing music first to prevent overlapping
            this.soundManager.stopBackgroundMusic();
            
            this.backgroundMusicStarted = true;
            
            // Check if music is enabled in localStorage before auto-starting
            const musicEnabled = localStorage.getItem('musicEnabled');
            const shouldPlayMusic = musicEnabled === null || musicEnabled === 'true';
            
            if (shouldPlayMusic) {
                setTimeout(() => {
                    // Double-check that no music is playing before starting
                    if (!this.soundManager.backgroundMusicPlaying) {
                        this.soundManager.playBackgroundMusic();
                        this.audioCtrl.updateButtons(this.headerComp);
                    }
                }, 500);
            }
        }
    }

    // Card and Enemy Interaction Methods
    onCardSelected(card, handIndex) {
        this.soundManager?.play('card_select');
        if (card.targetType === 'self' || card.targetType === 'all' || card.targetType === 'random') {
            this.castSpell(card, handIndex);
        } else {
            this.enableEnemyTargeting();
            this.showTargetingInstruction(`🎯 Select a target for ${card.name}!`);
        }
    }

    onEnemyTargeted(clickedEnemy, enemyId) {
        let _this = this;
        setTimeout(function() {
            _this.castSpell(_this.selectedCard, _this.selectedCardIndex, enemyId);
        }, 200);
    }

    onAfterCast(card, handIndex, targetEnemyId) {
        // Archimage: draw from spell count
        if (ClassManager.shouldDrawFromSpellCount()) {
            this.drawCard();
            this.addToHistory('\uD83D\uDD2E Spell counter complete! Draw 1', true);
            this.showMessage('Spell counter complete! Draw 1');
        }
    }

    getCastResolutionDelay() {
        return 500;
    }

    applySpellEffect(card, targetEnemyId) {
        // Get spell effect type for visual effects
        const spellType = VisualEffectsComponent.getSpellEffectType(card.id);
        
        switch(card.targetType) {
            case 'single':
                if (targetEnemyId) {
                    const enemy = this.enemies.find(e => e.id === targetEnemyId);
                    const enemyEl = this.element.querySelector(`[data-enemy-id="${targetEnemyId}"]`);
                    this.visualEffects.createSpellImpact(enemyEl, spellType);
                    this.applyDamageWithElement(targetEnemyId, card.damage, card.element || spellType);
                    if (enemy) {
                        this.addToHistory(`${card.art} - ${card.damage} ${enemy.art}`, true);
                    }
                    // Lifesteal
                    if (card.lifesteal && card.damage > 0) {
                        this.playerHealth = Math.min(this.maxHealth || GameConstants.MAX_HEALTH, this.playerHealth + card.damage);
                        const playerHero = this.element.querySelector('.player-hero');
                        if (playerHero && this.visualEffects) {
                            this.visualEffects.createHealingEffect(playerHero);
                            this.visualEffects.showHealingNumber(playerHero, card.damage);
                        }
                        this.addToHistory(`+${card.damage} ❤️ (lifesteal)`, true);
                    }
                    // Play impact sound with delay
                    setTimeout(() => {
                        this.soundManager?.playSpellSound(card.id, 'impact');
                    }, 800);

                    SpellResolverComponent.resolveChainLightning(this, card, spellType, targetEnemyId, (chainEnemy, chainEl, adjDmg) => {
                        this.visualEffects.createSpellImpact(chainEl, spellType);
                        this.applyDamageWithElement(chainEnemy.id, adjDmg, card.element || spellType, true);
                        this.addToHistory(`\u26A1 ${adjDmg} ${chainEnemy.art} (chain)`, true);
                    });
                }
                break;
                
            case 'all':
                // Handle damageFormula (e.g. missingHp for Shadow Explosion)
                let aoeDamage = card.damageFormula === 'missingHp'
                    ? SpellResolverComponent.getFormulaDamage(this, card)
                    : (card.damage || 0);
                this.addToHistory(`${card.art} - ${aoeDamage} 🌍`, true);
                if (card.damageFormula === 'missingHp') {
                    this.addToHistory('Missing HP: ' + ((this.maxHealth || GameConstants.MAX_HEALTH) - this.playerHealth) + ' -> ' + aoeDamage + ' dmg', true);
                }
                // Create a copy of enemies array to avoid modification during iteration
                const enemiesSnapshot = SpellResolverComponent.resolveAoe(this, (enemy, enemyEl) => {
                    this.visualEffects.createSpellImpact(enemyEl, spellType);
                    this.applyDamageWithElement(enemy.id, aoeDamage, card.element || spellType);
                    // Play impact sounds with slight delay
                    setTimeout(() => {
                        this.soundManager?.playSpellSound(card.id, 'impact');
                    }, 300);
                });
                let totalDamage = enemiesSnapshot.reduce(function(sum, enemy) {
                    return sum + Math.min(aoeDamage, enemy.health || GameConstants.ENEMY_DAMAGE_CAP);
                }, 0);
                // Lifesteal for AOE
                if (card.lifesteal && totalDamage > 0) {
                    let self = this;
                    setTimeout(function() {
                        self.playerHealth = Math.min(self.maxHealth || GameConstants.MAX_HEALTH, self.playerHealth + totalDamage);
                        let playerHero = self.element.querySelector('.player-hero');
                        if (playerHero && self.visualEffects) {
                            self.visualEffects.createHealingEffect(playerHero);
                            self.visualEffects.showHealingNumber(playerHero, totalDamage);
                        }
                        self.addToHistory(`+${totalDamage} ❤️ (lifesteal)`, true);
                    }, enemiesSnapshot.length * 150 + 100);
                }
                const gameBoard = this.element.querySelector('.game-board');
                this.visualEffects.createScreenShake(gameBoard);
                this.soundManager?.play('screen_shake');
                // Copy mechanic (Arcane Explosion)
                if (card.copy) {
                    SpellResolverComponent.handleCopy(this, card);
                }
                break;
                
            case 'random':
                this.addToHistory(`${card.art} - ${card.damage}x${card.hits} 🌍`, true);
                
                // Track which enemies died during this spell to avoid duplicate death messages
                const enemiesKilledThisSpell = new Set();
                let totalLifestealDamage = 0;

                SpellResolverComponent.resolveRandom(this, card.hits, (enemy, enemyEl) => {
                    this.visualEffects.createSpellImpact(enemyEl, spellType);

                    // Check if enemy will die from this hit
                    const target = this.enemies.find(e => e.id === enemy.id);
                    const willDie = target && (target.health - card.damage <= 0);
                    const alreadyMarkedDead = enemiesKilledThisSpell.has(enemy.id);

                    if (willDie && !alreadyMarkedDead) {
                        enemiesKilledThisSpell.add(enemy.id);
                        // Add death message for this enemy
                        setTimeout(() => {
                            this.addToHistory(`${target.art} dies`, true);
                        }, 1000);
                    }

                    // Damage enemy but skip automatic death history
                    this.applyDamageWithElement(enemy.id, card.damage, card.element || spellType, true);
                    totalLifestealDamage += Math.min(card.damage, (target ? target.health : card.damage));
                    this.soundManager?.playSpellSound(card.id, 'impact');
                });
                break;
                
            case 'self':
                let message = '';

                // Handle selfDamage (Ombrelumiere - Dark Pact)
                if (card.selfDamage) {
                    let currentHealth = this.playerHealth;
                    this.playerHealth -= card.selfDamage;
                    let playerHeroEl = this.element.querySelector('.hero-portrait');
                    if (this.visualEffects && playerHeroEl) {
                        this.visualEffects.showDamageNumber(playerHeroEl, card.selfDamage);
                    }
                    this.addToHistory(`${card.art} - Lose ${card.selfDamage} HP`, true);
                    message += `Lose ${card.selfDamage} health! `;
                }
                
                // Handle healing
                if (card.healing) {
                    this.playerHealth = Math.min(this.maxHealth || GameConstants.MAX_HEALTH, this.playerHealth + card.healing);
                    const playerHero = this.element.querySelector('.player-hero');
                    if (playerHero && this.visualEffects) {
                        this.visualEffects.createHealingEffect(playerHero);
                        this.visualEffects.showHealingNumber(playerHero, card.healing);
                    }
                    this.addToHistory(`${card.art} - +${card.healing} ❤️`, true);
                    message += `${card.name} heals you for ${card.healing}! `;

                    // Quest tracking: healing done
                    if (window.QuestManager) {
                        QuestManager.incrementStat('healingDone', card.healing);
                    }
                }
                
                // Handle card draw
                if (card.cardDraw) {
                    this.drawMultipleCards(card.cardDraw);
                    this.addToHistory(`${card.art} - +${card.cardDraw} 📖`, true);
                    message += `Draw ${card.cardDraw} cards! `;
                }
                
                // Handle mana boost
                if (card.manaBoost) {
                    this.currentMana += card.manaBoost;
                    const manaElement = this.element.querySelector('#current-mana');
                    if (manaElement && this.visualEffects) {
                        this.visualEffects.showManaBoostEffect(manaElement);
                    }
                    this.addToHistory(`${card.art} - +${card.manaBoost} 💎`, true);
                    message += `+${card.manaBoost} mana this turn! `;
                }
                
                // Handle shield
                if (card.shield) {
                    this.playerShield += card.shield;
                    const playerHero = this.element.querySelector('.player-hero');
                    if (playerHero && this.visualEffects) {
                        this.visualEffects.createShieldEffect(playerHero);
                        this.visualEffects.showShieldNumber(playerHero, card.shield);
                    }
                    this.addToHistory(`${card.art} - +${card.shield} 🛡️`, true);
                    message += `Gain ${card.shield} shield! `;

                    // Quest tracking: shield gained
                    if (window.QuestManager) {
                        QuestManager.incrementStat('shieldGained', card.shield);
                    }

                    // Achievement tracking: max shield in combat
                    if (window.AchievementManager) {
                        let maxShield = AchievementManager.getCombatStat('maxShieldInCombat') || 0;
                        if (this.playerShield > maxShield) {
                            AchievementManager.setCombatStat('maxShieldInCombat', this.playerShield);
                        }
                    }
                }
                
                // Handle static draw (Electromancien)
                if (card.id === 'electro_static_draw') {
                    const shockedEnemies = this.enemies.filter(function(e) {
                        return !e.isDying && e.health > 0 && ElementalReactionsManager.hasStatus(e, 'shocked');
                    });
                    if (shockedEnemies.length > 0) {
                        this.drawMultipleCards(shockedEnemies.length);
                        this.addToHistory(`\u26A1 +${shockedEnemies.length} \uD83D\uDCD6 (static draw)`, true);
                        message += `Draw ${shockedEnemies.length} cards! `;
                    } else {
                        this.addToHistory(`\u26A1 No Electrified enemies`, true);
                        message += 'No Electrified enemies! ';
                    }
                }

                // Handle recall (Archimage - Deja Vu)
                if (card.recall) {
                    let recalled = SpellResolverComponent.handleRecall(this);
                    if (recalled) {
                        message += ' Previous spell recalled! ';
                    } else {
                        message += ' No previous spell to recall! ';
                    }
                }
                
                // Handle copy (post-resolution, e.g. if a self-targeting spell also has copy)
                if (card.copy) {
                    SpellResolverComponent.handleCopy(this, card);
                    message += ' Spell copied to hand! ';
                }

                this.soundManager?.playSpellSound(card.id, 'cast');
                this.showMessage(message.trim());
                break;
        }
    }

    applyDamageWithElement(enemyId, baseDamage, elementType, skipDeathHistory) {
        SpellResolverComponent.applyDamageWithElement(this, enemyId, baseDamage, elementType, skipDeathHistory);
    }

    awardEnemyKillXP(enemy) {
        this.gameXPAccumulator += 10;
        this.totalEnemiesKilled++;
    }

    setMaxHealth(value) {
        this.maxHealth = value;
    }

    drawMultipleCards(count) {
        for (let i = 0; i < count; i++) {
            if (this.playerHand.length < 10) {
                const newCard = this.cardManager.getRandomCard();
                if (newCard) {
                    this.playerHand.push(newCard);
                }
            }
        }
        this.renderPlayerHand();
        const handElement = this.element.querySelector('#player-hand');
        this.visualEffects.createCardDrawEffect(handElement);

        // Quest tracking: cards drawn
        if (window.QuestManager) {
            QuestManager.incrementStat('cardsDrawn', count);
        }

        // Achievement tracking: max hand size
        if (window.AchievementManager && this.playerHand.length > 0) {
            if (!AchievementManager.isUnlocked('full_hand')) {
                let maxSize = AchievementManager.getCombatStat('maxHandSize') || 0;
                if (this.playerHand.length > maxSize) {
                    AchievementManager.setCombatStat('maxHandSize', this.playerHand.length);
                }
            }
            if (!AchievementManager.isUnlocked('triple_copy')) {
                let _counts = {};
                for (var _i = 0; _i < this.playerHand.length; _i++) {
                    let _cid = this.playerHand[_i].id || this.playerHand[_i].cardId;
                    _counts[_cid] = (_counts[_cid] || 0) + 1;
                    if (_counts[_cid] >= 3) {
                        AchievementManager.setCombatStat('hasHad3CopiesOfSameCard', true);
                        break;
                    }
                }
            }
        }
    }

    onEndTurnWithNoEnemies() {
        this.isPlayerTurn = false;
        this.element.querySelector('#end-turn').disabled = true;
        this.updateGameStatus('Wave Complete!');
        this.checkGameEnd();
    }

    getCombatOptions() {
        return {
            intervalMs: 350,
            beforeAttack: (screen) => screen.processBossPreMechanics(),
            afterAttack: (screen) => screen.processBossPostMechanics(),
            onDefeat: () => this.gameOver(false),
            onPhaseEnd: () => this.startNewTurn()
        };
    }

    getOnTurnStart() {
        return () => this.updateGameStatus('Your Turn');
    }

    drawCard() {
        // Draw a new random spell card from CardManager
        if (this.playerHand.length < 10) {
            const newCard = this.cardManager.getRandomCard();
            if (newCard) {
                this.playerHand.push(newCard);
                this.renderPlayerHand();
                // Don't add natural card draw to history - happens every turn
            }
        }
        // Quest tracking: natural card draw
        if (window.QuestManager) {
            QuestManager.incrementStat('cardsDrawn', 1);
        }

        if (window.AchievementManager) {
            if (!AchievementManager.isUnlocked('full_hand')) {
                let maxSize = AchievementManager.getCombatStat('maxHandSize') || 0;
                if (this.playerHand.length > maxSize) {
                    AchievementManager.setCombatStat('maxHandSize', this.playerHand.length);
                }
            }
            if (!AchievementManager.isUnlocked('triple_copy')) {
                let _counts = {};
                for (var _i = 0; _i < this.playerHand.length; _i++) {
                    let _cid = this.playerHand[_i].id || this.playerHand[_i].cardId;
                    _counts[_cid] = (_counts[_cid] || 0) + 1;
                    if (_counts[_cid] >= 3) {
                        AchievementManager.setCombatStat('hasHad3CopiesOfSameCard', true);
                        break;
                    }
                }
            }
        }
    }

    checkGameEnd() {
        if (this._pendingWaveTransition) return;
        if (this.gameState === 'won' || this.gameState === 'lost') return;

        // Check for alive enemies
        let alive = this.enemies.filter(function(e) {
            return !e.isDying && e.health > 0;
        });
        if (alive.length > 0) return;

        // Check for dying enemies still playing death animation
        let dying = this.enemies.filter(function(e) {
            return e.isDying;
        });
        if (dying.length > 0) return;

        if (this.enemies.length === 0) {
            if (window.AchievementManager) {
                if (this.playerHealth >= (this.maxHealth || GameConstants.MAX_HEALTH)) {
                    AchievementManager.setCombatStat('hasWonWithoutDamage', true);
                }
                if (this.playerHealth === 1) {
                    AchievementManager.setCombatStat('hasWonAt1HP', true);
                }
            }
            // Quest tracking: wave survived
            if (window.QuestManager) {
                QuestManager.incrementStat('wavesSurvived', 1);
            }

            // All enemies confirmed dead -> wave victory
            this._pendingWaveTransition = true;
            setTimeout(() => {
                this._pendingWaveTransition = false;
                this.gameXPAccumulator += 25;
                this.onWaveVictory();
            }, 500);
        } else if (this.playerHealth <= 0) {
            this.gameOver(false);
        }
    }

    gameOver(playerWon) {
        if (this.gameState === 'won' || this.gameState === 'lost') {
            return;
        }

        this.gameState = 'lost';
        this.isPlayerTurn = false;
        let endTurnBtn = this.element.querySelector('#end-turn');
        if (endTurnBtn) endTurnBtn.disabled = true;

        this.updateGameStatus('Defeat!');
        this.soundManager?.play('defeat');

        // Save game stats
        this.saveGameStats();

        // Achievement tracking: game over (defeat)
        if (window.AchievementManager) {
            AchievementManager.incrementStat('totalGamesPlayed');
            AchievementManager.resetCombatStats();
        }

        // Clear saved state so the run can't be resumed
        AdventureStateManager.clearState();

        if (window.PlayerProgressionManager) {
            let totalXP = this.gameXPAccumulator + 20;
            PlayerProgressionManager.addXP(totalXP);
        }

        this.showEndRunScreen();
    }

    showEndRunScreen() {
        this.gameOverOverlay.show({
            isVictory: false,
            title: 'Defeated!',
            message: 'Your adventure has ended.'
        });
        this.gameOverOverlay.setStats(
            '<div>Waves reached: ' + this.currentWave + '</div>' +
            '<div>Enemies killed: ' + this.totalEnemiesKilled + '</div>' +
            '<div>Turns survived: ' + this.currentTurn + '</div>' +
            '<div>XP earned: ' + (this.gameXPAccumulator + 20) + '</div>'
        );
    }



    updateGameStatus(status) {
        const statusElement = this.element.querySelector('#game-status');
        if (statusElement) {
            statusElement.textContent = status;
        }
        if (this.headerComp) {
            this.headerComp.update({ status: status });
        }
    }

    updateUI() {
        this.element.querySelector('#current-mana').textContent = this.currentMana;
        this.element.querySelector('#player-health').textContent = `❤️ ${this.playerHealth}/${this.maxHealth}`;
        this.element.querySelector('#max-mana').textContent = `/${this.maxMana}`;
        if (this.headerComp) {
            this.headerComp.update({
                round: this.currentWave,
                enemies: this.enemies.length,
                status: this.element.querySelector('#game-status')?.textContent || ''
            });
        }
        
        // Update shield display
        const shieldElement = this.element.querySelector('#player-shield');
        if (shieldElement) {
            if (this.playerShield > 0) {
                shieldElement.textContent = `🛡️ ${this.playerShield}`;
                shieldElement.style.display = '';
            } else {
                shieldElement.style.display = 'none';
            }
        }
        
        // Update player health background color based on damage
        const healthElement = this.element.querySelector('#player-health');
        healthElement.classList.remove('health-critical', 'health-low', 'health-ok');
        if (this.playerHealth <= 10) {
            healthElement.classList.add('health-critical');
        } else if (this.playerHealth <= 20) {
            healthElement.classList.add('health-low');
        } else {
            healthElement.classList.add('health-ok');
        }
        
        // Update end turn button based on playable cards
        this.updateEndTurnButton();

        // Update Archimage counter and Ombrelumiere button
        this._updateArchimageCounter();
        this._updateHpToManaButton();
    }

    updateDeckTracker() {
        this.deckTracker.update();
    }

    updateHistoryDisplay() {
        this.actionHistoryComp.setEntries(this.actionHistory, this.currentTurn);
    }

    showCardDetails(cardElement) {
        cardElement.style.zIndex = '100';
    }

    getPlayerHealth() {
        return this.playerHealth;
    }

    getMaxHealth() {
        return this.maxHealth;
    }

    subtractPlayerHealth(amount) {
        this.playerHealth -= amount;
    }

    setPlayerHealth(value) {
        this.playerHealth = value;
    }

    getHeroSelector() {
        return '.player-hero';
    }

    handleBossPreMechanicsDeathCheck() {
        if (this.playerHealth <= 0) {
            this.gameOver(false);
        }
    }

    showMessage(message, type = 'info', duration = 2000) {
        super.showMessage(message, type, duration, '#end-turn');
    }

    getScreenClass() {
        return 'game-screen';
    }

    getScreenId() {
        return 'game';
    }
}

// Export to global scope
window.GameScreen = GameScreen;
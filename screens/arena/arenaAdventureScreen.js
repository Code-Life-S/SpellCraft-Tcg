class ArenaAdventureScreen extends GameplayScreenBase {
    // Enemy scaling constants (easy to tweak)
    static ENEMY_BASE_COUNT = 1;
    static ENEMY_COUNT_PER_ROUNDS = 4; // +1 enemy every N rounds
    static ENEMY_BASE_HP = 1;
    static ENEMY_HP_PER_ROUND = 0.5;
    static ENEMY_BASE_ATTACK = 1;
    static ENEMY_ATTACK_PER_ROUND = 0.3;

    constructor(screenManager) {
        super(screenManager);
        this.arenaState = null;
        this.arenaDeck = [];
        this.roundTransitioning = false;
        this.currentTurn = 0;
        this.arenaXPAccumulator = 0;
    }

    getPlayerHealth() {
        return this.arenaState ? this.arenaState.playerHealth : 0;
    }

    getMaxHealth() {
        return this.arenaState ? this.arenaState.maxHealth : 0;
    }

    getEndTurnButtonSelector() {
        return '#end-turn-btn';
    }

    getHistoryTurn() {
        return this.currentTurn || 1;
    }

    subtractPlayerHealth(amount) {
        if (this.arenaState) this.arenaState.playerHealth -= amount;
    }

    setPlayerHealth(value) {
        if (this.arenaState) this.arenaState.playerHealth = value;
    }

    getHeroSelector() {
        return '.hero-portrait';
    }

    handleBossPreMechanicsDeathCheck() {
    }

    async setupContent() {
        try {
            const html = await window.templateLoader.loadScreenTemplate('screens/arena', 'arenaAdventureScreen');
            this.element.innerHTML = html;
        } catch (error) {
            console.error('Failed to load arena adventure template:', error);
            this.element.innerHTML = this.getFallbackHTML();
        }

        await this.loadSharedCSS();

        // Create shared component instances
        this.headerComp = new GameHeaderComponent({
            mode: 'arena',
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
        this.sidebarManager = new SidebarManagerComponent(this.element, {
            getHistoryButton: () => this.headerComp?.getHistoryButton(),
            getDeckButton: () => this.headerComp?.getDeckButton()
        });
        this.audioCtrl = new AudioController(this.soundManager);
        this.gameOverOverlay = new GameOverOverlayComponent(this.element, {
            defaultTitle: 'Victory!',
            defaultMessage: 'You conquered the arena!',
            buttonText: 'Back to Menu',
            onButtonClick: () => {
                ArenaStateManager.clearState();
                this.navigateTo('mainmenu');
            }
        });
        let arenaGB = this.element.querySelector('.game-board');
        if (arenaGB) {
            arenaGB.appendChild(this.gameOverOverlay.render());
        }
        this.sidebarManager.init();
        this.audioCtrl.init();
        this.audioCtrl.updateButtons(this.headerComp);
        this.visualEffects = new VisualEffectsComponent(this.element);
        this.enemyBoard = new EnemyBoardComponent(this.element, '#enemy-area');
        this.enemyInfoPanel = new EnemyInfoPanelComponent(this.element, '#enemy-info-panel');
        this.mulliganComp = new MulliganComponent(this.element);
        this.playerHandComp = new PlayerHandComponent(this.element, '#player-hand');
        this.deckTracker = new DeckTrackerComponent(this.element, '.deck-tracker');
        this.actionHistoryComp = new ActionHistoryComponent(this.element, '#action-history');

        await this.initializeManagers();

        // Force .hero-stats to display flex (prevent CSS override issues)
        const heroStats = this.element.querySelector('.hero-stats');
        if (heroStats) {
            heroStats.style.cssText = 'display:flex!important;gap:15px!important;align-items:center!important;justify-content:center!important;flex-direction:row!important;';
        }

        // Set up deck tracker data sources
        this.deckTracker.setDataSources(
            () => ({ remainingCards: this.arenaDeck.length }),
            () => {
                const counts = {};
                this.arenaDeck.forEach(card => {
                    const key = card.id || card.name;
                    counts[key] = (counts[key] || 0) + 1;
                });
                return counts;
            },
            (id) => {
                // First try cardManager
                if (this.cardManager) {
                    const card = this.cardManager.getCardById(id);
                    if (card) return card;
                }
                // Fallback: find card directly from arenaDeck
                const found = this.arenaDeck.find(c => (c.id || c.name) === id);
                return found || null;
            }
        );

        // Load state - startRound is called in onBeforeShow to avoid double initialization
        const state = ArenaStateManager.getState();
        if (state && state.phase === 'adventure') {
            this.arenaState = state;
        } else {
            console.warn('No active arena adventure - will redirect on show');
        }
    }

    getFallbackHTML() {
        return '<div class="arena-adventure" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1a1a2e,#16213e);color:#FFD700;font-size:20px;">Failed to load arena. Please refresh.</div>';
    }

    async initializeManagers() {
        if (window.CardManager) {
            this.cardManager = new CardManager();
            await this.cardManager.loadCards();
        }
        if (window.SoundManager) {
            if (window.globalSoundManager) {
                this.soundManager = window.globalSoundManager;
            } else {
                this.soundManager = new SoundManager();
                this.soundManager.setAsGlobalInstance();
            }
        }
    }

    saveState() {
        delete this.arenaState.midRound;
        ArenaStateManager.saveState(this.arenaState);
    }

    saveMidRoundState() {
        this.arenaState.midRound = {
            saved: true,
            currentTurn: this.currentTurn,
            currentMana: this.currentMana,
            maxMana: this.maxMana,
            playerShield: this.playerShield,
            playerHand: this.playerHand.map(function(c) { return Object.assign({}, c); }),
            arenaDeck: this.arenaDeck.map(function(c) { return Object.assign({}, c); }),
            enemies: JSON.parse(JSON.stringify(this.enemies)),
            enemyIdCounter: this.enemyIdCounter
        };
        ArenaStateManager.saveState(this.arenaState);
    }

    restoreGame() {
        let snapshot = this.arenaState.midRound;
        if (!snapshot || !snapshot.saved) {
            this.startRound();
            return;
        }

        this.gameState = 'playing';
        this.isPlayerTurn = true;
        this.roundTransitioning = false;
        this.currentTurn = snapshot.currentTurn;
        this.currentMana = snapshot.currentMana;
        this.maxMana = snapshot.maxMana;
        this.playerShield = snapshot.playerShield;
        this.selectedCard = null;
        this.selectedCardIndex = null;
        this.phase = null;

        this.playerHand = snapshot.playerHand.map(function(c) { return Object.assign({}, c); });
        this.arenaDeck = snapshot.arenaDeck.map(function(c) { return Object.assign({}, c); });

        this.enemies = JSON.parse(JSON.stringify(snapshot.enemies)).filter(function(e) { return !(e.isDying && e.health <= 0); });
        this.enemyIdCounter = snapshot.enemyIdCounter;

        this.updateUI();
        this.renderPlayerHand();
        this.renderEnemies();

        let el = this.element;
        let endTurnBtn = el.querySelector('#end-turn-btn');
        if (endTurnBtn) endTurnBtn.disabled = false;

        if (this.headerComp) {
            this.headerComp.update({
                round: this.arenaState.currentRound,
                enemies: this.enemies.filter(function(e) { return !e.isDying; }).length,
                status: 'Your Turn - Round ' + this.arenaState.currentRound
            });
        }

        this.addToHistory('Arena run resumed - Round ' + this.arenaState.currentRound + ', Turn ' + this.currentTurn, true);
        this.audioCtrl.updateButtons(this.headerComp);
    }

    /* ------ ROUND MANAGEMENT ------ */

    startRound() {
        const round = this.arenaState.currentRound;
        this.gameState = 'playing';
        this.isPlayerTurn = true;
        this.roundTransitioning = false;
        this.currentTurn = 1;
        this.currentMana = 1;
        this.maxMana = 1;
        this.playerShield = this.arenaState.currentShield || 0;
        this.selectedCard = null;
        this.selectedCardIndex = null;
        this.phase = null;

        const handSize = ArenaStateManager.getHandSize(round);
        this.arenaDeck = this.buildShuffledDeck();
        this.playerHand = this.drawCards(handSize);
        this._checkHandAchievements();

        this.spawnEnemies(round);
        this.updateUI();
        this.renderPlayerHand();
        this.renderEnemies();

        const el = this.element;
        if (this.headerComp) {
            this.headerComp.update({ round: round, status: 'Your Turn - Round ' + round });
        }
        el.querySelector('#end-turn-btn').disabled = false;

        // Mulligan at the start of round 1
        if (round === 1) {
            let _this = this;
            this.gameState = 'mulligan';
            this.isPlayerTurn = false;
            this.mulliganComp.start(this.playerHand, {
                returnCards: function(cards) {
                    cards.forEach(function(c) { _this.arenaDeck.push(c); });
                    _this.shuffleArray(_this.arenaDeck);
                },
                drawCards: function(count) { return _this.drawCards(count); }
            }, {
                onComplete: function(newHand) {
                    _this.playerHand = newHand;
                    _this.gameState = 'playing';
                    _this.isPlayerTurn = true;
                    _this.renderPlayerHand();
                    _this.updateUI();
                    _this._checkHandAchievements();
                    _this.addToHistory('Mulligan complete - Round ' + _this.arenaState.currentRound + ' begins!', true);
                }
            });
        }
    }

    buildShuffledDeck() {
        const deck = this.arenaState.arenaCards.map(card => {
            return ArenaStateManager.getUpgradedCard({ ...card }, this.arenaState.deckUpgrades);
        });
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        return deck;
    }

    drawCards(count) {
        const drawn = [];
        for (let i = 0; i < count; i++) {
            if (this.arenaDeck.length === 0) break;
            const card = this.arenaDeck.pop();
            drawn.push({ ...card, instanceId: card.instanceId });
        }
        return drawn;
    }

    _checkHandAchievements() {
        if (!window.AchievementManager) return;
        if (!AchievementManager.isUnlocked('full_hand')) {
            let maxSize = AchievementManager.getCombatStat('maxHandSize') || 0;
            if (this.playerHand.length > maxSize) {
                AchievementManager.setCombatStat('maxHandSize', this.playerHand.length);
            }
        }
        if (!AchievementManager.isUnlocked('triple_copy')) {
            let counts = {};
            for (var i = 0; i < this.playerHand.length; i++) {
                let cid = this.playerHand[i].id || this.playerHand[i].cardId;
                counts[cid] = (counts[cid] || 0) + 1;
                if (counts[cid] >= 3) {
                    AchievementManager.setCombatStat('hasHad3CopiesOfSameCard', true);
                    break;
                }
            }
        }
    }

    /* ------ ENEMY SYSTEM ------ */

    spawnEnemies(round) {
        this.enemies = [];
        this.enemyIdCounter = 1;

        // Boss round at round 12 (or test boss override)
        if (round >= 12 && typeof getRandomBoss === 'function') {
            let bossTemplate;
            if (this.arenaState && this.arenaState.testBossId) {
                let testId = this.arenaState.testBossId;
                bossTemplate = BOSSES.find(function(b) { return b.id === testId; }) || getRandomBoss();
            } else {
                bossTemplate = getRandomBoss();
            }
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
            return;
        }

        let count = ArenaAdventureScreen.ENEMY_BASE_COUNT + Math.floor(round / ArenaAdventureScreen.ENEMY_COUNT_PER_ROUNDS);

        let enemyTypes = [
            { name: 'Goblin', art: '👹' },
            { name: 'Skeleton', art: '💀' },
            { name: 'Spider', art: '🕷️' },
            { name: 'Bandit', art: '🗡️' },
            { name: 'Wolf', art: '🐺' },
            { name: 'Dark Mage', art: '🧙‍♂️' },
            { name: 'Orc', art: '👿' },
            { name: 'Gargoyle', art: '🗿' },
            { name: 'Demon', art: '😈' },
            { name: 'Wraith', art: '👻' },
            { name: 'Vampire', art: '🧛' },
            { name: 'Minotaur', art: '🐂' }
        ];

        for (var i = 0; i < count; i++) {
            let baseHp = Math.round(ArenaAdventureScreen.ENEMY_BASE_HP + (round * ArenaAdventureScreen.ENEMY_HP_PER_ROUND) + (Math.random() * 3 - 1));
            let baseAttack = Math.max(1, Math.round(ArenaAdventureScreen.ENEMY_BASE_ATTACK + (round * ArenaAdventureScreen.ENEMY_ATTACK_PER_ROUND) + (Math.random() * 2 - 1)));
            let type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            let ability = typeof getAbilityForRound === 'function' ? getAbilityForRound(round) : null;
            this.enemies.push({
                id: this.enemyIdCounter++,
                name: type.name,
                art: type.art,
                health: baseHp,
                maxHealth: baseHp,
                attack: baseAttack,
                isDying: false,
                ability: ability,
                divineShieldActive: ability === 'divineShield' ? true : undefined,
                shrouded: ability === 'shroud' ? false : undefined
            });
        }
    }

    /* ------ UI UPDATE ------ */

    updateUI() {
        const el = this.element;
        const hp = this.arenaState.playerHealth;
        const maxHp = this.arenaState.maxHealth;
        const shield = this.playerShield || 0;
        const aliveEnemies = this.enemies.filter(e => !e.isDying);

        // Player health
        const healthEl = el.querySelector('#player-health');
        if (healthEl) healthEl.textContent = '❤️ ' + hp + '/' + maxHp;

        // Shield
        const shieldEl = el.querySelector('#player-shield');
        if (shieldEl) {
            if (shield > 0) {
                shieldEl.classList.remove('hidden');
                shieldEl.textContent = '🛡️' + shield;
            } else {
                shieldEl.classList.add('hidden');
            }
        }

        // Mana
        el.querySelector('#current-mana').textContent = this.currentMana;
        el.querySelector('#max-mana').textContent = this.maxMana;

        // Header info
        if (this.headerComp) {
            let status;
            if (this.gameState === 'playing') {
                status = this.isPlayerTurn ? 'Your Turn - Round ' + this.arenaState.currentRound : 'Enemy Turn';
            } else {
                status = this.gameState === 'won' ? 'Round Complete!' : this.gameState === 'lost' ? 'Defeated' : 'Complete';
            }
            this.headerComp.update({
                round: this.arenaState.currentRound,
                enemies: aliveEnemies.length,
                status: status
            });
        }

        // Update end turn button state
        this.updateEndTurnButton();

        // Update deck tracker
        if (this.deckTracker) this.deckTracker.update();

        // Update Archimage counter and Ombrelumiere button
        this._updateArchimageCounter();
        this._updateHpToManaButton();
    }

    backToMenu() {
        this.soundManager?.play('button_click');
        if (confirm('Return to main menu? You can continue this arena run later.')) {
            this.saveMidRoundState();
            this.soundManager?.stopBackgroundMusic();
            this.navigateTo('mainmenu');
        }
    }

    renderEnemies() {
        this.enemyBoard.renderEnemies(this.enemies);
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
    }

    shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    /* ------ EVENTS ------ */

    bindEvents() {
        const q = (sel) => this.element.querySelector(sel);

        const endTurnBtn = q('#end-turn-btn');
        if (endTurnBtn) {
            this.addEventListenerSafe(endTurnBtn, 'click', () => this.endTurn());
        }

        // HP to Mana button (Ombrelumiere)
        const hpToManaBtn = q('#hp-to-mana-btn');
        if (hpToManaBtn) {
            this.addEventListenerSafe(hpToManaBtn, 'click', () => this.handleHpToMana());
        }

        this.addEventListenerSafe(this.element, 'click', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl && this.gameState === 'playing' && this.isPlayerTurn) {
                this.handleCardClick(cardEl);
            }
            const enemyEl = e.target.closest('.enemy');
            if (enemyEl && this.selectedCard) {
                this.handleEnemyClick(enemyEl);
            }
        });

        const upgradeChoices = q('#upgrade-choices');
        if (upgradeChoices) {
            this.addEventListenerSafe(upgradeChoices, 'click', (e) => {
                const choiceEl = e.target.closest('.upgrade-choice');
                if (choiceEl && this.roundTransitioning) {
                    this.handleChoiceClick(parseInt(choiceEl.dataset.index));
                }
            });
        }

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


    }

    onCardSelected(card, handIndex) {
        if (card.targetType === 'self' || card.targetType === 'all' || card.targetType === 'random') {
            this.castSpell(card, handIndex);
        } else {
            this.enableEnemyTargeting();
        }
    }

    onEnemyTargeted(clickedEnemy, enemyId) {
        this.castSpell(this.selectedCard, this.selectedCardIndex, enemyId);
    }

    /* ------ SPELL CASTING ------ */

    onAfterCast(card, handIndex, targetEnemyId) {
        // Copy mechanic (before splice so instanceId is preserved)
        if (card.copy) {
            SpellResolverComponent.handleCopy(this, card);
        }
        // Archimage: draw from spell count
        if (ClassManager.shouldDrawFromSpellCount()) {
            let drawn = this.drawCards(1);
            if (drawn.length > 0) {
                this.playerHand = this.playerHand.concat(drawn);
            }
            this.renderPlayerHand();
            this.updateUI();
            this._checkHandAchievements();
            this.addToHistory('\uD83D\uDD2E Spell counter complete! Draw 1', true);
        }
        const targetText = targetEnemyId ? ' on enemy ' + targetEnemyId : '';
        this.addToHistory('Cast ' + card.name + targetText, true);
    }

    applySpellEffect(card, targetEnemyId) {
        // Guard against stale effects after round transition
        if (this.roundTransitioning || this.gameState !== 'playing') return;

        this.soundManager?.playSpellSound(card.id, 'impact');
        const spellType = VisualEffectsComponent.getSpellEffectType(card.id);

        const guard = () => this.roundTransitioning || this.gameState !== 'playing';

        switch (card.targetType) {
            case 'single':
                if (targetEnemyId) {
                    const enemyEl = this.element.querySelector(`[data-enemy-id="${targetEnemyId}"]`);
                    this.visualEffects.createSpellImpact(enemyEl, spellType);
                    this.applyDamageWithElement(targetEnemyId, card.damage || 0, card.element || spellType);
                    if (card.lifesteal && card.damage > 0) {
                        this.applyLifesteal(card.damage);
                    }

                    SpellResolverComponent.resolveChainLightning(this, card, spellType, targetEnemyId, (chainEnemy, chainEl, adjDmg) => {
                        this.visualEffects.createSpellImpact(chainEl, spellType);
                        this.applyDamageWithElement(chainEnemy.id, adjDmg, card.element || spellType);
                    });
                }
                break;
            case 'all':
                // Handle damageFormula (e.g. missingHp for Shadow Explosion)
                let aoeDamage = card.damageFormula === 'missingHp'
                    ? SpellResolverComponent.getFormulaDamage(this, card)
                    : (card.damage || 0);
                const battlefieldEl = this.element.querySelector('.game-board');
                this.visualEffects.createScreenShake(battlefieldEl);
                let totalLifestealAll = 0;
                SpellResolverComponent.resolveAoe(this, (enemy, enemyEl) => {
                    this.visualEffects.createSpellImpact(enemyEl, spellType);
                    this.applyDamageWithElement(enemy.id, aoeDamage, card.element || spellType);
                    totalLifestealAll += Math.min(aoeDamage, enemy.health);
                }, guard);
                if (card.lifesteal && totalLifestealAll > 0) {
                    let selfAll = this;
                    setTimeout(function() {
                        selfAll.applyLifesteal(totalLifestealAll);
                    }, this.enemies.length * 150 + 100);
                }
                if (card.damageFormula === 'missingHp') {
                    this.addToHistory('Missing HP: ' + ((this.arenaState.maxHealth || GameConstants.MAX_HEALTH) - (this.arenaState.playerHealth || GameConstants.MAX_HEALTH)) + ' -> ' + aoeDamage + ' dmg', true);
                }
                break;
            case 'random':
                SpellResolverComponent.resolveRandom(this, (card.hits || 3), (enemy, enemyEl) => {
                    this.visualEffects.createSpellImpact(enemyEl, spellType);
                    this.applyDamageWithElement(enemy.id, card.damage || 1, card.element || spellType);
                }, guard);
                break;
            case 'self':
                if (card.damage && card.damage > 0) {
                    if (this.enemies.length > 0) {
                        const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
                        const enemyEl = this.element.querySelector(`[data-enemy-id="${target.id}"]`);
                        this.visualEffects.createSpellImpact(enemyEl, spellType);
                        this.applyDamageWithElement(target.id, card.damage, card.element || spellType);
                    }
                }

                // Handle selfDamage (Ombrelumiere - Dark Pact)
                if (card.selfDamage) {
                    this.arenaState.playerHealth -= card.selfDamage;
                    let heroElDmg = this.element.querySelector('.hero-portrait');
                    if (heroElDmg && this.visualEffects) {
                        this.visualEffects.showDamageNumber(heroElDmg, card.selfDamage);
                    }
                    this.addToHistory(card.art + ' Lose ' + card.selfDamage + ' HP', true);
                }

                if (card.healing) {
                    this.applyHeal(card.healing);
                }
                if (card.shield) {
                    this.playerShield += card.shield;
                    const heroEl = this.element.querySelector('.hero-portrait');
                    this.visualEffects.showShieldNumber(heroEl, card.shield);

                    // Achievement tracking: max shield in combat
                    if (window.AchievementManager) {
                        let maxShield = AchievementManager.getCombatStat('maxShieldInCombat') || 0;
                        if (this.playerShield > maxShield) {
                            AchievementManager.setCombatStat('maxShieldInCombat', this.playerShield);
                        }
                    }
                }

                // Static draw (Electromancien)
                if (card.id === 'electro_static_draw') {
                    const shockedEnemies = this.enemies.filter(function(e) {
                        return !e.isDying && e.health > 0 && ElementalReactionsManager.hasStatus(e, 'shocked');
                    });
                    if (shockedEnemies.length > 0) {
                        const drawn = this.drawCards(shockedEnemies.length);
                        if (drawn.length > 0) {
                            this.playerHand = this.playerHand.concat(drawn);
                        }
                        this.renderPlayerHand();
                        this.updateUI();
                        this._checkHandAchievements();
                    }
                }

                // Handle recall (Archimage - Deja Vu)
                if (card.recall) {
                    SpellResolverComponent.handleRecall(this);
                }
                break;
        }

        // Draw and mana boost apply regardless of target type
        if (card.cardDraw) {
            const drawn = this.drawCards(card.cardDraw);
            if (drawn.length > 0) {
                this.playerHand = this.playerHand.concat(drawn);
            }
            this.renderPlayerHand();
            this.updateUI();
            this._checkHandAchievements();
        }
        if (card.manaBoost) {
            this.currentMana = Math.min(this.currentMana + card.manaBoost, GameConstants.MAX_MANA);
            this.updateUI();
        }
    }

    applyLifesteal(amount) {
        this.arenaState.playerHealth = Math.min(this.arenaState.maxHealth, this.arenaState.playerHealth + amount);
        let heroEl = this.element.querySelector('.hero-portrait');
        if (heroEl) {
            this.visualEffects.showHealingNumber(heroEl, amount);
        }
        this.updateUI();
    }

    applyDamageWithElement(enemyId, baseDamage, elementType) {
        SpellResolverComponent.applyDamageWithElement(this, enemyId, baseDamage, elementType);
    }

    damageEnemyWithEffects(enemyId, damage) {
        let result = this.applyDamageToEnemy(enemyId, damage);
        if (!result) return;
        if (result.blocked || result.resurrected) return;

        let enemy = result.enemy;

        if (result.killed) {
            if (enemy.ability === 'sacrifice') {
                let allies = this.enemies.filter(function(e) { return e.id !== enemy.id && !e.isDying && e.health > 0; });
                if (allies.length > 0) {
                    let target = allies[Math.floor(Math.random() * allies.length)];
                    target.attack += (window.ENEMY_ABILITIES ? window.ENEMY_ABILITIES.sacrifice.bonusAttack : 2);
                    this.addToHistory('\u{1F525} ' + enemy.name + ' sacrifices! ' + target.name + ' gains +2 ATK', false);
                }
            }

            this.arenaXPAccumulator += 10;
            let deathResult = ClassManager.onEnemyDeath(this.arenaState.playerHealth, this.arenaState.maxHealth);
            this.arenaState.playerHealth = deathResult.health;
            this.arenaState.maxHealth = deathResult.maxHealth;

            if (window.AchievementManager) {
                AchievementManager.incrementStat('totalEnemiesKilled');
                if (enemy.isBoss) {
                    AchievementManager.incrementStat('totalBossDefeated.' + (enemy.bossId || 'unknown'));
                    if (this.currentTurn <= 5) {
                        AchievementManager.setCombatStat('hasKilledBossIn5TurnsOrLess', true);
                    }
                }
            }

            enemy.isDying = true;
            this.soundManager?.play('enemy_death');
            let _this = this;
            this.enemyBoard.startSimpleDeathEffect(enemyId, function() {
                _this.enemies = _this.enemies.filter(function(e) { return e.id !== enemyId; });
                _this.enemyBoard.removeEnemyElement(enemyId);
                _this.checkGameEnd();
            });
        } else {
            this.renderEnemies();
        }
    }

    damageEnemy(enemyId, damage) {
        this.damageEnemyWithEffects(enemyId, damage);
    }

    applyHeal(amount) {
        const before = this.arenaState.playerHealth;
        this.arenaState.playerHealth = Math.min(this.arenaState.maxHealth, before + amount);
        const actual = this.arenaState.playerHealth - before;
        if (actual > 0) {
            const heroEl = this.element.querySelector('.hero-portrait');
            this.visualEffects.showHealingNumber(heroEl, actual);
            this.updateUI();
        }
    }

    /* ------ TURN & COMBAT FLOW ------ */

    getCombatOptions() {
        return {
            intervalMs: 350,
            beforeAttack: (screen) => screen.processBossPreMechanics(),
            afterAttack: (screen) => screen.processBossPostMechanics(),
            onDefeat: () => {
                this.gameState = 'lost';
                setTimeout(() => this.showDefeat(), 500);
            },
            onPhaseEnd: () => this.startNewTurn()
        };
    }

    getEndTurnDelay() {
        return 400;
    }

    /* ------ BOSS MECHANICS ------ */



    handleHpToMana() {
        if (ClassManager.getActiveClassId() !== 'ombrelumiere') return;
        if (!ClassManager.canUseHpToMana()) return;
        if (!this.arenaState || this.arenaState.playerHealth <= 2) {
            this.showMessage('Not enough health!');
            return;
        }
        if (this.currentMana >= 10) {
            this.showMessage('Mana is already full!');
            return;
        }
        ClassManager.useHpToMana();
        this.arenaState.playerHealth -= 2;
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

    getOnTurnStart() {
        return () => {
            this.addToHistory('Turn ' + this.currentTurn + ' - Mana: ' + this.currentMana + '/' + this.maxMana, true);
        };
    }

    checkGameEnd() {
        if (this.gameState === 'won' || this.roundTransitioning) return;
        const alive = this.enemies.filter(e => !e.isDying);
        if (alive.length === 0) {
            this.gameState = 'won';
            this.element.querySelector('#end-turn-btn').disabled = true;
            if (window.AchievementManager && this.currentTurn <= 2) {
                AchievementManager.setCombatStat('hasWonIn2TurnsOrLess', true);
            }
            setTimeout(() => this.onRoundVictory(), 500);
        }
    }

    /* ------ BETWEEN ROUNDS ------ */

    onRoundVictory() {
        const round = this.arenaState.currentRound;

        // Heal
        const healAmount = ArenaStateManager.calculateHealAmount(this.arenaState);
        if (healAmount > 0) {
            this.arenaState.playerHealth = Math.min(this.arenaState.maxHealth, this.arenaState.playerHealth + healAmount);
        }

        // Max HP upgrade at milestones
        let hpIncrease = false;
        if (round === 3 || round === 6 || round === 9) {
            this.arenaState.maxHealth += 10;
            hpIncrease = true;
        }

        this.arenaXPAccumulator += 25;
        this.arenaState.currentShield = this.playerShield;

        // Final round check BEFORE moving to next
        if (round >= 12) {
            this.saveState();
            this.showVictory();
            return;
        }

        // Increment round NOW and save (prevents double-start on refresh during add/upgrade)
        this.arenaState.currentRound++;
        this.saveState();

        this.showAddCardPhase(healAmount, hpIncrease);
    }

    showAddCardPhase(healAmount, hpIncrease) {
        this.roundTransitioning = true;
        this.phase = 'add_card';
        const overlay = this.element.querySelector('#round-overlay');
        overlay.classList.remove('hidden');

        overlay.querySelector('#heal-amount').textContent = '+' + healAmount;

        const hpDisplay = overlay.querySelector('#hp-increase-display');
        if (hpIncrease) {
            hpDisplay.classList.remove('hidden');
            hpDisplay.querySelector('#hp-up-text').textContent = 'Max HP +10';
        } else {
            hpDisplay.classList.add('hidden');
        }

        // Phase 1: add a new card to deck (neutral or current class only)
        const allSpells = this.cardManager?.allSpells || [];
        const choices = ArenaStateManager.generateAddCardChoices(
            this.arenaState.arenaCards,
            allSpells,
            this.arenaState.deckUpgrades,
            this.arenaState.chosenClass
        );

        this.renderChoiceCards('#upgrade-choices', choices, 'add_card');
        const phaseTitle = this.element.querySelector('#phase-title');
        if (phaseTitle) phaseTitle.textContent = 'Add a Card to Your Deck';
        this.pendingAddCardChoices = choices;
        this.pendingUpgradeChoices = null;
    }

    showUpgradePhase() {
        this.phase = 'upgrade';

        // Phase 2: upgrade an existing card (including newly added ones)
        const choices = ArenaStateManager.generateUpgradeChoices(
            this.arenaState.arenaCards,
            this.arenaState.deckUpgrades
        );

        this.renderChoiceCards('#upgrade-choices', choices, 'upgrade');
        const phaseTitle = this.element.querySelector('#phase-title');
        if (phaseTitle) phaseTitle.textContent = 'Upgrade a Card';
        this.pendingUpgradeChoices = choices;
    }

    renderChoiceCards(containerSelector, choices, phase) {
        const container = this.element.querySelector(containerSelector);
        container.innerHTML = '';

        choices.forEach((choice, i) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'upgrade-choice';
            wrapper.dataset.index = i;
            wrapper.dataset.phase = phase;

            // Card preview (use previewCard which includes existing upgrades)
            const cardData = choice.previewCard;

            if (cardData) {
                const cardEl = SpellCardComponent.createCardElement(cardData);
                cardEl.style.cursor = 'pointer';
                cardEl.classList.add('choice-card-preview');
                wrapper.appendChild(cardEl);
            }

            // Description (only for upgrade phase - add_card is obvious)
            if (phase === 'upgrade') {
                const desc = document.createElement('div');
                desc.className = 'upgrade-choice-desc';
                desc.textContent = choice.description;
                wrapper.appendChild(desc);
            }

            container.appendChild(wrapper);
        });
    }

    handleChoiceClick(index) {
        if (this.phase === 'add_card' && this.pendingAddCardChoices) {
            this.pickAddCard(index);
        } else if (this.phase === 'upgrade' && this.pendingUpgradeChoices) {
            this.pickUpgrade(index);
        }
    }

    pickAddCard(index) {
        if (!this.pendingAddCardChoices) return;
        const choice = this.pendingAddCardChoices[index];
        if (!choice) return;

        this.arenaState = ArenaStateManager.applyUpgradeChoice(this.arenaState, choice);
        this.saveState();
        this.pendingAddCardChoices = null;

        // Phase 1 done, move to Phase 2: upgrade
        this.showUpgradePhase();
    }

    pickUpgrade(index) {
        if (!this.pendingUpgradeChoices) return;
        const choice = this.pendingUpgradeChoices[index];
        if (!choice) return;

        this.arenaState = ArenaStateManager.applyUpgradeChoice(this.arenaState, choice);
        this.saveState();
        this.pendingUpgradeChoices = null;

        // Hide overlay and start next round (round already incremented in onRoundVictory)
        const overlay = this.element.querySelector('#round-overlay');
        overlay.classList.add('hidden');

        if (this.arenaState.currentRound > 12) {
            this.showVictory();
        } else {
            this.startRound();
        }
    }

    /* ------ END OF RUN ------ */

    showVictory() {
        this.gameState = 'complete';
        this.arenaState.runResult = 'won';
        this.arenaState.phase = 'completed';
        this.saveState();

        let isTestBoss = !!this.arenaState.testBossId;

        if (!isTestBoss && window.PlayerProgressionManager) {
            let totalXP = this.arenaXPAccumulator + 50;
            PlayerProgressionManager.addXP(totalXP);
            PlayerProgressionManager.recordArenaWin(this.arenaState.chosenClass);
        }

        // Achievement tracking: arena victory
        if (window.AchievementManager && !isTestBoss) {
            AchievementManager.incrementStat('totalGamesWon');
            AchievementManager.incrementStat('totalGamesPlayed');
            AchievementManager.incrementStat('totalArenaRunsWon');
            AchievementManager.incrementStat('arenaWinsConsecutive');

            // Track arena win by class
            let classId = this.arenaState.chosenClass;
            if (classId) {
                AchievementManager.updateStat('arenaWinsByClass.' + classId, true);
            }

            // Check if no damage was taken (full HP)
            if (this.arenaState.playerHealth >= this.arenaState.maxHealth) {
                AchievementManager.setCombatStat('hasWonArenaWithoutDamage', true);
            }

            // Sans egratignure: win final round without losing HP
            if (this.arenaState.playerHealth >= this.arenaState.maxHealth) {
                AchievementManager.setCombatStat('hasWonWithoutDamage', true);
            }
            // Survivant: win final round with 1 HP remaining
            if (this.arenaState.playerHealth === 1) {
                AchievementManager.setCombatStat('hasWonAt1HP', true);
            }

            AchievementManager.resetCombatStats();

            // Check if entire deck is neutral (Full deck achievement)
            if (this.arenaState.arenaCards && this.arenaState.arenaCards.length > 0) {
                let allNeutral = this.arenaState.arenaCards.every(function(card) {
                    return !card.class;
                });
                if (allNeutral) {
                    let state = AchievementManager.getState();
                    state.stats.combatStats.hasDraftedAllNeutral = true;
                    AchievementManager.saveState(state);
                    AchievementManager._checkAllAchievements(state);
                }
            }
        }

        this.gameOverOverlay.show({
            isVictory: true,
            title: 'Victory!',
            message: isTestBoss ? 'Boss defeated in test mode!' : 'You conquered all 12 rounds!'
        });
        this.gameOverOverlay.setStats(
            '<div>Rounds survived: 12/12</div>' +
            '<div>Final HP: ' + this.arenaState.playerHealth + '/' + this.arenaState.maxHealth + '</div>' +
            '<div>Min Heal Bonus: +' + (this.arenaState.minHealBonus || 0) + '</div>'
        );
    }

    showDefeat() {
        this.gameState = 'complete';
        this.arenaState.runResult = 'lost';
        this.arenaState.phase = 'completed';
        this.saveState();

        let isTestBoss = !!this.arenaState.testBossId;

        if (!isTestBoss && window.PlayerProgressionManager) {
            let totalXP = this.arenaXPAccumulator + 20;
            PlayerProgressionManager.addXP(totalXP);
        }

        // Achievement tracking: arena defeat
        if (window.AchievementManager && !isTestBoss) {
            AchievementManager.incrementStat('totalGamesPlayed');
            AchievementManager.updateStat('arenaWinsConsecutive', 0);
            AchievementManager.resetCombatStats();
        }

        this.gameOverOverlay.show({
            isVictory: false,
            title: 'Defeated!',
            message: isTestBoss ? 'The boss was too strong!' : 'Your arena run has ended.'
        });
        this.gameOverOverlay.setStats(
            '<div>Reached round: ' + this.arenaState.currentRound + '/12</div>' +
            '<div>Deck size: ' + this.arenaState.arenaCards.length + ' cards</div>' +
            '<div>Min Heal Bonus: +' + (this.arenaState.minHealBonus || 0) + '</div>'
        );
    }

    /* ------ SCREEN LIFECYCLE ------ */

    async onBeforeShow(data) {
        if (!this.isInitialized) return;

        const state = ArenaStateManager.getState();
        if (state && state.phase === 'adventure') {
            // Restore class from arena state
            if (state.chosenClass) {
                ClassManager.setActiveClass(state.chosenClass);
            }
            // Hide any lingering overlays from previous run
            this.gameOverOverlay.hide();
            this.element.querySelector('#round-overlay')?.classList.add('hidden');
            this.arenaState = state;

            if (state.midRound && state.midRound.saved) {
                this.restoreGame();
            } else {
                this.startRound();
            }
        } else {
            // Defer redirect to avoid blocking (isTransitioning is true during show())
            const self = this;
            setTimeout(() => self.navigateTo('arena-builder'), 0);
        }
    }

    getScreenClass() {
        return 'arena-adventure';
    }

    getScreenId() {
        return 'arena-adventure';
    }
}

window.ArenaAdventureScreen = ArenaAdventureScreen;

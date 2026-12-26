class GameplayScreenBase extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.playerHand = [];
        this.currentMana = 1;
        this.maxMana = 1;
        this.playerShield = 0;
        this.selectedCard = null;
        this.selectedCardIndex = null;
        this.gameState = 'playing';
        this.isPlayerTurn = true;
        this.enemies = [];
        this.enemyIdCounter = 1;
        this.cardManager = null;
        this.soundManager = null;
        this.actionHistory = [];
        this._lastSpellCast = null;
        this.visualEffects = null;
        this.enemyBoard = null;
        this.enemyInfoPanel = null;
        this.sidebarManager = null;
        this.gameOverOverlay = null;
        this.mulliganComp = null;
        this.playerHandComp = null;
        this.deckTracker = null;
        this.actionHistoryComp = null;
        // Upgrade state
        this.deckUpgrades = {};
        this.phase = null;
        this.pendingAddCardChoices = null;
        this.pendingUpgradeChoices = null;
        this.roundTransitioning = false;
    }

    getEnemyBoardSelector() {
        return '#enemy-battlefield';
    }

    async loadSharedCSS() {
        if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
            await window.templateLoader.loadCSSList([
                'screens/shared/screenCommon.css',
                'screens/shared/gameCommon.css',
                'screens/components/spell-card/spellCardComponent.css',
                'screens/components/visual-effects/visualEffectsComponent.css',
                'screens/components/enemy-board/enemyBoardComponent.css',
                'screens/components/mulligan/mulligan.css',
                'screens/components/enemy-info-panel/enemyInfoPanelComponent.css'
            ]);
        }
    }

    getHeaderMode() {
        return 'adventure';
    }

    getHeaderConfig() {
        var isArena = this.getHeaderMode() === 'arena';
        return {
            title: isArena ? 'Arena' : 'Adventure',
            icon: isArena ? '\uD83C\uDFDF\uFE0F' : '\u2694\uFE0F',
            context: [
                {
                    className: 'screen-header-group',
                    children: [
                        { tag: 'span', className: 'screen-header-label', text: 'Round' },
                        { tag: 'span', id: 'round-number', className: 'screen-header-value', text: '1' },
                        { tag: 'span', className: 'screen-header-sep', text: '/' },
                        { tag: 'span', className: 'screen-header-total', text: isArena ? '12' : '\u221E' }
                    ]
                },
                {
                    className: 'screen-header-group',
                    children: [
                        { tag: 'span', className: 'screen-header-label', text: 'Enemies' },
                        { tag: 'span', id: 'enemies-count', className: 'screen-header-value', text: '0' }
                    ]
                },
                { tag: 'span', id: 'game-status', className: 'screen-header-status', text: 'Your Turn' }
            ],
            actions: []
        };
    }

    getOptionsConfig() {
        return {
            showSidebars: true,
            getSidebarState: (type) => {
                if (!this.sidebarManager) return false;
                var state = this.sidebarManager.getState();
                return !!(state && state[type]);
            },
            toggleSidebar: (type) => {
                if (this.sidebarManager) this.sidebarManager.toggle(type);
            },
            backLabel: 'Back to Main Menu',
            onBack: () => this.backToMenu()
        };
    }

    getGameOverOptions() {
        return {
            defaultTitle: 'Defeated!',
            defaultMessage: 'Game Over',
            buttonText: 'Back to Menu',
            onButtonClick: () => this.backToMenu()
        };
    }

    createSharedComponents() {
        var gameBoard = this.element.querySelector('.game-board');
        this.visualEffects = new VisualEffectsComponent(this.element);
        this.enemyBoard = new EnemyBoardComponent(this.element, this.getEnemyBoardSelector());
        this.enemyInfoPanel = new EnemyInfoPanelComponent(this.element, '#enemy-info-panel');
        this.sidebarManager = new SidebarManagerComponent(this.element);
        this.gameOverOverlay = new GameOverOverlayComponent(this.element, this.getGameOverOptions());
        if (gameBoard) {
            gameBoard.appendChild(this.gameOverOverlay.render());
        }
        this.mulliganComp = new MulliganComponent(this.element);
        this.playerHandComp = new PlayerHandComponent(this.element, '#player-hand');
        this.deckTracker = new DeckTrackerComponent(this.element, '.deck-tracker');
        this.actionHistoryComp = new ActionHistoryComponent(this.element, '#action-history');
    }

    renderPlayerHand() {
        this.playerHandComp.render(this.playerHand, this.currentMana);
    }

    _updateArchimageCounter() {
        var counterEl = this.element.querySelector('#spell-counter');
        if (!counterEl) return;
        if (ClassManager.getActiveClassId() === 'archimage') {
            var progress = ClassManager.getSpellCountProgress();
            counterEl.textContent = progress + '/3';
            counterEl.classList.remove('hidden');
        } else {
            counterEl.classList.add('hidden');
        }
    }

    _updateHpToManaButton() {
        var btn = this.element.querySelector('#hp-to-mana-btn');
        if (!btn) return;
        if (ClassManager.getActiveClassId() === 'ombrelumiere') {
            btn.classList.remove('hidden');
            var canUse = ClassManager.canUseHpToMana() && this.getPlayerHealth() > 2 && this.currentMana < 10;
            if (canUse) {
                btn.classList.remove('disabled');
            } else {
                btn.classList.add('disabled');
            }
        } else {
            btn.classList.add('hidden');
        }
    }

    getPlayerHealth() {
        return 0;
    }

    getMaxHealth() {
        return 0;
    }

    subtractPlayerHealth(amount) {
    }

    setPlayerHealth(value) {
    }

    getHeroSelector() {
        return '.player-hero';
    }

    updateEndTurnButton() {
        var endTurnButton = this.element.querySelector(this.getEndTurnButtonSelector());
        if (!endTurnButton) return;
        var _this = this;
        var hasPlayableCards = this.playerHand.some(function(card) {
            return card.mana <= _this.currentMana;
        });
        if (hasPlayableCards) {
            endTurnButton.classList.remove('no-plays-available');
        } else {
            endTurnButton.classList.add('no-plays-available');
        }
    }

    getEndTurnButtonSelector() {
        return '#end-turn';
    }

    getHistoryTurn() {
        return this.currentTurn;
    }

    addToHistory(action, isPlayerAction) {
        if (this.actionHistoryComp) {
            if (isPlayerAction === undefined) isPlayerAction = true;
            this.actionHistoryComp.addEntry(action, isPlayerAction, this.getHistoryTurn());
            this.actionHistory = this.actionHistoryComp.entries;
        }
    }

    processEnemyAbilities() {
        var _this = this;
        var healers = this.enemies.filter(function(e) {
            return e.ability === 'healer' && !e.isDying && e.health > 0 && !e.isBoss;
        });
        healers.forEach(function(healer) {
            var target = typeof getBestHealTarget === 'function' ? getBestHealTarget(_this.enemies) : null;
            if (target && target.health < target.maxHealth) {
                target.health = Math.min(target.maxHealth, target.health + 2);
                _this.addToHistory(healer.art + ' ' + healer.name + ' heals ' + target.name + ' for 2', false);
                _this.enemyBoard.updateStatusOverlay(target.id, target);
            }
        });
        var summoners = this.enemies.filter(function(e) {
            return e.ability === 'summoner' && !e.isDying && e.health > 0 && !e.isBoss;
        });
        summoners.forEach(function(summoner) {
            if (typeof createSummonMinion === 'function') {
                var minion = createSummonMinion(_this.enemyIdCounter);
                _this.enemyIdCounter++;
                _this.enemies.push(minion);
                _this.addToHistory(summoner.art + ' ' + summoner.name + ' summons a ' + minion.name, false);
            }
        });
        if (healers.length > 0 || summoners.length > 0) {
            this.renderEnemies();
        }
    }

    processEnemyStatusEffects() {
        if (!ElementalReactionsManager.isEnabled()) return;
        var aliveEnemies = this.enemies.filter(function(e) { return !e.isDying && e.health > 0; });
        var _this = this;
        aliveEnemies.forEach(function(enemy) {
            var result = ElementalReactionsManager.processTurnStart(enemy);
            if (result.damage > 0) {
                _this.damageEnemy(enemy.id, result.damage);
                var enemyEl = _this.element.querySelector('[data-enemy-id="' + enemy.id + '"]');
                if (enemyEl) {
                    _this.visualEffects.showDamageNumber(enemyEl, result.damage);
                }
                _this.addToHistory(STATUS_EFFECTS.burning.icon + ' ' + enemy.name + ' takes ' + result.damage + ' burn damage', false);
            }
            _this.enemyBoard.updateStatusOverlay(enemy.id, enemy);
        });
    }

    // Subclass hooks for enemy death handling
    awardEnemyKillXP(enemy) {}
    setMaxHealth(value) {}

    damageEnemy(enemyId, damage) {
        this.damageEnemyWithEffects(enemyId, damage, true);
    }

    damageEnemyWithEffects(enemyId, damage, skipDeathHistory) {
        let result = this.applyDamageToEnemy(enemyId, damage);
        if (!result) return;
        if (result.blocked || result.resurrected) return;

        let enemy = result.enemy;

        // Quest tracking: damage dealt
        if (window.QuestManager) {
            QuestManager.incrementStat('damageDealt', damage);
        }

        if (result.killed) {
            if (window.QuestManager) {
                QuestManager.incrementStat('enemiesKilled', 1);
            }
            if (enemy.ability === 'sacrifice') {
                let allies = this.enemies.filter(function(e) { return e.id !== enemy.id && !e.isDying && e.health > 0; });
                if (allies.length > 0) {
                    let target = allies[Math.floor(Math.random() * allies.length)];
                    target.attack += (window.ENEMY_ABILITIES ? window.ENEMY_ABILITIES.sacrifice.bonusAttack : 2);
                    this.addToHistory('\u{1F525} ' + enemy.name + ' sacrifices! ' + target.name + ' gains +2 ATK', false);
                }
            }

            this.awardEnemyKillXP(enemy);
            let deathResult = ClassManager.onEnemyDeath(this.getPlayerHealth(), this.getMaxHealth());
            this.setPlayerHealth(deathResult.health);
            this.setMaxHealth(deathResult.maxHealth);
            this.soundManager?.play('enemy_death');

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
            let _this = this;
            this.enemyBoard.startDeathAnimation(enemyId, 1800, function() {
                if (!skipDeathHistory) {
                    _this.addToHistory(enemy.art + ' dies', true);
                }
                if (_this.enemies.find(function(e) { return e.id === enemyId; })) {
                    _this.enemies = _this.enemies.filter(function(e) { return e.id !== enemyId; });
                    _this.enemyBoard.removeEnemyElement(enemyId);
                    setTimeout(function() { _this.checkGameEnd(); }, 100);
                }
            });
        } else {
            if (!enemy.isDying) {
                this.renderEnemies();
            }
        }
    }

    handleBossPreMechanicsDeathCheck() {
    }

    applyDamageToEnemy(enemyId, damage) {
        var enemy = this.enemies.find(function(e) { return e.id === enemyId; });
        if (!enemy || enemy.health <= 0) return null;

        if (enemy.divineShieldActive) {
            enemy.divineShieldActive = false;
            this.addToHistory('\u{1F947} ' + enemy.name + '\'s Divine Shield blocks the spell!', false);
            this.enemyBoard.addDamageEffect(enemyId);
            return { enemy: enemy, killed: false, blocked: true };
        }

        var enemyElement = this.enemyBoard.container.querySelector('[data-enemy-id="' + enemyId + '"]');
        this.visualEffects.showDamageNumber(enemyElement, damage);
        this.enemyBoard.addDamageEffect(enemyId);

        if (enemy.isBoss && enemy.bossMechanics && enemy.bossMechanics.type === 'crystal_golem' && enemy.bossMechanics.shield > 0) {
            var absorbed = Math.min(enemy.bossMechanics.shield, damage);
            enemy.bossMechanics.shield -= absorbed;
            damage -= absorbed;
            if (absorbed > 0) {
                this.addToHistory('\u{1F9F0} ' + enemy.name + '\'s shield absorbs ' + absorbed + ' damage!', false);
            }
            if (damage <= 0) {
                this.renderEnemies();
                this.updateUI();
                return { enemy: enemy, killed: false, blocked: true };
            }
        }

        enemy.health -= damage;

        if (typeof checkAndTriggerEnrage === 'function' && checkAndTriggerEnrage(enemy)) {
            this.addToHistory(enemy.art + ' ' + enemy.name + ' is ENRAGED! +2 ATK', false);
        }

        if (enemy.health <= 0 && enemy.isBoss && enemy.bossMechanics && enemy.bossMechanics.type === 'ash_phoenix' && !enemy.resurrected) {
            enemy.resurrected = true;
            enemy.health = enemy.bossMechanics.resurrectHp;
            enemy.maxHealth = enemy.bossMechanics.resurrectHp;
            enemy.attack += enemy.bossMechanics.atkBonus;
            this.renderEnemies();
            this.updateUI();
            this.visualEffects.createSpellImpact(enemyElement, 'fire');
            this.addToHistory('\u{1F525} ' + enemy.name + ' rises from the ashes with ' + enemy.health + ' HP!', false);
            return { enemy: enemy, killed: false, resurrected: true };
        }

        if (enemy.health <= 0) {
            return { enemy: enemy, killed: true };
        }

        return { enemy: enemy, killed: false };
    }

    processBossPreMechanics() {
        var boss = this.enemies.find(function(e) { return e.isBoss && !e.isDying; });
        if (!boss) return;

        boss.skipAttack = false;
        var mech = boss.bossMechanics;
        if (!mech) return;

        switch (mech.type) {
            case 'dark_mage':
                boss.health = Math.min(boss.maxHealth, boss.health + mech.healPerTurn);
                this.enemyBoard.updateEnemyHealth(boss.id, boss.health, boss.maxHealth);
                this.updateUI();
                this.addToHistory(boss.art + ' ' + boss.name + ' heals ' + mech.healPerTurn + ' HP', false);
                break;

            case 'dragon':
                boss.attack += mech.attackRamp;
                this.renderEnemies();
                this.updateUI();
                this.addToHistory(boss.art + ' ' + boss.name + ' rampages! ATK rises to ' + boss.attack, false);
                break;

            case 'ash_phoenix':
                if (boss.resurrected) {
                    this.subtractPlayerHealth(mech.burnPerTurn);
                    var heroEl = this.element.querySelector(this.getHeroSelector());
                    if (heroEl) this.visualEffects.showDamageNumber(heroEl, mech.burnPerTurn);
                    this.updateUI();
                    this.addToHistory('\u{1F525} Phoenix\'s burning aura deals ' + mech.burnPerTurn + ' damage!', false);
                }
                break;

            case 'crystal_golem':
                mech.shield = Math.min(10, (mech.shield || 0) + mech.shieldPerTurn);
                this.renderEnemies();
                this.updateUI();
                this.addToHistory('\u{1F9F0} ' + boss.name + '\'s crystal shield strengthens! (' + mech.shield + ')', false);
                break;

            case 'mind_specter':
                if (this.playerHand.length > mech.minHandSize) {
                    var discardIdx = Math.floor(Math.random() * this.playerHand.length);
                    var discarded = this.playerHand.splice(discardIdx, 1)[0];
                    this.renderPlayerHand();
                    this.updateUI();
                    this.addToHistory('\u{1F47B} ' + boss.name + ' steals ' + discarded.name + ' from your hand!', false);
                }
                break;

            case 'venom_spitter':
                boss.venomStacks = (boss.venomStacks || 0) + 1;
                this.subtractPlayerHealth(boss.venomStacks);
                this.renderEnemies();
                this.updateUI();
                this.addToHistory('\u{1F40D} Venom burns for ' + boss.venomStacks + ' damage!', false);
                this.handleBossPreMechanicsDeathCheck();
                break;
        }
    }

    processBossPostMechanics() {
        var boss = this.enemies.find(function(e) { return e.isBoss && !e.isDying; });
        if (!boss) return;

        var mech = boss.bossMechanics;
        if (!mech) return;

        switch (mech.type) {
            case 'skeleton_king':
                var bossIndex = this.enemies.indexOf(boss);
                if (bossIndex >= 0) {
                    if (!this.enemyIdCounter) this.enemyIdCounter = 0;
                    this.enemies.splice(bossIndex, 0, {
                        id: this.enemyIdCounter++, name: 'Skeleton', art: '\u{1F480}',
                        health: 1, maxHealth: 1, attack: 1, isDying: false
                    });
                    this.enemies.splice(bossIndex + 2, 0, {
                        id: this.enemyIdCounter++, name: 'Skeleton', art: '\u{1F480}',
                        health: 1, maxHealth: 1, attack: 1, isDying: false
                    });
                }
                this.renderEnemies();
                this.addToHistory(boss.art + ' ' + boss.name + ' summons 2 Skeletons!', false);
                break;

            case 'crystal_golem':
                if (mech.shield > 0) {
                    var reflectDmg = Math.min(mech.reflectMax, Math.ceil(mech.shield / 2));
                    this.subtractPlayerHealth(reflectDmg);
                    var heroEl = this.element.querySelector(this.getHeroSelector());
                    if (heroEl) this.visualEffects.showDamageNumber(heroEl, reflectDmg);
                    this.updateUI();
                    this.addToHistory('\u{1F9F0} Crystal shield reflects ' + reflectDmg + ' damage!', false);
                }
                break;

            case 'venom_spitter':
                boss.venomStacks = (boss.venomStacks || 0) + 1;
                this.addToHistory('\u{1F40D} Venom intensifies! (' + boss.venomStacks + ' stacks)', false);
                break;
        }
    }

    /**
     * End the current player turn and start the enemy attack phase.
     * Shared by GameScreen and ArenaAdventureScreen. Subclasses provide
     * combat options via getCombatOptions() and mode-specific hooks.
     */
    endTurn() {
        if (this.gameState !== 'playing' || !this.isPlayerTurn) return;

        this.isPlayerTurn = false;

        if (typeof this.updateGameStatus === 'function') {
            this.updateGameStatus('Enemy Turn');
        }

        const endTurnBtn = this.element.querySelector('#end-turn') || this.element.querySelector('#end-turn-btn');
        if (endTurnBtn) endTurnBtn.disabled = true;

        this.selectedCard = null;
        if (this.playerHandComp) this.playerHandComp.deselectAll();
        if (this.enemyBoard && typeof this.enemyBoard.disableTargeting === 'function') {
            this.enemyBoard.disableTargeting();
        }

        // Toggle shroud for enemies with Camouflage ability
        this.enemies.forEach(function(e) {
            if (e.ability === 'shroud') {
                e.shrouded = !e.shrouded;
            }
        });
        if (this.enemyBoard && typeof this.enemyBoard.updateAllStatusOverlays === 'function') {
            this.enemyBoard.updateAllStatusOverlays(this.enemies);
        }

        // Subclass may handle the "no alive enemies" case (e.g. wave complete)
        if (typeof this.onEndTurnWithNoEnemies === 'function') {
            const aliveEnemies = this.enemies.filter(function(e) {
                return !e.isDying && e.health > 0;
            });
            if (aliveEnemies.length === 0) {
                this.onEndTurnWithNoEnemies();
                return;
            }
        }

        const options = typeof this.getCombatOptions === 'function' ? this.getCombatOptions() : {};
        const delay = typeof this.getEndTurnDelay === 'function' ? this.getEndTurnDelay() : 400;
        const _this = this;
        setTimeout(function() {
            CombatEngineComponent.executeEnemyAttackPhase(_this, options);
        }, delay);
    }

    /**
     * Start a new player turn. Shared by GameScreen and ArenaAdventureScreen.
     */
    startNewTurn() {
        // Achievement tracking: check max spells cast last turn
        if (window.AchievementManager) {
            var spellsThisTurn = this._spellsCastThisTurn || 0;
            var maxSpells = AchievementManager.getCombatStat('maxSpellsInOneTurn') || 0;
            if (spellsThisTurn > maxSpells) {
                AchievementManager.setCombatStat('maxSpellsInOneTurn', spellsThisTurn);
            }
        }

        // Accumulate spells cast into run total before resetting per-turn counter
        this._totalSpellsCast = (this._totalSpellsCast || 0) + (this._spellsCastThisTurn || 0);
        this._spellsCastThisTurn = 0;
        this._combatEnemiesFrozenThisTurn = 0;

        // Reset per-turn class state
        ClassManager.resetPerTurnState();

        const onTurnStart = typeof this.getOnTurnStart === 'function' ? this.getOnTurnStart() : null;
        CombatEngineComponent.startTurn(this, {
            maxManaCap: 10,
            onTurnStart: onTurnStart
        });
    }

    /**
     * Handle a click on a hand card. Shared by GameScreen and ArenaAdventureScreen.
     * Subclasses customize selection behavior via onCardSelected().
     */
    handleCardClick(cardElement) {
        if (this.gameState !== 'playing' || !this.isPlayerTurn) return;

        const handIndex = parseInt(cardElement.dataset.handIndex);
        const card = this.playerHand[handIndex];
        if (!card) return;

        // Deja Vu check: can't be used if no previous spell was cast
        if (card.recall && !this._lastSpellCast) {
            this.showMessage('No previous spell to recall!');
            return;
        }

        if (card.mana > this.currentMana) {
            this.showMessage('Not enough mana! Need ' + card.mana + ', have ' + this.currentMana);
            return;
        }

        this.selectedCard = card;
        this.selectedCardIndex = handIndex;
        this.playerHandComp.selectCard(handIndex);

        if (typeof this.onCardSelected === 'function') {
            this.onCardSelected(card, handIndex);
        }
    }

    /**
     * Handle a click on an enemy. Shared by GameScreen and ArenaAdventureScreen.
     * Subclasses customize the cast trigger via onEnemyTargeted().
     */
    handleEnemyClick(enemyElement) {
        var enemyId = parseInt(enemyElement.dataset.enemyId);
        var clickedEnemy = this.enemies.find(function(e) {
            return e.id === enemyId;
        });

        if (this.selectedCard && this.selectedCard.targetType === 'single') {
            // Camouflage: shrouded enemies cannot be targeted
            if (clickedEnemy && clickedEnemy.shrouded) {
                this.showMessage('This enemy is camouflaged and cannot be targeted!');
                return;
            }

            if (typeof hasActiveProvoker === 'function' && hasActiveProvoker(this.enemies)) {
                // Block clicks on non-provoker enemies; allow clicking any provoker
                if (clickedEnemy && clickedEnemy.ability !== 'provoke') {
                    this.showMessage('This enemy is protected by Provocation!');
                    return;
                }
            }

            this.enemyBoard.addTargetSelectionEffect(enemyId);
            this.disableEnemyTargeting();
            this.playerHandComp.deselectAll();

            if (typeof this.onEnemyTargeted === 'function') {
                this.onEnemyTargeted(clickedEnemy, enemyId);
            } else {
                this.castSpell(this.selectedCard, this.selectedCardIndex, enemyId);
            }
        } else {
            // No spell selected: update info panel with clicked enemy
            if (clickedEnemy && this.enemyInfoPanel) {
                this.enemyInfoPanel.update(clickedEnemy);
            }
        }
    }

    /**
     * Enable enemy targeting, handling Provocation and Camouflage (shroud).
     * Shared by GameScreen and ArenaAdventureScreen.
     */
    enableEnemyTargeting() {
        if (typeof hasActiveProvoker === 'function' && hasActiveProvoker(this.enemies)) {
            var provoker = this.enemies.find(function(e) {
                return e.ability === 'provoke' && !e.isDying && e.health > 0;
            });
            if (provoker) {
                this.enemyBoard.enableTargetingForEnemy(provoker.id);
                if (typeof this.showTargetingInstruction === 'function') {
                    this.showTargetingInstruction('This enemy has Provocation! Target it first!');
                }
                return;
            }
        }
        this.enemyBoard.enableTargeting();
        // Remove targeting from shrouded enemies (Camouflage)
        var _this = this;
        this.enemies.forEach(function(e) {
            if (e.shrouded) {
                var el = _this.enemyBoard.container.querySelector('[data-enemy-id="' + e.id + '"]');
                if (el) el.classList.remove('targetable');
            }
        });
    }

    disableEnemyTargeting() {
        if (this.enemyBoard && typeof this.enemyBoard.disableTargeting === 'function') {
            this.enemyBoard.disableTargeting();
        }
        if (typeof this.hideTargetingInstruction === 'function') {
            this.hideTargetingInstruction();
        }
    }

    /**
     * Default targeting instruction: fall back to a message so subclasses
     * that don't render a banner (e.g. ArenaAdventureScreen) still inform the player.
     */
    showTargetingInstruction(message) {
        this.hideTargetingInstruction();
        const instruction = document.createElement('div');
        instruction.className = 'targeting-instruction';
        instruction.id = 'targeting-instruction';
        instruction.textContent = message;
        document.body.appendChild(instruction);
    }

    hideTargetingInstruction() {
        const instruction = document.getElementById('targeting-instruction');
        if (instruction) {
            instruction.style.animation = 'instructionFadeOut 0.3s ease-out forwards';
            setTimeout(() => {
                if (document.body.contains(instruction)) {
                    document.body.removeChild(instruction);
                }
            }, 300);
        }
    }

    /**
     * Resolve casting a card. Shared by GameScreen and ArenaAdventureScreen.
     * Subclasses customize visuals via onCastVisuals() and post-resolution
     * logic via onAfterCast().
     */
    castSpell(card, handIndex, targetEnemyId = null) {
        const cardElement = this.element.querySelector(`[data-hand-index="${handIndex}"]`);
        this.playerHandComp.addCastingEffect(handIndex);

        this.soundManager?.playSpellSound(card.id, 'cast');

        // Subclass-specific casting visuals (trail, extra sound, etc.)
        if (typeof this.onCastVisuals === 'function') {
            this.onCastVisuals(card, handIndex, targetEnemyId, cardElement);
        }

        // Deduct mana
        this.currentMana -= card.mana;

        // Quest tracking: mana spent
        if (window.QuestManager) {
            QuestManager.incrementStat('manaSpent', card.mana);
        }

        // Track last spell cast (before this card is removed from hand)
        if (!card.recall) {
            this._lastSpellCast = card;
        }

        // Archimage: increment spell counter
        ClassManager.incrementSpellCount();

        // Achievement tracking: spell cast
        this._spellsCastThisTurn = (this._spellsCastThisTurn || 0) + 1;
        if (window.AchievementManager) {
            AchievementManager.incrementStat('totalSpellsCast');
        }

        // Quest tracking: spell cast
        if (window.QuestManager) {
            QuestManager.incrementStat('spellsCast', 1);
            if (card.element) {
                QuestManager.incrementStat('spellsCastWithElement.' + card.element, 1);
            }
            var activeClass = typeof ClassManager.getActiveClassId === 'function' ? ClassManager.getActiveClassId() : null;
            if (activeClass) {
                QuestManager.incrementStat('spellsCastWithClass.' + activeClass, 1);
            }
        }

        // Clear selection
        this.selectedCard = null;
        this.selectedCardIndex = null;
        if (this.playerHandComp) this.playerHandComp.deselectAll();
        this.disableEnemyTargeting();

        const _this = this;
        setTimeout(function() {
            _this.applySpellEffect(card, targetEnemyId);

            if (typeof _this.onAfterCast === 'function') {
                _this.onAfterCast(card, handIndex, targetEnemyId);
            }

            // Remove card from hand after effect
            _this.playerHand.splice(handIndex, 1);
            _this.renderPlayerHand();
            _this.updateUI();
            if (typeof _this.updateDeckTracker === 'function') {
                _this.updateDeckTracker();
            }

            // Archimage: update counter display
            if (ClassManager.getActiveClassId() === 'archimage') {
                _this._updateArchimageCounter();
            }

            // Auto-end turn if player has no playable cards left
            const hasPlayableCard = _this.playerHand.some(function(c) { return c.mana <= _this.currentMana; });
            if (!hasPlayableCard && _this.isPlayerTurn && _this.gameState === 'playing') {
                setTimeout(function() {
                    _this.endTurn();
                }, _this.getAutoEndTurnDelay());
            }
        }, _this.getCastResolutionDelay());
    }

    getCastResolutionDelay() {
        return 400;
    }

    getAutoEndTurnDelay() {
        return 800;
    }

    getEndTurnDelay() {
        return 800;
    }

    onCastVisuals(card, handIndex, targetEnemyId, cardElement) {
        this.soundManager?.play('card_play');
        const spellType = VisualEffectsComponent.getSpellEffectType(card.id);
        if (targetEnemyId) {
            const targetElement = this.element.querySelector(`[data-enemy-id="${targetEnemyId}"]`);
            this.visualEffects.createParticleTrail(cardElement, targetElement, spellType);
        } else if (card.targetType === 'all') {
            const battlefield = this.element.querySelector('#enemy-battlefield');
            this.visualEffects.createAOEParticles(battlefield, spellType);
        }
    }

    /* ------ SHARED UPGRADE METHODS ------ */

    // Subclass hooks for upgrade state access
    getDeckCards() { return []; }
    getChosenClassId() { return ''; }
    getWaveNumber() { return 0; }
    getMinHealBonus() { return 0; }
    saveGameState() {}
    applyUpgradeToState(choice) {}
    shouldIncreaseMaxHP() { return false; }
    isFinalWave() { return false; }
    onUpgradesComplete() {}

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

        const allSpells = this.cardManager?.allSpells || [];
        const choices = ArenaStateManager.generateAddCardChoices(
            this.getDeckCards(),
            allSpells,
            this.deckUpgrades,
            this.getChosenClassId()
        );

        this.renderChoiceCards('#upgrade-choices', choices, 'add_card');
        const phaseTitle = this.element.querySelector('#phase-title');
        if (phaseTitle) phaseTitle.textContent = 'Add a Card to Your Deck';
        this.pendingAddCardChoices = choices;
        this.pendingUpgradeChoices = null;
    }

    showUpgradePhase() {
        this.phase = 'upgrade';

        const choices = ArenaStateManager.generateUpgradeChoices(
            this.getDeckCards(),
            this.deckUpgrades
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
            // Keyboard accessibility: choice wrappers act as buttons
            wrapper.setAttribute('role', 'button');
            wrapper.setAttribute('tabindex', '0');
            wrapper.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.handleChoiceClick(i);
                }
            });

            const cardData = choice.previewCard;
            if (cardData) {
                const cardEl = SpellCardComponent.createCardElement(cardData, {
                    extraClasses: ['choice-card-preview']
                });
                wrapper.appendChild(cardEl);
            }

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

        this.applyUpgradeToState(choice);
        this.saveGameState();
        this.pendingAddCardChoices = null;

        this.showUpgradePhase();
    }

    pickUpgrade(index) {
        if (!this.pendingUpgradeChoices) return;
        const choice = this.pendingUpgradeChoices[index];
        if (!choice) return;

        this.applyUpgradeToState(choice);
        this.saveGameState();
        this.pendingUpgradeChoices = null;

        const overlay = this.element.querySelector('#round-overlay');
        overlay.classList.add('hidden');

        this.onUpgradesComplete();
    }

}

window.GameplayScreenBase = GameplayScreenBase;

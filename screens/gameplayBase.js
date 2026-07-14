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
        this.headerComp = null;
        this.visualEffects = null;
        this.enemyBoard = null;
        this.enemyInfoPanel = null;
        this.sidebarManager = null;
        this.audioCtrl = null;
        this.gameOverOverlay = null;
        this.mulliganComp = null;
        this.playerHandComp = null;
        this.deckTracker = null;
        this.actionHistoryComp = null;
    }

    getEnemyBoardSelector() {
        return '#enemy-battlefield';
    }

    async loadSharedCSS() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                await window.templateLoader.loadCSS('screens/shared/gameCommon.css', 'screens-shared-gameCommon-css');
            }
        } catch (error) {
            console.warn('Failed to load shared game CSS:', error);
        }

        var componentCSS = [
            'screens/components/spell-card/spellCardComponent.css',
            'screens/components/visual-effects/visualEffectsComponent.css',
            'screens/components/enemy-board/enemyBoardComponent.css',
            'screens/components/mulligan/mulligan.css',
            'screens/components/game-header/gameHeaderComponent.css',
            'screens/components/enemy-info-panel/enemyInfoPanelComponent.css'
        ];
        for (var i = 0; i < componentCSS.length; i++) {
            var cssPath = componentCSS[i];
            try {
                if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                    await window.templateLoader.loadCSS(cssPath, cssPath.replace(/[\/\.]/g, '-'));
                }
            } catch (error) {
                console.warn('Failed to load component CSS:', error);
            }
        }

        var extraCSS = this.getExtraCSSFiles();
        if (extraCSS) {
            for (var j = 0; j < extraCSS.length; j++) {
                try {
                    if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                        await window.templateLoader.loadCSS(extraCSS[j], extraCSS[j].replace(/[\/\.]/g, '-'));
                    }
                } catch (error) {
                    console.warn('Failed to load extra CSS:', error);
                }
            }
        }
    }

    getExtraCSSFiles() {
        return null;
    }

    createSharedComponents() {
        this.headerComp = new GameHeaderComponent({
            title: 'SpellCraft',
            showBackButton: true,
            onBack: this.backToMenu.bind(this)
        });
        this.visualEffects = new VisualEffectsComponent(this.element);
        this.enemyBoard = new EnemyBoardComponent(this.element, this.getEnemyBoardSelector());
        this.enemyInfoPanel = new EnemyInfoPanelComponent(this.element, '#enemy-info-panel');
        this.sidebarManager = new SidebarManagerComponent(this.element, {
            leftSidebarSelector: '#left-sidebar',
            rightSidebarSelector: '#right-sidebar',
            leftToggleLabel: 'Info',
            rightToggleLabel: 'Deck',
            startLeftOpen: true,
            startRightOpen: true
        });
        this.audioCtrl = new AudioController(this.soundManager);
        this.gameOverOverlay = new GameOverOverlayComponent(this.element, {
            onRestart: this.backToMenu.bind(this),
            onMainMenu: this.backToMenu.bind(this)
        });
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

    damageEnemy(enemyId, damage) {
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
}

window.GameplayScreenBase = GameplayScreenBase;

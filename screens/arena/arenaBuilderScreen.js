/**
 * ArenaBuilderScreen - Arena deck building interface
 * Allows players to draft cards for arena mode
 */
class ArenaBuilderScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.cardManager = null;
        this.arenaCards = [];
        this.currentChoices = [];
        this.isArenaComplete = false;
        
        // Arena configuration
        this.ARENA_DECK_SIZE = 10;
        this.CARDS_PER_CHOICE = 3;
        
        this.chosenClassId = null;
    }

    async setupContent() {
        try {
            // Load shared shell and button styles first
            if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                try {
                    await window.templateLoader.loadCSS('screens/shared/screenCommon.css', 'screens-shared-screenCommon-css');
                } catch (error) {
                    console.warn('Failed to load shared CSS:', error);
                }
            }
            // Load HTML template from external file
            const html = await window.templateLoader.loadScreenTemplate('screens/arena', 'arenaBuilderScreen');
            this.element.innerHTML = html;

            // Load shared component CSS
            const componentCSS = [
                'screens/components/spell-card/spellCardComponent.css'
            ];
            for (const cssPath of componentCSS) {
                try {
                    if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                        await window.templateLoader.loadCSS(cssPath, cssPath.replace(/[\/\.]/g, '-'));
                    }
                } catch (error) {
                    console.warn('Failed to load component CSS:', error);
                }
            }
        } catch (error) {
            console.error('Failed to load arena builder template:', error);
            this.element.innerHTML = '<div class="arena-builder"><div class="arena-builder-header"><h1>Arena Builder</h1></div><div class="arena-builder-content"><p class="error-message">Failed to load arena builder. Please try again.</p></div></div>';
        }
        
        // Initialize card manager
        await this.initializeCardManager();
        
        // Load arena state or start new arena
        try {
            this.loadArenaState();
        } catch (e) {
            // Redirect happens inside loadArenaState
            return;
        }
        
        // Update UI
        this.updateUI();
    }

    async initializeCardManager() {
        if (!this.cardManager) {
            this.cardManager = new CardManager();
            await this.cardManager.loadCards();
        }
    }

    async onBeforeShow(data) {
        if (data && data.classId) {
            this.chosenClassId = data.classId;
        } else if (!this.chosenClassId) {
            this.chosenClassId = ClassManager.getActiveClassId() || 'pyromancer';
        }
        if (this.chosenClassId) {
            ClassManager.setActiveClass(this.chosenClassId);
        }

        const savedState = ArenaStateManager.getState();
        if (!savedState || savedState.phase === 'completed') {
            this.startNewArena(this.chosenClassId);
            return;
        }

        // Regenerate choices on fresh arena with correct class
        if (this.arenaCards.length === 0) {
            this.currentChoices = [];
            this.generateNewChoices();
            this.updateUI();
        }
    }

    bindEvents() {
        // Header buttons
        this.addEventListenerSafe(
            this.element.querySelector('.back-btn'),
            'click',
            () => this.goBack()
        );

        this.addEventListenerSafe(
            this.element.querySelector('.new-arena-btn'),
            'click',
            () => this.startNewArena()
        );

        this.addEventListenerSafe(
            this.element.querySelector('.resume-arena-btn'),
            'click',
            () => this.resumeArena()
        );

        // Start Arena button
        this.addEventListenerSafe(
            this.element.querySelector('#start-arena-btn'),
            'click',
            () => this.startArena()
        );
    }

    loadArenaState() {
        const state = ArenaStateManager.getState();
        
        if (state) {
            // If in adventure phase, redirect to adventure screen
            if (state.phase === 'adventure') {
                this.navigateTo('arena-adventure');
                return;
            }

            // If completed, start fresh
            if (state.phase === 'completed') {
                this.startNewArena();
                return;
            }
            
            this.arenaCards = state.arenaCards || [];
            this.chosenClassId = state.chosenClass || null;
            this.isArenaComplete = this.arenaCards.length >= this.ARENA_DECK_SIZE;
            
            // Show resume button if there's a saved arena
            const resumeBtn = this.element.querySelector('.resume-arena-btn');
            if (resumeBtn && this.arenaCards.length > 0) {
                resumeBtn.classList.remove('hidden');
            }
            
            // Generate new choices if arena is not complete
            if (!this.isArenaComplete) {
                this.generateNewChoices();
            }
        } else {
            this.startNewArena();
        }
    }

    saveArenaState() {
        ArenaStateManager.saveState({
            arenaCards: this.arenaCards,
            phase: 'builder',
            chosenClass: this.chosenClassId,
            timestamp: Date.now()
        });
    }

    startNewArena(classId) {
        this.arenaCards = [];
        this.isArenaComplete = false;
        this.chosenClassId = classId || this.chosenClassId || 'pyromancer';
        this.saveArenaState();
        
        // Hide resume button
        const resumeBtn = this.element.querySelector('.resume-arena-btn');
        if (resumeBtn) {
            resumeBtn.classList.add('hidden');
        }
        
        this.generateNewChoices();
        this.updateUI();
    }

    resumeArena() {
        if (this.isArenaComplete) {
            this.updateUI();
        } else {
            this.generateNewChoices();
            this.updateUI();
        }
    }

    generateNewChoices() {
        if (this.isArenaComplete) return;
        
        // Get spells from CardManager
        let allSpells = [];
        if (this.cardManager && this.cardManager.allSpells) {
            allSpells = this.cardManager.allSpells;
        } else if (this.cardManager && typeof this.cardManager.getAllSpells === 'function') {
            allSpells = this.cardManager.getAllSpells();
        } else if (this.cardManager && this.cardManager.spells) {
            allSpells = this.cardManager.spells;
        } else {
            console.error('No spells available from card manager');
            return;
        }
        
        // Filter: neutral (no 'class' field) OR matches chosen class
        var progression = window.PlayerProgressionManager ?
            PlayerProgressionManager.getProgression() : null;
        const classId = this.chosenClassId || ClassManager.getActiveClassId() || 'pyromancer';
        const filteredSpells = allSpells.filter(function(card) {
            if (card.class) return card.class === classId;
            if (progression) return PlayerProgressionManager.isCardUnlocked(card, progression);
            return true;
        });
        
        this.currentChoices = [];
        
        // Get 3 random unique spells from filtered pool
        const availableSpells = [...filteredSpells];
        for (let i = 0; i < this.CARDS_PER_CHOICE && availableSpells.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * availableSpells.length);
            const selectedSpell = availableSpells.splice(randomIndex, 1)[0];
            this.currentChoices.push(selectedSpell);
        }
    }

    selectCard(cardId) {
        const selectedCard = this.currentChoices.find(card => card.id === cardId);
        if (!selectedCard) return;
        
        // Add card to arena deck with unique instanceId for upgrade tracking
        const cardWithId = {
            ...selectedCard,
            instanceId: selectedCard.id + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)
        };
        this.arenaCards.push(cardWithId);
        
        // Check if arena is complete
        if (this.arenaCards.length >= this.ARENA_DECK_SIZE) {
            this.isArenaComplete = true;
        }
        
        // Save state
        this.saveArenaState();
        
        // Update UI
        this.updateUI();
        
        // Generate new choices if not complete
        if (!this.isArenaComplete) {
            this.generateNewChoices();
            this.renderCardChoices();
        }
    }

    updateUI() {
        this.updateProgress();
        this.updateArenaCardsList();
        this.updateManaCurve();
        
        if (this.isArenaComplete) {
            this.showArenaComplete();
        } else {
            this.showCardSelection();
            this.renderCardChoices();
        }
    }

    updateProgress() {
        const countElement = this.element.querySelector('#arena-card-count');
        const fillElement = this.element.querySelector('#progress-fill');
        
        if (countElement) {
            countElement.textContent = `${this.arenaCards.length}/${this.ARENA_DECK_SIZE}`;
        }
        
        if (fillElement) {
            const percentage = (this.arenaCards.length / this.ARENA_DECK_SIZE) * 100;
            fillElement.style.setProperty('--progress-width', `${percentage}%`);
        }
    }

    updateArenaCardsList() {
        const listElement = this.element.querySelector('#arena-cards-list');
        if (!listElement) return;
        
        const uniqueCards = CardListUtils.groupAndSortCards(this.arenaCards);
        const template = this.element.querySelector('#arena-card-item-template');
        if (!template) return;

        listElement.innerHTML = '';
        uniqueCards.forEach(card => {
            const fragment = template.content.cloneNode(true);
            const item = fragment.querySelector('.arena-card-item');
            item.querySelector('.arena-card-icon').textContent = card.art;
            item.querySelector('.arena-card-name').textContent = card.name;
            item.querySelector('.arena-card-count').textContent = 'x' + card.count;
            item.querySelector('.arena-card-mana').textContent = card.mana + ' Mana';
            listElement.appendChild(fragment);
        });
    }

    updateManaCurve() {
        const chartElement = this.element.querySelector('#mana-chart');
        if (!chartElement) return;
        
        const manaCounts = ManaCurveUtils.calculateDistribution(this.arenaCards);
        
        chartElement.innerHTML = '';
        manaCounts.forEach((count, mana) => {
            const bar = document.createElement('div');
            bar.className = 'mana-bar';
            
            const maxHeight = 60;
            const height = this.arenaCards.length > 0 ? (count / Math.max(...manaCounts)) * maxHeight : 4;
            bar.style.setProperty('--bar-height', `${Math.max(height, 4)}px`);
            
            bar.innerHTML = `
                <span class="mana-bar-count">${count}</span>
                <span class="mana-bar-label">${mana === 6 ? '6+' : mana}</span>
            `;
            
            chartElement.appendChild(bar);
        });
    }

    showCardSelection() {
        const selectionPanel = this.element.querySelector('#card-selection-panel');
        const completePanel = this.element.querySelector('#arena-complete-panel');
        
        if (selectionPanel) selectionPanel.classList.remove('hidden');
        if (completePanel) completePanel.classList.add('hidden');
    }

    showArenaComplete() {
        const selectionPanel = this.element.querySelector('#card-selection-panel');
        const completePanel = this.element.querySelector('#arena-complete-panel');
        
        if (selectionPanel) selectionPanel.classList.add('hidden');
        if (completePanel) completePanel.classList.remove('hidden');
    }

    renderCardChoices() {
        const choicesElement = this.element.querySelector('#card-choices');
        if (!choicesElement) return;

        choicesElement.innerHTML = '';

        this.currentChoices.forEach(card => {
            const cardEl = SpellCardComponent.createCardElement(card, {
                extraClasses: ['card-compact-hover']
            });
            cardEl.addEventListener('click', () => this.selectCard(card.id));
            choicesElement.appendChild(cardEl);
        });
    }

    async goBack() {
        await this.navigateTo('mainmenu');
    }

    startArena() {
        // Mark state as adventure phase
        const arenaState = {
            arenaCards: this.arenaCards,
            chosenClass: this.chosenClassId || ClassManager.getActiveClassId() || 'pyromancer',
            phase: 'adventure',
            currentRound: 1,
            playerHealth: 30,
            maxHealth: 30,
            deckUpgrades: {},
            minHealBonus: 0,
            currentShield: 0,
            runResult: null,
            timestamp: Date.now()
        };
        ArenaStateManager.saveState(arenaState);
        this.navigateTo('arena-adventure');
    }

    getScreenClass() {
        return 'arena-builder';
    }

    getScreenId() {
        return 'arena-builder';
    }
}

// Export to global scope
window.ArenaBuilderScreen = ArenaBuilderScreen;
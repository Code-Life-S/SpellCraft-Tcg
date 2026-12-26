/**
 * DeckBuilderScreen - Deck building and customization interface
 * Allows players to create and modify their spell decks
 */
class DeckBuilderScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.cardManager = null;
        this.availableSpells = [];
        this.currentDeck = {
            name: "New Deck",
            cards: [],
            maxCards: 30
        };
        this.filters = {
            search: "",
            mana: "all",
            rarity: "all"
        };
        this.selectedCard = null;
        this.chosenClassId = 'pyromancer';
    }

    async setupContent() {
        try {
            // Load shared component CSS before screen-specific CSS
            if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
                await window.templateLoader.loadCSSList([
                    'screens/shared/screenCommon.css',
                    'screens/components/spell-card/spellCardComponent.css'
                ]);
            }

            // Load HTML template from external file
            const html = await window.templateLoader.loadScreenTemplate('screens/deckbuilder', 'deckBuilderScreen');
            this.element.innerHTML = html;

            // Initialize card manager
            this.cardManager = new CardManager();
            await this.cardManager.loadCards();
            
            // Load available spells
            this.availableSpells = this.cardManager.getAllCards();
            
            // Load existing decks or create default
            this.loadDecks();
            
            // Setup initial UI
            this.updateDeckInfo();
            this.updateSpellGrid();
            this.updateManaChart();
            
            console.log('✅ DeckBuilderScreen content setup complete');
        } catch (error) {
            console.error('Failed to setup DeckBuilderScreen content:', error);
            this.element.innerHTML = '<div class="error-message">Failed to load deck builder.</div>';
        }
    }

    async onBeforeShow(data) {
        // If a deckId is provided, load that deck
        if (data && data.deckId) {
            await this.loadDeckById(data.deckId);
        } else if (data && data.classId) {
            this.createNewDeck(data.classId);
        } else {
            this.createNewDeck();
        }
        
        // Update UI after loading deck
        this.updateDeckInfo();
        this.updateDeckCardsList();
        this.updateManaChart();
        this.updateSpellGrid(); // Update spell grid to show proper indicators
    }

    getHeaderConfig() {
        return {
            title: 'Deck Builder',
            icon: '\uD83C\uDFD7\uFE0F',
            actions: [
                {
                    id: 'save-deck-btn',
                    className: 'save-deck-btn',
                    icon: '\uD83D\uDCBE',
                    label: 'Save',
                    title: 'Save Current Deck',
                    onClick: () => this.saveDeck()
                },
                {
                    id: 'delete-deck-btn',
                    className: 'delete-deck-btn',
                    icon: '\uD83D\uDDD1\uFE0F',
                    label: 'Delete',
                    title: 'Delete Current Deck',
                    onClick: () => this.deleteDeck()
                },
                {
                    id: 'new-deck-btn',
                    className: 'new-deck-btn',
                    icon: '\u2795',
                    label: 'New Deck',
                    title: 'Create New Deck',
                    onClick: () => this.createNewDeck()
                }
            ]
        };
    }

    getOptionsConfig() {
        return {
            backLabel: 'Back to Decks',
            onBack: () => this.navigateTo('deck-list')
        };
    }

    bindEvents() {
        if (!this.element) return;

        // Deck name editing
        this.addEventListenerSafe(
            this.element.querySelector('.deck-name-input'),
            'input',
            (e) => {
                this.currentDeck.name = e.target.value;
            }
        );

        // Filters
        this.addEventListenerSafe(
            this.element.querySelector('.search-input'),
            'input',
            (e) => {
                this.filters.search = e.target.value.toLowerCase();
                this.updateSpellGrid();
            }
        );
        this.addEventListenerSafe(
            this.element.querySelector('.mana-filter'),
            'change',
            (e) => {
                this.filters.mana = e.target.value;
                this.updateSpellGrid();
            }
        );
        this.addEventListenerSafe(
            this.element.querySelector('.rarity-filter'),
            'change',
            (e) => {
                this.filters.rarity = e.target.value;
                this.updateSpellGrid();
            }
        );
        this.addEventListenerSafe(
            this.element.querySelector('.clear-filters-btn'),
            'click',
            () => {
                this.clearFilters();
            }
        );

        // Spell grid interactions
        const spellGrid = this.element.querySelector('.spell-grid');
        this.addEventListenerSafe(
            spellGrid,
            'click',
            (e) => {
                const spellCard = e.target.closest('.card');
                if (spellCard) {
                    this.handleSpellCardClick(spellCard);
                }
            }
        );
        this.addEventListenerSafe(
            spellGrid,
            'keydown',
            (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const spellCard = e.target.closest('.card');
                if (!spellCard) return;
                e.preventDefault();
                this.handleSpellCardClick(spellCard);
            }
        );

        // Deck list interactions
        const deckCardsList = this.element.querySelector('.deck-cards-list');
        this.addEventListenerSafe(
            deckCardsList,
            'click',
            (e) => {
                const deckCard = e.target.closest('.deck-card');
                if (deckCard) {
                    this.handleDeckCardClick(deckCard);
                }
            }
        );
        this.addEventListenerSafe(
            deckCardsList,
            'keydown',
            (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const deckCard = e.target.closest('.deck-card');
                if (!deckCard) return;
                e.preventDefault();
                this.handleDeckCardClick(deckCard);
            }
        );
    }

    handleSpellCardClick(spellCard) {
        const spellId = spellCard.dataset.spellId;
        const spell = this.availableSpells.find(s => s.id === spellId);
        
        if (!spell) return;

        // Don't allow clicking on locked cards (progression-locked)
        if (spellCard.classList.contains('locked')) {
            this.showMessage('Card locked - earn more XP and level up to unlock!', 'warning');
            return;
        }

        // Don't allow clicking on disabled cards
        if (spellCard.classList.contains('disabled')) {
            this.showMessage('Maximum 2 copies per card allowed!', 'warning');
            return;
        }

        // Add to deck if not at max capacity
        if (this.currentDeck.cards.length < this.currentDeck.maxCards) {
            this.addCardToDeck(spell);
        } else {
            this.showMessage('Deck is full! Remove cards first.', 'warning');
        }
    }

    handleDeckCardClick(deckCard) {
        const spellId = deckCard.dataset.spellId;
        this.removeCardFromDeck(spellId);
    }

    addCardToDeck(spell) {
        // Check if we already have 2 copies (max per card)
        const existingCount = this.currentDeck.cards.filter(c => c.id === spell.id).length;
        if (existingCount >= 2) {
            this.showMessage('Maximum 2 copies per card allowed!', 'warning');
            return;
        }

        this.currentDeck.cards.push({ ...spell });
        this.updateDeckInfo();
        this.updateDeckCardsList();
        this.updateManaChart();
        this.updateSpellGrid(); // Update spell grid to reflect new card counts
    }

    removeCardFromDeck(spellId) {
        const index = this.currentDeck.cards.findIndex(c => c.id === spellId);
        if (index !== -1) {
            const removedCard = this.currentDeck.cards.splice(index, 1)[0];
            this.updateDeckInfo();
            this.updateDeckCardsList();
            this.updateManaChart();
            this.updateSpellGrid(); // Update spell grid to reflect new card counts
        }
    }

    updateDeckInfo() {
        const deckNameInput = this.element.querySelector('.deck-name-input');
        const cardCount = this.element.querySelector('.card-count');
        const classIndicator = this.element.querySelector('.deck-class-indicator');
        
        if (deckNameInput) deckNameInput.value = this.currentDeck.name;
        if (cardCount) cardCount.textContent = `${this.currentDeck.cards.length}/${this.currentDeck.maxCards}`;
        
        // Update class indicator
        if (!classIndicator) {
            var statContainer = this.element.querySelector('.deck-stats');
            if (statContainer) {
                var indicator = document.createElement('div');
                indicator.className = 'stat-item deck-class-indicator';
                var cls = window.getClassById ? window.getClassById(this.chosenClassId) : null;
                indicator.innerHTML = '<span class="stat-label">Class:</span>' +
                    '<span class="stat-value">' + (cls ? cls.art + ' ' + cls.name : this.chosenClassId) + '</span>';
                statContainer.appendChild(indicator);
            }
        } else {
            var cls = window.getClassById ? window.getClassById(this.chosenClassId) : null;
            classIndicator.innerHTML = '<span class="stat-label">Class:</span>' +
                '<span class="stat-value">' + (cls ? cls.art + ' ' + cls.name : this.chosenClassId) + '</span>';
        }
    }

    updateSpellGrid() {
        const spellGrid = this.element.querySelector('.spell-grid');
        if (!spellGrid) return;

        // Calculate card counts in current deck
        const deckCardCounts = {};
        this.currentDeck.cards.forEach(card => {
            deckCardCounts[card.id] = (deckCardCounts[card.id] || 0) + 1;
        });

        var progression = window.PlayerProgressionManager ?
            PlayerProgressionManager.getProgression() : null;

        // Filter and sort spells
        let filteredSpells = this.availableSpells.filter(spell => {
            // Class filter: neutral (no class field) OR matches chosen class
            const matchesClass = !spell.class || spell.class === this.chosenClassId;
            
            const matchesSearch = !this.filters.search || 
                spell.name.toLowerCase().includes(this.filters.search) ||
                spell.text.toLowerCase().includes(this.filters.search);
            
            const matchesMana = this.filters.mana === 'all' || 
                spell.mana.toString() === this.filters.mana;
            
            const matchesRarity = this.filters.rarity === 'all' || 
                spell.rarity === this.filters.rarity;

            return matchesClass && matchesSearch && matchesMana && matchesRarity;
        }).sort((a, b) => {
            // First sort by mana cost
            if (a.mana !== b.mana) {
                return a.mana - b.mana;
            }
            // Then sort by name
            return a.name.localeCompare(b.name);
        });

        // Generate spell cards HTML
        spellGrid.innerHTML = '';
        filteredSpells.forEach(spell => {
            var isLocked = false;
            var lockReason = '';
            if (!spell.class && progression) {
                isLocked = !PlayerProgressionManager.isCardUnlocked(spell, progression);
                if (isLocked) {
                    var unlockLevel = PlayerProgressionManager.getCardUnlockLevel(spell.id);
                    lockReason = 'Level ' + unlockLevel + ' required';
                }
            }

            const countInDeck = deckCardCounts[spell.id] || 0;
            const isMaxed = countInDeck >= 2;

            const cardEl = SpellCardComponent.createCardElement(spell, {
                disabled: isMaxed,
                locked: isLocked,
                lockReason: lockReason,
                extraClasses: ['card-compact-hover']
            });
            cardEl.dataset.spellId = spell.id;
            cardEl.setAttribute('role', 'button');
            cardEl.setAttribute('tabindex', '0');

            if (!isLocked && countInDeck > 0) {
                const badge = document.createElement('div');
                badge.className = 'card-count-indicator';
                badge.textContent = countInDeck + '/2';
                cardEl.appendChild(badge);
            }

            spellGrid.appendChild(cardEl);
        });
    }

    updateDeckCardsList() {
        const deckCardsList = this.element.querySelector('.deck-cards-list');
        if (!deckCardsList) return;

        const uniqueCards = CardListUtils.groupAndSortCards(this.currentDeck.cards);
        const template = this.element.querySelector('#deck-card-item-template');
        if (!template) return;

        deckCardsList.innerHTML = '';
        uniqueCards.forEach(card => {
            const fragment = template.content.cloneNode(true);
            const item = fragment.querySelector('.deck-card');
            item.dataset.spellId = card.id;
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', '0');
            item.querySelector('.builder-deck-list-mana').textContent = card.mana;
            item.querySelector('.builder-deck-list-art').textContent = card.art;
            item.querySelector('.builder-deck-list-name').textContent = card.name;
            item.querySelector('.builder-deck-list-count').textContent = '\u00d7' + card.count;
            deckCardsList.appendChild(fragment);
        });
    }

    updateManaChart() {
        const manaChart = this.element.querySelector('.mana-chart');
        if (!manaChart) return;

        const manaCounts = ManaCurveUtils.calculateDistribution(this.currentDeck.cards);
        const maxCount = Math.max(...manaCounts, 1);

        manaChart.innerHTML = manaCounts.map(function(count, mana) {
            const height = (count / maxCount) * 100;
            const label = mana === 6 ? '6+' : mana.toString();
            return '<div class="mana-bar">' +
                '<div class="mana-bar-fill" style="height: ' + height + '%"></div>' +
                '<div class="mana-bar-count">' + count + '</div>' +
                '<div class="mana-bar-label">' + label + '</div>' +
            '</div>';
        }).join('');
    }

    clearFilters() {
        this.filters = { search: "", mana: "all", rarity: "all" };
        
        const searchInput = this.element.querySelector('.search-input');
        const manaFilter = this.element.querySelector('.mana-filter');
        const rarityFilter = this.element.querySelector('.rarity-filter');
        
        if (searchInput) searchInput.value = '';
        if (manaFilter) manaFilter.value = 'all';
        if (rarityFilter) rarityFilter.value = 'all';
        
        this.updateSpellGrid();
    }

    saveDeck() {
        try {
            // Convert deck format for storage
            const deckToSave = {
                id: this.currentDeck.id || 'deck_' + Date.now(),
                name: this.currentDeck.name,
                description: this.currentDeck.description || '',
                class: this.chosenClassId || 'pyromancer',
                cards: this.convertCardsToStorageFormat(this.currentDeck.cards),
                isDefault: false
            };
            
            this.cardManager.deckStorage.saveDeck(deckToSave);
            this.currentDeck.id = deckToSave.id; // Update current deck with ID
            this.showMessage(`Deck "${this.currentDeck.name}" saved!`, 'success');
        } catch (error) {
            this.showMessage(`Error saving deck: ${error.message}`, 'error');
        }
    }

    deleteDeck() {
        if (!this.currentDeck.id) {
            this.showMessage('Cannot delete unsaved deck', 'warning');
            return;
        }
        
        if (confirm(`Are you sure you want to delete "${this.currentDeck.name}"?`)) {
            try {
                this.cardManager.deckStorage.deleteDeck(this.currentDeck.id);
                this.createNewDeck();
                this.showMessage('Deck deleted!', 'info');
            } catch (error) {
                this.showMessage(`Error deleting deck: ${error.message}`, 'error');
            }
        }
    }

    createNewDeck(classId) {
        this.chosenClassId = classId || ClassManager.getActiveClassId() || 'pyromancer';
        ClassManager.setActiveClass(this.chosenClassId);
        this.currentDeck = {
            id: null, // Will be assigned when saved
            name: "New Deck",
            description: "",
            cards: [],
            maxCards: 30
        };
        
        this.updateDeckInfo();
        this.updateDeckCardsList();
        this.updateManaChart();
        this.updateSpellGrid(); // Update spell grid to clear any indicators
    }

    loadDecks() {
        const decks = this.cardManager.deckStorage.getAllDecks();
        if (decks.length > 0) {
            // Load first available deck
            this.loadDeckById(decks[0].id);
        }
    }

    async loadDeckById(deckId) {
        const foundDeck = this.cardManager.deckStorage.getDeck(deckId);
        
        if (foundDeck) {
            // Restore class from deck
            this.chosenClassId = foundDeck.class || 'pyromancer';
            ClassManager.setActiveClass(this.chosenClassId);
            // Convert storage format to deck builder format
            this.currentDeck = this.convertStorageDeckToBuilder(foundDeck);
            console.log(`Loaded deck: ${foundDeck.name}`);
            return;
        }
        
        // If no deck found, create new deck
        console.warn(`Deck with ID ${deckId} not found, creating new deck`);
        this.createNewDeck();
    }

    convertStorageDeckToBuilder(storageDeck) {
        const convertedDeck = {
            id: storageDeck.id,
            name: storageDeck.name,
            description: storageDeck.description || '',
            cards: [],
            maxCards: 30
        };
        
        // Convert card definitions to actual card objects
        storageDeck.cards.forEach(cardDef => {
            const spell = this.availableSpells.find(s => s.id === cardDef.id);
            if (spell) {
                // Add the specified number of copies
                for (let i = 0; i < cardDef.count; i++) {
                    convertedDeck.cards.push({ ...spell });
                }
            } else {
                console.warn(`Spell ${cardDef.id} not found in available spells`);
            }
        });
        
        return convertedDeck;
    }

    convertCardsToStorageFormat(cards) {
        // Group cards by ID and count
        const cardCounts = {};
        cards.forEach(card => {
            cardCounts[card.id] = (cardCounts[card.id] || 0) + 1;
        });
        
        // Convert to storage format
        return Object.keys(cardCounts).map(cardId => ({
            id: cardId,
            count: cardCounts[cardId]
        }));
    }

    getScreenClass() {
        return 'view-deck-builder';
    }

    getScreenId() {
        return 'deck-builder';
    }
}

// Export to global scope
window.DeckBuilderScreen = DeckBuilderScreen;
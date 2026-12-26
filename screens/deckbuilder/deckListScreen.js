class DeckListScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.cardManager = null;
        this.decks = [];
    }

    async setupContent() {
        if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
            await window.templateLoader.loadCSSList(['screens/shared/screenCommon.css']);
        }

        // Load decks from CardManager
        this.cardManager = new CardManager();
        await this.cardManager.loadCards();

        // Load HTML template (also loads deckListScreen.css)
        const html = await window.templateLoader.loadScreenTemplate('screens/deckbuilder', 'deckListScreen');
        this.element.innerHTML = html;

        // Initial load of decks and render
        this.loadAllDecks();
        this.renderDecks();
    }

    async onBeforeShow(data) {
        // Refresh deck data every time we show this screen
        // This ensures we see any changes made in the deck builder
        this.loadAllDecks();
        this.renderDecks();
    }

    loadAllDecks() {
        // Get all decks from unified storage
        this.decks = this.cardManager.deckStorage.getAllDecks();
        console.log(`Loaded ${this.decks.length} decks from unified storage`);
    }

    renderDecks() {
        const deckList = this.element.querySelector('.deck-list');
        const emptyMsg = this.element.querySelector('.empty-deck-message');
        // Remove all children
        while (deckList.firstChild) deckList.removeChild(deckList.firstChild);
        if (!this.decks.length) {
            emptyMsg.classList.remove('hidden');
            return;
        } else {
            emptyMsg.classList.add('hidden');
        }
        this.decks.forEach(deck => {
            const item = document.createElement('div');
            item.className = 'deck-list-item';
            item.dataset.deckId = deck.id;
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', '0');

            const classIcon = document.createElement('span');
            classIcon.className = 'deck-list-class';
            var cls = window.getClassById ? window.getClassById(deck.class || 'pyromancer') : null;
            classIcon.textContent = cls ? cls.art : '?';
            item.appendChild(classIcon);

            const name = document.createElement('span');
            name.className = 'deck-list-name';
            name.textContent = deck.name;
            item.appendChild(name);

            const count = document.createElement('span');
            count.className = 'deck-list-count';
            // Calculate total cards for predefined decks
            const totalCards = this.calculateDeckSize(deck);
            count.textContent = `${totalCards} cards`;
            item.appendChild(count);

            // Only show delete button for custom decks (not default ones)
            if (!deck.isDefault) {
                const delBtn = document.createElement('button');
                delBtn.className = 'delete-deck-btn';
                delBtn.title = 'Delete Deck';
                delBtn.dataset.deckId = deck.id;
                delBtn.textContent = '🗑️';
                item.appendChild(delBtn);
            }

            deckList.appendChild(item);
        });
    }

    calculateDeckSize(deck) {
        if (deck.cards && Array.isArray(deck.cards)) {
            // With unified storage, all decks use {id, count} format
            return deck.cards.reduce((total, cardDef) => total + (cardDef.count || 1), 0);
        }
        return 0;
    }

    getHeaderConfig() {
        return {
            title: 'Your Decks',
            icon: '\uD83D\uDCDA',
            actions: [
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
            backLabel: 'Back to Main Menu',
            onBack: () => this.navigateTo('mainmenu')
        };
    }

    bindEvents() {
        // Deck list click (select or delete)
        this.addEventListenerSafe(
            this.element.querySelector('.deck-list'),
            'click',
            (e) => {
                const deleteBtn = e.target.closest('.delete-deck-btn');
                if (deleteBtn) {
                    const deckId = deleteBtn.dataset.deckId;
                    this.deleteDeck(deckId);
                    return;
                }
                const deckItem = e.target.closest('.deck-list-item');
                if (deckItem) {
                    const deckId = deckItem.dataset.deckId;
                    this.openDeck(deckId);
                }
            }
        );
        this.addEventListenerSafe(
            this.element.querySelector('.deck-list'),
            'keydown',
            (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const deckItem = e.target.closest('.deck-list-item');
                if (!deckItem || e.target.closest('.delete-deck-btn')) return;
                e.preventDefault();
                this.openDeck(deckItem.dataset.deckId);
            }
        );
    }

    createNewDeck() {
        this.navigateTo('class-select', { mode: 'deck_builder' });
    }

    deleteDeck(deckId) {
        if (!confirm('Are you sure you want to delete this deck?')) return;
        
        try {
            this.cardManager.deckStorage.deleteDeck(deckId);
            this.loadAllDecks();
            this.renderDecks();
            this.showMessage('Deck deleted!', 'info');
        } catch (error) {
            this.showMessage(`Error deleting deck: ${error.message}`, 'error');
        }
    }

    openDeck(deckId) {
        this.navigateTo('deck-builder', { deckId });
    }

    getScreenClass() {
        return 'view-deck-list';
    }
    getScreenId() {
        return 'deck-list';
    }
}
window.DeckListScreen = DeckListScreen;
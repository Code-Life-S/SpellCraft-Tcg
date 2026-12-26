class PlayerHandComponent {
    constructor(rootElement, containerSelector) {
        this.root = rootElement;
        this.container = rootElement.querySelector(containerSelector);
        this.onCardClick = null;
    }

    destroy() {
        this.root = null;
        this.container = null;
        this.onCardClick = null;
    }

    render(cards, currentMana) {
        this.container.innerHTML = '';
        cards.forEach((card, index) => {
            const el = this.createCardElement(card, index, currentMana);
            this.container.appendChild(el);
        });
    }

    createCardElement(card, index, currentMana) {
        const isUnplayable = currentMana !== undefined && card.mana > currentMana;
        const cardDiv = SpellCardComponent.createCardElement(card, { unplayable: isUnplayable });
        cardDiv.dataset.handIndex = index;
        cardDiv.dataset.instanceId = card.instanceId || '';

        // Keyboard accessibility: hand cards act as buttons
        cardDiv.setAttribute('role', 'button');
        cardDiv.setAttribute('tabindex', '0');
        cardDiv.setAttribute('aria-pressed', 'false');
        cardDiv.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                cardDiv.click();
            }
        });

        return cardDiv;
    }

    selectCard(index) {
        this.deselectAll();
        const card = this.container.querySelector(`[data-hand-index="${index}"]`);
        if (card) {
            card.classList.add('selected');
            card.setAttribute('aria-pressed', 'true');
        }
    }

    deselectAll() {
        this.container.querySelectorAll('.card').forEach(c => {
            c.classList.remove('selected');
            c.setAttribute('aria-pressed', 'false');
        });
    }

    addCastingEffect(index) {
        const card = this.container.querySelector(`[data-hand-index="${index}"]`);
        if (card) {
            card.classList.add('casting');
        }
    }

    removeCardFromDom(index) {
        const card = this.container.querySelector(`[data-hand-index="${index}"]`);
        if (card && card.parentNode) {
            card.parentNode.removeChild(card);
        }
    }

    bindClick(handler) {
        this.onCardClick = handler;
    }
}

window.PlayerHandComponent = PlayerHandComponent;

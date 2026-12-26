class MulliganComponent {
    constructor(rootElement) {
        this.root = rootElement;
        this.selectedIndices = null;
        this.hand = [];
        this.deckAccessor = null;
        this.onComplete = null;
        this.maxReplace = 3;
    }

    start(playerHand, deckAccessor, options) {
        if (this.root.querySelector('#mulligan-overlay')) return;

        this.hand = playerHand.slice();
        this.deckAccessor = deckAccessor;
        this.onComplete = options.onComplete || null;
        this.maxReplace = options.maxReplace || 3;
        this.selectedIndices = new Set();

        this._render();
    }

    destroy() {
        this.root = null;
        this.selectedIndices = null;
        this.hand = null;
        this.deckAccessor = null;
        this.onComplete = null;
    }

    _render() {
        var overlay = document.createElement('div');
        overlay.id = 'mulligan-overlay';
        overlay.className = 'mulligan-overlay';

        var panel = document.createElement('div');
        panel.className = 'mulligan-panel';

        var hand = document.createElement('div');
        hand.className = 'mulligan-hand';
        hand.id = 'mulligan-hand';

        var bottom = document.createElement('div');
        bottom.className = 'mulligan-bottom';

        var title = document.createElement('h2');
        title.className = 'mulligan-title';
        title.textContent = 'Choose cards to replace (click or Enter to toggle)';

        var confirmBtn = document.createElement('button');
        confirmBtn.className = 'mulligan-confirm-btn';
        confirmBtn.id = 'confirm-mulligan';
        confirmBtn.textContent = 'Confirm';

        bottom.appendChild(title);
        bottom.appendChild(confirmBtn);
        panel.appendChild(hand);
        panel.appendChild(bottom);
        overlay.appendChild(panel);

        var gameBoard = this.root.querySelector('.game-board');
        if (gameBoard) {
            gameBoard.appendChild(overlay);
        } else {
            this.root.appendChild(overlay);
        }

        this._renderCards();
        this._bindEvents();
    }

    _renderCards() {
        var container = this.root.querySelector('#mulligan-hand');
        if (!container) return;
        container.innerHTML = '';
        var _this = this;

        this.hand.forEach(function(card, index) {
            var el = SpellCardComponent.createCardElement(card, {
                baseClass: 'mulligan-card'
            });
            el.dataset.handIndex = index;
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-pressed', 'false');
            el.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    _this._handleCardClick(index, el);
                }
            });
            container.appendChild(el);
        });
    }

    _bindEvents() {
        var _this = this;

        // Card clicks via delegation
        this.root.addEventListener('click', function(e) {
            var cardEl = e.target.closest('.mulligan-card');
            if (cardEl) {
                var index = parseInt(cardEl.dataset.handIndex);
                if (!isNaN(index)) {
                    _this._handleCardClick(index, cardEl);
                }
            }
        });

        // Confirm button
        var btn = this.root.querySelector('#confirm-mulligan');
        if (btn) {
            btn.addEventListener('click', function() {
                _this._confirm();
            });
        }
    }

    _handleCardClick(index, cardEl) {
        if (this.selectedIndices.has(index)) {
            this.selectedIndices.delete(index);
            cardEl.classList.remove('mulligan-selected');
            cardEl.setAttribute('aria-pressed', 'false');
        } else {
            this.selectedIndices.add(index);
            cardEl.classList.add('mulligan-selected');
            cardEl.setAttribute('aria-pressed', 'true');
        }
    }

    _confirm() {
        if (this.selectedIndices.size === 0) {
            this._end();
            if (this.onComplete) {
                this.onComplete(this.hand.slice());
            }
            return;
        }

        var indices = Array.from(this.selectedIndices).sort(function(a, b) { return b - a; });
        var replacedCards = [];
        var newHand = this.hand.slice();

        indices.forEach(function(idx) {
            replacedCards.push(newHand[idx]);
        });

        indices.forEach(function(idx) {
            newHand.splice(idx, 1);
        });

        // Return replaced cards to deck
        if (this.deckAccessor.returnCards) {
            this.deckAccessor.returnCards(replacedCards);
        }

        // Draw new cards
        var newCards = [];
        if (this.deckAccessor.drawCards) {
            newCards = this.deckAccessor.drawCards(replacedCards.length);
        }

        newCards.forEach(function(card) {
            newHand.push(card);
        });

        if (this.onComplete) {
            this.onComplete(newHand);
        }

        this._end();
    }

    _end() {
        var overlay = this.root.querySelector('#mulligan-overlay');
        if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
    }
}

window.MulliganComponent = MulliganComponent;

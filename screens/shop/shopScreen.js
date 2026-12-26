var SHOP_ITEMS = [
    { id: 'title_queteur', name: 'Titre "Queteur"', desc: 'Affiche le titre "Queteur" sur votre profil', icon: '\uD83C\uDFC6', type: 'title', cost: 50 },
    { id: 'title_daily_master', name: 'Titre "Daily Master"', desc: 'Affiche le titre "Daily Master" sur votre profil', icon: '\uD83D\uDC51', type: 'title', cost: 150 },
    { id: 'icon_fire', name: 'Icone Feu', desc: 'Icone de flamme pour votre profil', icon: '\uD83D\uDD25', type: 'icon', cost: 30 },
    { id: 'icon_frost', name: 'Icone Givre', desc: 'Icone de cristal de givre pour votre profil', icon: '\u2744\uFE0F', type: 'icon', cost: 30 },
    { id: 'skin_gold', name: 'Skin Or', desc: 'Bordure doree sur toutes vos cartes', icon: '\u2B50', type: 'cardSkin', cost: 100 },
    { id: 'skin_night', name: 'Skin Nuit', desc: 'Bordure sombre et mysterieuse', icon: '\uD83C\uDF19', type: 'cardSkin', cost: 100 },
    { id: 'skin_hero_shadow', name: 'Skin Hero "Ombre"', desc: 'Apparence sombre pour votre heros', icon: '\uD83C\uDF11', type: 'heroSkin', cost: 200 }
];

class ShopScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this._buyParchmentsModal = null;
    }

    async setupContent() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
                await window.templateLoader.loadCSSList([
                    'screens/shared/screenCommon.css',
                    'screens/components/modal/modalComponent.css'
                ]);
            }
        } catch (error) {
            console.warn('Failed to load shared CSS:', error);
        }
        var html = await window.templateLoader.loadScreenTemplate('screens/shop', 'shopScreen');
        this.element.innerHTML = html;
    }

    getHeaderConfig() {
        return {
            title: 'Boutique',
            icon: '\uD83D\uDED2',
            context: [
                {
                    id: 'shop-balance',
                    className: 'screen-header-group',
                    children: [
                        { tag: 'span', className: 'screen-header-icon', text: '\uD83D\uDCDC' },
                        { tag: 'span', id: 'shop-balance-amount', className: 'screen-header-value', text: '0' }
                    ]
                }
            ]
        };
    }

    getOptionsConfig() {
        return {
            backLabel: 'Back to Main Menu',
            onBack: () => this._onBack()
        };
    }

    bindEvents() {
        this.addEventListenerSafe(
            this.element.querySelector('#buy-parchments'),
            'click',
            function() { this._showBuyParchmentsPlaceholder(); }.bind(this)
        );
    }

    onBeforeShow() {
        this._renderShop();
    }

    onAfterHide() {
        this.destroy();
    }

    onDestroy() {
        if (this._buyParchmentsModal && this._buyParchmentsModal.isOpen && this._buyParchmentsModal.isOpen()) {
            this._buyParchmentsModal.close();
        }
        this._buyParchmentsModal = null;
    }

    _onBack() {
        this.navigateTo('mainmenu');
    }

    _renderShop() {
        var balanceEl = this.element.querySelector('#shop-balance-amount');
        if (balanceEl && window.CurrencyManager) {
            balanceEl.textContent = CurrencyManager.getBalance();
        }

        var itemsEl = this.element.querySelector('#shop-items');
        if (!itemsEl) return;

        var html = '';
        for (var i = 0; i < SHOP_ITEMS.length; i++) {
            html += this._renderShopItem(i);
        }
        itemsEl.innerHTML = html;
        this._bindItemEvents();
    }

    _renderShopItem(index) {
        var item = SHOP_ITEMS[index];
        var owned = window.CurrencyManager ? CurrencyManager.isItemPurchased(item.id) : false;

        var itemClass = 'shop-item';
        if (owned) itemClass += ' owned';

        var actionHtml = '';
        if (owned) {
            actionHtml = '<div class="shop-item-owned-label">✔️ Possede</div>';
        } else {
            var balance = window.CurrencyManager ? CurrencyManager.getBalance() : 0;
            var canAfford = balance >= item.cost;
            actionHtml = '<button class="shop-btn-buy" data-shop-index="' + index + '"' +
                (!canAfford ? ' disabled' : '') + '>' +
                'Acheter 📜' + item.cost +
            '</button>';
        }

        return '<div class="' + itemClass + '">' +
            '<div class="shop-item-icon">' + item.icon + '</div>' +
            '<div class="shop-item-name">' + item.name + '</div>' +
            '<div class="shop-item-desc">' + item.desc + '</div>' +
            '<div class="shop-item-cost">📜 ' + item.cost + '</div>' +
            actionHtml +
        '</div>';
    }

    _bindItemEvents() {
        var self = this;
        var buyBtns = this.element.querySelectorAll('.shop-btn-buy');
        for (var i = 0; i < buyBtns.length; i++) {
            buyBtns[i].addEventListener('click', function(e) {
                var index = parseInt(e.currentTarget.dataset.shopIndex);
                self._buyItem(index);
            });
        }
    }

    _buyItem(index) {
        var item = SHOP_ITEMS[index];
        if (!item) return;

        if (!window.CurrencyManager) return;

        var success = CurrencyManager.purchaseItem(item.id, item.cost);
        if (success) {
            this._renderShop();
        }
    }

    _showBuyParchmentsPlaceholder() {
        var overlay = document.createElement('div');
        overlay.className = 'sc-modal-overlay';

        var panel = document.createElement('div');
        panel.className = 'shop-placeholder-panel sc-modal-panel';

        var icon = document.createElement('div');
        icon.className = 'shop-placeholder-icon';
        icon.textContent = 'Shopping bag';

        var title = document.createElement('h2');
        title.className = 'shop-placeholder-title';
        title.textContent = 'Achat de Parchemins';

        var text = document.createElement('p');
        text.className = 'shop-placeholder-text';
        text.appendChild(document.createTextNode('Le paiement en argent reel sera disponible prochainement.'));
        text.appendChild(document.createTextNode('En attendant, gagnez des Parchemins en completant vos quetes quotidiennes !'));

        var closeBtn = document.createElement('button');
        closeBtn.id = 'placeholder-close';
        closeBtn.className = 'shop-placeholder-close';
        closeBtn.type = 'button';
        closeBtn.textContent = 'Fermer';

        panel.appendChild(icon);
        panel.appendChild(title);
        panel.appendChild(text);
        panel.appendChild(closeBtn);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        var modal = window.ModalHelper.open(overlay, {
            initialFocusSelector: '#placeholder-close'
        });
        this._buyParchmentsModal = modal;

        closeBtn.addEventListener('click', function() {
            modal.close();
        });
    }

    getScreenClass() {
        return 'view-shop';
    }

    getScreenId() {
        return 'shop';
    }
}

window.ShopScreen = ShopScreen;

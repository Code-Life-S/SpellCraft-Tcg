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
    }

    async setupContent() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                await window.templateLoader.loadCSS('screens/shared/screenCommon.css', 'screens-shared-screenCommon-css');
            }
        } catch (error) {
            console.warn('Failed to load shared CSS:', error);
        }
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                await window.templateLoader.loadCSS('screens/shop/shopScreen.css', 'screens-shop-shopScreen-css');
            }
        } catch (error) {
            console.warn('Failed to load shop CSS:', error);
        }
        var html = await window.templateLoader.loadScreenTemplate('screens/shop', 'shopScreen');
        this.element.innerHTML = html;
    }

    bindEvents() {
        this.addEventListenerSafe(
            this.element.querySelector('#shop-back'),
            'click',
            function() { this._onBack(); }.bind(this)
        );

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
        overlay.className = 'shop-placeholder-overlay';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:1000;';

        var panel = document.createElement('div');
        panel.style.cssText = 'background:linear-gradient(135deg,#1a1a3e,#2a1a4e);border:1px solid #6a3aaa;border-radius:12px;padding:30px;text-align:center;max-width:360px;';

        panel.innerHTML = '<div style="font-size:48px;margin-bottom:16px;">📜</div>' +
            '<h2 style="color:#ffd700;margin:0 0 10px 0;">Achat de Parchemins</h2>' +
            '<p style="color:#aaa;margin:0 0 20px 0;font-size:13px;">' +
            'Le paiement en argent reel sera disponible prochainement.<br><br>' +
            'En attendant, gagnez des Parchemins en completant vos quetes quotidiennes !</p>' +
            '<button id="placeholder-close" style="background:linear-gradient(145deg,#6a3aaa,#5a2a9a);border:1px solid #8a5acc;color:#fff;padding:10px 28px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:bold;">Fermer</button>';

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        var closeBtn = panel.querySelector('#placeholder-close');
        closeBtn.addEventListener('click', function() {
            document.body.removeChild(overlay);
        });
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                document.body.removeChild(overlay);
            }
        });
    }

    destroy() {
    }

    getScreenClass() {
        return 'shop-screen';
    }

    getScreenId() {
        return 'shop';
    }
}

window.ShopScreen = ShopScreen;

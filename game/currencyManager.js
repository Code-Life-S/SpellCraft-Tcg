class CurrencyManager {
    static STORAGE_KEY = 'spellcaster_currency';
    static _listeners = [];

    static getDefaultState() {
        return {
            parchments: 0,
            purchases: [],
            version: 1
        };
    }

    static getState() {
        try {
            var raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (!parsed.version) parsed.version = 1;
                if (!parsed.purchases) parsed.purchases = [];
                if (parsed.parchments === undefined) parsed.parchments = 0;
                return parsed;
            }
        } catch (e) {
            console.warn('Failed to load currency, using defaults', e);
        }
        return this.getDefaultState();
    }

    static saveState(state) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Failed to save currency', e);
        }
    }

    static initialize() {
        var existing = localStorage.getItem(this.STORAGE_KEY);
        if (!existing) {
            this.saveState(this.getDefaultState());
        }
    }

    static getBalance() {
        var state = this.getState();
        return state.parchments || 0;
    }

    static addParchments(amount) {
        var state = this.getState();
        state.parchments = (state.parchments || 0) + amount;
        this.saveState(state);
        this._notify('balanceChanged', { parchments: state.parchments });
        return state.parchments;
    }

    static spendParchments(amount) {
        var state = this.getState();
        var balance = state.parchments || 0;
        if (balance < amount) return false;
        state.parchments = balance - amount;
        this.saveState(state);
        this._notify('balanceChanged', { parchments: state.parchments });
        return true;
    }

    static isItemPurchased(itemId) {
        var state = this.getState();
        return state.purchases.indexOf(itemId) !== -1;
    }

    static purchaseItem(itemId, cost) {
        var state = this.getState();
        if (state.purchases.indexOf(itemId) !== -1) return false;
        if ((state.parchments || 0) < cost) return false;
        state.parchments -= cost;
        state.purchases.push(itemId);
        this.saveState(state);
        this._notify('purchased', { itemId: itemId, parchments: state.parchments });
        return true;
    }

    static onUpdate(callback) {
        this._listeners.push(callback);
    }

    static _notify(eventType, data) {
        for (var i = 0; i < this._listeners.length; i++) {
            try {
                this._listeners[i](eventType, data);
            } catch (e) {
                console.warn('Currency listener error:', e);
            }
        }
    }
}

window.CurrencyManager = CurrencyManager;

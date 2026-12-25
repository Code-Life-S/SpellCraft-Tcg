class StateManager {
    static KEYS = Object.freeze({
        BEST_WAVE: 'bestWave',
        SPELLS_CAST: 'spellsCast',
        SOUND_ENABLED: 'soundEnabled',
        MUSIC_ENABLED: 'musicEnabled',
        HISTORY_VISIBLE: 'historyVisible',
        DECK_VISIBLE: 'deckVisible'
    });

    static getItem(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            console.error('Failed to read storage key:', key, e);
            return null;
        }
    }

    static setItem(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {
            console.error('Failed to write storage key:', key, e);
        }
    }

    static removeItem(key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error('Failed to remove storage key:', key, e);
        }
    }

    static getBoolean(key, defaultValue = false) {
        const raw = this.getItem(key);
        if (raw === null) return defaultValue;
        return raw === 'true';
    }

    static setBoolean(key, value) {
        this.setItem(key, value ? 'true' : 'false');
    }

    static getNumber(key, defaultValue = 0) {
        const raw = this.getItem(key);
        if (raw === null) return defaultValue;
        const parsed = parseInt(raw, 10);
        return Number.isNaN(parsed) ? defaultValue : parsed;
    }

    static setNumber(key, value) {
        this.setItem(key, String(value));
    }

    static getState(key) {
        try {
            const raw = this.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            console.error('Failed to load state:', e);
            return null;
        }
    }

    static saveState(key, state) {
        state.timestamp = Date.now();
        this.setItem(key, JSON.stringify(state));
    }

    static clearState(key) {
        this.removeItem(key);
    }
}

window.StateManager = StateManager;

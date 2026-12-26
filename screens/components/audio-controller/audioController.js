class AudioController {
    static _instance = null;

    constructor(soundManager) {
        this.soundManager = soundManager || null;
        this.initialized = false;
    }

    /**
     * Get the single global audio controller backed by the global SoundManager.
     */
    static getGlobal() {
        if (!AudioController._instance) {
            var soundManager = null;
            if (window.SoundManager) {
                soundManager = SoundManager.getOrCreateGlobalInstance();
            }
            AudioController._instance = new AudioController(soundManager);
        }
        return AudioController._instance;
    }

    static isSoundEnabled() {
        if (!window.StateManager) return true;
        return StateManager.getBoolean(StateManager.KEYS.SOUND_ENABLED, true);
    }

    static isMusicEnabled() {
        if (!window.StateManager) return true;
        return StateManager.getBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
    }

    /**
     * Apply saved preferences and start background music if enabled.
     * Called once at application boot.
     */
    init() {
        if (this.initialized) {
            this.ensureMusicPlaying();
            return this;
        }

        this.initialized = true;
        if (!this.soundManager && window.SoundManager) {
            this.soundManager = SoundManager.getOrCreateGlobalInstance();
        }
        if (this.soundManager) {
            this.soundManager.enabled = AudioController.isSoundEnabled();
        }
        this.ensureMusicPlaying();

        if (typeof document !== 'undefined') {
            this._onFirstInteraction = () => this.ensureMusicPlaying();
            document.addEventListener('pointerdown', this._onFirstInteraction, true);
        }
        return this;
    }

    ensureMusicPlaying() {
        if (!this.soundManager) return;
        var musicEnabled = AudioController.isMusicEnabled();
        this.soundManager.setMusicEnabled(musicEnabled);
        if (musicEnabled && !this.soundManager.backgroundMusicPlaying) {
            this.soundManager.playBackgroundMusic();
        }
    }

    isSoundEnabled() {
        return !!(this.soundManager && this.soundManager.enabled);
    }

    isMusicEnabled() {
        return AudioController.isMusicEnabled();
    }

    isMusicPlaying() {
        return !!(this.soundManager && this.soundManager.backgroundMusicPlaying);
    }

    toggleSound() {
        if (!this.soundManager) return false;
        this.soundManager.enabled = !this.soundManager.enabled;
        if (!this.soundManager.enabled) {
            this.soundManager.stopAll();
        }
        StateManager.setBoolean(StateManager.KEYS.SOUND_ENABLED, this.soundManager.enabled);
        if (this.soundManager.enabled) {
            this.soundManager.play('button_click');
        }
        return this.soundManager.enabled;
    }

    toggleMusic() {
        var next = !AudioController.isMusicEnabled();
        StateManager.setBoolean(StateManager.KEYS.MUSIC_ENABLED, next);
        if (this.soundManager) {
            this.soundManager.setMusicEnabled(next);
            if (next) {
                this.soundManager.playBackgroundMusic();
            }
        }
        this.playClick();
        return next;
    }

    playClick() {
        if (this.soundManager) {
            this.soundManager.play('button_click');
        }
    }
}

window.AudioController = AudioController;

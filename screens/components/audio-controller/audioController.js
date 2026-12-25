class AudioController {
    constructor(soundManager) {
        this.soundManager = soundManager;
    }

    static applySavedPreferences(soundManager) {
        if (!soundManager) return;
        const saved = StateManager.getItem(StateManager.KEYS.SOUND_ENABLED);
        if (saved === null) return;
        const enabled = saved === 'true';
        if (soundManager.enabled !== enabled) {
            soundManager.toggle();
        }
    }

    init() {
        AudioController.applySavedPreferences(this.soundManager);
    }

    toggleSound() {
        if (this.soundManager) {
            this.soundManager.toggle();
            StateManager.setBoolean(StateManager.KEYS.SOUND_ENABLED, this.soundManager.enabled);
            this.soundManager.play('button_click');
        }
    }

    static isMusicEnabled() {
        return StateManager.getBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
    }

    toggleMusic() {
        if (AudioController.isMusicEnabled()) {
            this.soundManager?.stopBackgroundMusic();
            StateManager.setBoolean(StateManager.KEYS.MUSIC_ENABLED, false);
        } else {
            this.soundManager?.playBackgroundMusic();
            StateManager.setBoolean(StateManager.KEYS.MUSIC_ENABLED, true);
        }
        this.soundManager?.play('button_click');
    }

    updateButtons(headerComp) {
        if (this.soundManager && headerComp) {
            var soundEnabled = this.soundManager.enabled;
            var musicEnabled = AudioController.isMusicEnabled();
            var isPlaying = this.soundManager.backgroundMusicPlaying;
            headerComp.updateAudio(soundEnabled, musicEnabled, isPlaying);
        }
    }
}

window.AudioController = AudioController;

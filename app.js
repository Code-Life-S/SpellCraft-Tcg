/**
 * Spell Caster - Wave Defense TCG
 * Main Application Entry Point
 * 
 * This file initializes the screen management system and starts the game
 */

class SpellCasterApp {
    constructor() {
        this.screenManager = null;
        this.initialized = false;
        this.loadingStartTime = 0;
        
        console.log('🎮 Spell Caster App starting...');
    }

    /**
     * Initialize the application
     */
    async initialize() {
        if (this.initialized) {
            console.warn('App already initialized');
            return;
        }

        this.loadingStartTime = performance.now();

        try {
            // Show initial loading
            this.showInitialLoading();

            // Wait for DOM to be ready
            await this.waitForDOM();

            // Load all required dependencies
            await this.loadDependencies();

            // Initialize screen manager
            await this.initializeScreenManager();

            // Register all screens
            this.registerScreens();

            // Initialize ClassManager
            ClassManager.init();

            // Initialize PlayerProgressionManager
            if (window.PlayerProgressionManager) {
                PlayerProgressionManager.initialize();
            }

            // Initialize AchievementManager
            if (window.AchievementManager) {
                AchievementManager.initialize();
            }

            // Initialize QuestManager
            if (window.QuestManager) {
                QuestManager.initialize();
            }

            // Initialize CurrencyManager
            if (window.CurrencyManager) {
                CurrencyManager.initialize();
            }

            // Initialize AchievementToast
            if (window.AchievementToast) {
                window.achievementToast = new AchievementToast();
                window.achievementToast.init();

                // Register toast as achievement listener
                if (window.AchievementManager) {
                    AchievementManager.onUpdate(function(eventType, data) {
                        if (eventType === 'unlocked' && data.def) {
                            window.achievementToast.show({ def: data.def });
                        }
                    });
                }
            }

            // Initialize QuestToast
            if (window.QuestToast) {
                window.questToast = new QuestToast();
                window.questToast.init();

                // Register toast as quest listener
                if (window.QuestManager) {
                    QuestManager.onUpdate(function(eventType, data) {
                        if (eventType === 'completed' && data.def) {
                            window.questToast.show({ def: data.def });
                        }
                        if (eventType === 'allCompleted') {
                            window.questToast.showAllCompleted(data.totalDays);
                        }
                    });
                }
            }
            
            // Start the application
            await this.startApplication();

            this.initialized = true;
            
            const loadTime = performance.now() - this.loadingStartTime;
            console.log(`✅ Spell Caster App initialized in ${loadTime.toFixed(2)}ms`);

        } catch (error) {
            console.error('❌ Failed to initialize Spell Caster App:', error);
            this.showErrorMessage('Failed to load the game. Please refresh the page.');
            throw error;
        }
    }

    /**
     * Show initial loading screen
     */
    async showInitialLoading() {
        try {
            const html = await window.templateLoader.loadHTML('screens/loading/loadingScreen.html');
            document.body.innerHTML = html;
            await window.templateLoader.loadCSS('screens/loading/loadingScreen.css', 'loadingScreen');
        } catch (error) {
            console.error('Failed to load loading screen template, using fallback:', error);
            document.body.innerHTML = '<div id="app-loading" style="position:fixed;top:0;left:0;width:100vw;height:100vh;background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFD700;font-family:Arial,sans-serif;z-index:10000;"><div style="text-align:center;margin-bottom:40px;"><div style="font-size:4rem;margin-bottom:20px;animation:spin 2s linear infinite;">🔮</div><h1 style="font-size:3rem;margin:0;text-shadow:0 0 20px rgba(255,215,0,0.8);">Spell Caster</h1><p style="font-size:1.2rem;margin:10px 0;color:#87CEEB;">Wave Defense TCG</p></div><div style="display:flex;flex-direction:column;align-items:center;gap:20px;"><div style="width:200px;height:4px;background:rgba(255,215,0,0.3);border-radius:2px;overflow:hidden;"><div id="loading-progress" style="width:0%;height:100%;background:linear-gradient(90deg,#FFD700,#FFA500);border-radius:2px;transition:width 0.3s ease;"></div></div><div id="loading-status" style="font-size:1rem;color:#87CEEB;text-align:center;min-height:24px;">Initializing...</div></div><style>@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}</style></div>';
        }
    }

    /**
     * Update loading progress
     */
    updateLoadingProgress(percentage, status) {
        const progressBar = document.getElementById('loading-progress');
        const statusText = document.getElementById('loading-status');
        
        if (progressBar) {
            progressBar.style.width = `${percentage}%`;
        }
        
        if (statusText) {
            statusText.textContent = status;
        }
    }

    /**
     * Wait for DOM to be ready
     */
    waitForDOM() {
        return new Promise((resolve) => {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', resolve);
            } else {
                resolve();
            }
        });
    }

    /**
     * Load all required dependencies
     */
    async loadDependencies() {
        const dependencies = [
            { name: 'Screen Manager', check: () => window.ScreenManager },
            { name: 'Base Screen', check: () => window.BaseScreen },
            { name: 'Main Menu Screen', check: () => window.MainMenuScreen },
            { name: 'Game Screen', check: () => window.GameScreen },
            { name: 'Arena Builder Screen', check: () => window.ArenaBuilderScreen },
            { name: 'Arena State Manager', check: () => window.ArenaStateManager },
            { name: 'Arena Adventure Screen', check: () => window.ArenaAdventureScreen },
            { name: 'Class Select Screen', check: () => window.ClassSelectScreen },
            { name: 'Deck Builder Screen', check: () => window.DeckBuilderScreen },
            { name: 'Card Manager', check: () => window.CardManager },
            { name: 'Sound Manager', check: () => window.SoundManager },
            { name: 'Quest Manager', check: () => window.QuestManager },
            { name: 'Currency Manager', check: () => window.CurrencyManager },
            { name: 'Quests Screen', check: () => window.QuestsScreen },
            { name: 'Shop Screen', check: () => window.ShopScreen }
        ];

        for (let i = 0; i < dependencies.length; i++) {
            const dep = dependencies[i];
            const progress = ((i + 1) / dependencies.length) * 50; // First 50% for dependency loading
            
            this.updateLoadingProgress(progress, `Loading ${dep.name}...`);
            
            // Check if dependency is available
            if (!dep.check()) {
                throw new Error(`${dep.name} not loaded`);
            }
            
            // Small delay to show progress
            await this.delay(100);
        }
    }

    /**
     * Initialize the screen manager
     */
    async initializeScreenManager() {
        this.updateLoadingProgress(60, 'Initializing Screen Manager...');
        
        this.screenManager = new ScreenManager();
        await this.screenManager.initialize();
        
        await this.delay(100);
    }

    /**
     * Register all game screens
     */
    registerScreens() {
        this.updateLoadingProgress(70, 'Registering Screens...');
        
        // Register main menu screen
        this.screenManager.registerScreen('mainmenu', MainMenuScreen);
        
        // Register game screen
        this.screenManager.registerScreen('game', GameScreen);
        
        // Register arena builder screen
        this.screenManager.registerScreen('arena-builder', window.ArenaBuilderScreen);
        
        // Register arena adventure screen
        this.screenManager.registerScreen('arena-adventure', window.ArenaAdventureScreen);
        
        // Register class select screen
        this.screenManager.registerScreen('class-select', window.ClassSelectScreen);
        
        // Register deck builder screen
        this.screenManager.registerScreen('deck-builder', window.DeckBuilderScreen);
        // Register deck list screen
        this.screenManager.registerScreen('deck-list', window.DeckListScreen);
        // Register achievements screen
        this.screenManager.registerScreen('achievements', window.AchievementsScreen);
        // Register quests screen
        this.screenManager.registerScreen('quests', window.QuestsScreen);
        // Register shop screen
        this.screenManager.registerScreen('shop', window.ShopScreen);
    }

    /**
     * Start the application by navigating to the main menu
     */
    async startApplication() {
        this.updateLoadingProgress(90, 'Starting Application...');
        
        // Small delay for final loading steps
        await this.delay(200);
        
        this.updateLoadingProgress(100, 'Ready!');
        
        // Hide loading screen
        await this.delay(300);
        this.hideInitialLoading();
        
        // Navigate to main menu
        await this.screenManager.navigateToScreen('mainmenu');
    }

    /**
     * Hide the initial loading screen
     */
    hideInitialLoading() {
        const loadingElement = document.getElementById('app-loading');
        if (loadingElement) {
            loadingElement.style.opacity = '0';
            loadingElement.style.transition = 'opacity 0.5s ease';
            
            setTimeout(() => {
                if (loadingElement.parentNode) {
                    loadingElement.parentNode.removeChild(loadingElement);
                }
            }, 500);
        }
    }

    /**
     * Show error message
     */
    async showErrorMessage(message) {
        try {
            // Load error template HTML
            const html = await window.templateLoader.loadHTML('screens/loading/errorScreen.html');
            let container = document.createElement('div');
            container.innerHTML = html;
            
            // Find and populate elements
            const errorMessage = container.querySelector('#app-error-message');
            if (errorMessage) errorMessage.textContent = message;
            
            // Add to DOM
            document.body.appendChild(container.firstElementChild);
            
            // Add reload listener
            const reloadBtn = container.querySelector('#error-reload');
            if (reloadBtn) {
                reloadBtn.addEventListener('click', function() { 
                    location.reload(); 
                });
            }
            
        } catch (error) {
            // Fallback error message
            const container = document.createElement('div');
            container.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Arial,sans-serif;text-align:center;padding:20px;';
            
            const icon = document.createElement('div');
            icon.textContent = '\u26A0\uFE0F';
            icon.style.cssText = 'font-size:4rem;margin-bottom:20px;color:#DC143C;';
            
            const title = document.createElement('h1');
            title.textContent = 'Error';
            title.style.cssText = 'color:#DC143C;margin-bottom:20px;';
            
            const msg = document.createElement('p');
            msg.textContent = message;
            msg.style.cssText = 'font-size:1.2rem;margin-bottom:30px;max-width:600px;';
            
            const btn = document.createElement('button');
            btn.textContent = 'Reload Page';
            btn.style.cssText = 'background:linear-gradient(145deg,rgba(220,20,60,0.8),rgba(139,0,0,0.8));border:2px solid #DC143C;border-radius:8px;color:white;padding:12px 24px;font-size:1rem;cursor:pointer;transition:all 0.3s ease;';
            btn.addEventListener('click', function() { location.reload(); });
            btn.addEventListener('mouseover', function() { btn.style.transform = 'translateY(-2px)'; });
            btn.addEventListener('mouseout', function() { btn.style.transform = 'translateY(0)'; });
            
            container.appendChild(icon);
            container.appendChild(title);
            container.appendChild(msg);
            container.appendChild(btn);
            document.body.appendChild(container);
        }
    }

    /**
     * Utility method for delays
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get the screen manager instance
     */
    getScreenManager() {
        return this.screenManager;
    }

    /**
     * Check if app is initialized
     */
    isInitialized() {
        return this.initialized;
    }

    /**
     * Cleanup and destroy the application
     */
    destroy() {
        if (this.screenManager) {
            this.screenManager.destroy();
            this.screenManager = null;
        }
        
        this.initialized = false;
        console.log('🗑️ Spell Caster App destroyed');
    }

    async openDeckBuilder() {
        this.playButtonSound();
        await this.navigateTo('deck-list');
    }
}

// Global app instance
let spellCasterApp = null;

/**
 * Initialize the application when the page loads
 */
document.addEventListener('DOMContentLoaded', async () => {
    try {
        spellCasterApp = new SpellCasterApp();
        await spellCasterApp.initialize();
    } catch (error) {
        console.error('Failed to start Spell Caster App:', error);
    }
});

// Export app instance to global scope for debugging
window.SpellCasterApp = SpellCasterApp;
window.getSpellCasterApp = () => spellCasterApp;
class AchievementsScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.categories = [];
        this.detailPanel = null;
        this.selectedCard = null;
    }

    async setupContent() {
        var cssFiles = [
            'screens/shared/screenCommon.css',
            'screens/achievements/components/achievementCard.css',
            'screens/achievements/components/achievementDetail.css',
            'screens/achievements/components/achievementCategory.css',
            'screens/achievements/achievementsScreen.css',
            'screens/components/achievement-toast/achievementToast.css'
        ];
        for (var i = 0; i < cssFiles.length; i++) {
            try {
                if (window.templateLoader && typeof window.templateLoader.loadCSS === 'function') {
                    await window.templateLoader.loadCSS(cssFiles[i], cssFiles[i].replace(/[\/\.]/g, '-'));
                }
            } catch (error) {
                console.warn('Failed to load achievement CSS:', error);
            }
        }
        const html = await window.templateLoader.loadScreenTemplate('screens/achievements', 'achievementsScreen');
        this.element.innerHTML = html;
    }

    bindEvents() {
        this.addEventListenerSafe(
            this.element.querySelector('#achievements-back'),
            'click',
            () => this._onBack()
        );
    }

    onBeforeShow() {
        this.categories = [];
        this._loadPlayerProgression();
        this._loadGameStats();

        var leftPanel = this.element.querySelector('#achievements-left-panel');
        var rightPanel = this.element.querySelector('#achievements-right-panel');
        var statsEl = this.element.querySelector('#achievements-stats');

        // Remove previously rendered categories but keep the static top row
        var topRow = leftPanel.querySelector('.achievements-top-row');
        leftPanel.innerHTML = '';
        if (topRow) leftPanel.appendChild(topRow);

        // Clear previous detail panel
        rightPanel.innerHTML = '';

        this.detailPanel = new AchievementDetail();
        rightPanel.appendChild(this.detailPanel.render());

        var self = this;
        ACHIEVEMENT_CATEGORIES.forEach(function(cat) {
            var category = new AchievementCategory({
                category: cat,
                onCardClick: function(achievement) {
                    self.detailPanel.update(achievement);
                }
            });
            var catEl = category.render();
            if (catEl) {
                leftPanel.appendChild(catEl);
                self.categories.push(category);
            }
        });

        var allAchievements = AchievementManager.getAll();
        var unlockedCount = 0;
        allAchievements.forEach(function(a) { if (a.unlocked) unlockedCount++; });
        statsEl.textContent = unlockedCount + '/' + allAchievements.length + ' debloques';
    }

    onAfterHide() {
        this.destroy();
    }

    _loadPlayerProgression() {
        if (!window.PlayerProgressionManager) return;

        var progression = PlayerProgressionManager.getProgression();
        var xpNeeded = PlayerProgressionManager.getXPForNextLevel(progression.level);
        var progressPct = xpNeeded > 0 ? Math.min(100, Math.round((progression.xp / xpNeeded) * 100)) : 0;

        var levelEl = this.element.querySelector('#progress-level');
        var xpTextEl = this.element.querySelector('#progress-xp-text');
        var barFillEl = this.element.querySelector('#progress-bar-fill');
        var nextEl = this.element.querySelector('#progress-next');
        var classNextEl = this.element.querySelector('#progress-class-next');

        if (levelEl) levelEl.textContent = '⭐ Level ' + progression.level;
        if (xpTextEl) xpTextEl.textContent = progression.xp + ' / ' + xpNeeded + ' XP';
        if (barFillEl) barFillEl.style.width = progressPct + '%';

        if (nextEl) {
            var nextCardIds = PlayerProgressionManager.getNextLevelUnlocks(progression);
            if (nextCardIds.length > 0) {
                var cardName = PlayerProgressionManager.CARD_UNLOCK_NAMES[nextCardIds[0]];
                nextEl.textContent = 'Next card: ' + (cardName || nextCardIds[0]);
                nextEl.classList.remove('hidden');
            } else {
                nextEl.classList.add('hidden');
            }
        }

        if (classNextEl) {
            var nextClass = PlayerProgressionManager.getNextClassUnlock(progression);
            if (nextClass) {
                classNextEl.textContent = '🔒 ' + nextClass.requirement;
                classNextEl.classList.remove('hidden');
            } else {
                classNextEl.textContent = '🌟 All classes unlocked!';
                classNextEl.classList.remove('hidden');
            }
        }
    }

    _loadGameStats() {
        var bestWaveEl = this.element.querySelector('#stat-best-wave');
        var victoriesEl = this.element.querySelector('#stat-victories');
        var spellsEl = this.element.querySelector('#stat-spells');

        if (bestWaveEl) bestWaveEl.textContent = localStorage.getItem('bestWave') || '0';
        if (spellsEl) spellsEl.textContent = localStorage.getItem('spellsCast') || '0';

        if (victoriesEl) {
            var totalWon = 0;
            if (window.AchievementManager) {
                var state = AchievementManager.getState();
                totalWon = state.stats.totalGamesWon || 0;
            }
            victoriesEl.textContent = totalWon.toString();
        }
    }

    _onBack() {
        this.navigateTo('mainmenu');
    }

    destroy() {
        this.categories.forEach(function(c) { c.destroy(); });
        this.categories = [];
        if (this.detailPanel) this.detailPanel.destroy();
        this.detailPanel = null;
    }

    getScreenClass() {
        return 'achievements-screen';
    }

    getScreenId() {
        return 'achievements';
    }
}

window.AchievementsScreen = AchievementsScreen;

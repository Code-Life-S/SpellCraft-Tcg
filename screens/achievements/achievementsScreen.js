class AchievementsScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.categories = [];
        this.detailPanel = null;
        this.selectedCard = null;
    }

    async setupContent() {
        var cssFiles = [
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
        var leftPanel = this.element.querySelector('#achievements-left-panel');
        var rightPanel = this.element.querySelector('#achievements-right-panel');
        var statsEl = this.element.querySelector('#achievements-stats');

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

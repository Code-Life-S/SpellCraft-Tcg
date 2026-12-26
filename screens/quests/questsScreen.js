class QuestsScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.quests = [];
    }

    async setupContent() {
        if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
            await window.templateLoader.loadCSSList([
                'screens/shared/screenCommon.css',
                'screens/components/toast/toastStack.css'
            ]);
        }
        var html = await window.templateLoader.loadScreenTemplate('screens/quests', 'questsScreen');
        this.element.innerHTML = html;
    }

    getHeaderConfig() {
        return {
            title: 'Quetes Quotidiennes',
            icon: '\uD83D\uDCCB',
            context: [
                { id: 'quests-stats', className: 'screen-header-stats', text: '0/3 completees' }
            ]
        };
    }

    getOptionsConfig() {
        return {
            backLabel: 'Back to Main Menu',
            onBack: () => this._onBack()
        };
    }

    onBeforeShow() {
        this._renderQuests();
        this._renderWeekly();
    }

    onAfterHide() {
        this.destroy();
    }

    _onBack() {
        this.navigateTo('mainmenu');
    }

    _renderQuests() {
        var listEl = this.element.querySelector('#quests-list');
        if (!listEl) return;

        this.quests = QuestManager.getAllQuests();

        var completedCount = 0;
        for (var i = 0; i < this.quests.length; i++) {
            if (this.quests[i].completed) completedCount++;
        }

        var statsEl = this.element.querySelector('#quests-stats');
        if (statsEl) statsEl.textContent = completedCount + '/3 completees';

        var html = '';
        for (var i = 0; i < this.quests.length; i++) {
            html += this._renderQuestCard(i);
        }
        listEl.innerHTML = html;

        this._bindQuestEvents();
    }

    _renderQuestCard(index) {
        var q = this.quests[index];
        if (!q || !q.def) return '';

        var def = q.def;
        var pct = q.target > 0 ? Math.min(100, Math.round((q.progress / q.target) * 100)) : 0;

        var cardClass = 'quest-card';
        if (q.completed && q.claimed) cardClass += ' claimed';
        else if (q.completed) cardClass += ' completed';

        var actionsHtml = '';
        if (q.completed && !q.claimed) {
            actionsHtml = '<button class="quest-btn-claim" data-quest-index="' + index +
                '">Reclamer</button>';
        } else if (q.claimed) {
            actionsHtml = '<div class="quest-card-claimed-text">✔️ Recuperee</div>';
        }

        if (!q.completed && QuestManager.canReroll()) {
            actionsHtml += '<button class="quest-btn-reroll" data-quest-index="' + index +
                '" title="Reroll (1/jour)">⟳</button>';
        } else if (q.completed) {
            actionsHtml += '<div class="quest-card-completed-text">✔️ Completee</div>';
        }

        return '<div class="' + cardClass + '" data-quest-index="' + index + '">' +
            '<div class="quest-card-icon">' + def.icon + '</div>' +
            '<div class="quest-card-info">' +
                '<div class="quest-card-name">' + def.name + '</div>' +
                '<div class="quest-card-desc">' + def.description + '</div>' +
                '<div class="quest-card-progress">' +
                    '<div class="quest-card-progress-bar">' +
                        '<div class="quest-card-progress-fill" style="width:' + pct + '%"></div>' +
                    '</div>' +
                    '<div class="quest-card-progress-text">' + q.progress + '/' + q.target + '</div>' +
                '</div>' +
                '<div class="quest-card-reward">' +
                    '<span class="quest-card-reward-item">⭐ ' + def.reward.xp + ' XP</span>' +
                    '<span class="quest-card-reward-item">📜 ' + def.reward.parchments + ' Parchemins</span>' +
                '</div>' +
            '</div>' +
            '<div class="quest-card-actions">' + actionsHtml + '</div>' +
        '</div>';
    }

    _bindQuestEvents() {
        var self = this;

        var claimBtns = this.element.querySelectorAll('.quest-btn-claim');
        for (var i = 0; i < claimBtns.length; i++) {
            claimBtns[i].addEventListener('click', function(e) {
                var index = parseInt(e.currentTarget.dataset.questIndex);
                self._claimQuest(index);
            });
        }

        var rerollBtns = this.element.querySelectorAll('.quest-btn-reroll');
        for (var i = 0; i < rerollBtns.length; i++) {
            rerollBtns[i].addEventListener('click', function(e) {
                var index = parseInt(e.currentTarget.dataset.questIndex);
                self._rerollQuest(index);
            });
        }
    }

    _claimQuest(index) {
        var result = QuestManager.claimReward(index);
        if (result.success) {
            this._renderQuests();
            this._renderWeekly();
        }
    }

    _rerollQuest(index) {
        var result = QuestManager.rerollQuest(index);
        if (result.success) {
            this._renderQuests();
        }
    }

    _renderWeekly() {
        var daysEl = this.element.querySelector('#quests-weekly-days');
        var totalEl = this.element.querySelector('#quests-weekly-total');
        if (!daysEl) return;

        var state = QuestManager.getState();
        var completedDays = state.completedDays || [];

        var dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
        var today = new Date();
        var todayStr = new Date().toISOString().slice(0, 10);
        var weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());

        var html = '';
        for (var i = 0; i < 7; i++) {
            var d = new Date(weekStart);
            d.setDate(weekStart.getDate() + i);
            var dateStr = d.toISOString().slice(0, 10);
            var isToday = dateStr === todayStr;
            var isCompleted = completedDays.indexOf(dateStr) !== -1;

            var cls = 'quest-weekly-day';
            if (isCompleted) cls += ' completed';
            if (isToday) cls += ' today';

            html += '<div class="' + cls + '" title="' + dateStr + '">' + dayNames[d.getDay()] + '</div>';
        }
        daysEl.innerHTML = html;

        if (totalEl) {
            totalEl.textContent = 'Total jours complets : ' + completedDays.length;
        }
    }

    onDestroy() {
        this.quests = [];
    }

    getScreenClass() {
        return 'view-quests';
    }

    getScreenId() {
        return 'quests';
    }
}

window.QuestsScreen = QuestsScreen;

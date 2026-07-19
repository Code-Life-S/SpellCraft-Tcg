class QuestManager {
    static STORAGE_KEY = 'spellcaster_quests';
    static _listeners = [];

    static getDefaultState() {
        return {
            date: '',
            quests: [],
            stats: this._getEmptyStats(),
            dailyRerollUsed: false,
            completedDays: [],
            version: 1
        };
    }

    static _getEmptyStats() {
        return {
            spellsCast: 0,
            spellsCastWithElement: {},
            spellsCastWithClass: {},
            enemiesKilled: 0,
            cardsDrawn: 0,
            damageDealt: 0,
            wavesSurvived: 0,
            arenaRoundsWon: 0,
            reactionsTriggered: 0,
            shieldGained: 0,
            healingDone: 0,
            manaSpent: 0,
            runsWon: 0
        };
    }

    static _getTodayString() {
        return new Date().toISOString().slice(0, 10);
    }

    static getState() {
        try {
            var raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (!parsed.version) parsed.version = 1;
                if (!parsed.stats) parsed.stats = this._getEmptyStats();
                if (!parsed.completedDays) parsed.completedDays = [];
                if (!Array.isArray(parsed.quests)) parsed.quests = [];
                if (parsed.dailyRerollUsed === undefined) parsed.dailyRerollUsed = false;
                return parsed;
            }
        } catch (e) {
            console.warn('Failed to load quests, using defaults', e);
        }
        return this.getDefaultState();
    }

    static saveState(state) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.warn('Failed to save quests', e);
        }
    }

    static initialize() {
        var existing = localStorage.getItem(this.STORAGE_KEY);
        if (!existing) {
            var state = this.getDefaultState();
            state.date = this._getTodayString();
            state.quests = this._generateQuests();
            this.saveState(state);
        } else {
            var state = this.getState();
            var today = this._getTodayString();
            if (state.date !== today || state.quests.length === 0) {
                state.date = today;
                state.quests = this._generateQuests();
                state.stats = this._getEmptyStats();
                state.dailyRerollUsed = false;
                this.saveState(state);
            }
        }
    }

    static onUpdate(callback) {
        this._listeners.push(callback);
    }

    static _notify(eventType, data) {
        for (var i = 0; i < this._listeners.length; i++) {
            try {
                this._listeners[i](eventType, data);
            } catch (e) {
                console.warn('Quest listener error:', e);
            }
        }
    }

    static getDailyQuests() {
        var state = this.getState();
        var today = this._getTodayString();

        if (state.date === today && state.quests.length === 3) {
            return state.quests.slice();
        }

        state.date = today;
        state.quests = this._generateQuests();
        state.stats = this._getEmptyStats();
        state.dailyRerollUsed = false;
        this.saveState(state);

        this._notify('newDay', { quests: state.quests });
        return state.quests.slice();
    }

    static _getDailySeed() {
        var today = this._getTodayString();
        var hash = 0;
        for (var i = 0; i < today.length; i++) {
            var char = today.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0;
        }
        return Math.abs(hash);
    }

    static _seededRandom(seed) {
        return function() {
            seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF;
            return (seed >>> 0) / 0xFFFFFFFF;
        };
    }

    static _shuffle(array, seed) {
        var rng = this._seededRandom(Math.floor(seed * 100000));
        var result = array.slice();
        for (var i = result.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var temp = result[i];
            result[i] = result[j];
            result[j] = temp;
        }
        return result;
    }

    static _generateQuests() {
        var seed = this._getDailySeed();
        var rng = this._seededRandom(seed);

        var schoolQuests = QUEST_CATEGORIES.school.filter(function(id) {
            var def = getQuestById(id);
            return def && def.checkValid();
        });
        var classQuests = QUEST_CATEGORIES.class.filter(function(id) {
            var def = getQuestById(id);
            return def && def.checkValid();
        });
        var generalQuests = QUEST_CATEGORIES.general.filter(function(id) {
            var def = getQuestById(id);
            return def && def.checkValid();
        });

        var selected = [];
        var usedIds = {};

        if (schoolQuests.length > 0) {
            var shuffledSchool = this._shuffle(schoolQuests, rng());
            var picked = shuffledSchool[0];
            selected.push(picked);
            usedIds[picked] = true;
        }

        if (classQuests.length > 0) {
            var shuffledClass = this._shuffle(classQuests, rng());
            var picked = shuffledClass[0];
            selected.push(picked);
            usedIds[picked] = true;
        } else {
            var remainingGeneral = generalQuests.filter(function(id) { return !usedIds[id]; });
            if (remainingGeneral.length > 0) {
                var shuffledGeneral = this._shuffle(remainingGeneral, rng());
                selected.push(shuffledGeneral[0]);
                usedIds[shuffledGeneral[0]] = true;
            }
        }

        var remainingGeneral2 = generalQuests.filter(function(id) { return !usedIds[id]; });
        if (remainingGeneral2.length > 0) {
            var shuffledGeneral2 = this._shuffle(remainingGeneral2, rng());
            selected.push(shuffledGeneral2[0]);
            usedIds[shuffledGeneral2[0]] = true;
        } else {
            var allIds = getAllQuestIds().filter(function(id) { return !usedIds[id]; });
            var shuffledAll = this._shuffle(allIds, rng());
            if (shuffledAll.length > 0) {
                selected.push(shuffledAll[0]);
            }
        }

        return selected.map(function(questId) {
            var def = getQuestById(questId);
            return {
                questId: questId,
                progress: 0,
                target: def ? def.target : 10,
                completed: false,
                claimed: false
            };
        });
    }

    static getAllQuests() {
        var state = this.getState();
        var today = this._getTodayString();

        if (state.date !== today || state.quests.length === 0) {
            return this.getDailyQuests().map(function(q) {
                var def = getQuestById(q.questId);
                return {
                    questId: q.questId,
                    def: def,
                    progress: 0,
                    target: def ? def.target : 10,
                    completed: false,
                    claimed: false
                };
            });
        }

        return state.quests.map(function(q) {
            var def = getQuestById(q.questId);
            return {
                questId: q.questId,
                def: def,
                progress: q.progress || 0,
                target: q.target,
                completed: q.completed || false,
                claimed: q.claimed || false
            };
        });
    }

    static incrementStat(key, amount) {
        if (!amount) amount = 1;

        var state = this.getState();
        var today = this._getTodayString();
        if (state.date !== today) {
            return;
        }

        var keys = key.split('.');
        var target = state.stats;
        for (var i = 0; i < keys.length - 1; i++) {
            if (!target[keys[i]]) target[keys[i]] = {};
            target = target[keys[i]];
        }
        var currentVal = target[keys[keys.length - 1]] || 0;
        target[keys[keys.length - 1]] = currentVal + amount;

        this.saveState(state);
        this._checkQuests(state);
    }

    static _checkQuests(state) {
        var changed = false;
        for (var i = 0; i < state.quests.length; i++) {
            var q = state.quests[i];
            if (q.completed) continue;

            var def = getQuestById(q.questId);
            if (!def) continue;

            var progress = def.getProgress(state.stats);
            q.progress = Math.min(progress, def.target);

            if (q.progress >= def.target && !q.completed) {
                q.completed = true;
                changed = true;
                this._notify('completed', {
                    questIndex: i,
                    questId: q.questId,
                    def: def
                });
            }
        }

        if (changed) {
            this.saveState(state);
            this._checkDailyCompletion(state);
        }
    }

    static _checkDailyCompletion(state) {
        var allDone = state.quests.length > 0 && state.quests.every(function(q) {
            return q.completed;
        });
        if (allDone) {
            var today = this._getTodayString();
            if (state.completedDays.indexOf(today) === -1) {
                state.completedDays.push(today);
                this.saveState(state);

                // Sync to AchievementManager for weekly achievements
                if (window.AchievementManager) {
                    AchievementManager.updateStat('totalQuestDays', state.completedDays.length);
                }

                this._notify('allCompleted', { date: today, totalDays: state.completedDays.length });
            }
        }
    }

    static rerollQuest(index) {
        var state = this.getState();
        var today = this._getTodayString();

        if (state.date !== today) return { success: false, reason: 'stale' };
        if (state.dailyRerollUsed) return { success: false, reason: 'already_used' };
        if (index < 0 || index >= state.quests.length) return { success: false, reason: 'invalid_index' };

        var currentQuest = state.quests[index];
        if (currentQuest.completed || currentQuest.claimed) return { success: false, reason: 'already_done' };

        var currentIds = {};
        for (var i = 0; i < state.quests.length; i++) {
            currentIds[state.quests[i].questId] = true;
        }

        var seed = Date.now();
        var allValid = getAllQuestIds().filter(function(id) {
            var def = getQuestById(id);
            return def && def.checkValid && def.checkValid() && !currentIds[id];
        });

        if (allValid.length === 0) return { success: false, reason: 'no_alternatives' };

        var shuffled = this._shuffle(allValid, seed);
        var replacementId = shuffled[0];
        var def = getQuestById(replacementId);

        state.quests[index] = {
            questId: replacementId,
            progress: 0,
            target: def ? def.target : 10,
            completed: false,
            claimed: false
        };
        state.dailyRerollUsed = true;
        this.saveState(state);

        this._checkQuests(state);

        this._notify('rerolled', { questIndex: index, oldId: currentQuest.questId, newId: replacementId });

        return { success: true };
    }

    static claimReward(index) {
        var state = this.getState();
        var today = this._getTodayString();

        if (state.date !== today) return { success: false, reason: 'stale' };
        if (index < 0 || index >= state.quests.length) return { success: false, reason: 'invalid_index' };

        var q = state.quests[index];
        if (!q.completed) return { success: false, reason: 'not_completed' };
        if (q.claimed) return { success: false, reason: 'already_claimed' };

        var def = getQuestById(q.questId);
        if (!def) return { success: false, reason: 'invalid_quest' };

        var xpResult = null;
        if (window.PlayerProgressionManager) {
            xpResult = PlayerProgressionManager.addXP(def.reward.xp);
        }
        if (window.CurrencyManager) {
            CurrencyManager.addParchments(def.reward.parchments);
        }

        q.claimed = true;
        this.saveState(state);

        this._notify('claimed', {
            questIndex: index,
            questId: q.questId,
            xp: def.reward.xp,
            parchments: def.reward.parchments
        });

        return {
            success: true,
            xpGained: def.reward.xp,
            parchmentsGained: def.reward.parchments,
            leveledUp: xpResult ? xpResult.leveledUp : false
        };
    }

    static getCompletedDaysCount() {
        var state = this.getState();
        return state.completedDays ? state.completedDays.length : 0;
    }

    static canReroll() {
        var state = this.getState();
        var today = this._getTodayString();
        if (state.date !== today) return true;
        return !state.dailyRerollUsed;
    }
}

window.QuestManager = QuestManager;

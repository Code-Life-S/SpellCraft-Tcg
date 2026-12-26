class ClassSelectScreen extends BaseScreen {
    constructor(screenManager) {
        super(screenManager);
        this.selectedClassId = null;
        this.returnData = null;
        this.mode = 'deck_builder';
        this.classOptions = null;
        this.soundManager = null;
    }

    getRandomClasses(count, allClasses) {
        var shuffled = allClasses.slice().sort(function() { return Math.random() - 0.5; });
        return shuffled.slice(0, count);
    }

    async setupContent() {
        try {
            if (window.templateLoader && typeof window.templateLoader.loadCSSList === 'function') {
                await window.templateLoader.loadCSSList(['screens/shared/screenCommon.css']);
            }
        } catch (error) {
            console.warn('Failed to load shared CSS:', error);
        }
        const html = await window.templateLoader.loadScreenTemplate('screens/classselect', 'classSelectScreen');
        this.element.innerHTML = html;

        if (window.SoundManager) {
            this.soundManager = SoundManager.getOrCreateGlobalInstance();
        }
    }

    renderClassCards() {
        var container = this.element.querySelector('#class-cards-container');
        container.innerHTML = '';
        var _this = this;

        this.classOptions.forEach(function(option) {
            var cls = option.class;
            var card = document.createElement('div');
            card.className = 'class-card';
            if (!option.unlocked) card.classList.add('class-locked');
            card.dataset.classId = cls.id;

            if (cls.id === _this.selectedClassId && option.unlocked) {
                card.classList.add('selected');
            }

            var art = document.createElement('div');
            art.className = 'class-card-art';
            art.textContent = cls.art;

            var name = document.createElement('div');
            name.className = 'class-card-name';
            name.textContent = cls.name;

            var desc = document.createElement('div');
            desc.className = 'class-card-desc';
            desc.textContent = cls.description;

            var passive = document.createElement('div');
            passive.className = 'class-card-passive';
            passive.textContent = cls.passiveDesc;

            var previews = document.createElement('div');
            previews.className = 'class-card-cards';
            cls.cards.forEach(function(cardDef) {
                var preview = document.createElement('div');
                preview.className = 'class-card-preview';
                preview.title = cardDef.id;
                var cardData = _this.getCardData(cardDef.id);
                preview.textContent = cardData ? cardData.art : '?';
                previews.appendChild(preview);
            });

            card.appendChild(art);
            card.appendChild(name);
            card.appendChild(desc);
            card.appendChild(passive);
            card.appendChild(previews);

            if (!option.unlocked) {
                var lockOverlay = document.createElement('div');
                lockOverlay.className = 'class-lock-overlay';
                lockOverlay.textContent = '🔒';
                card.appendChild(lockOverlay);

                var lockReason = document.createElement('div');
                lockReason.className = 'class-lock-reason';
                lockReason.textContent = option.lockedReason;
                card.appendChild(lockReason);
            } else {
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
                card.addEventListener('click', function() {
                    _this.selectClass(cls.id);
                });
                card.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        _this.selectClass(cls.id);
                    }
                });
            }

            container.appendChild(card);
        });
    }

    getCardData(cardId) {
        if (window.CardManager && window.cardManagerInstance) {
            return window.cardManagerInstance.getCardById(cardId);
        }
        return null;
    }

    selectClass(classId) {
        var option = this.classOptions.find(function(o) { return o.class.id === classId; });
        if (option && !option.unlocked) return;

        this.selectedClassId = classId;
        this.updateConfirmButton();
        var _this = this;
        this.element.querySelectorAll('.class-card').forEach(function(c) {
            c.classList.toggle('selected', c.dataset.classId === classId);
        });
        if (this.soundManager) { this.soundManager.play('card_select'); }
    }

    getHeaderConfig() {
        return {
            title: 'Choisissez votre Classe',
            icon: '\uD83E\uDDD9',
            context: [
                { className: 'screen-header-subtitle', text: 'Chaque classe offre un style de jeu unique' }
            ]
        };
    }

    getOptionsConfig() {
        return {
            backLabel: 'Back to Main Menu',
            onBack: () => this.goBack()
        };
    }

    bindEvents() {
        var _this = this;

        this.addEventListenerSafe(
            this.element.querySelector('#class-select-confirm'),
            'click',
            function() { _this.confirmClass(); }
        );
    }

    async onBeforeShow(data) {
        this.returnData = data || {};
        this.mode = data.mode || 'deck_builder';

        if (!window.cardManagerInstance && window.CardManager) {
            window.cardManagerInstance = new CardManager();
            await window.cardManagerInstance.loadCards();
        }

        var progression = window.PlayerProgressionManager ?
            PlayerProgressionManager.getProgression() : null;

        this.classOptions = CLASSES.map(function(cls) {
            var unlocked = progression ?
                PlayerProgressionManager.isClassUnlocked(cls.id, progression) : true;
            var lockedReason = null;
            if (!unlocked) {
                lockedReason = PlayerProgressionManager.getClassUnlockRequirement(cls.id) || 'Locked';
            }
            return {
                class: cls,
                unlocked: unlocked,
                lockedReason: lockedReason
            };
        });

        var firstUnlocked = this.classOptions.find(function(o) { return o.unlocked; });
        if (firstUnlocked) {
            this.selectedClassId = firstUnlocked.class.id;
        } else {
            this.selectedClassId = 'pyromancer';
        }

        if (this.mode === 'deck_builder') {
            var lastClassId = ClassManager.getLastClassId() || 'pyromancer';
            var lastClassOption = this.classOptions.find(function(o) { return o.class.id === lastClassId; });
            if (lastClassOption && lastClassOption.unlocked) {
                this.selectedClassId = lastClassId;
            }
        }

        this.renderClassCards();
        this.updateConfirmButton();
    }

    updateConfirmButton() {
        var confirmBtn = this.element.querySelector('#class-select-confirm');
        if (!this.selectedClassId) {
            confirmBtn.disabled = true;
            return;
        }
        var _this = this;
        var option = this.classOptions.find(function(o) { return o.class.id === _this.selectedClassId; });
        confirmBtn.disabled = !(option && option.unlocked);
    }

    confirmClass() {
        if (!this.selectedClassId) return;
        var _this = this;
        var option = this.classOptions.find(function(o) { return o.class.id === _this.selectedClassId; });
        if (option && !option.unlocked) return;

        if (this.soundManager) { this.soundManager.play('button_click'); }
        ClassManager.setActiveClass(this.selectedClassId);

        if (this.mode === 'arena') {
            this.navigateTo('arena-builder', { classId: this.selectedClassId });
        } else if (this.mode === 'deck_builder') {
            this.navigateTo('deck-builder', { classId: this.selectedClassId });
        } else {
            this.navigateTo('mainmenu');
        }
    }

    goBack() {
        if (this.soundManager) { this.soundManager.play('button_click'); }
        this.navigateTo('mainmenu');
    }

    getScreenClass() {
        return 'view-class-select';
    }

    getScreenId() {
        return 'class-select';
    }
}

window.ClassSelectScreen = ClassSelectScreen;

class OptionsMenuComponent {
    constructor() {
        this.element = null;
        this.modal = null;
        this.options = {};
        this._listeners = [];
    }

    static async loadTemplate() {
        if (!OptionsMenuComponent._templatePromise) {
            OptionsMenuComponent._templatePromise = window.templateLoader.loadHTML(
                'screens/components/options-menu/optionsMenuComponent.html'
            );
        }
        return OptionsMenuComponent._templatePromise;
    }

    isOpen() {
        return !!(this.modal && this.modal.isOpen());
    }

    async open(options) {
        if (this.isOpen()) return this.modal;

        this.options = Object.assign({
            showSidebars: false,
            getSidebarState: null,
            toggleSidebar: null,
            backLabel: '',
            onBack: null,
            extraActions: [],
            onClose: null
        }, options || {});

        await window.templateLoader.loadCSSList([
            'screens/components/modal/modalComponent.css',
            'screens/components/options-menu/optionsMenuComponent.css'
        ]);

        var html = await OptionsMenuComponent.loadTemplate();
        var wrapper = document.createElement('div');
        wrapper.innerHTML = html.trim();
        this.element = wrapper.firstElementChild;

        this._renderBackAction();
        this._renderExtraActions();
        this._bindToggles();
        this._bindCloseAction();
        this._refreshStates();

        document.body.appendChild(this.element);

        var self = this;
        this.modal = window.ModalHelper.open(this.element, {
            removeOnClose: true,
            initialFocusSelector: '[data-option="sound"]',
            onClose: function(reason) {
                var callback = self.options.onClose;
                self._cleanup();
                if (typeof callback === 'function') {
                    callback(reason);
                }
            }
        });

        return this.modal;
    }

    close() {
        if (this.modal) {
            this.modal.close();
        } else {
            this._cleanup();
        }
    }

    _addListener(element, event, handler) {
        if (!element) return;
        element.addEventListener(event, handler);
        this._listeners.push({ element: element, event: event, handler: handler });
    }

    _playClick() {
        if (window.AudioController) {
            window.AudioController.getGlobal().playClick();
        }
    }

    _renderBackAction() {
        var backBtn = this.element.querySelector('[data-option="back"]');
        if (!backBtn) return;

        if (typeof this.options.onBack !== 'function') {
            backBtn.remove();
            return;
        }

        if (this.options.backLabel) {
            var labelEl = backBtn.querySelector('.options-action-label');
            if (labelEl) labelEl.textContent = this.options.backLabel;
        }

        var self = this;
        var onBack = this.options.onBack;
        this._addListener(backBtn, 'click', function() {
            self._playClick();
            self.close();
            onBack();
        });
    }

    _renderExtraActions() {
        var container = this.element.querySelector('[data-options-extra]');
        if (!container) return;

        var self = this;
        var actions = Array.isArray(this.options.extraActions) ? this.options.extraActions : [];
        actions.forEach(function(action) {
            if (!action) return;

            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'options-action-btn' + (action.className ? ' ' + action.className : '');
            if (action.id) button.id = action.id;

            if (action.icon) {
                var iconEl = document.createElement('span');
                iconEl.className = 'options-action-icon';
                iconEl.setAttribute('aria-hidden', 'true');
                iconEl.textContent = action.icon;
                button.appendChild(iconEl);
            }

            if (action.label) {
                var labelEl = document.createElement('span');
                labelEl.className = 'options-action-label';
                labelEl.textContent = action.label;
                button.appendChild(labelEl);
            }

            var handler = function() {
                self._playClick();
                var callback = action.onClick;
                self.close();
                if (typeof callback === 'function') callback();
            };
            self._addListener(button, 'click', handler);
            container.appendChild(button);
        });
    }

    _bindToggles() {
        var self = this;
        var buttons = this.element.querySelectorAll('.options-toggle[data-option]');
        Array.prototype.forEach.call(buttons, function(button) {
            self._addListener(button, 'click', function() {
                var type = button.getAttribute('data-option');
                if (type === 'sound' || type === 'music') {
                    var audio = window.AudioController ? window.AudioController.getGlobal() : null;
                    if (audio) {
                        if (type === 'sound') audio.toggleSound();
                        else audio.toggleMusic();
                    }
                } else if (type === 'history' || type === 'deck') {
                    if (typeof self.options.toggleSidebar === 'function') {
                        self.options.toggleSidebar(type);
                        self._playClick();
                    }
                }
                self._refreshStates();
            });
        });
    }

    _bindCloseAction() {
        var self = this;
        var closeBtn = this.element.querySelector('[data-option="close"]');
        this._addListener(closeBtn, 'click', function() {
            self.close();
        });
    }

    _refreshStates() {
        var audio = window.AudioController ? window.AudioController.getGlobal() : null;
        var soundEnabled = audio ? audio.isSoundEnabled() : false;
        var musicEnabled = audio ? audio.isMusicEnabled() : false;

        this._setToggleState('sound', soundEnabled);
        this._setToggleState('music', musicEnabled);

        var sidebarSection = this.element.querySelector('[data-options-section="sidebars"]');
        var showSidebars = !!this.options.showSidebars &&
            typeof this.options.getSidebarState === 'function';
        if (sidebarSection) {
            sidebarSection.classList.toggle('hidden', !showSidebars);
        }
        if (showSidebars) {
            this._setToggleState('history', !!this.options.getSidebarState('history'));
            this._setToggleState('deck', !!this.options.getSidebarState('deck'));
        }
    }

    _setToggleState(type, enabled) {
        if (!this.element) return;
        var button = this.element.querySelector('.options-toggle[data-option="' + type + '"]');
        if (!button) return;
        button.classList.toggle('is-on', !!enabled);
        button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        var stateEl = button.querySelector('.options-toggle-state');
        if (stateEl) stateEl.textContent = enabled ? 'On' : 'Off';
    }

    _cleanup() {
        this._listeners.forEach(function(entry) {
            entry.element.removeEventListener(entry.event, entry.handler);
        });
        this._listeners = [];
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        this.modal = null;
        this.options = {};
    }
}

window.OptionsMenuComponent = OptionsMenuComponent;

class ScreenHeaderComponent {
    constructor() {
        this.options = {};
        this.element = null;
        this._listeners = [];
    }

    static async loadTemplate() {
        if (!ScreenHeaderComponent._templatePromise) {
            ScreenHeaderComponent._templatePromise = window.templateLoader.loadHTML(
                'screens/components/screen-header/screenHeaderComponent.html'
            );
        }
        return ScreenHeaderComponent._templatePromise;
    }

    async mount(container, options) {
        this.options = Object.assign({
            title: '',
            icon: '',
            context: [],
            actions: [],
            backLabel: '',
            onBack: null,
            onOptionsClick: null
        }, options || {});

        await window.templateLoader.loadCSS('screens/components/screen-header/screenHeaderComponent.css');
        var html = await ScreenHeaderComponent.loadTemplate();
        var wrapper = document.createElement('div');
        wrapper.innerHTML = html.trim();
        this.element = wrapper.firstElementChild;

        this._renderBrand();
        this._renderContext();
        this._renderActions();
        this._renderBackAction();
        this._bindOptionsButton();

        if (container) {
            container.insertBefore(this.element, container.firstChild);
        }

        return this.element;
    }

    _renderBrand() {
        var iconEl = this.element.querySelector('.screen-header-icon');
        var titleEl = this.element.querySelector('.screen-header-title');
        if (iconEl) {
            iconEl.textContent = this.options.icon || '';
            iconEl.classList.toggle('hidden', !this.options.icon);
        }
        if (titleEl) {
            titleEl.textContent = this.options.title || '';
        }
    }

    _renderContext() {
        var contextEl = this.element.querySelector('.screen-header-context');
        if (!contextEl) return;
        contextEl.innerHTML = '';

        var items = Array.isArray(this.options.context) ? this.options.context : [];
        items.forEach((item) => {
            contextEl.appendChild(this._createContextItem(item));
        });
    }

    setContext(items) {
        this.options.context = Array.isArray(items) ? items : [];
        if (this.element) this._renderContext();
    }

    _createContextItem(item) {
        if (!item) return document.createElement('span');

        var el = document.createElement(item.tag || 'span');
        if (item.id) el.id = item.id;
        if (item.className) el.className = item.className;
        if (item.title) el.title = item.title;
        if (item.text !== undefined && item.text !== null) {
            el.textContent = item.text;
        }

        if (Array.isArray(item.children)) {
            item.children.forEach((child) => {
                el.appendChild(this._createContextItem(child));
            });
        }

        return el;
    }

    _renderActions() {
        var actionsEl = this.element.querySelector('.screen-header-custom-actions');
        if (!actionsEl) return;
        actionsEl.innerHTML = '';

        var actions = Array.isArray(this.options.actions) ? this.options.actions : [];
        actions.forEach((action) => {
            if (!action) return;

            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'screen-header-btn sc-btn sc-btn-dark';
            if (action.className) button.className += ' ' + action.className;
            if (action.id) button.id = action.id;
            if (action.title) button.title = action.title;
            if (action.hidden) button.classList.add('hidden');

            if (action.icon) {
                var iconEl = document.createElement('span');
                iconEl.className = 'sc-btn-icon';
                iconEl.setAttribute('aria-hidden', 'true');
                iconEl.textContent = action.icon;
                button.appendChild(iconEl);
            }

            if (action.label) {
                var labelEl = document.createElement('span');
                labelEl.className = 'sc-btn-text';
                labelEl.textContent = action.label;
                button.appendChild(labelEl);
            }

            if (typeof action.onClick === 'function') {
                var handler = (e) => action.onClick(e);
                button.addEventListener('click', handler);
                this._listeners.push({ element: button, event: 'click', handler: handler });
            }

            actionsEl.appendChild(button);
        });
    }

    _renderBackAction() {
        var backBtn = this.element.querySelector('.screen-header-back');
        if (!backBtn) return;

        if (typeof this.options.onBack !== 'function') {
            backBtn.classList.add('hidden');
            return;
        }

        var label = this.options.backLabel || 'Back to Main Menu';
        backBtn.title = label;
        backBtn.setAttribute('aria-label', label);
        backBtn.classList.remove('hidden');

        var handler = () => {
            if (window.AudioController) {
                window.AudioController.getGlobal().playClick();
            }
            this.options.onBack();
        };
        backBtn.addEventListener('click', handler);
        this._listeners.push({ element: backBtn, event: 'click', handler: handler });
    }

    _bindOptionsButton() {
        var optionsBtn = this.element.querySelector('.screen-header-options');
        if (!optionsBtn) return;
        var handler = () => {
            if (typeof this.options.onOptionsClick === 'function') {
                this.options.onOptionsClick();
            }
        };
        optionsBtn.addEventListener('click', handler);
        this._listeners.push({ element: optionsBtn, event: 'click', handler: handler });
    }

    getElement() {
        return this.element;
    }

    _getActionButton(id) {
        if (!this.element || !id) return null;
        var actionsEl = this.element.querySelector('.screen-header-custom-actions');
        return actionsEl ? actionsEl.querySelector('#' + id) : null;
    }

    setActionHidden(id, hidden) {
        var button = this._getActionButton(id);
        if (button) button.classList.toggle('hidden', !!hidden);
    }

    setActionDisabled(id, disabled) {
        var button = this._getActionButton(id);
        if (button) button.disabled = !!disabled;
    }

    setText(id, text) {
        if (!this.element || !id) return;
        var el = this.element.querySelector('#' + id);
        if (el) el.textContent = text;
    }

    update(data) {
        if (!this.element || !data) return;
        if (data.round !== undefined) this.setText('round-number', data.round);
        if (data.enemies !== undefined) this.setText('enemies-count', data.enemies);
        if (data.status !== undefined) this.setText('game-status', data.status);
    }

    destroy() {
        this._listeners.forEach(function(entry) {
            entry.element.removeEventListener(entry.event, entry.handler);
        });
        this._listeners = [];
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
    }
}

window.ScreenHeaderComponent = ScreenHeaderComponent;

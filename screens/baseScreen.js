/**
 * BaseScreen - Abstract base class for all game screens
 * Provides common functionality and lifecycle management
 */
class BaseScreen {
    constructor(screenManager) {
        this.screenManager = screenManager;
        this.element = null;
        this.isVisible = false;
        this.isInitialized = false;
        this.eventListeners = [];
        
        // Screen-specific data
        this.screenData = {};

        // Shared header and Options popup
        this.headerComp = null;
        this.optionsMenu = null;
        
        // Performance tracking
        this.showStartTime = 0;
        this.hideStartTime = 0;
    }

    /**
     * Initialize the screen - called once when screen is first created
     * Override this method in child classes
     */
    async initialize() {
        if (this.isInitialized) {
            console.warn(`${this.constructor.name} already initialized`);
            return;
        }

        try {
            // Create screen element first
            this.createElement();
            
            // Ensure element was created successfully
            if (!this.element) {
                throw new Error('Failed to create screen element');
            }
            
            // Setup screen content
            await this.setupContent();

            // Mount the shared top menu bar (if the screen provides a config)
            await this.mountScreenHeader();
            
            // Bind events
            this.bindEvents();
            
            this.isInitialized = true;
            console.log(`Screen ${this.constructor.name} initialized successfully`);
            
        } catch (error) {
            console.error(`Failed to initialize ${this.constructor.name}:`, error);
            throw error;
        }
    }

    /**
     * Create the main screen element
     */
    createElement() {
        this.element = document.createElement('div');
        this.element.className = `screen ${this.getScreenClass()}`;
        this.element.id = `screen-${this.getScreenId()}`;
        
        // Add to screen container
        const container = this.screenManager.getScreenContainer();
        if (!container) {
            throw new Error('Screen container not available');
        }
        container.appendChild(this.element);
    }

    /**
     * Setup screen content - override in child classes
     */
    async setupContent() {
        // Default implementation - child classes should override
        this.element.innerHTML = `
            <div class="screen-placeholder">
                <h1>${this.constructor.name}</h1>
                <p>This screen is not yet implemented.</p>
            </div>
        `;
    }

    /**
     * Show the screen with optional data
     */
    async show(data = {}) {
        if (this.isVisible) {
            console.warn(`${this.constructor.name} is already visible`);
            return;
        }

        this.showStartTime = performance.now();
        this.screenData = { ...this.screenData, ...data };

        try {
            // Call pre-show hook
            await this.onBeforeShow(data);
            
            // Make screen visible
            this.element.classList.add('active');
            this.isVisible = true;
            
            // Call post-show hook
            await this.onAfterShow(data);
            
            const showTime = performance.now() - this.showStartTime;
            console.log(`Screen ${this.constructor.name} shown in ${showTime.toFixed(2)}ms`);
            
        } catch (error) {
            console.error(`Failed to show ${this.constructor.name}:`, error);
            throw error;
        }
    }

    /**
     * Hide the screen
     */
    async hide() {
        if (!this.isVisible) {
            console.warn(`${this.constructor.name} is already hidden`);
            return;
        }

        this.hideStartTime = performance.now();

        try {
            // Never leave the Options popup open while leaving the screen
            this.closeOptionsMenu();

            // Call pre-hide hook
            await this.onBeforeHide();
            
            // Add transition class
            this.element.classList.add('transitioning-out');
            
            // Wait for transition
            await this.waitForTransition();
            
            // Hide screen
            this.element.classList.remove('active', 'transitioning-out');
            this.isVisible = false;
            
            // Call post-hide hook
            await this.onAfterHide();
            
            const hideTime = performance.now() - this.hideStartTime;
            console.log(`Screen ${this.constructor.name} hidden in ${hideTime.toFixed(2)}ms`);
            
        } catch (error) {
            console.error(`Failed to hide ${this.constructor.name}:`, error);
            throw error;
        }
    }

    /**
     * Wait for CSS transition to complete
     */
    waitForTransition() {
        return new Promise(resolve => {
            const transitionDuration = 300; // Match CSS transition duration
            setTimeout(resolve, transitionDuration);
        });
    }

    /**
     * Bind event listeners - override in child classes
     */
    bindEvents() {
        // Default implementation - child classes should override
        // Use addEventListenerSafe for automatic cleanup
    }

    /**
     * Safely add event listener with automatic cleanup tracking
     */
    addEventListenerSafe(element, event, handler, options = {}) {
        element.addEventListener(event, handler, options);
        
        // Track for cleanup
        this.eventListeners.push({
            element,
            event,
            handler,
            options
        });
    }

    /**
     * Remove all tracked event listeners
     */
    removeAllEventListeners() {
        this.eventListeners.forEach(({ element, event, handler, options }) => {
            element.removeEventListener(event, handler, options);
        });
        this.eventListeners = [];
    }

    /**
     * Remove tracked listeners attached to an element or any descendant.
     * Useful when a screen creates temporary DOM (e.g. modal dialogs).
     */
    removeTrackedEventListeners(root) {
        if (!root) return;
        var remaining = [];
        this.eventListeners.forEach(({ element, event, handler, options }) => {
            var isRoot = element === root;
            var isInside = root.contains && root.contains(element);
            if (isRoot || isInside) {
                element.removeEventListener(event, handler, options);
            } else {
                remaining.push({ element, event, handler, options });
            }
        });
        this.eventListeners = remaining;
    }

    /**
     * Navigate to another screen
     */
    navigateTo(screenName, data = {}) {
        return this.screenManager.navigateToScreen(screenName, data);
    }

    /**
     * Go back to previous screen
     */
    goBack() {
        return this.screenManager.goBack();
    }

    /**
     * Get screen-specific CSS class - override in child classes
     */
    getScreenClass() {
        return this.constructor.name.toLowerCase().replace('screen', '');
    }

    /**
     * Get screen ID - override in child classes
     */
    getScreenId() {
        return this.getScreenClass();
    }

    /**
     * Lifecycle hooks - override in child classes
     */
    async onBeforeShow(data) {
        // Called before screen becomes visible
    }

    async onAfterShow(data) {
        // Called after screen becomes visible
    }

    async onBeforeHide() {
        // Called before screen becomes hidden
    }

    async onAfterHide() {
        // Called after screen becomes hidden
    }

    /**
     * Update screen content - override in child classes
     */
    async update(data = {}) {
        this.screenData = { ...this.screenData, ...data };
        // Child classes should override to update their content
    }

    /**
     * Get current screen data
     */
    getScreenData() {
        return { ...this.screenData };
    }

    /**
     * Check if screen is currently visible
     */
    getIsVisible() {
        return this.isVisible;
    }

    /**
     * Get screen element
     */
    getElement() {
        return this.element;
    }

    /**
     * Shared header / Options configuration - override in child classes
     */
    getHeaderConfig() {
        return null;
    }

    getOptionsConfig() {
        return {};
    }

    /**
     * Mount the shared top menu bar using getHeaderConfig()
     */
    async mountScreenHeader() {
        if (!this.element || !window.ScreenHeaderComponent) return;
        var config = this.getHeaderConfig();
        if (!config) return;

        this.element.classList.add('has-screen-header');
        var header = new window.ScreenHeaderComponent();
        var optionsConfig = (typeof this.getOptionsConfig === 'function' ? this.getOptionsConfig() : null) || {};
        var mountOptions = Object.assign({}, config, {
            onOptionsClick: () => this.openOptionsMenu(),
            backLabel: config.backLabel || optionsConfig.backLabel || 'Back to Main Menu',
            onBack: typeof config.onBack === 'function' ? config.onBack : optionsConfig.onBack
        });
        await header.mount(this.element, mountOptions);
        this.headerComp = header;

        if (typeof this.onScreenHeaderReady === 'function') {
            this.onScreenHeaderReady();
        }
    }

    /**
     * Open the shared Options popup using getOptionsConfig()
     */
    async openOptionsMenu() {
        if (this.optionsMenu && this.optionsMenu.isOpen()) return;
        if (!window.OptionsMenuComponent) return;
        if (!this.optionsMenu) {
            this.optionsMenu = new window.OptionsMenuComponent();
        }

        if (window.AudioController) {
            window.AudioController.getGlobal().playClick();
        }

        var config = this.getOptionsConfig() || {};
        await this.optionsMenu.open({
            showSidebars: !!config.showSidebars,
            getSidebarState: config.getSidebarState,
            toggleSidebar: config.toggleSidebar,
            backLabel: config.backLabel,
            onBack: config.onBack,
            extraActions: config.extraActions || []
        });
    }

    closeOptionsMenu() {
        if (this.optionsMenu) {
            this.optionsMenu.close();
        }
    }

    /**
     * Child cleanup hook called by destroy()
     */
    onDestroy() {
        // Override in child classes for custom cleanup
    }

    /**
     * Cleanup and destroy screen
     */
    destroy() {
        try {
            this.closeOptionsMenu();
            this.optionsMenu = null;

            this.onDestroy();

            if (this.headerComp) {
                this.headerComp.destroy();
                this.headerComp = null;
            }

            // Remove event listeners
            this.removeAllEventListeners();
            
            // Remove element from DOM
            if (this.element && this.element.parentNode) {
                this.element.parentNode.removeChild(this.element);
            }
            
            // Reset state
            this.element = null;
            this.isVisible = false;
            this.isInitialized = false;
            this.screenData = {};
            
            console.log(`Screen ${this.constructor.name} destroyed`);
            
        } catch (error) {
            console.error(`Failed to destroy ${this.constructor.name}:`, error);
        }
    }

    /**
     * Utility method to create HTML elements with classes and content
     */
    createElementHelper(tag, className = '', content = '') {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (content) element.innerHTML = content;
        return element;
    }

    /**
     * Utility method to show temporary messages
     */
    showMessage(message, type = 'info', duration = 3000, positionBelow = null) {
        if (!window.screenMessageQueue) {
            window.screenMessageQueue = [];
            window.screenMessageActive = false;
        }

        window.screenMessageQueue.push({ message, type, duration, positionBelow });
        
        if (!window.screenMessageActive) {
            this.processScreenMessageQueue();
        }
    }

    processScreenMessageQueue() {
        if (window.screenMessageQueue.length === 0) {
            window.screenMessageActive = false;
            return;
        }

        window.screenMessageActive = true;
        const { message, type, duration, positionBelow } = window.screenMessageQueue.shift();

        const messageDiv = this.createElementHelper('div', `screen-message ${type}`, message);

        if (positionBelow) {
            const refEl = document.querySelector(positionBelow);
            if (refEl) {
                const rect = refEl.getBoundingClientRect();
                messageDiv.style.position = 'fixed';
                messageDiv.style.left = '50%';
                messageDiv.style.top = (rect.bottom + 20) + 'px';
                messageDiv.style.transform = 'translateX(-50%)';
            }
        }

        document.body.appendChild(messageDiv);

        setTimeout(() => {
            messageDiv.style.animation = 'screenMessageSlideOut 0.3s ease-in forwards';
            setTimeout(() => {
                if (document.body.contains(messageDiv)) {
                    document.body.removeChild(messageDiv);
                }
                this.processScreenMessageQueue();
            }, 300);
        }, duration);
    }


}

// Export to global scope
window.BaseScreen = BaseScreen;
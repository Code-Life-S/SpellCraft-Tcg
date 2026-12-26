class ToastStack {
    static getContainer() {
        var container = document.getElementById('sc-toast-stack');
        if (!container) {
            container = document.createElement('div');
            container.id = 'sc-toast-stack';
            container.className = 'sc-toast-stack';
            document.body.appendChild(container);
        }
        return container;
    }

    static show(options) {
        var opts = options || {};
        var container = ToastStack.getContainer();

        var toast = document.createElement('div');
        toast.className = 'sc-toast ' + (opts.className || '');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');

        var icon = document.createElement('div');
        icon.className = 'sc-toast-icon';
        icon.textContent = opts.icon || '';

        var textArea = document.createElement('div');
        textArea.className = 'sc-toast-text';

        var title = document.createElement('div');
        title.className = 'sc-toast-title';
        title.textContent = opts.title || '';

        var name = document.createElement('div');
        name.className = 'sc-toast-name';
        name.textContent = opts.name || '';

        textArea.appendChild(title);
        textArea.appendChild(name);
        toast.appendChild(icon);
        toast.appendChild(textArea);
        container.appendChild(toast);

        requestAnimationFrame(function() {
            if (toast.parentNode) toast.classList.add('visible');
        });

        var timers = [];
        var removed = false;
        var remove = function() {
            if (removed) return;
            removed = true;
            timers.forEach(function(id) { clearTimeout(id); });
            if (toast.parentNode) toast.parentNode.removeChild(toast);
            ToastStack.pruneContainer();
        };

        var duration = typeof opts.duration === 'number' ? opts.duration : 3000;
        timers.push(setTimeout(function() {
            if (!toast.parentNode) return;
            toast.classList.remove('visible');
            toast.classList.add('exiting');
            timers.push(setTimeout(remove, 300));
        }, duration));

        return { element: toast, remove: remove };
    }

    static pruneContainer() {
        var container = document.getElementById('sc-toast-stack');
        if (container && container.children.length === 0 && container.parentNode) {
            container.parentNode.removeChild(container);
        }
    }
}

class ToastComponent {
    constructor(options) {
        this.options = options || {};
        this.toasts = [];
    }

    init() {
        ToastStack.getContainer();
    }

    _showToast(config) {
        var entry = ToastStack.show(config);
        this.toasts.push(entry);
        return entry;
    }

    destroy() {
        this.toasts.forEach(function(entry) { entry.remove(); });
        this.toasts = [];
        ToastStack.pruneContainer();
    }
}

window.ToastStack = ToastStack;
window.ToastComponent = ToastComponent;

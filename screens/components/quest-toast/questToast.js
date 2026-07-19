class QuestToast {
    constructor() {
        this.element = null;
    }

    init() {
        this.element = document.createElement('div');
        this.element.className = 'quest-toast-container';
        this.element.id = 'quest-toast-container';
        document.body.appendChild(this.element);
    }

    show(quest) {
        if (!this.element) this.init();

        var def = quest.def || quest;

        var toast = document.createElement('div');
        toast.className = 'quest-toast entering';

        var icon = document.createElement('div');
        icon.className = 'quest-toast-icon';
        icon.textContent = def.icon;

        var textArea = document.createElement('div');
        textArea.className = 'quest-toast-text';

        var title = document.createElement('div');
        title.className = 'quest-toast-title';
        title.textContent = 'Quete terminee !';

        var name = document.createElement('div');
        name.className = 'quest-toast-name';
        name.textContent = def.name;

        textArea.appendChild(title);
        textArea.appendChild(name);
        toast.appendChild(icon);
        toast.appendChild(textArea);

        this.element.appendChild(toast);

        requestAnimationFrame(function() {
            toast.classList.add('visible');
        });

        var self = this;
        setTimeout(function() {
            toast.classList.remove('visible');
            toast.classList.add('exiting');
            setTimeout(function() {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3500);
    }

    showAllCompleted(totalDays) {
        if (!this.element) this.init();

        var toast = document.createElement('div');
        toast.className = 'quest-toast quest-toast-all entering';

        var icon = document.createElement('div');
        icon.className = 'quest-toast-icon';
        icon.textContent = '\uD83C\uDFC6';

        var textArea = document.createElement('div');
        textArea.className = 'quest-toast-text';

        var title = document.createElement('div');
        title.className = 'quest-toast-title';
        title.textContent = 'Jour complet !';

        var name = document.createElement('div');
        name.className = 'quest-toast-name';
        name.textContent = 'Toutes les quetes du jour sont terminees !';

        textArea.appendChild(title);
        textArea.appendChild(name);
        toast.appendChild(icon);
        toast.appendChild(textArea);

        this.element.appendChild(toast);

        requestAnimationFrame(function() {
            toast.classList.add('visible');
        });

        var self = this;
        setTimeout(function() {
            toast.classList.remove('visible');
            toast.classList.add('exiting');
            setTimeout(function() {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 4000);
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
    }
}

window.QuestToast = QuestToast;

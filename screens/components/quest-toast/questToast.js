class QuestToast extends ToastComponent {
    constructor(options) {
        super(options);
    }

    show(quest) {
        var def = quest && quest.def ? quest.def : quest;
        if (!def) return null;
        return this._showToast({
            className: 'sc-toast-quest',
            icon: def.icon || '',
            title: 'Quete terminee !',
            name: def.name || '',
            duration: 3500
        });
    }

    showAllCompleted() {
        return this._showToast({
            className: 'sc-toast-quest sc-toast-quest-all',
            icon: '\uD83C\uDFC6',
            title: 'Jour complet !',
            name: 'Toutes les quetes du jour sont terminees !',
            duration: 4000
        });
    }
}

window.QuestToast = QuestToast;

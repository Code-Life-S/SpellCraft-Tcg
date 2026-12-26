class AchievementToast extends ToastComponent {
    constructor(options) {
        super(options);
    }

    show(achievement) {
        var def = achievement && achievement.def ? achievement.def : achievement;
        if (!def) return null;
        return this._showToast({
            className: 'sc-toast-achievement',
            icon: def.icon || '',
            title: 'Succes debloque !',
            name: def.name || '',
            duration: 3000
        });
    }
}

window.AchievementToast = AchievementToast;

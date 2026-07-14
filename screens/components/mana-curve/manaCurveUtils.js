class ManaCurveUtils {
    static calculateDistribution(cards) {
        var manaCounts = [0, 0, 0, 0, 0, 0, 0];
        cards.forEach(function(card) {
            var mana = Math.min(card.mana, 6);
            manaCounts[mana]++;
        });
        return manaCounts;
    }
}

window.ManaCurveUtils = ManaCurveUtils;

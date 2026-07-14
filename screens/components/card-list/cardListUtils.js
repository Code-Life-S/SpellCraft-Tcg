class CardListUtils {
    static groupAndSortCards(cards) {
        const cardCounts = {};
        cards.forEach(function(card) {
            cardCounts[card.id] = (cardCounts[card.id] || 0) + 1;
        });
        return Object.keys(cardCounts).map(function(cardId) {
            const card = cards.find(function(c) { return c.id === cardId; });
            return Object.assign({}, card, { count: cardCounts[cardId] });
        }).sort(function(a, b) {
            if (a.mana !== b.mana) return a.mana - b.mana;
            return a.name.localeCompare(b.name);
        });
    }
}

window.CardListUtils = CardListUtils;

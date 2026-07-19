var QUEST_DEFINITIONS = {
    play_fire: {
        id: 'play_fire',
        name: 'Maitre du feu',
        description: 'Lancer 10 sorts de Feu',
        icon: '\uD83D\uDD25',
        category: 'school',
        element: 'fire',
        target: 10,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithElement && stats.spellsCastWithElement.fire || 0; },
        checkValid: function() { return true; }
    },
    play_frost: {
        id: 'play_frost',
        name: 'Roi des glaces',
        description: 'Lancer 10 sorts de Givre',
        icon: '\u2744\uFE0F',
        category: 'school',
        element: 'frost',
        target: 10,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithElement && stats.spellsCastWithElement.frost || 0; },
        checkValid: function() { return true; }
    },
    play_lightning: {
        id: 'play_lightning',
        name: 'Foudre divine',
        description: 'Lancer 10 sorts de Foudre',
        icon: '\u26A1',
        category: 'school',
        element: 'lightning',
        target: 10,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithElement && stats.spellsCastWithElement.lightning || 0; },
        checkValid: function() { return true; }
    },
    play_arcane: {
        id: 'play_arcane',
        name: 'Archimage',
        description: 'Lancer 10 sorts Arcanes',
        icon: '\uD83D\uDD2E',
        category: 'school',
        element: 'arcane',
        target: 10,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithElement && stats.spellsCastWithElement.arcane || 0; },
        checkValid: function() { return true; }
    },

    class_pyro: {
        id: 'class_pyro',
        name: 'Apprenti Pyromancien',
        description: 'Lancer 15 sorts avec le Pyromancien',
        icon: '\uD83D\uDD25',
        category: 'class',
        classId: 'pyromancer',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.pyromancer || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('pyromancer'); }
    },
    class_cryo: {
        id: 'class_cryo',
        name: 'Apprenti Cryomancien',
        description: 'Lancer 15 sorts avec le Cryomancien',
        icon: '\u2744\uFE0F',
        category: 'class',
        classId: 'cryomancer',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.cryomancer || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('cryomancer'); }
    },
    class_necro: {
        id: 'class_necro',
        name: 'Apprenti Necromancien',
        description: 'Lancer 15 sorts avec le Necromancien',
        icon: '\uD83D\uDC80',
        category: 'class',
        classId: 'necromancer',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.necromancer || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('necromancer'); }
    },
    class_electro: {
        id: 'class_electro',
        name: 'Apprenti Electromancien',
        description: 'Lancer 15 sorts avec l\'Electromancien',
        icon: '\u26A1',
        category: 'class',
        classId: 'electromancer',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.electromancer || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('electromancer'); }
    },
    class_archimage: {
        id: 'class_archimage',
        name: 'Apprenti Archimage',
        description: 'Lancer 15 sorts avec l\'Archimage',
        icon: '\uD83D\uDD2E',
        category: 'class',
        classId: 'archimage',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.archimage || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('archimage'); }
    },
    class_ombre: {
        id: 'class_ombre',
        name: 'Apprenti OmbreLumiere',
        description: 'Lancer 15 sorts avec OmbreLumiere',
        icon: '\uD83C\uDF11',
        category: 'class',
        classId: 'ombrelumiere',
        target: 15,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.spellsCastWithClass && stats.spellsCastWithClass.ombrelumiere || 0; },
        checkValid: function() { return window.PlayerProgressionManager && PlayerProgressionManager.isClassUnlocked('ombrelumiere'); }
    },

    kill_enemies: {
        id: 'kill_enemies',
        name: 'Chasseur de demon',
        description: 'Detruire 20 ennemis',
        icon: '\uD83D\uDDE1\uFE0F',
        category: 'general',
        target: 20,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.enemiesKilled || 0; },
        checkValid: function() { return true; }
    },
    draw_cards: {
        id: 'draw_cards',
        name: 'Assoiffe de savoir',
        description: 'Piocher 30 cartes',
        icon: '\uD83D\uDCD6',
        category: 'general',
        target: 30,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.cardsDrawn || 0; },
        checkValid: function() { return true; }
    },
    deal_damage: {
        id: 'deal_damage',
        name: 'Destructeur',
        description: 'Infliger 300 degats',
        icon: '\uD83D\uDCA5',
        category: 'general',
        target: 300,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.damageDealt || 0; },
        checkValid: function() { return true; }
    },
    win_waves: {
        id: 'win_waves',
        name: 'Survivant',
        description: 'Survivre 10 vagues en Aventure',
        icon: '\uD83C\uDF0A',
        category: 'general',
        target: 10,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.wavesSurvived || 0; },
        checkValid: function() { return true; }
    },
    win_arena: {
        id: 'win_arena',
        name: 'Gladiateur',
        description: 'Gagner 6 rounds en Arene',
        icon: '\uD83C\uDFDF\uFE0F',
        category: 'general',
        target: 6,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.arenaRoundsWon || 0; },
        checkValid: function() { return true; }
    },
    trigger_reactions: {
        id: 'trigger_reactions',
        name: 'Alchimiste',
        description: 'Declencher 5 reactions elementaires',
        icon: '\u2697\uFE0F',
        category: 'general',
        target: 5,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.reactionsTriggered || 0; },
        checkValid: function() { return true; }
    },
    gain_shield: {
        id: 'gain_shield',
        name: 'Forteresse',
        description: 'Gagner 50 points de bouclier',
        icon: '\uD83D\uDEE1\uFE0F',
        category: 'general',
        target: 50,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.shieldGained || 0; },
        checkValid: function() { return true; }
    },
    heal_hp: {
        id: 'heal_hp',
        name: 'Guérisseur',
        description: 'Soigner 30 PV',
        icon: '\u2764\uFE0F',
        category: 'general',
        target: 30,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.healingDone || 0; },
        checkValid: function() { return true; }
    },
    spend_mana: {
        id: 'spend_mana',
        name: 'Brasseur de mana',
        description: 'Depenser 100 mana',
        icon: '\uD83D\uDCA7',
        category: 'general',
        target: 100,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.manaSpent || 0; },
        checkValid: function() { return true; }
    },
    win_runs: {
        id: 'win_runs',
        name: 'Champion',
        description: 'Gagner 2 runs',
        icon: '\uD83C\uDFC6',
        category: 'general',
        target: 2,
        reward: { xp: 50, parchments: 5 },
        getProgress: function(stats) { return stats.runsWon || 0; },
        checkValid: function() { return true; }
    }
};

var QUEST_CATEGORIES = {
    school: ['play_fire', 'play_frost', 'play_lightning', 'play_arcane'],
    class: ['class_pyro', 'class_cryo', 'class_necro', 'class_electro', 'class_archimage', 'class_ombre'],
    general: ['kill_enemies', 'draw_cards', 'deal_damage', 'win_waves', 'win_arena', 'trigger_reactions', 'gain_shield', 'heal_hp', 'spend_mana', 'win_runs']
};

function getQuestById(id) {
    return QUEST_DEFINITIONS[id] || null;
}

function getAllQuestIds() {
    var ids = [];
    for (var key in QUEST_DEFINITIONS) {
        if (QUEST_DEFINITIONS.hasOwnProperty(key)) {
            ids.push(key);
        }
    }
    return ids;
}

window.QUEST_DEFINITIONS = QUEST_DEFINITIONS;
window.QUEST_CATEGORIES = QUEST_CATEGORIES;
window.getQuestById = getQuestById;
window.getAllQuestIds = getAllQuestIds;

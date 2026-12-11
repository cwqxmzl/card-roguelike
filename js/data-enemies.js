const ENEMIES = {
  normal: [
    { name: '森林哥布林', act: 1, portrait: '👺', hp: 34, passive: 'armor_on_hit', deck: ['murloc','wolf','orc_grunt','berserker','war_hammer','lightning_bolt','healer','stone_golem','blood_imp','ogre'], ai: 'aggressive', personality: 'swarm' },
    { name: '亡灵术士', act: 1, portrait: '💀', hp: 36, passive: 'heal_turn', deck: ['blood_imp','summoner','cultist','mirror_entity','undead_knight','assassinate','card_drawer','berserker','shield_bearer','wolf'], ai: 'control', personality: 'vampiric' },
    { name: '兽人战狂', act: 2, portrait: '👹', hp: 38, passive: 'strength_gain', deck: ['orc_grunt','berserker','war_hammer','ogre','war_golem','wolf','guardsman','flame_sword','shield_bearer','fireball'], ai: 'aggressive', personality: 'frenzy' },
    { name: '暗影法师', act: 1, portrait: '🧙', hp: 33, passive: 'spell_buff', deck: ['arcane_missiles','lightning_bolt','arcane_intellect','fireball','consecration','flamestrike','spellblade','freeze_elem','polymorph','card_drawer'], ai: 'spell', personality: 'reflect' },
    { name: '鱼人领袖', act: 1, portrait: '🐟', hp: 34, passive: 'summon_on_start', deck: ['murloc','murloc','wolf','archer','fan_of_knives','berserker','healer','charge_knight','lightning_bolt','ogre'], ai: 'aggressive', personality: 'commander' },
    { name: '黑骑士', act: 2, portrait: '🛡️', hp: 36, passive: 'armor_on_hit', deck: ['guardsman','stone_golem','shield_bearer','paladin_knight','war_hammer','flame_sword','healer','doom_blade','ogre','cultist'], ai: 'control', personality: 'guardian' },
    { name: '治疗德鲁伊', act: 2, portrait: '🌿', hp: 36, deck: ['healer','holy_light','circle_healing','guardian_of_kings','stone_golem','guardsman','armored_knight','shield_bearer','holy_nova','soul_purify'], ai: 'control', personality: 'guardian' },
    { name: '武器战狂', act: 1, portrait: '⚔️', hp: 34, deck: ['war_hammer','flame_sword','battle_axe','rusty_knife','orc_grunt','berserker','wolf','frostwolf_grunt','guardsman','lightning_bolt'], ai: 'aggressive', personality: 'frenzy' },
    { name: '鱼人潮行者', act: 2, portrait: '🐟', hp: 33, deck: ['murloc','murloc','scout','blood_imp','wolf','archer','charge_knight','tundra_rhino','fan_of_knives','lightning_bolt'], ai: 'aggressive', personality: 'swarm' },
    { name: '冰霜法师', act: 2, portrait: '❄️', hp: 34, deck: ['freeze_elem','water_elemental','blizzard','polymorph','arcane_missiles','fireball','arcane_intellect','spellblade','mana_wraith','card_drawer'], ai: 'spell', personality: 'reflect' },
    { name: '亡语牧师', act: 2, portrait: '💀', hp: 38, deck: ['blood_imp','summoner','cultist','undead_knight','loot_hoarder','sylvanas','mirror_entity','shield_bearer','assassinate','circle_healing'], ai: 'control', personality: 'vampiric' },
    { name: '快攻猎人', act: 1, portrait: '🏹', hp: 33, deck: ['wolf','murloc','tundra_rhino','charge_knight','blood_imp','berserker','windfury_harpy','storm_falcon','lightning_bolt','rusty_knife'], ai: 'aggressive', personality: 'commander' },
    { name: '火焰督军', act: 3, portrait: '🔥', hp: 40, deck: ['fireball','flamestrike','lightning_bolt','arcane_missiles','spellblade','freeze_elem','water_elemental','archmage','mana_wraith','pyroblast'], ai: 'spell', personality: 'frenzy' },
    { name: '机械哨兵', act: 3, portrait: '🤖', hp: 42, deck: ['war_golem','mithril_barrier','war_iron_golem','stone_golem','guardsman','shield_bearer','iron_bastion','berserker','war_hammer','boulderfist_ogre'], ai: 'control', personality: 'guardian' },
    { name: '龙裔猎手', act: 3, portrait: '🐉', hp: 45, deck: ['dragon','arcane_wyrm','pyroblast','spellblade','water_elemental','lightning_bolt','archmage','freeze_elem','card_drawer','flamestrike'], ai: 'control', personality: 'vampiric' },
    { name: '符文重甲兵', portrait: '🛡️', hp: 46, act: 3, deck: ['shield_bearer','stone_golem','guardsman','armored_knight','war_golem','iron_bastion','ancient_warrior','ogre','boulderfist_ogre','berserker'], ai: 'control', personality: 'guardian' },
    { name: '虚空猎犬', portrait: '🐺', hp: 44, act: 3, deck: ['wolf','blood_imp','berserker','charge_knight','tundra_rhino','windfury_harpy','ogre','war_hammer','lightning_bolt','storm_falcon'], ai: 'aggressive', personality: 'frenzy' },
    { name: '风暴巨人', portrait: '⛈️', hp: 48, act: 3, deck: ['freeze_elem','lightning_storm','blizzard','water_elemental','arcane_missiles','lightning_bolt','spellblade','fireball','consecration','flamestrike'], ai: 'spell', personality: 'frenzy' },
    { name: '暗影刺客', act: 3, portrait: '🥷', hp: 38, deck: ['stealth_knife','assassinate','fan_of_knives','berserker','war_hammer','doom_blade','undead_knight','cultist','archer','lightning_bolt'], ai: 'aggressive', personality: 'frenzy' },

  ],
  elite: [
    { name: '石拳巨魔', act: 1, portrait: '🧌', hp: 52, deck: ['ogre','war_golem','berserker','war_hammer','doom_blade','shield_bearer','stone_golem','giant','undead_knight','fireball',
], ai: 'aggressive', personality: 'frenzy' },
    { name: '龙裔术士', act: 2, portrait: '🐲', hp: 50, deck: ['dragon','pyroblast','flamestrike','mind_control','spellblade','freeze_elem','arcane_intellect','equality','water_elemental','fireball'], ai: 'spell', personality: 'reflect' },
    { name: '死亡领主', act: 2, portrait: '⚰️', hp: 55, deck: ['undead_knight','sylvanas','cultist','summoner','mirror_entity','assassinate','mind_control','shield_bearer','deathwing','loot_hoarder'], ai: 'control', personality: 'vampiric' },
    { name: '风暴召唤者', act: 1, portrait: '⛈️', hp: 48, deck: ['freeze_elem','lightning_storm','blizzard','water_elemental','arcane_missiles','lightning_bolt','spellblade','flamestrike','consecration','card_drawer'], ai: 'spell', personality: 'guardian' },
    { name: '火焰领主', act: 2, portrait: '🔥', hp: 58, deck: ['fireball','flamestrike','pyroblast','arcane_missiles','lightning_bolt','spellblade','mana_wraith','archmage','water_elemental','blizzard'], ai: 'spell', personality: 'frenzy' },
    { name: '钢铁守卫', act: 3, portrait: '🛡️', hp: 62, deck: ['shield_bearer','stone_golem','guardsman','armored_knight','guardian_king','iron_bastion','war_golem','ancient_warrior','ogre','boulderfist_ogre'], ai: 'control', personality: 'guardian' },
    { name: '虚空恐魔', act: 1, portrait: '👹', hp: 55, deck: ['blood_imp','cultist','undead_knight','death_stalker','sylvanas','deathwing','mind_control','berserker','ogre','doom_blade'], ai: 'aggressive', personality: 'vampiric' },
    { name: '符文巨像', act: 3, portrait: '🗿', hp: 66, deck: ['stone_golem','shield_bearer','guardsman','iron_bastion','guardian_king','ancient_warrior','boulderfist_ogre','war_golem','giant','undead_knight'], ai: 'control', personality: 'guardian' },
    { name: '虚空召唤者', act: 3, portrait: '🌀', hp: 58, deck: ['summoner','cultist','undead_knight','sylvanas','deathwing','loot_hoarder','mirror_entity','assassinate','mind_control','doom_blade'], ai: 'control', personality: 'vampiric' },
    { name: '虚空领主', act: 3, portrait: '👁️', hp: 65, deck: ['voidwalker','cultist','summoner','mirror_entity','undead_knight','assassinate','sylvanas','deathwing','mind_control','shadow_bolt'], ai: 'control', personality: 'vampiric' },
    { name: '元素领主', act: 3, portrait: '🌪️', hp: 60, deck: ['fire_elemental','water_elemental','freeze_elem','lightning_storm','blizzard','flamestrike','pyroblast','arcane_intellect','spellblade','fireball'], ai: 'spell', personality: 'frenzy' },

  ],
  boss: [
    { name: '森林之王·古树', portrait: '🌳', hp: 80, deck: ['stone_golem','war_golem','shield_bearer','giant','undead_knight','healer','paladin_knight','summoner','ogre','flamestrike','consecration','cultist','ragnaros','guardsman'], ai: 'control', isBoss: true, act: 1, rewardRelic: true, enrage: { summons: [{ name: '古树守卫', attack: 4, hp: 4, art: '🌳', taunt: true }] }, phases: [{ hpRatio: 0.35, onEnter: 'buff', skill: 'summon', every: 4 }] },
    { name: '暗影领主', portrait: '🦇', hp: 95, deck: ['sylvanas','mind_control','assassinate','undead_knight','cultist','summoner','mirror_entity','deathwing','loot_hoarder','flamestrike','blizzard','equality','doom_blade','ragnaros'], ai: 'control', isBoss: true, act: 2, rewardRelic: true, enrage: { buff: 3 }, phases: [{ hpRatio: 0.4, onEnter: 'clear_armor', skill: 'aoe', every: 3 }, { hpRatio: 0.2, onEnter: 'weaken', skill: 'aoe', every: 2 }] },
    { name: '裂境之主·虚空', portrait: '👁️', hp: 128, deck: ['ragnaros','deathwing','sylvanas','undead_knight','giant','dragon','pyroblast','mind_control','flamestrike','equality','assassinate','blizzard','doom_blade','water_elemental','faceless'], ai: 'boss', isBoss: true, act: 3, rewardRelic: true, enrage: { summons: [{ name: '虚空行者', attack: 5, hp: 5, art: '👁️' }], buff: 1 }, phases: [{ hpRatio: 0.4, onEnter: 'mana_burn', skill: 'summon', every: 2 }, { hpRatio: 0.2, onEnter: 'weaken', skill: 'summon', every: 2 }] },
    { name: '星界吞噬者', portrait: '🌌', hp: 155, deck: ['deathwing','ragnaros','sylvanas','pyroblast','mind_control','flamestrike','blizzard','equality','assassinate','doom_blade','giant','dragon','faceless','archmage','fireball'], ai: 'boss', isBoss: true, act: 4, rewardRelic: true, enrage: { summons: [{ name: '星界触须', attack: 6, hp: 6, art: '🌌' }], buff: 2 }, phases: [{ hpRatio: 0.4, onEnter: 'aoe', skill: 'heal', every: 3 }, { hpRatio: 0.2, onEnter: 'summon', skill: 'aoe', every: 2 }] },

  ]
};


// ===================== TUTORIAL (教学关) =====================
const TUTORIAL_ENEMIES = [
  { name: '训练木桩', portrait: '🪵', hp: 10, deck: ['wisp','wisp'], ai: 'control', personality: 'tutorial', tutorialMsg: '欢迎来到训练关！点击手牌中的卡牌即可打出。随从需要等到下一回合才能攻击，法术立即生效。' },
  { name: '训练傀儡', portrait: '🤖', hp: 16, deck: ['wisp','vampire_bat'], ai: 'control', personality: 'tutorial', tutorialMsg: '做得很好！左下角是你的英雄技能。合理分配法力，用随从顶住伤害、法术补足输出，就能击败它！' },
];
const TUTORIAL_DECK = ['wisp','wisp','guardsman','archer','arcane_missiles','fireball','holy_light','stone_golem'];

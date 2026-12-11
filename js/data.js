/* card-roguelike — data module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== GAME BALANCE CONFIG =====================
// Centralized tunable values. Edit here, not scattered across modules.
const GAME_CONFIG = {
  shop: {
    cardPrices: { common: 15, rare: 30, epic: 50, legendary: 80 },
    relicPriceBase: 40,
    relicPriceRange: 30,
    healCost: 20,
    discoverCost: 40,
    rerollBaseCost: 10,
    rerollIncrement: 5,
    removeCardCost: 60,
  },
  rest: {
    healPercent: 0.3,
  },
  battle: {
    maxMinions: 7,
    maxMana: 10,
    maxHandSize: 10,
    battleLogLimit: 60,
  },
  boss: {
    enrageHpThreshold: 0.5,
  },
};

// ===================== GAME DATA =====================
const CARD_POOL = [
  // --- Commons ---
  { id: 'wisp', name: '小精灵', cost: 1, type: 'minion', attack: 1, hp: 1, art: '🧚', text: '' , rarity: 'common'},
  { id: 'vampire_bat', name: '吸血蝙蝠', cost: 1, type: 'minion', attack: 1, hp: 2, art: '🦇', text: '吸血', lifesteal: true , rarity: 'common'},
  { id: 'guardsman', name: '侍从卫兵', cost: 1, type: 'minion', attack: 1, hp: 2, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'stone_golem', name: '石像鬼', cost: 2, type: 'minion', attack: 1, hp: 4, art: '🗿', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'blood_imp', name: '血色小鬼', cost: 1, type: 'minion', attack: 2, hp: 1, art: '😈', text: '亡语：对敌方英雄造成1点伤害', deathrattle: 'deal_face_1' , rarity: 'common'},
  { id: 'murloc', name: '鱼人战士', cost: 2, type: 'minion', attack: 2, hp: 2, art: '🐟', text: '', race: 'beast' , rarity: 'common'},
  { id: 'poison_snake', name: '剧毒蛇', cost: 2, type: 'minion', attack: 2, hp: 1, art: '🐍', text: '剧毒', poisonous: true, race: 'beast' , rarity: 'common'},
  { id: 'archer', name: '精灵弓手', cost: 2, type: 'minion', attack: 2, hp: 2, art: '🏹', text: '战吼：造成1点伤害', battlecry: 'deal_1' , rarity: 'common'},
  { id: 'healer', name: '圣光侍僧', cost: 2, type: 'minion', attack: 1, hp: 3, art: '✝️', text: '战吼：恢复3点生命', battlecry: 'heal_3' , rarity: 'common'},
  { id: 'wolf', name: '森林狼', cost: 2, type: 'minion', attack: 3, hp: 2, art: '🐺', text: '', race: 'beast' , rarity: 'common'},
  { id: 'shield_bearer', name: '持盾者', cost: 3, type: 'minion', attack: 0, hp: 6, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'orc_grunt', name: '兽人步兵', cost: 3, type: 'minion', attack: 3, hp: 3, art: '👹', text: '' , rarity: 'common'},
  { id: 'card_drawer', name: '秘法师', cost: 3, type: 'minion', attack: 2, hp: 2, art: '📜', text: '战吼：抽一张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'berserker', name: '狂战士', cost: 3, type: 'minion', attack: 4, hp: 2, art: '🪓', text: '' , rarity: 'common'},
  { id: 'freeze_elem', name: '冰霜元素', cost: 4, type: 'minion', attack: 3, hp: 5, art: '❄️', text: '战吼：冻结一个敌方随从', battlecry: 'freeze_enemy' , rarity: 'common'},
  { id: 'ogre', name: '食人魔', cost: 4, type: 'minion', attack: 4, hp: 4, art: '👺', text: '' , rarity: 'common'},
  { id: 'paladin_knight', name: '圣骑士', cost: 4, type: 'minion', attack: 3, hp: 4, art: '⚔️', text: '圣盾', divineShield: true , rarity: 'common'},
  { id: 'summoner', name: '召唤师', cost: 4, type: 'minion', attack: 2, hp: 3, art: '🔮', text: '亡语：召唤一个2/2随从', deathrattle: 'summon_2_2' , rarity: 'common'},
  { id: 'war_golem', name: '战争魔像', cost: 7, type: 'minion', attack: 7, hp: 7, art: '🗿', text: '' , rarity: 'common'},
  // Spells - Common
  { id: 'arcane_missiles', name: '奥术飞弹', cost: 2, type: 'spell', art: '✨', text: '随机对敌人造成3点伤害', effect: 'arcane_missiles' , rarity: 'common'},
  { id: 'holy_light', name: '圣光术', cost: 2, type: 'spell', art: '🌟', text: '恢复5点生命', effect: 'heal_5' , rarity: 'common'},
  { id: 'lightning_bolt', name: '闪电箭', cost: 2, type: 'spell', art: '⚡', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'arcane_intellect', name: '奥术智慧', cost: 3, type: 'spell', art: '📖', text: '抽两张牌', effect: 'draw_2' , rarity: 'common'},
  { id: 'fan_of_knives', name: '刀扇', cost: 3, type: 'spell', art: '🔪', text: '对所有敌方随从造成1点伤害，抽一张牌', effect: 'fan_of_knives' , rarity: 'common'},
  { id: 'fireball', name: '火球术', cost: 4, type: 'spell', art: '🔥', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'common'},
  { id: 'consecration', name: '奉献', cost: 4, type: 'spell', art: '☀️', text: '对所有敌方随从造成2点伤害', effect: 'consecration' , rarity: 'common'},
  { id: 'polymorph', name: '变形术', cost: 4, type: 'spell', art: '🐑', text: '将一个随从变为1/1', effect: 'polymorph' , rarity: 'common'},
  { id: 'blizzard', name: '暴风雪', cost: 6, type: 'spell', art: '🌨️', text: '对所有敌方随从造成2点伤害并冻结', effect: 'blizzard' , rarity: 'common'},
  // Weapons
  { id: 'rusty_knife', name: '锈刃', cost: 1, type: 'weapon', attack: 1, durability: 3, art: '🗡️', text: '' , rarity: 'common'},
  { id: 'war_hammer', name: '战锤', cost: 3, type: 'weapon', attack: 3, durability: 2, art: '🔨', text: '' , rarity: 'common'},
  { id: 'flame_sword', name: '烈焰之剑', cost: 4, type: 'weapon', attack: 3, durability: 2, art: '⚔️', text: '战吼：造成1点伤害', battlecry: 'deal_1_face' , rarity: 'common'},
  // --- Rares ---
  { id: 'charge_knight', name: '冲锋骑士', cost: 3, type: 'minion', attack: 3, hp: 2, art: '🐴', text: '冲锋', charge: true , rarity: 'rare'},
  { id: 'windfury_harpy', name: '风怒鹰身人', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🦅', text: '风怒（可攻击两次）', windfury: true , rarity: 'rare'},
  { id: 'cultist', name: '邪教徒', cost: 3, type: 'minion', attack: 2, hp: 2, art: '🪬', text: '亡语：使一个友方随从+2/+2', deathrattle: 'buff_friendly_2_2' , rarity: 'rare'},
  { id: 'spellblade', name: '法术之刃', cost: 2, type: 'minion', attack: 1, hp: 3, art: '🌀', text: '法术伤害+1', spellDamage: 1 , rarity: 'rare'},
  { id: 'overload_lightning', name: '超载闪电', cost: 2, type: 'spell', art: '⚡', text: '造成3点伤害，过载1', effect: 'deal_3_face', overload: 1 , rarity: 'rare'},
  { id: 'overload_missiles', name: '过载飞弹', cost: 1, type: 'spell', art: '✨', text: '随机对敌人造成3点伤害，过载1', effect: 'arcane_missiles', overload: 1 , rarity: 'rare'},
  { id: 'overload_wolf', name: '过载狼骑', cost: 3, type: 'minion', attack: 4, hp: 3, art: '🐺', text: '过载1', overload: 1, race: 'beast' , rarity: 'rare'},
  { id: 'vampire_lord', name: '吸血鬼领主', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🧛', text: '吸血', lifesteal: true , rarity: 'rare'},
  { id: 'mirror_entity', name: '镜像实体', cost: 1, type: 'minion', attack: 0, hp: 2, art: '🪞', text: '嘲讽·亡语：召唤一个0/2嘲讽', taunt: true, deathrattle: 'summon_0_2_taunt' , rarity: 'rare'},
  { id: 'plague_toad', name: '瘟疫蟾蜍', cost: 3, type: 'minion', attack: 2, hp: 3, art: '🐸', text: '剧毒', poisonous: true, race: 'beast' , rarity: 'rare'},
  // Rare Spells
  { id: 'flamestrike', name: '烈焰风暴', cost: 5, type: 'spell', art: '🌋', text: '对所有敌方随从造成4点伤害', effect: 'flamestrike' , rarity: 'rare'},
  { id: 'assassinate', name: '刺杀', cost: 5, type: 'spell', art: '🗡️', text: '消灭一个敌方随从', effect: 'assassinate' , rarity: 'rare'},
  { id: 'circle_healing', name: '群体治疗', cost: 4, type: 'spell', art: '💫', text: '恢复所有友方随从2点生命，英雄恢复4点', effect: 'mass_heal' , rarity: 'rare'},
  { id: 'lightning_storm', name: '闪电风暴', cost: 4, type: 'spell', art: '⛈️', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  // Rare Weapons
  { id: 'doom_blade', name: '末日之刃', cost: 5, type: 'weapon', attack: 5, durability: 2, art: '🌑', text: '亡语：对敌方英雄造成3点伤害' , rarity: 'rare'},
  // --- Epics ---
  { id: 'water_elemental', name: '水元素', cost: 4, type: 'minion', attack: 3, hp: 6, art: '💧', text: '冻结被此随从伤害的角色', freezeOnHit: true , rarity: 'epic'},
  { id: 'death_stalker', name: '死亡猎手', cost: 4, type: 'minion', attack: 4, hp: 2, art: '☠️', text: '剧毒', poisonous: true , rarity: 'epic'},
  { id: 'giant', name: '山地巨人', cost: 6, type: 'minion', attack: 7, hp: 7, art: '🦣', text: '战吼：对所有敌人造成2点伤害', battlecry: 'deal_2_all', rarity: 'epic'},
  { id: 'dragon', name: '暮光龙', cost: 5, type: 'minion', attack: 5, hp: 5, art: '🐉', text: '战吼：若手牌有龙牌则获得+1/+1', battlecry: 'dragon_buff' , rarity: 'epic'},
  { id: 'undead_knight', name: '亡灵骑士', cost: 5, type: 'minion', attack: 4, hp: 4, art: '💀', text: '亡语：召唤一个4/4亡灵', deathrattle: 'summon_4_4' , rarity: 'epic'},
  // Epic Spells
  { id: 'pyroblast', name: '炎爆术', cost: 8, type: 'spell', art: '☄️', text: '造成10点伤害', effect: 'deal_10_face' , rarity: 'epic'},
  { id: 'mind_control', name: '精神控制', cost: 6, type: 'spell', art: '🧠', text: '获得一个敌方随从的控制权', effect: 'mind_control' , rarity: 'epic'},
  { id: 'equality', name: '生而平等', cost: 3, type: 'spell', art: '⚖️', text: '将所有随从的生命值变为1', effect: 'equality' , rarity: 'epic'},
  // --- Legendaries ---
  { id: 'ragnaros', name: '炎魔之王', cost: 8, type: 'minion', attack: 8, hp: 8, art: '🔥', artImg: 'assets/card-ragnaros.jpg', text: '冲锋·回合结束时对随机敌人造成8点伤害', charge: true, endTurn: 'rag_damage' , rarity: 'legendary'},
  { id: 'sylvanas', name: '黑暗女王', cost: 5, type: 'minion', attack: 5, hp: 4, art: '👸', artImg: 'assets/card-sylvanas.jpg', text: '亡语：获得一个敌方随从的控制权', deathrattle: 'mind_control_random' , rarity: 'legendary'},
  { id: 'deathwing', name: '死亡之翼', cost: 10, type: 'minion', attack: 12, hp: 12, art: '🐲', artImg: 'assets/card-deathwing.jpg', text: '战吼：消灭所有其他随从，弃掉手牌', battlecry: 'deathwing' , rarity: 'legendary'},
  { id: 'loot_hoarder', name: '藏宝地精', cost: 2, type: 'minion', attack: 2, hp: 1, art: '💰', text: '亡语：抽一张牌', deathrattle: 'draw_1_owner' , rarity: 'common'},
  { id: 'faceless', name: '无面操纵者', cost: 6, type: 'minion', attack: 5, hp: 5, art: '🎭', text: '战吼：变成一个友方随从的复制', battlecry: 'faceless_copy' , rarity: 'legendary'},
  // --- Class Legendaries ---
  { id: 'arcane_wyrm', name: '奥术巨龙', cost: 7, type: 'minion', attack: 7, hp: 7, art: '🐉', artImg: 'assets/card-arcane-wyrm.jpg', text: '战吼：对所有敌方随从造成3点伤害', battlecry: 'deal_3_all' , rarity: 'legendary'},
  { id: 'iron_bastion', name: '钢铁堡垒', cost: 6, type: 'minion', attack: 6, hp: 8, art: '🏰', artImg: 'assets/card-iron-bastion.jpg', text: '嘲讽·战吼：获得5点护甲', taunt: true, battlecry: 'gain_armor_5' , rarity: 'legendary'},
  { id: 'storm_falcon', name: '风暴猎鹰', cost: 5, type: 'minion', attack: 5, hp: 3, art: '🦅', artImg: 'assets/card-storm-falcon.jpg', text: '冲锋·风怒', charge: true, windfury: true , rarity: 'legendary'},
  { id: 'lightbringer', name: '光明使者', cost: 7, type: 'minion', attack: 7, hp: 7, art: '🕊️', text: '战吼：使所有友方随从+2/+2', battlecry: 'buff_all_2_2' , rarity: 'legendary'},
  // --- Priest ---
  { id: 'holy_smite', name: '圣光惩击', cost: 2, type: 'spell', art: '✨', text: '对任意目标造成3点伤害', effect: 'smite' , rarity: 'common'},
  { id: 'power_word_shield', name: '真言术·盾', cost: 1, type: 'spell', art: '🛡️', text: '使一个友方随从+2/+2，抽一张牌', effect: 'pw_shield' , rarity: 'common'},
  { id: 'northshire', name: '北郡牧师', cost: 1, type: 'minion', attack: 1, hp: 2, art: '⛪', text: '战吼：抽一张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'soul_purify', name: '灵魂净化', cost: 3, type: 'spell', art: '🌑', text: '对所有敌方随从造成2点伤害', effect: 'consecration' , rarity: 'common'},
  { id: 'holy_nova', name: '神圣新星', cost: 4, type: 'spell', art: '🌟', text: '对所有敌人造成2点伤害，恢复所有友方角色2点生命', effect: 'holy_nova' , rarity: 'common'},
  { id: 'holy_fire', name: '神圣之火', cost: 5, type: 'spell', art: '🔥', text: '对任意目标造成5点伤害，恢复你5点生命', effect: 'holy_fire' , rarity: 'common'},
  { id: 'light_pope', name: '光明大祭司', cost: 7, type: 'minion', attack: 7, hp: 8, art: '🕯️', text: '战吼：恢复6点生命', battlecry: 'heal_6' , rarity: 'common'},
  // --- New Cards (Balance Expansion) ---
  { id: 'scout', name: '斥候', cost: 1, type: 'minion', attack: 1, hp: 1, art: '🔭', text: '战吼：抽一张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'torch_bearer', name: '持炬者', cost: 2, type: 'minion', attack: 2, hp: 3, art: '🔥', text: '战吼：造成1点伤害', battlecry: 'deal_1' , rarity: 'common'},
  { id: 'voodoo_doctor', name: '巫医', cost: 2, type: 'minion', attack: 2, hp: 2, art: '🪬', text: '战吼：恢复3点生命', battlecry: 'heal_3' , rarity: 'common'},
  { id: 'mana_wraith', name: '法力怨灵', cost: 2, type: 'minion', attack: 2, hp: 2, art: '👻', text: '法术伤害+1', spellDamage: 1 , rarity: 'common'},
  { id: 'armored_knight', name: '重甲骑士', cost: 3, type: 'minion', attack: 2, hp: 4, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'battle_axe', name: '战斧', cost: 2, type: 'weapon', attack: 2, durability: 2, art: '🪓', text: '' , rarity: 'common'},
  { id: 'magic_missile', name: '魔法飞弹', cost: 1, type: 'spell', art: '✨', text: '造成1点伤害', effect: 'deal_1' , rarity: 'common'},
  { id: 'boulderfist_ogre', name: '石拳食人魔', cost: 5, type: 'minion', attack: 6, hp: 7, art: '👹', text: '' , rarity: 'rare'},
  { id: 'spellbreaker', name: '战斗法师', cost: 4, type: 'minion', attack: 4, hp: 3, art: '🔮', text: '战吼：造成1点伤害', battlecry: 'deal_1' , rarity: 'rare'},
  { id: 'argent_commander', name: '银色指挥官', cost: 5, type: 'minion', attack: 4, hp: 3, art: '⚔️', text: '冲锋·圣盾', charge: true, divineShield: true , rarity: 'rare'},
  { id: 'guardian_king', name: '守卫之王', cost: 6, type: 'minion', attack: 4, hp: 8, art: '👑', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'ancient_warrior', name: '远古战士', cost: 7, type: 'minion', attack: 7, hp: 8, art: '🗿', text: '嘲讽·战吼：获得5点护甲', taunt: true, battlecry: 'gain_armor_5', rarity: 'epic'},
  { id: 'archmage', name: '大法师', cost: 6, type: 'minion', attack: 4, hp: 7, art: '🧙', text: '法术伤害+2', spellDamage: 2 , rarity: 'rare'},
  // Class-specific
  { id: 'frostwolf_grunt', name: '霜狼步兵', cost: 3, type: 'minion', attack: 3, hp: 4, art: '🐺', text: '战吼：获得3点护甲', battlecry: 'gain_armor_3' , rarity: 'common'},
  { id: 'guardian_of_kings', name: '王者守卫', cost: 5, type: 'minion', attack: 5, hp: 5, art: '🛡️', text: '战吼：恢复4点生命', battlecry: 'heal_4' , rarity: 'rare'},
  { id: 'tundra_rhino', name: '苔原犀牛', cost: 4, type: 'minion', attack: 4, hp: 3, art: '🦏', text: '冲锋', charge: true, race: 'beast' , rarity: 'rare'},
  // --- New Power Cards (Engine & Finisher Expansion) ---
  // 构筑引擎：法术流
  { id: 'arcane_scholar', name: '奥秘学者', cost: 3, type: 'minion', attack: 2, hp: 4, art: '📖', text: '法术伤害+1，战吼：你手牌中所有法术牌费用-1', spellDamage: 1, battlecry: 'reduce_hand_spells' , rarity: 'common'},
  { id: 'mana_surge', name: '法力奔涌', cost: 4, type: 'spell', art: '🌀', text: '抽3张牌', effect: 'draw_3' , rarity: 'rare'},
  { id: 'spell_mastery', name: '法术精通', cost: 5, type: 'spell', art: '🧙', text: '对所有敌方随从造成5点伤害', effect: 'flamestrike' , rarity: 'rare'},
  // 构筑引擎：野兽流
  { id: 'beast_king', name: '百兽之王', cost: 5, type: 'minion', attack: 4, hp: 6, art: '🦁', text: '战吼：你每有一个野兽随从，抽一张牌', battlecry: 'draw_for_beasts', race: 'beast' , rarity: 'rare'},
  { id: 'hun_pack_alpha', name: '狼群首领·猎', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🐺', text: '战吼：使所有友方野兽+1/+1', battlecry: 'buff_beasts_1_1', race: 'beast' , rarity: 'common'},
  // 构筑引擎：护甲流
  { id: 'mithril_barrier', name: '秘银屏障', cost: 3, type: 'minion', attack: 0, hp: 6, art: '🛡️', text: '嘲讽·战吼：获得3点护甲', taunt: true, battlecry: 'gain_armor_3' , rarity: 'common'},
  { id: 'armor_smith', name: '护甲铁匠', cost: 2, type: 'minion', attack: 2, hp: 3, art: '🔨', text: '嘲讽·战吼：获得2点护甲', taunt: true, battlecry: 'gain_armor_2' , rarity: 'common'},
  // 构筑引擎：随从增益
  { id: 'inspiring_leader', name: '鼓舞统帅', cost: 4, type: 'minion', attack: 3, hp: 5, art: '🎖️', text: '战吼：使所有友方随从+1/+1', battlecry: 'buff_all_1_1' , rarity: 'rare'},
  // 高费终结卡
  { id: 'abyss_lord', name: '深渊领主', cost: 8, type: 'minion', attack: 8, hp: 8, art: '👹', text: '战吼：对所有敌人造成3点伤害', battlecry: 'deal_3_all_incl_hero' , rarity: 'epic'},
  { id: 'titan_earthguard', name: '泰坦·大地守护者', cost: 9, type: 'minion', attack: 9, hp: 9, art: '🗻', text: '嘲讽·战吼：获得9点护甲', taunt: true, battlecry: 'gain_armor_9' , rarity: 'epic'},

  // =============== 中立新卡（15张） ===============
  { id: 'neutral_kobold', name: '地精盗贼', cost: 1, type: 'minion', attack: 1, hp: 3, art: '💰', text: '' , rarity: 'common'},
  { id: 'neutral_guard', name: '铁壁卫兵', cost: 2, type: 'minion', attack: 1, hp: 5, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'neutral_rogue_knife', name: '淬毒匕首', cost: 1, type: 'weapon', attack: 1, durability: 2, art: '🗡️', text: '' , rarity: 'common'},
  { id: 'neutral_spell_2', name: '奥术震荡', cost: 2, type: 'spell', art: '💥', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'neutral_minion_3', name: '森林巨熊', cost: 3, type: 'minion', attack: 4, hp: 4, art: '🐻', text: '', race: 'beast' , rarity: 'common'},
  { id: 'neutral_minion_4', name: '岩甲守卫', cost: 4, type: 'minion', attack: 3, hp: 7, art: '🪨', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'neutral_minion_5', name: '战场老兵', cost: 5, type: 'minion', attack: 5, hp: 6, art: '🎖️', text: '战吼：使所有友方随从+1/+1', battlecry: 'buff_all_1_1' , rarity: 'rare'},
  { id: 'neutral_spell_6', name: '战争怒吼', cost: 3, type: 'spell', art: '📣', text: '使所有友方随从+3/+3', effect: 'buff_all_3_3' , rarity: 'rare'},
  { id: 'neutral_minion_7', name: '秘银巨像', cost: 6, type: 'minion', attack: 6, hp: 8, art: '🗿', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'neutral_spell_8', name: '烈焰风暴·改', cost: 7, type: 'spell', art: '🌋', text: '对所有敌人造成4点伤害', effect: 'deal_4_all' , rarity: 'epic'},
  { id: 'neutral_minion_9', name: '混沌领主', cost: 7, type: 'minion', attack: 8, hp: 7, art: '👹', text: '战吼：对所有敌方随从造成3点伤害', battlecry: 'deal_3_all' , rarity: 'epic'},
  { id: 'neutral_minion_10', name: '虚空观察者', cost: 4, type: 'minion', attack: 2, hp: 6, art: '👁️', text: '亡语：抽2张牌', deathrattle: 'draw_2_owner' , rarity: 'rare'},
  { id: 'neutral_spell_11', name: '时间扭曲', cost: 5, type: 'spell', art: '⏳', text: '获得2个法力水晶', effect: 'gain_mana_2' , rarity: 'rare'},
  { id: 'neutral_minion_12', name: '深渊触须', cost: 5, type: 'minion', attack: 3, hp: 7, art: '🦑', text: '亡语：召唤一个3/3召唤物', deathrattle: 'summon_3_3' , rarity: 'rare'},
  { id: 'neutral_minion_13', name: '黄金战士', cost: 4, type: 'minion', attack: 5, hp: 4, art: '🛡️', text: '战吼：获得2点护甲', battlecry: 'gain_armor_2' , rarity: 'rare'},

  // =============== 检索·牌库机制（7张） ===============
  { id: 'tutor_minion_1', name: '学徒引路', cost: 1, type: 'spell', art: '🧭', text: '检索：从牌库抽1张随从牌到手中', effect: 'tutor_minion' , rarity: 'common'},
  { id: 'tutor_spell_1', name: '智慧咏唱', cost: 1, type: 'spell', art: '📜', text: '检索：从牌库抽1张法术牌到手中', effect: 'tutor_spell' , rarity: 'common'},
  { id: 'tutor_low_2', name: '战术推演', cost: 2, type: 'spell', art: '🧠', text: '检索：从牌库抽1张费用2点或更低的牌', effect: 'tutor_cost_le2' , rarity: 'common'},
  { id: 'tutor_weapon_2', name: '军备库', cost: 2, type: 'spell', art: '⚔️', text: '检索：从牌库抽1张武器牌到手中', effect: 'tutor_weapon' , rarity: 'common'},
  { id: 'tutor_beast_2', name: '兽群呼唤', cost: 2, type: 'spell', art: '🐺', text: '检索：从牌库抽1张野兽牌到手中', effect: 'tutor_race_beast' , rarity: 'common'},
  { id: 'tutor_rare_3', name: '命运启示', cost: 3, type: 'spell', art: '🔮', text: '检索：从牌库抽2张稀有或更高稀有度的牌', effect: 'tutor_rare_plus_2' , rarity: 'common'},
  { id: 'tutor_spell_2', name: '深谋远虑', cost: 3, type: 'spell', art: '📚', text: '检索：从牌库抽2张法术牌到手中', effect: 'tutor_spell_2' , rarity: 'common'},

  // =============== 法师新卡（15张） ===============
  { id: 'mage_spark', name: '奥术火花', cost: 1, type: 'spell', art: '✨', text: '造成5点伤害，抽1张牌', effect: 'deal_5_draw_1' , rarity: 'rare'},
  { id: 'mage_apprentice', name: '法术学徒', cost: 2, type: 'minion', attack: 3, hp: 2, art: '🧙', text: '法术伤害+1', spellDamage: 1 , rarity: 'common'},
  { id: 'mage_frost_bolt', name: '冰霜箭', cost: 2, type: 'spell', art: '❄️', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'mage_flame_walker', name: '火焰行者', cost: 3, type: 'minion', attack: 3, hp: 4, art: '🔥', text: '战吼：对所有敌方随从造成3点伤害', battlecry: 'deal_3_all' , rarity: 'common'},
  { id: 'mage_mana_bind', name: '法力束缚', cost: 3, type: 'spell', art: '🔗', text: '获得4点护甲，抽1张牌', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'mage_arcane_explosion', name: '奥术爆炸', cost: 2, type: 'spell', art: '💫', text: '对所有敌方随从造成2点伤害', effect: 'consecration' , rarity: 'common'},
  { id: 'mage_fireball_2', name: '强化火球', cost: 4, type: 'spell', art: '🔥', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'epic'},
  { id: 'mage_crystal_guard', name: '水晶守卫', cost: 4, type: 'minion', attack: 3, hp: 6, art: '💎', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'mage_archmage_2', name: '大法师安东尼', cost: 7, type: 'minion', attack: 5, hp: 7, art: '🧙', text: '法术伤害+2', spellDamage: 2 , rarity: 'epic'},
  { id: 'mage_firestorm', name: '火焰风暴', cost: 6, type: 'spell', art: '🔥', text: '对所有敌人造成4点伤害', effect: 'deal_4_all' , rarity: 'epic'},
  { id: 'mage_sorcerer', name: '法术学家', cost: 5, type: 'minion', attack: 4, hp: 5, art: '📖', text: '战吼：抽1张牌', battlecry: 'draw_1' , rarity: 'rare'},
  { id: 'mage_frost_giant', name: '冰霜巨人', cost: 6, type: 'minion', attack: 7, hp: 7, art: '🧊', text: '' , rarity: 'rare'},
  { id: 'mage_scorch', name: '灼烧', cost: 1, type: 'spell', art: '🔥', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'mage_mana_wyrm', name: '法力浮龙', cost: 2, type: 'minion', attack: 1, hp: 3, art: '🐉', text: '法术伤害+1', spellDamage: 1 , rarity: 'common'},
  { id: 'mage_time_warp', name: '时空穿梭', cost: 7, type: 'spell', art: '⏳', text: '抽3张牌，并获得1个额外回合', effect: 'time_warp' , rarity: 'epic'},

  // =============== 战士新卡（15张） ===============
  { id: 'war_pierce', name: '破甲', cost: 1, type: 'spell', art: '🗡️', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'war_armor_up', name: '装甲强化', cost: 1, type: 'spell', art: '🛡️', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'war_shield_maiden', name: '盾卫女郎', cost: 2, type: 'minion', attack: 2, hp: 4, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'war_cleave', name: '顺劈斩', cost: 2, type: 'spell', art: '⚔️', text: '对所有敌方随从造成2点伤害', effect: 'consecration' , rarity: 'common'},
  { id: 'war_iron_skin', name: '钢铁皮肤', cost: 3, type: 'spell', art: '🛡️', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'war_berserker_2', name: '狂暴战士', cost: 4, type: 'minion', attack: 5, hp: 4, art: '🪓', text: '' , rarity: 'rare'},
  { id: 'war_shield_bash', name: '盾牌猛击', cost: 3, type: 'spell', art: '🛡️', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'war_ironbark', name: '铁皮橡树', cost: 5, type: 'minion', attack: 4, hp: 8, art: '🌳', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'war_battle_cry', name: '战吼强化', cost: 3, type: 'spell', art: '📣', text: '使所有友方随从+3/+3', effect: 'buff_all_3_3' , rarity: 'rare'},
  { id: 'war_axe_2', name: '战斧·精良', cost: 4, type: 'weapon', attack: 4, durability: 2, art: '🪓', text: '' , rarity: 'rare'},
  { id: 'war_legion', name: '军团指挥官', cost: 6, type: 'minion', attack: 5, hp: 7, art: '🎖️', text: '战吼：使所有友方随从+1/+1', battlecry: 'buff_all_1_1' , rarity: 'rare'},
  { id: 'war_iron_golem', name: '钢铁魔像', cost: 7, type: 'minion', attack: 8, hp: 8, art: '🗿', text: '嘲讽·战吼：获得5点护甲', taunt: true , battlecry: 'gain_armor_5', rarity: 'epic'},
  { id: 'war_rage_charge', name: '愤怒冲锋', cost: 3, type: 'minion', attack: 4, hp: 3, art: '⚡', text: '冲锋', charge: true , rarity: 'common'},
  { id: 'war_armored_soldier', name: '重装士兵', cost: 3, type: 'minion', attack: 2, hp: 6, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'war_colossus', name: '战争巨像', cost: 8, type: 'minion', attack: 9, hp: 9, art: '🗿', text: '嘲讽·战吼：获得9点护甲', taunt: true, battlecry: 'gain_armor_9' , rarity: 'epic'},

  // =============== 猎人新卡（15张） ===============
  { id: 'hun_steady', name: '稳固射击', cost: 1, type: 'spell', art: '🏹', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'hun_trap', name: '爆炸陷阱', cost: 2, type: 'spell', art: '💥', text: '对所有敌方随从造成2点伤害', effect: 'consecration' , rarity: 'common'},
  { id: 'hun_dog', name: '猎犬', cost: 2, type: 'minion', attack: 3, hp: 2, art: '🐕', text: '', race: 'beast' , rarity: 'common'},
  { id: 'hun_marksman', name: '神射手', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🎯', text: '战吼：造成2点伤害', battlecry: 'deal_2' , rarity: 'common'},
  { id: 'hun_beast_call', name: '兽群呼唤', cost: 4, type: 'spell', art: '🐺', text: '召唤两个3/3召唤物', effect: 'summon_two_3_3' , rarity: 'rare'},
  { id: 'hun_wolf_pack', name: '狼群突袭', cost: 3, type: 'spell', art: '🐺', text: '使所有友方野兽+2/+2', effect: 'buff_beasts_2_2' , rarity: 'common'},
  { id: 'hun_hawk', name: '猎鹰', cost: 3, type: 'minion', attack: 3, hp: 2, art: '🦅', text: '冲锋', charge: true, race: 'beast' , rarity: 'common'},
  { id: 'hun_master', name: '驯兽大师', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🐺', text: '战吼：使所有友方野兽+1/+1', battlecry: 'buff_beasts_1_1', race: 'beast' , rarity: 'rare'},
  { id: 'hun_crossbow', name: '重型弩', cost: 3, type: 'weapon', attack: 3, durability: 2, art: '🏹', text: '' , rarity: 'common'},
  { id: 'hun_beast_king_2', name: '兽王', cost: 7, type: 'minion', attack: 6, hp: 7, art: '🦁', text: '战吼：使所有友方野兽+2/+2', battlecry: 'buff_beasts_2_2', race: 'beast' , rarity: 'epic'},
  { id: 'hun_multi_shot', name: '多重射击', cost: 3, type: 'spell', art: '🏹', text: '对所有敌人造成3点伤害', effect: 'deal_3_all' , rarity: 'common'},
  { id: 'hun_tiger', name: '猛虎', cost: 5, type: 'minion', attack: 5, hp: 5, art: '🐯', text: '冲锋', charge: true, race: 'beast' , rarity: 'rare'},
  { id: 'hun_scout_2', name: '侦察兵', cost: 1, type: 'minion', attack: 1, hp: 2, art: '🔭', text: '战吼：抽1张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'hun_eagle_horn', name: '猎鹰之角', cost: 2, type: 'weapon', attack: 2, durability: 3, art: '🎺', text: '' , rarity: 'common'},
  { id: 'hun_mammoth', name: '猛犸', cost: 8, type: 'minion', attack: 8, hp: 8, art: '🦣', text: '嘲讽·战吼：召唤一个3/3', taunt: true, battlecry: 'summon_3_3', race: 'beast' , rarity: 'epic'},

  // =============== 圣骑士新卡（15张） ===============
  { id: 'pal_blessing', name: '祝福术', cost: 1, type: 'spell', art: '✨', text: '使一个友方随从+2/+2', effect: 'pw_shield' , rarity: 'common'},
  { id: 'pal_squire', name: '新兵', cost: 1, type: 'minion', attack: 1, hp: 2, art: '🛡️', text: '圣盾', divineShield: true , rarity: 'common'},
  { id: 'pal_divine_shield', name: '圣盾术', cost: 2, type: 'spell', art: '🛡️', text: '使一个友方随从+2/+2', effect: 'pw_shield' , rarity: 'common'},
  { id: 'pal_knight_2', name: '圣殿骑士', cost: 3, type: 'minion', attack: 3, hp: 4, art: '⚔️', text: '圣盾', divineShield: true , rarity: 'common'},
  { id: 'pal_heal_prayer', name: '治疗祷告', cost: 2, type: 'spell', art: '🙏', text: '恢复8点生命', effect: 'heal_8' , rarity: 'rare'},
  { id: 'pal_consecration_2', name: '神圣奉献', cost: 4, type: 'spell', art: '☀️', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  { id: 'pal_sword', name: '正义之剑', cost: 3, type: 'weapon', attack: 3, durability: 2, art: '⚔️', text: '战吼：使所有友方随从+1/+1', battlecry: 'buff_all_1_1' , rarity: 'common'},
  { id: 'pal_aurora', name: '晨光骑士', cost: 5, type: 'minion', attack: 4, hp: 6, art: '🌟', text: '圣盾', divineShield: true , rarity: 'rare'},
  { id: 'pal_sun_guard', name: '太阳守卫', cost: 6, type: 'minion', attack: 5, hp: 8, art: '☀️', text: '嘲讽·圣盾', taunt: true, divineShield: true , rarity: 'rare'},
  { id: 'pal_tirion', name: '提里奥·弗丁', cost: 8, type: 'minion', attack: 6, hp: 6, art: '👑', text: '嘲讽·圣盾·亡语：召唤一个4/4', taunt: true, divineShield: true, deathrattle: 'summon_4_4' , rarity: 'epic'},
  { id: 'pal_bless_army', name: '全军祝福', cost: 5, type: 'spell', art: '✨', text: '使所有友方随从+3/+3', effect: 'buff_all_3_3' , rarity: 'epic'},
  { id: 'pal_shieldbearer_2', name: '盾卫者', cost: 2, type: 'minion', attack: 0, hp: 7, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'common'},
  { id: 'pal_hammer_wrath', name: '愤怒之锤', cost: 4, type: 'spell', art: '🔨', text: '造成5点伤害，抽1张牌', effect: 'deal_5_draw_1' , rarity: 'rare'},
  { id: 'pal_champion', name: '圣光冠军', cost: 7, type: 'minion', attack: 6, hp: 7, art: '⚔️', text: '战吼：使所有友方随从+2/+2', battlecry: 'buff_all_2_2' , rarity: 'epic'},
  { id: 'pal_guardian_2', name: '守护天使', cost: 4, type: 'minion', attack: 3, hp: 5, art: '👼', text: '战吼：恢复4点生命', battlecry: 'heal_4' , rarity: 'rare'},

  // =============== 牧师新卡（15张） ===============
  { id: 'pri_smite_2', name: '圣光惩击', cost: 1, type: 'spell', art: '✨', text: '造成3点伤害', effect: 'smite' , rarity: 'common'},
  { id: 'pri_heal_2', name: '治疗术', cost: 1, type: 'spell', art: '💚', text: '恢复5点生命', effect: 'heal_5' , rarity: 'common'},
  { id: 'pri_shadow_word', name: '暗言术·痛', cost: 3, type: 'spell', art: '🌑', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'pri_cleric', name: '暗影牧师', cost: 3, type: 'minion', attack: 3, hp: 4, art: '🌑', text: '吸血', lifesteal: true , rarity: 'common'},
  { id: 'pri_light_well', name: '光明之泉', cost: 2, type: 'minion', attack: 0, hp: 5, art: '⛲', text: '回合结束时恢复2点生命' , rarity: 'common'},
  { id: 'pri_mass_heal_2', name: '群体治疗·强', cost: 5, type: 'spell', art: '💫', text: '恢复所有友方角色5点生命', effect: 'mass_heal' , rarity: 'rare'},
  { id: 'pri_holy_nova_2', name: '神圣新星·强', cost: 5, type: 'spell', art: '🌟', text: '对所有敌人造成3点伤害，治疗友军', effect: 'holy_nova' , rarity: 'rare'},
  { id: 'pri_guardian', name: '守护牧师', cost: 4, type: 'minion', attack: 3, hp: 6, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'pri_resurrect', name: '复活术', cost: 2, type: 'spell', art: '💀', text: '召唤两个3/3召唤物', effect: 'summon_two_3_3' , rarity: 'rare'},
  { id: 'pri_shadow_master', name: '暗影大师', cost: 6, type: 'minion', attack: 5, hp: 6, art: '🌑', text: '吸血·法术伤害+1', lifesteal: true, spellDamage: 1 , rarity: 'rare'},
  { id: 'pri_divine', name: '神圣化身', cost: 7, type: 'minion', attack: 7, hp: 7, art: '👼', text: '圣盾·战吼：恢复6点生命', divineShield: true, battlecry: 'heal_6' , rarity: 'epic'},
  { id: 'pri_holy_fire_2', name: '神圣之火·强', cost: 6, type: 'spell', art: '🔥', text: '造成6点伤害，恢复6点生命', effect: 'holy_fire' , rarity: 'rare'},
  { id: 'pri_psychic', name: '心灵视界', cost: 2, type: 'spell', art: '🧠', text: '抽2张牌', effect: 'draw_2' , rarity: 'common'},
  { id: 'pri_guardian_angel', name: '守护天使长', cost: 8, type: 'minion', attack: 6, hp: 9, art: '👼', text: '嘲讽·战吼：恢复6点生命', taunt: true, battlecry: 'heal_6' , rarity: 'epic'},
  { id: 'pri_mind_blast', name: '心灵震爆', cost: 4, type: 'spell', art: '🧠', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'rare'},

  // =============== 术士新卡（15张） ===============
  { id: 'war_drain', name: '生命汲取', cost: 2, type: 'spell', art: '🩸', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'war_imp', name: '恶魔小鬼', cost: 1, type: 'minion', attack: 1, hp: 2, art: '😈', text: '' , rarity: 'common'},
  { id: 'war_demon', name: '恶魔猎手', cost: 3, type: 'minion', attack: 4, hp: 3, art: '👹', text: '冲锋', charge: true , rarity: 'common'},
  { id: 'war_hellfire', name: '地狱烈焰', cost: 4, type: 'spell', art: '🔥', text: '对所有角色造成4点伤害', effect: 'deal_4_all' , rarity: 'rare'},
  { id: 'war_drain_life', name: '吸取生命', cost: 3, type: 'spell', art: '🩸', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'war_imp_king', name: '小鬼之王', cost: 5, type: 'minion', attack: 5, hp: 5, art: '😈', text: '亡语：召唤两个1/1冲锋', deathrattle: 'summon_1_1_charge' , rarity: 'rare'},
  { id: 'war_corruption', name: '腐蚀', cost: 2, type: 'spell', art: '🟣', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'war_shadow_bolt_2', name: '暗影箭·改', cost: 3, type: 'spell', art: '🌑', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'war_doomguard', name: '末日守卫', cost: 6, type: 'minion', attack: 5, hp: 7, art: '👹', text: '冲锋', charge: true , rarity: 'rare'},
  { id: 'war_pit_lord', name: '深渊魔王', cost: 7, type: 'minion', attack: 7, hp: 8, art: '😈', text: '嘲讽·战吼：对所有敌方随从造成3点伤害', taunt: true, battlecry: 'deal_3_all' , rarity: 'epic'},
  { id: 'war_lifedrain', name: '生命虹吸', cost: 5, type: 'spell', art: '🩸', text: '造成6点伤害，恢复6点生命', effect: 'holy_fire' , rarity: 'rare'},
  { id: 'war_demonlord', name: '恶魔领主', cost: 8, type: 'minion', attack: 8, hp: 8, art: '👹', text: '战吼：对所有敌人造成3点伤害', battlecry: 'deal_3_all_incl_hero' , rarity: 'epic'},
  { id: 'war_fel_dog', name: '地狱犬', cost: 2, type: 'minion', attack: 3, hp: 2, art: '🐕', text: '', race: 'beast' , rarity: 'common'},
  { id: 'war_soul_drain', name: '灵魂吸取', cost: 4, type: 'spell', art: '🩸', text: '造成5点伤害', effect: 'deal_5' , rarity: 'rare'},
  { id: 'war_void_walker', name: '虚空行者', cost: 1, type: 'minion', attack: 1, hp: 3, art: '👁️', text: '嘲讽', taunt: true , rarity: 'common'},

  // =============== 新机制卡牌（进化/复生/发现/回响/连锁/魔力增幅） ===============
  // ---- 进化系（影之诗） ----
  { id: 'evo_knight', name: '进化骑士', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🛡️', text: '进化：造成2点伤害', evolve: true, evolveEffect: 'deal_2' , rarity: 'common'},
  { id: 'evo_dragon', name: '进化巨龙', cost: 5, type: 'minion', attack: 5, hp: 4, art: '🐉', text: '进化：对所有敌人造成2点伤害', evolve: true, evolveEffect: 'deal_2_all' , rarity: 'rare'},
  { id: 'evo_beast_tamer', name: '进化驯兽师', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🐺', text: '进化：所有友方野兽+1/+1', evolve: true, evolveEffect: 'buff_beasts_1_1', race: 'beast' , rarity: 'rare'},
  { id: 'evo_priest', name: '进化牧师', cost: 4, type: 'minion', attack: 4, hp: 4, art: '🙏', text: '进化：恢复4点生命', evolve: true, evolveEffect: 'heal_4' , rarity: 'rare'},
  { id: 'evo_summoner', name: '进化召唤师', cost: 5, type: 'minion', attack: 4, hp: 4, art: '🔮', text: '进化：召唤一个2/2随从', evolve: true, evolveEffect: 'summon_2_2' , rarity: 'rare'},
  { id: 'evo_guardian', name: '进化守卫', cost: 4, type: 'minion', attack: 2, hp: 6, art: '🛡️', text: '嘲讽·进化：获得3点护甲', evolve: true, evolveEffect: 'gain_armor_3', taunt: true , rarity: 'rare'},
  { id: 'evo_frost', name: '进化冰龙', cost: 6, type: 'minion', attack: 6, hp: 5, art: '🐲', text: '进化：冻结一个敌方随从', evolve: true, evolveEffect: 'freeze_random' , rarity: 'rare'},
  { id: 'evo_legend', name: '进化贤者', cost: 7, type: 'minion', attack: 6, hp: 6, art: '🌟', text: '进化：抽1张牌，恢复4点生命', evolve: true, evolveEffect: 'heal_4' , rarity: 'legendary'},

  // ---- 复生系（游戏王墓地/炉石复生） ----
  { id: 'reb_undead', name: '不死骷髅', cost: 2, type: 'minion', attack: 2, hp: 2, art: '💀', text: '复生（以1点生命复活）', rebirth: true, rebirthHp: 1 , rarity: 'common'},
  { id: 'reb_phoenix', name: '涅槃凤凰', cost: 4, type: 'minion', attack: 4, hp: 3, art: '🔥', text: '复生（以3点生命复活）', rebirth: true, rebirthHp: 3 , rarity: 'rare'},
  { id: 'reb_ghost', name: '幽灵武士', cost: 3, type: 'minion', attack: 3, hp: 3, art: '👻', text: '复生（以2点生命复活）', rebirth: true, rebirthHp: 2 , rarity: 'common'},
  { id: 'reb_serpent', name: '九头蛇', cost: 6, type: 'minion', attack: 5, hp: 5, art: '🐍', text: '复生（以4点生命复活）', rebirth: true, rebirthHp: 4, race: 'beast' , rarity: 'rare'},

  // ---- 发现系（炉石传说 Discover） ----
  { id: 'disc_mage', name: '奥术探索', cost: 3, type: 'spell', art: '🔮', text: '发现一张本职业卡牌', discoverFrom: 'class', effect: 'draw_1' , rarity: 'common'},
  { id: 'disc_paladin', name: '圣光指引', cost: 2, type: 'spell', art: '✨', text: '发现一张本职业卡牌', discoverFrom: 'class', effect: 'draw_1' , rarity: 'common'},
  { id: 'disc_hunter', name: '野外侦察', cost: 2, type: 'spell', art: '🔭', text: '发现一张本职业卡牌', discoverFrom: 'class', effect: 'draw_1' , rarity: 'common'},

  // ---- 回响系（炉石传说 Echo） ----
  { id: 'echo_dagger', name: '回响飞刃', cost: 1, type: 'spell', art: '🔪', text: '造成1点伤害（回响：本回合可再次打出）', effect: 'deal_1', echo: true , rarity: 'common'},
  { id: 'echo_shield', name: '回响护盾', cost: 1, type: 'spell', art: '🛡️', text: '获得2点护甲（回响：本回合可再次打出）', effect: 'gain_armor_2', echo: true , rarity: 'common'},

  // ---- 连锁系（游戏王 Chain） ----
  { id: 'chain_fire', name: '连锁火球', cost: 3, type: 'spell', art: '🔥', text: '对所有敌人造成3点伤害。若本回合已打出2张卡，额外抽1张牌', effect: 'deal_3_all', chain: 3, chainEffect: 'draw_1' , rarity: 'common'},
  { id: 'chain_guard', name: '连锁守护', cost: 2, type: 'spell', art: '🛡️', text: '获得2点护甲。若本回合已打出3张卡，所有随从+1/+1', effect: 'gain_armor_2', chain: 4, chainEffect: 'buff_all_1_1' , rarity: 'common'},

  // ---- 魔力增幅系（影之诗 Spellboost） ----
  { id: 'boost_fireball', name: '增幅火球', cost: 6, type: 'spell', art: '🔥', text: '造成6点伤害。魔力增幅：每使用一张法术，费用-1', effect: 'deal_6_face', spellboost: 4 , rarity: 'epic'},
  { id: 'boost_blizzard', name: '增幅暴风雪', cost: 7, type: 'spell', art: '❄️', text: '对所有敌方随从造成3点伤害并冻结。魔力增幅：每使用一张法术，费用-1', effect: 'blizzard', spellboost: 5 , rarity: 'epic'},

  // ===================== ROGUE (盗贼) =====================
  { id: 'backstab', name: '背刺', cost: 1, type: 'spell', art: '🔪', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'sin_strike', name: '影袭', cost: 2, type: 'spell', art: '🌑', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'eviscerate', name: '刺骨', cost: 3, type: 'spell', art: '🗡️', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'fan_knives', name: '刀扇', cost: 3, type: 'spell', art: '🌀', text: '对所有敌人造成1点伤害并抽1张牌', effect: 'fan_of_knives' , rarity: 'common'},
  { id: 'sap', name: '闷棍', cost: 3, type: 'spell', art: '🪄', text: '消灭一个敌方随从', effect: 'assassinate' , rarity: 'common'},
  { id: 'poison_blade', name: '淬毒之刃', cost: 2, type: 'weapon', attack: 2, durability: 2, art: '⚔️', text: '武器' , rarity: 'common'},
  { id: 'stealth_knife', name: '潜行匕首', cost: 1, type: 'weapon', attack: 1, durability: 3, art: '🗡️', text: '武器' , rarity: 'common'},
  { id: 'sprint', name: '疾跑', cost: 4, type: 'spell', art: '💨', text: '抽3张牌', effect: 'draw_3' , rarity: 'rare'},
  { id: 'combo_strike', name: '连击之刃', cost: 4, type: 'minion', attack: 3, hp: 4, art: '⚡', text: '战吼：造成2点伤害', battlecry: 'deal_2' , rarity: 'rare'},
  { id: 'shadow_step', name: '暗影步', cost: 1, type: 'spell', art: '🌫️', text: '回响·获得1点法力水晶并抽一张牌', effect: 'gain_mana_draw', echo: true , rarity: 'common'},
  { id: 'bribery', name: '收买', cost: 4, type: 'spell', art: '💰', text: '获得一个敌方随从的控制权', effect: 'mind_control' , rarity: 'rare'},
  { id: 'master_poisoner', name: '淬毒大师', cost: 5, type: 'minion', attack: 4, hp: 4, art: '🧪', text: '剧毒', poisonous: true , rarity: 'rare'},
  { id: 'rogue_legend', name: '影之君主', cost: 7, type: 'minion', attack: 6, hp: 6, art: '👑', text: '冲锋·潜行', charge: true, stealth: true , rarity: 'legendary'},
  // ===================== DRUID (德鲁伊) =====================
  { id: 'claw', name: '爪击', cost: 1, type: 'spell', art: '🐾', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'bite', name: '撕咬', cost: 2, type: 'spell', art: '🦷', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'wild_growth', name: '野性成长', cost: 2, type: 'spell', art: '🌱', text: '获得1点法力水晶', effect: 'gain_mana_1' , rarity: 'common'},
  { id: 'ironbark', name: '铁树皮', cost: 4, type: 'spell', art: '🌳', text: '获得8点护甲', effect: 'gain_armor_8' , rarity: 'rare'},
  { id: 'mark_wild', name: '野性印记', cost: 3, type: 'spell', art: '🖐️', text: '所有友方随从+2/+2', effect: 'buff_friendly_2_2' , rarity: 'common'},
  { id: 'moonfire', name: '月火术', cost: 1, type: 'spell', art: '🌙', text: '造成1点伤害', effect: 'deal_1' , rarity: 'common'},
  { id: 'nourish', name: '滋养', cost: 4, type: 'spell', art: '💧', text: '抽3张牌', effect: 'draw_3' , rarity: 'rare'},
  { id: 'treant_call', name: '召唤树人', cost: 5, type: 'spell', art: '🌲', text: '召唤两个3/2树人', effect: 'summon_two_3_2' , rarity: 'epic'},
  { id: 'pack_alpha', name: '狼群首领', cost: 4, type: 'minion', attack: 4, hp: 4, art: '🐺', text: '野兽·战吼：召唤一个2/2幼狼', battlecry: 'summon_2_2', race: 'beast' , rarity: 'rare'},
  { id: 'ancient_guard', name: '古树守卫', cost: 5, type: 'minion', attack: 3, hp: 8, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'forest_king', name: '森林之王', cost: 7, type: 'minion', attack: 6, hp: 8, art: '👑', text: '嘲讽·战吼：召唤一个3/3', taunt: true, race: 'beast' , battlecry: 'summon_3_3', rarity: 'epic'},
  { id: 'starfall', name: '星火术', cost: 5, type: 'spell', art: '☄️', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'epic'},
  // ===================== SHAMAN (萨满) =====================
  { id: 'frost_shock', name: '冰霜震击', cost: 1, type: 'spell', art: '❄️', text: '造成2点伤害并冻结', effect: 'freeze_enemy' , rarity: 'common'},
  { id: 'totem_power', name: '图腾之力', cost: 2, type: 'spell', art: '🌀', text: '所有随从+1/+1', effect: 'buff_all_1_1' , rarity: 'common'},
  { id: 'rock_hammer', name: '岩锤', cost: 2, type: 'weapon', attack: 2, durability: 2, art: '🔨', text: '武器' , rarity: 'common'},
  { id: 'flame_blast', name: '烈焰冲击', cost: 2, type: 'spell', art: '🔥', text: '造成3点伤害', effect: 'deal_3_face' , rarity: 'common'},
  { id: 'spirit_wolf', name: '幽灵狼', cost: 3, type: 'spell', art: '🐺', text: '召唤一个1/1冲锋幽灵狼', effect: 'summon_1_1_charge' , rarity: 'common'},
  { id: 'sa_storm_burst', name: '风暴爆发', cost: 3, type: 'spell', art: '⛈️', text: '对所有敌人造成2点伤害', effect: 'lightning_storm' , rarity: 'common'},
  { id: 'windfury_totem', name: '风怒图腾', cost: 2, type: 'minion', attack: 0, hp: 3, art: '🌬️', text: '风怒', windfury: true , rarity: 'common'},
  { id: 'earth_shield', name: '大地之盾', cost: 2, type: 'spell', art: '🪨', text: '获得3点护甲', effect: 'gain_armor_3' , rarity: 'common'},
  { id: 'lava_burst', name: '熔岩爆裂', cost: 4, type: 'spell', art: '🌋', text: '造成5点伤害', effect: 'deal_5' , rarity: 'rare'},
  { id: 'storm_giant', name: '风暴巨人', cost: 7, type: 'minion', attack: 6, hp: 6, art: '🗿', text: '风怒', windfury: true , rarity: 'epic'},
  { id: 'totem_army', name: '图腾军团', cost: 5, type: 'spell', art: '🪔', text: '召唤两个2/2嘲讽图腾', effect: 'summon_two_0_2' , rarity: 'epic'},
  { id: 'elem_surge', name: '元素涌动', cost: 3, type: 'spell', art: '✨', text: '造成3点伤害并抽1张牌', effect: 'deal_3_draw_1' , rarity: 'common'},

  // ===================== 体系卡牌：元素/机械/龙/鱼人/恶魔/野兽 =====================
  { id: 'elem_spark', name: '火花元素', cost: 1, type: 'minion', attack: 1, hp: 2, art: '✨', text: '元素', race: 'elemental' , rarity: 'common'},
  { id: 'elem_wave', name: '焰浪元素', cost: 3, type: 'minion', attack: 3, hp: 4, art: '🌊', text: '元素·战吼：抽1张牌', battlecry: 'draw_1', race: 'elemental' , rarity: 'common'},
  { id: 'elem_ice', name: '冰晶元素', cost: 4, type: 'minion', attack: 3, hp: 5, art: '❄️', text: '元素·嘲讽', taunt: true, race: 'elemental' , rarity: 'rare'},
  { id: 'mech_drone', name: '侦查无人机', cost: 2, type: 'minion', attack: 2, hp: 2, art: '🚁', text: '机械', race: 'mech' , rarity: 'common'},
  { id: 'mech_repair', name: '修理机器人', cost: 3, type: 'minion', attack: 2, hp: 3, art: '🔧', text: '机械·战吼：恢复3点生命', battlecry: 'heal_3', race: 'mech' , rarity: 'common'},
  { id: 'mech_giant', name: '巨型机甲', cost: 6, type: 'minion', attack: 6, hp: 6, art: '🤖', text: '机械·嘲讽', taunt: true, race: 'mech' , rarity: 'rare'},
  { id: 'dragon_whelp', name: '幼龙', cost: 1, type: 'minion', attack: 1, hp: 1, art: '🐲', text: '龙', race: 'dragon' , rarity: 'common'},
  { id: 'dragon_elder', name: '龙族长者', cost: 5, type: 'minion', attack: 4, hp: 5, art: '🐉', text: '龙·战吼：若手牌有龙则+1/+1', battlecry: 'dragon_buff', race: 'dragon' , rarity: 'rare'},
  { id: 'dragon_queen', name: '龙母', cost: 7, type: 'minion', attack: 5, hp: 8, art: '🐲', text: '龙·嘲讽', taunt: true, race: 'dragon' , rarity: 'epic'},
  { id: 'murloc_scout', name: '鱼人斥候', cost: 1, type: 'minion', attack: 1, hp: 1, art: '🐟', text: '鱼人·冲锋', charge: true, race: 'murloc' , rarity: 'common'},
  { id: 'murloc_tide', name: '鱼人潮汐', cost: 3, type: 'minion', attack: 3, hp: 2, art: '🌊', text: '鱼人·战吼：所有鱼人+1/+1', battlecry: 'buff_murlocs_1_1', race: 'murloc' , rarity: 'common'},
  { id: 'murloc_king', name: '鱼人王', cost: 5, type: 'minion', attack: 4, hp: 4, art: '👑', text: '鱼人·战吼：抽2张牌', battlecry: 'draw_2', race: 'murloc' , rarity: 'rare'},
  { id: 'demon_imp', name: '恶魔小鬼', cost: 1, type: 'minion', attack: 1, hp: 1, art: '👿', text: '恶魔', race: 'demon' , rarity: 'common'},
  { id: 'demon_lord', name: '深渊领主', cost: 5, type: 'minion', attack: 5, hp: 5, art: '😈', text: '恶魔·战吼：造成2点伤害', battlecry: 'deal_2', race: 'demon' , rarity: 'rare'},
  { id: 'fel_giant', name: '邪能巨人', cost: 8, type: 'minion', attack: 8, hp: 8, art: '👹', text: '恶魔·嘲讽·战吼：对所有敌人造成2点伤害', taunt: true, race: 'demon' , battlecry: 'deal_2_all', rarity: 'epic'},
  { id: 'beast_howler', name: '嚎叫兽', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🐻', text: '野兽·战吼：所有野兽+1/+1', battlecry: 'buff_beasts_1_1', race: 'beast' , rarity: 'common'},
  { id: 'beast_scavenger', name: '清道夫', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🐺', text: '野兽·亡语：抽1张牌', deathrattle: 'draw_1_owner', race: 'beast' , rarity: 'rare'},
  { id: 'ro_shiv', name: '毒刃', cost: 1, type: 'spell', art: '🔪', text: '造成1点伤害', effect: 'deal_1' , rarity: 'common'},
  { id: 'ro_poison_bite', name: '淬毒撕咬', cost: 2, type: 'spell', art: '☠️', text: '造成3点伤害', effect: 'deal_3' , rarity: 'common'},
  { id: 'ro_shadow_strike', name: '影袭', cost: 3, type: 'spell', art: '🌑', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'ro_blade_flurry', name: '刀扇乱舞', cost: 3, type: 'spell', art: '🌀', text: '对所有敌方随从造成1点伤害，抽一张牌', effect: 'fan_of_knives' , rarity: 'common'},
  { id: 'ro_ambush', name: '埋伏突袭', cost: 2, type: 'spell', art: '🕶️', text: '召唤一个1/1冲锋小兵', effect: 'summon_1_1_charge' , rarity: 'common'},
  { id: 'ro_sprint_2', name: '疾跑', cost: 4, type: 'spell', art: '🏃', text: '抽三张牌', effect: 'draw_3' , rarity: 'rare'},
  { id: 'ro_stealth_ally', name: '暗影帷幕', cost: 2, type: 'spell', art: '🌫️', text: '所有友方随从+1/+1', effect: 'buff_all_1_1' , rarity: 'common'},
  { id: 'ro_assassin', name: '潜行刺客', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🗡️', text: '潜行', stealth: true , rarity: 'common'},
  { id: 'ro_poison_master', name: '毒刃大师', cost: 4, type: 'minion', attack: 3, hp: 4, art: '☠️', text: '剧毒：消灭受到其伤害的随从', poisonous: true , rarity: 'rare'},
  { id: 'ro_combo_master', name: '连击大师', cost: 5, type: 'minion', attack: 4, hp: 5, art: '⚡', text: '战吼：所有友方随从+2/+2', battlecry: 'buff_all_2_2' , rarity: 'rare'},
  { id: 'ro_bounty_hunter', name: '赏金猎人', cost: 3, type: 'minion', attack: 3, hp: 2, art: '💰', text: '战吼：抽一张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'ro_shadow_master', name: '暗影宗师', cost: 6, type: 'minion', attack: 5, hp: 5, art: '🌌', text: '战吼：对所有敌方随从造成3点伤害', battlecry: 'deal_3_all' , rarity: 'rare'},
  { id: 'ro_poison_knife', name: '淬毒短刃', cost: 2, type: 'weapon', attack: 1, durability: 3, art: '🗡️', text: '1/3武器' , rarity: 'common'},
  { id: 'ro_dagger_dancer', name: '刀扇舞者', cost: 4, type: 'minion', attack: 3, hp: 5, art: '💃', text: '风怒：每回合可攻击两次', windfury: true , rarity: 'rare'},
  { id: 'ro_cutthroat', name: '冷血杀手', cost: 5, type: 'minion', attack: 4, hp: 4, art: '🔪', text: '潜行·战吼：造成2点伤害', battlecry: 'deal_2', stealth: true , rarity: 'rare'},
  { id: 'ro_thief', name: '偷窃者', cost: 2, type: 'minion', attack: 2, hp: 3, art: '🕵️', text: '战吼：抽一张牌', battlecry: 'draw_1' , rarity: 'common'},
  { id: 'dr_moonfire_2', name: '月火术', cost: 1, type: 'spell', art: '🌙', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'dr_wild_power', name: '野性之力', cost: 3, type: 'spell', art: '🌿', text: '所有野兽随从+2/+2', effect: 'buff_beasts_2_2' , rarity: 'common'},
  { id: 'dr_nature_force', name: '自然之力', cost: 4, type: 'spell', art: '🌳', text: '召唤两个2/2树人', effect: 'summon_two_2_2' , rarity: 'rare'},
  { id: 'dr_starfire_2', name: '星火术', cost: 5, type: 'spell', art: '🌟', text: '造成5点伤害', effect: 'deal_5' , rarity: 'rare'},
  { id: 'dr_jungle_ward', name: '丛林守护', cost: 3, type: 'spell', art: '🌴', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'dr_bark_skin', name: '树皮术', cost: 2, type: 'spell', art: '🪵', text: '获得2点护甲', effect: 'gain_armor_2' , rarity: 'common'},
  { id: 'dr_swipe', name: '横扫', cost: 4, type: 'spell', art: '🌪️', text: '对所有敌方随从造成4点伤害', effect: 'deal_4_all' , rarity: 'rare'},
  { id: 'dr_vine', name: '藤蔓缠绕', cost: 2, type: 'spell', art: '🌿', text: '冻结一个敌方随从', effect: 'freeze_enemy' , rarity: 'common'},
  { id: 'dr_bear_form', name: '巨熊形态', cost: 3, type: 'minion', attack: 4, hp: 4, art: '🐻', text: '野兽', race: 'beast' , rarity: 'common'},
  { id: 'dr_guardian_2', name: '森林守护者', cost: 4, type: 'minion', attack: 3, hp: 6, art: '🌲', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'dr_apprentice', name: '德鲁伊学徒', cost: 2, type: 'minion', attack: 2, hp: 3, art: '🌱', text: '' , rarity: 'common'},
  { id: 'dr_seer', name: '自然先知', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🔮', text: '法术伤害+1', spellDamage: 1 , rarity: 'rare'},
  { id: 'dr_ancien', name: '远古树人', cost: 6, type: 'minion', attack: 6, hp: 6, art: '🪵', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'dr_elder', name: '橡木长老', cost: 5, type: 'minion', attack: 4, hp: 6, art: '🌳', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'dr_wolf_rider', name: '狼骑兵', cost: 3, type: 'minion', attack: 3, hp: 1, art: '🐺', text: '冲锋', charge: true , rarity: 'common'},
  { id: 'dr_root', name: '树根缠绕', cost: 1, type: 'spell', art: '🌱', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'sa_lightning_2', name: '闪电链', cost: 2, type: 'spell', art: '⚡', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'sa_heal_totem', name: '治疗图腾', cost: 2, type: 'spell', art: '🩹', text: '恢复4点生命', effect: 'heal_4' , rarity: 'common'},
  { id: 'sa_storm_fury', name: '风暴之怒', cost: 4, type: 'spell', art: '⛈️', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  { id: 'sa_totem_boost', name: '图腾之力', cost: 2, type: 'spell', art: '🪔', text: '所有友方随从+1/+1', effect: 'buff_all_1_1' , rarity: 'common'},
  { id: 'sa_elem_blast', name: '元素冲击', cost: 3, type: 'spell', art: '🔥', text: '造成4点伤害', effect: 'deal_4' , rarity: 'common'},
  { id: 'sa_wild_strike', name: '野性打击', cost: 3, type: 'spell', art: '🌩️', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'sa_totem_legion', name: '萨满图腾军团', cost: 5, type: 'spell', art: '🪔', text: '召唤两个2/2嘲讽图腾', effect: 'summon_two_0_2' , rarity: 'epic'},
  { id: 'sa_chain_lightning', name: '连锁闪电', cost: 3, type: 'spell', art: '⚡', text: '造成3点伤害，抽一张牌', effect: 'deal_3_draw_1' , rarity: 'common'},
  { id: 'sa_frost_shock_2', name: '冰霜震击', cost: 1, type: 'spell', art: '❄️', text: '冻结一个敌方随从', effect: 'freeze_enemy' , rarity: 'common'},
  { id: 'sa_fire_elemental', name: '火焰元素使', cost: 5, type: 'minion', attack: 5, hp: 5, art: '🔥', text: '元素' , rarity: 'rare'},
  { id: 'sa_tide_priest', name: '潮汐祭司', cost: 4, type: 'minion', attack: 3, hp: 5, art: '🌊', text: '战吼：恢复4点生命', battlecry: 'heal_4' , rarity: 'rare'},
  { id: 'sa_thunder_herald', name: '雷霆使者', cost: 5, type: 'minion', attack: 5, hp: 5, art: '⛈️', text: '战吼：对所有敌方随从造成2点伤害', battlecry: 'deal_2_all' , rarity: 'rare'},
  { id: 'sa_wind_totem', name: '风怒图腾', cost: 3, type: 'minion', attack: 0, hp: 3, art: '💨', text: '法术伤害+1', spellDamage: 1 , rarity: 'common'},
  { id: 'sa_earth_elemental', name: '大地元素', cost: 6, type: 'minion', attack: 6, hp: 6, art: '🗿', text: '嘲讽', taunt: true , rarity: 'rare'},
  { id: 'sa_magma', name: '熔岩幼崽', cost: 2, type: 'minion', attack: 2, hp: 3, art: '🌋', text: '' , rarity: 'common'},
  { id: 'sa_storm_watcher', name: '风暴守望者', cost: 4, type: 'minion', attack: 4, hp: 5, art: '🦅', text: '' , rarity: 'rare'},
  // ===== 第11轮：猎人体系扩充（野兽/直伤） =====
  { id: 'hun_rapid_fire', name: '急速射击', cost: 1, type: 'spell', art: '🏹', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'hun_tracking', name: '追踪术', cost: 2, type: 'spell', art: '🎯', text: '抽2张牌', effect: 'draw_2' , rarity: 'common'},
  { id: 'hun_cobra', name: '剧毒眼镜蛇', cost: 2, type: 'minion', attack: 2, hp: 2, art: '🐍', text: '剧毒', poisonous: true, race: 'beast' , rarity: 'common'},
  { id: 'hun_pack_leader', name: '狼群领袖', cost: 4, type: 'minion', attack: 3, hp: 3, art: '🐺', text: '战吼：你的野兽随从获得+1/+1', battlecry: 'buff_beasts_1_1', race: 'beast' , rarity: 'rare'},
  { id: 'hun_kill_shot', name: '杀戮射击', cost: 4, type: 'spell', art: '💀', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'rare'},
  { id: 'hun_bear', name: '狂暴巨熊', cost: 5, type: 'minion', attack: 4, hp: 5, art: '🐻', text: '嘲讽', taunt: true, race: 'beast' , rarity: 'rare'},
  { id: 'hun_spirit_beast', name: '灵魂兽', cost: 5, type: 'minion', attack: 4, hp: 4, art: '🦄', text: '冲锋', charge: true, race: 'beast' , rarity: 'rare'},
  { id: 'hun_elephant', name: '战争巨象', cost: 7, type: 'minion', attack: 6, hp: 7, art: '🐘', text: '嘲讽·战吼：使所有友方随从+1/+1', taunt: true, race: 'beast' , battlecry: 'buff_all_1_1', rarity: 'epic'},
  // ===== 第11轮：盗贼体系扩充（直伤/潜行/连击） =====
  { id: 'ro_cold_blood', name: '冷血', cost: 1, type: 'spell', art: '🩸', text: '召唤一个1/1冲锋随从', effect: 'summon_1_1_charge' , rarity: 'common'},
  { id: 'ro_sinister_strike', name: '暗影打击', cost: 3, type: 'spell', art: '🗡️', text: '造成4点伤害', effect: 'deal_4' , rarity: 'common'},
  { id: 'ro_evasion', name: '闪避', cost: 2, type: 'spell', art: '💨', text: '获得3点护甲', effect: 'gain_armor_3' , rarity: 'common'},
  { id: 'ro_master_of_disguise', name: '伪装大师', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🎭', text: '潜行·战吼：抽1张牌', stealth: true, battlecry: 'draw_1' , rarity: 'rare'},
  { id: 'ro_assassinate_2', name: '刺杀·强化', cost: 5, type: 'spell', art: '🔪', text: '消灭一个敌方随从', effect: 'assassinate' , rarity: 'rare'},
  { id: 'ro_perdition', name: '灾难之刃', cost: 5, type: 'spell', art: '🌪️', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'epic'},
  { id: 'ro_vanish', name: '消失', cost: 4, type: 'spell', art: '🌫️', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  { id: 'ro_legend_2', name: '暗影传奇', cost: 7, type: 'minion', attack: 6, hp: 6, art: '🌑', text: '潜行·战吼：抽2张牌', stealth: true, battlecry: 'draw_2' , rarity: 'legendary'},
  // ===== 第11轮：圣骑体系扩充（圣盾/增益/治疗） =====
  { id: 'pal_might', name: '力量祝福', cost: 2, type: 'spell', art: '💪', text: '你的所有随从获得+1/+1', effect: 'buff_all_1_1' , rarity: 'common'},
  { id: 'pal_zealot', name: '狂热圣骑士', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🛡️', text: '战吼：获得2点护甲', battlecry: 'gain_armor_2' , rarity: 'common'},
  { id: 'pal_guardian_3', name: '圣殿守卫', cost: 4, type: 'minion', attack: 3, hp: 5, art: '🏰', text: '嘲讽·圣盾', taunt: true, divineShield: true , rarity: 'rare'},
  { id: 'pal_light_2', name: '圣光闪耀', cost: 3, type: 'spell', art: '✨', text: '恢复8点生命', effect: 'heal_8' , rarity: 'rare'},
  { id: 'pal_righteousness', name: '正义裁决', cost: 5, type: 'spell', art: '⚖️', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  { id: 'pal_champion_2', name: '圣殿冠军', cost: 8, type: 'minion', attack: 6, hp: 7, art: '👼', text: '圣盾·嘲讽·战吼：所有随从+1/+1', divineShield: true, taunt: true, battlecry: 'buff_all_1_1' , rarity: 'epic'},
  // ===== 第11轮：术士体系扩充（恶魔/直伤/自残） =====
  { id: 'war_soulfire', name: '灵魂之火', cost: 2, type: 'spell', art: '🔥', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'war_felguard', name: '恶魔卫士', cost: 3, type: 'minion', attack: 3, hp: 4, art: '👹', text: '嘲讽', taunt: true, race: 'demon' , rarity: 'common'},
  { id: 'war_darkbargain', name: '黑暗契约', cost: 4, type: 'spell', art: '📜', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'rare'},
  { id: 'war_shadowflame', name: '暗影烈焰', cost: 5, type: 'spell', art: '🌑', text: '对所有敌方随从造成4点伤害', effect: 'deal_4_all' , rarity: 'epic'},
  { id: 'war_infernal', name: '地狱火', cost: 7, type: 'minion', attack: 6, hp: 6, art: '☄️', text: '战吼：对所有敌方随从造成2点伤害', battlecry: 'deal_2_all', race: 'demon' , rarity: 'epic'},
  { id: 'war_demonheart', name: '恶魔之心', cost: 6, type: 'spell', art: '💜', text: '恢复8点生命', effect: 'heal_8' , rarity: 'epic'},
  // ===== 第12轮：牧师体系扩充（+6） =====
  { id: 'pri_shadow_pain', name: '暗言术：痛', cost: 2, type: 'spell', art: '💜', text: '造成3点伤害', effect: 'deal_3' , rarity: 'common'},
  { id: 'pri_holy_shield', name: '神圣护盾', cost: 2, type: 'spell', art: '🛡️', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'pri_spirit_priest', name: '灵魂祭司', cost: 3, type: 'minion', attack: 3, hp: 4, art: '👻', text: '战吼：恢复4点生命', battlecry: 'heal_4' , rarity: 'common'},
  { id: 'pri_mind_spike', name: '心灵尖刺', cost: 3, type: 'spell', art: '🗡️', text: '造成5点伤害', effect: 'deal_5' , rarity: 'common'},
  { id: 'pri_holy_champion', name: '圣光勇士', cost: 5, type: 'minion', attack: 4, hp: 5, art: '⚔️', text: '战吼：所有随从获得+1/+1', battlecry: 'buff_all_1_1' , rarity: 'rare'},
  { id: 'pri_shadow_madness', name: '暗影狂乱', cost: 5, type: 'spell', art: '🌑', text: '控制一个敌方随从', effect: 'mind_control' , rarity: 'rare'},
  // ===== 第12轮：德鲁伊体系扩充（+6） =====
  { id: 'dru_growth', name: '成长', cost: 2, type: 'spell', art: '🌱', text: '获得3点护甲', effect: 'gain_armor_3' , rarity: 'common'},
  { id: 'dru_savage_roar', name: '野蛮咆哮', cost: 3, type: 'spell', art: '🦁', text: '所有随从获得+2/+2', effect: 'buff_all_2_2' , rarity: 'common'},
  { id: 'dru_swift', name: '迅捷德鲁伊', cost: 3, type: 'minion', attack: 3, hp: 3, art: '🐆', text: '冲锋', charge: true , rarity: 'common'},
  { id: 'dru_force_nature', name: '自然之力', cost: 4, type: 'spell', art: '🌳', text: '召唤两个3/3树人', effect: 'summon_two_3_3' , rarity: 'rare'},
  { id: 'dru_ancient_guardian', name: '远古守护者', cost: 5, type: 'minion', attack: 4, hp: 6, art: '🌲', text: '嘲讽', taunt: true, race: 'beast' , rarity: 'rare'},
  { id: 'dru_cenarius', name: '塞纳留斯', cost: 7, type: 'minion', attack: 5, hp: 5, art: '🍃', text: '战吼：使所有友方随从+2/+2', battlecry: 'buff_all_2_2', rarity: 'epic'},
  // ===== 第12轮：战士体系扩充（+4） =====
  { id: 'war_shield_block', name: '盾牌格挡', cost: 2, type: 'spell', art: '🛡️', text: '获得4点护甲', effect: 'gain_armor_4' , rarity: 'common'},
  { id: 'war_battle_rage', name: '战斗怒火', cost: 3, type: 'spell', art: '😤', text: '抽2张牌', effect: 'draw_2' , rarity: 'common'},
  { id: 'war_frothing', name: '狂战士', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🪓', text: '激怒：攻击力+2', enrage: 2 , rarity: 'rare'},
  { id: 'war_grommash', name: '格罗玛什', cost: 6, type: 'minion', attack: 5, hp: 5, art: '⚔️', text: '冲锋', charge: true , rarity: 'rare'},
  // ===== 第12轮：萨满体系扩充（+4） =====
  { id: 'sha_rockbiter', name: '石化武器', cost: 1, type: 'spell', art: '🪨', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'sha_healing_rain', name: '治疗之雨', cost: 3, type: 'spell', art: '🌧️', text: '恢复4点生命', effect: 'heal_4' , rarity: 'common'},
  { id: 'sha_totem_carver', name: '图腾雕刻者', cost: 3, type: 'minion', attack: 2, hp: 4, art: '🗿', text: '战吼：召唤一个1/1冲锋图腾', battlecry: 'summon_1_1_charge' , rarity: 'common'},
  { id: 'sha_elem_destruction', name: '元素毁灭', cost: 5, type: 'spell', art: '⚡', text: '对所有敌方随从造成4点伤害', effect: 'deal_4_all' , rarity: 'epic'},
  // ===== 第12轮：法师+2 =====
  { id: 'mag_frost_nova', name: '冰霜新星', cost: 3, type: 'spell', art: '❄️', text: '冻结所有敌方随从', effect: 'freeze_all' , rarity: 'common'},
  { id: 'mag_arcane_blast', name: '奥术冲击', cost: 4, type: 'spell', art: '💫', text: '造成5点伤害，抽1张牌', effect: 'deal_5_draw_1' , rarity: 'rare'},
  // ===== 第12轮：猎人+2 =====
  { id: 'hun_deadly_shot', name: '致命射击', cost: 3, type: 'spell', art: '🎯', text: '消灭一个敌方随从', effect: 'assassinate' , rarity: 'common'},
  { id: 'hun_savannah', name: '长鬃草原狮', cost: 6, type: 'minion', attack: 5, hp: 5, art: '🦁', text: '嘲讽', taunt: true, race: 'beast' , rarity: 'rare'},
  // ===== 第12轮：圣骑+2 =====
  { id: 'pal_consecrate', name: '奉献', cost: 4, type: 'spell', art: '✨', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' , rarity: 'rare'},
  { id: 'pal_holy_guardian', name: '圣光守卫', cost: 8, type: 'minion', attack: 6, hp: 6, art: '🛡️', text: '圣盾·嘲讽·战吼：恢复6点生命', divineShield: true, taunt: true, battlecry: 'heal_6' , rarity: 'epic'},
  // ===== 第12轮：术士+2 =====
  { id: 'war_shadow_bolt', name: '暗影箭', cost: 2, type: 'spell', art: '🏹', text: '造成4点伤害', effect: 'deal_4' , rarity: 'common'},
  { id: 'war_voidcaller', name: '虚空召唤者', cost: 4, type: 'minion', attack: 3, hp: 4, art: '🌀', text: '战吼：召唤一个2/2虚空行者', battlecry: 'summon_2_2', race: 'demon' , rarity: 'rare'},
  // ===== 第12轮：盗贼+2 =====
  { id: 'ro_backstab', name: '背刺', cost: 1, type: 'spell', art: '🗡️', text: '造成2点伤害', effect: 'deal_2' , rarity: 'common'},
  { id: 'ro_sap', name: '闷棍', cost: 3, type: 'spell', art: '💫', text: '冻结一个敌方随从', effect: 'freeze_enemy' , rarity: 'common'},
  // ===== 第12轮：中立+2 =====
  { id: 'neu_bloodfen', name: '血沼迅猛龙', cost: 2, type: 'minion', attack: 3, hp: 2, art: '🦖', text: '', race: 'beast' , rarity: 'common'},
  { id: 'neu_senjin', name: '森金持盾卫士', cost: 4, type: 'minion', attack: 3, hp: 5, art: '🛡️', text: '嘲讽', taunt: true , rarity: 'rare'},

  // ===== 第15轮：状态机制卡（中毒/易伤/虚弱）=====
  { id: 'hun_poison_arrow', name: '剧毒之箭', cost: 3, type: 'spell', art: '🏹', text: '对敌方英雄施加5层中毒', effect: 'poison_face_5' , rarity: 'rare'},
  { id: 'hun_venom_trap', name: '淬毒陷阱', cost: 2, type: 'spell', art: '🪤', text: '对敌方英雄施加3层中毒，抽1张牌', effect: 'poison_face_3_draw' , rarity: 'common'},
  { id: 'sha_break_armor', name: '破甲重击', cost: 2, type: 'spell', art: '🔨', text: '对敌方英雄施加2层易伤并造成2点伤害', effect: 'vuln_face_2_dmg2' , rarity: 'common'},
  { id: 'sha_confusion', name: '迷乱之术', cost: 4, type: 'spell', art: '🌀', text: '对敌方英雄施加3层虚弱，抽1张牌', effect: 'weak_face_3_draw' , rarity: 'rare'},

  { id: 'mage_epic_manaflood', name: '奥术洪流', cost: 4, type: 'spell', art: '🌀', text: '抽3张牌', effect: 'draw_3' , rarity: 'epic'},
  { id: 'mage_epic_meteor', name: '陨石术', cost: 6, type: 'spell', art: '☄️', text: '对所有敌人造成4点伤害', effect: 'deal_4_all' , rarity: 'epic'},
  { id: 'war_epic_bastion', name: '堡垒壁垒', cost: 3, type: 'spell', art: '🛡️', text: '获得8点护甲', effect: 'gain_armor_8' , rarity: 'epic'},
  { id: 'war_epic_execution', name: '处决', cost: 4, type: 'spell', art: '⚔️', text: '造成6点伤害', effect: 'deal_6_face' , rarity: 'epic'},
  { id: 'ro_epic_toxic', name: '剧毒爆发', cost: 3, type: 'spell', art: '☠️', text: '使敌人中毒5层', effect: 'poison_face_5' , rarity: 'epic'},
  { id: 'ro_epic_shadowy', name: '幽影突袭', cost: 2, type: 'spell', art: '🌑', text: '造成5点伤害，抽1张牌', effect: 'deal_5_draw_1' , rarity: 'epic'},
  { id: 'dru_epic_wildswarm', name: '自然大军', cost: 5, type: 'spell', art: '🌿', text: '召唤两个3/3野兽', effect: 'summon_two_3_3' , rarity: 'epic'},
  { id: 'dru_epic_savage', name: '野蛮咆哮', cost: 3, type: 'spell', art: '🐺', text: '所有随从+2/+2', effect: 'buff_all_2_2' , rarity: 'epic'},
  { id: 'pal_epic_light', name: '神圣之光', cost: 2, type: 'spell', art: '✨', text: '恢复8点生命', effect: 'heal_8' , rarity: 'epic'},
  { id: 'pal_epic_crusade', name: '圣战', cost: 5, type: 'spell', art: '⚜️', text: '所有随从+3/+3', effect: 'buff_all_3_3' , rarity: 'epic'},
  { id: 'epic_twilight_dragon', name: '暮光巨龙', cost: 5, type: 'minion', attack: 4, hp: 7, art: '🐉', text: '法术伤害+1', spellDamage: 1 , rarity: 'epic'},
  { id: 'epic_void_giant', name: '虚空巨像', cost: 7, type: 'minion', attack: 6, hp: 8, art: '🗿', text: '嘲讽·战吼：对所有敌人造成2点伤害', taunt: true , battlecry: 'deal_2_all', rarity: 'epic'},

  // --- Class System Cards (Iter 26) ---
  { id: 'hun_alpha_king', name: '兽群之王', cost: 6, type: 'minion', attack: 6, hp: 6, art: '🦁', text: '野兽·战吼：使所有友方野兽+2/+2', battlecry: 'buff_beasts_2_2', race: 'beast', rarity: 'epic'},
  { id: 'hun_stampede', name: '兽潮奔袭', cost: 4, type: 'spell', art: '🐎', text: '召唤两个3/3野兽', effect: 'summon_two_3_3', rarity: 'epic'},
  { id: 'hun_trap_master', name: '陷阱大师', cost: 4, type: 'minion', attack: 4, hp: 4, art: '🪤', text: '战吼：对所有敌方随从造成2点伤害', battlecry: 'deal_2_all', rarity: 'rare'},
  { id: 'mage_sorcerer_2', name: '秘法学者', cost: 4, type: 'minion', attack: 3, hp: 5, art: '📖', text: '法术伤害+1', spellDamage: 1, rarity: 'rare'},
  { id: 'mage_epic_combustion', name: '燃烧', cost: 3, type: 'spell', art: '🔥', text: '造成6点伤害', effect: 'deal_6_face', rarity: 'epic'},
  { id: 'mage_arcane_echo', name: '奥术回响', cost: 4, type: 'spell', art: '🔊', text: '造成3点伤害，抽1张牌', effect: 'deal_3_draw_1', rarity: 'rare'},
  { id: 'pri_shadow_word_death', name: '暗言术·灭', cost: 3, type: 'spell', art: '💀', text: '消灭一个敌方随从', effect: 'assassinate', rarity: 'epic'},
  { id: 'pri_epic_power_infusion', name: '神圣灌注', cost: 2, type: 'spell', art: '✨', text: '使所有友方随从+1/+1', effect: 'buff_all_1_1', rarity: 'rare'},
  { id: 'pri_epic_shadow_form', name: '暗影形态', cost: 2, type: 'spell', art: '🌑', text: '使敌人获得3层虚弱，抽1张牌', effect: 'weak_face_3_draw', rarity: 'rare'},
  { id: 'sa_epic_elemental_wrath', name: '元素之怒', cost: 5, type: 'spell', art: '🌪️', text: '对所有敌方随从造成3点伤害并冻结', effect: 'blizzard', rarity: 'epic'},
  { id: 'sa_epic_totem_master', name: '图腾大师', cost: 4, type: 'minion', attack: 3, hp: 6, art: '🛕', text: '战吼：召唤两个2/2图腾', battlecry: 'summon_two_2_2', rarity: 'epic'},

  // --- Finisher Cards (Iter 27) ---
  { id: 'war_epic_execution_2', name: '处决·终', cost: 3, type: 'spell', art: '⚔️', text: '造成5点伤害。连锁（本回合第2张）：额外造成5点伤害', effect: 'deal_5', chain: 2, chainEffect: 'deal_5', rarity: 'epic'},
  { id: 'war_epic_shield_slam', name: '盾牌猛击', cost: 1, type: 'spell', art: '🛡️', text: '造成伤害等于你的护甲值', effect: 'deal_armor', rarity: 'epic'},
  { id: 'war_epic_warhorn', name: '战争号角', cost: 5, type: 'spell', art: '📯', text: '获得8点护甲。连锁（本回合第3张）：额外获得8点护甲', effect: 'gain_armor_8', chain: 3, chainEffect: 'gain_armor_8', rarity: 'epic'},
  { id: 'war_epic_juggernaut', name: '战争机器', cost: 8, type: 'minion', attack: 8, hp: 8, art: '🤖', text: '嘲讽·战吼：对所有敌方随从造成3点伤害', taunt: true, battlecry: 'deal_3_all', rarity: 'legendary'},
  { id: 'dru_epic_overgrowth', name: '自然生长', cost: 1, type: 'spell', art: '🌱', text: '获得2点护甲，费用返还', effect: 'gain_armor_2', refund: 1, rarity: 'rare'},
  { id: 'dru_epic_wildfire', name: '野火燎原', cost: 3, type: 'spell', art: '🔥', text: '造成3点伤害。连锁（本回合第2张）：额外造成3点伤害', effect: 'deal_3', chain: 2, chainEffect: 'deal_3', rarity: 'epic'},
  { id: 'dru_epic_ironbark_2', name: '铁木壁垒', cost: 4, type: 'spell', art: '🌳', text: '获得8点护甲，费用返还', effect: 'gain_armor_8', refund: 1, rarity: 'rare'},
  { id: 'dru_epic_ancient_engine', name: '古树引擎', cost: 6, type: 'minion', attack: 5, hp: 7, art: '🌳', text: '野兽·嘲讽·战吼：抽1张牌', race: 'beast', taunt: true, battlecry: 'draw_1', rarity: 'epic'},

  // --- Warlock Sacrifice / Priest Light (Iter 29) ---
  { id: 'warlock_dark_pact', name: '黑暗契约', cost: 1, type: 'spell', art: '🩸', text: '自伤2点，抽2张牌', effect: 'self_hurt_2_draw_2', rarity: 'rare'},
  { id: 'warlock_soul_tap', name: '灵魂虹吸', cost: 2, type: 'spell', art: '💀', text: '造成5点伤害，你恢复等量生命', effect: 'siphon_5', rarity: 'rare'},
  { id: 'warlock_fel_flame', name: '邪能烈焰', cost: 3, type: 'spell', art: '🔥', text: '对所有敌人造成3点伤害，你受到3点反噬', effect: 'fel_flame', rarity: 'epic'},
  { id: 'warlock_discard_pact', name: '弃誓', cost: 2, type: 'spell', art: '🗑️', text: '弃1张牌，抽3张牌', effect: 'discard_1_draw_3', rarity: 'rare'},
  { id: 'warlock_soul_burn', name: '灵魂燃烧', cost: 4, type: 'spell', art: '💥', text: '造成8点伤害，弃1张牌', effect: 'deal_8_discard_1', rarity: 'epic'},
  { id: 'warlock_doom_call', name: '末日召唤', cost: 5, type: 'spell', art: '🌀', text: '自伤5点，召唤一个5/5地狱火魔', effect: 'self_hurt_5_summon_55', rarity: 'epic'},
  { id: 'warlock_epic_demonheart', name: '恶魔之心', cost: 6, type: 'minion', attack: 6, hp: 6, art: '😈', text: '恶魔·嘲讽·战吼：自伤4点，抽2张牌', race: 'demon', taunt: true, battlecry: 'self_hurt_4_draw_2', rarity: 'epic'},
  { id: 'warlock_epic_nether', name: '虚空之门', cost: 7, type: 'spell', art: '🌌', text: '自伤6点，造成12点伤害', effect: 'self_hurt_6_deal_12', rarity: 'legendary'},
  { id: 'priest_epic_lightbomb', name: '圣光炸弹', cost: 5, type: 'spell', art: '💫', text: '对所有敌人造成4点伤害', effect: 'flamestrike', rarity: 'epic'},
  { id: 'priest_epic_divine_wrath', name: '神圣之怒', cost: 4, type: 'spell', art: '⚡', text: '造成6点伤害，你恢复6点生命', effect: 'deal_6_heal_6', rarity: 'epic'},
  { id: 'priest_epic_mass_dispel', name: '群体驱散', cost: 3, type: 'spell', art: '✨', text: '驱散敌方英雄与所有敌方随从身上的增益减益', effect: 'mass_dispel', rarity: 'rare'},
  { id: 'priest_epic_heal_burst', name: '圣愈爆发', cost: 2, type: 'spell', art: '💚', text: '恢复8点生命，抽1张牌', effect: 'heal_8_draw_1', rarity: 'rare'},

  // --- Rogue Combo / Stealth (Iter 30) ---
  { id: 'ro_epic_quick_poison', name: '淬毒连击', cost: 1, type: 'spell', art: '🗡️', text: '造成3点伤害。连锁（本回合第2张）：额外造成3点伤害', effect: 'deal_3', chain: 2, chainEffect: 'deal_3', rarity: 'rare'},
  { id: 'ro_epic_shadow_chain', name: '暗影连环', cost: 3, type: 'spell', art: '⛓️', text: '造成4点伤害。连锁（本回合第2张）：额外抽2张牌', effect: 'deal_4', chain: 2, chainEffect: 'draw_2', rarity: 'epic'},
  { id: 'ro_epic_poison_storm', name: '毒刃风暴', cost: 4, type: 'spell', art: '💨', text: '对所有敌方随从造成3点伤害。连锁（本回合第3张）：额外造成3点伤害', effect: 'deal_3_all', chain: 3, chainEffect: 'deal_3_all', rarity: 'epic'},
  { id: 'ro_epic_ghost_step', name: '幽灵步法', cost: 2, type: 'spell', art: '👻', text: '获得4点护甲。连锁（本回合第2张）：额外抽1张牌', effect: 'gain_armor_4', chain: 2, chainEffect: 'draw_1', rarity: 'rare'},
  { id: 'ro_epic_lethal_potion', name: '致命药剂', cost: 2, type: 'spell', art: '🧪', text: '使敌人中毒5层。连锁（本回合第2张）：额外中毒3层', effect: 'poison_face_5', chain: 2, chainEffect: 'poison_3', rarity: 'epic'},
  { id: 'ro_epic_shadow_assassin', name: '影袭大师', cost: 5, type: 'minion', attack: 5, hp: 5, art: '🗡️', text: '潜行·战吼：抽2张牌', stealth: true, battlecry: 'draw_2', rarity: 'legendary'},

  // --- Paladin Holy / Buff Aura (Iter 31) ---
  { id: 'pal_epic_holy_veil', name: '圣光结界', cost: 3, type: 'spell', art: '🛡️', text: '使所有友方随从获得+1/+1', effect: 'buff_all_1_1', rarity: 'rare'},
  { id: 'pal_epic_divine_armor', name: '神圣护甲', cost: 2, type: 'spell', art: '✨', text: '获得4点护甲', effect: 'gain_armor_4', rarity: 'rare'},
  { id: 'pal_epic_light_judgment', name: '圣光审判', cost: 4, type: 'spell', art: '⚖️', text: '造成6点伤害，恢复6点生命', effect: 'deal_6_heal_6', rarity: 'epic'},
  { id: 'pal_epic_holy_radiance', name: '圣光普照', cost: 5, type: 'spell', art: '☀️', text: '对所有敌方随从造成3点伤害，恢复所有友方角色3点生命', effect: 'holy_nova_3', rarity: 'epic'},
  { id: 'pal_epic_blessed_guard', name: '崇高守卫', cost: 6, type: 'spell', art: '🏰', text: '获得8点护甲并抽1张牌', effect: 'gain_armor_8_draw_1', rarity: 'epic'},
  { id: 'pal_epic_light_avatar', name: '圣光化身', cost: 8, type: 'minion', attack: 7, hp: 7, art: '👼', text: '圣盾·嘲讽·战吼：使所有友方随从+2/+2', divineShield: true, taunt: true, battlecry: 'buff_all_2_2', rarity: 'legendary'},

  // --- Shaman Overload / Totem (Iter 32) ---
  { id: 'sa_epic_lightning_overload', name: '雷霆过载', cost: 3, type: 'spell', art: '⚡', text: '造成8点伤害，过载2', effect: 'deal_8', overload: 2, rarity: 'rare'},
  { id: 'sa_epic_mana_tide', name: '法力潮汐', cost: 3, type: 'spell', art: '🌊', text: '抽2张牌', effect: 'draw_2', rarity: 'rare'},
  { id: 'sa_epic_storm_blast', name: '风暴轰炸', cost: 5, type: 'spell', art: '⛈️', text: '对所有敌人造成4点伤害，过载1', effect: 'deal_4_all', overload: 1, rarity: 'epic'},
  { id: 'sa_epic_earth_giant', name: '大地巨人', cost: 6, type: 'minion', attack: 8, hp: 8, art: '🗿', text: '嘲讽', taunt: true, rarity: 'epic'},
  { id: 'sa_epic_totem_warchief', name: '图腾酋长', cost: 7, type: 'minion', attack: 5, hp: 6, art: '🛕', text: '战吼：使所有友方随从+2/+2', battlecry: 'buff_all_2_2', rarity: 'epic'},
  { id: 'sa_epic_ancestral_giant', name: '先祖化身', cost: 8, type: 'minion', attack: 7, hp: 7, art: '🌌', text: '风怒·嘲讽', windfury: true, taunt: true, rarity: 'legendary'},

  // --- Neutral Legendaries (Iter 34) ---
  { id: 'neu_epic_ancient_dragon', name: '远古巨龙', cost: 7, type: 'minion', attack: 8, hp: 8, art: '🐉', text: '战吼：对所有敌方随从造成3点伤害', battlecry: 'deal_3_all', rarity: 'legendary'},
  { id: 'neu_epic_time_lord', name: '时间主宰', cost: 6, type: 'minion', attack: 4, hp: 6, art: '⏳', text: '战吼：抽2张牌', battlecry: 'draw_2', rarity: 'legendary'},
  { id: 'neu_epic_void_queen', name: '虚空女王', cost: 8, type: 'minion', attack: 6, hp: 8, art: '🌑', text: '嘲讽·战吼：获得8点护甲', taunt: true, battlecry: 'gain_armor_8', rarity: 'legendary'},
  { id: 'neu_epic_storm_avatar', name: '风暴化身', cost: 9, type: 'minion', attack: 7, hp: 7, art: '⛈️', text: '风怒·战吼：对所有敌人造成2点伤害', windfury: true, battlecry: 'deal_2_all', rarity: 'legendary'},
  { id: 'neu_epic_judgment_angel', name: '审判天使', cost: 7, type: 'minion', attack: 5, hp: 8, art: '😇', text: '圣盾·战吼：恢复8点生命', divineShield: true, battlecry: 'heal_8', rarity: 'legendary'},
  { id: 'neu_epic_world_tree', name: '世界之树', cost: 10, type: 'minion', attack: 8, hp: 8, art: '🌳', text: '嘲讽·战吼：召唤两个2/2树人', taunt: true, battlecry: 'summon_two_2_2', rarity: 'legendary'},

  // --- Curse card (Iter 35) ---
  { id: 'curse_decrepit', name: '朽木诅咒', cost: 2, type: 'spell', art: '💀', text: '无效果。携带时占据手牌与抽牌空间', effect: null, rarity: 'common'},

  { id: 'curse_wound', name: '伤痛诅咒', cost: 0, type: 'spell', art: '🩸', text: '抽到时受到2点伤害。占据手牌空间', effect: null, drawnHp: 2, rarity: 'common'},
  { id: 'curse_mire', name: '泥沼诅咒', cost: 2, type: 'spell', art: '🟤', text: '打出时：向牌组加入1张朽木诅咒', effect: 'curse_mire', rarity: 'common'},
];

// ===================== CLASS DEFINITIONS =====================
const CLASSES = {
  mage: {
    name: '法师', portrait: '🧙', portraitImg: 'assets/portrait-mage.jpg', color: '#4169E1', hp: 30,
    archetypes: ['法术流', '元素流', '控制流'],
    heroPower: { name: '火焰冲击', cost: 2, type: 'mage', description: '对任意目标造成1点伤害' },
    starterDeck: ['guardsman','stone_golem','archer','healer','card_drawer','arcane_missiles','holy_light','lightning_bolt','fireball','arcane_intellect','arcane_wyrm','mage_apprentice','magic_missile','mage_scorch','mana_wraith','mage_frost_bolt','scout','mage_mana_wyrm','polymorph','spellblade','torch_bearer','mage_crystal_guard','mage_sorcerer','mage_firestorm','freeze_elem','mage_frost_giant'],
    cardPool: ['arcane_missiles','fireball','blizzard','flamestrike','pyroblast','polymorph','arcane_intellect','spellblade','water_elemental','mirror_entity','freeze_elem','card_drawer','healer','stone_golem','lightning_bolt','arcane_wyrm','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','arcane_scholar','mana_surge','spell_mastery','inspiring_leader','abyss_lord','titan_earthguard','mage_spark','mage_apprentice','mage_frost_bolt','mage_flame_walker','mage_mana_bind','mage_arcane_explosion','mage_fireball_2','mage_crystal_guard','mage_archmage_2','mage_firestorm','mage_sorcerer','mage_frost_giant','mage_scorch','mage_mana_wyrm','mage_time_warp','disc_mage','echo_dagger','evo_frost','evo_legend','boost_fireball','boost_blizzard',
    'mag_frost_nova','mag_arcane_blast',
      'mage_epic_manaflood','mage_epic_meteor','epic_twilight_dragon','epic_void_giant',
    'mage_sorcerer_2',
    'mage_epic_combustion',
    'mage_arcane_echo',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'spell_power_1',
  },
  warrior: {
    name: '战士', portrait: '⚔️', portraitImg: 'assets/portrait-warrior.jpg', color: '#B22222', hp: 30,
    archetypes: ['武器流', '护甲流', '快攻流'],
    heroPower: { name: '全副武装', cost: 2, type: 'warrior', description: '获得2点护甲' },
    starterDeck: ['guardsman','stone_golem','orc_grunt','berserker','wolf','war_hammer','rusty_knife','healer','shield_bearer','ogre','armor_smith','war_iron_skin','war_pierce','battle_axe','frostwolf_grunt','war_shield_maiden','war_cleave','war_berserker_2','war_axe_2','war_shield_bash','war_ironbark','war_legion','war_iron_golem','war_colossus','chain_fire','war_rage_charge'],
    cardPool: ['war_hammer','flame_sword','doom_blade','shield_bearer','ogre','war_golem','berserker','orc_grunt','guardsman','stone_golem','undead_knight','cultist','iron_bastion','frostwolf_grunt','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','mithril_barrier','armor_smith','inspiring_leader','abyss_lord','titan_earthguard','war_pierce','war_armor_up','war_shield_maiden','war_cleave','war_iron_skin','war_berserker_2','war_shield_bash','war_ironbark','war_battle_cry','war_axe_2','war_legion','war_iron_golem','war_rage_charge','war_armored_soldier','war_colossus','evo_knight','evo_guardian','echo_shield','chain_guard','chain_fire',
    'war_shield_block','war_battle_rage','war_frothing','war_grommash',
      'war_epic_bastion','war_epic_execution','epic_twilight_dragon','epic_void_giant',
    'war_epic_execution_2',
    'war_epic_shield_slam',
    'war_epic_warhorn',
    'war_epic_juggernaut',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'armor_start',
  },
  hunter: {
    name: '猎人', portrait: '🏹', portraitImg: 'assets/portrait-hunter.jpg', color: '#228B22', hp: 30,
    archetypes: ['野兽流', '快攻流', '亡语流'],
    heroPower: { name: '稳固射击', cost: 2, type: 'hunter', description: '对敌方英雄造成2点伤害' },
    starterDeck: ['wolf','murloc','archer','blood_imp','charge_knight','lightning_bolt','rusty_knife','berserker','ogre','fan_of_knives','hun_trap','hun_dog','hun_steady','hun_marksman','hun_wolf_pack','hun_hawk','hun_master','hun_crossbow','hun_beast_call','tundra_rhino','pack_alpha','beast_king','hun_multi_shot','hun_tiger','windfury_harpy','storm_falcon'],
    cardPool: ['wolf','murloc','archer','charge_knight','windfury_harpy','blood_imp','fan_of_knives','lightning_bolt','berserker','ogre','sylvanas','loot_hoarder','storm_falcon','tundra_rhino','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','beast_king','pack_alpha','inspiring_leader','abyss_lord','titan_earthguard','hun_steady','hun_trap','hun_dog','hun_marksman','hun_beast_call','hun_wolf_pack','hun_hawk','hun_master','hun_crossbow','hun_beast_king_2','hun_multi_shot','hun_tiger','hun_scout_2','hun_eagle_horn','hun_mammoth','evo_beast_tamer','reb_serpent','disc_hunter','echo_dagger',
    'hun_rapid_fire','hun_tracking','hun_cobra','hun_pack_leader','hun_kill_shot','hun_bear','hun_spirit_beast','hun_elephant',
    'hun_deadly_shot','hun_savannah','hun_poison_arrow','hun_venom_trap',
      'epic_twilight_dragon','epic_void_giant',
    'hun_alpha_king',
    'hun_stampede',
    'hun_trap_master',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'beast_master',
  },
  paladin: {
    name: '圣骑士', portrait: '🛡️', portraitImg: 'assets/portrait-paladin.jpg', color: '#FFD700', hp: 30,
    archetypes: ['圣盾流', '报告兵流', '增益流'],
    heroPower: { name: '援军', cost: 2, type: 'paladin', description: '召唤一个1/1白银之手新兵' },
    starterDeck: ['guardsman','stone_golem','healer','paladin_knight','shield_bearer','holy_light','consecration','archer','card_drawer','wolf','pal_squire','pal_blessing','pal_divine_shield','pal_knight_2','pal_heal_prayer','pal_consecration_2','pal_sword','pal_aurora','pal_sun_guard','pal_tirion','pal_bless_army','pal_shieldbearer_2','pal_hammer_wrath','pal_champion','pal_guardian_2','guardian_of_kings'],
    cardPool: ['paladin_knight','healer','holy_light','consecration','shield_bearer','guardsman','equality','circle_healing','stone_golem','archer','card_drawer','sylvanas','lightbringer','guardian_of_kings','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','inspiring_leader','abyss_lord','titan_earthguard','pal_blessing','pal_squire','pal_divine_shield','pal_knight_2','pal_heal_prayer','pal_consecration_2','pal_sword','pal_aurora','pal_sun_guard','pal_tirion','pal_bless_army','pal_shieldbearer_2','pal_hammer_wrath','pal_champion','pal_guardian_2','evo_priest','reb_phoenix','disc_paladin','echo_shield','evo_guardian',
    'pal_might','pal_zealot','pal_guardian_3','pal_light_2','pal_righteousness','pal_champion_2',
    'pal_consecrate','pal_holy_guardian',
      'pal_epic_light','pal_epic_crusade','epic_twilight_dragon','epic_void_giant',
    'pal_epic_holy_veil',
    'pal_epic_divine_armor',
    'pal_epic_light_judgment',
    'pal_epic_holy_radiance',
    'pal_epic_blessed_guard',
    'pal_epic_light_avatar',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'divine_protection',
  },
  priest: {
    name: '牧师', portrait: '🙏', portraitImg: 'assets/portrait-priest.jpg', color: '#9370DB', hp: 32,
    archetypes: ['治疗流', '暗影流', '控制流'],
    heroPower: { name: '次级治疗', cost: 2, type: 'priest', description: '恢复任意目标2点生命' },
    starterDeck: ['guardsman','stone_golem','northshire','northshire','healer','holy_smite','soul_purify','power_word_shield','circle_healing','card_drawer','pri_cleric','pri_smite_2','pri_heal_2','pri_shadow_word','pri_light_well','pri_mass_heal_2','pri_holy_nova_2','pri_guardian','pri_resurrect','pri_shadow_master','pri_divine','pri_holy_fire_2','pri_psychic','pri_guardian_angel','pri_mind_blast','holy_nova'],
    cardPool: ['holy_smite','power_word_shield','northshire','soul_purify','holy_nova','holy_fire','circle_healing','healer','light_pope','holy_light','guardsman','stone_golem','card_drawer','sylvanas','lightbringer','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','abyss_lord','titan_earthguard','inspiring_leader','pri_smite_2','pri_heal_2','pri_shadow_word','pri_cleric','pri_light_well','pri_mass_heal_2','pri_holy_nova_2','pri_guardian','pri_resurrect','pri_shadow_master','pri_divine','pri_holy_fire_2','pri_psychic','pri_guardian_angel','pri_mind_blast','evo_priest','reb_undead','reb_ghost','disc_paladin','boost_blizzard',
    'pri_shadow_pain','pri_holy_shield','pri_spirit_priest','pri_mind_spike','pri_holy_champion','pri_shadow_madness',
      'epic_twilight_dragon','epic_void_giant',
    'pri_shadow_word_death',
    'pri_epic_power_infusion',
    'pri_epic_shadow_form',
    'priest_epic_lightbomb',
    'priest_epic_divine_wrath',
    'priest_epic_mass_dispel',
    'priest_epic_heal_burst',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'light_well',
  },
  warlock: {
    name: '术士', portrait: '😈', portraitImg: 'assets/portrait-warlock.jpg', color: '#8B008B', hp: 30,
    archetypes: ['恶魔流', '自残流', '弃牌流'],
    heroPower: { name: '生命分流', cost: 2, type: 'warlock', description: '受到2点伤害，抽一张牌' },
    starterDeck: ['blood_imp','guardsman','stone_golem','murloc','archer','lightning_bolt','holy_light','fan_of_knives','berserker','ogre','war_void_walker','war_imp','war_drain','war_demon','war_hellfire','war_drain_life','war_imp_king','war_corruption','war_shadow_bolt','war_doomguard','war_pit_lord','war_lifedrain','war_demonlord','war_fel_dog','war_soul_drain','death_stalker'],
    cardPool: ['blood_imp','death_stalker','undead_knight','cultist','sylvanas','deathwing','mind_control','faceless','lightning_bolt','fan_of_knives','berserker','ogre','wolf','murloc','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','abyss_lord','titan_earthguard','inspiring_leader','war_drain','war_imp','war_demon','war_hellfire','war_drain_life','war_imp_king','war_corruption','war_shadow_bolt','war_doomguard','war_pit_lord','war_lifedrain','war_demonlord','war_fel_dog','war_soul_drain','war_void_walker','reb_undead','reb_ghost','reb_phoenix','evo_summoner','chain_fire',
    'war_soulfire','war_felguard','war_darkbargain','war_shadowflame','war_infernal','war_demonheart',
    'war_shadow_bolt_2','war_voidcaller',
      'epic_twilight_dragon','epic_void_giant',
    'warlock_dark_pact',
    'warlock_soul_tap',
    'warlock_fel_flame',
    'warlock_discard_pact',
    'warlock_soul_burn',
    'warlock_doom_call',
    'warlock_epic_demonheart',
    'warlock_epic_nether',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'regen',
  },
  rogue: {
    name: '盗贼', portrait: '🗡️', portraitImg: 'assets/portrait-rogue.jpg', color: '#20B2AA', hp: 28,
    archetypes: ['连击流', '毒药流', '潜行流'],
    heroPower: { name: '致命药膏', cost: 2, type: 'rogue', description: '装备一把1/2匕首' },
    starterDeck: ['guardsman','stone_golem','archer','healer','card_drawer','backstab','sin_strike','eviscerate','fan_knives','sap','poison_blade','shadow_step','stealth_knife','sprint','combo_strike','bribery','master_poisoner','rogue_legend','evo_knight','echo_dagger','chain_fire','neutral_kobold','magic_missile','scout','mana_wraith','battle_axe'],
    cardPool: ['backstab','sin_strike','eviscerate','fan_knives','sap','poison_blade','stealth_knife','sprint','combo_strike','shadow_step','bribery','master_poisoner','rogue_legend','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','inspiring_leader','abyss_lord','titan_earthguard','evo_knight','echo_dagger','chain_fire','ro_shiv','ro_poison_bite','ro_shadow_strike','ro_blade_flurry','ro_ambush','ro_sprint_2','ro_stealth_ally','ro_assassin','ro_poison_master','ro_combo_master','ro_bounty_hunter','ro_shadow_master','ro_poison_knife','ro_dagger_dancer','ro_cutthroat','ro_thief',
    'ro_cold_blood','ro_sinister_strike','ro_evasion','ro_master_of_disguise','ro_assassinate_2','ro_perdition','ro_vanish','ro_legend_2',
    'ro_backstab','ro_sap',
      'ro_epic_toxic','ro_epic_shadowy','epic_twilight_dragon','epic_void_giant',
    'ro_epic_quick_poison',
    'ro_epic_shadow_chain',
    'ro_epic_poison_storm',
    'ro_epic_ghost_step',
    'ro_epic_lethal_potion',
    'ro_epic_shadow_assassin',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'double_battlecry',
  },
  druid: {
    name: '德鲁伊', portrait: '🌿', portraitImg: 'assets/portrait-druid.jpg', color: '#4CAF50', hp: 32,
    archetypes: ['野兽流', '自然法术流', '护甲成长流'],
    heroPower: { name: '野性印记', cost: 2, type: 'druid', description: '获得2点护甲' },
    starterDeck: ['guardsman','stone_golem','wolf','archer','healer','claw','bite','wild_growth','ironbark','mark_wild','moonfire','treant_call','nourish','ancient_guard','forest_king','starfall','pack_alpha','beast_king','tundra_rhino','evo_beast_tamer','reb_serpent','chain_fire','magic_missile','mana_wraith','torch_bearer','battle_axe'],
    cardPool: ['claw','bite','wild_growth','ironbark','mark_wild','moonfire','nourish','treant_call','pack_alpha','ancient_guard','forest_king','starfall','wolf','tundra_rhino','beast_king','hun_pack_alpha','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','inspiring_leader','abyss_lord','titan_earthguard','evo_beast_tamer','reb_serpent','chain_fire','dr_moonfire_2','dr_wild_power','dr_nature_force','dr_starfire_2','dr_jungle_ward','dr_bark_skin','dr_swipe','dr_vine','dr_bear_form','dr_guardian_2','dr_apprentice','dr_seer','dr_ancien','dr_elder','dr_wolf_rider','dr_root',
    'dru_growth','dru_savage_roar','dru_swift','dru_force_nature','dru_ancient_guardian','dru_cenarius',
      'dru_epic_wildswarm','dru_epic_savage','epic_twilight_dragon','epic_void_giant',
    'dru_epic_overgrowth',
    'dru_epic_wildfire',
    'dru_epic_ironbark_2',
    'dru_epic_ancient_engine',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'beast_master',
  },
  shaman: {
    name: '萨满', portrait: '🌩️', portraitImg: 'assets/portrait-shaman.jpg', color: '#5DADE2', hp: 30,
    archetypes: ['图腾流', '元素流', '过载流'],
    heroPower: { name: '图腾召唤', cost: 2, type: 'shaman', description: '召唤一个1/1冲锋幽灵狼' },
    starterDeck: ['guardsman','stone_golem','archer','healer','card_drawer','frost_shock','totem_power','rock_hammer','flame_blast','spirit_wolf','earth_shield','lava_burst','overload_lightning','overload_missiles','overload_wolf','windfury_totem','totem_army','elem_surge','storm_giant','freeze_elem','water_elemental','lightning_storm','evo_frost','chain_fire','magic_missile','scout'],
    cardPool: ['frost_shock','totem_power','rock_hammer','flame_blast','spirit_wolf','lightning_storm','windfury_totem','earth_shield','lava_burst','storm_giant','totem_army','elem_surge','lightning_bolt','freeze_elem','water_elemental','overload_lightning','overload_missiles','overload_wolf','scout','torch_bearer','voodoo_doctor','mana_wraith','armored_knight','battle_axe','magic_missile','boulderfist_ogre','spellbreaker','argent_commander','guardian_king','ancient_warrior','archmage','inspiring_leader','abyss_lord','titan_earthguard','evo_frost','chain_fire','reb_phoenix','sa_lightning_2','sa_heal_totem','sa_storm_fury','sa_totem_boost','sa_elem_blast','sa_wild_strike','sa_totem_legion','sa_chain_lightning','sa_frost_shock_2','sa_fire_elemental','sa_tide_priest','sa_thunder_herald','sa_wind_totem','sa_earth_elemental','sa_magma','sa_storm_watcher',
    'sha_rockbiter','sha_healing_rain','sha_totem_carver','sha_elem_destruction','sha_break_armor','sha_confusion',
      'epic_twilight_dragon','epic_void_giant',
    'sa_epic_elemental_wrath',
    'sa_epic_totem_master',
    'sa_epic_lightning_overload',
    'sa_epic_mana_tide',
    'sa_epic_storm_blast',
    'sa_epic_earth_giant',
    'sa_epic_totem_warchief',
    'sa_epic_ancestral_giant',
    'neu_epic_ancient_dragon',
    'neu_epic_time_lord',
    'neu_epic_void_queen',
    'neu_epic_storm_avatar',
    'neu_epic_judgment_angel',
    'neu_epic_world_tree'],
    signature: 'spell_power_1',
  },
}

// ===================== PASSIVE TREASURES (RELICS) =====================
const PASSIVE_TREASURES = [
  { id: 'plus_1_1', name: '强化水晶', description: '你的所有随从获得+1/+1', icon: '💎', effect: 'plus_1_1' },
  { id: 'spell_cost_1', name: '法术聚焦', description: '你的法术牌费用-1（不低于1）', icon: '🔮', effect: 'spell_cost_1' },
  { id: 'extra_draw', name: '洞察之眼', description: '每场战斗开始多抽1张牌', icon: '👁️', effect: 'extra_draw' },
  { id: 'regen', name: '再生之力', description: '每回合结束时恢复1点生命', icon: '💚', effect: 'regen' },
  { id: 'thorns', name: '荆棘之甲', description: '受到伤害时对攻击者造成1点伤害', icon: '🌵', effect: 'thorns', rarity: 'common'},{ id: 'fire_aura', name: '灼热光环', description: '回合结束时对敌方造成1点伤害', icon: '🔥', effect: 'fire_aura', rarity: 'common'},{ id: 'double_gold', name: '贪婪之戒', description: '战斗胜利获得的金币翻倍', icon: '💍', effect: 'double_gold', rarity: 'common'},{ id: 'armor_start', name: '坚甲护盾', description: '每场战斗开始获得3点护甲', icon: '🛡️', effect: 'armor_start' },
  { id: 'spell_power_1', name: '法术强化', description: '法术伤害+1', icon: '✨', effect: 'spell_power' },
  { id: 'extra_mana_start', name: '法力宝石', description: '第一回合获得1个额外法力', icon: '🔷', effect: 'extra_mana_start' },
  { id: 'beast_master', name: '驯兽师', description: '你的野兽随从获得+1/+1', icon: '🐾', effect: 'beast_master' },
  { id: 'divine_protection', name: '圣光护体', description: '你的随从出场时获得圣盾', icon: '😇', effect: 'divine_protection' },
  { id: 'double_battlecry', name: '战吼回响', description: '战吼效果触发两次', icon: '🔄', effect: 'double_battlecry' },
  { id: 'cost_reduction', name: '廉价令牌', description: '所有手牌费用-1（不低于1）', icon: '🏷️', effect: 'cost_reduction' },
  { id: 'light_well', name: '神圣之泉', description: '回合结束时，你恢复2点生命', icon: '☀️', effect: 'light_well' },
];

// ===================== ACTIVE TREASURE CARDS =====================
const ACTIVE_TREASURES = [
  { id: 'treasure_sword', name: '宝藏之剑', cost: 3, type: 'weapon', attack: 4, durability: 3, art: '⚔️', text: '超模武器' },
  { id: 'treasure_shield', name: '宝藏之盾', cost: 3, type: 'minion', attack: 0, hp: 8, art: '🛡️', text: '嘲讽·圣盾', taunt: true, divineShield: true },
  { id: 'treasure_blast', name: '宝藏冲击', cost: 3, type: 'spell', art: '💥', text: '造成5点伤害，抽一张牌', effect: 'deal_5_draw_1' },
  { id: 'treasure_summon', name: '召唤法典', cost: 4, type: 'spell', art: '📜', text: '召唤两个3/3随从', effect: 'summon_two_3_3' },
  { id: 'treasure_mind', name: '意志宝石', cost: 3, type: 'spell', art: '🧠', text: '获得一个敌方随从的控制权', effect: 'mind_control' },
  { id: 'treasure_heal', name: '生命之泉', cost: 1, type: 'spell', art: '💧', text: '恢复8点生命', effect: 'heal_8' },
  { id: 'treasure_inferno', name: '地狱火', cost: 3, type: 'spell', art: '🌋', text: '对所有敌方随从造成3点伤害', effect: 'deal_3_all' },
  { id: 'treasure_insight', name: '洞察卷轴', cost: 1, type: 'spell', art: '📜', text: '抽三张牌', effect: 'draw_3' },
  { id: 'treasure_ironbark', name: '铁树皮术', cost: 2, type: 'spell', art: '🌳', text: '获得8点护甲', effect: 'gain_armor_8' },
  { id: 'treasure_warcry', name: '战吼号角', cost: 3, type: 'spell', art: '📯', text: '使所有友方随从+2/+2', effect: 'buff_all_2_2' },
  { id: 'treasure_frost_nova', name: '冰霜新星', cost: 2, type: 'spell', art: '❄️', text: '冻结所有敌方随从', effect: 'freeze_all' },
  { id: 'treasure_bolt', name: '天界惊雷', cost: 2, type: 'spell', art: '⚡', text: '造成5点伤害', effect: 'deal_5' },
  { id: 'treasure_dragon', name: '巨龙之魂', cost: 5, type: 'minion', attack: 7, hp: 7, art: '🐉', text: '龙·嘲讽', race: 'dragon', taunt: true },
  { id: 'treasure_hourglass', name: '时光沙漏', cost: 2, type: 'spell', art: '⏳', text: '抽三张牌（回响：本回合可再次打出）', effect: 'draw_3', echo: true },
  { id: 'treasure_vortex', name: '虚空漩涡', cost: 4, type: 'spell', art: '🌀', text: '对所有敌人造成4点伤害', effect: 'deal_4_all' },
  { id: 'treasure_blessing', name: '神圣庇护', cost: 3, type: 'spell', art: '😇', text: '所有友方随从+3/+3', effect: 'buff_all_3_3' },
  { id: 'treasure_power', name: '力量图腾', cost: 2, type: 'spell', art: '🪨', text: '获得8点护甲', effect: 'gain_armor_8' },
  { id: 'treasure_phoenix', name: '涅槃凤凰', cost: 4, type: 'minion', attack: 4, hp: 4, art: '🔥', text: '复生（以4点生命复活）·战吼：恢复4点生命', battlecry: 'heal_4', rebirth: true, rebirthHp: 4 },
  { id: 'treasure_storm', name: '风暴之眼', cost: 3, type: 'spell', art: '🌪️', text: '对所有敌方随从造成3点伤害，抽一张牌', effect: 'deal_3_draw_1' },
  { id: 'treasure_titan', name: '泰坦之拳', cost: 6, type: 'minion', attack: 8, hp: 8, art: '👊', text: '嘲讽', taunt: true },
];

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

const RELICS = [
  { id: 'extra_card', name: '占卜宝珠', icon: '🔮', desc: '每场战斗开始多抽1张牌', effect: 'extra_draw', rarity: 'common'},{ id: 'thorns', name: '荆棘之甲', icon: '🌵', desc: '受到伤害时对攻击者造成1点伤害', effect: 'thorns', rarity: 'common'},
  { id: 'heal_turn', name: '再生之鳞', icon: '🟢', desc: '每回合恢复1点生命', effect: 'regen', rarity: 'common'},{ id: 'extra_mana', name: '法力宝石', icon: '💎', desc: '每场战斗第1回合获得1个额外法力', effect: 'extra_mana_start', rarity: 'epic'},{ id: 'strength', name: '力量符文', icon: '💪', desc: '所有随从获得+1攻击力', effect: 'strength', rarity: 'epic'},{ id: 'vitality', name: '生命之心', icon: '❤️', desc: '最大生命值+10', effect: 'max_hp', rarity: 'epic'},{ id: 'coin_start', name: '幸运金币', icon: '🪙', desc: '每场战斗获得1枚幸运币(0费+1法力)', effect: 'coin_start', rarity: 'common'},{ id: 'spell_power', name: '奥术之眼', icon: '👁️', desc: '法术伤害+1', effect: 'spell_power', rarity: 'common'},{ id: 'double_gold', name: '贪婪之戒', icon: '💍', desc: '战斗胜利获得的金币翻倍', effect: 'double_gold', rarity: 'common'},
  { id: 'fire_aura', name: '灼热光环', icon: '🔥', desc: '回合结束时对敌方造成1点伤害', effect: 'fire_aura', rarity: 'common'},
  { id: 'battlecry_boost', name: '战吼勋章', icon: '📯', desc: '你的战吼随从获得+1/+1', effect: 'battlecry_boost', rarity: 'rare'},{ id: 'taunt_bulk', name: '嘲讽壁垒', icon: '🏰', desc: '你的嘲讽随从获得+0/+2', effect: 'taunt_bulk', rarity: 'common'},{ id: 'divine_shield_attack', name: '圣盾之力', icon: '⚔️', desc: '你的圣盾随从+1攻击力', effect: 'divine_shield_attack', rarity: 'common'},{ id: 'deathrattle_draw', name: '亡语之书', icon: '📖', desc: '你的随从死亡时，抽1张牌', effect: 'deathrattle_draw', rarity: 'rare'},{ id: 'first_play_discount', name: '先手优势', icon: '⚡', desc: '每回合第一张牌费用-1（不低于0）', effect: 'first_play_discount', rarity: 'common'},{ id: 'minion_cost_1', name: '随从大师', icon: '🐉', desc: '你的随从牌费用-1（不低于1）', effect: 'minion_cost_1', rarity: 'rare'},{ id: 'crit_strike', name: '暴击之刃', icon: '💥', desc: '你的随从攻击时有30%概率造成双倍伤害', effect: 'crit_strike', rarity: 'rare'},{ id: 'lifesteal', name: '吸血獠牙', icon: '🩸', desc: '你的随从造成伤害时，恢复一半伤害值的生命', effect: 'lifesteal', rarity: 'rare'},{ id: 'echo_relic', name: '回响之笛', icon: '🎶', desc: '每回合第一张法术牌打出后回到手牌', effect: 'echo_relic', rarity: 'rare'},{ id: 'overload_discount', name: '过载掌握', icon: '⚡', desc: '你的过载随从费用-1（不低于0）', effect: 'overload_discount', rarity: 'common'},{ id: 'beast_cost', name: '野兽亲和', icon: '🐾', desc: '你的野兽随从费用-1（不低于0）', effect: 'beast_cost', rarity: 'rare'},{ id: 'start_draw_2', name: '智慧典籍', icon: '📚', desc: '每场战斗开始多抽2张牌', effect: 'extra_draw_2', rarity: 'rare'},{ id: 'gold_each_battle', name: '黄金护符', icon: '💰', desc: '每场战斗胜利获得3金币', effect: 'gold_each_battle', rarity: 'common'},{ id: 'max_mana_plus', name: '法力之心', icon: '🔷', desc: '最大法力上限+1（上限11）', effect: 'max_mana_plus', rarity: 'epic'},{ id: 'thorns_2', name: '荆棘王座', icon: '🌵', desc: '受到伤害时对攻击者造成2点伤害', effect: 'thorns_2', rarity: 'rare'},{ id: 'regen_2', name: '再生圣物', icon: '🟢', desc: '每回合结束恢复2点生命', effect: 'regen_2', rarity: 'rare'},{ id: 'spell_power_2', name: '大法师之眼', icon: '🔮', desc: '法术伤害+2', effect: 'spell_power_2', rarity: 'rare'},{ id: 'fire_aura_2', name: '烈焰王冠', icon: '👑', desc: '回合结束时对敌方造成3点伤害', effect: 'fire_aura_2', rarity: 'rare'},{ id: 'armor_turn', name: '岩甲之心', icon: '🪨', desc: '每回合开始获得1点护甲', effect: 'armor_turn', rarity: 'common'},{ id: 'charge_boost', name: '迅捷之翼', icon: '🪽', desc: '你的冲锋随从获得+1/+1', effect: 'charge_boost', rarity: 'common'},{ id: 'heal_on_kill', name: '杀戮治疗', icon: '⚔️', desc: '击杀敌方随从时恢复2点生命', effect: 'heal_on_kill', rarity: 'rare'},{ id: 'shop_discount', name: '商人印章', icon: '🏷️', desc: '商店卡牌价格-20%', effect: 'shop_discount', rarity: 'common'},{ id: 'evolve_boost', name: '进化之心', icon: '✨', desc: '每场战斗进化次数+1', effect: 'evolve_boost', rarity: 'rare'},{ id: 'spell_power_3', name: '奥秘之源', icon: '🔮', desc: '法术伤害+3', effect: 'spell_power_3', rarity: 'epic'},{ id: 'extra_draw_3', name: '命运卷轴', icon: '📜', desc: '每场战斗开始多抽3张牌', effect: 'extra_draw_3', rarity: 'epic'},{ id: 'regen_3', name: '生命之环', icon: '🟢', desc: '每回合结束恢复3点生命', effect: 'regen_3', rarity: 'epic'},{ id: 'thorns_3', name: '荆棘圣域', icon: '🌵', desc: '受到伤害时对攻击者造成3点伤害', effect: 'thorns_3', rarity: 'epic'},{ id: 'fire_aura_3', name: '末日之焰', icon: '🔥', desc: '回合结束时对敌方造成4点伤害', effect: 'fire_aura_3', rarity: 'epic'},{ id: 'hero_power_free', name: '战神之怒', icon: '⚔️', desc: '英雄技能费用为0', effect: 'hero_power_free', rarity: 'epic'},{ id: 'first_play_free', name: '起手大师', icon: '♠️', desc: '每回合第一张牌免费打出', effect: 'first_play_free', rarity: 'epic'},{ id: 'boss_gold', name: '首领之印', icon: '👑', desc: '击败首领时额外获得30金币', effect: 'boss_gold', rarity: 'rare'},{ id: 'start_shield', name: '圣盾徽章', icon: '😇', desc: '战斗开始时，你的英雄获得1层圣盾', effect: 'start_shield', rarity: 'rare'},{ id: 'spell_halve', name: '法术共鸣', icon: '🔮', desc: '你的法术牌费用减半（向上取整）', effect: 'spell_halve', rarity: 'epic'},{ id: 'wisdom_scroll', name: '智慧卷轴', icon: '📜', desc: '每回合开始额外抽1张牌', effect: 'extra_draw', rarity: 'common'},{ id: 'greedy_heart', name: '贪婪之心', icon: '💰', desc: '每场战斗胜利额外获得20金币', effect: 'extra_gold', rarity: 'rare'},{ id: 'life_spring', name: '生命泉', icon: '💧', desc: '每回合开始恢复2点生命', effect: 'regen_2', rarity: 'rare'},{ id: 'power_totem', name: '力量图腾', icon: '🗿', desc: '你的随从攻击力+1', effect: 'minion_attack_1', rarity: 'common'},{ id: 'spellburst_amulet', name: '法术迸发护符', icon: '🔮', desc: '你的随从获得法术迸发（施放法术后+1/+1）', effect: 'spellburst_aura', rarity: 'rare'},{ id: 'relic_dragon_scale', name: '龙鳞护体', icon: '🐲', desc: '每回合开始获得3点护甲', effect: 'dragon_scale', rarity: 'rare'},{ id: 'relic_mana_spring', name: '法力之泉', icon: '⛲', desc: '每回合开始额外获得1点能量', effect: 'mana_spring', rarity: 'epic'},{ id: 'relic_hex_doll', name: '咒术人偶', icon: '🎎', desc: '每回合开始使敌人获得1层虚弱', effect: 'hex_doll', rarity: 'epic'},{ id: 'relic_poison_heart', name: '剧毒之心', icon: '💚', desc: '你施加的中毒层数额外+2', effect: 'poison_heart', rarity: 'epic'},{ id: 'relic_brutal_axe', name: '蛮力战斧', icon: '🪓', desc: '你造成的伤害额外+2', effect: 'brutal_axe', rarity: 'rare'},{ id: 'relic_giant_heart', name: '泰坦之心', icon: '❤️‍🔥', desc: '最大生命值+20', effect: 'giant_heart', rarity: 'epic'},

  { id: 'boss_shadow_crown', name: '暗影王冠', icon: '👑', desc: '每回合开始对敌人造成3点伤害', effect: 'shadow_crown', rarity: 'boss'},
  { id: 'boss_soul_prism', name: '灵魂棱镜', icon: '💠', desc: '每回合开始恢复5点生命', effect: 'soul_prism', rarity: 'boss'},
  { id: 'boss_void_grasp', name: '虚空之握', icon: '🖤', desc: '每回合开始使敌人获得2层易伤', effect: 'void_grasp', rarity: 'boss'},
  { id: 'boss_obsidian_armor', name: '黑曜甲胄', icon: '🪨', desc: '每回合开始获得8点护甲', effect: 'obsidian_armor', rarity: 'boss' },
  { id: 'boss_arcane_overflow', name: '奥术洪流', icon: '🌀', desc: '每回合开始获得2点额外能量', effect: 'arcane_overflow', rarity: 'boss' },
  { id: 'boss_withering_aura', name: '凋零光环', icon: '☠️', desc: '每回合开始使敌人获得2层中毒', effect: 'withering_aura', rarity: 'boss' },
];

// ===================== META PROGRESSION (局外肉鸽) =====================
const META_UPGRADES = [{ id: 'max_hp', name: '生命强化', icon: '❤️', desc: '每级初始最大生命值+4', maxLevel: 25, costs: [3,6,9,12,15,18,21,24,27,30,33,36,39,42,45,48,51,54,57,60,63,66,69,72,75] },
  { id: 'start_gold', name: '初始金币', icon: '💰', desc: '每级初始金币+12', maxLevel: 25, costs: [4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100] },
  { id: 'start_armor', name: '初始护甲', icon: '🛡️', desc: '每级每场战斗开始+2护甲', maxLevel: 25, costs: [5,9,13,17,21,25,29,33,37,41,45,49,53,57,61,65,69,73,77,81,85,89,93,97,101] },
  { id: 'first_draw', name: '先手抽牌', icon: '🃏', desc: '每级第一回合多抽1张牌（受手牌上限约束）', maxLevel: 10, costs: [8,14,20,26,32,38,44,50,56,62] },
  { id: 'start_relic', name: '初始遗物', icon: '🎁', desc: '每级冒险开始时获得1件随机遗物的概率+20%', maxLevel: 5, costs: [10,16,22,28,34] },
  { id: 'first_mana', name: '法力涌动', icon: '🔷', desc: '每级第一回合+1法力', maxLevel: 10, costs: [8,14,20,26,32,38,44,50,56,62] },
  { id: 'hero_power_discount', name: '英雄觉醒', icon: '⚡', desc: '每级英雄技能费用-1（最低1费）', maxLevel: 5, costs: [12,18,24,30,36] },
  { id: 'rare_luck', name: '幸运之触', icon: '🍀', desc: '每级稀有奖励概率+6%', maxLevel: 25, costs: [5,9,13,17,21,25,29,33,37,41,45,49,53,57,61,65,69,73,77,81,85,89,93,97,101] },
  { id: 'card_upgrade', name: '卡牌强化', icon: '⚒️', desc: '每级冒险开始时多升级1张起始牌', maxLevel: 25, costs: [10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105,110,115,120,125,130] },
  { id: 'start_rare', name: '稀有开卡', icon: '💎', desc: '每级选卡奖励稀有/史诗出现率+6%', maxLevel: 25, costs: [8,13,18,23,28,33,38,43,48,53,58,63,68,73,78,83,88,93,98,103,108,113,118,123,128] },
  { id: 'rest_heal_boost', name: '生命之泉', icon: '💧', desc: '每级酒馆休息时额外恢复2点生命', maxLevel: 25, costs: [6,11,16,21,26,31,36,41,46,51,56,61,66,71,76,81,86,91,96,101,106,111,116,121,126] },
  { id: 'start_evolve', name: '进化大师', icon: '⚡', desc: '每级每场战斗进化次数+1', maxLevel: 25, costs: [12,17,22,27,32,37,42,47,52,57,62,67,72,77,82,87,92,97,102,107,112,117,122,127,132] },
  { id: 'heal_per_battle', name: '战意恢复', icon: '🩹', desc: '每级每场战斗胜利后恢复2点生命', maxLevel: 25, costs: [8,13,18,23,28,33,38,43,48,53,58,63,68,73,78,83,88,93,98,103,108,113,118,123,128] },
  { id: 'max_hand', name: '手牌扩容', icon: '🃏', desc: '每级最大手牌+1（上限15）', maxLevel: 10, costs: [15,21,27,33,39,45,51,57,63,69] },
  { id: 'card_refund', name: '卡牌回收', icon: '♻️', desc: '每级移除卡牌时返还2金币', maxLevel: 10, costs: [10,16,22,28,34,40,46,52,58,64] },
  { id: 'boss_reward', name: '战利品大师', icon: '👑', desc: '每级首领奖励多1张可选卡牌', maxLevel: 5, costs: [20,30,40,50,60] },
  { id: 'spell_cost_down', name: '法术精通', icon: '📜', desc: '每级法术牌费用-1（最低1费）', maxLevel: 5, costs: [16,26,36,46,56] },
  { id: 'shop_discount', name: '商店折扣', icon: '🛒', desc: '每级商店价格-3%（最低半价）', maxLevel: 25, costs: [6,11,16,21,26,31,36,41,46,51,56,61,66,71,76,81,86,91,96,101,106,111,116,121,126] },
];

const CHALLENGE_MODS = [
  { id: 'challenge_wounds', name: '伤痕累累', icon: '🩸', desc: '敌人生命+15%、攻击+15%', shardBonus: 0.4 },
  { id: 'challenge_anemia', name: '贫血诅咒', icon: '🩹', desc: '初始最大生命-20%', shardBonus: 0.4 },
  { id: 'challenge_poverty', name: '财富诅咒', icon: '💸', desc: '初始金币-30', shardBonus: 0.2 },
  { id: 'challenge_weakness', name: '虚弱之印', icon: '🌀', desc: '每回合法力-1', shardBonus: 0.3 },
  { id: 'challenge_cursed', name: '诅咒缠身', icon: '💀', desc: '开局牌组加入2张诅咒牌', shardBonus: 0.3 },
  { id: 'challenge_armored', name: '荆棘之墙', icon: '🛡️', desc: '敌人每回合开始时获得2点护甲', shardBonus: 0.3 },
  { id: 'challenge_feeble', name: '基础薄弱', icon: '📉', desc: '初始法力上限-1', shardBonus: 0.3 },
  { id: 'challenge_greed', name: '贪婪诅咒', icon: '💰', desc: '商店所有价格+30%', shardBonus: 0.2 },];

const STARTING_BONUSES = [
  { id: 'gold', name: '赏金令', icon: '💰', desc: '开始时获得30金币' },
  { id: 'hp', name: '生命精华', icon: '❤️', desc: '最大生命值+8' },
  { id: 'relic', name: '神秘遗物', icon: '🎁', desc: '获得1件随机遗物' },
  { id: 'rare_card', name: '稀有卡牌', icon: '🃏', desc: '牌组加入1张稀有卡' },
  { id: 'upgrade', name: '强化锤', icon: '⚒️', desc: '随机升级1张起始牌' },
  { id: 'armor', name: '护甲卷轴', icon: '🛡️', desc: '每场战斗开始+3护甲' },
  { id: 'draw', name: '洞察之眼', icon: '👁️', desc: '每场战斗第一回合多抽1张' },
  { id: 'mana', name: '法力核心', icon: '🔷', desc: '第一回合+1法力' },
];

const ACT_NAMES = ['第一幕 · 幽暗密林', '第二幕 · 暗影深渊', '第三幕 · 虚空裂境', '第四幕 · 虚空之巅'];
const ACT_SUB = ['黑暗森林', '暗影深渊', '虚空裂境', '虚空之巅'];
const NODE_TYPES = {
  battle: { icon: '⚔️', label: '战斗', color: '#c0392b' },
  elite: { icon: '💀', label: '精英战', color: '#8e44ad' },
  shop: { icon: '💰', label: '商店', color: '#27ae60' },
  event: { icon: '❓', label: '事件', color: '#e67e22' },
  rest: { icon: '🍺', label: '酒馆', color: '#3498db' },
  treasure: { icon: '🎁', label: '宝箱', color: '#f1c40f' },
  boss: { icon: '👑', label: '首领', color: '#c0392b' },
  tutorial_1: { icon: '📖', label: '教学关', color: '#f1c40f' },
  tutorial_2: { icon: '📖', label: '教学关', color: '#f1c40f' },
};

const EVENTS = [
  {
    title: '神秘商人', act: 1,
    text: '一位披着斗篷的商人向你展示一瓶发光的药水。"50金币，这瓶药水能让你在冒险中恢复全部生命。" 他微笑道。',
    choices: [
      { text: '购买药水（花费50金币）', cond: g => g.gold >= 50, action: g => { g.gold -= 50; g.player.maxHp += 5; g.player.hp = g.player.maxHp; log('你喝下药水，全身焕然一新！最大生命值+5'); } },
      { text: '抢夺药水', cond: g => true, action: g => { const dmg = Math.floor(Math.random()*8)+5; g.player.hp -= dmg; log(`商人反击！你受到${dmg}点伤害`); g.gold += 30; log('但你抢到了30金币'); } },
      { text: '离开', cond: g => true, action: g => { log('你转身离去'); } },
    ]
  },
  {
    title: '受伤的旅人', act: 1,
    text: '路旁躺着一位受伤的旅人，他似乎快死了。你可以帮助他，或者搜刮他身上仅剩的财物。',
    choices: [
      { text: '为他疗伤（消耗5点生命）', cond: g => g.player.hp > 5, action: g => { g.player.hp -= 5; g.gold += 40; log('旅人紧紧握住你的手，塞给你40金币作为答谢'); } },
      { text: '搜刮他的财物', cond: g => true, action: g => { g.gold += 25; log('你从旅人身上翻出25金币，心中隐隐不安'); } },
      { text: '继续赶路', cond: g => true, action: g => { log('你不予理会，继续前行'); } },
    ]
  },
  {
    title: '远古祭坛', act: 3,
    text: '你发现了一座发光的远古祭坛。祭坛上刻着古老的符文，似乎可以通过献祭获得力量。',
    choices: [
      { text: '以血为祭（消耗8点生命，获得遗物）', cond: g => g.player.hp > 8, action: g => { g.player.hp -= 8; grantRelic(g); log('祭坛符文亮起刺目红光，一件遗物从虚空中浮现！'); } },
      { text: '献上金币（消耗40金币，升级一张牌）', cond: g => g.gold >= 40, action: g => { g.gold -= 40; g.pendingUpgrade = true; log('金币沉入祭坛，符文闪烁，选择一张卡牌接受祝福'); } },
      { text: '离开祭坛', cond: g => true, action: g => { log('你尊重古老的力量，转身离开'); } },
    ]
  },
  {
    title: '魔法泉眼', act: 1,
    text: '一股清澈的魔法泉水从地下涌出。饮用它可以恢复生命，但你也可以将其收集起来留待后用。',
    choices: [
      { text: '饮用泉水（恢复15点生命）', cond: g => true, action: g => { const heal = Math.min(15, g.player.maxHp - g.player.hp); g.player.hp += heal; log(`清凉的泉水流入体内，你恢复了${heal}点生命`); } },
      { text: '收集泉水（牌组加入2枚幸运币）', cond: g => true, action: g => { g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); log('你将泉水灌入瓶中，获得2张幸运币'); } },
      { text: '两者都要（失去10金币）', cond: g => g.gold >= 10, action: g => { g.gold -= 10; const heal = Math.min(10, g.player.maxHp - g.player.hp); g.player.hp += heal; g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); log(`你恢复了${heal}点生命并获得1张幸运币`); } },
    ]
  },
  {
    title: '流浪的铁匠', act: 2,
    text: '一位流浪的铁匠提出可以强化你的武器（升级一张武器牌），或者你也可以花金币购买他的护甲。',
    choices: [
      { text: '强化武器（升级一张随机武器牌）', cond: g => g.player.deck.some(c => c.type === 'weapon'), action: g => { const weapons = g.player.deck.filter(c => c.type === 'weapon'); if (weapons.length) { const w = weapons[Math.floor(Math.random()*weapons.length)]; w.upgraded = true; w.attack = (w.attack||0)+1; w.durability = (w.durability||0)+1; log(`${w.name}被强化了！`); } } },
      { text: '购买护甲（消耗25金币，获得3点护甲）', cond: g => g.gold >= 25, action: g => { g.gold -= 25; g.player.armor += 3; log('铁匠为你披上一件坚固的护甲，获得3点护甲'); } },
      { text: '告别铁匠', cond: g => true, action: g => { log('你向铁匠道别'); } },
    ]
  },
  {
    title: '神秘宝箱', act: 2,
    text: '你在路边发现一个布满灰尘的宝箱，锁已经锈迹斑斑。你可以尝试打开它，但要小心陷阱。',
    choices: [
      { text: '强行撬开（可能触发陷阱）', cond: g => true, action: g => { if (Math.random() < 0.5) { g.gold += 60; log('宝箱里装满了金币！获得60金币'); } else { const dmg = Math.floor(Math.random()*6)+4; g.player.hp -= dmg; log(`陷阱触发！你受到${dmg}点伤害，但还是拿到了20金币`); g.gold += 20; } } },
      { text: '用钥匙技巧开启（消耗10金币）', cond: g => g.gold >= 10, action: g => { g.gold -= 10; g.gold += 50; log('你巧妙地打开了宝箱，获得50金币'); } },
      { text: '离开', cond: g => true, action: g => { log('你决定不冒险，继续前行'); } },
    ]
  },
  {
    title: '冒险者营地', act: 2,
    text: '你来到一个冒险者营地，篝火旁坐着几位旅人。他们提供各种服务。',
    choices: [
      { text: '购买治疗（花费30金币，恢复15点生命）', cond: g => g.gold >= 30, action: g => { g.gold -= 30; g.player.hp = Math.min(g.player.maxHp, g.player.hp + 15); log('营地医师为你疗伤，恢复15点生命'); } },
      { text: '购买强化（花费50金币，随机升级一张牌）', cond: g => g.gold >= 50, action: g => { g.gold -= 50; g.pendingUpgrade = true; log('营地锻造师为你强化卡牌'); } },
      { text: '休息（恢复5点生命）', cond: g => true, action: g => { g.player.hp = Math.min(g.player.maxHp, g.player.hp + 5); log('你在篝火旁休息，恢复5点生命'); } },
    ]
  },
  {
    title: '时空裂隙', act: 3,
    text: '一道扭曲的时空裂隙出现在你面前，里面传来未知的能量。进入可能获得强大的力量，也可能迷失在时空之中。',
    choices: [
      { text: '进入裂隙（消耗10点生命，获得一件遗物）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; grantRelic(g); log('你穿越时空裂隙，在虚空中获得了一件遗物！'); } },
      { text: '汲取能量（获得40金币和1张随机牌）', cond: g => true, action: g => { g.gold += 40; log('你汲取了裂隙的能量，获得40金币'); } },
      { text: '绕行', cond: g => true, action: g => { log('你小心翼翼地绕过裂隙，继续冒险'); } },
    ]
  },
  {
    title: '诅咒宝箱', act: 2,
    text: '你发现了一个散发着不祥气息的宝箱。直觉告诉你打开它会有代价，但里面可能有珍贵的东西...',
    choices: [
      { text: '强行开启（消耗6点生命，获得一张稀有卡牌）', cond: g => g.player.hp > 6, action: g => {
        g.player.hp -= 6;
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`宝箱中被诅咒的 ${card.name} 加入了你的牌组`);
      } },
      { text: '解除诅咒（消耗30金币）', cond: g => g.gold >= 30, action: g => {
        g.gold -= 30;
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你安全地获取了 ${card.name}`);
      } },
      { text: '离开宝箱', cond: g => true, action: g => { log('你明智地离开了'); } },
    ]
  },
  {
    title: '许愿池', act: 2,
    text: '清澈的池水映出你的面容。传说向池中投入金币，愿望就会实现...',
    choices: [
      { text: '许愿力量（消耗25金币，随机升级一张牌）', cond: g => g.gold >= 25, action: g => {
        g.gold -= 25;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const card = upgradable[Math.floor(Math.random() * upgradable.length)];
          card.upgraded = true;
          if (card.type === 'minion') { card.attack = (card.attack||0)+1; card.hp = (card.hp||0)+1; }
          else if (card.type === 'spell' && card.cost > 0) card.cost = Math.max(0, card.cost - 1);
          else if (card.type === 'weapon') { card.attack = (card.attack||0)+1; card.durability = (card.durability||0)+1; }
          log(`${card.name} 被许愿池祝福！`);
        } else { log('没有可升级的卡牌，金币沉入池底...'); }
      } },
      { text: '许愿财富（消耗10金币，获得随机宝物）', cond: g => g.gold >= 10, action: g => {
        g.gold -= 10;
        g.gold += Math.floor(Math.random() * 40) + 15;
        log('池水泛起金光，你获得了金币！');
      } },
      { text: '许愿健康（消耗15金币，恢复20点生命）', cond: g => g.gold >= 15, action: g => {
        g.gold -= 15;
        const heal = Math.min(20, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`你恢复了${heal}点生命`);
      } },
      { text: '离开', cond: g => true, action: g => { log('你离开了许愿池'); } },
    ]
  },
  {
    title: '黑暗交易', act: 2,
    text: '一个戴着兜衫的神秘人低声说："我可以给你力量，但你必须付出代价..."',
    choices: [
      { text: '交换生命（失去10生命，获得一个遗物）', cond: g => g.player.hp > 10, action: g => {
        g.player.hp -= 10;
        grantRelic(g);
        log('黑暗的力量涌入，你获得了一件遗物');
      } },
      { text: '交换卡牌（删除3张牌，获得2张稀有牌）', cond: g => g.player.deck.length > 3, action: g => {
        for (let i = 0; i < 3; i++) g.player.deck.pop();
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        for (let i = 0; i < 2; i++) {
          const card = pool[Math.floor(Math.random() * pool.length)];
          g.player.deck.push({ ...card, uid: uid() });
        }
        log('你完成了黑暗交易');
      } },
      { text: '拒绝交易', cond: g => true, action: g => { log('你拒绝了黑暗的诱惑'); } },
    ]
  },
  {
    title: '迷路的冒险者', act: 1,
    text: '一位迷路的冒险者向你求助。作为回报，他可以分享地图信息或给你一些补给。',
    choices: [
      { text: '分享补给（获得15金币和1张牌）', cond: g => true, action: g => {
        g.gold += 15;
        const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`冒险者给了你 ${card.name} 和15金币`);
      } },
      { text: '请求指路（恢复10点生命）', cond: g => true, action: g => {
        const heal = Math.min(10, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`冒险者为你疗伤，恢复${heal}点生命`);
      } },
      { text: '抢夺他的装备', cond: g => true, action: g => {
        const dmg = Math.floor(Math.random() * 6) + 3;
        g.player.hp -= dmg;
        g.gold += 35;
        log(`冒险者反抗！你受到${dmg}点伤害，但抢到了35金币`);
      } },
    ]
  },
  {
    title: '时空裂隙', act: 3,
    text: '空间在你面前扭曲，一个闪光的裂隙悬浮在空中。你能感受到其中蕴含的强大能量，但靠近它也充满危险。',
    choices: [
      { text: '进入裂隙（随机正负面效果）', cond: g => g.player.hp > 5, action: g => {
        const roll = Math.random();
        if (roll < 0.35) {
          g.player.maxHp += 5; g.player.hp = g.player.maxHp;
          log('时空能量强化了你！最大生命值+5');
        } else if (roll < 0.65) {
          for (let i = 0; i < 2; i++) {
            const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
            g.player.deck.push({ ...card, uid: uid() });
          }
          log('裂隙中飘出2张卡牌！');
        } else {
          const dmg = Math.floor(Math.random() * 8) + 5;
          g.player.hp -= dmg;
          log(`时空能量失控！你受到${dmg}点伤害`);
        }
      } },
      { text: '在远处观察（获得10金币）', cond: g => true, action: g => {
        g.gold += 10;
        log('你安全地观察了裂隙，获得10金币');
      } },
      { text: '绕道而行', cond: g => true, action: g => { log('你避开了裂隙'); } },
    ]
  },
  {
    title: '遗忘的卷轴', act: 3,
    text: '一卷落满灰尘的卷轴半埋在泥土中。上面的文字已模糊，但能感受到残留的魔法能量。',
    choices: [
      { text: '阅读卷轴（随机获得1张史诗牌，但失去5生命）', cond: g => g.player.hp > 5, action: g => {
        g.player.hp -= 5;
        const epics = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        const card = epics[Math.floor(Math.random() * epics.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`卷轴化为 ${card.name}！`);
      } },
      { text: '抄录卷轴（花费20金币，获得1张稀有牌）', cond: g => g.gold >= 20, action: g => {
        g.gold -= 20;
        const rares = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = rares[Math.floor(Math.random() * rares.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你抄录了 ${card.name}`);
      } },
      { text: '卖掉卷轴（获得25金币）', cond: g => true, action: g => {
        g.gold += 25;
        log('你把卷轴卖给了路过的商人');
      } },
    ]
  },
  {
    title: '角斗场', act: 2,
    text: '一座废弃的角斗场中回荡着远古的战吼。中央的火盆邀请你接受挑战。',
    choices: [
      { text: '接受挑战（战斗：1/1随从，胜则获2张牌+30金）', cond: g => g.player.hp > 8, action: g => {
        g.player.hp -= 4;
        for (let i = 0; i < 2; i++) {
          const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
          g.player.deck.push({ ...card, uid: uid() });
        }
        g.gold += 30;
        log('你在角斗场中获胜！获得2张牌和30金币');
      } },
      { text: '只是搜刮（获得15金币）', cond: g => true, action: g => {
        g.gold += 15;
        log('你在角落找到了15金币');
      } },
      { text: '离开', cond: g => true, action: g => { log('你离开了角斗场'); } },
    ]
  },
  {
    title: '炼金术士的帐篷', act: 2,
    text: '一位炼金术士正在帐篷里忙碌。桌上摆满了五颜六色的药剂。"想要力量？那就帮我试一瓶吧！"',
    choices: [
      { text: '喝蓝色药剂（可能恢复或受伤）', cond: g => true, action: g => {
        if (Math.random() < 0.6) {
          const heal = Math.min(20, g.player.maxHp - g.player.hp);
          g.player.hp += heal;
          log(`药剂生效！恢复${heal}点生命`);
        } else {
          const dmg = Math.floor(Math.random() * 6) + 4;
          g.player.hp -= dmg;
          log(`药剂变质！受到${dmg}点伤害`);
        }
      } },
      { text: '喝红色药剂（随机升级1张牌或失去8生命）', cond: g => g.player.hp > 8, action: g => {
        if (Math.random() < 0.5) {
          const upgradable = g.player.deck.filter(c => !c.upgraded);
          if (upgradable.length > 0) {
            const card = upgradable[Math.floor(Math.random() * upgradable.length)];
            upgradeCard(card);
            log(`${card.name} 被强化了！`);
          } else { log('没有可升级的牌'); }
        } else {
          g.player.hp -= 8;
          log('药剂灼烧了你的身体！失去8点生命');
        }
      } },
      { text: '买下所有药剂（花费40金币，获得2张牌+升级1张）', cond: g => g.gold >= 40, action: g => {
        g.gold -= 40;
        for (let i = 0; i < 2; i++) {
          const rarePool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
          const card = rarePool[Math.floor(Math.random() * rarePool.length)];
          if (card) g.player.deck.push({ ...card, uid: uid() });
        }
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const c = upgradable[Math.floor(Math.random() * upgradable.length)];
          upgradeCard(c);
          log(`炼金术士帮你强化了 ${c.name}！`);
        }
        log('你买下了全部药剂');
      } },
    ]
  },
  {
    title: '命运十字', act: 3,
    text: '小径在此分岔为三条路。一块古老的石碑刻着："选择命运，承担后果。"',
    choices: [
      { text: '财富之路（+50金币但-6生命）', cond: g => g.player.hp > 6, action: g => {
        g.player.hp -= 6; g.gold += 50;
        log('你踩过陷阱拿到了50金币');
      } },
      { text: '力量之路（升级1张牌+获得1张稀有牌）', cond: g => true, action: g => {
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const c = upgradable[Math.floor(Math.random() * upgradable.length)];
          upgradeCard(c);
          log(`${c.name} 被强化了`);
        }
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你获得了 ${card.name}`);
      } },
      { text: '命运之路（随机大奖励或大惩罚）', cond: g => g.player.hp > 10, action: g => {
        const roll = Math.random();
        if (roll < 0.3) { g.player.maxHp += 5; g.player.hp += 5; log('命运眷顾你！最大生命值+5'); }
        else if (roll < 0.55) { grantRelic(g); log('命运赐予你一件遗物！'); }
        else { g.player.hp -= 12; log('命运重击！失去12点生命'); }
      } },
    ]
  },
  {
    title: '精灵泉源', act: 1,
    text: '一座精灵泉水隐藏在密林深处。泉水散发着柔和的光芒，据说拥有净化与增幅的双重力量。',
    choices: [
      { text: '净化（删除1张牌，恢复15生命）', cond: g => g.player.deck.length > 1, action: g => {
        g.player.deck.splice(Math.floor(Math.random() * g.player.deck.length), 1);
        const heal = Math.min(15, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`泉水净化了你的牌组，恢复${heal}点生命`);
      } },
      { text: '增幅（花费20金币，所有随从获得+1/+1永久）', cond: g => g.gold >= 20, action: g => {
        g.gold -= 20;
        G.player.deck.forEach(c => { if (c.type === 'minion') { c.attack = (c.attack||0)+1; c.hp = (c.hp||0)+1; } });
        log('泉水增幅了你的随从牌！');
      } },
      { text: '取水（获得2张幸运币）', cond: g => true, action: g => {
        for (let i = 0; i < 2; i++) g.player.deck.push({ ...getCardData('the_coin'), uid: uid() });
        log('你收集了精灵泉水，获得2张幸运币');
      } },
    ]
  },
  {
    title: '古树之约', act: 1,
    text: '一棵参天古树的树皮上浮现出一张苍老的面孔："旅人，留下你的贡品，我将以森林之力回馈于你。"',
    choices: [
      { text: '献上10生命换取生命精华（最大生命+6）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; g.player.maxHp += 6; g.player.hp += 6; log('古树赐予你生命精华，最大生命+6'); } },
      { text: '献上20金币换取随机卡牌', cond: g => g.gold >= 20, action: g => { g.gold -= 20; const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)]; g.player.deck.push({ ...card, uid: uid() }); log(`古树赠予你 ${card.name}`); } },
      { text: '恭敬离开', cond: g => true, action: g => { log('古树微微晃动枝叶，似在道别'); } },
    ]
  },
  {
    title: '梦魇回廊', act: 2,
    text: '一条扭曲的回廊在你眼前展开。两侧的镜子映出不同的自己——一个伤痕累累，一个满载珍宝。',
    choices: [
      { text: '直面梦魇（六成几率强化一张牌，否则受5伤）', cond: g => true, action: g => {
        if (Math.random() < 0.6) {
          const upgradable = g.player.deck.filter(c => !c.upgraded);
          if (upgradable.length > 0) {
            const c = upgradable[Math.floor(Math.random() * upgradable.length)];
            upgradeCard(c);
            log(`你在梦魇中战胜了自己，${c.name} 被强化！`);
          } else {
            const heal = Math.min(10, g.player.maxHp - g.player.hp);
            g.player.hp += heal;
            log('你直面恐惧，内心变得强大（恢复10点生命）');
          }
        } else {
          g.player.hp -= 5;
          log('梦魇撕裂了你的意志，受到5点伤害');
        }
      } },
      { text: '打破镜子（获得25金币，但失去4生命）', cond: g => g.player.hp > 4, action: g => { g.player.hp -= 4; g.gold += 25; log('镜子碎片化为25金币'); } },
      { text: '离开回廊', cond: g => true, action: g => { log('你转身离去'); } },
    ]
  },
  {
    title: '虚空低语', act: 3,
    text: '虚空深处的低语在耳边回荡："抉择吧，凡人——以凡俗之物换取虚空之力，或拥抱永夜的馈赠。"',
    choices: [
      { text: '献上30金币换取强大卡牌', cond: g => g.gold >= 30, action: g => {
        g.gold -= 30;
        const pool = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`虚空赐予你 ${card.name}`);
      } },
      { text: '接受虚空之力（最大生命-3，获得一个遗物）', cond: g => g.player.hp > 3, action: g => { g.player.maxHp -= 3; if (g.player.hp > g.player.maxHp) g.player.hp = g.player.maxHp; grantRelic(g); log('虚空之力渗入你的身体，你获得了一件遗物'); } },
      { text: '拒绝低语', cond: g => true, action: g => { log('你捂住耳朵，快步离开'); } },
    ]
  },
  {
    title: '神秘书架', act: 2,
    text: '一间废弃书房里矗立着高大的书架，魔法卷轴与古老典籍在微光中低语。',
    choices: [
      { text: '研读典籍（发现一张稀有或史诗卡牌）', cond: g => true, action: g => {
        g.pendingDiscover = true;
        g.pendingDiscoverPool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        g.pendingDiscoverTitle = '发现一张卡牌';
        log('书架上泛起魔法光芒，典籍在你面前展开...');
      } },
      { text: '搜索书架（获得15金币）', cond: g => true, action: g => { g.gold += 15; log('你在书页之间找到了15金币'); } },
      { text: '离开书房', cond: g => true, action: g => { log('你轻轻合上门离去'); } },
    ]
  },
  {
    title: '符文祭坛', act: 2,
    text: '一座被藤蔓缠绕的石制祭坛矗立在空地中央，祭坛表面刻满古老的符文，隐约散发着血红色的微光。',
    choices: [
      { text: '献祭生命（失去10点生命，获得一件随机遗物）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; grantRelic(g); log('祭坛吸收了你的鲜血，一件遗物从光芒中浮现！'); } },
      { text: '献祭金币（花费40金币，升级一张随机牌）', cond: g => g.gold >= 40 && g.player.deck.some(c => !c.upgraded), action: g => {
        g.gold -= 40;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length) { const card = upgradable[Math.floor(Math.random()*upgradable.length)]; upgradeCard(card); log(`祭坛的力量注入了 ${card.name}！`); }
      } },
      { text: '离开祭坛', cond: g => true, action: g => { log('你不敢触碰这古老的力量，悄然离去'); } },
    ]
  },
  {
    title: '暗影商人', act: 2,
    text: '一个披着黑色斗篷的商人从阴影中走出，他的眼睛闪烁着诡异的紫光。"我这里有你想要的东西……不过，代价可不一般。"',
    choices: [
      { text: '以血换卡（失去8点生命，发现一张史诗卡）', cond: g => g.player.hp > 8, action: g => {
        g.player.hp -= 8;
        g.pendingDiscover = true;
        g.pendingDiscoverPool = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        g.pendingDiscoverTitle = '以血换卡';
        log('商人割开你的手掌，三张卡牌在血雾中浮现……');
      } },
      { text: '购买遗物（花费70金币，获得一件随机遗物）', cond: g => g.gold >= 70, action: g => { g.gold -= 70; grantRelic(g); log('商人递给你一件散发着微光的遗物'); } },
      { text: '离开', cond: g => true, action: g => { log('你摇摇头，商人消失在阴影中'); } },
    ]
  },
  {
    title: '神秘熔炉', act: 3,
    text: '一座巨大的熔炉散发着炽热的橙红色光芒，炉中燃烧着永不熄灭的魔法之火。旁边的铁砧上放着一把古老的锤子。',
    choices: [
      { text: '双重强化（花费50金币，升级两张随机牌）', cond: g => g.gold >= 50 && g.player.deck.filter(c => !c.upgraded).length >= 2, action: g => {
        g.gold -= 50;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        for (let i = 0; i < 2 && upgradable.length > 0; i++) {
          const idx = Math.floor(Math.random() * upgradable.length);
          const card = upgradable.splice(idx, 1)[0];
          upgradeCard(card);
        }
        log('熔炉的火焰淬炼了你的两张卡牌！');
      } },
      { text: '生命熔铸（花费30金币，最大生命值+5）', cond: g => g.gold >= 30, action: g => { g.gold -= 30; g.player.maxHp += 5; g.player.hp += 5; log('熔炉的火焰重塑了你的体魄，最大生命值+5！'); } },
      { text: '离开熔炉', cond: g => true, action: g => { log('你感受着熔炉的余温，继续前行'); } },
    ]
  },
];

// Helper: get card data by id
const CARD_MAP = {};
CARD_POOL.forEach(c => CARD_MAP[c.id] = c);

// 敌人专属卡：只登记进 CARD_MAP 供敌方卡组使用，**不进入玩家卡池**。
// 背景：第三幕「虚空领主」「元素领主」的卡组引用了 voidwalker / shadow_bolt /
// fire_elemental 三个从未定义的 id，而 battle.js 构建敌方牌堆时会静默丢弃取不到的卡，
// 导致这两个首领实际卡组缺牌、强度低于设计。此处补齐定义，且只使用既有且已实现的
// 关键词/效果（taunt、deal_3_face），避免引入新的未实现效果。
const ENEMY_ONLY_CARDS = [
  { id: 'voidwalker', name: '虚空行者', cost: 3, type: 'minion', attack: 3, hp: 3, rarity: 'rare', art: '👤', text: '嘲讽', taunt: true },
  { id: 'shadow_bolt', name: '暗影箭', cost: 2, type: 'spell', rarity: 'rare', art: '🌑', text: '造成3点伤害', effect: 'deal_3_face' },
  { id: 'fire_elemental', name: '火元素', cost: 4, type: 'minion', attack: 4, hp: 5, rarity: 'rare', art: '🔥', text: '' },
];
ENEMY_ONLY_CARDS.forEach(c => CARD_MAP[c.id] = c);

const COIN_CARD = { id: 'the_coin', name: '幸运币', cost: 0, type: 'spell', art: '🪙', text: '获得1个法力水晶', effect: 'gain_mana_1' };

function getCardData(id) {
  if (id === 'the_coin') return { ...COIN_CARD };
  return CARD_MAP[id] ? { ...CARD_MAP[id] } : null;
}

function getCardCost(card) {
  let cost = card.cost || 0;
  if (cost <= 0) return 0;
  // 第11轮：法术共鸣遗物——法术牌费用减半（向上取整）
  if (card.type === 'spell' && hasRelic('spell_halve')) cost = Math.ceil(cost / 2);
  // 第11轮：局外强化第17项——法术精通（每级法术牌费用-1，最低1费）
  if (card.type === 'spell' && typeof metaLevel === 'function') {
    const ms = metaLevel('spell_cost_down');
    if (ms > 0) cost = Math.max(1, cost - ms);
  }
  if (card.type === 'spell' && hasRelic('spell_cost_1')) cost -= 1;
  if (hasRelic('cost_reduction')) cost -= 1;
  if (card.type === 'minion' && hasRelic('minion_cost_1')) cost -= 1;
  if (card.overload && hasRelic('overload_discount')) cost -= 1;
  if (card.race === 'beast' && hasRelic('beast_cost')) cost -= 1;
  if (hasRelic('first_play_discount') && G.battle && !G.battle.firstCardPlayed) cost -= 1;
  // 第9轮新增遗物：起手大师（每回合第一张牌免费）
  if (hasRelic('first_play_free') && G.battle && !G.battle.firstCardPlayed) return 0;
  // 魔力增幅（影之诗）：每使用一张法术，此牌费用-1
  if (card.spellboost) {
    const boosted = getSpellboostedCost(card);
    cost = Math.min(cost, boosted);
  }
  return Math.max(0, cost);
}

function uid() { return Math.random().toString(36).substr(2, 9); }


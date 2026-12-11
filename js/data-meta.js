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

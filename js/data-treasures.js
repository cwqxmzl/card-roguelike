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

/* card-roguelike — 成长祝福（升级三选一）数据表
   数据与实现分离：本文件只声明「升级时三选一」的祝福条目，具体结算在 js/progression.js。

   字段约定（validate-data.js 会校验）：
     id        唯一标识
     name/icon/desc  文本与图标（渲染层统一 escapeHtml / textContent）
     rarity    common / rare / epic（决定出现权重，只允许这三个值）
     kind      max_hp / heal / gold / card / upgrade / relic / stat
     effect    仅 kind='stat' 使用：写入 G.perks 的持久效果 id（以 perk_ 开头）
     maxStacks 仅 kind='stat' 使用：最多叠加层数（达到上限后不再出现在三选一里）
     minLevel  可选：达到该等级后才可能出现
   持久效果 id 必须能在战斗实现层找到消费点（validate-data 的「效果字符串是否都有实现」）。 */

const LEVELUP_PERKS = [
  // ---- 普通（高频） ----
  { id: 'vitality', name: '生命涌流', icon: '❤️', rarity: 'common', kind: 'max_hp',
    amount: 8, heal: 8, desc: '最大生命值 +8，并立即回复 8 点生命' },
  { id: 'bandage', name: '战地包扎', icon: '🩹', rarity: 'common', kind: 'heal',
    ratio: 0.4, desc: '立即回复 40% 最大生命值' },
  { id: 'loot', name: '战利品', icon: '💰', rarity: 'common', kind: 'gold',
    amount: 45, desc: '立即获得 45 金币' },
  { id: 'iron_will', name: '钢铁意志', icon: '🛡️', rarity: 'common', kind: 'stat',
    effect: 'perk_armor', maxStacks: 5, desc: '每场战斗开始时获得 4 点护甲' },
  { id: 'insight', name: '洞察先机', icon: '👁️', rarity: 'common', kind: 'stat',
    effect: 'perk_draw', maxStacks: 3, desc: '每场战斗开始时多抽 1 张牌' },

  // ---- 稀有（中频） ----
  { id: 'supply', name: '战术补给', icon: '🃏', rarity: 'rare', kind: 'card',
    desc: '获得 1 张职业卡牌加入牌组' },
  { id: 'forge', name: '锻造大师', icon: '⚒️', rarity: 'rare', kind: 'upgrade',
    desc: '随机升级 1 张尚未升级的卡牌' },
  { id: 'war_horn', name: '战争号角', icon: '📯', rarity: 'rare', kind: 'stat',
    effect: 'perk_strength', maxStacks: 4, desc: '你召唤的随从获得 +1 攻击力' },
  { id: 'arcane_focus', name: '奥术专注', icon: '🔮', rarity: 'rare', kind: 'stat',
    effect: 'perk_spell', maxStacks: 4, desc: '法术伤害 +1' },
  { id: 'mana_surge', name: '魔力涌动', icon: '🔷', rarity: 'rare', kind: 'stat',
    effect: 'perk_mana', maxStacks: 3, desc: '每场战斗第 1 回合 +1 法力' },

  // ---- 史诗（低频，4 级后出现） ----
  { id: 'relic_gift', name: '遗物馈赠', icon: '🎁', rarity: 'epic', kind: 'relic',
    minLevel: 4, desc: '立即获得 1 件随机遗物' },
  { id: 'undying', name: '不灭意志', icon: '🌿', rarity: 'epic', kind: 'stat',
    effect: 'perk_regen', maxStacks: 4, minLevel: 3, desc: '每场战斗胜利后回复 5 点生命' },
  { id: 'lucky_coin', name: '幸运硬币', icon: '🍀', rarity: 'epic', kind: 'stat',
    effect: 'perk_fortune', maxStacks: 4, minLevel: 3, desc: '战斗胜利额外获得 8 金币' },
];
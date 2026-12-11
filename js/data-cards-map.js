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

function uid() { return rng().toString(36).substr(2, 9); }

// 通用 HTML 文本转义：任何来自存档 / 卡牌数据（可能被 localStorage 快照改写）的字符串，
// 在拼进 innerHTML 之前都必须先经过这里，否则会被当成标签解析（自注入面）。
// 只转义文本内容，不要用它处理颜色 / class 等结构值。
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

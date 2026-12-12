/* card-roguelike — data-anomalies module（冒险模式 2.0 M2）
   「异变」= 整局生效的规则修正，开局前从 3 个随机异变中选 1 个。
   纯数据：effect 字符串必须在实现层有真实消费点（qa/validate-data.js 的效果覆盖检查会校验）：
   - mana_battle_start / draw_battle_start / armor_battle_start → js/battle-turn.js startBattle
   - gold_battle_win / elite_bonus_choice → js/battle-misc.js onBattleWon
   - omen_risk → js/battle-turn.js（敌方生命）/ js/meta.js saveMetaProgress（碎晶倍率） */

const ANOMALIES = [
  {
    id: 'anomaly_mana',
    name: '魔力涌动',
    icon: '🔷',
    description: '每场战斗首回合额外获得 1 点法力',
    effect: 'mana_battle_start',
  },
  {
    id: 'anomaly_draw',
    name: '先见之明',
    icon: '👁️',
    description: '每场战斗起手多抽 1 张牌',
    effect: 'draw_battle_start',
  },
  {
    id: 'anomaly_armor',
    name: '磐石之躯',
    icon: '🪨',
    description: '每场战斗开始获得 6 点护甲',
    effect: 'armor_battle_start',
  },
  {
    id: 'anomaly_bounty',
    name: '悬赏令',
    icon: '🪙',
    description: '每场战斗胜利额外获得 8 金币',
    effect: 'gold_battle_win',
  },
  {
    id: 'anomaly_elite',
    name: '精英猎手',
    icon: '🏹',
    description: '精英战的卡牌奖励多 1 个选择',
    effect: 'elite_bonus_choice',
  },
  {
    id: 'anomaly_omen',
    name: '凶兆',
    icon: '🌑',
    description: '敌方生命 +10%，但通关 / 失败获得的碎晶 +25%',
    effect: 'omen_risk',
  },
];
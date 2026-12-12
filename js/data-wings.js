/* card-roguelike — data-wings module
   冒险模式 2.0：五翼远征的数据表。

   设计约束（见 docs/adventure-2.0.md）：
   - 每个翼 = 一段独立的冒险（生态 / 节点密度 / Boss 池 / 规则修正 / 视觉主题）。
   - bossPool 里的 id 必须与 js/data-bosses.js 一一对应（qa/validate-data.js 会校验）。
   - mod 是「翼规则修正」，在战斗开始时作用到敌方数值上；文本只做展示。
   - 本文件必须是纯数据：不读 localStorage、不调用 rng()，保证种子局可复现。 */

const WINGS = [
  {
    id: 'forest',
    name: '幽暗密林',
    subtitle: '第一翼 · 被遗忘的林地',
    icon: '🌲',
    theme: 'wing-forest',
    flavor: '树影在雾里移动，旧神的根须仍在呼吸。',
    rows: 7,
    nodePool: ['battle', 'battle', 'battle', 'event', 'shop', 'rest', 'treasure'],
    bossPool: ['boss_forest_1', 'boss_forest_2', 'boss_forest_3'],
    finalBoss: false,
    mod: { label: '无修正', enemyHpMult: 1, enemyAtkBonus: 0, enemyManaBonus: 0, enemyHandBonus: 0 },
  },
  {
    id: 'molten',
    name: '熔火深渊',
    subtitle: '第二翼 · 燃烧的裂谷',
    icon: '🔥',
    theme: 'wing-molten',
    flavor: '岩浆在脚下翻涌，每一次呼吸都带着硫磺味。',
    rows: 8,
    nodePool: ['battle', 'battle', 'battle', 'elite', 'event', 'shop', 'rest', 'treasure'],
    bossPool: ['boss_molten_1', 'boss_molten_2', 'boss_molten_3'],
    finalBoss: false,
    mod: { label: '熔火：敌方随从攻击 +1', enemyHpMult: 1.06, enemyAtkBonus: 1, enemyManaBonus: 0, enemyHandBonus: 0 },
  },
  {
    id: 'frost',
    name: '霜寂荒原',
    subtitle: '第三翼 · 冻土与低语',
    icon: '❄️',
    theme: 'wing-frost',
    flavor: '风把名字都冻住了，只剩雪下压着的低语。',
    rows: 8,
    nodePool: ['battle', 'battle', 'battle', 'elite', 'event', 'shop', 'rest', 'treasure'],
    bossPool: ['boss_frost_1', 'boss_frost_2', 'boss_frost_3'],
    finalBoss: false,
    mod: { label: '霜寂：敌方起手 +1 法力', enemyHpMult: 1.12, enemyAtkBonus: 1, enemyManaBonus: 1, enemyHandBonus: 0 },
  },
  {
    id: 'void',
    name: '虚空回廊',
    subtitle: '第四翼 · 没有尽头的走廊',
    icon: '🌀',
    theme: 'wing-void',
    flavor: '回廊尽头还是回廊，你的倒影先一步转身。',
    rows: 9,
    nodePool: ['battle', 'battle', 'battle', 'elite', 'event', 'shop', 'rest', 'treasure'],
    bossPool: ['boss_void_1', 'boss_void_2', 'boss_void_3'],
    finalBoss: false,
    mod: { label: '虚空：敌方生命与攻击提升', enemyHpMult: 1.18, enemyAtkBonus: 2, enemyManaBonus: 1, enemyHandBonus: 1 },
  },
  {
    id: 'astral',
    name: '星界终局',
    subtitle: '第五翼 · 裂境的尽头',
    icon: '🌌',
    theme: 'wing-astral',
    flavor: '群星在此熄灭，裂境之主正在等你。',
    rows: 9,
    nodePool: ['battle', 'battle', 'battle', 'elite', 'event', 'shop', 'rest', 'treasure'],
    bossPool: ['boss_astral_1', 'boss_astral_2', 'boss_astral_3'],
    finalBoss: true,
    mod: { label: '星界：敌方全面强化', enemyHpMult: 1.25, enemyAtkBonus: 3, enemyManaBonus: 2, enemyHandBonus: 1 },
  },
];

// 终局 Boss 固定（保证最终战是手工设计的多阶段首领，而不是随机抽到的普通 Boss）
const FINAL_BOSS_ID = 'boss_astral_3';
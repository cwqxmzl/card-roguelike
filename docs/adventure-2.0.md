# 冒险模式 2.0 设计文档

> 目标：不是「像」炉石传说冒险模式，而是在**章节结构、Boss 设计、战前构筑、表现层、可访问性与重玩性**上全面超过它。
> 约束：保留零依赖单文件交付（`index.html` 双击即玩）、现有 QA 体系（smoke / validate-data / fuzz / race / perf）与全部既有内容。

## 1. 为什么可以超过炉石冒险

炉石冒险模式强在「手工 Boss + 章节演出」，弱在**重复可玩性**与**构筑自由度**（大部分冒险是固定卡组线性关卡）。
本项目已有肉鸽骨架（随机分支地图、9 职业、遗物、事件、局内升级、局外强化），因此 2.0 的路线是：

**炉石的章节演出 × 肉鸽的随机重玩 × 卡牌构筑的深度，三者叠加。**

## 2. 五大支柱

### P1 五翼远征（Wings）
- 一局冒险 = 连续穿越 5 个「翼」，每翼有独立生态、节点密度、Boss 池与规则修正。
- 翼与翼之间插入「翼间营地」：回血 / 升级卡牌 / 三选一宝藏 / 查看下一翼情报。
- 每翼 3 名手工 Boss（随机轮换），最终翼固定终局 Boss；同一翼多周目体验不同。
- 冒险总览（Hub）屏幕：五翼进度、Boss 图鉴、难度星级，炉石章节选择页的体验。

### P2 Boss 2.0
每个 Boss 具备：
- **专属英雄技能**：每 N 回合自动结算（召唤 / 直伤 / 叠甲 / 抽牌 / 削弱），不再是纯数值怪。
- **多阶段**：血量阈值触发转阶段，全屏横幅 + 音效 + 阶段技能。
- **入场演出**：立绘 / 称号 / 台词 / 情报（机制说明 + 推荐应对），开战前可读。
- **专属卡组**：按翼层数递进，逐步引入新机制牌。
- **击杀记录**：图鉴记录击杀次数与最佳回合数。

### P3 战前构筑（Deck Building）
- 选职业后进入「构筑台」：从职业卡池 + 中立池组 20~30 张牌。
- 一键推荐曲线 / 保存卡组预设 / 显示法力曲线与关键词统计。
- 解锁制：局外进度解锁新卡，卡池随周目成长。

### P4 表现层（Presentation）
- 屏幕转场、Boss 入场立绘、阶段横幅、伤害数字、卡牌悬浮抬升、攻击前冲。
- 每翼独立配色/背景主题（CSS 变量 + 渐变 + 粒子），音乐按 翼/Boss/菜单 分层。
- 减少动态（reduced motion）、字体缩放、键盘全导航、aria 标签。

### P5 元进度与重玩性
- 英雄难度（Heroic）/ 神话难度（Mythic）：Boss 技能强化、词条叠加、专属奖励。
- 每周种子挑战 + 本地排行榜；Boss 图鉴、遗物图鉴、卡牌收藏。
- 成就扩展：五翼全通、无伤 Boss、单回合斩杀等。

## 3. 里程碑

| 里程碑 | 内容 | 验收 |
|---|---|---|
| M1 | 五翼数据 + 15 Boss + 冒险 Hub + Boss 入场/阶段演出 + 翼间结算 + 选职业界面重做 | `npm test` 全绿；真浏览器截图无重叠；Hub/存档/读档/RNG 可复现 |
| M2 | 战前构筑台 + 伙伴（第二英雄技能）+ 宝藏/畸变三选一 | 构筑流程可完成、卡组合法、存档携带 |
| M3 | 表现层全面升级 + 英雄/神话难度 + 图鉴/收藏 + 可访问性 | 动画可关闭、键盘全流程、性能不超基线 |
| M4 | 每周挑战 / 排行榜 / 成就扩展 / README 与站点更新 | CI 双平台绿、Pages 可玩 |

## 4. M1 数据契约

### 4.1 `js/data-wings.js`
```js
const WINGS = [{
  id: 'forest', name: '幽暗密林', subtitle: '第一翼 · 被遗忘的林地',
  icon: '🌲', theme: 'wing-forest', flavor: '……',
  rows: 7, nodePool: ['battle','battle','event','shop','rest','treasure'],
  bossPool: ['boss_forest_1','boss_forest_2','boss_forest_3'],
  finalBoss: false,
  mod: { enemyHpMult: 1.0, enemyAtkBonus: 0, enemyManaBonus: 0, label: '无修正' }
}, ...];
```

### 4.2 `js/data-bosses.js`
```js
const BOSSES = [{
  id: 'boss_forest_1', wing: 0,
  name: '古树之王', title: '幽暗密林的守门者', portrait: '🌳',
  hp: 78, deck: [/* 合法卡牌 id */], ai: 'control', personality: 'guardian',
  isBoss: true, rewardRelic: true,
  heroPower: { name: '缠绕根须', icon: '🌿', description: '每 3 回合召唤 2 个 2/2 树苗', every: 3, skill: 'summon' },
  phases: [{ hpRatio: 0.5, onEnter: 'buff', skill: 'summon', every: 4 }],
  enrage: { buff: 2 } | { summons: [{ name, attack, hp, art, taunt }] },
  intro: ['……', '……'], defeat: '……',
  intel: '机制说明（玩家在入场浮层看到）'
}, ...];
```
约束：
- `id` 全局唯一，`wing` 0..4，每个 wing 恰好 3 个，且与 `WINGS[i].bossPool` 一一对应。
- `deck` 中每个 id 必须存在于 `CARD_POOL` 或 `ENEMY_ONLY_CARDS`（validate-data 会校验）。
- `phases[].hpRatio` 0.1~0.9 递减；`skill`/`onEnter` 只能是引擎已实现技能。
- 英雄技能 `skill` 复用同一套技能枚举，`every` 2~4。

### 4.3 引擎实现要点
- `G.act` 继续表示翼索引（0..4），新增 `G.wing = G.act`、`G.map.bossId`。
- Boss 选择发生在 `generateMap()`：`map.bossId = pickBossForWing(wing)`，随存档保存 → 读档后 Boss 不漂移。
- 进入 Boss 节点先弹 `overlay-boss-intro`，确认后 `startBattle('boss')` 读取当前节点 bossId。
- 击败 Boss 后弹 `overlay-wing-clear`（伤害/回合/奖励），确认后进入下一翼；第 5 翼 Boss 击败 → 胜利结算（标准/英雄难度）。
- 存档白名单新增：`wing`、`map.bossId`（随 map）、`bossKills`；局外 `meta.bossKills / meta.wingClears / meta.heroicClears`。
- 全部随机选择走 `rng()`，保证种子局可复现。

## 5. 质量红线（沿用）
- 只有 `js/rng.js` 可以出现 `Math.random`；Boss 选择必须走 `rng()`。
- 所有进入 innerHTML 的动态文本继续 `escapeHtml()`。
- 不允许原生 alert/confirm；新增入口必须绑定真实函数（smoke 19.10）。
- 每个新增按钮/浮层要有回归断言；模板标签平衡与屏幕归属由 smoke 20 段守护。
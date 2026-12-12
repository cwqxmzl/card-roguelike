#!/usr/bin/env node
/**
 * Card Roguelike 数据完整性校验
 *
 * 冒烟测试（qa/smoke.js）验证的是「页面能启动、能开局」；
 * 本脚本验证的是「数据表内部引用自洽」——这类问题往往不会抛异常，
 * 而是表现为某张卡抽不出来、某个职业卡组缺卡、某个敌人不出牌。
 *
 * 校验内容：
 *   1) 卡牌池字段合法、id 唯一
 *   2) 职业起始卡组 / 职业卡池 / 签名遗物 的引用都可解析
 *   3) 敌人卡组、教学关卡的卡牌引用都可解析
 *   4) 遗物、局外强化、开局祝福、宝藏、事件的 id 唯一且字段完整
 *   5) 局外强化的 costs 档位数量与 maxLevel 一致
 *
 * 运行：node qa/validate-data.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CARD_TYPES = new Set(['minion', 'spell', 'weapon']);
const RARITIES = new Set(['common', 'rare', 'epic', 'legendary']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

let pass = 0;
let fail = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) {
    pass++;
    console.log('  \u2713 ' + name);
  } else {
    fail++;
    failures.push(name + (detail ? ' -> ' + detail : ''));
    console.log('  \u2717 ' + name + (detail ? ' -> ' + detail : ''));
  }
}

function section(title) {
  console.log('\n== ' + title + ' ==');
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let pathname = decodeURIComponent(req.url.split('?')[0]);
      if (pathname === '/') pathname = '/index.html';
      const filePath = path.join(ROOT, pathname);
      if (!path.resolve(filePath).startsWith(ROOT + path.sep)) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function finish() {
  console.log('\n----------------------------------------');
  console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  if (fail > 0) {
    console.log('\n失败项：');
    failures.forEach((f) => console.log(' - ' + f));
    process.exit(1);
  }
  console.log('数据完整性校验通过 \u2713');
  process.exit(0);
}

async function main() {
  console.log('Card Roguelike 数据完整性校验');

  let JSDOM;
  try {
    JSDOM = require('jsdom').JSDOM;
  } catch (e) {
    console.log('  \u2717 需要 jsdom：请先执行 npm install');
    process.exit(1);
  }

  const server = await startServer();
  const dom = await JSDOM.fromURL('http://127.0.0.1:' + server.address().port + '/index.html', {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 2500));

  // 跨 realm 取值统一走 JSON 序列化，得到 Node 侧的普通对象
  let data;
  try {
    data = JSON.parse(
      w.eval(
        'JSON.stringify({' +
          'cards:CARD_POOL, classes:CLASSES, enemies:ENEMIES, relics:RELICS,' +
          'wings:WINGS, bosses:BOSSES, finalBossId:FINAL_BOSS_ID, nodeTypes:NODE_TYPES,' +
          'companions:COMPANIONS, passiveTreasures:PASSIVE_TREASURES,' +
          'anomalies:ANOMALIES,' +
          'difficulties:DIFFICULTY_SETTINGS,' +
          'meta:META_UPGRADES, bonuses:STARTING_BONUSES,' +
          'active:ACTIVE_TREASURES, passive:PASSIVE_TREASURES,' +
          'events:EVENTS, tutorialDeck:TUTORIAL_DECK, coin:COIN_CARD,' +
          'enemyOnly:ENEMY_ONLY_CARDS,' +
          // 第24轮升级系统：成长祝福数据表 + 经验阈值（JSON 无法携带函数，直接取三个采样点）
          'perks:LEVELUP_PERKS, xpSamples:[levelXpNeed(1),levelXpNeed(2),levelXpNeed(5)]' +
          '})'
      )
    );
  } catch (e) {
    console.log('  \u2717 无法从页面导出数据表: ' + e.message);
    server.close();
    finish();
    return;
  }
  server.close();

  const cards = Array.isArray(data.cards) ? data.cards : [];
  const enemyOnly = Array.isArray(data.enemyOnly) ? data.enemyOnly : [];
  const passiveList = Object.values(data.passive || {});
  const passiveIds = new Set(passiveList.map((t) => t.id));
  // 敌方可用的卡 = 玩家卡池 + 引擎内置幸运币 + 敌人专属卡
  const cardIds = new Set(cards.map((c) => c.id));
  cardIds.add('the_coin');
  enemyOnly.forEach((c) => cardIds.add(c.id));
  const relicIds = new Set((Array.isArray(data.relics) ? data.relics : []).map((r) => r.id));

  // ---------- 1. 卡牌池 ----------
  section('1. 卡牌池');

  ok('卡牌池非空', cards.length > 0, String(cards.length));

  const badId = cards.filter((c) => typeof c.id !== 'string' || !c.id);
  ok('所有卡牌都有 id', badId.length === 0, badId.slice(0, 3).map((c) => c.name).join(','));

  const seen = new Set();
  const dupIds = [];
  for (const c of cards) {
    if (seen.has(c.id)) dupIds.push(c.id);
    seen.add(c.id);
  }
  ok('卡牌 id 唯一', dupIds.length === 0, [...new Set(dupIds)].slice(0, 5).join(','));

  const badName = cards.filter((c) => typeof c.name !== 'string' || !c.name);
  ok('所有卡牌都有名称', badName.length === 0, badName.slice(0, 3).map((c) => c.id).join(','));

  const badCost = cards.filter((c) => typeof c.cost !== 'number' || c.cost < 0 || !Number.isFinite(c.cost));
  ok('所有卡牌费用合法（非负数）', badCost.length === 0, badCost.slice(0, 3).map((c) => c.id).join(','));

  const badType = cards.filter((c) => !CARD_TYPES.has(c.type));
  ok('卡牌类型合法', badType.length === 0, badType.slice(0, 3).map((c) => c.id + ':' + c.type).join(','));

  const badRarity = cards.filter((c) => !RARITIES.has(c.rarity));
  ok('卡牌稀有度合法', badRarity.length === 0, badRarity.slice(0, 3).map((c) => c.id + ':' + c.rarity).join(','));

  const badMinion = cards.filter((c) => c.type === 'minion' && (typeof c.attack !== 'number' || typeof c.hp !== 'number'));
  ok('随从牌都有攻击/生命', badMinion.length === 0, badMinion.slice(0, 3).map((c) => c.id).join(','));

  const badWeapon = cards.filter((c) => c.type === 'weapon' && (typeof c.attack !== 'number' || typeof c.durability !== 'number'));
  ok('武器牌都有攻击/耐久', badWeapon.length === 0, badWeapon.slice(0, 3).map((c) => c.id).join(','));

  // ---------- 2. 职业 ----------
  section('2. 职业卡组与签名遗物');

  const classList = Object.entries(data.classes || {});
  ok('职业数量 >= 5', classList.length >= 5, String(classList.length));

  const missingStarter = [];
  const missingPool = [];
  const missingSignature = [];
  const badHeroPower = [];
  for (const [key, cls] of classList) {
    if (!cls.heroPower || typeof cls.heroPower.cost !== 'number' || !cls.heroPower.name) badHeroPower.push(key);
    for (const id of cls.starterDeck || []) if (!cardIds.has(id)) missingStarter.push(key + ':' + id);
    for (const id of cls.cardPool || []) if (!cardIds.has(id)) missingPool.push(key + ':' + id);
    // signature 指向 PASSIVE_TREASURES 中的签名被动（见 js/state.js: initGame）
    if (cls.signature && !passiveIds.has(cls.signature)) missingSignature.push(key + ':' + cls.signature);
  }
  ok('每个职业都有合法英雄技能', badHeroPower.length === 0, badHeroPower.join(','));
  ok('起始卡组引用的卡都存在', missingStarter.length === 0, missingStarter.slice(0, 5).join(','));
  ok('职业卡池引用的卡都存在', missingPool.length === 0, missingPool.slice(0, 5).join(','));
  ok('签名被动（PASSIVE_TREASURES）都存在', missingSignature.length === 0, missingSignature.slice(0, 5).join(','));

  const emptyDeck = classList.filter(([, c]) => !Array.isArray(c.starterDeck) || c.starterDeck.length === 0).map(([k]) => k);
  ok('每个职业起始卡组非空', emptyDeck.length === 0, emptyDeck.join(','));

  // ---------- 3. 敌人与教学关卡 ----------
  section('3. 敌人卡组与教学关卡');

  const enemies = data.enemies || {};
  const tiers = Object.keys(enemies);
  ok('存在敌人分档', tiers.length > 0, tiers.join(','));

  let enemyCount = 0;
  const missingEnemyCard = [];
  const badEnemy = [];
  for (const tier of tiers) {
    const list = enemies[tier];
    if (!Array.isArray(list)) {
      badEnemy.push(tier + ':not-array');
      continue;
    }
    for (const en of list) {
      enemyCount++;
      if (typeof en.hp !== 'number' || !en.name) badEnemy.push(tier + ':' + (en.name || '?'));
      for (const id of en.deck || []) if (!cardIds.has(id)) missingEnemyCard.push((en.name || tier) + ':' + id);
    }
  }
  ok('敌人数量 > 0', enemyCount > 0, String(enemyCount));
  ok('敌人字段完整（名称/生命）', badEnemy.length === 0, badEnemy.slice(0, 5).join(','));
  ok('敌人卡组引用的卡都存在', missingEnemyCard.length === 0, missingEnemyCard.slice(0, 5).join(','));

  const missingTutorial = (data.tutorialDeck || []).filter((id) => !cardIds.has(id));
  ok('教学关卡卡组引用可解析', missingTutorial.length === 0, missingTutorial.join(','));

  // ---------- 4. 遗物 / 局外强化 / 祝福 / 宝藏 / 事件 ----------
  section('4. 遗物、局外强化、祝福、宝藏、事件');

  const relics = Array.isArray(data.relics) ? data.relics : [];
  const relicDup = relics.map((r) => r.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('遗物 id 唯一', relicDup.length === 0, [...new Set(relicDup)].slice(0, 5).join(','));
  ok('遗物字段完整', relics.every((r) => r.id && r.name), '');

  const meta = Array.isArray(data.meta) ? data.meta : [];
  const metaDup = meta.map((m) => m.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('局外强化 id 唯一', metaDup.length === 0, [...new Set(metaDup)].join(','));
  const badMeta = meta.filter((m) => !m.id || typeof m.maxLevel !== 'number' || m.maxLevel <= 0);
  ok('局外强化字段完整', badMeta.length === 0, badMeta.map((m) => m.id).join(','));
  // costs 档位必须覆盖到 maxLevel，否则满级买不了
  const badCosts = meta.filter((m) => Array.isArray(m.costs) && m.costs.length !== m.maxLevel);
  ok('局外强化 costs 档位数 = maxLevel', badCosts.length === 0,
    badCosts.slice(0, 3).map((m) => m.id + ' ' + m.costs.length + '/' + m.maxLevel).join(','));

  const bonuses = Array.isArray(data.bonuses) ? data.bonuses : [];
  const bonusDup = bonuses.map((b) => b.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('开局祝福 id 唯一', bonusDup.length === 0, [...new Set(bonusDup)].join(','));

  const active = Object.values(data.active || {});
  const passive = Object.values(data.passive || {});
  ok('主动宝藏非空', active.length > 0, String(active.length));
  ok('被动宝藏非空', passive.length > 0, String(passive.length));
  const activeDup = active.map((t) => t.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('主动宝藏 id 唯一', activeDup.length === 0, [...new Set(activeDup)].join(','));
  const badActive = active.filter((t) => !t.id || typeof t.cost !== 'number');
  ok('主动宝藏字段完整', badActive.length === 0, badActive.map((t) => t.id).join(','));
  const passiveDup = passive.map((t) => t.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('被动宝藏 id 唯一', passiveDup.length === 0, [...new Set(passiveDup)].join(','));

  const events = Array.isArray(data.events) ? data.events : [];
  const badEvent = events.filter((e) => !e.title || !Array.isArray(e.choices) || e.choices.length === 0);
  ok('事件都有标题与选项', badEvent.length === 0, badEvent.slice(0, 3).map((e) => e.title || '?').join(','));
  ok('事件数量 > 0', events.length > 0, String(events.length));

  // ---------- 5. 幸运币与敌人专属卡 ----------
  section('5. 引擎内置卡与敌人专属卡');

  ok('幸运币定义存在', !!data.coin && data.coin.id === 'the_coin');
  ok('幸运币不在卡牌池中（由引擎生成）', !cards.some((c) => c.id === 'the_coin'));

  ok('存在敌人专属卡表', enemyOnly.length > 0, String(enemyOnly.length));
  const enemyOnlyDup = enemyOnly.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('敌人专属卡 id 唯一', enemyOnlyDup.length === 0, [...new Set(enemyOnlyDup)].join(','));
  // 关键不变量：敌人专属卡不得混入玩家卡池，否则会影响玩家的奖励/商店内容
  const leaked = enemyOnly.filter((c) => cards.some((p) => p.id === c.id));
  ok('敌人专属卡未混入玩家卡池', leaked.length === 0, leaked.map((c) => c.id).join(','));
  const badEnemyOnly = enemyOnly.filter(
    (c) => !c.id || !c.name || !CARD_TYPES.has(c.type) || typeof c.cost !== 'number'
  );
  ok('敌人专属卡字段合法', badEnemyOnly.length === 0, badEnemyOnly.map((c) => c.id).join(','));

  // ---------- 6. 效果实现覆盖 ----------
  section('6. 效果字符串是否都有实现');

  // 纯数据模块只声明常量，不包含实现；其余源码视为实现层
  const PURE_DATA_FILES = [
    'data-cards.js',
    'data-classes.js',
    'data-treasures.js',
    'data-enemies.js',
    'data-wings.js',
    'data-bosses.js',
    'data-companions.js',
    'data-anomalies.js',
    'data-meta.js',
    'data-perks.js',
    'data-act.js',
    'data-events.js',
  ];
  const jsDir = path.join(ROOT, 'js');
  const implSource = fs
    .readdirSync(jsDir)
    .filter((f) => f.endsWith('.js') && !PURE_DATA_FILES.includes(f))
    .map((f) => fs.readFileSync(path.join(jsDir, f), 'utf8'))
    .join('\n');

  // 效果以字符串字面量形式被实现层引用（case 'x' / hasRelic('x') / === 'x' 等）
  const isReferenced = (val) =>
    implSource.includes("'" + val + "'") || implSource.includes('"' + val + '"');

  function checkEffects(label, rows) {
    const withVal = rows.filter((r) => r.val);
    const missing = withVal.filter((r) => !isReferenced(r.val));
    ok(label + '均有实现引用', missing.length === 0,
      missing.slice(0, 6).map((m) => m.id + '->' + m.val).join(', '));
    return withVal.length;
  }

  const cardRows = (field) =>
    cards.map((c) => ({ id: c.id, name: c.name, val: c[field] }));

  let effectCount = 0;
  effectCount += checkEffects('卡牌 effect', cardRows('effect'));
  effectCount += checkEffects('卡牌 battlecry', cardRows('battlecry'));
  effectCount += checkEffects('卡牌 deathrattle', cardRows('deathrattle'));
  effectCount += checkEffects('卡牌 endTurn', cardRows('endTurn'));
  effectCount += checkEffects('遗物 effect', relics.map((r) => ({ id: r.id, name: r.name, val: r.effect })));
  effectCount += checkEffects('被动宝藏 effect', passive.map((p) => ({ id: p.id, name: p.name, val: p.effect })));
  effectCount += checkEffects('主动宝藏 effect', active.map((p) => ({ id: p.id, name: p.name, val: p.effect })));
  const perks = Array.isArray(data.perks) ? data.perks : [];
  effectCount += checkEffects('成长祝福 effect', perks.map((p) => ({ id: p.id, name: p.name, val: p.effect })));
  ok('效果条目总数合理', effectCount > 300, String(effectCount));

  // ---------- 7. 成长祝福（升级三选一） ----------
  section('7. 成长祝福（升级三选一）');

  ok('成长祝福数量 >= 8', perks.length >= 8, String(perks.length));
  const perkDup = perks.map((p) => p.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('成长祝福 id 唯一', perkDup.length === 0, [...new Set(perkDup)].join(','));
  const PERK_RARITIES = new Set(['common', 'rare', 'epic']);
  const PERK_KINDS = new Set(['max_hp', 'heal', 'gold', 'card', 'upgrade', 'relic', 'stat']);
  const badPerk = perks.filter((p) =>
    !p.id || !p.name || !p.icon || !p.desc || !PERK_RARITIES.has(p.rarity) || !PERK_KINDS.has(p.kind));
  ok('成长祝福字段完整（id/名称/图标/描述/稀有度/类型合法）', badPerk.length === 0,
    badPerk.slice(0, 5).map((p) => p.id || '?').join(','));
  // 持久祝福必须有 effect + maxStacks，否则会变成「无限叠」或「选了没效果」
  const badStatPerk = perks.filter((p) =>
    p.kind === 'stat' && (!/^perk_[a-z_]+$/.test(String(p.effect)) ||
      typeof p.maxStacks !== 'number' || p.maxStacks <= 0));
  ok('持久祝福都有合法 effect 与正数叠加上限', badStatPerk.length === 0,
    badStatPerk.slice(0, 5).map((p) => p.id).join(','));
  const badMinLevel = perks.filter((p) => p.minLevel != null &&
    (typeof p.minLevel !== 'number' || p.minLevel < 2 || p.minLevel > 20));
  ok('成长祝福的 minLevel 合法（2~20）', badMinLevel.length === 0,
    badMinLevel.map((p) => p.id).join(','));
  // 三类稀有度都要有，否则三选一权重退化成单一档位
  const perkRarities = new Set(perks.map((p) => p.rarity));
  ok('成长祝福覆盖 common / rare / epic 三档', perkRarities.size === 3,
    [...perkRarities].join(','));
  // 经验阈值：正数、严格递增、等级 1 的阈值不能高到一局都升不了级
  const xp1 = (data.xpSamples || [])[0];
  const xp2 = (data.xpSamples || [])[1];
  const xp5 = (data.xpSamples || [])[2];
  ok('升级经验阈值递增且等级 1 阈值合理（<= 60）',
    xp1 > 0 && xp1 < xp2 && xp2 < xp5 && xp1 <= 60,
    [xp1, xp2, xp5].join(' / '));

  // ---------- 8. 冒险模式 2.0：五翼与 Boss ----------
  section('8. 冒险模式 2.0 五翼与 Boss');

  const wings = Array.isArray(data.wings) ? data.wings : [];
  const bosses = Array.isArray(data.bosses) ? data.bosses : [];
  const nodeTypes = data.nodeTypes || {};
  // 与 js/battle-combat.js applyBossPhaseSkill 的 switch 保持一致：
  // 新增技能必须同时进这个白名单，否则数据里写了也只会静默走 default。
  const BOSS_SKILLS = new Set(['summon', 'buff', 'clear_armor', 'aoe', 'heal', 'weaken', 'mana_burn',
    'strike', 'fortify', 'insight', 'drain']);
  const BOSS_AI = new Set(['aggressive', 'control', 'spell', 'boss']);

  ok('五翼数据存在且为 5 翼', wings.length === 5, String(wings.length));
  const wingDup = wings.map((w) => w.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('翼 id 唯一', wingDup.length === 0, [...new Set(wingDup)].join(','));
  const badWing = wings.filter((w) => !w.id || !w.name || !w.subtitle || !w.icon || !w.theme ||
    typeof w.rows !== 'number' || w.rows < 4 || w.rows > 12 ||
    !Array.isArray(w.nodePool) || !w.nodePool.length ||
    !w.mod || typeof w.mod.enemyHpMult !== 'number' || typeof w.mod.enemyAtkBonus !== 'number');
  ok('翼字段完整（名称/主题/行数/节点池/规则修正）', badWing.length === 0, badWing.map((w) => w.id || '?').join(','));
  const badNodePool = wings.filter((w) => (w.nodePool || []).some((t) => !nodeTypes[t]));
  ok('翼节点池引用的节点类型都存在', badNodePool.length === 0, badNodePool.map((w) => w.id).join(','));
  const NODE_TYPE_SET = new Set(['battle', 'elite', 'boss', 'shop', 'event', 'rest', 'treasure', 'tutorial_1', 'tutorial_2']);
  ok('节点类型表覆盖核心类型', Object.keys(nodeTypes).every((k) => NODE_TYPE_SET.has(k)),
    Object.keys(nodeTypes).filter((k) => !NODE_TYPE_SET.has(k)).join(','));

  ok('Boss 数量 = 15（五翼 × 3）', bosses.length === 15, String(bosses.length));
  const bossDup = bosses.map((b) => b.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('Boss id 唯一', bossDup.length === 0, [...new Set(bossDup)].join(','));
  const missingPoolBoss = [];
  const bossWingMismatch = [];
  const coveredBoss = new Set();
  wings.forEach((w, i) => {
    const pool = w.bossPool || [];
    if (pool.length !== 3) missingPoolBoss.push(w.id + ':pool=' + pool.length);
    pool.forEach((id) => {
      coveredBoss.add(id);
      const b = bosses.find((x) => x.id === id);
      if (!b) missingPoolBoss.push(w.id + ':' + id);
      else if (b.wing !== i) bossWingMismatch.push(id + ':wing=' + b.wing);
    });
  });
  ok('每个翼恰好 3 个 Boss 且全部可解析', missingPoolBoss.length === 0, missingPoolBoss.slice(0, 6).join(','));
  ok('Boss.wing 与所属翼一致', bossWingMismatch.length === 0, bossWingMismatch.join(','));
  ok('Boss 池覆盖全部 Boss（无孤儿数据）', coveredBoss.size === bosses.length,
    '覆盖 ' + coveredBoss.size + '/' + bosses.length);

  const costOf = new Map(cards.map((c) => [c.id, c.cost]));
  const missingBossCard = [];
  const badBossField = [];
  const badPhase = [];
  const badBossHeroPower = [];
  const badCurve = [];
  bosses.forEach((b) => {
    if (!b.id || !b.name || !b.title || !b.portrait || typeof b.hp !== 'number' || b.hp < 40 ||
        !BOSS_AI.has(b.ai) || !b.personality || !b.isBoss ||
        !Array.isArray(b.intro) || b.intro.length < 1 || typeof b.defeat !== 'string' || !b.intel) {
      badBossField.push(b.id || '?');
    }
    if (!Array.isArray(b.phases) || b.phases.length < 1 || b.phases.length > 2) {
      badPhase.push(b.id + ':count=' + (b.phases || []).length);
    } else {
      let prev = 1;
      b.phases.forEach((p, idx) => {
        if (typeof p.hpRatio !== 'number' || p.hpRatio <= 0.05 || p.hpRatio >= 0.95 || p.hpRatio >= prev) {
          badPhase.push(b.id + ':ratio' + idx + '=' + p.hpRatio);
        }
        prev = p.hpRatio;
        [p.onEnter, p.skill].forEach((s) => { if (s && !BOSS_SKILLS.has(s)) badPhase.push(b.id + ':skill=' + s); });
      });
    }
    const hp = b.heroPower;
    if (!hp || !hp.name || !hp.icon || !hp.description || !BOSS_SKILLS.has(hp.skill) ||
        typeof hp.every !== 'number' || hp.every < 2 || hp.every > 4) {
      badBossHeroPower.push(b.id);
    }
    if (!b.enrage || (!b.enrage.buff && !Array.isArray(b.enrage.summons))) badBossField.push(b.id + ':enrage');
    const deck = Array.isArray(b.deck) ? b.deck : [];
    if (deck.length < 8 || deck.length > 20) badCurve.push(b.id + ':deck=' + deck.length);
    const cheap = deck.filter((id) => (costOf.get(id) ?? 99) <= 2).length;
    if (cheap < 3) badCurve.push(b.id + ':cheap=' + cheap);
    if (new Set(deck).size !== deck.length) badCurve.push(b.id + ':dup');
    deck.forEach((id) => { if (!cardIds.has(id)) missingBossCard.push(b.id + ':' + id); });
  });
  ok('Boss 字段完整（名称/称号/立绘/血量/AI/台词/情报/狂暴）', badBossField.length === 0, badBossField.slice(0, 5).join(','));
  ok('Boss 阶段配置合法（比例递减、技能已实现、1~2 段）', badPhase.length === 0, badPhase.slice(0, 6).join(','));
  ok('Boss 英雄技能合法（每 2~4 回合、技能已实现）', badBossHeroPower.length === 0, badBossHeroPower.slice(0, 6).join(','));
  ok('Boss 卡组引用的卡都存在', missingBossCard.length === 0, missingBossCard.slice(0, 6).join(','));
  ok('Boss 卡组数量与低费曲线合理（8~20 张、≥3 张低费、无重复）', badCurve.length === 0, badCurve.slice(0, 6).join(','));

  const finalBoss = bosses.find((b) => b.id === data.finalBossId);
  ok('终局 Boss 存在且在最后一翼', !!finalBoss && finalBoss.wing === wings.length - 1,
    finalBoss ? ('wing=' + finalBoss.wing) : 'missing');
  ok('终局 Boss 双阶段且血量 ≥ 200', !!finalBoss && finalBoss.phases.length === 2 && finalBoss.hp >= 200,
    finalBoss ? (finalBoss.hp + '/phases=' + finalBoss.phases.length) : 'missing');
  ok('终局 Boss 在最后一翼的 Boss 池中',
    !!finalBoss && (wings[wings.length - 1].bossPool || []).includes(finalBoss.id));

  // ---------- 9. 冒险模式 2.0 M2：伙伴 ----------
  section('9. 冒险模式 2.0 M2 伙伴');

  const companions = Array.isArray(data.companions) ? data.companions : [];
  const passiveTreasureList = Array.isArray(data.passiveTreasures) ? data.passiveTreasures : [];
  const passiveTreasureIds = new Set(passiveTreasureList.map((t) => t.id));
  ok('伙伴数量 = 12', companions.length === 12, String(companions.length));
  const compDup = companions.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok('伙伴 id 唯一', compDup.length === 0, [...new Set(compDup)].join(','));
  const compNameDup = companions.map((c) => c.name).filter((n, i, a) => a.indexOf(n) !== i);
  ok('伙伴名称唯一', compNameDup.length === 0, [...new Set(compNameDup)].join(','));
  const badComp = companions.filter((c) =>
    !c.id || !c.name || !c.title || !c.icon || !c.description || !c.flavor ||
    !Array.isArray(c.tags) || c.tags.length === 0);
  ok('伙伴字段完整（名称/称号/图标/被动说明/台词/标签）', badComp.length === 0,
    badComp.slice(0, 5).map((c) => c.id || '?').join(','));
  const missingCompRelic = companions.filter((c) => !passiveTreasureIds.has(c.passiveRelic));
  ok('伙伴被动天赋都指向真实被动遗物', missingCompRelic.length === 0,
    missingCompRelic.map((c) => c.id + ':' + c.passiveRelic).join(','));
  const compRelicDup = companions.map((c) => c.passiveRelic).filter((id, i, a) => a.indexOf(id) !== i);
  ok('伙伴被动互不重复', compRelicDup.length === 0, [...new Set(compRelicDup)].join(','));
  const passiveEffectKinds = new Set(companions.map((c) => {
    const t = passiveTreasureList.find((x) => x.id === c.passiveRelic);
    return t && t.effect;
  }).filter(Boolean));
  ok('伙伴被动覆盖至少 8 种不同效果', passiveEffectKinds.size >= 8, [...passiveEffectKinds].join(','));
  const badCompBonus = [];
  const missingCompCard = [];
  companions.forEach((c) => {
    const cards = Array.isArray(c.bonusCards) ? c.bonusCards : [];
    if (cards.length !== 2 || cards[0] === cards[1]) badCompBonus.push(c.id);
    cards.forEach((id) => { if (!cardIds.has(id)) missingCompCard.push(c.id + ':' + id); });
  });
  ok('每名伙伴恰好 2 张不同专属卡', badCompBonus.length === 0, badCompBonus.join(','));
  ok('伙伴专属卡引用可解析', missingCompCard.length === 0, missingCompCard.slice(0, 5).join(','));

  // ---------- 10. 冒险模式 2.0 M2：异变 ----------
  section('10. 冒险模式 2.0 M2 异变');

  const anomalies = Array.isArray(data.anomalies) ? data.anomalies : [];
  const ANOMALY_EFFECTS = new Set(['mana_battle_start', 'draw_battle_start', 'armor_battle_start',
    'gold_battle_win', 'elite_bonus_choice', 'omen_risk']);
  ok('异变数量 = 6', anomalies.length === 6, String(anomalies.length));
  const anomalyDup = anomalies.map((a) => a.id).filter((id, i, arr) => arr.indexOf(id) !== i);
  ok('异变 id 唯一', anomalyDup.length === 0, [...new Set(anomalyDup)].join(','));
  const badAnomaly = anomalies.filter((a) => !a.id || !a.name || !a.icon || !a.description || !ANOMALY_EFFECTS.has(a.effect));
  ok('异变字段完整（名称/图标/说明/合法 effect）', badAnomaly.length === 0,
    badAnomaly.slice(0, 5).map((a) => a.id || '?').join(','));
  const allAnomalyEffects = new Set(anomalies.map((a) => a.effect));
  ok('异变效果覆盖多种规则维度（>=5 种）', allAnomalyEffects.size >= 5, [...allAnomalyEffects].join(','));
  // 数据里写了 effect 但实现层没有消费点，就是「选了没效果」的静默缺陷；
  // 实现层用 hasAnomaly('<id>') 消费，因此这里校验每个 id 都被实现引用。
  const unusedAnomaly = anomalies.filter((a) => !implSource.includes("'" + a.id + "'") && !implSource.includes('"' + a.id + '"'));
  ok('每个异变都有实现层消费点', unusedAnomaly.length === 0, unusedAnomaly.map((a) => a.id).join(','));

  // ---------- 11. 冒险模式 2.0 M3：难度阶梯 ----------
  section('11. 冒险模式 2.0 M3 难度阶梯');

  const difficulties = data.difficulties || {};
  const diffKeys = Object.keys(difficulties);
  ok('难度共 5 档（简单/普通/困难/英雄/神话）', diffKeys.length === 5, diffKeys.join(','));
  ok('英雄 / 神话难度存在', !!difficulties.heroic && !!difficulties.mythic);
  const DIFF_UNLOCKS = new Set(['always', 'victory', 'heroic']);
  const badDiff = diffKeys.filter((k) => {
    const d = difficulties[k];
    return !d || !d.name || typeof d.enemyHpMult !== 'number' || typeof d.enemyAtkMult !== 'number' ||
      typeof d.shardMult !== 'number' || typeof d.bossPowerBonus !== 'number' ||
      !DIFF_UNLOCKS.has(d.unlock);
  });
  ok('难度字段完整（倍率 / 碎晶 / Boss 技能加速 / 解锁条件）', badDiff.length === 0, badDiff.join(','));
  ok('简单 / 普通 / 困难始终可选',
    ['easy', 'normal', 'hard'].every((k) => difficulties[k] && difficulties[k].unlock === 'always'));
  ok('英雄难度需通关解锁、神话难度需英雄通关解锁',
    difficulties.heroic && difficulties.heroic.unlock === 'victory' &&
      difficulties.mythic && difficulties.mythic.unlock === 'heroic');
  ok('高阶难度碎晶倍率递增（普通 < 困难 < 英雄 < 神话）',
    difficulties.normal.shardMult < difficulties.hard.shardMult &&
      difficulties.hard.shardMult < difficulties.heroic.shardMult &&
      difficulties.heroic.shardMult < difficulties.mythic.shardMult,
    [difficulties.normal.shardMult, difficulties.hard.shardMult, difficulties.heroic.shardMult, difficulties.mythic.shardMult].join(' / '));
  ok('高阶难度 Boss 技能触发加速（英雄 1 / 神话 2）',
    difficulties.heroic.bossPowerBonus === 1 && difficulties.mythic.bossPowerBonus === 2);

  finish();
}

main().catch((e) => {
  console.error('数据校验异常：', e);
  process.exit(1);
});
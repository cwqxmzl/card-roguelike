#!/usr/bin/env node
/**
 * Card Roguelike 随机走查（fuzz）
 *
 * 与冒烟测试的分工：
 *   - smoke.js 走「确定的正常路径」：开局 → 出牌 → 回合推进，断言具体行为
 *   - fuzz.js 走「大量随机路径」：随机进节点 / 出牌 / 攻击 / 结束回合，只断言一件事——
 *     全程不出现任何未捕获运行时错误
 *
 * 这是发现状态机角落缺陷最有效的手段：本项目的地图按键崩溃、敌方卡组缺卡等问题，
 * 都是这类走查或类似思路先发现的。
 *
 * 可复现性：走查自己的动作选择用固定种子 LCG；对局内的随机（发牌/敌人/商店）
 * 走游戏统一随机源 RNG.seed(seed)。两边都是确定的，因此每次运行路径完全一致，
 * 既不会 flaky，也能稳定复现失败。同种子跑两遍还会比对生成结果（见 main()）。
 *
 * 运行：node qa/fuzz.js [--verbose]
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const VERBOSE = process.argv.includes('--verbose');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

// 固定种子集合：改动步数/种子会影响覆盖面，但结果始终可复现
const SEEDS = [1, 42, 2026];
const STEPS_PER_SEED = 120;

function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let uncaughtSink = null;
process.on('uncaughtException', (e) => {
  const msg = '[uncaught] ' + ((e && e.stack) || String(e)).split('\n').slice(0, 3).join(' | ');
  if (uncaughtSink) uncaughtSink.push(msg);
  else {
    console.error('未捕获异常（未归属到任何种子）：', msg);
    process.exitCode = 1;
  }
});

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
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runSeed(JSDOM, base, seed) {
  const rng = makeRng(seed);
  const errors = [];
  uncaughtSink = errors;

  const dom = await JSDOM.fromURL(base + '/index.html', {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.scrollTo = () => {};
      window.alert = () => {};
    },
  });
  const w = dom.window;
  const d = w.document;
  w.addEventListener('error', (e) => {
    errors.push('window.error: ' + ((e.error && e.error.stack) || e.message).split('\n')[0]);
  });

  const ev = (expr) => {
    try {
      return w.eval(expr);
    } catch (e) {
      errors.push('eval ' + expr.slice(0, 40) + ': ' + e.message);
      return null;
    }
  };

  await sleep(2500);
  // selectClass 会重置随机源（普通对局必须系统随机），所以先开局、再上种子：
  // 之后整局（地图/商店/敌人/发牌）都走游戏统一随机源，可复现。
  ev('startNewRun(); selectClass("mage"); RNG.seed(' + seed + ');' +
     'applyStartingBonus(STARTING_BONUSES[0].id); G.gold = 300;');
  await sleep(200);

  // —— 可复现性探针：同一批同步调用 + 同一个种子 → 生成结果必须逐字节一致 ——
  // 说明：整局「动作轨迹」不适合做等值断言，因为游戏里还有真实定时器（敌方回合等），
  // 本进程的 sleep 与页面定时器的相对顺序会有毫秒级抖动；这里只比对完全同步的纯函数路径
  // （地图生成 / 节点连接 / uid），既不受调度影响，又能钉死「随机数必须走统一入口」。
  const probe = ev('(function(){generateMap(0);var out=[];' +
    'G.map.rows.forEach(function(row){row.forEach(function(n){' +
    'out.push(n.type+":"+n.col+":"+(n.connections||[]).join("."));});});' +
    'return out.join("|");})()');

  let battles = 0;
  let nodes = 0;
  const trace = [];

  for (let step = 0; step < STEPS_PER_SEED && errors.length === 0; step++) {
    const inBattle = ev('!!(G.battle && !G.battle.ended && G.enemy)');

    if (inBattle) {
      const r = rng();
      trace.push('B' + (r < 0.08 ? 'w' : r < 0.45 ? 'p' : r < 0.68 ? 'a' : r < 0.76 ? 'h' : 'e'));
      if (r < 0.08) {
        // 强制取胜：让走查能覆盖「胜利结算 → 返回地图 → 推进下一节点」这条链路，
        // 否则大部分步数都消耗在敌方回合里，地图与幕推进几乎覆盖不到。
        ev('dealDamage(G.enemy, 9999, G.player)');
        battles++;
      } else if (r < 0.45) {
        // 打一张能打的牌（给足法力以保证动作可达）
        ev('(function(){ G.player.mana = Math.max(G.player.mana, 10);' +
          'for (var i = 0; i < G.player.hand.length; i++) { var c = G.player.hand[i];' +
          'if (getCardCost(c) <= G.player.mana) { playCard(c, i); return; } } })()');
      } else if (r < 0.68) {
        ev('(function(){ if (!G.player.minions || !G.player.minions.length) return;' +
          'var a = G.player.minions[seededInt(G.player.minions.length)];' +
          'if (a.attacksLeft === 0 || a.sick) return;' +
          'var foe = (G.enemy.minions && G.enemy.minions.length)' +
          '? G.enemy.minions[seededInt(G.enemy.minions.length)] : G.enemy;' +
          'attack(a, foe); })()');
      } else if (r < 0.76) {
        ev('useHeroPower()');
      } else {
        ev('endTurn()');
        battles++;
      }
      await sleep(60);
    } else {
      // 先收掉残留弹层
      // 升级三选一（第24轮）：随机走查也必须把挂起的升级选掉，否则浮层会一直盖在界面上、
      // 后续动作全在「有弹层」的状态下执行，等于漏测真实的节点流程。
      if (ev('!!document.querySelector("#overlay-levelup.active")')) {
        trace.push('L');
        ev('chooseLevelUpPerk(0)');
        await sleep(30);
        continue;
      }
      if (ev('!!document.querySelector("#overlay-reward.active")')) { trace.push('R'); ev('skipReward()'); await sleep(40); continue; }
      if (ev('!!document.querySelector("#overlay-surrender.active")')) { trace.push('S'); ev('hideOverlay("overlay-surrender")'); continue; }

      const nodeType = ev('G.currentNode ? G.currentNode.type : null');
      trace.push('M' + (nodeType || '-'));
      if (nodeType) {
        if (nodeType === 'shop') ev('closeShop()');
        else if (nodeType === 'rest') ev('closeRest()');
        else if (nodeType === 'treasure') ev('closeTreasure()');
        else if (nodeType === 'event') {
          ev('hideOverlay("overlay-event")');
          if (ev('!!G.currentNode')) ev('completeNode()');
        } else ev('completeNode()');
        nodes++;
        await sleep(40);
        continue;
      }

      ev('(function(){ if (!G.map || !G.map.rows) return false;' +
        'var avail = []; G.map.rows.forEach(function(row){ row.forEach(function(n){' +
        'if (n.available && !n.completed) avail.push(n.id); }); });' +
        'if (!avail.length) return false;' +
        'var id = avail[seededInt(avail.length)], node = null;' +
        'G.map.rows.forEach(function(row){ row.forEach(function(n){ if (n.id === id) node = n; }); });' +
        'if (!node) return false; enterNode(node); return true; })()');
      await sleep(70);
    }

    // 防止走查被卡死：血量归零则补满，回合过多则强制推进
    if (ev('G.player && G.player.hp <= 0')) ev('G.player.hp = G.player.maxHp');
    if (ev('G.battle && G.battle.turn > 80 && !G.battle.ended')) {
      ev('forceFinishEnemyTurn(); forceStartPlayerTurn();');
    }
  }

  // 被 try/catch 吞掉的异常（只 console.error 后走兜底）同样算失败：
  // 页面没崩 ≠ 没走进异常分支。DIAG 把这些错误留了下来。
  const diagCount = ev('typeof DIAG === "object" ? DIAG.count() : 0');
  if (diagCount > 0) errors.push('DIAG 吞异常 x' + diagCount + ': ' + ev('DIAG.summary()'));

  const summary = JSON.parse(
    ev('JSON.stringify({act:G.act, hp:G.player.hp, deck:G.player.deck.length, relics:(G.relics||[]).length})') || '{}'
  );

  try { w.close(); } catch (e) { /* ignore */ }
  uncaughtSink = null;

  return { seed, battles, nodes, summary, probe: String(probe || ''), digest: trace.join('|'), errors: [...new Set(errors)].slice(0, 8) };
}

async function main() {
  console.log('Card Roguelike 随机走查（fuzz）');
  console.log('种子:', SEEDS.join(', '), '| 每种子步数:', STEPS_PER_SEED);

  let JSDOM;
  try {
    JSDOM = require('jsdom').JSDOM;
  } catch (e) {
    console.error('✗ 需要 jsdom：请先执行 npm install');
    process.exit(1);
  }

  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;

  let failed = 0;
  const probes = new Map();
  try {
    for (const seed of SEEDS) {
      const r = await runSeed(JSDOM, base, seed);
      probes.set(seed, r.probe);
      const status = r.errors.length === 0 ? '✓' : '✗';
      console.log(`  ${status} seed=${String(seed).padEnd(5)} 战斗=${String(r.battles).padEnd(3)} ` +
        `节点=${String(r.nodes).padEnd(3)} 幕=${r.summary.act} 牌组=${r.summary.deck} 遗物=${r.summary.relics}`);
      if (r.errors.length) {
        failed++;
        r.errors.forEach((e) => console.log('      ' + e));
      }
      if (VERBOSE) console.log('      summary:', JSON.stringify(r.summary));
    }

    // 可复现性回归：RNG 统一后，同种子 + 同一批同步调用 必须生成完全一样的地图。
    // 若这条红了，说明有随机数绕过了统一入口（或种子在运行中被重置），
    // 那样「失败可复现」就不再成立。
    const repeatSeed = SEEDS[0];
    const again = await runSeed(JSDOM, base, repeatSeed);
    const same = again.probe === probes.get(repeatSeed) && again.probe !== '';
    console.log(`  ${same ? '✓' : '✗'} 同种子生成结果可复现（seed=${repeatSeed}，地图节点/连接一致）`);
    if (!same) {
      failed++;
      console.log('      期望: ' + String(probes.get(repeatSeed)).slice(0, 120));
      console.log('      实际: ' + String(again.probe).slice(0, 120));
    }
  } finally {
    server.close();
  }

  console.log('----------------------------------------');
  if (failed > 0) {
    console.log(`❌ ${failed} 项检查失败（种子运行时错误 / 不可复现）`);
    process.exit(1);
  }
  console.log(`✅ ${SEEDS.length} 个种子全程无运行时错误，且同种子生成结果可复现`);
  process.exit(0);
}

main().catch((e) => {
  console.error('随机走查异常：', e);
  process.exit(1);
});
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
 * 可复现性：用固定种子的 LCG 覆写 Math.random，因此每次运行路径完全一致，
 * 既不会 flaky，也能稳定复现失败。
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
      window.Math.random = rng; // 让整局可复现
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
  ev('startNewRun(); selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id); G.gold = 300;');
  await sleep(200);

  let battles = 0;
  let nodes = 0;

  for (let step = 0; step < STEPS_PER_SEED && errors.length === 0; step++) {
    const inBattle = ev('!!(G.battle && !G.battle.ended && G.enemy)');

    if (inBattle) {
      const r = rng();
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
          'var a = G.player.minions[Math.floor(Math.random() * G.player.minions.length)];' +
          'if (a.attacksLeft === 0 || a.sick) return;' +
          'var foe = (G.enemy.minions && G.enemy.minions.length)' +
          '? G.enemy.minions[Math.floor(Math.random() * G.enemy.minions.length)] : G.enemy;' +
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
      if (ev('!!document.querySelector("#overlay-reward.active")')) { ev('skipReward()'); await sleep(40); continue; }
      if (ev('!!document.querySelector("#overlay-surrender.active")')) { ev('hideOverlay("overlay-surrender")'); continue; }

      const nodeType = ev('G.currentNode ? G.currentNode.type : null');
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
        'var id = avail[Math.floor(Math.random() * avail.length)], node = null;' +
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

  const summary = JSON.parse(
    ev('JSON.stringify({act:G.act, hp:G.player.hp, deck:G.player.deck.length, relics:(G.relics||[]).length})') || '{}'
  );

  try { w.close(); } catch (e) { /* ignore */ }
  uncaughtSink = null;

  return { seed, battles, nodes, summary, errors: [...new Set(errors)].slice(0, 8) };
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
  try {
    for (const seed of SEEDS) {
      const r = await runSeed(JSDOM, base, seed);
      const status = r.errors.length === 0 ? '✓' : '✗';
      console.log(`  ${status} seed=${String(seed).padEnd(5)} 战斗=${String(r.battles).padEnd(3)} ` +
        `节点=${String(r.nodes).padEnd(3)} 幕=${r.summary.act} 牌组=${r.summary.deck} 遗物=${r.summary.relics}`);
      if (r.errors.length) {
        failed++;
        r.errors.forEach((e) => console.log('      ' + e));
      }
      if (VERBOSE) console.log('      summary:', JSON.stringify(r.summary));
    }
  } finally {
    server.close();
  }

  console.log('----------------------------------------');
  if (failed > 0) {
    console.log(`❌ ${failed}/${SEEDS.length} 个种子出现运行时错误`);
    process.exit(1);
  }
  console.log(`✅ ${SEEDS.length} 个种子全程无运行时错误`);
  process.exit(0);
}

main().catch((e) => {
  console.error('随机走查异常：', e);
  process.exit(1);
});
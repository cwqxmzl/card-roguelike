#!/usr/bin/env node
/**
 * Card Roguelike 渲染性能基准（qa/perf.js）
 *
 * 目的：用真实 HTTP + jsdom 加载 index.html，在新开一局后的真实游戏状态里
 * 测量渲染热路径耗时，作为渲染优化的「先测再改」依据与防回潮闸门。
 *
 * 被测场景（每项采样 runs 次取中位数）：
 *   a) enter_battle   进入战斗并渲染完整战斗界面（startBattle('normal') 全流程）
 *   b) hand_redraw    手牌 10 张时模拟「每次出牌后重绘」连续 20 次 renderBattle()
 *   c) map_render     3 幕地图渲染（每样本渲染 act0/1/2 三张地图）
 *   d) shop_open      进入商店并渲染（openShop() 全流程）+ shop_rerender 单独 renderShop()
 *   e) render50       状态不变时连续 50 次 renderBattle()：累计耗时 + DOM 节点数变化
 *   另有 calib_dom：固定 jsdom 创建元素微基准，用于跨机器换算阈值（见下）。
 *
 * 用法：
 *   node qa/perf.js                  # 人类可读表格 + 断言
 *   node qa/perf.js --json           # 机器可读 JSON（stdout 只有 JSON）
 *   node qa/perf.js --html <file>    # 用指定 index.html 作为入口（基线：git show HEAD:index.html）
 *   node qa/perf.js --runs 20        # 采样次数（默认 15）
 *   node qa/perf.js --baseline       # 基线模式：不跑「相对基线」与「跳过重绘」断言
 *   node qa/perf.js --no-assert      # 只测量不断言
 *
 * 断言（优化后必须全绿；失败可见可读）：
 *   1. 每个关键场景中位数不超过 BASELINE 的 1.5 倍（阈值按 calib_dom 相对基线做跨机器缩放，
 *      缩放系数 clamp 到 [1, 3]，保证慢机器不误报、真回归不放水）。
 *   2. 连续 50 次 renderBattle() 后 DOM 节点数不增长（等于首次渲染后的节点数）。
 *   3. 状态未变化时二次 renderBattle()：区块结构性重建次数为 0、日志 DOM 变更为 0
 *      （依赖 js/render-battle.js 暴露的 RENDER_METRICS；基线模式自动跳过）。
 *   4. 功能一致性：手牌/法力/日志/血量文本与状态一致；状态变化后能正确重绘。
 *   5. 指纹完备性：20+ 步确定性状态变更后，「指纹跳过渲染」与「强制全量渲染(renderBattle(true))」
 *      产出的 #screen-battle DOM 完全一致（防止优化把某字段漏出指纹导致 UI 过期）。
 *
 * 依赖：仅 Node 内置模块 + 仓库已装的 jsdom（无新增运行时依赖）。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = 'index.html';

// ---------------------------------------------------------------------------
// 基线常量
//   「基线」= git HEAD（fe2fb01）的构建产物 index.html，在同一台机器上用本文件
//   同一组场景/采样次数（runs=15）测得。断言允许 1.5 倍回归余量，并按 calib_dom
//   的机器速度比例缩放（见 baselineLimit）。
//   重新测基线：node qa/perf.js --html <HEAD 产物> --baseline --json
// ---------------------------------------------------------------------------
const BASELINE = {
  source: 'HEAD fe2fb01 index.html',
  machine: 'Windows / Node 26.13.1 / jsdom 30.1.3',
  runs: 15,
  // 场景中位数（ms）。取「同一 harness 连跑 3 次、每次 runs=15 的中位数」再取中位数，
  // 降低单次运行的机器噪声（单次运行各场景抖动约 ±8%）。
  enter_battle: 2.592,
  hand_redraw_total20: 42.491,
  map_render_total3: 3.998,
  shop_open: 2.162,
  shop_rerender: 1.997,
  render50_total: 95.262,
  calib_dom: 7.763,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// ---------------------------------------------------------------------------
// 参数
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const opts = {
    json: false,
    html: null,
    runs: 15,
    baseline: false,
    noAssert: false,
    verbose: false,
    label: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--baseline') opts.baseline = true;
    else if (a === '--no-assert') opts.noAssert = true;
    else if (a === '--verbose') opts.verbose = true;
    else if (a === '--html') opts.html = argv[++i];
    else if (a === '--runs') opts.runs = Math.max(1, parseInt(argv[++i], 10) || 15);
    else if (a === '--label') opts.label = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('用法: node qa/perf.js [--json] [--html <index.html>] [--runs N] [--baseline] [--no-assert] [--verbose]');
      process.exit(0);
    } else {
      console.error('未知参数: ' + a);
      process.exit(2);
    }
  }
  return opts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// 静态服务器：'/' 与 '/index.html' 返回被测入口，其余路径回落到仓库根目录
//（基线运行时 index.html 放在 TEMP，仍共用同一份 assets/）
// ---------------------------------------------------------------------------
function startServer(htmlPath) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let pathname;
      try {
        pathname = decodeURIComponent(req.url.split('?')[0]);
      } catch (e) {
        res.writeHead(400);
        res.end('bad request');
        return;
      }
      let filePath;
      if (pathname === '/' || pathname === '/' + ENTRY) {
        filePath = htmlPath || path.join(ROOT, ENTRY);
      } else {
        filePath = path.join(ROOT, pathname);
        const resolved = path.resolve(filePath);
        // 目录穿越保护：只允许仓库内文件
        if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
          res.writeHead(403);
          res.end('forbidden');
          return;
        }
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// ---------------------------------------------------------------------------
// 加载页面并等待全部内联脚本就绪
// ---------------------------------------------------------------------------
async function loadPage(base, verbose) {
  let jsdomPkg;
  try {
    jsdomPkg = require('jsdom');
  } catch (e) {
    throw new Error('缺少 jsdom 依赖，请先执行 npm install（' + e.message + '）');
  }
  const logs = [];
  const vc = new jsdomPkg.VirtualConsole();
  vc.on('jsdomError', (e) => logs.push('jsdomError: ' + ((e && e.message) || String(e))));
  vc.on('error', (...args) => logs.push('console.error: ' + args.join(' ')));
  if (verbose) {
    const real = new jsdomPkg.VirtualConsole();
    real.sendTo(console);
    vc.sendTo(console);
  }

  const dom = await jsdomPkg.JSDOM.fromURL(base + '/', {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  const w = dom.window;
  const d = w.document;
  const runtimeErrors = [];
  w.addEventListener('error', (e) => {
    runtimeErrors.push((e && e.error && e.error.message) || (e && e.message) || String(e));
  });
  w.addEventListener('unhandledrejection', (e) => {
    runtimeErrors.push('unhandledrejection: ' + (e && e.reason));
  });

  const deadline = Date.now() + 20000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      // 注意：G.player 要等初始化后才有，这里只检查脚本已全部执行完毕
      ready = w.eval(
        'typeof startNewRun === "function" && typeof renderBattle === "function" && ' +
          'typeof openShop === "function" && typeof CLASSES === "object" && ' +
          'typeof renderMap === "function" && typeof generateMap === "function"'
      );
    } catch (e) {
      ready = false;
    }
    if (ready) break;
    await sleep(50);
  }
  if (!ready) throw new Error('页面脚本未就绪（20s 超时）');

  const hasMetrics = w.eval('typeof RENDER_METRICS !== "undefined" && !!RENDER_METRICS');
  return { dom, w, d, logs, runtimeErrors, hasMetrics };
}

// ---------------------------------------------------------------------------
// 页面内执行辅助
// ---------------------------------------------------------------------------
function runPage(w, script) {
  const raw = w.eval(script);
  if (typeof raw !== 'string') throw new Error('页面脚本返回值不是字符串: ' + typeof raw);
  return JSON.parse(raw);
}

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const med = median(sorted);
  return {
    medianMs: round(med),
    minMs: round(sorted[0]),
    p90Ms: round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))]),
    maxMs: round(sorted[sorted.length - 1]),
    samples: sorted.map(round),
  };
}

function median(sorted) {
  const n = sorted.length;
  if (!n) return 0;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
}

function round(v) {
  return Math.round(v * 1000) / 1000;
}

// ---------------------------------------------------------------------------
// 场景脚本（全部在页面 realm 内计时，避免跨 realm 调用开销污染结果）
// ---------------------------------------------------------------------------

/** 测量前预热：把三条渲染路径（战斗/地图/商店）都跑一遍，消除首次解析/JIT 预热差异。
 *  不同平台与不同优化版本在「冷启动」上的差异会污染中位数；预热后所有场景在同一热状态下比较。 */
const PAGE_WARMUP = `
(function () {
  RNG.seed(9001);
  startBattle('normal');
  renderBattle();
  renderBattle(true);
  var mcard = { id: 'warm_m', name: '预热随从', cost: 1, type: 'minion', attack: 1, hp: 1, art: 'w', text: '' };
  G.player.minions = [createMinion(mcard, true), createMinion(mcard, true)];
  G.enemy.minions = [createMinion(mcard, false), createMinion(mcard, false)];
  G.player.hand = [];
  for (var i = 0; i < 10; i++) G.player.hand.push(Object.assign({}, CARD_POOL[i], { uid: 'warm_h' + i }));
  for (var k = 0; k < 10; k++) {
    G.player.mana = 10 - (k % 6);
    G.battle.log.push({ msg: '预热 ' + k, type: 'system' });
    renderBattle();
  }
  showScreen('map');
  for (var mi = 0; mi < 10; mi++) renderMap();
  G.gold = 500;
  openShop();
  for (var si = 0; si < 10; si++) renderShop();
  hideOverlay('overlay-shop');
  showScreen('map');
  renderMap();
  return JSON.stringify({ ok: true });
})()
`;

/** 通用：初始化一局到地图界面（不进入战斗） */
const PAGE_SETUP = `
(function () {
  try {
    localStorage.clear();
    localStorage.setItem('tutorialSeen', '1');
    localStorage.setItem('tutorialBattleDone', '1');
  } catch (e) { /* ignore */ }
  SETTINGS.animations = false;
  SETTINGS.sfx = false;
  SETTINGS.music = false;
  startNewRun();
  var classIds = Object.keys(CLASSES);
  selectClass(classIds[0]);
  applyStartingBonus(STARTING_BONUSES[0].id);
  hideOverlay('overlay-initial-reward');
  showScreen('map');
  renderMap();
  return JSON.stringify({ ok: true, classId: classIds[0] });
})()
`;

/** 在页面内构造「完整战斗界面」的确定性状态（10 手牌 / 双方各 2 随从 / 12 条日志） */
const PAGE_BUILD_FULL_BATTLE = `
function __perfBuildBattle(pool, suffix) {
  startBattle('normal');
  G.player.hand = [];
  for (var i = 0; i < 10; i++) {
    var base = pool[(i * 37 + 11) % pool.length];
    G.player.hand.push(Object.assign({}, base, { uid: 'perf_h' + suffix + '_' + i }));
  }
  G.player.mana = 10;
  G.player.maxMana = 10;
  G.player.deck = G.player.deck || [];
  var mcard = { id: 'perf_m', name: '测试随从', cost: 2, type: 'minion', attack: 2, hp: 3, art: 'x', text: '' };
  G.player.minions = [];
  G.enemy.minions = [];
  G.player.minions.push(createMinion(mcard, true));
  G.player.minions.push(createMinion(mcard, true));
  G.enemy.minions.push(createMinion(mcard, false));
  G.enemy.minions.push(createMinion(mcard, false));
  G.battle.log = [];
  for (var L = 0; L < 12; L++) G.battle.log.push({ msg: '准备 ' + L, type: 'system' });
  renderBattle();
}
`;

function pageEnterBattleScript(runs) {
  return `(function () {
  ${PAGE_BUILD_FULL_BATTLE}
  var out = [];
  for (var k = 0; k < ${runs}; k++) {
    // 固定随机源：敌人/抽牌每次相同，避免随机内容差异污染耗时中位数
    RNG.seed(1000 + k);
    var t0 = performance.now();
    startBattle('normal');
    out.push(performance.now() - t0);
  }
  return JSON.stringify({ samples: out });
})()`;
}

function pageHandRedrawScript(runs, inner) {
  return `(function () {
  ${PAGE_BUILD_FULL_BATTLE}
  var pool = CARD_POOL;
  var out = [];
  for (var s = 0; s < ${runs}; s++) {
    RNG.seed(2000 + s);
    __perfBuildBattle(pool, s);
    var t0 = performance.now();
    for (var k = 0; k < ${inner}; k++) {
      // 模拟一次出牌后的真实状态变化：手牌换一张、法力变化、日志新增、随从掉血
      var h = G.player.hand;
      h.splice(k % h.length, 1);
      var base = pool[(k * 13 + 5 + s) % pool.length];
      h.push(Object.assign({}, base, { uid: 'perf_t' + s + '_' + k }));
      G.player.mana = Math.max(0, 10 - (k % 5));
      G.battle.log.push({ msg: '第 ' + (k + 1) + ' 次出牌', type: 'player' });
      if (G.player.minions.length) {
        var pm = G.player.minions[k % G.player.minions.length];
        pm.currentHp = Math.max(1, pm.maxHp - (k % 3));
      }
      if (G.enemy.minions.length) {
        var em = G.enemy.minions[k % G.enemy.minions.length];
        em.currentHp = Math.max(1, em.maxHp - ((k * 2) % 3));
      }
      renderBattle();
    }
    out.push(performance.now() - t0);
  }
  return JSON.stringify({ samples: out, renders: ${inner} });
})()`;
}

function pageMapScript(runs) {
  return `(function () {
  var savedAct = G.act;
  var maps = [];
  for (var a = 0; a < 3; a++) {
    RNG.seed(3000 + a);
    G.act = a;
    generateMap(a);
    maps.push(G.map);
  }
  // 制造真实进度（已完成 / 可用 / 锁定三种节点样式都会走到）
  maps[0].rows[0].forEach(function (n) { n.completed = true; n.available = false; });
  if (maps[0].rows[1]) maps[0].rows[1].forEach(function (n, i) { n.available = i === 0; });
  if (maps[1].rows[0]) maps[1].rows[0].forEach(function (n) { n.completed = true; });
  showScreen('map');
  var out = [];
  for (var s = 0; s < ${runs}; s++) {
    var t0 = performance.now();
    for (var a = 0; a < 3; a++) {
      G.map = maps[a];
      G.act = a;
      renderMap();
    }
    out.push(performance.now() - t0);
  }
  G.act = savedAct;
  G.map = maps[0];
  renderMap();
  return JSON.stringify({ samples: out, maps: 3 });
})()`;
}

function pageShopOpenScript(runs) {
  return `(function () {
  var out = [];
  for (var s = 0; s < ${runs}; s++) {
    G.gold = 500;
    RNG.seed(4000 + s);
    var t0 = performance.now();
    openShop();
    out.push(performance.now() - t0);
  }
  hideOverlay('overlay-shop');
  return JSON.stringify({ samples: out });
})()`;
}

function pageShopRerenderScript(runs) {
  return `(function () {
  G.gold = 500;
  RNG.seed(4100);
  openShop();
  showOverlay('overlay-shop');
  var out = [];
  for (var s = 0; s < ${runs}; s++) {
    var t0 = performance.now();
    renderShop();
    out.push(performance.now() - t0);
  }
  hideOverlay('overlay-shop');
  return JSON.stringify({ samples: out });
})()`;
}

function pageRender50Script(runs, inner) {
  return `(function () {
  ${PAGE_BUILD_FULL_BATTLE}
  var pool = CARD_POOL;
  __perfBuildBattle(pool, 'e');
  var nodesBefore = document.getElementsByTagName('*').length;
  var out = [];
  var nodeDeltas = [];
  for (var s = 0; s < ${runs}; s++) {
    var t0 = performance.now();
    for (var k = 0; k < ${inner}; k++) renderBattle();
    out.push(performance.now() - t0);
    nodeDeltas.push(document.getElementsByTagName('*').length - nodesBefore);
  }
  return JSON.stringify({
    samples: out,
    renders: ${inner},
    domNodesBefore: nodesBefore,
    domNodesAfter: document.getElementsByTagName('*').length,
    domNodeDeltas: nodeDeltas,
  });
})()`;
}

function pageCalibScript(runs) {
  return `(function () {
  var out = [];
  for (var s = 0; s < ${runs}; s++) {
    var t0 = performance.now();
    var container = document.createElement('div');
    for (var r = 0; r < 5; r++) {
      var wrap = document.createElement('div');
      for (var i = 0; i < 200; i++) {
        var el = document.createElement('div');
        el.className = 'calib-item';
        el.textContent = 'calib-' + i;
        wrap.appendChild(el);
      }
      container.appendChild(wrap);
    }
    document.body.appendChild(container);
    container.remove();
    out.push(performance.now() - t0);
  }
  return JSON.stringify({ samples: out });
})()`;
}

// ---------------------------------------------------------------------------
// 断言 1：DOM 一致性 / 状态未变时零结构性重绘 / 状态变化能正确反映
// ---------------------------------------------------------------------------
function pageFunctionalAssertScript() {
  return `(function () {
  var failures = [];
  function ok(name, cond, detail) {
    if (!cond) failures.push(name + (detail ? ' -> ' + detail : ''));
  }
  ${PAGE_BUILD_FULL_BATTLE}
  var pool = CARD_POOL;
  __perfBuildBattle(pool, 'a');
  renderBattle(true);

  // ---- 1) 基础 DOM 与状态一致 ----
  var handEls = document.querySelectorAll('#hand-area .card');
  ok('手牌 DOM 数量 = 手牌数', handEls.length === G.player.hand.length,
    handEls.length + '/' + G.player.hand.length);
  var manaEls = document.querySelectorAll('#mana-bar .mana-crystal');
  ok('法力条始终 10 颗水晶', manaEls.length === 10, String(manaEls.length));
  var fullEls = document.querySelectorAll('#mana-bar .mana-crystal.full').length;
  var expectFull = Math.max(0, Math.min(10, G.player.mana));
  ok('满法力水晶数 = 法力值', fullEls === expectFull, fullEls + '/' + expectFull);
  var logEls = document.querySelectorAll('#battle-log .battle-log-entry').length;
  ok('日志条数 = min(25, 日志长度)', logEls === Math.min(25, G.battle.log.length),
    logEls + '/' + Math.min(25, G.battle.log.length));
  ok('敌人血量文本正确',
    document.getElementById('enemy-hp-text').textContent === (G.enemy.hp + '/' + G.enemy.maxHp),
    document.getElementById('enemy-hp-text').textContent);
  ok('玩家血量文本正确',
    document.getElementById('player-hp-text').textContent === (G.player.hp + '/' + G.player.maxHp),
    document.getElementById('player-hp-text').textContent);
  ok('回合信息包含「回合」',
    document.getElementById('battle-turn-info').textContent.indexOf('回合') >= 0,
    document.getElementById('battle-turn-info').textContent);
  ok('随从 DOM 数量 = 双方随从数',
    document.querySelectorAll('#player-minions .minion').length === G.player.minions.length &&
      document.querySelectorAll('#enemy-minions .minion').length === G.enemy.minions.length,
    document.querySelectorAll('#player-minions .minion').length + ',' +
      document.querySelectorAll('#enemy-minions .minion').length);

  // ---- 2) 状态未变时二次重绘：结构性重建次数必须为 0 ----
  renderBattle(true); // 先强制全量，保证缓存与 DOM 一致
  if (typeof RENDER_METRICS !== 'undefined' && RENDER_METRICS) {
    resetRenderMetrics();
    renderBattle();
    var m1 = JSON.parse(JSON.stringify(RENDER_METRICS));
    renderBattle();
    var m2 = JSON.parse(JSON.stringify(RENDER_METRICS));
    var dSection = m2.sectionRebuilds - m1.sectionRebuilds;
    var dLog = (m2.logRebuilds + m2.logAppends) - (m1.logRebuilds + m1.logAppends);
    ok('状态未变时二次 renderBattle 区块重建次数为 0', dSection === 0, 'delta=' + dSection);
    ok('状态未变时二次 renderBattle 日志 DOM 变更为 0', dLog === 0, 'delta=' + dLog);
    ok('renderBattle 调用计数正常', m2.battleCalls - m1.battleCalls === 1,
      String(m2.battleCalls - m1.battleCalls));
  } else {
    failures.push('RENDER_METRICS 未定义（优化未生效或运行的是基线构建）');
  }

  // ---- 3) 状态变化必须被正确反映（防止指纹漏字段导致 UI 过期）----
  G.enemy.hp = Math.max(1, G.enemy.hp - 7);
  renderBattle();
  ok('敌人血量变化后正确重绘',
    document.getElementById('enemy-hp-text').textContent === (G.enemy.hp + '/' + G.enemy.maxHp),
    document.getElementById('enemy-hp-text').textContent);

  G.player.mana = 3;
  renderBattle();
  var fullAfter = document.querySelectorAll('#mana-bar .mana-crystal.full').length;
  ok('法力变化后水晶正确重绘', fullAfter === 3, String(fullAfter));

  var handEls2 = document.querySelectorAll('#hand-area .card');
  var c0 = G.player.hand[0];
  var oldCost = c0.cost;
  c0.cost = (c0.cost || 0) + 3;
  renderBattle();
  ok('手牌费用变化后费用文本更新',
    document.querySelectorAll('#hand-area .card')[0].querySelector('.card-cost').textContent ===
      String(getCardCost(c0)),
    document.querySelectorAll('#hand-area .card')[0].querySelector('.card-cost').textContent);
  c0.cost = oldCost;

  var m0 = G.player.minions[0];
  m0.currentHp = Math.max(1, m0.maxHp - 1);
  renderBattle();
  ok('随从生命变化后数值更新',
    document.querySelector('#player-minions .minion .card-hp').textContent === String(m0.currentHp),
    document.querySelector('#player-minions .minion .card-hp').textContent);

  G.battle.log.push({ msg: '断言日志', type: 'system' });
  renderBattle();
  var logEls2 = document.querySelectorAll('#battle-log .battle-log-entry');
  ok('日志追加后可见且内容正确',
    logEls2.length > 0 && logEls2[logEls2.length - 1].textContent === '断言日志',
    logEls2.length + ' 条');

  G.player.mana = 0;
  renderBattle();
  var allUnplayable = Array.prototype.every.call(
    document.querySelectorAll('#hand-area .card'),
    function (el) { return el.classList.contains('unplayable'); }
  );
  ok('法力 0 时手牌全部 unplayable（playable 状态参与指纹）', allUnplayable);
  G.player.mana = 10;
  renderBattle();
  var anyPlayable = Array.prototype.some.call(
    document.querySelectorAll('#hand-area .card'),
    function (el) { return el.classList.contains('playable'); }
  );
  ok('法力 10 时存在可出手牌', anyPlayable);

  // ---- 4) 复用节点上的事件处理器必须仍绑定到「当前」卡牌与索引 ----
  // 这是复用方案最容易出错的点：节点被复用时如果 onclick 仍指向旧索引，会打出错误的牌。
  var clickBase = { id: 'perf_wisp', name: '测试小兵', cost: 1, type: 'minion', attack: 1, hp: 1, art: 'w', text: '' };
  G.player.hand = [];
  for (var ci = 0; ci < 10; ci++) {
    G.player.hand.push(Object.assign({}, clickBase, { uid: 'click_' + ci, name: '测试小兵' + ci }));
  }
  G.player.minions = [];
  G.player.mana = 10;
  G.battle.targetingMode = null;
  renderBattle();
  // 让中间一张卡在下一帧换位（模拟出牌后索引前移），再点击复用节点
  G.player.hand.splice(0, 2);
  var clickName = G.player.hand[2].name;
  renderBattle(); // 复用其余 8 张节点，索引整体前移
  var handBefore = G.player.hand.length;
  document.querySelectorAll('#hand-area .card')[2].click();
  var playedRight = G.player.hand.length === handBefore - 1 &&
    G.player.minions.length === 1 && G.player.minions[0].name === clickName;
  ok('复用节点点击后按当前索引打出正确卡牌', playedRight,
    'hand ' + handBefore + '->' + G.player.hand.length + ' minion=' +
      (G.player.minions[0] ? G.player.minions[0].name : 'null'));

  // 随从节点复用后点击仍应进入攻击指向模式
  G.battle.targetingMode = null;
  G.battle.selectedMinion = null;
  var pm = G.player.minions[0];
  pm.canAttack = true;
  pm.attacksLeft = 1;
  G.battle.isPlayerTurn = true;
  renderBattle();
  document.querySelector('#player-minions .minion').click();
  ok('复用随从节点点击后进入攻击指向模式', G.battle.targetingMode === 'target' && G.battle.selectedMinion === pm,
    String(G.battle.targetingMode));
  G.battle.targetingMode = null;
  G.battle.selectedMinion = null;
  renderBattle();

  // 不可出的手牌点击仍走「查看详情」
  G.player.mana = 0;
  renderBattle();
  document.querySelectorAll('#hand-area .card')[0].click();
  ok('法力 0 时点击手牌进入卡牌详情（行为不变）',
    document.getElementById('card-detail-overlay').classList.contains('active'));
  closeCardDetail();

  return JSON.stringify({ failures: failures, checks: 24, total: document.getElementsByTagName('*').length });
})()`;
}

// ---------------------------------------------------------------------------
// 断言 2：指纹完备性 fuzz —— 优化渲染 vs 强制全量渲染的 DOM 快照必须一致
// ---------------------------------------------------------------------------
function pageFuzzAssertScript(steps) {
  return `(function () {
  var failures = [];
  ${PAGE_BUILD_FULL_BATTLE}
  var pool = CARD_POOL;
  __perfBuildBattle(pool, 'f');
  renderBattle(true);

  var LCG = 20260611;
  function rnd() {
    LCG = (LCG * 1103515245 + 12345) & 0x7fffffff;
    return LCG / 0x7fffffff;
  }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function snap() {
    var scr = document.getElementById('screen-battle');
    var banner = document.getElementById('tutorial-banner');
    return scr.innerHTML + '||TUT||' + (banner ? banner.outerHTML : '');
  }
  function firstDiff(a, b) {
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) if (a[i] !== b[i]) {
      return '#' + i + ' ' + JSON.stringify(a.slice(Math.max(0, i - 40), i + 40)) +
        ' != ' + JSON.stringify(b.slice(Math.max(0, i - 40), i + 40));
    }
    return '长度不同 ' + a.length + ' != ' + b.length;
  }
  function bumpMinion(list, isPlayer) {
    if (!list.length) {
      var mc = { id: 'fz_m' + list.length, name: '随从', cost: 1, type: 'minion', attack: 2, hp: 2, art: 'o', text: '' };
      list.push(createMinion(mc, isPlayer));
      return;
    }
    var m = list[Math.floor(rnd() * list.length)];
    var field = pick(['currentHp', 'currentAttack', 'frozen', 'taunt', 'divineShield',
      'canAttack', 'attacksLeft', 'evolved', 'windfury', 'rebirth', 'uid', 'art', 'maxHp']);
    if (field === 'currentHp') m.currentHp = 1 + Math.floor(rnd() * 8);
    else if (field === 'currentAttack') m.currentAttack = Math.floor(rnd() * 9);
    else if (field === 'attacksLeft') m.attacksLeft = Math.floor(rnd() * 3);
    else if (field === 'maxHp') m.maxHp = 1 + Math.floor(rnd() * 8);
    else if (field === 'uid') m.uid = 'fz_' + Math.floor(rnd() * 1e6);
    else if (field === 'art') m.art = pick(['x', 'y', 'z']);
    else m[field] = rnd() < 0.5;
  }

  var mismatches = 0;
  var firstMismatch = null;
  for (var step = 0; step < ${steps}; step++) {
    var m1 = step % 14;
    var m2 = (step * 7 + 3) % 14;
    var kinds = [m1, m2];
    for (var ki = 0; ki < kinds.length; ki++) {
      var kind = kinds[ki];
      if (kind === 0) G.player.hp = 1 + Math.floor(rnd() * 30);
      else if (kind === 1) G.player.armor = Math.floor(rnd() * 10);
      else if (kind === 2) G.enemy.hp = 1 + Math.floor(rnd() * G.enemy.maxHp);
      else if (kind === 3) G.enemy.armor = Math.floor(rnd() * 10);
      else if (kind === 4) G.player.mana = Math.floor(rnd() * 12);
      else if (kind === 5) G.player.heroPower.used = rnd() < 0.5;
      else if (kind === 6) {
        G.player.weapon = rnd() < 0.5 ? null :
          { id: 'w', name: '剑', attack: 3, currentDurability: Math.floor(rnd() * 4) };
      } else if (kind === 7) {
        var h = G.player.hand;
        if (!h.length) {
          h.push(Object.assign({}, pool[0], { uid: 'fz_h' + step }));
        } else {
          var c = h[Math.floor(rnd() * h.length)];
          c.cost = Math.floor(rnd() * 8);
          c.upgraded = rnd() < 0.5;
          c.name = '改名' + step;
          c.text = '描述' + step;
        }
      } else if (kind === 8) {
        bumpMinion(G.player.minions, true);
      } else if (kind === 9) {
        bumpMinion(G.enemy.minions, false);
      } else if (kind === 10) {
        G.battle.isPlayerTurn = rnd() < 0.5;
        G.battle.turn = 1 + step;
        G.battle.heroCanAttack = rnd() < 0.5;
        G.battle.ended = false;
        G.battle.tutorialMsg = rnd() < 0.5 ? '教学提示' + step : null;
        var useTarget = rnd() < 0.35;
        G.battle.targetingMode = useTarget ? 'target' : null;
        G.battle.selectedMinion = useTarget
          ? (G.enemy.minions[0] || G.player.minions[0] || null)
          : null;
        G.battle.spellTargeting = null;
        G.battle.battlecryTargeting = null;
        G.battle.heroPowerTargeting = null;
      } else if (kind === 11) {
        G.enemy.intent = pick(['attack', 'spell', 'defend', 'idle', null]);
        G.enemy.enraged = rnd() < 0.5;
        G.enemy.previewIntent = rnd() < 0.5 ? null : {
          type: pick(['attack', 'summon', 'spell', 'weapon', 'defend', 'idle']),
          atk: Math.floor(rnd() * 6), atkLow: 1, atkHigh: 3,
        };
        G.enemy.mana = Math.floor(rnd() * 11);
        G.enemy.maxMana = 10;
        G.enemy.hand = G.enemy.hand || [];
        G.enemy.hand.length = Math.floor(rnd() * 6);
      } else if (kind === 12) {
        G.player.states = rnd() < 0.5 ? { poison: { stacks: 2 }, weak: { stacks: 1 } } : {};
        G.enemy.states = rnd() < 0.5 ? { poison: { stacks: 3 } } : {};
        G.player.drawPile = new Array(Math.floor(rnd() * 12)).fill(0);
        G.player.discardPile = new Array(Math.floor(rnd() * 6)).fill(0);
      } else if (kind === 13) {
        G.player.portrait = pick(['🧙', '🧝', 'x']);
        G.player.portraitImg = rnd() < 0.3 ? 'assets/test.png' : null;
        G.enemy.portrait = pick(['👹', '🐺', 'y']);
        G.enemy.name = '敌人' + step;
        G.player.evolvePoints = Math.floor(rnd() * 3);
        if (G.player.minions.length) {
          var em = G.player.minions[Math.floor(rnd() * G.player.minions.length)];
          em.evolve = rnd() < 0.5;
          em.dead = false;
        }
      }
    }
    renderBattle();
    var a = snap();
    renderBattle(true);
    var b = snap();
    if (a !== b) {
      mismatches++;
      if (firstMismatch === null) firstMismatch = 'step ' + step + ': ' + firstDiff(a, b);
      renderBattle(); // 让缓存与 DOM 重新一致后继续
    }
  }
  if (mismatches > 0) failures.push('指纹跳过与全量重绘 DOM 不一致 ' + mismatches + ' 次，首个: ' + firstMismatch);
  return JSON.stringify({ failures: failures, steps: ${steps}, mismatches: mismatches, total: document.getElementsByTagName('*').length });
})()`;
}

// ---------------------------------------------------------------------------
// 断言 3：连续 50 次重绘后 DOM 节点数不增长
// ---------------------------------------------------------------------------
function pageDomGrowthAssertScript() {
  return `(function () {
  var failures = [];
  ${PAGE_BUILD_FULL_BATTLE}
  var pool = CARD_POOL;
  __perfBuildBattle(pool, 'g');
  renderBattle();
  function countBy(tag) {
    var o = { tag: tag, total: document.getElementsByTagName('*').length };
    ['hand-area', 'player-minions', 'enemy-minions', 'battle-log', 'mana-bar',
      'map-nodes', 'shop-content', 'reward-cards', 'deck-view-content',
      'achievement-list', 'card-tooltip'].forEach(function (id) {
      var el = document.getElementById(id);
      o[id] = el ? el.getElementsByTagName('*').length : -1;
    });
    o.tutorialBanner = !!document.getElementById('tutorial-banner');
    o.screenBattle = document.getElementById('screen-battle').getElementsByTagName('*').length;
    return o;
  }
  var c0 = countBy('base');
  var base = document.getElementsByTagName('*').length;
  // 先把日志填满 25 条窗口（日志上限），后续 50 次状态变化只会在窗口内滚动，节点数应恒定
  while (G.battle.log.length < 25) {
    G.battle.log.push({ msg: '预热 ' + G.battle.log.length, type: 'system' });
  }
  renderBattle();
  base = document.getElementsByTagName('*').length;
  for (var i = 0; i < 50; i++) {
    G.player.mana = 10 - (i % 6);
    G.battle.log.push({ msg: '增长检查 ' + i, type: 'system' });
    renderBattle();
  }
  var after = document.getElementsByTagName('*').length;
  if (after !== base) failures.push('连续 50 次（含状态变化）重绘后 DOM 节点数变化: ' + base + ' -> ' + after);
  var before2 = after;
  for (var j = 0; j < 50; j++) renderBattle();
  var after2 = document.getElementsByTagName('*').length;
  if (after2 !== before2) failures.push('状态不变连续 50 次重绘后 DOM 节点数变化: ' + before2 + ' -> ' + after2);
  return JSON.stringify({ failures: failures, base: base, after: after, afterUnchanged: after2,
    c0: c0, c1: countBy('after') });
})()`;
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------
async function main() {
  const opts = parseArgs(process.argv);
  const label = opts.label || (opts.html ? 'custom-html' : 'working-tree');

  if (!opts.json) console.log('Card Roguelike 渲染性能基准');

  // 校验入口
  const htmlPath = opts.html ? path.resolve(process.cwd(), opts.html) : null;
  if (htmlPath && !fs.existsSync(htmlPath)) {
    throw new Error('--html 指定的入口不存在: ' + htmlPath);
  }

  const server = await startServer(htmlPath);
  const base = 'http://127.0.0.1:' + server.address().port;
  let page = null;
  let result = null;
  try {
    page = await loadPage(base, opts.verbose);
    const { w } = page;

    if (page.runtimeErrors.length > 0) {
      throw new Error('页面加载出现运行时错误: ' + page.runtimeErrors.join(' | '));
    }

    // 初始化到地图界面（页面内一次性设置），并预热三条渲染路径
    runPage(w, PAGE_SETUP);
    runPage(w, PAGE_WARMUP);

    const runs = opts.runs;

    // ---- a) 进入战斗并渲染完整界面 ----
    const enter = runPage(w, pageEnterBattleScript(runs));

    // ---- b) 手牌 10 张时连续 20 次重绘（模拟每次出牌后） ----
    const handRedraw = runPage(w, pageHandRedrawScript(runs, 20));

    // ---- c) 3 幕地图渲染 ----
    const mapRender = runPage(w, pageMapScript(runs));

    // ---- d) 商店界面渲染 ----
    const shopOpen = runPage(w, pageShopOpenScript(runs));
    const shopRerender = runPage(w, pageShopRerenderScript(runs));

    // ---- e) 连续 50 次 renderBattle 累计耗时 + DOM 节点数 ----
    const render50 = runPage(w, pageRender50Script(runs, 50));

    // ---- 校准（跨机器阈值缩放用） ----
    const calib = runPage(w, pageCalibScript(runs));

    // ---- 断言 ----
    const assertions = [];
    const pushAssert = (name, passed, detail) => assertions.push({ name, passed, detail: detail || '' });
    let growthDiag = null;
    let diagCount = null;

    if (!opts.baseline && !opts.noAssert) {
      const fun = runPage(w, pageFunctionalAssertScript());
      for (const msg of fun.failures) pushAssert(msg, false, '功能一致性');
      if (fun.failures.length === 0) pushAssert('功能一致性（手牌/法力/日志/血量/状态变化重绘）', true);

      const fz = runPage(w, pageFuzzAssertScript(24));
      if (fz.mismatches > 0) pushAssert('指纹完备性：优化渲染与强制全量渲染 DOM 一致', false, fz.failures.join('; '));
      else pushAssert('指纹完备性：' + fz.steps + ' 步状态变更后优化渲染与强制全量渲染 DOM 一致', true);

      const growth = runPage(w, pageDomGrowthAssertScript());
      growthDiag = { base: growth.base, after: growth.after, afterUnchanged: growth.afterUnchanged,
        before: growth.c0, result: growth.c1 };
      if (growth.failures.length > 0) {
        pushAssert('DOM 节点数不增长', false,
          growth.failures.join('; ') + ' | ' + JSON.stringify(growth.c0) + ' -> ' + JSON.stringify(growth.c1));
      } else {
        pushAssert('DOM 节点数不增长（状态变化/状态不变各 50 次重绘后 ' + growth.base + ' 节点不变）', true);
      }

      // DIAG 为空：性能优化不能靠「吞异常」兜底（与 smoke/fuzz/race 同一契约）
      diagCount = w.eval('typeof DIAG !== "undefined" && DIAG.count ? DIAG.count() : -1');
      pushAssert('基准全程 DIAG 为空（未被吞的异常 = 0）', diagCount === 0, 'DIAG.count()=' + diagCount);
      pushAssert('基准全程无未捕获运行时错误', page.runtimeErrors.length === 0,
        [...new Set(page.runtimeErrors)].slice(0, 3).join(' | '));
    } else {
      pushAssert('断言（相对基线/跳过计数）', true, '基线模式或 --no-assert：已跳过');
    }

    const scen = {
      enter_battle: stats(enter.samples),
      hand_redraw: {
        total20: stats(handRedraw.samples),
        renders: handRedraw.renders,
      },
      map_render: {
        total3: stats(mapRender.samples),
        maps: mapRender.maps,
      },
      shop_open: stats(shopOpen.samples),
      shop_rerender: stats(shopRerender.samples),
      render50: {
        total50: stats(render50.samples),
        renders: render50.renders,
        domNodesBefore: render50.domNodesBefore,
        domNodesAfter: render50.domNodesAfter,
        domNodeDeltas: render50.domNodeDeltas,
        growthDiagnostics: growthDiag,
      },
      calib_dom: stats(calib.samples),
    };

    // 派生指标
    const per = (total, n) => round(total / n);
    const ops = (ms) => (ms > 0 ? Math.round(1000 / ms) : Infinity);
    scen.derived = {
      enter_battle: { medianMs: scen.enter_battle.medianMs, opsPerSec: ops(scen.enter_battle.medianMs) },
      hand_redraw_per: {
        medianMs: per(scen.hand_redraw.total20.medianMs, handRedraw.renders),
        opsPerSec: ops(per(scen.hand_redraw.total20.medianMs, handRedraw.renders)),
      },
      map_render_per: {
        medianMs: per(scen.map_render.total3.medianMs, mapRender.maps),
        opsPerSec: ops(per(scen.map_render.total3.medianMs, mapRender.maps)),
      },
      shop_rerender: { medianMs: scen.shop_rerender.medianMs, opsPerSec: ops(scen.shop_rerender.medianMs) },
      render50_per: {
        medianMs: per(scen.render50.total50.medianMs, render50.renders),
        opsPerSec: ops(per(scen.render50.total50.medianMs, render50.renders)),
      },
    };

    // 相对基线的性能断言（基线模式跳过；校准缩放）
    if (!opts.baseline && !opts.noAssert) {
      const calibBase = BASELINE.calib_dom;
      const calibNow = scen.calib_dom.medianMs;
      const scale = calibBase > 0 && calibNow > 0
        ? Math.min(3, Math.max(1, calibNow / calibBase))
        : 1;
      const limit = (baseMs) => round(baseMs * 1.5 * scale);
      const perfChecks = [
        ['进入战斗并渲染完整界面', BASELINE.enter_battle, scen.enter_battle.medianMs],
        ['手牌 10 张连续 20 次重绘（合计）', BASELINE.hand_redraw_total20, scen.hand_redraw.total20.medianMs],
        ['3 幕地图渲染（合计）', BASELINE.map_render_total3, scen.map_render.total3.medianMs],
        ['进入商店并渲染', BASELINE.shop_open, scen.shop_open.medianMs],
        ['商店界面单独重绘', BASELINE.shop_rerender, scen.shop_rerender.medianMs],
        ['状态不变连续 50 次 renderBattle（合计）', BASELINE.render50_total, scen.render50.total50.medianMs],
      ];
      for (const [name, baseMs, nowMs] of perfChecks) {
        if (!(baseMs > 0)) {
          pushAssert('性能阈值「' + name + '」', true, '未配置基线常量，跳过');
          continue;
        }
        const lim = limit(baseMs);
        pushAssert(
          '性能阈值「' + name + '」中位数 ' + round(nowMs) + 'ms ≤ 基线 ' + baseMs +
            'ms × 1.5 × 机器系数 ' + round(scale) + ' = ' + lim + 'ms',
          nowMs <= lim,
          '实际 ' + round(nowMs) + 'ms 超出阈值 ' + lim + 'ms'
        );
      }
    }

    result = {
      label,
      mode: opts.baseline ? 'baseline' : 'current',
      env: {
        node: process.version,
        jsdom: readJsdomVersion(),
        platform: process.platform,
        arch: process.arch,
        cpus: (require('os').cpus() || []).length,
      },
      runs,
      hasRenderMetrics: page.hasMetrics,
      baselines: BASELINE,
      scenarios: scen,
      assertions,
      diagCount: diagCount,
      passed: assertions.every((a) => a.passed),
      pageLogs: page.logs.slice(0, 20),
      runtimeErrors: page.runtimeErrors,
    };
  } finally {
    if (page && page.dom) {
      try { page.dom.window.close(); } catch (e) { /* ignore */ }
    }
    server.close();
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printHuman(result, opts);
  }

  if (!result.passed) process.exitCode = 1;
}

function readJsdomVersion() {
  try {
    return require(path.join(ROOT, 'node_modules', 'jsdom', 'package.json')).version;
  } catch (e) {
    return 'unknown';
  }
}

function fmtMs(v) {
  return (Math.round(v * 100) / 100).toFixed(2);
}

function printHuman(result, opts) {
  const s = result.scenarios;
  const d = s.derived;
  const rows = [
    ['a 进入战斗并渲染完整界面', 'enter_battle', s.enter_battle, d.enter_battle],
    ['b 手牌10张·20次重绘合计', 'hand_redraw', s.hand_redraw.total20, null],
    ['b 单次重绘（10 手牌）', 'hand_redraw_per', null, d.hand_redraw_per],
    ['c 3幕地图渲染合计', 'map_render', s.map_render.total3, null],
    ['c 单张地图渲染', 'map_render_per', null, d.map_render_per],
    ['d 进入商店并渲染', 'shop_open', s.shop_open, { medianMs: s.shop_open.medianMs, opsPerSec: Math.round(1000 / s.shop_open.medianMs) }],
    ['d 商店界面单独重绘', 'shop_rerender', s.shop_rerender, d.shop_rerender],
    ['e 连续50次renderBattle合计', 'render50', s.render50.total50, null],
    ['e 单次renderBattle（状态不变）', 'render50_per', null, d.render50_per],
    ['校准 calib_dom（2000 节点创建×5）', 'calib_dom', s.calib_dom, null],
  ];
  console.log('\n== 场景结果（runs=' + result.runs + '，取中位数） ==');
  console.log('  场景                                   中位数 ms      每秒次数');
  for (const [name, , sample, derived] of rows) {
    const ms = sample ? sample.medianMs : derived.medianMs;
    const rate = derived ? derived.opsPerSec : (ms > 0 ? Math.round(1000 / ms) : 0);
    console.log('  ' + name.padEnd(40, ' ') + String(fmtMs(ms)).padStart(10) + '  ' + String(rate).padStart(10));
  }
  console.log('\n  DOM 节点数：首次渲染后 ' + s.render50.domNodesBefore +
    ' → 连续 50 次重绘后 ' + s.render50.domNodesAfter +
    '（每次采样相对增量: ' + s.render50.domNodeDeltas.join(', ') + '）');

  if (result.assertions.length > 0) {
    console.log('\n== 断言 ==');
    for (const a of result.assertions) {
      console.log('  ' + (a.passed ? '\u2713' : '\u2717') + ' ' + a.name + (a.detail && !a.passed ? ' -> ' + a.detail : ''));
    }
  }
  console.log('\n' + (result.passed ? '✅ 性能基准通过' : '❌ 性能基准失败'));
}

main().catch((e) => {
  console.error('❌ 性能基准运行失败: ' + (e && e.stack ? e.stack : e));
  process.exit(2);
});
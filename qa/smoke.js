#!/usr/bin/env node
/**
 * Card Roguelike 冒烟测试
 *
 * 目的：用最小成本在 CI 里抓住“页面能部署但一打开就报错”这类问题。
 * 覆盖三层：
 *   1) 静态层：index.html 引用的每个脚本都存在，且能通过语法解析
 *   2) 加载层：用 jsdom 走真实 HTTP 启动页面，不允许出现任何运行时错误
 *   3) 交互层：新开一局 → 选职业 → 初始化牌组/地图，核心状态可用
 *
 * 运行：node qa/smoke.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = 'index.html';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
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

/** 取出 index.html 中所有本地脚本引用（按出现顺序） */
function readScriptRefs(html) {
  const refs = [];
  const re = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) refs.push(m[1]);
  return refs;
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let pathname = decodeURIComponent(req.url.split('?')[0]);
      if (pathname === '/') pathname = '/' + ENTRY;
      const filePath = path.join(ROOT, pathname);
      // 目录穿越保护
      if (!path.resolve(filePath).startsWith(ROOT + path.sep) && path.resolve(filePath) !== path.join(ROOT, ENTRY)) {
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

async function main() {
  console.log('Card Roguelike 冒烟测试');

  // ---------- 1. 静态层 ----------
  section('1. 静态资源与脚本语法');

  const entryPath = path.join(ROOT, ENTRY);
  ok(ENTRY + ' 存在', fs.existsSync(entryPath));
  if (!fs.existsSync(entryPath)) {
    finish();
    return;
  }

  const html = fs.readFileSync(entryPath, 'utf8');
  const { MANIFEST } = require(path.join(ROOT, 'build.js'));

  // —— 真·单文件：CSS 与 JS 都应内联，不再依赖同目录的 css/ 与 js/ ——
  const refs = readScriptRefs(html);
  ok('index.html 不再引用外部脚本（已内联）', refs.length === 0, refs.join(', '));

  const cssRefs = [];
  const cssRe = /<link\b[^>]*\bhref\s*=\s*["']([^"']+\.css)["'][^>]*>/gi;
  let cm;
  while ((cm = cssRe.exec(html)) !== null) cssRefs.push(cm[1]);
  ok('index.html 不再引用外部样式表（已内联）', cssRefs.length === 0, cssRefs.join(', '));

  // —— 构建清单与源码目录必须一一对应，且内联块数量一致 ——
  const jsFiles = fs.existsSync(path.join(ROOT, 'js'))
    ? fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).sort()
    : [];
  const listedFiles = MANIFEST.map(([rel]) => rel.replace(/^js\//, '')).sort();
  ok('build.js 清单覆盖 js/ 全部文件',
    jsFiles.length > 0 && jsFiles.join(',') === listedFiles.join(','),
    '目录=' + jsFiles.join(',') + ' 清单=' + listedFiles.join(','));

  // 每个清单脚本都应在产物中留下唯一标记（计数口径用标记而非 <script>，
// 因为内联的 JS 源码文本本身也可能包含 <script> 字样）
  const markerOrder = [...html.matchAll(/<!--\s*(js\/[\w.-]+)\s*-->/g)].map((m) => m[1]);
  ok('内联脚本数量 = 清单数量', markerOrder.length === MANIFEST.length, markerOrder.length + '/' + MANIFEST.length);
  ok('内联脚本顺序与清单一致',
    markerOrder.join(',') === MANIFEST.map(([rel]) => rel).join(','),
    markerOrder.slice(0, 3).join(','));

  // 已修复过的加载顺序约束：daily.js 顶层调用 checkAchievements → getMetaProgress(meta.js)
  const orderIndex = (rel) => MANIFEST.findIndex(([r]) => r === rel);
  ok('meta.js 先于 daily.js 加载', orderIndex('js/meta.js') < orderIndex('js/daily.js'),
    orderIndex('js/meta.js') + ' vs ' + orderIndex('js/daily.js'));

  // —— 源码本身仍可独立解析（拆分/编辑后的语法保险）——
  let syntaxErrors = 0;
  for (const rel of MANIFEST.map(([r]) => r)) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    try {
      new vm.Script(fs.readFileSync(file, 'utf8'), { filename: rel });
    } catch (e) {
      syntaxErrors++;
      console.log('    语法错误 ' + rel + ': ' + e.message);
    }
  }
  ok('所有脚本源码语法可解析', syntaxErrors === 0, syntaxErrors + ' 个文件解析失败');
  ok('样式源文件存在', fs.existsSync(path.join(ROOT, 'css', 'style.css')));

  // ---------- 2. 加载层 ----------
  section('2. 页面加载（jsdom + 真实 HTTP）');

  let JSDOM;
  try {
    JSDOM = require('jsdom').JSDOM;
  } catch (e) {
    // 区分“没装”和“装了但加载失败”（例如 Node 版本过低），否则会误导排查方向
    const installed = fs.existsSync(path.join(ROOT, 'node_modules', 'jsdom'));
    fail++;
    if (!installed) {
      failures.push('缺少 jsdom 依赖');
      console.log('  \u2717 缺少 jsdom 依赖，请先执行 npm install');
    } else {
      failures.push('jsdom 加载失败: ' + e.message);
      console.log('  \u2717 jsdom 已安装但加载失败: ' + e.message);
      console.log('    （jsdom 30 需要 Node ^22.22.2 || ^24.15.0 || >=26，当前 ' + process.version + '）');
    }
    finish();
    return;
  }

  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;

  const runtimeErrors = [];
  let dom;
  try {
    dom = await JSDOM.fromURL(base + '/' + ENTRY, {
      runScripts: 'dangerously',
      resources: 'usable',
      pretendToBeVisual: true,
    });
  } catch (e) {
    server.close();
    fail++;
    failures.push('页面启动失败: ' + e.message);
    console.log('  \u2717 页面启动失败: ' + e.message);
    finish();
    return;
  }

  const w = dom.window;
  const d = w.document;
  w.addEventListener('error', (e) => {
    const msg = (e && e.error && e.error.message) || (e && e.message) || String(e);
    runtimeErrors.push(msg);
  });
  w.addEventListener('unhandledrejection', (e) => {
    runtimeErrors.push('unhandledrejection: ' + (e && e.reason));
  });

  // 等外部脚本按序加载完成
  await new Promise((r) => setTimeout(r, 2500));

  ok('页面加载无运行时错误', runtimeErrors.length === 0, [...new Set(runtimeErrors)].slice(0, 3).join(' | '));

  const bodyText = d.body ? d.body.textContent : '';
  ok('渲染出游戏标题', bodyText.includes('暗影裂境'));
  ok('渲染出开始入口', bodyText.includes('开始新冒险'));

  // 注意：脚本里用 const/let 声明的顶层绑定不会挂到 window 上，
  // 跨 realm 只能经 eval 读取，不能用 w.CLASSES 这种属性访问。
  const ev = (expr) => w.eval(expr);
  const defined = (name) => ev('typeof ' + name);
  const coreGlobals = ['CARD_POOL', 'CLASSES', 'ENEMIES', 'startNewRun', 'selectClass', 'checkAchievements'];
  const undefinedGlobals = coreGlobals.filter((g) => defined(g) === 'undefined');
  ok('核心全局对象已定义', undefinedGlobals.length === 0, undefinedGlobals.join(', '));

  // ---------- 3. 交互层 ----------
  section('3. 新开一局与核心状态');

  let started = false;
  try {
    w.eval('startNewRun()');
    started = true;
  } catch (e) {
    ok('startNewRun() 可调用', false, e.message);
  }
  if (started) {
    ok('startNewRun() 可调用', true);
    const classCards = d.querySelectorAll('#class-cards-container .class-card').length;
    ok('职业选择渲染出职业卡', classCards > 0, '实际 ' + classCards + ' 张');

    const classIds = ev('Object.keys(CLASSES)');
    ok('存在可选职业', classIds.length > 0, classIds.join(', '));

    if (classIds.length > 0) {
      const pick = classIds[0];
      let picked = false;
      try {
        ev('selectClass(' + JSON.stringify(pick) + ')');
        picked = true;
      } catch (e) {
        ok('selectClass() 可调用', false, e.message);
      }
      if (picked) {
        ok('selectClass() 可调用', true);
        ok('玩家对象已初始化', ev('typeof G !== "undefined" && !!G.player') === true);
        const deckLen = ev('(typeof G !== "undefined" && G.player && G.player.deck) ? G.player.deck.length : 0');
        ok('初始牌组非空', deckLen > 0, String(deckLen));
        ok('已记录所选职业', ev('typeof G !== "undefined" && G.selectedClass') === pick,
          String(ev('typeof G !== "undefined" && G.selectedClass')));
        ok('地图已生成', ev('typeof G !== "undefined" && !!G.map') === true);
      }
    }
  }

  // ---------- 4. 敌人卡组可解析（运行时） ----------
  section('4. 敌方卡组可解析');

  // battle.js 构建敌方牌堆时会把 getCardData 取不到的卡静默丢弃，
  // 所以这里必须在运行时确认「每个敌人卡组的每张卡都能解析」。
  const enemyOnlyResolvable = ['voidwalker', 'shadow_bolt', 'fire_elemental']
    .every((id) => ev('typeof getCardData(' + JSON.stringify(id) + ') === "object" && getCardData(' + JSON.stringify(id) + ') !== null'));
  ok('敌人专属卡可被 getCardData 解析', enemyOnlyResolvable);

  const enemyDeckReport = ev(
    '(function(){' +
      'const missing=[];let total=0;' +
      'Object.keys(ENEMIES).forEach(function(tier){' +
        '(ENEMIES[tier]||[]).forEach(function(en){' +
          '(en.deck||[]).forEach(function(id){ total++; if(!getCardData(id)) missing.push((en.name||tier)+":"+id); });' +
        '});' +
      '});' +
      'return JSON.stringify({total:total,missing:missing});' +
    '})()'
  );
  const enemyReport = JSON.parse(enemyDeckReport);
  ok('敌方卡组卡牌总数 > 0', enemyReport.total > 0, String(enemyReport.total));
  ok('敌方卡组无无法解析的卡', enemyReport.missing.length === 0, enemyReport.missing.slice(0, 5).join(','));

  // 交互后不应引入新的运行时错误（排除 jsdom 不支持的音频/动画噪声）
  const afterErrors = [...new Set(runtimeErrors)];
  ok('全流程无未捕获错误', afterErrors.length === 0, afterErrors.slice(0, 3).join(' | '));

  server.close();
  try { dom.window.close(); } catch (e) { /* ignore */ }
  finish();
}

function finish() {
  console.log('\n----------------------------------------');
  console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  if (fail > 0) {
    console.log('\n失败项：');
    failures.forEach((f) => console.log(' - ' + f));
    process.exit(1);
  }
  console.log('全部通过 \u2713');
  process.exit(0);
}

main().catch((e) => {
  console.error('冒烟测试异常：', e);
  process.exit(1);
});
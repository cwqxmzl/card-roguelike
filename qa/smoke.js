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

/**
 * 模板标签开闭平衡检查（栈式）。
 * 背景：第 26 轮发现 index.template.html 里多了一个 </div>，把
 * #screen-class-select 提前闭合，导致提示 / 职业卡牌 / 返回按钮落到屏幕容器之外，
 * 在菜单页也一直可见（职业卡牌盖住主菜单）。jsdom 会自动纠正这种结构错误，
 * 所以「页面能加载」测不出来 —— 必须直接对模板源码做结构断言。
 *
 * 实现要点：把注释、<script>、<style> 的内容替换成等长空白（保留字符下标，
 * 这样报错行号仍然准确），再按标签栈配对；void 元素与自闭合标签跳过。
 */
function checkHtmlTagBalance(source) {
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  const preserved = source
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script\s*>)/gi, (m, open, close) => open + blank(m.slice(open.length, m.length - close.length)) + close)
    .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi, (m, open, close) => open + blank(m.slice(open.length, m.length - close.length)) + close);
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const stack = [];
  const errors = [];
  const lineAt = (idx) => preserved.slice(0, idx).split('\n').length;
  const re = /<(\/?)([a-zA-Z][\w:-]*)\b([^>]*)>/g;
  let m;
  while ((m = re.exec(preserved)) !== null) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const attrs = m[3] || '';
    if (tag === '!doctype') continue;
    if (!closing && (voidTags.has(tag) || /\/\s*$/.test(attrs))) continue;
    if (!closing) {
      stack.push({ tag, line: lineAt(m.index) });
    } else if (stack.length === 0) {
      errors.push(`L${lineAt(m.index)} 多余的闭合标签 </${tag}>`);
    } else {
      const top = stack.pop();
      if (top.tag !== tag) errors.push(`L${lineAt(m.index)} 期望 </${top.tag}>（开于 L${top.line}）却遇到 </${tag}>`);
    }
  }
  stack.forEach((s) => errors.push(`L${s.line} <${s.tag}> 未闭合`));
  return errors;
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
  // 旧版入口曾与主入口并存且只加载部分模块，容易误改；已移除，防止回潮
  ok('旧版入口 card_roguelike.html 已移除', !fs.existsSync(path.join(ROOT, 'card_roguelike.html')));

  // —— 统一随机源：除 js/rng.js 外禁止直接调用 Math.random ——
  // 一旦有人写回 Math.random()，每日挑战/自定义种子的隔离、fuzz 的可复现性都会静默失效，
  // 所以用静态断言把这条约束钉死（回潮即红）。
  const randomOffenders = jsFiles.filter((f) => {
    if (f === 'rng.js') return false;
    return /Math\.random/.test(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'));
  });
  ok('只有 js/rng.js 允许调用 Math.random（统一随机源）',
    randomOffenders.length === 0, randomOffenders.join(', '));
  ok('rng.js / diagnostics.js 按依赖顺序排在最前',
    MANIFEST[0][0] === 'js/rng.js' && MANIFEST[1][0] === 'js/diagnostics.js',
    MANIFEST.slice(0, 2).map(([r]) => r).join(','));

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
  ok('渲染出冒险模式入口', bodyText.includes('冒险模式'));

  // 注意：脚本里用 const/let 声明的顶层绑定不会挂到 window 上，
  // 跨 realm 只能经 eval 读取，不能用 w.CLASSES 这种属性访问。
  const ev = (expr) => w.eval(expr);
  const defined = (name) => ev('typeof ' + name);
  const coreGlobals = ['CARD_POOL', 'CLASSES', 'ENEMIES', 'startNewRun', 'selectClass', 'checkAchievements'];
  const undefinedGlobals = coreGlobals.filter((g) => defined(g) === 'undefined');
  ok('核心全局对象已定义', undefinedGlobals.length === 0, undefinedGlobals.join(', '));

  // ---------- 2b. 随机源与错误可观测性 ----------
  section('2b. 随机源统一与吞异常可观测');
  ok('RNG 与 DIAG 已定义', defined('RNG') === 'object' && defined('DIAG') === 'object');

  ok('同种子产生同一序列', ev('(function(){RNG.seed(12345);var a=[rng(),rng(),rng()].join(",");' +
    'RNG.seed(12345);var b=[rng(),rng(),rng()].join(",");RNG.reset();return a===b;})()') === true);

  ok('不同种子产生不同序列', ev('(function(){RNG.seed(1);var a=[rng(),rng(),rng()].join(",");' +
    'RNG.seed(2);var b=[rng(),rng(),rng()].join(",");RNG.reset();return a!==b;})()') === true);

  ok('withSeed 退出后恢复原序列', ev('(function(){RNG.seed(7);var a=rng();' +
    'RNG.withSeed(99,function(){rng();rng();});var b=rng();' +
    'RNG.seed(7);var a2=rng();var b2=rng();RNG.reset();' +
    'return a===a2&&b===b2;})()') === true);

  ok('withSeed 内抛错也会恢复原状态', ev('(function(){RNG.seed(7);var a=rng();' +
    'try{RNG.withSeed(99,function(){throw new Error("x")})}catch(e){}var b=rng();' +
    'RNG.seed(7);var a2=rng();var b2=rng();RNG.reset();return a===a2&&b===b2;})()') === true);

  ok('resetRNG 后回到系统随机', ev('(function(){RNG.seed(1);var s=rngIsSeeded();RNG.reset();' +
    'return s===true&&rngIsSeeded()===false;})()') === true);

  // 历史缺陷：getDailyRules() 里 seedRNG 后没恢复，导致「中途点开每日挑战」
  // 会把当前普通对局的后续随机也钉死（每局发牌一模一样）。
  ok('查看每日规则不泄漏种子到当前对局', ev('(function(){RNG.reset();getDailyRules();' +
    'var leaked=rngIsSeeded();RNG.reset();return leaked===false;})()') === true);

  ok('每日规则本身可复现', ev('(function(){var a=JSON.stringify(getDailyRules());' +
    'var b=JSON.stringify(getDailyRules());return a===b;})()') === true);

  // 分享码：不能消耗当前对局的随机流，也不能在种子局里变成固定值
  ok('生成分享码不消耗对局随机流', ev('(function(){RNG.seed(5);var a=rng();generateShareSeed();' +
    'var b=rng();RNG.seed(5);var a2=rng();var b2=rng();RNG.reset();return a===a2&&b===b2;})()') === true);
  ok('两次分享码不同且格式合法', ev('(function(){var a=generateShareSeed(),b=generateShareSeed();' +
    'return a!==b&&/^[A-HJ-NP-Z2-9]{8}$/.test(a)&&/^[A-HJ-NP-Z2-9]{8}$/.test(b);})()') === true,
    String(ev('JSON.stringify([generateShareSeed(),generateShareSeed()])')));

  ok('DIAG 记录被吞异常且可复位', ev('(function(){DIAG.reset();' +
    'try{throw new Error("diag-probe")}catch(e){DIAG.error("probe",e)}' +
    'var good=DIAG.count()===1&&DIAG.summary().indexOf("probe")>=0;DIAG.reset();' +
    'return good&&DIAG.count()===0;})()') === true);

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

  // ---------- 5. 界面流程 ----------
  section('5. 界面流程（商店 / 升级 / 局外强化 / 宝箱 / 牌组 / 面板）');

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 商店：购买第一件商品应扣钱并把卡加入牌组
  try {
    ev('G.gold = 500;'); // 给足金币，避免商品买不起导致断言误判
    ev('openShop()');
    const shopBefore = JSON.parse(ev('JSON.stringify({gold:G.gold,deck:G.player.deck.length})'));
    const shopBtns = [...d.querySelectorAll('#shop-content button')];
    ok('商店渲染出可购买按钮', shopBtns.length > 0, String(shopBtns.length));
    if (shopBtns.length > 0) {
      shopBtns[0].click();
      const shopAfter = JSON.parse(ev('JSON.stringify({gold:G.gold,deck:G.player.deck.length})'));
      ok('商店购买扣除金币', shopAfter.gold < shopBefore.gold, shopBefore.gold + ' -> ' + shopAfter.gold);
      ok('商店购买获得卡牌', shopAfter.deck > shopBefore.deck, shopBefore.deck + ' -> ' + shopAfter.deck);
    }
    ev('closeShop()');
    ok('商店可正常关闭', true);
  } catch (e) {
    ok('商店流程', false, e.message);
  }

  // 商店删牌入口
  try {
    ev('G.gold = 500;');
    ev('openShop(); shopRemoveCard();');
    const deletePanel = d.querySelectorAll('#delete-cards > *').length;
    ok('删牌面板可渲染', deletePanel > 0, String(deletePanel));
    ev('cancelShopRemove(); closeShop();');
  } catch (e) {
    ok('删牌面板可渲染', false, e.message);
  }

  // 卡牌升级：先选卡，再选升级方向
  try {
    ev('showUpgradeScreen()');
    const upBefore = ev('G.player.deck.filter(function(c){return !!c.upgraded;}).length');
    const wrappers = [...d.querySelectorAll('#upgrade-cards > div')];
    ok('升级界面渲染出可选卡牌', wrappers.length > 0, String(wrappers.length));
    if (wrappers.length > 0) {
      wrappers[0].click(); // 进入方向选择
      const branches = [...d.querySelectorAll('#upgrade-cards > div')];
      if (branches.length > 1) branches[1].click(); // 选择第二个升级方向
      const upAfter = ev('G.player.deck.filter(function(c){return !!c.upgraded;}).length');
      ok('升级方向可选中并生效', upAfter > upBefore, upBefore + ' -> ' + upAfter);
    }
    ev('hideOverlay("overlay-upgrade")');
  } catch (e) {
    ok('升级流程', false, e.message);
  }

  // 局外强化：写入碎晶后购买应提升等级并扣除碎晶
  try {
    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 999, upgrades: {}}))');
    const metaBefore = ev('metaLevel("max_hp")');
    const shardsBefore = ev('getMetaProgress().shards');
    ev('buyMetaUpgrade("max_hp")');
    const metaAfter = ev('metaLevel("max_hp")');
    const shardsAfter = ev('getMetaProgress().shards');
    ok('局外强化可购买并升级', metaAfter > metaBefore, metaBefore + ' -> ' + metaAfter);
    ok('局外强化扣除碎晶', shardsAfter < shardsBefore, shardsBefore + ' -> ' + shardsAfter);
  } catch (e) {
    ok('局外强化购买', false, e.message);
  }

  // 宝箱：开启并领取应增加牌组
  try {
    const deckBefore = ev('G.player.deck.length');
    ev('openTreasure()');
    const cards = [...d.querySelectorAll('#treasure-cards .card, #overlay-treasure .card')];
    ok('宝箱渲染出可选卡牌', cards.length > 0, String(cards.length));
    if (cards.length > 0) cards[0].click();
    ok('宝箱领取增加牌组', ev('G.player.deck.length') > deckBefore,
      deckBefore + ' -> ' + ev('G.player.deck.length'));
  } catch (e) {
    ok('宝箱流程', false, e.message);
  }

  // 休息：残血时治疗应回血
  try {
    ev('G.player.hp = 5;');
    ev('restHeal()');
    ok('休息治疗回复生命', ev('G.player.hp') > 5, '5 -> ' + ev('G.player.hp'));
    ev('closeRest()');
  } catch (e) {
    ok('休息治疗', false, e.message);
  }

  // 牌组 / 抽牌堆 / 弃牌堆
  try {
    ev('viewDeck()');
    ok('牌组界面渲染卡牌', d.querySelectorAll('#deck-view-content .card').length > 0);
    ev('closeDeckView(); viewDrawPile(); viewDiscardPile();');
    ok('抽牌堆与弃牌堆可打开', true);
  } catch (e) {
    ok('牌组界面', false, e.message);
  }

  // 成就 / 规则 / 设置 / 地图
  try {
    ev('showAchievements()');
    ok('成就面板渲染条目', d.querySelectorAll('#achievement-list > *').length > 0);
    ev('closeAchievements(); showRules(); closeRules(); showSettings(); closeSettings();');
    ok('规则与设置可开可关', true);
    ev('renderMap()');
    ok('地图渲染出节点', d.querySelectorAll('.node, .map-node').length > 0);
  } catch (e) {
    ok('面板与地图', false, e.message);
  }

  // ---------- 6. 真实战斗回合 ----------
  section('6. 真实战斗回合（出牌 / 结束回合 / 回合推进）');

  async function waitFor(expr, timeoutMs, stepMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (ev(expr) === true) return true;
      await sleep(stepMs || 250);
    }
    return false;
  }

  let battleInit = null;
  try {
    ev('applyStartingBonus(STARTING_BONUSES[0].id)');
    // 前面的休息测试把血量压到过 5 点，这里回满再进战斗，避免多回合测试中被打死
    ev('G.player.hp = G.player.maxHp;');
    await sleep(120);
    ev('startBattle("normal")');
    await sleep(320);
    battleInit = JSON.parse(
      ev(
        'JSON.stringify({turn:G.battle.turn,pt:G.battle.isPlayerTurn,ended:G.battle.ended,' +
          'hand:G.player.hand.length,mana:G.player.mana,enemyHp:G.enemy.hp,' +
          'enemyMax:G.enemy.maxHp,drawPile:G.player.drawPile.length})'
      )
    );
    ok('startBattle() 可进入战斗', true);
  } catch (e) {
    ok('startBattle() 可进入战斗', false, e.message);
  }

  if (battleInit) {
    ok('进入后是玩家回合', battleInit.pt === true && battleInit.ended === false,
      'pt=' + battleInit.pt + ' ended=' + battleInit.ended);
    ok('玩家有初始手牌', battleInit.hand > 0, String(battleInit.hand));
    ok('敌人生命值已初始化', battleInit.enemyHp > 0 && battleInit.enemyMax > 0,
      battleInit.enemyHp + '/' + battleInit.enemyMax);
    ok('玩家牌库已初始化', battleInit.drawPile >= 0, String(battleInit.drawPile));

    // 给足法力后打出一张牌，不依赖随机抽到的具体牌。
    // 关键点：部分牌（战吼随从 / 指向法术）调用 playCard 后只会进入「选目标」模式，
    // 此时既不扣法力也不结算。这类牌直接跳过并清理指向状态，避免断言误判。
    // 若手牌全都不可直接结算，兜底注入一张确定性的无战吼 1 费随从（wisp）验证出牌链路。
    ev('G.player.mana = 10');
    const playResult = JSON.parse(
      ev(
        '(function(){' +
          'function snap(){ var es=0, ps=0;' +
            'if (G.enemy && G.enemy.states) { for (var k in G.enemy.states) es += G.enemy.states[k] ? 1 : 0; }' +
            'if (G.player && G.player.states) { for (var q in G.player.states) ps += G.player.states[q] ? 1 : 0; }' +
            'return {mana:G.player.mana,hand:G.player.hand.length,' +
            'minions:G.player.minions.length,enemyHp:G.enemy.hp,' +
            'enemyMinions:(G.enemy.minions||[]).length,' +
            'armor:G.player.armor,hp:G.player.hp,weapon:G.player.weapon?1:0,' +
            'states:es+ps}; }' +
          // 只看法力不算「有效果」：出牌必然扣费，必须能观察到其它资源 / 盘面 / 状态变化。
          // 覆盖随从、手牌、敌方英雄、敌方随从、护甲、生命、武器、双方状态层数。
          'function changed(b,a){ return a.hand!==b.hand || a.minions!==b.minions ||' +
            'a.enemyHp!==b.enemyHp || a.enemyMinions!==b.enemyMinions ||' +
            'a.armor!==b.armor || a.hp!==b.hp || a.weapon!==b.weapon || a.states!==b.states; }' +
          'function clearTargeting(){ if (G.battle && G.battle.targetingMode){' +
            'G.battle.targetingMode=null; G.battle.selectedMinion=null; } }' +
          'var tried=[];' +
          'for (var i=0;i<G.player.hand.length;i++){' +
            'var c=G.player.hand[i];' +
            'if (getCardCost(c) > G.player.mana) continue;' +
            'var before=snap();' +
            'playCard(c,i);' +
            'if (G.battle && G.battle.targetingMode){ clearTargeting(); tried.push(c.id+":targeted"); continue; }' +
            'var after=snap();' +
            'if (changed(before,after)) return JSON.stringify({played:true,source:"hand",' +
              'id:c.id,type:c.type,before:before,after:after,tried:tried});' +
            'tried.push(c.id+":noeffect");' +
          '}' +
          // 兜底：注入确定性 1 费无战吼随从
          'G.player.hand.push(Object.assign({}, getCardData("wisp"), {uid: uid()}));' +
          'var idx=G.player.hand.length-1, b2=snap();' +
          'playCard(G.player.hand[idx], idx);' +
          'clearTargeting();' +
          'var a2=snap();' +
          'return JSON.stringify({played:changed(b2,a2),source:"injected-wisp",id:"wisp",' +
            'type:"minion",before:b2,after:a2,tried:tried});' +
        '})()'
      )
    );
    ok('找到并打出可用的牌', playResult.played === true,
      (playResult.id || '无') + '（来源 ' + playResult.source + '）');

    if (playResult.played) {
      const cost = playResult.before.mana - playResult.after.mana;
      ok('出牌消耗法力', cost > 0, '减少 ' + cost);
      const pb = playResult.before;
      const pa = playResult.after;
      const effected =
        pa.minions > pb.minions ||                 // 随从上场
        pa.hand !== pb.hand ||                     // 抽牌 / 弃牌类效果
        pa.enemyHp !== pb.enemyHp ||               // 直接伤害 / 治疗敌方（含敌方自伤）
        pa.enemyMinions !== pb.enemyMinions ||     // 解场 / 敌方召唤
        pa.armor !== pb.armor ||                   // 护甲
        pa.hp !== pb.hp ||                         // 治疗 / 自伤
        pa.weapon !== pb.weapon ||                 // 装备武器
        pa.states !== pb.states;                   // 施加/移除状态（冻结、易伤等）
      ok('出牌产生了实际效果', effected,
        JSON.stringify(playResult.before) + ' -> ' + JSON.stringify(playResult.after));
    }

    // 结束回合 → 敌方行动 → 回到玩家回合（或战斗结束）
    await sleep(300);
    const turnBefore = ev('G.battle.turn');
    ev('endTurn()');
    const settled = await waitFor(
      '(G.battle && (G.battle.isPlayerTurn === true || G.battle.ended === true))',
      12000
    );
    ok('敌方回合能在 12 秒内结算完', settled);
    if (settled) {
      const turnAfter = ev('G.battle.turn');
      const ended = ev('G.battle.ended');
      ok('回合数推进', ended === true || turnAfter > turnBefore, turnBefore + ' -> ' + turnAfter);
    }

    // 连续再打两个回合，确认循环稳定
    for (let round = 1; round <= 2; round++) {
      if (ev('G.battle.ended === true')) break;
      ev('G.player.mana = 10');
      ev('(function(){ for (var i=0;i<G.player.hand.length;i++){ var c=G.player.hand[i]; if (getCardCost(c) <= G.player.mana) { playCard(c,i); return; } } })()');
      await sleep(250);
      ev('endTurn()');
      const okRound = await waitFor(
        '(G.battle && (G.battle.isPlayerTurn === true || G.battle.ended === true))',
        12000
      );
      ok('第 ' + round + ' 个连续回合稳定结算', okRound);
    }

    ok('战斗后状态仍自洽',
      ev('!!G.battle && typeof G.player.hp === "number" && G.player.hp >= 0') === true,
      ev('G.player.hp + "/" + G.player.maxHp'));
  }

  // ---------- 7. 地图界面键盘快捷键不应触发战斗逻辑 ----------
  section('7. 地图界面按 Enter/空格 不应报错');

  try {
    // 复现 initGame 之后的真实状态：占位 G.battle 存在（ended 为 false），但尚未进入战斗
    ev('G.enemy = null; G.battle.ended = false; G.battle.isPlayerTurn = true;' +
      'G.battle.turnPhase = "player";');
    const turnPhaseBefore = ev('G.battle.turnPhase');
    const errorsBefore = runtimeErrors.length;

    // 这两个键在战斗中被映射为「结束回合」，在地图上必须被安全忽略
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await sleep(120);

    ok('地图界面按 Enter/空格 无运行时错误',
      runtimeErrors.length === errorsBefore,
      runtimeErrors.slice(errorsBefore).slice(0, 2).join(' | '));
    ok('地图界面按键未改动战斗状态',
      ev('G.battle.turnPhase') === turnPhaseBefore && ev('G.battle.isPlayerTurn') === true,
      String(ev('G.battle.turnPhase')) + '/' + String(ev('G.battle.isPlayerTurn')));
  } catch (e) {
    ok('地图界面键盘安全', false, e.message);
  }

  // ---------- 8. 战斗边界 ----------
  section('8. 战斗边界（满场 / 无目标法术 / 武器耐久 / 英雄技能）');

  try {
    ev('G.relics = [];'); // 排除暴击等随机遗物，保证断言确定性
    ev('startBattle("normal")');
    await sleep(320);
    ev('G.player.hp = 200; G.player.maxHp = 200; G.player.mana = 10;');
    ok('可重新进入战斗用于边界测试', ev('!!G.enemy && G.battle.isPlayerTurn === true'));
  } catch (e) {
    ok('可重新进入战斗用于边界测试', false, e.message);
  }

  // 满场时不应溢出、也不应扣法力/消耗手牌
  try {
    ev('G.player.minions = [];' +
      '(function(){ for (var i=0;i<GAME_CONFIG.battle.maxMinions;i++) G.player.minions.push(createMinion(getCardData("wisp"), true)); })()');
    ev('G.player.hand = [Object.assign({}, getCardData("murloc"), {uid: uid()})]; G.player.mana = 10;');
    ev('playCard(G.player.hand[0], 0)');
    ok('满场时随从数量不超过上限',
      ev('G.player.minions.length') === ev('GAME_CONFIG.battle.maxMinions'),
      String(ev('G.player.minions.length')));
    ok('满场时手牌不被消耗', ev('G.player.hand.length') === 1, String(ev('G.player.hand.length')));
    ok('满场时法力不被扣除', ev('G.player.mana') === 10, String(ev('G.player.mana')));
  } catch (e) {
    ok('满场边界', false, e.message);
  }

  // 指向法术没有合法目标时不应进入指向模式
  try {
    ev('G.enemy.minions = [];');
    ev('G.player.hand = [Object.assign({}, getCardData("assassinate"), {uid: uid()})]; G.player.mana = 10;');
    ev('playCard(G.player.hand[0], 0)');
    ok('无合法目标时不进入指向模式', ev('!G.battle.targetingMode'), String(ev('G.battle.targetingMode')));
    ok('无合法目标时不消耗法力', ev('G.player.mana') === 10, String(ev('G.player.mana')));
    ok('无合法目标时手牌保留', ev('G.player.hand.length') === 1, String(ev('G.player.hand.length')));
  } catch (e) {
    ok('无目标法术边界', false, e.message);
  }

  // 有合法目标时仍应正常进入指向模式
  try {
    ev('G.enemy.minions = [createMinion(getCardData("wisp"), false)];');
    ev('G.player.hand = [Object.assign({}, getCardData("assassinate"), {uid: uid()})]; G.player.mana = 10;');
    ev('playCard(G.player.hand[0], 0)');
    ok('有目标时进入指向模式', ev('G.battle.targetingMode') === 'spell', String(ev('G.battle.targetingMode')));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(50);
    ok('Esc 可取消指向且不扣法力',
      ev('!G.battle.targetingMode') === true && ev('G.player.mana') === 10,
      String(ev('G.battle.targetingMode')) + '/' + String(ev('G.player.mana')));
  } catch (e) {
    ok('有目标法术', false, e.message);
  }

  // 武器耐久耗尽后应移除武器
  try {
    ev('G.player.weapon = { id:"test_weapon", name:"测试武器", attack:2, durability:2, currentDurability:2 };');
    ev('heroAttack(G.enemy)');
    ok('英雄攻击消耗武器耐久',
      ev('G.player.weapon && G.player.weapon.currentDurability') === 1,
      String(ev('G.player.weapon && G.player.weapon.currentDurability')));
    ev('G.player.weapon.currentDurability = 1; heroAttack(G.enemy);');
    ok('耐久耗尽后武器被移除', ev('!G.player.weapon') === true, String(ev('G.player.weapon')));
  } catch (e) {
    ok('武器耐久边界', false, e.message);
  }

  // 英雄技能：法力不足不进入指向；指向后可取消且不标记已使用
  try {
    ev('G.player.heroPower.used = false; G.player.mana = 0; useHeroPower();');
    ok('法力不足时英雄技能不触发', ev('!G.battle.targetingMode') === true, String(ev('G.battle.targetingMode')));
    ev('G.player.mana = 10; useHeroPower();');
    ok('法力充足时进入指向', ev('G.battle.targetingMode') === 'hero_power', String(ev('G.battle.targetingMode')));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(50);
    ok('取消英雄技能不扣法力也不标记已用',
      ev('!G.battle.targetingMode') === true && ev('G.player.mana') === 10 && ev('G.player.heroPower.used') === false,
      String(ev('G.player.mana')) + '/' + String(ev('G.player.heroPower.used')));
  } catch (e) {
    ok('英雄技能边界', false, e.message);
  }

  // ---------- 9. 局外强化与抽牌 / 亡语边界 ----------
  section('9. 局外强化与抽牌 / 亡语边界');

  // 9.1 手牌扩容是「每局生效」的效果，不能在同一页面内跨局累加
  try {
    const origMeta = ev('localStorage.getItem(META_KEY)');
    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 999, upgrades: {max_hand: 1}}))');
    const sizes = [];
    for (let i = 0; i < 5; i++) {
      ev('selectClass("mage")');
      sizes.push(ev('GAME_CONFIG.battle.maxHandSize'));
    }
    ok('手牌扩容不因重复开局累加', sizes.every((v) => v === 11), JSON.stringify(sizes));

    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 999, upgrades: {max_hand: 3}}))');
    ev('selectClass("mage")');
    ok('手牌扩容按等级重算', ev('GAME_CONFIG.battle.maxHandSize') === 13,
      String(ev('GAME_CONFIG.battle.maxHandSize')));

    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 0, upgrades: {}}))');
    ev('selectClass("mage")');
    ok('无强化时手牌上限回到基础值', ev('GAME_CONFIG.battle.maxHandSize') === 10,
      String(ev('GAME_CONFIG.battle.maxHandSize')));

    // 还原原有 meta，避免影响其他环境
    if (origMeta === null) ev('localStorage.removeItem(META_KEY)');
    else ev('localStorage.setItem(META_KEY, ' + JSON.stringify(origMeta) + ')');
  } catch (e) {
    ok('手牌扩容跨局不累加', false, e.message);
  }

  // 9.2 手牌已满时抽牌：进弃牌堆（burn），手牌不超上限
  try {
    ev('startBattle("normal")');
    await sleep(320);
    ev('G.player.hp = 100; G.player.maxHp = 100; G.relics = [];');
    ev('(function(){ G.player.hand = []; for (var i=0;i<GAME_CONFIG.battle.maxHandSize;i++)' +
      'G.player.hand.push(Object.assign({}, getCardData("wisp"), {uid: uid()}));' +
      'G.player.drawPile = [Object.assign({}, getCardData("murloc"), {uid: uid()})];' +
      'G.player.discardPile = []; drawCard(G.player, true); })()');
    ok('手牌满时抽牌不超上限', ev('G.player.hand.length') === ev('GAME_CONFIG.battle.maxHandSize'),
      String(ev('G.player.hand.length')));
    ok('手牌满时抽到的牌进入弃牌堆', ev('G.player.discardPile.length') === 1,
      String(ev('G.player.discardPile.length')));
  } catch (e) {
    ok('手牌满抽牌边界', false, e.message);
  }

  // 9.3 牌库抽空后进入疲劳，伤害逐次递增
  try {
    ev('G.player.hand = []; G.player.drawPile = []; G.player.fatigue = 0; G.player.hp = 100;');
    ev('for (var i = 0; i < 5; i++) drawCard(G.player, true);');
    ok('牌库空时疲劳层数递增', ev('G.player.fatigue') === 5, String(ev('G.player.fatigue')));
    ok('疲劳伤害累计生效', ev('G.player.hp') === 85, String(ev('G.player.hp')));
  } catch (e) {
    ok('疲劳边界', false, e.message);
  }

  // 9.4 亡语：召唤型随从死亡后召唤新随从
  try {
    ev('G.player.minions = [createMinion(getCardData("undead_knight"), true)];');
    ev('dealDamage(G.player.minions[0], 999, G.enemy); cleanupDeadMinions();');
    const names = JSON.parse(ev('JSON.stringify(G.player.minions.map(function(m){return m.name;}))'));
    ok('亡语召唤出随从', names.length === 1 && names[0] !== '亡灵骑士', JSON.stringify(names));
  } catch (e) {
    ok('亡语召唤', false, e.message);
  }

  // 9.5 亡语：对敌方英雄造成伤害（blood_imp 亡语打脸 1 点）
  try {
    ev('G.player.hp = 100; G.enemy.minions = [createMinion(getCardData("blood_imp"), false)];');
    ev('dealDamage(G.enemy.minions[0], 999, G.player); cleanupDeadMinions();');
    ok('亡语对英雄造成伤害', ev('G.player.hp') === 99, String(ev('G.player.hp')));
  } catch (e) {
    ok('亡语伤害', false, e.message);
  }

  // 9.6 无限模式：幕数超出常规范围时仍能正常开始首领战
  try {
    ev('G.mode = "endless"; G.act = 10; startBattle("boss");');
    ok('无限模式可开始首领战',
      ev('!!(G.enemy && G.enemy.hp > 0 && G.battle.isPlayerTurn)') === true,
      String(ev('G.enemy && G.enemy.name')));
    ok('无限模式幕数保持', ev('G.act') === 10, String(ev('G.act')));
  } catch (e) {
    ok('无限模式边界', false, e.message);
  }

  // 9.7 满场时打出「需要选目标的战吼随从」不应进入指向模式
  try {
    ev('G.act = 0; startBattle("normal"); G.player.hp = 100;');
    await sleep(300);
    ev('(function(){ G.player.minions = []; for (var i=0;i<GAME_CONFIG.battle.maxMinions;i++)' +
      'G.player.minions.push(createMinion(getCardData("wisp"), true)); })()');
    ev('G.enemy.minions = [createMinion(getCardData("wisp"), false)];');
    ev('G.player.hand = [Object.assign({}, getCardData("fire_elemental"), {uid: uid()})]; G.player.mana = 10;');
    ev('playCard(G.player.hand[0], 0)');
    ok('满场时战吼目标牌不进入指向模式', ev('!G.battle.targetingMode') === true, String(ev('G.battle.targetingMode')));
    ok('满场时战吼目标牌手牌保留', ev('G.player.hand.length') === 1, String(ev('G.player.hand.length')));
  } catch (e) {
    ok('满场战吼目标', false, e.message);
  }

  // ---------- 10. 多次开局不污染全局数据 ----------
  section('10. 多次开局不污染全局数据');

  try {
    // 快照所有「加载时确定」的数据表；任何一项在一局之间变化都意味着被本局逻辑改写了
    const SNAP_EXPR =
      'JSON.stringify({' +
        'cards: CARD_POOL.length,' +
        'cardPoolHash: JSON.stringify(CARD_POOL).length,' +
        'classes: Object.keys(CLASSES).length,' +
        'enemies: Object.keys(ENEMIES).map(function(k){ return k + ":" + ENEMIES[k].length; }).join(","),' +
        'relics: RELICS.length,' +
        'meta: META_UPGRADES.length,' +
        'events: EVENTS.length,' +
        'treasures: Object.keys(ACTIVE_TREASURES).length + "/" + Object.keys(PASSIVE_TREASURES).length,' +
        'bonuses: STARTING_BONUSES.length,' +
        'numeric: JSON.stringify(NumericConfig).length' +
      '})';

    const origMeta2 = ev('localStorage.getItem(META_KEY)');
    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 500, upgrades: {max_hp: 2, max_hand: 2}}))');

    const before = JSON.parse(ev(SNAP_EXPR));
    for (let i = 0; i < 3; i++) {
      ev('startNewRun(); selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id);');
      await sleep(60);
    }
    const after = JSON.parse(ev(SNAP_EXPR));

    const changed = Object.keys(before).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
    ok('全局数据表跨局保持不变', changed.length === 0,
      changed.map((k) => k + ': ' + JSON.stringify(before[k]) + ' -> ' + JSON.stringify(after[k])).join('; '));

    // 受局外强化影响的配置应在每一局都重新计算到同一个值
    ok('手牌上限在多次开局后仍等于基础值+等级',
      ev('GAME_CONFIG.battle.maxHandSize') === 12, String(ev('GAME_CONFIG.battle.maxHandSize')));

    if (origMeta2 === null) ev('localStorage.removeItem(META_KEY)');
    else ev('localStorage.setItem(META_KEY, ' + JSON.stringify(origMeta2) + ')');
  } catch (e) {
    ok('多次开局不污染全局数据', false, e.message);
  }

  // ---------- 11. 敌方 AI 在玩家随从全部潜行时的目标回退 ----------
  section('11. 敌方 AI 全潜行目标回退（P1-1）');

  // 历史缺陷：敌方 AI 选择「打随从」时先按 !stealth 过滤，若玩家随从全部潜行，
  // 候选为空仍执行 candidates[Math.min(3, 0)] 得到 undefined，attack() 解引用
  // target.name 抛 TypeError；外层兜底把异常记进 DIAG 并提前结束敌方回合，
  // 后续攻击被静默跳过。这里强制走「打随从」分支（minionChance=1）复现该路径。
  try {
    ev('startBattle("normal")');
    await sleep(320);
    const stealthResult = JSON.parse(ev(
      '(function(){' +
        'G.relics = []; G.player.hp = 100; G.player.maxHp = 100; G.player.armor = 0;' +
        'G.player.minions = [createMinion(getCardData("ro_assassin"), true)];' +
        'G.enemy.minions = [createMinion(getCardData("wisp"), false)];' +
        'var em = G.enemy.minions[0]; em.canAttack = true; em.attacksLeft = 1;' +
        'G.enemy.weapon = null;' +
        'G.battle.ended = false; G.battle.isPlayerTurn = false; G.battle.turnPhase = "enemy_attack";' +
        'var before = { hp: G.player.hp, armor: G.player.armor, minionHp: G.player.minions[0].currentHp };' +
        'var origProfile = enemyAIProfile;' +
        'enemyAIProfile = function(){ return { minionChance: 1, preferHighAtk: false }; };' +
        'var thrown = null;' +
        'try { enemyAttacks(); } catch (e) { thrown = String((e && e.message) || e); }' +
        'enemyAIProfile = origProfile;' +
        'return JSON.stringify({ thrown: thrown, diag: DIAG.count(), before: before,' +
          'afterHp: G.player.hp, afterArmor: G.player.armor,' +
          'minionHp: G.player.minions.length ? G.player.minions[0].currentHp : null });' +
      '})()'
    ));
    ok('全潜行时敌方攻击不抛异常', stealthResult.thrown === null, String(stealthResult.thrown));
    ok('全潜行时敌方攻击不落入异常兜底（DIAG 为空）', stealthResult.diag === 0, String(stealthResult.diag));
    ok('全潜行时敌方攻击回退打英雄（英雄掉血或护甲变化）',
      stealthResult.afterHp < stealthResult.before.hp ||
        stealthResult.afterArmor !== stealthResult.before.armor,
      JSON.stringify(stealthResult.before) + ' -> hp ' + stealthResult.afterHp +
        ' / armor ' + stealthResult.afterArmor);
    ok('全潜行时潜行随从未被误伤',
      stealthResult.minionHp === stealthResult.before.minionHp,
      stealthResult.before.minionHp + ' -> ' + stealthResult.minionHp);
  } catch (e) {
    ok('全潜行目标回退 (P1-1)', false, e.message);
  }
  // 等敌方攻击后残留的定时器（结束敌方回合 → 回到玩家回合）结算完
  await sleep(1600);

  // ---------- 12. 每日挑战修正的真实消费 ----------
  section('12. 每日挑战修正生效（P2-3）');

  // 12.1 赏金猎人：金币「获得」统一走 gainGold，按 G.goldMult 翻倍；扣除不受影响
  try {
    ev('startBattle("normal")');
    await sleep(320);
    const goldBase = ev('(function(){ G.relics=[]; G.difficulty="normal"; G.gold=0; G.goldMult=1;' +
      'G.battle.ended=false; G.battle.enemyType="normal"; onBattleWon(); return G.gold; })()');
    const goldDbl = ev('(function(){ G.gold=0; G.goldMult=2;' +
      'G.battle.ended=false; G.battle.enemyType="normal"; onBattleWon(); return G.gold; })()');
    ok('战斗奖励金币随 G.goldMult 翻倍', goldBase === 15 && goldDbl === 30, goldBase + ' / ' + goldDbl);
    const eventGold = ev('(function(){ G.gold=0; G.goldMult=2;' +
      'var e=EVENTS.filter(function(x){return x.title==="受伤的旅人";})[0];' +
      'e.choices[1].action(G); return G.gold; })()');
    ok('事件金币随 G.goldMult 翻倍', eventGold === 50, String(eventGold));
    const spentGold = ev('(function(){ G.gold=100; G.goldMult=2;' +
      'var e=EVENTS.filter(function(x){return x.title==="神秘商人";})[0];' +
      'e.choices[0].action(G); return G.gold; })()');
    ok('金币扣除不被 G.goldMult 放大', spentGold === 50, String(spentGold));
    ev('G.goldMult = 1;');
  } catch (e) {
    ok('赏金猎人金币翻倍', false, e.message);
  }
  // 等 onBattleWon 的奖励界面定时器走完，避免影响后续段落
  await sleep(900);

  // 12.2 禁遗物：grantRelic 入口直接返回，不发放新遗物，也不清空已有遗物
  try {
    const relicResult = JSON.parse(ev(
      '(function(){' +
        'var keep = { id:"meta_armor", name:"护甲精通", icon:"🛡️", effect:"armor_start" };' +
        'G.relics = [keep]; G.noRelics = true; grantRelic(G);' +
        'var blocked = G.relics.length === 1 && G.relics[0].id === "meta_armor";' +
        'G.noRelics = false; grantRelic(G);' +
        'return JSON.stringify({ blocked: blocked, allowed: G.relics.length === 2 });' +
      '})()'
    ));
    ok('禁遗物时 grantRelic 不再发放新遗物', relicResult.blocked === true);
    ok('解除禁遗物后 grantRelic 恢复正常', relicResult.allowed === true);
  } catch (e) {
    ok('禁遗物入口', false, e.message);
  }

  // 12.3 玻璃大炮：英雄（武器）攻击叠加 G.attackBonus
  try {
    const atkResult = JSON.parse(ev(
      '(function(){' +
        'G.relics = []; G.enemy.hp = 100; G.enemy.maxHp = 100; G.enemy.armor = 0; G.enemy.dead = false;' +
        'function swing(bonus){' +
          'G.player.weapon = { id:"test_weapon", name:"测试武器", attack:2, durability:9, currentDurability:9 };' +
          'G.attackBonus = bonus; G.enemy.armor = 0;' + // 排除受击叠甲被动对伤害读数的干扰
          'var before = G.enemy.hp; heroAttack(G.enemy); return before - G.enemy.hp; }' +
        'var normal = swing(0), boosted = swing(3);' +
        'G.attackBonus = 0;' +
        'return JSON.stringify({ normal: normal, boosted: boosted });' +
      '})()'
    ));
    ok('无修正时英雄攻击伤害不变', atkResult.normal === 2, String(atkResult.normal));
    ok('玻璃大炮使英雄攻击 +3', atkResult.boosted === 5, String(atkResult.boosted));
  } catch (e) {
    ok('攻击加成', false, e.message);
  }

  // 12.4 法力充盈：每回合额外 +1 法力，且不随回合数复利累加
  try {
    ev('startBattle("normal")');
    await sleep(320);
    const manaResult = JSON.parse(ev(
      '(function(){' +
        'G.relics = []; G.challengeMods = []; G.player.minions = []; G.player.hand = [];' +
        'G.player.fatigue = 0; G.player.hp = 100; G.player.maxHp = 100;' +
        'G.player.drawPile = [];' +
        'for (var i = 0; i < 20; i++) G.player.drawPile.push(Object.assign({}, getCardData("wisp"), { uid: uid() }));' +
        'G.manaBoost = 1; G.player.maxMana = 3; G.player.mana = 0; G.player.overload = 0;' +
        'var seq = [];' +
        'for (var k = 0; k < 5; k++) { startPlayerTurn(); seq.push(G.player.maxMana + "/" + G.player.mana); }' +
        'G.manaBoost = 0; G.player.maxMana = 3; G.player.mana = 0; startPlayerTurn();' +
        'return JSON.stringify({ seq: seq, noBoost: G.player.maxMana });' +
      '})()'
    ));
    ok('法力充盈每回合 +1 法力（逐回合递增且封顶）',
      manaResult.seq.join(',') === '5/5,7/7,9/9,10/10,10/10', manaResult.seq.join(','));
    ok('无法力充盈时回到常规成长', manaResult.noBoost === 4, String(manaResult.noBoost));
  } catch (e) {
    ok('法力充盈', false, e.message);
  }

  // ---------- 13. 存档 → 继续游戏后每日 / 挑战 / 自定义种子状态仍在 ----------
  section('13. 存档 → 继续游戏状态恢复（P2-4）');

  // 历史缺陷：saveGame 白名单只存 act/mode/map/player/gold/relics/difficulty，
  // continueRun 也只恢复这些，于是「每日挑战 / 挑战词条 / 自定义种子」局存档再继续后
  // 会静默退化成普通对局。这里走真实 saveGame → continueRun 往返验证。
  try {
    const origSave = ev('localStorage.getItem(SAVE_KEY)');
    const savedResult = JSON.parse(ev(
      '(function(){' +
        'G.gold = 77; G.dailyChallenge = true; G.customSeed = "TESTSEED";' +
        'G.challengeMods = ["challenge_anemia"];' +
        'G.goldMult = 2; G.noRelics = true; G.attackBonus = 3; G.manaBoost = 1;' +
        'saveGame();' +
        // 清空内存状态，模拟刷新页面后点「继续游戏」
        'G.dailyChallenge = false; G.customSeed = null; G.challengeMods = [];' +
        'G.goldMult = 1; G.noRelics = false; G.attackBonus = 0; G.manaBoost = 0;' +
        'continueRun();' +
        'return JSON.stringify({ dailyChallenge: G.dailyChallenge, customSeed: G.customSeed,' +
          'challengeMods: G.challengeMods, gold: G.gold, goldMult: G.goldMult,' +
          'noRelics: G.noRelics, attackBonus: G.attackBonus, manaBoost: G.manaBoost,' +
          'hasMap: !!G.map });' +
      '})()'
    ));
    ok('读档恢复每日挑战标记', savedResult.dailyChallenge === true);
    ok('读档恢复挑战词条',
      Array.isArray(savedResult.challengeMods) && savedResult.challengeMods.length === 1 &&
        savedResult.challengeMods[0] === 'challenge_anemia',
      JSON.stringify(savedResult.challengeMods));
    ok('读档恢复自定义种子', savedResult.customSeed === 'TESTSEED', String(savedResult.customSeed));
    ok('读档恢复每日修正标志（金币 / 禁遗物 / 攻击 / 法力）',
      savedResult.goldMult === 2 && savedResult.noRelics === true &&
        savedResult.attackBonus === 3 && savedResult.manaBoost === 1,
      JSON.stringify({ goldMult: savedResult.goldMult, noRelics: savedResult.noRelics,
        attackBonus: savedResult.attackBonus, manaBoost: savedResult.manaBoost }));
    ok('读档后地图与金币仍在', savedResult.hasMap === true && savedResult.gold === 77,
      JSON.stringify({ hasMap: savedResult.hasMap, gold: savedResult.gold }));
    // 还原原有存档，避免污染后续环境
    if (origSave === null) ev('localStorage.removeItem(SAVE_KEY)');
    else ev('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(origSave) + ')');
  } catch (e) {
    ok('存档 → 继续游戏状态恢复', false, e.message);
  }

  // ---------- 14. P2 收尾回归：成就可达性 / 多语言入口 / 卡牌提示转义 ----------
  section('14. 无尽成就 / 卡牌提示转义（P2 收尾）');

  // 历史缺陷：first_victory_endless 被写在 `mode !== 'endless'` 分支内部，条件与分支互斥，
  // 无尽模式永远进不了该分支 → 成就永久不可达。这里真实调用 completeNode() 走两条路径。
  const origPersist = ev('JSON.stringify({' +
    'ach: localStorage.getItem(ACHIEVEMENT_KEY),' +
    'meta: localStorage.getItem(META_KEY),' +
    'save: localStorage.getItem(SAVE_KEY),' +
    'analytics: localStorage.getItem(ANALYTICS_KEY)})');
  try {
    const endlessResult = JSON.parse(ev(
      '(function(){' +
        'localStorage.removeItem(ACHIEVEMENT_KEY);' +
        'G.mode = "endless"; G.act = 4; G.difficulty = "normal"; G.selectedClass = "mage";' +
        'G.dailyChallenge = false; G.challengeMods = []; G.gold = 0; G.relics = [];' +
        'G.player.hp = 60; G.player.maxHp = 70;' +
        'G.map = { act: 4, rows: [[], []] };' +
        'G.currentNode = { id: "boss-test", type: "boss", completed: false, available: true, row: 0, connections: [] };' +
        'completeNode();' +
        'return JSON.stringify({ act: G.act, hasMap: !!G.map,' +
          'endless: isAchievementUnlocked("first_victory_endless"),' +
          'standard: isAchievementUnlocked("first_victory") });' +
      '})()'
    ));
    ok('无尽模式打完第 5 翼 Boss 后解锁「无尽征途」', endlessResult.endless === true,
      JSON.stringify(endlessResult));
    ok('无尽模式不会误发标准模式成就「初次通关」', endlessResult.standard === false,
      JSON.stringify(endlessResult));
    ok('无尽模式通关后继续生成下一翼地图（不被当成终局）',
      endlessResult.act === 5 && endlessResult.hasMap === true,
      JSON.stringify({ act: endlessResult.act, hasMap: endlessResult.hasMap }));

    const standardResult = JSON.parse(ev(
      '(function(){' +
        'localStorage.removeItem(ACHIEVEMENT_KEY);' +
        'G.mode = "standard"; G.act = 4; G.difficulty = "normal"; G.selectedClass = "mage";' +
        'G.dailyChallenge = false; G.challengeMods = []; G.gold = 0; G.relics = [];' +
        'G.player.hp = 60; G.player.maxHp = 70;' +
        'G.map = { act: 4, rows: [[], []] };' +
        'G.currentNode = { id: "boss-test", type: "boss", completed: false, available: true, row: 0, connections: [] };' +
        'completeNode();' +
        'return JSON.stringify({ standard: isAchievementUnlocked("first_victory"),' +
          'endless: isAchievementUnlocked("first_victory_endless") });' +
      '})()'
    ));
    ok('普通模式通关仍解锁「初次通关」', standardResult.standard === true, JSON.stringify(standardResult));
    ok('普通模式通关不误发「无尽征途」', standardResult.endless === false, JSON.stringify(standardResult));
  } catch (e) {
    ok('无尽模式成就可达性', false, e.message);
  }
  // 还原成就 / 局外进度 / 存档 / 埋点，避免影响后续断言与其他测试
  ev('(function(o){ var set = function(k, v){ if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };' +
    'set(ACHIEVEMENT_KEY, o.ach); set(META_KEY, o.meta); set(SAVE_KEY, o.save); set(ANALYTICS_KEY, o.analytics); })(' +
    origPersist + ')');

  // 多语言入口：S17 曾因「语言按钮点了没反应」把它移除。本轮回填为真正可用的中 / 英
  // 界面外壳切换（模板静态文案全部带 data-i18n*），完整回归见第 17 段。这里只保留最低限度的
  // 存在性断言，防止整套 i18n 实现被静默移除。
  ok('i18n 词典仍在（界面外壳双语入口有实现）', defined('I18N_TEXTS') === 'object');

  // 历史缺陷：buildCardTooltipHtml 把 card.name / card.text 直接拼进 HTML，最终写 innerHTML；
  // 卡牌可由 continueRun 从 localStorage 快照恢复，因此这是可从存档注入的 HTML 自注入面。
  try {
    const tipResult = JSON.parse(ev(
      '(function(){' +
        'var evil = { name: "<img src=x onerror=window.__tooltipXss=1>", type: "minion",' +
          ' attack: 2, hp: 3, cost: 1, rarity: "common",' +
          ' text: "<b>坏描述</b><img src=y onerror=window.__tooltipXss=2>" };' +
        'var html = buildCardTooltipHtml(evil);' +
        'var probe = document.createElement("div"); probe.innerHTML = html;' +
        'var normalCard = getCardData("wisp");' +
        'var normal = buildCardTooltipHtml(normalCard);' +
        'return JSON.stringify({' +
          'rawImg: /<img/i.test(html),' +
          'escapedImg: html.indexOf("&lt;img") >= 0,' +
          'escapedText: html.indexOf("&lt;b&gt;") >= 0,' +
          'domImgs: probe.querySelectorAll("img").length,' +
          'domScripts: probe.querySelectorAll("script").length,' +
          'xssFlag: typeof window.__tooltipXss,' +
          'normalOk: normal.indexOf(normalCard.name) >= 0 &&' +
            ' (!normalCard.text || normal.indexOf(normalCard.text) >= 0)' +
        '});' +
      '})()'
    ));
    ok('恶意卡牌名 / 描述被转义（提示 HTML 中无未转义 <img）',
      tipResult.rawImg === false && tipResult.escapedImg === true && tipResult.escapedText === true,
      JSON.stringify(tipResult));
    ok('恶意提示内容不会在 DOM 中产生元素 / 脚本 / 全局副作用',
      tipResult.domImgs === 0 && tipResult.domScripts === 0 && tipResult.xssFlag === 'undefined',
      JSON.stringify({ imgs: tipResult.domImgs, scripts: tipResult.domScripts, flag: tipResult.xssFlag }));
    ok('正常卡牌的提示仍展示名称与描述（转义不影响显示）', tipResult.normalOk === true);
  } catch (e) {
    ok('卡牌提示转义回归', false, e.message);
  }

  // ---------- 15. 击杀 / 存档路径的同步存储抖动 ----------
  section('15. 统计批量落盘与存档写盘去重（P2-8）');

  // 背景：击杀 trackStat 旧实现每次都 parse → stringify → setItem，且 checkAchievements 再 parse
  // 一次成就与一次局外进度；saveGame 在每次节点切换都无条件 stringify + setItem。
  // 这里用「包装 Storage.prototype 计数」的方式验证：统计改为内存累加 + 边界落盘，存档写盘去重。
  // 计数只包裹页面里的 Storage 原型（页面 localStorage 与测试共享同一实例），不改变任何行为。
  ev('(function(){' +
    'if (window.__p28) return;' +
    'window.__p28 = { set: 0, get: 0 };' +
    'var proto = window.Storage.prototype;' +
    'var os = proto.setItem, og = proto.getItem;' +
    'proto.setItem = function(k, v){ window.__p28.set++; return os.call(this, k, v); };' +
    'proto.getItem = function(k){ window.__p28.get++; return og.call(this, k); };' +
  '})()');
  const p28Reset = () => ev('window.__p28.set = 0; window.__p28.get = 0;');
  const p28Set = () => ev('window.__p28.set');
  const origP28 = ev('JSON.stringify({' +
    'ach: localStorage.getItem(ACHIEVEMENT_KEY),' +
    'save: localStorage.getItem(SAVE_KEY),' +
    'meta: localStorage.getItem(META_KEY)})');

  // 15.1 击杀统计：内存立即可读，但未到落盘边界时不写盘（批量确实发生）
  let killStat = null;
  try {
    ev('startNewRun(); selectClass("mage");');
    await sleep(120);
    ev('startBattle("normal")');
    await sleep(320);
    // 清空成就存档：让首个击杀必然解锁「初次战斗」并顺带写盘，其余 19 次击杀应保持批量待落盘
    ev('flushStatWrites(); localStorage.removeItem(ACHIEVEMENT_KEY);' +
      'G.relics = []; G.player.hp = 100; G.player.maxHp = 100; G.enemy.minions = [];');
    killStat = JSON.parse(ev(
      '(function(){' +
        'var before = getStat("totalKills");' +
        'window.__p28.set = 0;' +
        'var killed = 0;' +
        'for (var i = 0; i < 20; i++) {' +
          'var m = createMinion(getCardData("wisp"), false);' +
          'G.enemy.minions.push(m);' +
          'dealDamage(m, 999, G.player);' +
          'if (m.dead) killed++;' +
        '}' +
        'var raw = localStorage.getItem(ACHIEVEMENT_KEY);' +
        'var persisted = raw ? ((JSON.parse(raw).stats || {}).totalKills || 0) : 0;' +
        'return JSON.stringify({ before: before, killed: killed, mem: getStat("totalKills"),' +
          'persisted: persisted, writes: window.__p28.set });' +
      '})()'
    ));
    ok('击杀统计在内存中立即可读且正确',
      killStat.killed === 20 && killStat.mem === killStat.before + 20,
      JSON.stringify(killStat));
    // 阈值依据：优化前每次击杀都会同步写一次统计（20 次）+ 首杀成就解锁 1 次 = 21 次；
    // 优化后 20 次击杀里只有「首杀成就解锁」这 1 次顺带写盘，其余 19 次停在内存。
    ok('批量确实发生：20 次击杀未触发落盘边界，持久化值仍停在首杀而非 20',
      killStat.persisted < killStat.before + 20 && killStat.persisted >= killStat.before + 1 &&
        killStat.writes <= 2,
      'persisted=' + killStat.persisted + ' mem=' + killStat.mem + ' writes=' + killStat.writes);
  } catch (e) {
    ok('击杀统计批量落盘', false, e.message);
  }

  // 15.2 战斗结束：onBattleWon 是真实落盘边界，未落盘增量应一次写回
  let afterWin = null;
  try {
    p28Reset();
    ev('onBattleWon()');
    afterWin = JSON.parse(ev(
      '(function(){' +
        'var raw = localStorage.getItem(ACHIEVEMENT_KEY);' +
        'var persisted = raw ? ((JSON.parse(raw).stats || {}).totalKills || 0) : 0;' +
        'return JSON.stringify({ persisted: persisted, mem: getStat("totalKills"), writes: window.__p28.set });' +
      '})()'
    ));
    ok('战斗结束（onBattleWon）自动把统计批量落盘',
      afterWin.persisted === afterWin.mem && afterWin.writes <= 2,
      JSON.stringify(afterWin));
    // 模拟刷新页面：丢弃内存缓存，完全从 localStorage 重新解析
    ev('_achCache = null; _achCacheRaw = null;');
    const reloadedStat = ev('getStat("totalKills")');
    ok('模拟重新 load 后统计与落盘值一致（持久化语义不变）',
      reloadedStat === afterWin.persisted,
      'reloaded=' + reloadedStat + ' persisted=' + afterWin.persisted);
    ok('一场战斗的同步写盘次数显著下降（20 次击杀 + 战斗结束 flush）',
      (killStat ? killStat.writes : 99) + afterWin.writes <= 4,
      'kills=' + (killStat && killStat.writes) + ' flush=' + afterWin.writes +
        '（优化前：20 次统计写 + 首杀成就 1 次 = 21）');
  } catch (e) {
    ok('战斗结束落盘统计', false, e.message);
  }
  // 等 onBattleWon 的奖励界面定时器走完，避免干扰后续段落
  await sleep(900);

  // 15.3 存档字段与 saveGame → continueRun 往返（不得改变存档格式与字段）
  let saveRoundTrip = null;
  try {
    saveRoundTrip = JSON.parse(ev(
      '(function(){' +
        'G.gold = 123; G.player.hp = 42; G.player.maxHp = 77; G.act = 1;' +
        'var deckBefore = G.player.deck.length, relicsBefore = G.relics.length;' +
        'saveGame();' +
        'var saved = JSON.parse(localStorage.getItem(SAVE_KEY));' +
        'continueRun();' +
        'return JSON.stringify({' +
          'keys: Object.keys(saved),' +
          'roundtrip: { gold: G.gold, hp: G.player.hp, maxHp: G.player.maxHp, act: G.act,' +
            'deck: G.player.deck.length, relics: G.relics.length, hasMap: !!G.map },' +
          'deckBefore: deckBefore, relicsBefore: relicsBefore' +
        '});' +
      '})()'
    ));
    // 第24轮升级系统：存档新增 level / xp / perks / pendingPerks 四个字段（升级进度必须能续档）。
    const EXPECTED_SAVE_KEYS = [
      'act', 'anomaly', 'attackBonus', 'challengeMods', 'companion', 'customSeed', 'dailyChallenge', 'difficulty', 'gold',
      'goldMult', 'level', 'manaBoost', 'map', 'mode', 'noRelics', 'numericSnapshot',
      'pendingPerks', 'perks', 'player', 'relics', 'saveVersion', 'selectedClass', 'weeklyChallenge', 'xp',
    ];
    const savedKeys = Array.isArray(saveRoundTrip.keys) ? saveRoundTrip.keys.slice().sort() : [];
    ok('存档字段集合与白名单一致（第24轮升级系统新增 4 个字段）',
      savedKeys.join(',') === EXPECTED_SAVE_KEYS.join(','),
      savedKeys.join(','));
    ok('saveGame → continueRun 往返保持进度（金币 / 生命 / 幕 / 牌组 / 遗物）',
      saveRoundTrip.roundtrip.gold === 123 && saveRoundTrip.roundtrip.hp === 42 &&
        saveRoundTrip.roundtrip.maxHp === 77 && saveRoundTrip.roundtrip.act === 1 &&
        saveRoundTrip.roundtrip.hasMap === true &&
        saveRoundTrip.roundtrip.deck === saveRoundTrip.deckBefore &&
        saveRoundTrip.roundtrip.relics === saveRoundTrip.relicsBefore,
      JSON.stringify(saveRoundTrip));
  } catch (e) {
    ok('存档字段与往返', false, e.message);
  }

  // 15.4 内容未变化时重复 saveGame 不得产生额外写盘（写盘去重）
  try {
    ev('saveGame();'); // 先让当前状态与存档对齐
    p28Reset();
    const saveRawBefore = ev('localStorage.getItem(SAVE_KEY)');
    ev('saveGame(); saveGame(); saveGame();');
    const saveRawAfter = ev('localStorage.getItem(SAVE_KEY)');
    ok('内容未变化的重复 saveGame 不产生额外写盘',
      p28Set() === 0, 'setItem=' + p28Set());
    ok('重复 saveGame 后存档内容逐字节不变',
      saveRawBefore !== null && saveRawBefore === saveRawAfter);
  } catch (e) {
    ok('存档写盘去重', false, e.message);
  }

  // 还原成就 / 存档 / 局外进度，避免影响最终断言与其他测试
  ev('(function(o){ var set = function(k, v){ if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };' +
    'set(ACHIEVEMENT_KEY, o.ach); set(SAVE_KEY, o.save); set(META_KEY, o.meta);' +
    'window.__p28.set = 0; window.__p28.get = 0; })(' + origP28 + ')');

  // ---------- 16. 渲染层的持久化 HTML 注入面（存档 / 局外进度可写字符串） ----------
  section('16. 渲染层文本转义（存档注入面 S19）');

  // 背景：卡牌 / 遗物随 continueRun 从 localStorage 快照恢复，局外进度与每日成绩也在
  // localStorage；同源任意页面都能改写这些 key。旧实现把名称 / 描述直接拼进 innerHTML，
  // 于是「名字里写 <img onerror=...>」会在读档渲染时执行。这里走真实 saveGame → continueRun
  // 往返，逐一渲染战斗手牌 / 牌组面板 / 卡牌详情 / 遗物提示 / 商店 / 奖励 六个真实路径。
  const XSS_IMG = '<img src=x onerror=window.__xss=1>';
  const XSS_TEXT = '<script>window.__xss=2</script><b>坏描述</b>';
  const XSS_RARITY = 'common"><img src=x onerror=window.__xss=3>';
  const origS19 = ev('JSON.stringify({save: localStorage.getItem(SAVE_KEY),' +
    'meta: localStorage.getItem(META_KEY), ach: localStorage.getItem(ACHIEVEMENT_KEY),' +
    'daily: localStorage.getItem(DAILY_KEY),' +
    'menu: document.getElementById("menu-stats") ? document.getElementById("menu-stats").innerHTML : ""})');

  // 16.1 真实存档往返：evil 名称 / 描述 / 非法 rarity 写进 deck 与 relics，save → continueRun
  let s19Inject = null;
  try {
    ev('window.__xss = undefined;');
    s19Inject = JSON.parse(ev([
      '(function(){',
      '  initGame("mage"); G.tutorial = false; generateMap(0);',
      '  var evilCard = Object.assign({}, getCardData("wisp"), {',
      '    uid: "evil-card-1", name: ' + JSON.stringify(XSS_IMG) + ', text: ' + JSON.stringify(XSS_TEXT) + ' });',
      '  G.player.deck.push(evilCard);',
      '  G.relics = [{ id: "evil-relic-1", name: ' + JSON.stringify(XSS_IMG) + ',',
      '    icon: "☠", desc: ' + JSON.stringify(XSS_TEXT) + ', rarity: ' + JSON.stringify(XSS_RARITY) + ' }];',
      '  saveGame();',
      '  continueRun();',
      '  var deckEvil = G.player.deck.filter(function(c){ return c && c.uid === "evil-card-1"; });',
      '  var relicEvil = G.relics.filter(function(r){ return r && r.id === "evil-relic-1"; });',
      '  return JSON.stringify({ deck: deckEvil.length, relic: relicEvil.length,',
      '    deckName: deckEvil.length ? deckEvil[0].name : null,',
      '    relicName: relicEvil.length ? relicEvil[0].name : null });',
      '})()',
    ].join('\n')));
  } catch (e) {
    ok('存档往返注入恶意名称', false, e.message);
  }
  ok('恶意卡名 / 描述经 saveGame → continueRun 真实进入对局（注入前置条件）',
    !!s19Inject && s19Inject.deck === 1 && s19Inject.relic === 1 &&
      s19Inject.deckName === XSS_IMG && s19Inject.relicName === XSS_IMG,
    JSON.stringify(s19Inject));

  // 16.2 渲染受影响的真实界面，统计每个容器里被解析出的元素与可见文本
  let s19Render = null;
  if (s19Inject) {
    try {
      s19Render = JSON.parse(ev([
        '(function(){',
        '  var evil = G.player.deck.filter(function(c){ return c.uid === "evil-card-1"; })[0];',
        '  startBattle("normal");',
        '  G.player.hand = [evil];',
        '  renderBattle();',
        '  viewDeck();',
        '  var deckView = document.getElementById("deck-view-content");',
        '  var deckInfo = { imgs: deckView.querySelectorAll("img").length,',
        '    scripts: deckView.querySelectorAll("script").length, text: deckView.textContent };',
        '  showCardDetail(evil);',
        '  var detailEl = document.getElementById("card-detail-inner");',
        '  var detailInfo = { imgs: detailEl.querySelectorAll("img").length,',
        '    scripts: detailEl.querySelectorAll("script").length, text: detailEl.textContent };',
        '  closeCardDetail();',
        '  G.shopInventory = { cards: [evil],',
        '    relics: [{ id: "evil-relic-shop", name: ' + JSON.stringify(XSS_IMG) + ', icon: "☠",',
        '      desc: ' + JSON.stringify(XSS_TEXT) + ', rarity: "common", price: 10, sold: false }],',
        '    healCost: 50, discoverCost: 40, discoverSold: false, rerollCount: 0,',
        '    removeCost: 50, removeSold: false };',
        '  renderShop();',
        '  renderRewardCards([Object.assign({}, evil, { uid: "evil-card-2" })], "奖励回归");',
        '  renderRelics("map-relics");',
        '  var hand = document.getElementById("hand-area");',
        '  var shop = document.getElementById("shop-content");',
        '  var reward = document.getElementById("reward-cards");',
        '  var relics = document.getElementById("map-relics");',
        '  var tipProbe = document.createElement("div");',
        '  tipProbe.innerHTML = buildCardTooltipHtml(evil);',
        '  var rarityEl = relics.querySelector(".relic-tooltip .relic-rarity");',
        '  function snap(el){ return { imgs: el.querySelectorAll("img").length,',
        '    scripts: el.querySelectorAll("script").length, text: el.textContent }; }',
        '  return JSON.stringify({ hand: snap(hand), deck: deckInfo, detail: detailInfo,',
        '    shop: snap(shop), reward: snap(reward), relic: snap(relics),',
        '    tip: { imgs: tipProbe.querySelectorAll("img").length,',
        '      scripts: tipProbe.querySelectorAll("script").length,',
        '      html: tipProbe.innerHTML, text: tipProbe.textContent },',
        '    rarityClass: rarityEl ? rarityEl.className : null });',
        '})()',
      ].join('\n')));
    } catch (e) {
      ok('渲染存档注入内容', false, e.message);
    }
    // 若转义缺失，<img> 的 error 事件是异步派发的；留出时间窗口再断言全局副作用
    await sleep(250);
  }

  const s19 = s19Render || {};
  const s19Clean = (part) => !!(part && part.imgs === 0 && part.scripts === 0);
  ok('战斗手牌：恶意卡名 / 描述不产生 img / script，文本里可见原始尖括号',
    s19Clean(s19.hand) && !!s19.hand && s19.hand.text.indexOf(XSS_IMG) >= 0,
    JSON.stringify(s19.hand));
  ok('牌组面板（renderCardStatic）：不产生 img / script，文本里可见原始尖括号',
    s19Clean(s19.deck) && !!s19.deck && s19.deck.text.indexOf(XSS_IMG) >= 0,
    JSON.stringify(s19.deck));
  ok('卡牌详情弹窗（innerHTML 拼接）：不产生 img / script，名称与描述按文本显示',
    s19Clean(s19.detail) && !!s19.detail &&
      s19.detail.text.indexOf(XSS_IMG) >= 0 && s19.detail.text.indexOf(XSS_TEXT) >= 0,
    JSON.stringify(s19.detail));
  ok('遗物提示气泡（innerHTML 拼接）：名称 / 描述被转义，非法 rarity 被白名单化',
    s19Clean(s19.relic) && !!s19.relic && s19.relic.text.indexOf(XSS_IMG) >= 0 &&
      s19.rarityClass === 'relic-rarity relic-rarity-common',
    JSON.stringify({ relic: s19.relic, rarityClass: s19.rarityClass }));
  ok('商店面板：恶意卡名 / 描述不产生 img / script，文本里可见原始尖括号',
    s19Clean(s19.shop) && !!s19.shop && s19.shop.text.indexOf(XSS_IMG) >= 0,
    JSON.stringify(s19.shop));
  ok('奖励面板：恶意卡名 / 描述不产生 img / script，文本里可见原始尖括号',
    s19Clean(s19.reward) && !!s19.reward && s19.reward.text.indexOf(XSS_IMG) >= 0,
    JSON.stringify(s19.reward));
  ok('桌面悬浮提示（buildCardTooltipHtml）：HTML 中无可执行 <img>，输出保留转义实体',
    !!s19.tip && s19.tip.imgs === 0 && s19.tip.scripts === 0 &&
      s19.tip.html.indexOf('&lt;img') >= 0 && s19.tip.text.indexOf(XSS_IMG) >= 0,
    JSON.stringify({ imgs: s19.tip && s19.tip.imgs, scripts: s19.tip && s19.tip.scripts }));

  // 16.3 局外进度（META_KEY）同样是同源可写 storage：数字字段也必须按文本转义
  let s19Meta = null;
  try {
    ev('localStorage.setItem(META_KEY, JSON.stringify({ totalRuns: 5, victories: 1,' +
      ' shards: ' + JSON.stringify(XSS_TEXT) + ', upgrades: {} }));' +
      '_metaCache = null; _metaCacheRaw = null; updateMainMenu();');
    await sleep(150);
    s19Meta = JSON.parse(ev('(function(){ var el = document.getElementById("menu-stats");' +
      'return JSON.stringify({ imgs: el.querySelectorAll("img").length,' +
      'scripts: el.querySelectorAll("script").length, text: el.textContent }); })()'));
    ok('局外进度（META_KEY）数字字段被转义：不产生元素，文本里可见原始尖括号',
      s19Meta.imgs === 0 && s19Meta.scripts === 0 && s19Meta.text.indexOf(XSS_TEXT) >= 0,
      JSON.stringify(s19Meta));
  } catch (e) {
    ok('局外进度数字字段转义', false, e.message);
  }

  // 所有恶意渲染都不得产生全局副作用（onerror 只会在元素真的被创建时才执行）
  ok('恶意名称未设置 window.__xss（无 DOM 执行副作用）',
    ev('typeof window.__xss') === 'undefined', String(ev('typeof window.__xss')));

  // 16.4 正常数据回归：转义不得造成双重转义 / 显示异常
  const wisp = JSON.parse(ev('JSON.stringify(getCardData("wisp"))'));
  const normalRender = JSON.parse(ev([
    '(function(){',
    '  var w = getCardData("wisp");',
    '  var el = renderCardStatic(w);',
    '  var semi = renderCardStatic({ name: "A&B Co", text: "x < y & z", type: "spell", cost: 1 });',
    '  var probe = document.createElement("div");',
    '  probe.innerHTML = buildCardTooltipHtml(w);',
    '  showCardDetail(w);',
    '  var det = document.getElementById("card-detail-inner").textContent;',
    '  var atkEl = el.querySelector(".card-attack"), hpEl = el.querySelector(".card-hp");',
    '  return JSON.stringify({',
    '    name: el.querySelector(".card-name").textContent,',
    '    text: el.querySelector(".card-text").textContent,',
    '    cost: el.querySelector(".card-cost").textContent,',
    '    atk: atkEl ? atkEl.textContent : null, hp: hpEl ? hpEl.textContent : null,',
    '    semiName: semi.querySelector(".card-name").textContent,',
    '    semiText: semi.querySelector(".card-text").textContent,',
    '    tipHasName: probe.textContent.indexOf(w.name) >= 0,',
    '    tipHasText: !w.text || probe.textContent.indexOf(w.text) >= 0,',
    '    detailHasName: det.indexOf(w.name) >= 0,',
    '    detailHasText: !w.text || det.indexOf(w.text) >= 0 });',
    '})()',
  ].join('\n')));
  ok('正常卡牌名称 / 描述渲染后与原始数据逐字一致（无双重转义）',
    normalRender.name === wisp.name && normalRender.text === (wisp.text || ''),
    JSON.stringify(normalRender));
  ok('含特殊字符的文本按原样显示（A&B / x < y 不被二次转义）',
    normalRender.semiName === 'A&B Co' && normalRender.semiText === 'x < y & z',
    JSON.stringify({ name: normalRender.semiName, text: normalRender.semiText }));
  ok('正常卡牌的数字字段（费用 / 攻击 / 生命）显示不变',
    normalRender.cost === String(wisp.cost || 0) &&
      normalRender.atk === String(wisp.attack) && normalRender.hp === String(wisp.hp),
    JSON.stringify({ cost: normalRender.cost, atk: normalRender.atk, hp: normalRender.hp }));
  ok('提示气泡 / 详情弹窗仍展示正常卡牌的名称与描述',
    normalRender.tipHasName && normalRender.tipHasText &&
      normalRender.detailHasName && normalRender.detailHasText,
    JSON.stringify(normalRender));
  ok('escapeHtml 覆盖 & < > " \' 五个字符',
    ev('escapeHtml(' + JSON.stringify('&<>"\'') + ')') === '&amp;&lt;&gt;&quot;&#39;');

  // 16.5 内置文本不含 HTML 标签：这是「全量转义不会破坏样式」的前提
  let dataScan = null;
  try {
    dataScan = JSON.parse(ev([
      '(function(){',
      '  var bad = [];',
      '  var tagRe = /<\\s*[a-zA-Z\\/!]/;',
      '  function scan(label, list, fields) {',
      '    (list || []).forEach(function(item, i){',
      '      if (!item) return;',
      '      fields.forEach(function(f){',
      '        var v = item[f];',
      '        if (typeof v === "string" && tagRe.test(v))',
      '          bad.push(label + "[" + i + "]." + f + "=" + v.slice(0, 40));',
      '      });',
      '    });',
      '  }',
      '  scan("CARD_POOL", CARD_POOL, ["name", "text", "race"]);',
      '  scan("RELICS", RELICS, ["name", "desc", "description"]);',
      '  scan("PASSIVE_TREASURES", PASSIVE_TREASURES, ["name", "desc", "description"]);',
      '  scan("ACTIVE_TREASURES", ACTIVE_TREASURES, ["name", "text", "desc", "description"]);',
      '  scan("EVENTS", EVENTS, ["title", "text"]);',
      '  (EVENTS || []).forEach(function(e, i){ scan("EVENTS[" + i + "].choices", e.choices, ["text"]); });',
      '  scan("META_UPGRADES", META_UPGRADES, ["name", "desc"]);',
      '  scan("ACHIEVEMENTS", ACHIEVEMENTS, ["name", "desc"]);',
      '  scan("STARTING_BONUSES", STARTING_BONUSES, ["name", "desc"]);',
      '  scan("TUTORIAL_ENEMIES", TUTORIAL_ENEMIES, ["name", "tutorialMsg"]);',
      '  Object.keys(CLASSES || {}).forEach(function(k){',
      '    scan("CLASSES." + k, [CLASSES[k]], ["name"]);',
      '    var hp = CLASSES[k] && CLASSES[k].heroPower;',
      '    if (hp && tagRe.test(String(hp.name) + String(hp.description))) bad.push("CLASSES." + k + ".heroPower");',
      '  });',
      '  return JSON.stringify({ bad: bad, cards: CARD_POOL.length, events: EVENTS.length,',
      '    relics: RELICS.length, achievements: ACHIEVEMENTS.length });',
      '})()',
    ].join('\n')));
    ok('内置卡牌 / 遗物 / 事件 / 成就 / 职业文本均不含 HTML 标签（全量转义不破坏样式）',
      dataScan.bad.length === 0,
      '扫描 ' + dataScan.cards + ' 卡 / ' + dataScan.events + ' 事件 / ' +
        dataScan.relics + ' 遗物 / ' + dataScan.achievements + ' 成就；违规=' +
        JSON.stringify(dataScan.bad.slice(0, 5)));
  } catch (e) {
    ok('内置数据文本标签扫描', false, e.message);
  }

  // 16.6 回归副产物：读档后首战（G.battle 为 null）时创建随从不得抛错。
  // startBattle 在为 G.battle 赋值之前就会给「战斗开始召唤小怪」的敌人 createMinion，
  // 旧实现直接读 G.battle.turn 会抛 TypeError —— 真实表现是「继续游戏后进入这类战斗
  // 直接开不了局」。该缺陷由本节新增的读档往返渲染测试随机命中后暴露（原先所有测试都是
  // initGame 之后立刻 startBattle，此时 G.battle 是占位对象）。
  try {
    ok('读档后首战（G.battle 为空）创建随从不抛错（带召唤被动的敌人可正常开局）',
      ev('(function(){ var saved = G.battle; G.battle = null;' +
        'try { var m = createMinion(getCardData("wisp"), false);' +
        'return !!(m && m.turnPlayed === 0); } finally { G.battle = saved; } })()') === true);
  } catch (e) {
    ok('读档后首战创建随从', false, e.message);
  }

  // 还原存档 / 局外进度 / 成就 / 每日成绩 / 主菜单文案，避免污染后续断言
  ev('(function(o){ var set = function(k, v){ if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };' +
    'set(SAVE_KEY, o.save); set(META_KEY, o.meta); set(ACHIEVEMENT_KEY, o.ach); set(DAILY_KEY, o.daily);' +
    'var menu = document.getElementById("menu-stats"); if (menu) menu.innerHTML = o.menu;' +
    'window.__xss = undefined; _metaCache = null; _metaCacheRaw = null;' +
    'if (G && G.battle) { G.battle.ended = true;' +
    '  if (G.battle.safetyTimer) { clearTimeout(G.battle.safetyTimer); G.battle.safetyTimer = null; }' +
    '  if (G.battle.attackSafetyTimer) { clearTimeout(G.battle.attackSafetyTimer); G.battle.attackSafetyTimer = null; } }' +
    '})(' + origS19 + ')');

  // ---------- 17. 界面外壳中 / 英双语（i18n 实装回归） ----------
  section('17. 界面外壳中 / 英双语（i18n）');

  // 背景：S17 曾把「语言 / Language」入口移除——当时 applyI18n() 只处理 [data-i18n]，
  // 模板里一个消费者都没有，按钮点了没有任何变化。本轮把界面外壳做成真正可用的双语：
  // 模板静态文案全部带 data-i18n*，切换立即生效并写入 localStorage，加载时按存档语言初始化。
  // 这里按「词典一致 → 模板覆盖 → 真实点击切换 → 持久化 → 未知 key 兜底 → 切回中文 → 入口可用」
  // 逐条钉死，防的是「看起来有入口、实际空转」与「半翻译」两类回潮。
  const i18nTemplateSrc = fs.readFileSync(path.join(ROOT, 'index.template.html'), 'utf8');

  // 17.1 词典：zh / en key 集合必须完全一致，且没有空值（否则界面会显示 undefined）
  let i18nKeys = null;
  try {
    i18nKeys = JSON.parse(ev('(function(){' +
      'var zh=Object.keys(I18N_TEXTS.zh).sort();' +
      'var en=Object.keys(I18N_TEXTS.en).sort();' +
      'return JSON.stringify({' +
        'zh:zh,en:en,' +
        'missingInEn:zh.filter(function(k){return !(k in I18N_TEXTS.en);}),' +
        'extraInEn:en.filter(function(k){return !(k in I18N_TEXTS.zh);}),' +
        'emptyZh:zh.filter(function(k){return typeof I18N_TEXTS.zh[k]!=="string"||I18N_TEXTS.zh[k].length===0;}),' +
        'emptyEn:en.filter(function(k){return typeof I18N_TEXTS.en[k]!=="string"||I18N_TEXTS.en[k].length===0;})' +
      '});' +
    '})()'));
  } catch (e) {
    ok('读取 i18n 词典', false, e.message);
  }
  if (i18nKeys) {
    ok('zh / en 词典 key 集合完全一致（无缺失 / 多余）',
      i18nKeys.missingInEn.length === 0 && i18nKeys.extraInEn.length === 0,
      JSON.stringify({ missingInEn: i18nKeys.missingInEn.slice(0, 5), extraInEn: i18nKeys.extraInEn.slice(0, 5) }));
    ok('词典规模覆盖界面外壳（zh ' + i18nKeys.zh.length + ' 条 / en ' + i18nKeys.en.length + ' 条）',
      i18nKeys.zh.length >= 100 && i18nKeys.zh.length === i18nKeys.en.length,
      String(i18nKeys.zh.length));
    ok('词典无空值 / 非字符串条目（切换后不会显示 undefined）',
      i18nKeys.emptyZh.length === 0 && i18nKeys.emptyEn.length === 0,
      JSON.stringify(i18nKeys.emptyZh.concat(i18nKeys.emptyEn).slice(0, 5)));
  }

  // 17.2 模板覆盖：所有 data-i18n* 的 key 都必须在词典里，且词典里不能有「没人用」的死 key
  const i18nTplKeys = [];
  const i18nTplKeyRe = /data-i18n(?:-html|-placeholder|-title|-content)?="([^"]+)"/g;
  let i18nTplKeyMatch;
  while ((i18nTplKeyMatch = i18nTplKeyRe.exec(i18nTemplateSrc)) !== null) i18nTplKeys.push(i18nTplKeyMatch[1]);
  const i18nTplKeySet = [...new Set(i18nTplKeys)];
  ok('模板中所有 data-i18n key 都在词典里（' + i18nTplKeySet.length + ' 个 key / ' +
    i18nTplKeys.length + ' 处标注）',
    i18nKeys ? i18nTplKeySet.every((k) => i18nKeys.zh.includes(k)) : false,
    i18nKeys ? i18nTplKeySet.filter((k) => !i18nKeys.zh.includes(k)).slice(0, 5).join(',') : 'no-dict');
  ok('模板 i18n 标注无空 key',
    i18nTplKeys.every((k) => k.trim().length > 0),
    String(i18nTplKeys.filter((k) => !k.trim()).length));

  const i18nJsDir = path.join(ROOT, 'js');
  const i18nConsumed = new Set(i18nTplKeySet);
  for (const i18nFile of fs.readdirSync(i18nJsDir).filter((n) => n.endsWith('.js'))) {
    const i18nSrc = fs.readFileSync(path.join(i18nJsDir, i18nFile), 'utf8');
    const i18nCallRe = /\bt\(\s*['"]([^'"]+)['"]/g;
    let i18nCallMatch;
    while ((i18nCallMatch = i18nCallRe.exec(i18nSrc)) !== null) i18nConsumed.add(i18nCallMatch[1]);
  }
  ok('词典 key 全部有消费者（模板 data-i18n 或 js 的 t() 调用，无死 key）',
    i18nKeys ? i18nKeys.zh.every((k) => i18nConsumed.has(k)) : false,
    i18nKeys ? i18nKeys.zh.filter((k) => !i18nConsumed.has(k)).slice(0, 5).join(',') : 'no-dict');
  // 只统计产物中的 HTML 部分：内联的 js 源码里也有 data-i18n="key" 之类的注释 / 选择器，
  // 直接全文件正则会把它们算进去（会造成 114 → 119 的假差异）。
  const i18nBuiltHtmlOnly = html.replace(/<script>[\s\S]*?<\/script>/g, '');
  const i18nBuiltAttrCount = (i18nBuiltHtmlOnly.match(/data-i18n(?:-html|-placeholder|-title|-content)?="/g) || []).length;
  ok('构建产物包含与模板同等数量的 i18n 标注（产物未过期）',
    i18nBuiltAttrCount === i18nTplKeys.length &&
      /id="language-toggle-btn"/.test(i18nBuiltHtmlOnly) && /toggleLanguage\(\)/.test(i18nBuiltHtmlOnly),
    i18nBuiltAttrCount + '/' + i18nTplKeys.length);

  // 17.3 默认语言：全新加载 = zh，且不往 localStorage 写（未选择过）
  ok('默认语言为 zh，<html lang> 为 zh-CN',
    ev('currentLang') === 'zh' && ev('document.documentElement.lang') === 'zh-CN',
    ev('currentLang') + ' / ' + ev('document.documentElement.lang'));
  ok('未选择过语言时 localStorage 无 I18N_KEY（不会误写默认值）',
    ev('localStorage.getItem(I18N_KEY)') === null,
    String(ev('localStorage.getItem(I18N_KEY)')));

  // 17.4 设置面板语言入口存在且真的绑定到 toggleLanguage()（防再次变成空转按钮）
  const i18nLangBtn = d.querySelector('#overlay-settings #language-toggle-btn');
  ok('设置面板有「语言 / Language」入口行（标签 + 说明 + 按钮）',
    !!d.querySelector('#overlay-settings [data-i18n="settings.language_label"]') &&
      !!d.querySelector('#overlay-settings [data-i18n="settings.language_desc"]') && !!i18nLangBtn);
  ok('语言切换按钮绑定 toggleLanguage() 且不是 disabled / 纯展示元素',
    !!i18nLangBtn && /toggleLanguage\s*\(\)/.test(i18nLangBtn.getAttribute('onclick') || '') &&
      i18nLangBtn.disabled === false,
    i18nLangBtn ? String(i18nLangBtn.getAttribute('onclick')) : 'missing');

  // 17.5 真实点击切换：一次同步操作内完成「点击 → 立刻读回 DOM」，避免战斗定时器插入干扰
  let i18nSwitch = null;
  try {
    i18nSwitch = JSON.parse(ev('(function(){' +
      'var SEL=["#screen-menu .menu-title","#screen-menu .menu-subtitle","#menu-continue-btn",' +
        '"#screen-class-select .class-select-title","#overlay-settings .overlay-title",' +
        '"#overlay-rules .overlay-title",".class-select-back","#end-turn-btn",' +
        '"#overlay-settings .settings-label"];' +
      'var q=function(s){var el=document.querySelector(s);return el?el.textContent.trim():null;};' +
      'var before=SEL.map(q);' +
      'showSettings();' +
      'document.getElementById("language-toggle-btn").click();' +
      'var after=SEL.map(q);' +
      'var textMismatch=0;document.querySelectorAll("[data-i18n]").forEach(function(el){' +
        'var k=el.getAttribute("data-i18n");if(el.textContent!==I18N_TEXTS.en[k])textMismatch++;});' +
      'var htmlMismatch=0;document.querySelectorAll("[data-i18n-html]").forEach(function(el){' +
        'var k=el.getAttribute("data-i18n-html");if(el.innerHTML!==I18N_TEXTS.en[k])htmlMismatch++;});' +
      'var changed=0;after.forEach(function(v,i){if(v!==before[i])changed++;});' +
      'var cardPower=document.querySelector(".class-card-power");' +
      'return JSON.stringify({before:before,after:after,changed:changed,' +
        'textMismatch:textMismatch,textTotal:document.querySelectorAll("[data-i18n]").length,' +
        'htmlMismatch:htmlMismatch,htmlTotal:document.querySelectorAll("[data-i18n-html]").length,' +
        'lang:currentLang,htmlLang:document.documentElement.lang,' +
        'storage:localStorage.getItem(I18N_KEY),docTitle:document.title,' +
        'description:(document.querySelector("meta[name=description]")||{}).content,' +
        'heroPowerTitle:(document.getElementById("hero-power")||{}).title,' +
        'musicTitle:(document.getElementById("music-toggle")||{}).title,' +
        'cardPower:cardPower?cardPower.textContent.trim():null});' +
    '})()'));
  } catch (e) {
    ok('点击语言按钮切换到英文', false, e.message);
  }
  const i18nExpectedEn = ['Shadow Rift', 'Card Roguelike Adventure', 'Continue Adventure',
    'Choose Your Hero', 'Settings', 'How to Play', 'Back', 'End Turn', '🌐 Language'];
  if (i18nSwitch) {
    ok('点击语言按钮后立即切换为英文（currentLang=en）',
      i18nSwitch.lang === 'en' && i18nSwitch.after[0] === 'Shadow Rift',
      JSON.stringify({ lang: i18nSwitch.lang, first: i18nSwitch.after[0] }));
    ok('切换后 <html lang> 更新为 en',
      i18nSwitch.htmlLang === 'en', String(i18nSwitch.htmlLang));
    ok('切换后语言写入 localStorage（I18N_KEY=en）',
      i18nSwitch.storage === 'en', String(i18nSwitch.storage));
    ok('抽查 9 处静态文案全部变为英文（' + i18nSwitch.changed + ' 处发生变化）',
      i18nSwitch.changed >= 5 && JSON.stringify(i18nSwitch.after) === JSON.stringify(i18nExpectedEn),
      JSON.stringify(i18nSwitch.after));
    ok('文档标题 / meta description / title 属性同步英文',
      i18nSwitch.docTitle === 'Shadow Rift — Card Roguelike Adventure' &&
        /^Shadow Rift/.test(String(i18nSwitch.description)) &&
        i18nSwitch.heroPowerTitle === 'Hero Power' &&
        i18nSwitch.musicTitle === 'Background Music',
      JSON.stringify({ title: i18nSwitch.docTitle, desc: i18nSwitch.description,
        heroPower: i18nSwitch.heroPowerTitle, music: i18nSwitch.musicTitle }));
    ok('全部 data-i18n 节点文本 = en 词典（无遗漏 / 错位）',
      i18nSwitch.textMismatch === 0 && i18nSwitch.textTotal >= 100,
      i18nSwitch.textMismatch + ' 处不一致 / ' + i18nSwitch.textTotal);
    ok('data-i18n-html 节点（规则页 / 投降说明）HTML = en 词典',
      i18nSwitch.htmlMismatch === 0 && i18nSwitch.htmlTotal >= 2,
      i18nSwitch.htmlMismatch + ' 处不一致 / ' + i18nSwitch.htmlTotal);
    ok('职业选择卡片的 JS 动态文案经 t() 输出英文',
      /^Hero Power: .+ \(\d+ mana\)$/.test(String(i18nSwitch.cardPower)),
      String(i18nSwitch.cardPower));
  }

  // 17.6 持久化：模拟重新加载页面（重置页面内语言状态 → 从 localStorage 重新初始化）
  let i18nReload = null;
  try {
    i18nReload = JSON.parse(ev('(function(){' +
      'currentLang="zh";document.documentElement.lang="zh-CN";applyI18n();' +
      'var before=document.querySelector("#screen-menu .menu-title").textContent.trim();' +
      'loadLanguage();applyI18n();' +
      'return JSON.stringify({before:before,lang:currentLang,htmlLang:document.documentElement.lang,' +
        'menu:document.querySelector("#screen-menu .menu-title").textContent.trim(),' +
        'storage:localStorage.getItem(I18N_KEY)});' +
    '})()'));
  } catch (e) {
    ok('重新初始化后语言保持', false, e.message);
  }
  if (i18nReload) {
    ok('重新执行页面初始化（loadLanguage + applyI18n）后语言保持英文',
      i18nReload.before === '暗影裂境' && i18nReload.lang === 'en' &&
        i18nReload.menu === 'Shadow Rift' && i18nReload.htmlLang === 'en' &&
        i18nReload.storage === 'en',
      JSON.stringify(i18nReload));
  }

  // 17.6b 真实「重新加载页面」：新开一个 jsdom 实例，在页面脚本执行前把 localStorage 预设为 en，
  // 验证 i18n.js 顶层的 loadLanguage() + applyI18n() 真的生效（而不是只有手动调用 init 才生效）。
  let i18nReloadPage = null;
  try {
    const reloadDom = await JSDOM.fromURL(base + '/' + ENTRY, {
      runScripts: 'dangerously',
      resources: 'usable',
      pretendToBeVisual: true,
      beforeParse(window2) {
        try { window2.localStorage.setItem('shadow_rift_lang', 'en'); } catch (e) { /* ignore */ }
      },
    });
    await new Promise((r) => setTimeout(r, 1800));
    const reloadDoc = reloadDom.window.document;
    i18nReloadPage = {
      lang: reloadDom.window.eval('currentLang'),
      htmlLang: reloadDoc.documentElement.lang,
      menu: reloadDoc.querySelector('#screen-menu .menu-title').textContent.trim(),
      title: reloadDoc.title,
      storage: reloadDom.window.eval('localStorage.getItem(I18N_KEY)'),
    };
    try { reloadDom.window.close(); } catch (e) { /* ignore */ }
  } catch (e) {
    ok('真实重新加载页面后语言保持', false, e.message);
  }
  if (i18nReloadPage) {
    ok('真实重新加载页面（localStorage 预设 en）后按已保存语言初始化',
      i18nReloadPage.lang === 'en' && i18nReloadPage.htmlLang === 'en' &&
        i18nReloadPage.menu === 'Shadow Rift' && i18nReloadPage.storage === 'en',
      JSON.stringify(i18nReloadPage));
  }

  // 17.7 未知 key 兜底：当前语言 → zh → key 本身；非法语言不改变状态
  let i18nFallback = null;
  try {
    i18nFallback = JSON.parse(ev('(function(){' +
      'var r={};' +
      'try{r.missing=t("__no_such_key__");r.missingType=typeof r.missing;}catch(e){r.missingThrow=e.message;}' +
      'I18N_TEXTS.zh.__zh_only_probe__="zh-fallback";' +
      'try{r.zhFallback=t("__zh_only_probe__");}catch(e){r.zhFallbackThrow=e.message;}' +
      'delete I18N_TEXTS.zh.__zh_only_probe__;' +
      'r.invalidSet=setLanguage("de");r.langAfterInvalid=currentLang;' +
      'r.storageAfterInvalid=localStorage.getItem(I18N_KEY);' +
      'r.format=t("class_select.deck_info",5,9);' +
      'return JSON.stringify(r);' +
    '})()'));
  } catch (e) {
    ok('未知 key 兜底', false, e.message);
  }
  if (i18nFallback) {
    ok('未知 key 回退为 key 本身（不抛错、不显示 undefined）',
      i18nFallback.missing === '__no_such_key__' && i18nFallback.missingType === 'string' &&
        !i18nFallback.missingThrow,
      JSON.stringify({ missing: i18nFallback.missing, type: i18nFallback.missingType,
        thrown: i18nFallback.missingThrow }));
    ok('当前语言缺失时回退 zh 文案（第二层兜底）',
      i18nFallback.zhFallback === 'zh-fallback' && !i18nFallback.zhFallbackThrow,
      String(i18nFallback.zhFallbackThrow || i18nFallback.zhFallback));
    ok('非法语言代码被拒绝，且不改变当前语言 / localStorage',
      i18nFallback.invalidSet === false && i18nFallback.langAfterInvalid === 'en' &&
        i18nFallback.storageAfterInvalid === 'en',
      JSON.stringify({ result: i18nFallback.invalidSet, lang: i18nFallback.langAfterInvalid,
        storage: i18nFallback.storageAfterInvalid }));
    ok('t() 占位符 {0}/{1} 按参数替换',
      i18nFallback.format === 'Starting deck: 5 cards · Class pool: 9 cards',
      String(i18nFallback.format));
  }

  // 17.8 切回中文：再次点击同一个按钮，文本必须逐字恢复、<html lang> / 存储同步回滚
  let i18nBack = null;
  try {
    i18nBack = JSON.parse(ev('(function(){' +
      'document.getElementById("language-toggle-btn").click();' +
      'var SEL=["#screen-menu .menu-title","#screen-menu .menu-subtitle","#menu-continue-btn",' +
        '"#screen-class-select .class-select-title","#overlay-settings .overlay-title",' +
        '"#overlay-rules .overlay-title",".class-select-back","#end-turn-btn",' +
        '"#overlay-settings .settings-label"];' +
      'var texts=SEL.map(function(s){var el=document.querySelector(s);return el?el.textContent.trim():null;});' +
      'var mismatch=0;document.querySelectorAll("[data-i18n]").forEach(function(el){' +
        'var k=el.getAttribute("data-i18n");if(el.textContent!==I18N_TEXTS.zh[k])mismatch++;});' +
      'return JSON.stringify({lang:currentLang,htmlLang:document.documentElement.lang,' +
        'storage:localStorage.getItem(I18N_KEY),texts:texts,mismatch:mismatch});' +
    '})()'));
  } catch (e) {
    ok('再次点击切回中文', false, e.message);
  }
  if (i18nBack && i18nSwitch) {
    ok('再次点击语言按钮切回中文，<html lang> / 存储同步回滚',
      i18nBack.lang === 'zh' && i18nBack.htmlLang === 'zh-CN' && i18nBack.storage === 'zh',
      JSON.stringify({ lang: i18nBack.lang, htmlLang: i18nBack.htmlLang, storage: i18nBack.storage }));
    ok('切回中文后全部 data-i18n 文本恢复为 zh 词典（无残留英文）',
      i18nBack.mismatch === 0 &&
        JSON.stringify(i18nBack.texts) === JSON.stringify(i18nSwitch.before) &&
        !i18nBack.texts.some((v) => /Shadow Rift|Settings|How to Play|Back$|End Turn/.test(String(v))),
      JSON.stringify({ mismatch: i18nBack.mismatch, texts: i18nBack.texts }));
  }

  // 清理：语言回到默认态（不把 I18N_KEY 留在 localStorage，避免影响同进程后续断言）
  ev('(function(){ if (typeof closeSettings === "function") closeSettings(); localStorage.removeItem(I18N_KEY); })()');

  // ---------- 18. 角色等级 / 升级三选一（成长祝福） ----------
  section('18. 角色等级 / 升级三选一（成长祝福）');

  // 第24轮新增「经验 → 等级 → 三选一成长祝福」的局内成长线。这里钉住：
  // 初始态、阈值单调、升级浮层与选项去重、每条祝福的真实效果、持久祝福的战斗消费点、
  // 存档往返（含未选升级）、等级成就、叠加上限过滤、动画开关根节点 class、音乐交叉淡化接口。
  try {
    ev('startNewRun(); selectClass("mage");');
    await sleep(120);
    const lv0 = JSON.parse(ev('JSON.stringify({level:G.level,xp:G.xp,perks:G.perks,pending:G.pendingPerks})'));
    ok('新局从 1 级 / 0 经验 / 无成长祝福开始',
      lv0.level === 1 && lv0.xp === 0 && Object.keys(lv0.perks || {}).length === 0 && lv0.pending === 0,
      JSON.stringify(lv0));
  } catch (e) {
    ok('升级系统初始态', false, e.message);
  }

  ok('升级所需经验随等级单调递增且大于 0',
    ev('(function(){return levelXpNeed(1)>0&&levelXpNeed(1)<levelXpNeed(2)&&levelXpNeed(2)<levelXpNeed(5);})()') === true,
    ev('JSON.stringify([levelXpNeed(1),levelXpNeed(2),levelXpNeed(5)])'));

  // 18.1 达到阈值 → 升级、基础生命成长、浮层与 3 个不重复选项
  let lvUp = null;
  try {
    const hpBefore = ev('G.player.maxHp');
    const need = ev('levelXpNeed(G.level)');
    ev('gainXp(' + need + ')');
    lvUp = JSON.parse(ev('JSON.stringify({' +
      'level:G.level,xp:G.xp,maxHp:G.player.maxHp,pending:G.pendingPerks,' +
      'active:document.getElementById("overlay-levelup").classList.contains("active"),' +
      'choices:document.querySelectorAll("#levelup-perks .perk-card").length,' +
      'ids:[].map.call(document.querySelectorAll("#levelup-perks .perk-card"),' +
        'function(el){return el.getAttribute("data-perk-id");})})'));
    ok('经验达到阈值后等级提升且经验清零',
      lvUp.level === 2 && lvUp.xp === 0 && lvUp.pending === 1,
      JSON.stringify(lvUp));
    ok('升级给基础生命成长（每级 +2 最大生命）', lvUp.maxHp === hpBefore + 2,
      hpBefore + ' -> ' + lvUp.maxHp);
    ok('升级浮层打开并渲染 3 个祝福选项', lvUp.active === true && lvUp.choices === 3,
      'active=' + lvUp.active + ' choices=' + lvUp.choices);
    ok('3 个祝福选项 id 互不重复', Array.isArray(lvUp.ids) && new Set(lvUp.ids).size === lvUp.ids.length,
      (lvUp.ids || []).join(','));
  } catch (e) {
    ok('升级浮层与选项', false, e.message);
  }

  // 18.2 真实点击选择第一个祝福：浮层关闭、待选清零、至少一项状态变化
  try {
    const snap = () => JSON.parse(ev('JSON.stringify({' +
      'gold:G.gold,hp:G.player.hp,maxHp:G.player.maxHp,deck:G.player.deck.length,' +
      'perks:JSON.stringify(G.perks),' +
      'upgraded:G.player.deck.filter(function(c){return !!c.upgraded}).length,' +
      'relics:G.relics.length})'));
    // 压血到一半，保证「回复类」祝福也能产生可观察变化（满血时回血是恒等变换）
    ev('G.player.hp = Math.max(1, Math.floor(G.player.maxHp * 0.5));');
    const before = snap();
    const perkCards = [...d.querySelectorAll('#levelup-perks .perk-card')];
    if (perkCards.length > 0) perkCards[0].click();
    const after = snap();
    ok('点击祝福后浮层关闭且待选升级清零',
      ev('document.getElementById("overlay-levelup").classList.contains("active")') === false &&
        ev('G.pendingPerks') === 0,
      'pending=' + ev('G.pendingPerks'));
    ok('点击祝福后至少一项状态真实变化（不是空选）',
      JSON.stringify(before) !== JSON.stringify(after),
      JSON.stringify(before) + ' -> ' + JSON.stringify(after));
  } catch (e) {
    ok('点击祝福生效', false, e.message);
  }

  // 18.3 每条祝福的结算效果（直接调用 applyLevelPerk，避免依赖随机抽到哪一张）
  let perkFx = null;
  try {
    perkFx = JSON.parse(ev('(function(){' +
      'var r={};' +
      'var g0=G.gold;applyLevelPerk("loot");r.gold=G.gold-g0;' +
      'var m0=G.player.maxHp;G.player.hp=Math.max(1,Math.floor(G.player.maxHp/2));' +
        'applyLevelPerk("vitality");r.maxHp=G.player.maxHp-m0;' +
      'var d0=G.player.deck.length;applyLevelPerk("supply");r.deck=G.player.deck.length-d0;' +
      'var u0=G.player.deck.filter(function(c){return !!c.upgraded}).length;' +
        'applyLevelPerk("forge");r.upgraded=G.player.deck.filter(function(c){return !!c.upgraded}).length-u0;' +
      'var a0=perkStacks("perk_armor");applyLevelPerk("iron_will");applyLevelPerk("iron_will");' +
        'r.armorStacks=perkStacks("perk_armor")-a0;' +
      'var rl0=G.relics.length;applyLevelPerk("relic_gift");r.relics=G.relics.length-rl0;' +
      'return JSON.stringify(r);' +
    '})()'));
    ok('祝福「战利品」立即获得 45 金币', perkFx.gold === 45, String(perkFx.gold));
    ok('祝福「生命涌流」最大生命 +8', perkFx.maxHp === 8, String(perkFx.maxHp));
    ok('祝福「战术补给」加入 1 张卡牌', perkFx.deck === 1, String(perkFx.deck));
    ok('祝福「锻造大师」升级 1 张卡牌', perkFx.upgraded === 1, String(perkFx.upgraded));
    ok('祝福「钢铁意志」可叠加（2 层）', perkFx.armorStacks === 2, String(perkFx.armorStacks));
    ok('祝福「遗物馈赠」获得 1 件遗物', perkFx.relics === 1, String(perkFx.relics));
  } catch (e) {
    ok('祝福结算效果', false, e.message);
  }

  // 18.4 持久祝福在战斗开始时的真实消费点
  let combatPerks = null;
  try {
    ev('G.perks = {perk_armor:2, perk_draw:1, perk_mana:1, perk_spell:1, perk_strength:1};' +
      'G.relics = []; G.player.armor = 0; G.player.maxHp = 100; G.player.hp = 100;');
    ev('startBattle("normal")');
    await sleep(250);
    combatPerks = JSON.parse(ev('JSON.stringify({' +
      'armor:G.player.armor, mana:G.player.maxMana, sp:G.player.spellPower,' +
      'hand:G.player.hand.length, baseDraw:NumericConfig.START_DRAW,' +
      'wispAtk:createMinion(getCardData("wisp"), true).currentAttack,' +
      'wispBase:getCardData("wisp").attack})'));
    ok('钢铁意志 2 层：战斗开始 +8 护甲', combatPerks.armor === 8, String(combatPerks.armor));
    // 首回合最大法力 = 基础 1 + 祝福 1（startPlayerTurn 的常规成长各回合只结算一次）
    ok('魔力涌动：第 1 回合 +1 法力', combatPerks.mana === 2, String(combatPerks.mana));
    // 起手 = START_DRAW + 祝福 1 + 玩家回合开始时的常规抽 1
    ok('洞察先机：起手手牌 +1', combatPerks.hand === combatPerks.baseDraw + 2,
      JSON.stringify(combatPerks));
    ok('奥术专注：法术强度 +1', combatPerks.sp === 1, String(combatPerks.sp));
    ok('战争号角：召唤的随从 +1 攻击', combatPerks.wispAtk === combatPerks.wispBase + 1,
      JSON.stringify(combatPerks));
  } catch (e) {
    ok('持久祝福战斗消费点', false, e.message);
  }

  // 18.5 战斗胜利是经验入口（onBattleWon 真实调用）
  let winXp = null;
  try {
    ev('G.level = 1; G.xp = 0; G.pendingPerks = 0; G.perks = {};' +
      'G.battle.ended = false; onBattleWon();');
    await sleep(950); // 等胜利后的奖励界面定时器走完，避免污染后续断言
    winXp = JSON.parse(ev('JSON.stringify({xp:G.xp,level:G.level})'));
    const expected = 14 + Math.min(20, (ev('G.act') || 0) * 2);
    ok('战斗胜利发放经验（普通战斗 14 + 幕数加成）', winXp.xp === expected,
      '期望 ' + expected + '，实际 ' + winXp.xp);
    ev('hideOverlay("overlay-reward"); G.battle.ended = true;');
  } catch (e) {
    ok('战斗胜利发放经验', false, e.message);
  }

  // 18.6 存档往返：等级 / 经验 / 祝福 / 未选升级都不能丢
  let lvSave = null;
  try {
    ev('G.level = 4; G.xp = 7; G.perks = {perk_armor:2, perk_draw:1}; G.pendingPerks = 1;' +
      'G.player.hp = 50; G.player.maxHp = 80; saveGame();');
    ev('continueRun();');
    lvSave = JSON.parse(ev('JSON.stringify({' +
      'level:G.level,xp:G.xp,perks:G.perks,pending:G.pendingPerks,' +
      'active:document.getElementById("overlay-levelup").classList.contains("active"),' +
      'choices:document.querySelectorAll("#levelup-perks .perk-card").length})'));
    ok('saveGame → continueRun 保持等级 / 经验 / 成长祝福',
      lvSave.level === 4 && lvSave.xp === 7 &&
        lvSave.perks.perk_armor === 2 && lvSave.perks.perk_draw === 1,
      JSON.stringify(lvSave));
    ok('读档后未选择的升级重新弹出三选一（不静默丢失一次成长）',
      lvSave.pending === 1 && lvSave.active === true && lvSave.choices > 0,
      JSON.stringify(lvSave));
    ev('if (G.pendingPerks > 0) chooseLevelUpPerk(0); G.pendingPerks = 0; hideOverlay("overlay-levelup");');
    ok('读档后挂起的升级可以正常选掉', ev('G.pendingPerks') === 0);
  } catch (e) {
    ok('升级进度存档往返', false, e.message);
  }

  // 18.7 等级成就
  try {
    ev('localStorage.removeItem(ACHIEVEMENT_KEY); _achCache = null; _achCacheRaw = null;');
    ev('G.level = 5; checkAchievements();');
    const ach5 = ev('isAchievementUnlocked("level_5")');
    ev('G.level = 10; checkAchievements();');
    const ach10 = ev('isAchievementUnlocked("level_10")');
    ok('等级 5 / 10 分别解锁「成长之路」「传奇英雄」成就', ach5 === true && ach10 === true,
      String(ach5) + '/' + String(ach10));
  } catch (e) {
    ok('等级成就', false, e.message);
  }

  // 18.8 达到叠加上限的持久祝福不再出现在选项里
  ok('达到叠加上限的持久祝福不再出现在三选一',
    ev('(function(){' +
      'G.perks = {perk_armor:5, perk_draw:3, perk_mana:3, perk_strength:4, perk_spell:4, ' +
        'perk_regen:4, perk_fortune:4};' +
      'var picks = rollPerkChoices(3, 10);' +
      'return picks.every(function(p){return !(p.effect && perkStacks(p.effect) >= (p.maxStacks || 99));});' +
    '})()') === true);

  // 18.9 「战斗动画」开关 → 根节点 class（关闭后 CSS 装饰动画完全不启动）
  try {
    ev('SETTINGS.animations = true; applyAnimationSetting();');
    const animOn = ev('document.documentElement.classList.contains("animations-off")');
    ev('SETTINGS.animations = false; applyAnimationSetting();');
    const animOff = ev('document.documentElement.classList.contains("animations-off")');
    ev('SETTINGS.animations = true; applyAnimationSetting();');
    ok('「战斗动画」开关同步到根节点 class', animOn === false && animOff === true,
      String(animOn) + '/' + String(animOff));
  } catch (e) {
    ok('动画开关根节点 class', false, e.message);
  }

  // 18.10 音乐：交叉淡化接口 + 合成兜底循环可精确停止 + 新音效分支
  const metaJsSource = fs.readFileSync(path.join(ROOT, 'js', 'meta.js'), 'utf8');
  ok('音乐切曲为交叉淡化（旧曲淡出 + 新曲淡入）',
    /function fadeOutBgm\(/.test(metaJsSource) &&
      /linearRampToValueAtTime\(BGM_VOLUME/.test(metaJsSource) &&
      /BGM_FADE_IN_SEC/.test(metaJsSource),
    '缺少 fadeOutBgm 或淡入斜坡');
  ok('合成兜底音乐的循环可被精确停止（legacyPlaying / legacyTimer）',
    /legacyTimer = setTimeout\(scheduleLoop/.test(metaJsSource) &&
      /function stopLegacyMusic\(/.test(metaJsSource));
  ok('新增升级 / 祝福音效分支',
    /case 'levelup':/.test(metaJsSource) && /case 'perk':/.test(metaJsSource));
  ok('停止合成兜底音乐后循环状态被清空',
    ev('(function(){legacyPlaying = true; stopLegacyMusic();' +
      'return legacyPlaying === false && legacyTimer === null;})()') === true);

  // 清理：关掉本轮打开的浮层，避免影响最终「无未捕获错误」判定
  ev('document.querySelectorAll(".overlay.active").forEach(function(o){o.classList.remove("active");});');

  // ---------- 19. 体验优化（Toast / 确认弹窗 / 键盘可达性 / 存档摘要） ----------
  section('19. 体验优化（操作反馈 / 确认弹窗 / 键盘 / 存档摘要）');

  // 第25轮体验层：把「点了没反应」的静默失败变成非阻塞 Toast；原生 confirm/alert 换成
  // 页内确认弹窗；升级 / 奖励支持数字键；菜单显示存档摘要；地图可保存退出；结算可再来一局。
  const dispatchKey = (key) => d.dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true }));
  const clearToasts = () => ev('(function(){var l=document.getElementById("toast-layer");if(l)l.replaceChildren();})()');
  const toastText = () => ev('(function(){var l=document.getElementById("toast-layer");return l?l.textContent:"";})()');

  // 19.1 Toast：渲染 / 去重 / 数量上限 / 自动消失
  try {
    clearToasts();
    ev('showToast("测试提示 A")');
    const one = ev('document.querySelectorAll("#toast-layer .toast").length');
    ev('showToast("测试提示 A")'); // 900ms 内相同文本 → 去重
    const deduped = ev('document.querySelectorAll("#toast-layer .toast").length');
    ev('showToast("错误提示", "error")');
    const errClass = ev('!!document.querySelector("#toast-layer .toast-error")');
    for (let i = 0; i < 5; i++) ev('showToast("批量提示 ' + i + '")');
    const capped = ev('document.querySelectorAll("#toast-layer .toast").length');
    ok('Toast 能渲染且 900ms 内相同文本自动去重', one === 1 && deduped === 1, one + '/' + deduped);
    ok('Toast 支持 error 样式', errClass === true, String(errClass));
    ok('Toast 同时最多 3 条（连续误点不刷屏）', capped <= 3, String(capped));
  } catch (e) {
    ok('Toast 基础能力', false, e.message);
  }

  try {
    clearToasts();
    ev('showToast("自动消失测试")');
    await sleep(2800);
    ok('Toast 会自动消失（不残留 DOM）',
      ev('document.querySelectorAll("#toast-layer .toast").length') === 0,
      String(ev('document.querySelectorAll("#toast-layer .toast").length')));
  } catch (e) {
    ok('Toast 自动消失', false, e.message);
  }

  // 19.2 操作反馈接入真实路径：法力不足 / 非玩家回合
  try {
    clearToasts();
    ev('startNewRun(); selectClass("mage");');
    await sleep(120);
    ev('applyStartingBonus(STARTING_BONUSES[0].id)');
    await sleep(120);
    ev('startBattle("normal")');
    await sleep(250);
    ev('G.player.mana = 0; G.player.hand = [Object.assign({}, getCardData("wisp"), {uid: uid()})];');
    ev('playCard(G.player.hand[0], 0)');
    ok('法力不足时点击卡牌会说明原因', /法力不足/.test(toastText()), toastText());
    ok('法力不足时卡牌仍在手上且法力不变',
      ev('G.player.hand.length') === 1 && ev('G.player.mana') === 0,
      ev('G.player.hand.length') + '/' + ev('G.player.mana'));
    clearToasts();
    ev('G.battle.isPlayerTurn = false; playCard(G.player.hand[0], 0); G.battle.isPlayerTurn = true;');
    ok('非玩家回合操作给出提示', /不是你的回合/.test(toastText()), toastText());
  } catch (e) {
    ok('操作反馈接入真实路径', false, e.message);
  }

  // 19.3 点击无法攻击的随从 → 说明原因（冻结 / 刚上场 / 已攻击过）
  try {
    clearToasts();
    ev('(function(){' +
      'G.player.minions = [];' +
      'var m = createMinion(getCardData("wisp"), true);' +
      'm.turnPlayed = -1; m.attacksLeft = 0; m.canAttack = false;' +
      'G.player.minions.push(m);' +
      'renderBattle(true);' +
    '})()');
    const minionNode = d.querySelector('#player-minions .minion');
    if (minionNode) minionNode.click();
    const txt = toastText();
    ok('点击无法攻击的随从会说明原因',
      /攻击/.test(txt) || /上场/.test(txt) || /冻结/.test(txt), String(txt));
  } catch (e) {
    ok('无法攻击随从反馈', false, e.message);
  }

  // 19.4 确认弹窗：替代原生 confirm/alert；取消不清档，确认才清档并给 Toast
  try {
    clearToasts();
    ev('localStorage.setItem(META_KEY, JSON.stringify({shards: 42, upgrades: {}}));' +
      '_metaCache = null; _metaCacheRaw = null; showSettings(); resetMetaProgress();');
    const opened = ev('document.getElementById("overlay-confirm").classList.contains("active")');
    const notClearedYet = ev('localStorage.getItem(META_KEY) !== null');
    ok('重置进度先弹确认弹窗、未立即清档', opened === true && notClearedYet === true,
      String(opened) + '/' + String(notClearedYet));
    ev('document.getElementById("overlay-confirm").querySelector(".overlay-btn").click();');
    ok('取消确认不会清档',
      ev('!document.getElementById("overlay-confirm").classList.contains("active")') === true &&
        ev('localStorage.getItem(META_KEY) !== null') === true);
    ev('resetMetaProgress(); document.getElementById("confirm-yes-btn").click();');
    ok('确认后清空局外进度并给出成功提示',
      ev('localStorage.getItem(META_KEY)') === null && /重置/.test(toastText()),
      String(ev('localStorage.getItem(META_KEY)')) + ' / ' + toastText());
    ev('closeSettings();');
  } catch (e) {
    ok('确认弹窗流程', false, e.message);
  }

  // 19.5 菜单存档摘要 + 地图「保存退出」
  try {
    ev('saveGame(); updateMainMenu();');
    const summary = ev('(document.getElementById("menu-save-summary")||{}).textContent||""');
    const visible = ev('(document.getElementById("menu-save-summary")||{}).style.display !== "none"');
    ok('菜单「继续冒险」显示存档摘要（职业 / 幕 / 等级 / 生命 / 金币）',
      visible === true && /Lv\./.test(summary) && /❤️/.test(summary) && /💰/.test(summary),
      String(summary));
    ev('showScreen("map"); saveAndExitToMenu();');
    ok('地图「保存退出」回到主菜单且存档仍在',
      ev('document.getElementById("screen-menu").classList.contains("active")') === true &&
        ev('hasSave()') === true);
  } catch (e) {
    ok('存档摘要与保存退出', false, e.message);
  }

  // 19.6 结算页「再来一局」
  try {
    ev('showOverlay("overlay-gameover"); restartRun();');
    ok('结算页「再来一局」关闭结算并回到职业选择',
      ev('!document.getElementById("overlay-gameover").classList.contains("active")') === true &&
        ev('document.getElementById("screen-class-select").classList.contains("active")') === true);
  } catch (e) {
    ok('再来一局', false, e.message);
  }

  // 19.7 键盘可达性：升级数字键、奖励数字键、Esc 行为
  try {
    ev('selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id);');
    await sleep(150);
    ev('G.level = 1; G.xp = levelXpNeed(1) - 1; G.pendingPerks = 0; gainXp(2);');
    const lvActive = ev('document.getElementById("overlay-levelup").classList.contains("active")');
    dispatchKey('1');
    ok('升级三选一支持数字键 1/2/3',
      lvActive === true && ev('G.pendingPerks') === 0 &&
        ev('!document.getElementById("overlay-levelup").classList.contains("active")') === true,
      'active=' + String(lvActive) + ' pending=' + String(ev('G.pendingPerks')));
  } catch (e) {
    ok('升级数字键', false, e.message);
  }

  try {
    ev('G.pendingPerks = 0; gainXp(levelXpNeed(G.level) + 1);');
    dispatchKey('Escape');
    const stillOpen = ev('document.getElementById("overlay-levelup").classList.contains("active")');
    ev('chooseLevelUpPerk(0);');
    ok('Esc 不会关闭必选的升级浮层（防软锁）', stillOpen === true, String(stillOpen));
  } catch (e) {
    ok('升级浮层 Esc 防软锁', false, e.message);
  }

  try {
    ev('showSettings();');
    dispatchKey('Escape');
    ok('Esc 可关闭设置面板',
      ev('!document.getElementById("overlay-settings").classList.contains("active")') === true);
  } catch (e) {
    ok('Esc 关闭设置', false, e.message);
  }

  try {
    ev('(function(){' +
      'var c = document.getElementById("reward-cards"); c.replaceChildren();' +
      'window.__kbPick = -1;' +
      'for (var i = 0; i < 3; i++) { (function(n) {' +
        'var el = document.createElement("div"); el.className = "reward-type-card";' +
        'el.onclick = function(){ window.__kbPick = n; }; c.appendChild(el);' +
      '})(i); }' +
      'showOverlay("overlay-reward");' +
    '})()');
    dispatchKey('2');
    ok('奖励三选一支持数字键选择', ev('window.__kbPick') === 1, String(ev('window.__kbPick')));
    ev('hideOverlay("overlay-reward"); document.getElementById("reward-cards").replaceChildren();');
  } catch (e) {
    ok('奖励数字键', false, e.message);
  }

  // 19.9 「自动战斗日志」开关真实生效（此前该设置只落盘、没有任何消费点）
  try {
    ev('SETTINGS.autolog = false; saveSettings();');
    ev('startBattle("normal")');
    await sleep(220);
    const offClosed = ev('document.getElementById("battle-log").classList.contains("closed")');
    const offText = ev('document.getElementById("log-toggle-text").textContent');
    ev('toggleBattleLog();');
    const manualOpen = ev('!document.getElementById("battle-log").classList.contains("closed")');
    const openText = ev('document.getElementById("log-toggle-text").textContent');
    ev('SETTINGS.autolog = true; saveSettings();');
    ev('startBattle("normal")');
    await sleep(220);
    const onOpen = ev('!document.getElementById("battle-log").classList.contains("closed")');
    ok('「自动战斗日志」关闭时战斗日志默认折叠', offClosed === true, String(offClosed));
    ok('日志按钮文案随展开状态切换（走 i18n key）',
      offText === ev('t("battle.log_show")') && openText === ev('t("battle.log_toggle")'),
      offText + ' / ' + openText);
    ok('战斗中点日志按钮可临时展开', manualOpen === true, String(manualOpen));
    ok('「自动战斗日志」开启后新战斗自动展开', onOpen === true, String(onOpen));
    // 恢复默认设置，避免影响后续断言
    ev('SETTINGS.autolog = false; saveSettings(); applyBattleLogSetting();');
  } catch (e) {
    ok('自动战斗日志开关', false, e.message);
  }

  // 19.10 所有模板 onclick 都指向真实存在的函数（防「死按钮」回潮）
  try {
    const deadHandlers = JSON.parse(ev('(function(){' +
      'var missing = [];' +
      'document.querySelectorAll("[onclick]").forEach(function(el){' +
        'var code = el.getAttribute("onclick") || "";' +
        'var m = code.match(/^\\s*([A-Za-z_$][\\w$]*)\\s*\\(/);' +
        'if (!m) return;' +
        'if (typeof window[m[1]] !== "function") missing.push(m[1]);' +
      '});' +
      'return JSON.stringify(missing);' +
    '})()'));
    ok('模板中所有 onclick 都绑定到已存在的函数（无死按钮）',
      deadHandlers.length === 0, deadHandlers.slice(0, 8).join(','));
  } catch (e) {
    ok('onclick 死按钮扫描', false, e.message);
  }

  // 19.11 静态回归：业务代码不应再出现原生 alert / confirm（统一走页内确认弹窗）
  const jsSourcesForNativeDialog = fs.readdirSync(path.join(ROOT, 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')  // 去块注释
    .replace(/\/\/[^\n]*/g, '');       // 去行注释
  ok('业务代码不再使用原生 alert / confirm（统一走页内确认弹窗与 Toast）',
    !/(^|[^A-Za-z0-9_.$])alert\s*\(/m.test(jsSourcesForNativeDialog) &&
      !/(^|[^A-Za-z0-9_.$])confirm\s*\(/m.test(jsSourcesForNativeDialog));

  // ---------- 20. 文档结构完整性（屏幕容器归属） ----------
  section('20. HTML 结构完整性（屏幕容器归属 / 标签平衡）');

  // 20.1 模板源码标签必须成对闭合。
  // jsdom 会自动修复结构错误，所以「多一个 </div>」在加载层完全测不出来，
  // 只能直接对模板源码做栈式配对。第 26 轮的真实缺陷就是屏幕容器被提前闭合。
  const templateSource = fs.readFileSync(path.join(ROOT, 'index.template.html'), 'utf8');
  const tagErrors = checkHtmlTagBalance(templateSource);
  ok('index.template.html 标签开闭平衡', tagErrors.length === 0, tagErrors.slice(0, 5).join(' | '));

  // 20.2 所有屏幕都必须是 #game 的直接子元素（屏幕被提前闭合时，内容会漏到外面）
  const gameEl = d.getElementById('game');
  const screenEls = [...d.querySelectorAll('.screen')];
  ok('存在 7 个游戏屏幕（菜单 / 冒险总览 / 选职业 / 伙伴 / 构筑 / 地图 / 战斗）', screenEls.length === 7, String(screenEls.length));
  ok('所有 .screen 都是 #game 的直接子元素',
    screenEls.every((s) => s.parentElement === gameEl),
    screenEls.filter((s) => s.parentElement !== gameEl).map((s) => s.id).join(','));
  // 漏到屏幕外的典型节点（第 26 轮的真实缺陷：职业卡牌在菜单页也可见）
  const strayNodes = d.querySelectorAll('#game > .class-cards, #game > .class-select-hint, #game > .class-select-back, #game > .menu-title, #game > .menu-btn');
  ok('没有屏幕内容漏到 #game 直属层级（职业卡牌 / 提示 / 返回按钮）', strayNodes.length === 0,
    [...strayNodes].map((n) => n.id || n.className).join(','));

  // 20.3 职业选择屏幕内部结构完整，且提示 / 卡牌位于难度与挑战选项之后
  const classSelectEl = d.getElementById('screen-class-select');
  const requiredInClassSelect = ['.class-select-title', '.class-select-subtitle', '.class-select-hint', '#class-cards-container', '.class-select-back', '.difficulty-select'];
  const missingInClassSelect = requiredInClassSelect.filter((sel) => !classSelectEl || !classSelectEl.querySelector(sel));
  ok('职业选择屏幕包含标题 / 提示 / 卡牌容器 / 返回按钮', missingInClassSelect.length === 0, missingInClassSelect.join(','));
  const hintEl = d.querySelector('#screen-class-select .class-select-hint');
  const cardsEl = d.getElementById('class-cards-container');
  const difficultyEls = d.querySelectorAll('#screen-class-select .difficulty-select');
  const lastDifficultyEl = difficultyEls[difficultyEls.length - 1];
  ok('提示文字排在难度 / 挑战选项之后（DOM 顺序）',
    !!(hintEl && lastDifficultyEl && (lastDifficultyEl.compareDocumentPosition(hintEl) & w.Node.DOCUMENT_POSITION_FOLLOWING)));
  ok('职业卡牌容器排在提示文字之后（DOM 顺序）',
    !!(cardsEl && hintEl && (hintEl.compareDocumentPosition(cardsEl) & w.Node.DOCUMENT_POSITION_FOLLOWING)));

  // 20.4 主菜单按钮与浮层都归属 #game
  const menuEl = d.getElementById('screen-menu');
  const menuButtons = menuEl ? menuEl.querySelectorAll('.menu-btn').length : 0;
  ok('主菜单按钮都在 #screen-menu 内', menuButtons >= 8, String(menuButtons));
  const overlays = [...d.querySelectorAll('.overlay')];
  ok('所有浮层都在 #game 内', overlays.length > 0 && overlays.every((o) => gameEl && gameEl.contains(o)),
    overlays.filter((o) => !gameEl || !gameEl.contains(o)).map((o) => o.id).join(','));

  // 20.5 同一时间只有一个屏幕处于 active；菜单与职业选择互斥
  ev('showScreen("class-select")');
  ok('切换屏幕后只有 1 个 .screen.active', d.querySelectorAll('.screen.active').length === 1,
    d.querySelectorAll('.screen.active').length + ' 个');
  ok('进入职业选择时主菜单不再 active', !d.getElementById('screen-menu').classList.contains('active'));
  ev('showScreen("menu")');
  ok('返回主菜单后职业选择不再 active', !d.getElementById('screen-class-select').classList.contains('active'));

  // 20.6 全文档 id 唯一（重复 id 会让 getElementById / querySelector 静默取错节点）
  const duplicateIds = (() => {
    const seen = new Set(); const dup = new Set();
    d.querySelectorAll('[id]').forEach((el) => { if (seen.has(el.id)) dup.add(el.id); seen.add(el.id); });
    return [...dup];
  })();
  ok('文档内 id 唯一', duplicateIds.length === 0, duplicateIds.join(','));

  // ---------- 21. 冒险模式 2.0：五翼 / Boss 入场 / 翼间推进 ----------
  section('21. 冒险模式 2.0（五翼 / Boss 入场 / 翼间推进）');

  // 21.1 冒险总览（Hub）
  ev('clearSave(); showAdventureHub();');
  ok('冒险总览屏幕被激活', d.getElementById('screen-adventure').classList.contains('active'));
  const wingCards = [...d.querySelectorAll('#adv-wings .adv-wing-card')];
  ok('总览渲染 5 个翼', wingCards.length === 5, String(wingCards.length));
  ok('每个翼展示 3 个 Boss', wingCards.length === 5 &&
    wingCards.every((c) => c.querySelectorAll('.adv-wing-boss').length === 3));
  ok('总览进度文案包含五翼', /\/ 5 翼/.test(d.getElementById('adv-hub-progress').textContent || ''),
    d.getElementById('adv-hub-progress').textContent);

  // 21.2 开始远征 → 选职业 → 第一翼地图（Boss 在生成地图时定档）
  ev('startAdventure();');
  ok('开始远征进入选职业', d.getElementById('screen-class-select').classList.contains('active'));
  ev('selectClass("mage");');
  ev('applyStartingBonus(STARTING_BONUSES[0].id);');
  ok('开局进入地图屏幕', d.getElementById('screen-map').classList.contains('active'));
  const mapBoss = ev('G.map.bossId');
  ok('地图生成时定下合法 Boss', typeof mapBoss === 'string' && ev('!!bossById(G.map.bossId)'), String(mapBoss));
  const bossNodeInfo = ev('(function(){var row=G.map.rows[G.map.rows.length-1];var n=row[0];var b=bossForNode(n)||{};' +
    'return {type:n.type,id:n.bossId||"",name:b.name||"",hp:b.hp||0};})()');
  ok('Boss 节点类型为 boss 且携带定档 id', bossNodeInfo.type === 'boss' && bossNodeInfo.id === mapBoss,
    JSON.stringify(bossNodeInfo));
  const bossNodeLabel = d.querySelector('.map-node.boss .map-node-label');
  ok('地图上的 Boss 节点显示 Boss 名字', !!bossNodeLabel && bossNodeLabel.textContent === bossNodeInfo.name,
    bossNodeLabel ? bossNodeLabel.textContent : 'missing');

  // 21.3 Boss 入场演出（先看情报再决定开战）
  ev('openBossIntro(G.map.rows[G.map.rows.length-1][0]);');
  ok('Boss 入场浮层打开', d.getElementById('overlay-boss-intro').classList.contains('active'));
  ok('入场浮层显示 Boss 名称', d.getElementById('boss-intro-name').textContent === bossNodeInfo.name,
    d.getElementById('boss-intro-name').textContent);
  ok('入场浮层显示英雄技能', (d.getElementById('boss-intro-power-name').textContent || '').indexOf('💠') >= 0);
  ok('入场浮层显示机制情报', (d.getElementById('boss-intro-intel').textContent || '').length > 0);
  ev('cancelBossIntro();');
  ok('暂避后浮层关闭且未开战',
    !d.getElementById('overlay-boss-intro').classList.contains('active') && ev('!G.enemy'));

  // 21.4 击败 Boss → 翼间结算 → 补给三选一 → 进入第二翼
  ev('G.currentNode = G.map.rows[G.map.rows.length-1][0]; completeNode();');
  ok('击败 Boss 后打开翼间结算', d.getElementById('overlay-wing-clear').classList.contains('active'));
  ok('翼间结算显示翼名', (d.getElementById('wing-clear-title').textContent || '').includes('幽暗密林'),
    d.getElementById('wing-clear-title').textContent);
  const goldBefore = ev('G.gold');
  ev('chooseWingReward("gold");');
  ok('翼间补给生效（金币 +40）', ev('G.gold') === goldBefore + 40, String(ev('G.gold')));
  ok('选择补给后进入第二翼', ev('G.act') === 1, String(ev('G.act')));
  ok('第二翼地图行数来自翼数据', ev('G.map.rows.length') === ev('WINGS[1].rows'),
    ev('G.map.rows.length') + '/' + ev('WINGS[1].rows'));
  ok('第二翼地图主题切换', ev('document.getElementById("game").classList.contains(WINGS[1].theme)') === true);
  ok('翼通关写入局外图鉴', ev('((getMetaProgress().wingClears||{}).forest||0) >= 1'));
  ok('Boss 击杀写入局外图鉴', ev('Object.keys(getMetaProgress().bossKills||{}).length >= 1'));

  // 21.5 Boss 阶段 / 英雄技能的数据契约（运行时抽样，防止数据写了引擎不认）
  ok('Boss 英雄技能数据可被运行时读取',
    ev('(function(){var b=BOSSES[0];return !!(b.heroPower&&b.heroPower.skill&&b.heroPower.every&&b.phases&&b.phases.length);})()'));
  ok('Boss 选择走统一随机源（不出现 Math.random）',
    !/Math\.random/.test(fs.readFileSync(path.join(ROOT, 'js', 'adventure.js'), 'utf8')));

  // ---------- 22. 冒险模式 2.0 M2：伙伴 / 战前构筑 ----------
  section('22. 冒险模式 2.0 M2（伙伴 / 战前构筑）');

  try {
    ev('clearSave(); startNewRun(); selectClass("mage");');
  } catch (e) {
    ok('进入伙伴选择', false, e.message);
  }
  ok('选职业后进入伙伴选择屏幕', d.getElementById('screen-companion').classList.contains('active'));
  ok('伙伴候选渲染 3 名', d.querySelectorAll('#companion-cards .companion-card').length === 3,
    String(d.querySelectorAll('#companion-cards .companion-card').length));
  const companionChoiceIds = JSON.parse(ev('JSON.stringify(_companionChoices.map(function(c){return c.id;}))'));
  ok('伙伴候选互不重复', new Set(companionChoiceIds).size === companionChoiceIds.length, companionChoiceIds.join(','));

  const chosenCompanion = ev('(function(){var c=_companionChoices.find(function(x){return !(G.relics||[]).some(function(r){return r.id===x.passiveRelic;})})||_companionChoices[0];return c.id;})()');
  const relicCountBefore = ev('G.relics.length');
  ev('chooseCompanion(' + JSON.stringify(chosenCompanion) + ')');
  ok('选择伙伴后记录到 G.companion', ev('G.companion && G.companion.id') === chosenCompanion,
    String(ev('G.companion && G.companion.id')));
  ok('伙伴被动以遗物形式生效（同名时改为金币补偿）',
    ev('G.relics.length') === relicCountBefore + 1 || ev('G.companion.appliedRelic') === false,
    JSON.stringify({ relics: ev('G.relics.length'), before: relicCountBefore, applied: ev('G.companion.appliedRelic') }));
  ok('伙伴专属卡牌进入构筑卡池',
    ev('companionBonusCardIds().length') === 2 &&
    ev('companionBonusCardIds().every(function(id){return deckCollectionIds().indexOf(id)>=0;})') === true);

  ok('进入战前构筑屏幕', d.getElementById('screen-deckbuild').classList.contains('active'));
  const poolCardCount = d.querySelectorAll('#deckbuild-pool .deck-pool-card').length;
  ok('构筑卡池渲染出卡牌（职业池 + 中立池 + 伙伴卡）', poolCardCount > 80, String(poolCardCount));
  ok('默认选中当前起始卡组（按携带上限收敛到 20~26 张）',
    ev('deckSelectedCount()') >= 20 && ev('deckSelectedCount()') <= 26, String(ev('deckSelectedCount()')));
  ok('起始卡组通过合法性校验', ev('validateDeckCounts(_deckCounts).ok') === true,
    String(ev('JSON.stringify(validateDeckCounts(_deckCounts).errors)')));

  // 22.1 增删、同名上限、点击卡组行移除
  const addResult = JSON.parse(ev('(function(){' +
    'var id=deckCollectionIds().find(function(x){var c=getCardData(x);return deckCardLimit(x)===2 && !_deckCounts[x];});' +
    'var before=deckSelectedCount();' +
    'addDeckCard(id);' +
    'var afterAdd=deckSelectedCount();' +
    'addDeckCard(id);' +
    'var afterTwo=deckSelectedCount();' +
    'addDeckCard(id);' +
    'var afterThree=deckSelectedCount();' +
    'var rows=document.querySelectorAll(".deck-list-row");' +
    'for(var i=0;i<rows.length;i++){if(rows[i].getAttribute("data-id")===id){rows[i].click();break;}}' +
    'return JSON.stringify({id:id,before:before,afterAdd:afterAdd,afterTwo:afterTwo,afterThree:afterThree,afterRemove:deckSelectedCount(),limit:deckCardLimit(id)});' +
  '})()'));
  ok('向卡组加牌生效', addResult.afterAdd === addResult.before + 1, JSON.stringify(addResult));
  ok('同名卡最多 2 张（第 3 张被拒绝）',
    addResult.afterTwo === addResult.before + 2 && addResult.afterThree === addResult.afterTwo, JSON.stringify(addResult));
  ok('点击卡组行移除一张', addResult.afterRemove === addResult.before + 1, JSON.stringify(addResult));

  // 22.2 自动组牌 / 确认 / 预设
  ev('autoBuildDeck();');
  const autoCheck = JSON.parse(ev('JSON.stringify({ok:validateDeckCounts(_deckCounts).ok,total:deckSelectedCount(),errors:validateDeckCounts(_deckCounts).errors})'));
  ok('自动组牌生成合法卡组（20~30 张）',
    autoCheck.ok === true && autoCheck.total >= 20 && autoCheck.total <= 30, JSON.stringify(autoCheck));
  ev('confirmDeckBuild();');
  ok('确认构筑后卡组替换为所选内容且每张有 uid',
    ev('G.player.deck.length') === autoCheck.total &&
      ev('G.player.deck.every(function(c){return !!c.uid && !!getCardData(c.id);})') === true,
    String(ev('G.player.deck.length')));
  ok('确认后进入异变三选一', d.getElementById('overlay-anomaly').classList.contains('active'));
  ok('异变候选渲染 3 张', d.querySelectorAll('#anomaly-cards .anomaly-card').length === 3,
    String(d.querySelectorAll('#anomaly-cards .anomaly-card').length));
  ev('chooseAnomaly(_anomalyChoices[0].id);');
  ok('选择异变后记录到 G.anomaly 并弹出开局祝福',
    !!ev('G.anomaly && G.anomaly.id') && d.getElementById('overlay-initial-reward').classList.contains('active'),
    String(ev('(G.anomaly||{}).id')));
  ok('卡组预设已保存',
    ev('!!(JSON.parse(localStorage.getItem(DECK_PRESET_KEY)||"{}")[G.selectedClass])') === true);

  // 22.3 存档往返保留伙伴
  ev('hideOverlay("overlay-initial-reward"); applyStartingBonus(STARTING_BONUSES[0].id); saveGame();');
  const companionSavedId = ev('(G.companion||{}).id||null');
  ev('continueRun();');
  ok('存档 → 继续游戏保留伙伴',
    ev('(G.companion||{}).id||null') === companionSavedId && companionSavedId === chosenCompanion,
    JSON.stringify({ before: companionSavedId, after: ev('(G.companion||{}).id||null') }));

  // 22.4 返回导航
  ev('showCompanionSelect();');
  ok('可重新进入伙伴选择（3 名候选）',
    d.getElementById('screen-companion').classList.contains('active') &&
      d.querySelectorAll('#companion-cards .companion-card').length === 3);
  ev('backToClassSelect();');
  ok('伙伴页可返回选职业', d.getElementById('screen-class-select').classList.contains('active'));

  // ---------- 23. 冒险模式 2.0 M2：异变规则真实生效 ----------
  section('23. 冒险模式 2.0 M2（异变规则生效）');

  ok('异变数据 6 条且 id 唯一',
    ev('ANOMALIES.length') === 6 &&
      ev('new Set(ANOMALIES.map(function(a){return a.id;})).size') === 6);
  ok('异变选择走统一随机源（anomaly.js 无 Math.random）',
    !/Math\.random/.test(fs.readFileSync(path.join(ROOT, 'js', 'anomaly.js'), 'utf8')));

  // 准备一局（伙伴 + 构筑 + 异变）后读档验证异变持久化
  ev('clearSave(); startNewRun(); selectClass("mage");');
  ev('chooseCompanion(_companionChoices[0].id); autoBuildDeck(); confirmDeckBuild(); chooseAnomaly("anomaly_armor");');
  ev('hideOverlay("overlay-initial-reward"); saveGame();');
  const anomalySavedId = ev('G.anomaly.id');
  ev('continueRun();');
  ok('存档 → 继续游戏保留异变', ev('(G.anomaly||{}).id') === anomalySavedId && anomalySavedId === 'anomaly_armor',
    String(ev('(G.anomaly||{}).id')));

  // 23.1 磐石之躯：每场战斗开始 +6 护甲
  const armorHook = JSON.parse(ev('(function(){' +
    'G.anomaly={id:"anomaly_armor",name:"磐石之躯",icon:"🪨",effect:"armor_battle_start"};' +
    'startBattle("normal");' +
    'return JSON.stringify({armor:G.player.armor,enemy:!!G.enemy});' +
  '})()'));
  ok('异变「磐石之躯」：战斗开始获得 6 点护甲', armorHook.armor >= 6, JSON.stringify(armorHook));

  // 23.2 魔力涌动：首回合法力 +1（常规首回合 1 费 → 2 费）
  const manaHook = JSON.parse(ev('(function(){' +
    'G.anomaly={id:"anomaly_mana",name:"魔力涌动",icon:"🔷",effect:"mana_battle_start"};' +
    'startBattle("normal");' +
    'return JSON.stringify({maxMana:G.player.maxMana,mana:G.player.mana});' +
  '})()'));
  ok('异变「魔力涌动」：首回合法力提升', manaHook.maxMana >= 2 && manaHook.mana >= 2, JSON.stringify(manaHook));

  // 23.3 先见之明：起手多 1 张
  const drawHook = JSON.parse(ev('(function(){' +
    'G.anomaly={id:"anomaly_draw",name:"先见之明",icon:"👁️",effect:"draw_battle_start"};' +
    'startBattle("normal");' +
    'return JSON.stringify({hand:G.player.hand.length,base:NumericConfig.START_DRAW});' +
  '})()'));
  ok('异变「先见之明」：起手手牌 +1', drawHook.hand >= drawHook.base + 1, JSON.stringify(drawHook));

  // 23.4 凶兆：敌方生命 +10%（对定档 Boss 做精确断言）
  const omenHook = JSON.parse(ev('(function(){' +
    'G.anomaly={id:"anomaly_omen",name:"凶兆",icon:"🌑",effect:"omen_risk"};' +
    'var boss=bossById(G.map.bossId);' +
    'var mod=(wingData(G.act).mod||{});' +
    'var base=Math.round(boss.hp*(mod.enemyHpMult||1));' +
    'startBattle("boss");' +
    'return JSON.stringify({maxHp:G.enemy.maxHp,expected:Math.floor(base*1.1),name:G.enemy.name});' +
  '})()'));
  ok('异变「凶兆」：敌方生命 +10%', omenHook.maxHp === omenHook.expected,
    JSON.stringify(omenHook));
  // 收尾：结束这场合成战斗，避免迟到定时器影响最终断言
  ev('if (G.battle) G.battle.ended = true; if (G.battle && G.battle.safetyTimer) { clearTimeout(G.battle.safetyTimer); }');

  // ---------- 24. 冒险模式 2.0 M3：高阶难度 / 图鉴 / 键盘可达性 ----------
  section('24. 冒险模式 2.0 M3（难度阶梯 / 图鉴 / 键盘）');

  // 24.1 全新进度：英雄 / 神话锁定
  ev('clearSave(); localStorage.removeItem(META_KEY); startNewRun();');
  ok('难度按钮共 5 档', d.querySelectorAll('.difficulty-btn[data-diff]').length === 5,
    String(d.querySelectorAll('.difficulty-btn[data-diff]').length));
  ok('全新进度下英雄 / 神话均为锁定态',
    d.querySelector('.difficulty-btn[data-diff="heroic"]').classList.contains('locked') &&
      d.querySelector('.difficulty-btn[data-diff="mythic"]').classList.contains('locked'));
  const difficultyBefore = ev('currentDifficulty');
  ev('selectDifficulty("heroic")');
  ok('未解锁时选择英雄难度被拒绝', ev('currentDifficulty') === difficultyBefore,
    String(ev('currentDifficulty')));

  // 24.2 真实通关一次普通难度 → 解锁英雄难度（并写入 meta.victories）
  const standardVictory = JSON.parse(ev(
    '(function(){' +
      'localStorage.removeItem(ACHIEVEMENT_KEY);' +
      'G.mode="standard"; G.act=4; G.difficulty="normal"; G.selectedClass="mage";' +
      'G.dailyChallenge=false; G.challengeMods=[]; G.gold=0; G.relics=[]; G.level=1; G.xp=0; G.perks={}; G.pendingPerks=0;' +
      'G.player.hp=60; G.player.maxHp=70;' +
      'G.map={act:4,rows:[[],[]]};' +
      'G.currentNode={id:"boss-standard-test",type:"boss",completed:false,available:true,row:0,connections:[]};' +
      'completeNode();' +
      'var meta=getMetaProgress();' +
      'return JSON.stringify({standard:isAchievementUnlocked("first_victory"),' +
        'heroicAch:isAchievementUnlocked("first_victory_heroic"),' +
        'victories:meta.victories||0, heroicClears:meta.heroicClears||0});' +
    '})()'
  ));
  ok('普通难度通关写入 victories 且不误发英雄通关成就',
    standardVictory.standard === true && standardVictory.heroicAch === false && standardVictory.victories >= 1,
    JSON.stringify(standardVictory));
  ev('hideOverlay("overlay-victory");');

  // 24.3 解锁后：英雄可选、神话仍锁定
  ev('showClassSelect();');
  ok('通关后英雄难度解锁、神话仍锁定',
    !d.querySelector('.difficulty-btn[data-diff="heroic"]').classList.contains('locked') &&
      d.querySelector('.difficulty-btn[data-diff="mythic"]').classList.contains('locked'));
  ev('selectDifficulty("heroic")');
  ok('解锁后可切换到英雄难度', ev('currentDifficulty') === 'heroic', String(ev('currentDifficulty')));
  const diffBeforeMythic = ev('currentDifficulty');
  ev('selectDifficulty("mythic")');
  ok('神话难度仍需英雄通关（此处应被拒绝）', ev('currentDifficulty') === diffBeforeMythic,
    String(ev('currentDifficulty')));

  // 24.4 英雄难度真实进入对局：数值应用 + Boss 技能加速
  ev('startNewRun(); selectDifficulty("heroic"); selectClass("mage"); hideOverlay("overlay-initial-reward");');
  ok('开局记录英雄难度', ev('G.difficulty') === 'heroic', String(ev('G.difficulty')));
  const heroicBoss = JSON.parse(ev(
    '(function(){' +
      'var boss=bossById(G.map.bossId);' +
      'var baseEvery=boss.heroPower.every;' +
      'startBattle("boss");' +
      'return JSON.stringify({every:G.enemy.heroPower.every,base:baseEvery,maxHp:G.enemy.maxHp});' +
    '})()'
  ));
  ok('英雄难度缩短 Boss 英雄技能触发间隔（every-1）',
    heroicBoss.every === Math.max(1, heroicBoss.base - 1), JSON.stringify(heroicBoss));
  ok('英雄难度 Boss 数据表未被污染（只改本场副本）',
    ev('bossById(G.map.bossId).heroPower.every') === heroicBoss.base, String(ev('bossById(G.map.bossId).heroPower.every')));
  ev('if (G.battle) { G.battle.ended = true; if (G.battle.safetyTimer) clearTimeout(G.battle.safetyTimer); }');

  // 24.4b 英雄难度真实通关 → 解锁神话 + 神话 Boss 技能 every-2
  const heroicVictory2 = JSON.parse(ev(
    '(function(){' +
      'localStorage.removeItem(ACHIEVEMENT_KEY);' +
      'G.mode="standard"; G.act=4; G.difficulty="heroic"; G.selectedClass="mage";' +
      'G.dailyChallenge=false; G.challengeMods=[]; G.gold=0; G.relics=[]; G.level=1; G.xp=0; G.perks={}; G.pendingPerks=0;' +
      'G.player.hp=60; G.player.maxHp=70; G.map={act:4,rows:[[],[]]};' +
      'G.currentNode={id:"boss-heroic-test",type:"boss",completed:false,available:true,row:0,connections:[]};' +
      'completeNode(); var meta=getMetaProgress();' +
      'return JSON.stringify({heroic:isAchievementUnlocked("first_victory_heroic"),' +
        'mythic:isAchievementUnlocked("first_victory_mythic"),heroicClears:meta.heroicClears||0});' +
    '})()'
  ));
  ok('英雄难度通关解锁「英雄远征」且不误发神话成就',
    heroicVictory2.heroic === true && heroicVictory2.mythic === false, JSON.stringify(heroicVictory2));
  ok('英雄通关写入 meta.heroicClears', heroicVictory2.heroicClears >= 1, JSON.stringify(heroicVictory2));
  ev('hideOverlay("overlay-victory"); showClassSelect();');
  ok('英雄通关后神话难度解锁',
    !d.querySelector('.difficulty-btn[data-diff="mythic"]').classList.contains('locked'));
  ev('selectDifficulty("mythic")');
  ok('神话难度可选中', ev('currentDifficulty') === 'mythic', String(ev('currentDifficulty')));
  const mythicBoss = JSON.parse(ev(
    '(function(){' +
      'var boss=bossForNode({}); var base=boss.heroPower.every;' +
      'G.difficulty="mythic"; startBattle("boss");' +
      'return JSON.stringify({every:G.enemy.heroPower.every,base:base,name:G.enemy.name});' +
    '})()'
  ));
  ok('神话难度 Boss 英雄技能触发间隔缩短 2（下限 1）',
    mythicBoss.every === Math.max(1, mythicBoss.base - 2), JSON.stringify(mythicBoss));
  ev('if (G.battle) { G.battle.ended = true; if (G.battle.safetyTimer) clearTimeout(G.battle.safetyTimer); }');

  // 24.5 图鉴：三页签 / 锁定态 / 发现后解锁 / Esc 关闭
  // 先清掉前面测试可能遗留的浮层，保证 Esc 命中的就是图鉴（模拟真实用户只开一层浮层）
  ev('document.querySelectorAll(".overlay.active").forEach(function(o){o.classList.remove("active");});');
  ev('localStorage.removeItem(META_KEY); showCodex();');
  ok('图鉴浮层打开', d.getElementById('overlay-codex').classList.contains('active'));
  ok('首领页签渲染 15 名 Boss 且默认全部锁定',
    d.querySelectorAll('#codex-grid .codex-entry').length === 15 &&
      d.querySelectorAll('#codex-grid .codex-entry.locked').length === 15,
    String(d.querySelectorAll('#codex-grid .codex-entry').length));
  ev('setCodexTab("relic")');
  const relicEntries = d.querySelectorAll('#codex-grid .codex-entry').length;
  ok('遗物页签渲染全部遗物且初始锁定', relicEntries >= 60 &&
    d.querySelectorAll('#codex-grid .codex-entry.locked').length === relicEntries, String(relicEntries));
  ev('setCodexTab("card")');
  ok('卡牌页签渲染全部卡牌且初始锁定',
    d.querySelectorAll('#codex-grid .codex-entry').length === ev('CARD_POOL.length') &&
      d.querySelectorAll('#codex-grid .codex-entry.locked').length === ev('CARD_POOL.length'),
    String(d.querySelectorAll('#codex-grid .codex-entry').length));

  ev('recordBossKill(BOSSES[0].id); markCodex("relic", RELICS[0].id); markCodex("card", CARD_POOL[0].id); setCodexTab("boss");');
  ok('发现记录写入局外 meta 图鉴',
    ev('!!(getMetaProgress().codex.relics[RELICS[0].id])') === true &&
      ev('!!(getMetaProgress().codex.cards[CARD_POOL[0].id])') === true);
  ok('图鉴首领页：已击杀 Boss 解锁且进度更新',
    d.querySelectorAll('#codex-grid .codex-entry.locked').length === 14 &&
      /1 \/ 15/.test(d.getElementById('codex-progress').textContent),
    d.getElementById('codex-progress').textContent);
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Esc 可关闭图鉴', !d.getElementById('overlay-codex').classList.contains('active'));

  // 24.6 键盘可达性：职业卡可 Tab 聚焦 + Enter 选择
  ev('startNewRun();');
  ok('职业卡补上 tabindex=0（可 Tab 聚焦）',
    d.querySelector('#class-cards-container .class-card').getAttribute('tabindex') === '0');
  const keyboardPick = ev('(function(){' +
    'var card=document.querySelector("#class-cards-container .class-card");' +
    'card.focus();' +
    'return document.activeElement === card;' +
  '})()');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  ok('键盘 Enter 可触发职业卡选择（进入伙伴屏）',
    keyboardPick === true && d.getElementById('screen-companion').classList.contains('active'),
    JSON.stringify({ focused: keyboardPick, companion: d.getElementById('screen-companion').classList.contains('active') }));

  // ---------- 25. 冒险模式 2.0 M4：每周挑战 / 排行榜 / 成就 ----------
  section('25. 冒险模式 2.0 M4（每周挑战 / 排行榜）');

  // 25.1 ISO 周种子可复现
  const weekInfo = JSON.parse(ev('JSON.stringify({' +
    'mon:getISOWeekStr(new Date(2026,0,5)),' +
    'sun:getISOWeekStr(new Date(2026,0,11)),' +
    'next:getISOWeekStr(new Date(2026,0,12)),' +
    'fmt:/^\\d{4}W\\d{2}$/.test(getISOWeekStr(new Date(2026,0,5)))' +
  '})'));
  ok('ISO 周编号格式正确且同周一致', weekInfo.fmt === true && weekInfo.mon === weekInfo.sun, JSON.stringify(weekInfo));
  ok('跨周编号变化', weekInfo.next !== weekInfo.mon, weekInfo.mon + ' / ' + weekInfo.next);
  const seedInfo = JSON.parse(ev('JSON.stringify({' +
    'same:getWeeklySeed(new Date(2026,0,5))===getWeeklySeed(new Date(2026,0,11)),' +
    'diff:getWeeklySeed(new Date(2026,0,5))!==getWeeklySeed(new Date(2026,0,12)),' +
    'dailyVsWeekly:getWeeklySeed()!==getDailySeed()' +
  '})'));
  ok('周种子周内稳定、跨周变化且与日种子不同',
    seedInfo.same && seedInfo.diff && seedInfo.dailyVsWeekly, JSON.stringify(seedInfo));

  // 25.2 周规则稳定且合法
  const weeklyA = JSON.parse(ev('JSON.stringify(getWeeklyRules())'));
  const weeklyB = JSON.parse(ev('JSON.stringify(getWeeklyRules())'));
  ok('每周规则同周可复现', JSON.stringify(weeklyA) === JSON.stringify(weeklyB));
  ok('每周规则字段合法（职业 / 难度 / 模式 / 2~3 条修正）',
    ev('!!CLASSES[' + JSON.stringify(weeklyA.forcedClass) + ']') === true &&
      ['normal', 'hard'].includes(weeklyA.difficulty) &&
      ['standard', 'sprint'].includes(weeklyA.mode) &&
      weeklyA.modifiers.length >= 2 && weeklyA.modifiers.length <= 3 &&
      new Set(weeklyA.modifiers.map((m) => m.id)).size === weeklyA.modifiers.length,
    JSON.stringify(weeklyA));

  // 25.3 排行榜：排序 / 截断 / 种子隔离
  ev('localStorage.removeItem(LEADERBOARD_KEY); localStorage.removeItem(ACHIEVEMENT_KEY);');
  const ranks = JSON.parse(ev('(function(){' +
    'recordLeaderboard("daily","20260101",{score:10,className:"低分",level:2});' +
    'recordLeaderboard("daily","20260101",{score:30,className:"高分",level:5});' +
    'var c=recordLeaderboard("daily","20260101",{score:20,className:"中分",level:3});' +
    'return JSON.stringify({rankOfLast:c.rank,order:getLeaderboard("daily","20260101").map(function(e){return e.score;}),' +
      'otherSeed:getLeaderboard("daily","20260102").length});' +
  '})()'));
  ok('排行榜按分数降序且种子隔离',
    ranks.order.join(',') === '30,20,10' && ranks.otherSeed === 0, JSON.stringify(ranks));
  ok('排行榜返回真实名次', ranks.rankOfLast === 2, JSON.stringify(ranks));
  const capTest = JSON.parse(ev('(function(){' +
    'for(var i=0;i<12;i++){recordLeaderboard("weekly","2030W01",{score:i,className:"玩家"+i,level:1});}' +
    'var list=getLeaderboard("weekly","2030W01");' +
    'return JSON.stringify({len:list.length,top:list[0].score});' +
  '})()'));
  ok('排行榜只保留 Top 10', capTest.len === 10 && capTest.top === 11, JSON.stringify(capTest));

  // 25.4 每周挑战面板 + 开局 + 存档
  ev('localStorage.removeItem(WEEKLY_KEY); localStorage.removeItem(LEADERBOARD_KEY); showWeeklyChallenge();');
  ok('每周挑战面板打开且展示规则 / 排行榜',
    d.getElementById('overlay-weekly').classList.contains('active') &&
      /每周挑战/.test(d.getElementById('weekly-content').textContent) &&
      /排行榜/.test(d.getElementById('weekly-content').textContent));
  ev('startWeeklyChallenge();');
  ok('每周挑战开局：记录标记 / 周规则 / 地图',
    ev('G.weeklyChallenge === true && !!G.weeklyRules && !!G.map') === true);
  ok('每周挑战使用周种子（可复现）', ev('G.weeklyRules.seed') === weeklyA.seed, String(ev('G.weeklyRules.seed')));
  ev('saveGame(); continueRun();');
  ok('存档 → 继续游戏保留每周挑战标记', ev('G.weeklyChallenge === true') === true);

  // 25.5 每周挑战通关 → 周榜 + 成就 + 周完成状态
  const weeklyWin = JSON.parse(ev('(function(){' +
    'localStorage.removeItem(ACHIEVEMENT_KEY);' +
    'G.mode="standard"; G.act=4; G.difficulty="hard"; G.selectedClass="mage"; G.level=3;' +
    'G.dailyChallenge=false; G.weeklyChallenge=true; G.challengeMods=[]; G.gold=0; G.relics=[];' +
    'G.player.hp=60; G.player.maxHp=70; G.map={act:4,rows:[[],[]]};' +
    'G.currentNode={id:"weekly-boss-test",type:"boss",completed:false,available:true,row:0,connections:[]};' +
    'completeNode();' +
    'return JSON.stringify({ach:isAchievementUnlocked("weekly_first"),' +
      'done:isWeeklyCompleted(), board:getLeaderboard("weekly",getWeeklyWeekStr()).length,' +
      'week:getWeeklyProgress().week});' +
  '})()'));
  ok('每周挑战通关写入周完成状态',
    weeklyWin.done === true && weeklyWin.week === ev('getWeeklyWeekStr()'), JSON.stringify(weeklyWin));
  ok('每周挑战通关进入周榜', weeklyWin.board >= 1, JSON.stringify(weeklyWin));
  ok('每周挑战通关解锁「每周挑战者」', weeklyWin.ach === true, JSON.stringify(weeklyWin));
  ev('hideOverlay("overlay-victory");');

  // 25.6 图鉴 / 排行榜成就
  ev('localStorage.removeItem(ACHIEVEMENT_KEY); localStorage.removeItem(META_KEY);');
  const codexAch = JSON.parse(ev('(function(){' +
    'for(var i=0;i<30;i++){markCodex("card",CARD_POOL[i].id);}' +
    'return JSON.stringify({codex30:isAchievementUnlocked("codex_30")});' +
  '})()'));
  ok('图鉴发现 30 条解锁「见多识广」', codexAch.codex30 === true, JSON.stringify(codexAch));
  const bossAch = JSON.parse(ev('(function(){' +
    'BOSSES.forEach(function(b){recordBossKill(b.id);});' +
    'return JSON.stringify({allBoss:isAchievementUnlocked("codex_all_boss")});' +
  '})()'));
  ok('击杀全部 15 名首领解锁「首领克星」', bossAch.allBoss === true, JSON.stringify(bossAch));
  const boardAch = JSON.parse(ev('(function(){' +
    'var r=recordLeaderboard("daily","20990101",{score:999,className:"榜首",level:9});' +
    'return JSON.stringify({rank:r.rank,ach:isAchievementUnlocked("leaderboard_1")});' +
  '})()'));
  ok('登顶排行榜解锁「榜上有名」', boardAch.rank === 1 && boardAch.ach === true, JSON.stringify(boardAch));

  // 收尾：恢复系统随机，避免周种子影响后续（本段已是最后）
  ev('if (typeof RNG !== "undefined") RNG.reset();');

  // 收尾：清空提示与浮层，避免影响最终「无未捕获错误」判定
  clearToasts();
  ev('document.querySelectorAll(".overlay.active").forEach(function(o){o.classList.remove("active");});');

  // 交互后不应引入新的运行时错误（排除 jsdom 不支持的音频/动画噪声）
  const afterErrors = [...new Set(runtimeErrors)];
  ok('全流程无未捕获错误', afterErrors.length === 0, afterErrors.slice(0, 3).join(' | '));

  // 被 try/catch 吞掉、只走兜底路径的异常：页面不崩，但缺陷真实发生过。
  // 这类错误历史上完全测不出来，现在由 DIAG 收集（见 js/diagnostics.js）。
  ok('全流程无被吞异常（DIAG 为空）', ev('DIAG.count()') === 0, String(ev('DIAG.summary()')));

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
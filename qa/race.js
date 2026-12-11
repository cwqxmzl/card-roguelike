#!/usr/bin/env node
/**
 * Card Roguelike 异步竞态回归（race）
 *
 * smoke / fuzz 都在真实定时器下跑，但都不断言「上一局的迟到定时器」这类场景。
 * 本脚本专门验证：endTurn 安排了敌方回合定时器后立刻重开一局，
 * 旧回调必须在状态已清空时安全返回，而不是解引用 null。
 *
 * 运行：node qa/race.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  \u2713 ' + name); }
  else { fail++; console.log('  \u2717 ' + name + (detail ? ' -> ' + detail : '')); }
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      fs.readFile(f, (err, data) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

(async () => {
  console.log('Card Roguelike 异步竞态回归（race）');

  let JSDOM;
  try {
    JSDOM = require('jsdom').JSDOM;
  } catch (e) {
    console.error('✗ 需要 jsdom：请先执行 npm install');
    process.exit(1);
  }

  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;
  const errors = [];

  const dom = await JSDOM.fromURL(base + '/index.html', {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(w) { w.scrollTo = () => {}; w.alert = () => {}; },
  });
  const w = dom.window;
  w.addEventListener('error', (e) => errors.push(((e.error && e.error.stack) || e.message).split('\n')[0]));
  const ev = (s) => { try { return w.eval(s); } catch (e) { errors.push('EVAL: ' + e.message); return null; } };

  await sleep(2500);
  ev('DIAG.reset()'); // 本脚本关注「迟到回调是否走进异常兜底」，从干净状态开始

  console.log('\n== 1. 上一局的敌方回合定时器在新局中触发 ==');
  ev('startNewRun(); selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id);');
  await sleep(150);
  ev('startBattle("normal");');
  await sleep(300);
  ev('endTurn();'); // 安排敌方回合定时器
  await sleep(50);
  ev('startNewRun(); selectClass("warrior");'); // 立刻重开一局，G 被整体替换
  await sleep(1800); // 等旧定时器全部触发

  const state = JSON.parse(ev('JSON.stringify({cls:G.selectedClass, hasEnemy:!!G.enemy, turn:G.battle?G.battle.turn:null})') || '{}');
  check('重开一局后新局状态正常', state.cls === 'warrior' && state.hasEnemy === false, JSON.stringify(state));
  check('旧战斗定时器未产生运行时错误', errors.length === 0, errors.slice(0, 2).join(' | '));
  check('旧战斗定时器未走进异常兜底（DIAG 为空）', ev('DIAG.count()') === 0, String(ev('DIAG.summary()')));

  console.log('\n== 2. 战斗中途重开，再正常开新战斗 ==');
  const errBefore = errors.length;
  ev('startNewRun(); selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id); startBattle("normal");');
  await sleep(250);
  ev('endTurn();');
  await sleep(40);
  ev('startNewRun(); selectClass("hunter"); applyStartingBonus(STARTING_BONUSES[0].id); startBattle("normal");');
  await sleep(1600);
  check('新战斗可正常开始并轮到玩家',
    ev('!!(G.enemy && G.battle && G.battle.isPlayerTurn === true && G.battle.ended === false)') === true,
    String(ev('JSON.stringify({enemy:!!G.enemy, pt:G.battle&&G.battle.isPlayerTurn, ended:G.battle&&G.battle.ended})')));
  check('过程无运行时错误', errors.length === errBefore, errors.slice(errBefore, errBefore + 2).join(' | '));
  check('过程未走进异常兜底（DIAG 为空）', ev('DIAG.count()') === 0, String(ev('DIAG.summary()')));

  console.log('\n== 3. 教学演示中途重开 ==');
  const err3 = errors.length;
  ev('startNewRun(); selectClass("mage"); applyStartingBonus(STARTING_BONUSES[0].id);');
  await sleep(150);
  ev('try { startTutorialDemo("tutorial_1"); } catch(e) { window.__e3 = e.message; }');
  ev('startNewRun(); selectClass("warrior");');
  await sleep(1600);
  check('教学演示中途重开无运行时错误', errors.length === err3, errors.slice(err3, err3 + 2).join(' | '));
  check('重开后新局状态正常',
    ev('G && G.selectedClass === "warrior" && !G.enemy && !G.tutorialDemo') === true,
    String(ev('JSON.stringify({cls:G&&G.selectedClass, enemy:!!(G&&G.enemy), demo:!!(G&&G.tutorialDemo)})')));
  check('教学演示中途重开未走进异常兜底（DIAG 为空）', ev('DIAG.count()') === 0, String(ev('DIAG.summary()')));

  console.log('\n== 4. 快进（fastForward）中途重开 ==');
  console.log('  （快进只是省略动画延迟，回合推进仍走同一套定时器链）');
  const err4 = errors.length;
  ev('startNewRun(); selectClass("hunter"); applyStartingBonus(STARTING_BONUSES[0].id); startBattle("normal");');
  await sleep(250);
  ev('G.fastForward = true; endTurn(); startNewRun(); selectClass("paladin");');
  await sleep(1800);
  check('快进中途重开无运行时错误', errors.length === err4, errors.slice(err4, err4 + 2).join(' | '));
  check('重开后新局可重新进入战斗',
    ev('(function(){ startBattle("normal"); return !!(G.enemy && G.battle && G.battle.isPlayerTurn === true); })()') === true,
    String(ev('JSON.stringify({cls:G&&G.selectedClass, enemy:!!(G&&G.enemy)})')));

  console.log('\n== 5. 种子局结束后普通局不再被种子钉死 ==');
  // 历史缺陷：自定义种子 / 每日挑战把全局随机源固定后没有恢复，
  // 之后每一局普通对局都会抽到完全相同的牌序（玩家感知为「怎么老是一样」）。
  ev('RNG.reset(); startCustomSeed("RACE2026");');
  check('自定义种子局确实进入可复现模式', ev('rngIsSeeded()') === true, String(ev('rngIsSeeded()')));
  ev('startNewRun(); selectClass("mage");');
  check('自定义种子局之后普通局回到系统随机', ev('rngIsSeeded()') === false, String(ev('rngIsSeeded()')));
  ev('startDailyChallenge();');
  check('每日挑战确实进入可复现模式', ev('rngIsSeeded()') === true, String(ev('rngIsSeeded()')));
  ev('startNewRun(); selectClass("warrior");');
  check('每日挑战之后普通局回到系统随机', ev('rngIsSeeded()') === false, String(ev('rngIsSeeded()')));
  check('种子切换过程未走进异常兜底（DIAG 为空）', ev('DIAG.count()') === 0, String(ev('DIAG.summary()')));

  server.close();
  try { w.close(); } catch (e) { /* ignore */ }

  console.log('\n----------------------------------------');
  console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  if (fail > 0) process.exit(1);
  console.log('全部通过 \u2713');
  process.exit(0);
})().catch((e) => { console.error('竞态回归异常：', e); process.exit(1); });
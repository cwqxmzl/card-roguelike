// 把可维护的源码（css/style.css + js/*.js）内联进 index.html。
//
// 设计要点：
//  - 每个 js 文件仍是**独立的 <script> 块**，而不是合并成一整段。
//    这样脚本边界、函数提升范围、顶层执行顺序与原多文件版本完全一致，
//    行为零变化，避免合并成一个作用域后引入提升/TDZ 差异。
//  - index.template.html 保存 HTML 结构与两个构建标记，是唯一的 HTML 源。
//  - assets/ 下的图片与音频不内联（体积原因），仍作为外部资源引用。
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TEMPLATE_FILE = path.join(ROOT, 'index.template.html');
const OUTPUT_FILE = path.join(ROOT, 'index.html');
const STYLE_MARKER = '/*__CARD_ROGUELIKE_STYLE__*/';
const SCRIPT_MARKER = '<!--__CARD_ROGUELIKE_SCRIPTS__-->';

// 拼接顺序即脚本加载顺序，必须与既有依赖关系一致：
// meta.js 必须在 daily.js 之前（daily.js 顶层调用 checkAchievements → getMetaProgress）。
const MANIFEST = [
  ['js/rng.js', '统一随机源（rng / 种子 / 洗牌）'],
  ['js/diagnostics.js', '运行时诊断（被吞异常可观测）'],
  ['js/data-cards.js', '卡牌池与数值配置'],
  ['js/data-classes.js', '职业定义（英雄技能 / 起始卡组 / 职业卡池）'],
  ['js/data-treasures.js', '被动与主动宝藏'],
  ['js/data-enemies.js', '敌人分档、教学关卡与教学卡组'],
  ['js/data-wings.js', '冒险模式 2.0：五翼数据（节点 / Boss 池 / 翼规则）'],
  ['js/data-bosses.js', '冒险模式 2.0：手工 Boss 数据（英雄技能 / 阶段 / 台词）'],
  ['js/data-companions.js', '冒险模式 2.0 M2：伙伴数据（被动天赋 / 专属卡牌）'],
  ['js/data-anomalies.js', '冒险模式 2.0 M2：异变数据（整局规则修正）'],
  ['js/data-meta.js', '遗物 / 局外强化 / 挑战词条 / 开局祝福'],
  ['js/data-perks.js', '升级三选一：成长祝福数据表'],
  ['js/data-act.js', '幕名、节点类型'],
  ['js/data-events.js', '随机事件池'],
  ['js/data-cards-map.js', 'CARD_MAP 索引、敌人专属卡、幸运币与取卡/费用工具'],
  ['js/numeric-config.js', '数值配置'],
  ['js/i18n.js', '多语言'],
  ['js/state.js', '游戏状态、开局与选职业'],
  ['js/render-ui.js', '界面渲染与屏切换'],
  ['js/battle-turn.js', '战斗开始 / 玩家回合 / 结束回合'],
  ['js/battle-enemy-ai.js', '敌方性格与出牌决策 / 敌方回合结算'],
  ['js/battle-play.js', '出牌 / 召唤随从 / 战吼 / 法术强度 / 遗物加成'],
  ['js/battle-spell.js', '法术效果结算'],
  ['js/battle-combat.js', '攻击 / 吸血 / 首领阶段 / 伤害 / 亡语 / 清理'],
  ['js/mechanics.js', '进阶机制（进化 / 回响 / 连锁等）'],
  ['js/enemy-ai.js', '敌方 AI'],
  ['js/render-battle.js', '战斗渲染'],
  ['js/targeting.js', '指向与目标选择'],
  ['js/battle-misc.js', '战斗杂项'],
  ['js/shop.js', '商店'],
  ['js/events.js', '随机事件'],
  ['js/meta.js', '局外进度 / 设置 / 音频'],
  ['js/adventure.js', '冒险模式 2.0：五翼总览 / Boss 入场 / 翼间结算'],
  ['js/companion.js', '冒险模式 2.0 M2：伙伴选择与被动天赋'],
  ['js/deckbuild.js', '冒险模式 2.0 M2：战前构筑台（20~30 张 / 自动组牌 / 预设）'],
  ['js/anomaly.js', '冒险模式 2.0 M2：异变三选一与整局规则修正'],
  ['js/codex.js', '冒险模式 2.0 M3：冒险图鉴（首领 / 遗物 / 卡牌收藏）'],
  ['js/ui-feedback.js', '体验层：Toast / 确认弹窗 / 存档摘要与退出'],
  ['js/progression.js', '角色等级 / 经验 / 升级三选一'],
  ['js/daily.js', '每日挑战 / 成就'],
];

function readSource(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) throw new Error('源码文件不存在：' + rel);
  return toLF(stripBom(fs.readFileSync(file, 'utf8')));
}

// 统一换行符：Windows 与 Linux 检出可能不同（CRLF / LF），
// 若不归一化，同一份源码在不同平台会生成不同的 index.html，CI 的 --check 必然失败。
function toLF(text) {
  return text.replace(/\r\n?/g, '\n');
}

function stripBom(text) {
  return text.replace(/^\uFEFF/, '');
}

function escapeForScript(source) {
  // 避免源码中的文本提前关闭宿主 <script> 元素
  return source.replace(/<\/script/gi, '<\\/script');
}

function escapeForStyle(source) {
  return source.replace(/<\/style/gi, '<\\/style');
}

function buildScripts() {
  return MANIFEST.map(([rel]) => {
    const code = escapeForScript(readSource(rel)).trim();
    if (!code) throw new Error('源码为空：' + rel);
    return `<!-- ${rel} -->\n<script>\n${code}\n</script>`;
  }).join('\n\n');
}

function render() {
  const template = toLF(stripBom(fs.readFileSync(TEMPLATE_FILE, 'utf8')));
  for (const [marker, name] of [[STYLE_MARKER, '样式'], [SCRIPT_MARKER, '脚本']]) {
    const count = template.split(marker).length - 1;
    if (count !== 1) throw new Error(`index.template.html 中${name}标记必须且只能出现一次（实际 ${count} 次）`);
  }

  const style = escapeForStyle(readSource('css/style.css')).trim();
  let out = template.replace(STYLE_MARKER, () => style);
  out = out.replace(SCRIPT_MARKER, () => buildScripts());
  return out;
}

const output = render();

if (require.main === module) {
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(OUTPUT_FILE) ? fs.readFileSync(OUTPUT_FILE, 'utf8') : '';
    if (current !== output) {
      console.error('❌ index.html 与源码或模板不同步。请运行 npm run build。');
      process.exitCode = 1;
    } else {
      console.log('✅ 单文件构建同步检查通过');
    }
  } else {
    fs.writeFileSync(OUTPUT_FILE, output, 'utf8');
    console.log(`✅ 已生成 index.html（${Buffer.byteLength(output)} 字节，内联 ${MANIFEST.length} 个脚本 + 1 个样式表）`);
  }
}

module.exports = { MANIFEST, render, STYLE_MARKER, SCRIPT_MARKER, OUTPUT_FILE, TEMPLATE_FILE };
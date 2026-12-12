/* card-roguelike — daily challenge & seed system
   Daily challenge mode, seed share/import, achievement system.
   Seeded RNG 的实现已统一到 js/rng.js（seedRNG / seededRandom / seededShuffle 等），
   本模块只负责「用种子算规则」与「用种子开一局」。
   Classic script loaded via <script src>; shares global scope with siblings. */

// Hash a string to a 32-bit integer for seeding
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ===================== DAILY / WEEKLY CHALLENGE =====================
const DAILY_KEY = 'shadow_rift_daily';
const WEEKLY_KEY = 'shadow_rift_weekly';

// 挑战修正池：每日 / 每周共用，apply 在开局时执行且全部有真实战斗消费点。
const CHALLENGE_MOD_POOL = [
  { id: 'double_hp', name: '双倍生命', desc: '英雄初始生命值翻倍', apply: g => { g.player.maxHp *= 2; g.player.hp = g.player.maxHp; } },
  { id: 'half_hp', name: '半血挑战', desc: '英雄初始生命值减半', apply: g => { g.player.maxHp = Math.floor(g.player.maxHp / 2); g.player.hp = g.player.maxHp; } },
  { id: 'extra_gold', name: '赏金猎人', desc: '所有金币获取翻倍', apply: g => { g.goldMult = 2; } },
  { id: 'no_relic', name: '禁遗物', desc: '本局无法获得任何遗物', apply: g => { g.noRelics = true; } },
  { id: 'start_relic', name: '遗物开局', desc: '开局额外获得2件随机遗物', apply: g => { for (let i = 0; i < 2; i++) grantRelic(g); } },
  { id: 'big_deck', name: '厚牌组', desc: '初始牌组额外加入5张随机卡', apply: g => {
    const pool = CARD_POOL.filter(c => c.rarity !== 'legendary');
    for (let i = 0; i < 5; i++) {
      const c = seededPick(pool);
      g.player.deck.push({ ...c, uid: uid() });
    }
  }},
  { id: 'glass_cannon', name: '玻璃大炮', desc: '英雄攻击力+3但生命值-10', apply: g => { g.player.maxHp = Math.max(1, g.player.maxHp - 10); g.player.hp = g.player.maxHp; g.attackBonus = (g.attackBonus || 0) + 3; } },
  { id: 'mana_boost', name: '法力充盈', desc: '每回合额外获得1点法力', apply: g => { g.manaBoost = 1; } },
];

function getDailyDateStr() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function getDailySeed() {
  return hashString('shadow_rift_' + getDailyDateStr());
}

function getDailyRules() {
  const seed = getDailySeed();
  // 只在计算规则期间临时使用当日种子：退出后必须恢复原随机源，
  // 否则「中途点开每日挑战面板」会把当前普通对局的随机序列也固定下来（历史缺陷）。
  return RNG.withSeed(seed, () => {
  const classKeys = Object.keys(CLASSES);
  const forcedClass = seededPick(classKeys);
  const difficulty = seededPick(['easy', 'normal', 'normal', 'hard']);
  const mode = seededPick(['standard', 'standard', 'endless', 'sprint']);

  const modifiers = [];
  const numMods = 1 + seededInt(3);
  for (let i = 0; i < numMods; i++) {
    const mod = seededPick(CHALLENGE_MOD_POOL);
    if (!modifiers.find(m => m.id === mod.id)) modifiers.push(mod);
  }

  return { seed, date: getDailyDateStr(), forcedClass, difficulty, mode, modifiers };
  });
}

function getDailyProgress() {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch(e) { return {}; }
}

function isDailyCompleted() {
  const p = getDailyProgress();
  return p.date === getDailyDateStr() && p.completed;
}

function saveDailyResult(result, score) {
  try {
    const p = getDailyProgress();
    p.date = getDailyDateStr();
    p.completed = true;
    p.lastResult = result;
    p.lastScore = score;
    p.history = p.history || [];
    p.history.push({ date: getDailyDateStr(), result, score });
    if (p.history.length > 30) p.history = p.history.slice(-30);
    localStorage.setItem(DAILY_KEY, JSON.stringify(p));
  } catch(e) {}
  // M4：每日 / 每周挑战都进入「按种子隔离」的本地排行榜
  recordDailyLeaderboard(result, score);
}

function saveWeeklyResult(result, score) {
  try {
    const p = getWeeklyProgress();
    p.week = getWeeklyWeekStr();
    p.completed = true;
    p.lastResult = result;
    p.lastScore = score;
    p.history = p.history || [];
    p.history.push({ week: getWeeklyWeekStr(), result, score });
    if (p.history.length > 30) p.history = p.history.slice(-30);
    localStorage.setItem(WEEKLY_KEY, JSON.stringify(p));
  } catch (e) {}
  if (G) {
    recordLeaderboard('weekly', getWeeklyWeekStr(), {
      score,
      classId: G.selectedClass,
      className: (typeof CLASSES !== 'undefined' && CLASSES[G.selectedClass]) ? CLASSES[G.selectedClass].name : '',
      difficulty: G.difficulty,
      result,
      level: G.level || 1,
    });
  }
  if (result === 'victory' && typeof unlockAchievement === 'function' &&
      typeof isAchievementUnlocked === 'function' && !isAchievementUnlocked('weekly_first')) {
    unlockAchievement('weekly_first');
  }
}

function getDailyScore() {
  if (!G) return 0;
  let score = 0;
  score += G.act * 100;
  score += (G.player.hp / G.player.maxHp) * 50;
  score += G.gold;
  score += G.relics.length * 15;
  if (G.mode === 'endless') score += 200;
  if (G.mode === 'sprint') score += 50;
  if (G.difficulty === 'hard') score = Math.floor(score * 1.5);
  else if (G.difficulty === 'heroic') score = Math.floor(score * 1.8);
  else if (G.difficulty === 'mythic') score = Math.floor(score * 2.2);
  else if (G.difficulty === 'easy') score = Math.floor(score * 0.7);
  return Math.floor(score);
}

// ===================== SEED INPUT / SHARE =====================
// 分享码必须「每次点都不同」，而且不能消耗当前对局的随机流：
//   - 若用 rng()，在种子局里会得到固定码，还会让后续抽牌错位；
//   - 因此优先用 crypto.getRandomValues，退化时才用 rng()。
function generateShareSeed() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(8);
  let secure = false;
  try {
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(buf);
      secure = true;
    }
  } catch (e) {
    DIAG.error('share-seed-crypto', e);
  }
  let s = '';
  for (let i = 0; i < 8; i++) {
    const v = secure ? buf[i] : Math.floor(rng() * 256);
    s += chars[v % chars.length];
  }
  return s;
}

function seedToHash(seedStr) {
  return hashString(seedStr.toUpperCase());
}

function startDailyChallenge() {
  const rules = getDailyRules();
  currentMode = rules.mode;
  currentDifficulty = rules.difficulty;
  G_dailyChallenge = rules;

  // 每日挑战应当「同一天所有人拿到同一套随机」：用当日种子固定本局随机源。
  RNG.seed(rules.seed);
  initGame(rules.forcedClass, { seeded: true });
  G.dailyChallenge = true;
  G.dailyRules = rules;

  rules.modifiers.forEach(mod => {
    try { mod.apply(G); } catch(e) { DIAG.error('daily-modifier:' + mod.id, e); }
    log(`每日挑战规则：${mod.name} — ${mod.desc}`);
  });

  G.tutorial = false;
  generateMap(0);
  saveGame();
  hideOverlay('overlay-daily');
  showScreen('map');
  renderMap();
}

let G_dailyChallenge = null;

function showDailyChallenge() {
  const rules = getDailyRules();
  const cls = CLASSES[rules.forcedClass];
  const diff = DIFFICULTY_SETTINGS[rules.difficulty];
  const completed = isDailyCompleted();
  const progress = getDailyProgress();

  const container = document.getElementById('daily-content');
  if (!container) return;

  // 文本上下文统一转义：职业 / 难度 / 修正文案来自内置数据，但 progress.lastScore /
  // getBestDailyScore 来自 DAILY_KEY（localStorage，可被同源页面改写），必须转义。
  // cls.color 是结构值（style 属性里的颜色），来自静态数据表，不做文本转义。
  let html = `
    <div style="text-align:center;margin-bottom:16px;">
      <div style="font-size:28px;">📅 每日挑战</div>
      <div style="color:#888;font-size:13px;margin-top:4px;">${getDailyDateStr().slice(0,4)}-${getDailyDateStr().slice(4,6)}-${getDailyDateStr().slice(6,8)}</div>
    </div>
    <div style="background:rgba(0,0,0,0.4);border:1px solid var(--border);border-radius:8px;padding:14px;margin-bottom:12px;">
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
        <div style="font-size:32px;">${cls.portraitImg ? '' : escapeHtml(cls.portrait)}</div>
        <div>
          <div style="color:${cls.color};font-weight:bold;font-size:15px;">${escapeHtml(cls.name)}</div>
          <div style="font-size:11px;color:#888;">${escapeHtml(diff.name)} · ${{standard:'标准',endless:'无限',sprint:'极速'}[rules.mode]}</div>
        </div>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:10px;">
        <div style="font-size:12px;color:var(--gold);margin-bottom:6px;">特殊规则</div>
        ${rules.modifiers.map(m => `<div style="font-size:12px;color:#ccc;margin-bottom:3px;">• <span style="color:${cls.color};">${escapeHtml(m.name)}</span>：${escapeHtml(m.desc)}</div>`).join('')}
      </div>
    </div>
  `;

  if (completed) {
    html += `
      <div style="text-align:center;padding:10px;background:rgba(39,174,96,0.15);border:1px solid #27ae60;border-radius:8px;margin-bottom:12px;">
        <div style="color:#27ae60;font-size:14px;">✅ 今日已完成</div>
        <div style="color:#888;font-size:12px;margin-top:4px;">${progress.lastResult === 'victory' ? '通关' : '失败'} · 得分 ${escapeHtml(progress.lastScore || 0)}</div>
      </div>
    `;
  }

  html += `
    <div style="border-top:1px solid var(--border);padding-top:12px;margin-bottom:12px;">
      <div style="font-size:13px;color:var(--gold);margin-bottom:8px;">种子分享</div>
      <div style="display:flex;gap:8px;align-items:center;">
        <input id="seed-input" placeholder="输入种子码..." style="flex:1;background:#1a1a2e;border:1px solid var(--border);border-radius:6px;padding:8px 10px;color:#fff;font-size:13px;font-family:monospace;" />
        <button class="overlay-btn" style="padding:8px 14px;font-size:12px;min-height:36px;" onclick="importSeed()">导入</button>
      </div>
      <div style="font-size:11px;color:#666;margin-top:6px;">输入朋友的种子码可体验相同的随机序列（不含每日规则）</div>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:12px;margin-bottom:12px;">
      <div style="font-size:12px;color:#888;">历史最佳得分</div>
      <div style="font-size:20px;color:var(--gold);font-weight:bold;">${escapeHtml(getBestDailyScore())}</div>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:12px;margin-bottom:16px;">
      <div style="font-size:13px;color:var(--gold);margin-bottom:8px;">今日排行榜</div>
      ${leaderboardHtml('daily', getDailyDateStr())}
    </div>
  `;

  if (!completed) {
    html += `<button class="overlay-btn green" style="width:100%;font-size:15px;padding:12px;" onclick="startDailyChallenge()">开始每日挑战</button>`;
  } else {
    html += `<button class="overlay-btn" style="width:100%;font-size:14px;padding:10px;opacity:0.6;" disabled>今日已完成，明天再来</button>`;
  }

  container.innerHTML = html;
  showOverlay('overlay-daily');
}

function getBestDailyScore() {
  const p = getDailyProgress();
  if (!p.history || p.history.length === 0) return 0;
  return Math.max(...p.history.map(h => h.score || 0));
}

// ===================== WEEKLY CHALLENGE（M4） =====================
// ISO-8601 周编号：周一为一周开始，跨年周归属于「周四所在年份」。
// date 参数只为测试可注入，正常调用取当前时间。
function getISOWeekStr(date) {
  const src = date ? new Date(date.getTime()) : new Date();
  const y = src.getFullYear();
  const m = src.getMonth();
  const d = src.getDate();
  // 用 UTC 构造本地日期，避免 DST 影响天数差
  const target = new Date(Date.UTC(y, m, d));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}W${String(week).padStart(2, '0')}`;
}

function getWeeklyWeekStr(date) {
  return getISOWeekStr(date);
}

function getWeeklySeed(date) {
  return hashString('shadow_rift_weekly_' + getWeeklyWeekStr(date));
}

// 每周挑战：固定更高压的一周（普通/困难、2~3 条修正），种子按 ISO 周变化；
// 同周内所有人拿到同一套规则与随机序列，跨周自动换题。
function getWeeklyRules() {
  const seed = getWeeklySeed();
  return RNG.withSeed(seed, () => {
    const classKeys = Object.keys(CLASSES);
    const forcedClass = seededPick(classKeys);
    const difficulty = seededPick(['normal', 'hard', 'hard']);
    const mode = seededPick(['standard', 'standard', 'sprint']);
    const modifiers = [];
    // 目标 2~3 条不重复修正：重复抽到同一条时继续抽，保证「每周规则」不会退化成 0/1 条
    const targetMods = 2 + seededInt(2);
    let guard = 0;
    while (modifiers.length < targetMods && guard++ < 40) {
      const mod = seededPick(CHALLENGE_MOD_POOL);
      if (!modifiers.find(m => m.id === mod.id)) modifiers.push(mod);
    }
    return { seed, week: getWeeklyWeekStr(), forcedClass, difficulty, mode, modifiers };
  });
}

function getWeeklyProgress() {
  try {
    const raw = localStorage.getItem(WEEKLY_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (e) { return {}; }
}

function isWeeklyCompleted() {
  const p = getWeeklyProgress();
  return p.week === getWeeklyWeekStr() && p.completed;
}

function getWeeklyScore() {
  // 每周挑战整体压更强，分数按 1.25 倍结算
  return Math.floor(getDailyScore() * 1.25);
}

function getBestWeeklyScore() {
  const p = getWeeklyProgress();
  if (!p.history || p.history.length === 0) return 0;
  return Math.max(...p.history.map(h => h.score || 0));
}

// ===================== LOCAL LEADERBOARD（M4） =====================
const LEADERBOARD_KEY = 'shadow_rift_leaderboard';

function getLeaderboardMap() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : {};
  } catch (e) { return {}; }
}

function leaderboardSeedKey(kind, seedKey) {
  return kind + ':' + seedKey;
}

function getLeaderboard(kind, seedKey) {
  const all = getLeaderboardMap();
  const list = all[leaderboardSeedKey(kind, seedKey)];
  return Array.isArray(list) ? list : [];
}

// 记录一次排行；返回名次（1 起）与更新后的榜单。分数降序、同分先到先得，只保留 Top 10。
function recordLeaderboard(kind, seedKey, entry) {
  try {
    const all = getLeaderboardMap();
    const key = leaderboardSeedKey(kind, seedKey);
    const list = Array.isArray(all[key]) ? all[key].slice() : [];
    const row = {
      score: Math.max(0, Math.floor(Number(entry && entry.score) || 0)),
      classId: (entry && entry.classId) || '',
      className: (entry && entry.className) || '',
      difficulty: (entry && entry.difficulty) || '',
      result: (entry && entry.result) || '',
      level: Math.max(1, Math.floor(Number(entry && entry.level) || 1)),
      ts: Date.now(),
    };
    list.push(row);
    list.sort((a, b) => (b.score - a.score) || (a.ts - b.ts));
    const top = list.slice(0, 10);
    all[key] = top;
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(all));
    const rank = top.indexOf(row) + 1;
    if (rank === 1 && typeof unlockAchievement === 'function' &&
        typeof isAchievementUnlocked === 'function' && !isAchievementUnlocked('leaderboard_1')) {
      unlockAchievement('leaderboard_1');
    }
    return { rank, list: top };
  } catch (e) {
    return { rank: 0, list: [] };
  }
}

function leaderboardHtml(kind, seedKey) {
  const list = getLeaderboard(kind, seedKey);
  if (!list.length) {
    return '<div style="font-size:12px;color:#666;text-align:center;padding:6px 0;">还没有本周记录，来抢第一</div>';
  }
  const rows = list.slice(0, 5).map((row, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ('#' + (i + 1));
    return `<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#ccc;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);">` +
      `<span style="width:26px;color:var(--gold);">${medal}</span>` +
      `<span style="flex:1;">${escapeHtml(row.className || row.classId || '冒险者')}${row.result === 'victory' ? ' · 通关' : ''}</span>` +
      `<span style="color:#888;font-size:11px;">Lv.${escapeHtml(row.level)}</span>` +
      `<span style="color:var(--gold);font-weight:bold;min-width:44px;text-align:right;">${escapeHtml(row.score)}</span>` +
      `</div>`;
  }).join('');
  return rows;
}

function recordDailyLeaderboard(result, score) {
  if (!G) return;
  recordLeaderboard('daily', getDailyDateStr(), {
    score,
    classId: G.selectedClass,
    className: (typeof CLASSES !== 'undefined' && CLASSES[G.selectedClass]) ? CLASSES[G.selectedClass].name : '',
    difficulty: G.difficulty,
    result,
    level: G.level || 1,
  });
}

function startWeeklyChallenge() {
  const rules = getWeeklyRules();
  currentMode = rules.mode;
  currentDifficulty = rules.difficulty;
  G_dailyChallenge = null;

  // 同周同种子：整局随机源固定，周内所有人体验一致（与每日挑战同一套 RNG.seed 机制）
  RNG.seed(rules.seed);
  initGame(rules.forcedClass, { seeded: true });
  G.weeklyChallenge = true;
  G.weeklyRules = rules;
  G.dailyChallenge = false;

  rules.modifiers.forEach(mod => {
    try { mod.apply(G); } catch (e) { DIAG.error('weekly-modifier:' + mod.id, e); }
    log(`每周挑战规则：${mod.name} — ${mod.desc}`);
  });

  G.tutorial = false;
  generateMap(0);
  saveGame();
  hideOverlay('overlay-weekly');
  showScreen('map');
  renderMap();
  if (typeof showToast === 'function') showToast('每周挑战开始：' + getWeeklyWeekStr());
}

function showWeeklyChallenge() {
  const rules = getWeeklyRules();
  const cls = CLASSES[rules.forcedClass];
  const diff = DIFFICULTY_SETTINGS[rules.difficulty];
  const completed = isWeeklyCompleted();
  const progress = getWeeklyProgress();
  const container = document.getElementById('weekly-content');
  if (!container) return;

  let html = `
    <div style="text-align:center;margin-bottom:16px;">
      <div style="font-size:28px;">🗓️ 每周挑战</div>
      <div style="color:#888;font-size:13px;margin-top:4px;">${escapeHtml(getWeeklyWeekStr())} · 周内同种子</div>
    </div>
    <div style="background:rgba(0,0,0,0.4);border:1px solid var(--border);border-radius:8px;padding:14px;margin-bottom:12px;">
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
        <div style="font-size:32px;">${cls.portraitImg ? '' : escapeHtml(cls.portrait)}</div>
        <div>
          <div style="color:${cls.color};font-weight:bold;font-size:15px;">${escapeHtml(cls.name)}</div>
          <div style="font-size:11px;color:#888;">${escapeHtml(diff.name)} · ${{ standard: '标准', endless: '无限', sprint: '极速' }[rules.mode]}</div>
        </div>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:10px;">
        <div style="font-size:12px;color:var(--gold);margin-bottom:6px;">本周特殊规则</div>
        ${rules.modifiers.map(m => `<div style="font-size:12px;color:#ccc;margin-bottom:3px;">• <span style="color:${cls.color};">${escapeHtml(m.name)}</span>：${escapeHtml(m.desc)}</div>`).join('')}
      </div>
    </div>
  `;

  if (completed) {
    html += `
      <div style="text-align:center;padding:10px;background:rgba(39,174,96,0.15);border:1px solid #27ae60;border-radius:8px;margin-bottom:12px;">
        <div style="color:#27ae60;font-size:14px;">✅ 本周已完成</div>
        <div style="color:#888;font-size:12px;margin-top:4px;">${progress.lastResult === 'victory' ? '通关' : '失败'} · 得分 ${escapeHtml(progress.lastScore || 0)}</div>
      </div>
    `;
  }

  html += `
    <div style="border-top:1px solid var(--border);padding-top:12px;margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;">
        <div style="font-size:13px;color:var(--gold);">本周排行榜</div>
        <div style="font-size:11px;color:#666;">历史最佳 ${escapeHtml(getBestWeeklyScore())}</div>
      </div>
      <div style="margin-top:8px;">${leaderboardHtml('weekly', getWeeklyWeekStr())}</div>
    </div>
  `;

  if (!completed) {
    html += `<button class="overlay-btn green" style="width:100%;font-size:15px;padding:12px;" onclick="startWeeklyChallenge()">开始每周挑战</button>`;
  } else {
    html += `<button class="overlay-btn" style="width:100%;font-size:14px;padding:10px;opacity:0.6;" disabled>本周已完成，下周再来</button>`;
  }

  container.innerHTML = html;
  showOverlay('overlay-weekly');
}

function startCustomSeed(seedStr) {
  const seed = seedToHash(seedStr);
  currentMode = 'standard';
  currentDifficulty = 'normal';
  G_dailyChallenge = null;
  G = null;
  // 自定义种子局：整局可复现（只在这一局生效，下一局由 selectClass 恢复系统随机）
  RNG.seed(seed);

  const classKeys = Object.keys(CLASSES);
  const forcedClass = seededPick(classKeys);

  initGame(forcedClass, { seeded: true });
  G.customSeed = seedStr;
  G.tutorial = false;
  generateMap(0);
  saveGame();
  hideOverlay('overlay-daily');
  showScreen('map');
  renderMap();
  log(`自定义种子局开始：${seedStr}`);
}

function importSeed() {
  const input = document.getElementById('seed-input');
  if (!input || !input.value.trim()) {
    if (typeof showToast === 'function') showToast('请输入种子码', 'error');
    if (input) input.focus();
    return;
  }
  const seedStr = input.value.trim().toUpperCase();
  if (seedStr.length < 4) {
    if (typeof showToast === 'function') showToast('种子码至少 4 个字符', 'error');
    input.focus();
    return;
  }
  startCustomSeed(seedStr);
}

// 无 Clipboard API（file:// / 旧浏览器 / 非安全上下文）时的兜底：
// 把种子码填进输入框并全选，玩家可以直接 Ctrl+C；不再弹 prompt 阻塞页面。
function _fallbackCopySeed(seedStr) {
  const input = document.getElementById('seed-input');
  if (input) {
    input.value = seedStr;
    input.focus();
    try { input.select(); } catch (e) { /* ignore */ }
  }
  if (typeof showToast === 'function') showToast('种子码已填入输入框，请手动复制：' + seedStr);
}

function copyDailySeed() {
  const seedStr = generateShareSeed();
  const done = () => { if (typeof showToast === 'function') showToast('种子码已复制：' + seedStr, 'success'); };
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(seedStr).then(done).catch(() => _fallbackCopySeed(seedStr));
      return;
    }
  } catch (e) { /* 下面走兜底 */ }
  _fallbackCopySeed(seedStr);
}

// ===================== ACHIEVEMENT SYSTEM =====================
const ACHIEVEMENT_KEY = 'shadow_rift_achievements';
let _achievementQueue = [];
let _achievementShowing = false;

// P2-8：成就 / 统计的「内存态 + 批量落盘」
// 旧实现里每次击杀都会 getAchievements(parse) → 修改 → stringify+setItem → checkAchievements(再 parse)
// → getMetaProgress(再 parse)，一场战斗 10~30 次同步写；每个击杀都会阻塞主线程。
// 现在：高频统计只改内存（_achPending 标记脏），在战斗结束 / 节点切换(saveGame) / 页面隐藏时
// 统一 flush。读取始终以内存态为准（内存态 = 已落盘内容 + 未落盘增量），所以任何 getStat/
// getAchievements 立刻能读到最新值，语义不变。
// 若外部直接改写 ACHIEVEMENT_KEY（存档迁移 / 测试），raw 对比会发现并把外部内容重新载入，
// 避免缓存陈旧（不做「内存无条件覆盖磁盘」，否则会盖掉外部写入）。
let _achCache = null;    // 内存态成就数据（含未落盘增量）
let _achCacheRaw = null; // 与内存态对应的 localStorage 原始串（null = 无存档）
let _achPending = false; // 内存态是否有未落盘的改动

function _readStorageRaw(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

// 把未落盘的统计写回 localStorage（批量落盘入口：战斗结束 / 节点切换 / 页面隐藏）
// 返回是否真的写了一次；无脏数据时零开销（不 stringify、不 setItem）。
function flushStatWrites() {
  if (!_achPending || !_achCache) return false;
  let raw;
  try { raw = JSON.stringify(_achCache); } catch (e) { return false; }
  try { localStorage.setItem(ACHIEVEMENT_KEY, raw); } catch (e) { return false; }
  _achCacheRaw = raw;
  _achPending = false;
  return true;
}

const ACHIEVEMENTS = [
  // 通关类
  { id: 'first_victory', name: '初次通关', icon: '🏆', desc: '首次通关标准模式', hidden: false },
  { id: 'first_victory_hard', name: '硬核通关', icon: '💪', desc: '在困难难度下通关', hidden: false },
  { id: 'first_victory_heroic', name: '英雄远征', icon: '👑', desc: '在英雄难度下通关五翼', hidden: false },
  { id: 'first_victory_mythic', name: '神话终结', icon: '🌌', desc: '在神话难度下通关五翼', hidden: true },
  { id: 'first_victory_endless', name: '无尽征途', icon: '♾️', desc: '通关无限模式（3幕后继续）', hidden: false },
  { id: 'first_victory_sprint', name: '速度恶魔', icon: '⚡', desc: '通关极速模式', hidden: false },
  { id: 'all_classes', name: '全能大师', icon: '🎓', desc: '用全部9个职业各通关一次', hidden: false },
  { id: 'no_relic_run', name: '苦行僧', icon: '📿', desc: '不获得任何遗物通关', hidden: false },
  { id: 'low_hp_victory', name: '丝血通关', icon: '❤️‍🩹', desc: '以1点生命值通关', hidden: false },
  { id: 'act4_clear', name: '虚空征服者', icon: '🌟', desc: '击败第4幕Boss', hidden: false },

  // 战斗类
  { id: 'first_blood', name: '初次战斗', icon: '⚔️', desc: '完成第一场战斗', hidden: false },
  { id: 'kill_50', name: '刽子手', icon: '💀', desc: '累计击败50个敌人', hidden: false },
  { id: 'kill_200', name: '杀戮者', icon: '☠️', desc: '累计击败200个敌人', hidden: false },
  { id: 'kill_500', name: '战神', icon: '🗡️', desc: '累计击败500个敌人', hidden: false },
  { id: 'one_turn_kill', name: '一回合击杀', icon: '💥', desc: '一回合内击败一个满血敌人', hidden: false },
  { id: 'boss_one_turn', name: '秒杀首领', icon: '👑', desc: '一回合内击败Boss', hidden: true },
  { id: 'big_damage', name: '毁灭打击', icon: '🔥', desc: '单次造成15点以上伤害', hidden: false },
  { id: 'huge_damage', name: '末日之刃', icon: '🌋', desc: '单次造成30点以上伤害', hidden: true },
  { id: 'minion_army', name: '大军压境', icon: '🏰', desc: '场上同时拥有7个随从', hidden: false },
  { id: 'full_hand', name: '满手牌', icon: '🃏', desc: '手牌达到10张', hidden: false },

  // 收集类
  { id: 'first_relic', name: '初次收集', icon: '🎁', desc: '获得第一件遗物', hidden: false },
  { id: 'relic_10', name: '收藏家', icon: '💎', desc: '一局中获得10件遗物', hidden: false },
  { id: 'relic_15', name: '宝库', icon: '🏦', desc: '一局中获得15件遗物', hidden: false },
  { id: 'legendary_card', name: '传说之力', icon: '✨', desc: '获得一张传说卡牌', hidden: false },
  { id: 'all_relics', name: '遗物图鉴', icon: '📖', desc: '累计获得过20种不同遗物', hidden: true },
  // M4：图鉴 / 每周挑战 / 排行榜
  { id: 'codex_30', name: '见多识广', icon: '📚', desc: '冒险图鉴累计发现30条', hidden: false },
  { id: 'codex_all_boss', name: '首领克星', icon: '👑', desc: '击杀全部15名首领', hidden: true },
  { id: 'weekly_first', name: '每周挑战者', icon: '🗓️', desc: '通关一次每周挑战', hidden: false },
  { id: 'leaderboard_1', name: '榜上有名', icon: '🏅', desc: '登顶任意挑战的本地排行榜', hidden: true },

  // 经济类
  { id: 'rich', name: '富翁', icon: '💰', desc: '单局累计拥有100金币', hidden: false },
  { id: 'shop_50', name: '购物狂', icon: '🛒', desc: '累计在商店消费200金币', hidden: true },
  { id: 'free_upgrade', name: '白嫖王', icon: '🆓', desc: '通过事件获得5次免费升级', hidden: true },

  // 进度类
  { id: 'runs_10', name: '冒险者', icon: '🗺️', desc: '完成10次冒险', hidden: false },
  { id: 'runs_50', name: '老兵', icon: '🎖️', desc: '完成50次冒险', hidden: false },
  { id: 'runs_100', name: '百战不殆', icon: '🏅', desc: '完成100次冒险', hidden: false },
  { id: 'level_5', name: '成长之路', icon: '🌟', desc: '单局角色等级达到5级', hidden: false },
  { id: 'level_10', name: '传奇英雄', icon: '👑', desc: '单局角色等级达到10级', hidden: true },
  { id: 'meta_maxed', name: '究极强化', icon: '⭐', desc: '将任意一项局外强化升至满级', hidden: false },
  { id: 'daily_7', name: '每周挑战', icon: '📅', desc: '连续7天完成每日挑战', hidden: false },
  { id: 'daily_30', name: '坚持不懈', icon: '📆', desc: '累计完成30次每日挑战', hidden: true },

  // 特殊类
  { id: 'evolve_master', name: '进化大师', icon: '🧬', desc: '一局中进化随从20次', hidden: false },
  { id: 'poison_kill', name: '以毒攻毒', icon: '🐍', desc: '用剧毒击杀一个Boss', hidden: true },
  { id: 'comeback', name: '绝地反击', icon: '🔄', desc: '在1血时赢得一场战斗', hidden: false },
  { id: 'overkill', name: '过度击杀', icon: '💢', desc: '对敌人造成超过其生命值的过量伤害', hidden: false },
  { id: 'first_event', name: '好奇心', icon: '❓', desc: '触发第一个事件', hidden: false },
];

// 读路径统一入口：先对一下 localStorage 原始串，识别外部改写；内容没变时直接复用内存态
// （不再重复 JSON.parse）。返回的就是内存态对象本身，与旧行为一致：调用方取得后可修改再
// saveAchievements 落盘。
function getAchievements() {
  const raw = _readStorageRaw(ACHIEVEMENT_KEY);
  if (_achCache && raw === _achCacheRaw) return _achCache;
  let data;
  try {
    data = raw ? JSON.parse(raw) : { unlocked: {}, stats: {} };
  } catch (e) {
    data = { unlocked: {}, stats: {} };
  }
  _achCache = data;
  _achCacheRaw = raw;
  // 外部内容替换了内存态：以磁盘为准（未落盘增量作废，避免把外部写入覆盖掉）
  _achPending = false;
  return data;
}

// 立即落盘（成就解锁 / setStat 等低频、要求立刻持久化的路径）
function saveAchievements(data) {
  if (data) _achCache = data;
  if (!_achCache) _achCache = { unlocked: {}, stats: {} };
  let raw;
  try { raw = JSON.stringify(_achCache); } catch (e) { _achPending = true; return; }
  try { localStorage.setItem(ACHIEVEMENT_KEY, raw); } catch (e) { _achPending = true; return; }
  _achCacheRaw = raw;
  _achPending = false;
}

function unlockAchievement(id) {
  const data = getAchievements();
  if (data.unlocked[id]) return;
  const ach = ACHIEVEMENTS.find(a => a.id === id);
  if (!ach) return;
  data.unlocked[id] = Date.now();
  saveAchievements(data);
  _achievementQueue.push(ach);
  _showNextAchievement();
}

function isAchievementUnlocked(id) {
  const data = getAchievements();
  return !!data.unlocked[id];
}

function _showNextAchievement() {
  if (_achievementShowing) return;
  const ach = _achievementQueue.shift();
  if (!ach) return;
  _achievementShowing = true;

  const container = document.getElementById('achievement-notification');
  if (!container) { _achievementShowing = false; return; }

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <div style="font-size:32px;">${escapeHtml(ach.icon)}</div>
      <div>
        <div style="font-size:11px;color:var(--gold);">🏆 成就解锁</div>
        <div style="font-size:14px;font-weight:bold;color:#fff;">${escapeHtml(ach.name)}</div>
        <div style="font-size:11px;color:#aaa;">${escapeHtml(ach.desc)}</div>
      </div>
    </div>
  `;
  container.classList.add('show');

  setTimeout(() => {
    container.classList.remove('show');
    setTimeout(() => {
      _achievementShowing = false;
      _showNextAchievement();
    }, 300);
  }, 3500);
}

// Achievement stat tracking helpers
// 高频路径（每次击杀）：只改内存 + 就地做成就检查，不写盘；
// 落盘由 flushStatWrites() 在战斗结束 / 节点切换 / 页面隐藏时统一完成。
function trackStat(key, value) {
  const data = getAchievements();
  data.stats = data.stats || {};
  if (value !== undefined) {
    data.stats[key] = (data.stats[key] || 0) + value;
  } else {
    data.stats[key] = (data.stats[key] || 0) + 1;
  }
  _achPending = true;
  // 复用同一份内存态做检查，避免 checkAchievements 再 parse 一次
  checkAchievements(data);
}

function setStat(key, value) {
  const data = getAchievements();
  data.stats = data.stats || {};
  data.stats[key] = value;
  // setStat 低频且语义是「精确设置」，保持立即落盘
  saveAchievements(data);
  checkAchievements(data);
}

// 读路径：统计 = 「已落盘内容 + 尚未落盘的内存增量」，合并结果在 getAchievements 里天然成立，
// 因此批量落盘不影响读取可见性（击杀后立刻 getStat 就能读到最新值）。
function getStats() {
  const data = getAchievements();
  return Object.assign({}, data.stats || {});
}

function getStat(key) {
  const stats = getStats();
  return stats[key] || 0;
}

// dataArg 可选：高频路径把已解析/已更新的内存态直接传进来，省掉一次 getAchievements；
// 不传时行为与旧版完全一致（从存储/缓存读取）。
function checkAchievements(dataArg) {
  const data = dataArg || getAchievements();
  const stats = data.stats || {};
  const unlocked = data.unlocked || {};

  // Kill-based achievements
  if (stats.totalKills >= 50 && !unlocked.kill_50) unlockAchievement('kill_50');
  if (stats.totalKills >= 200 && !unlocked.kill_200) unlockAchievement('kill_200');
  if (stats.totalKills >= 500 && !unlocked.kill_500) unlockAchievement('kill_500');

  // Run-based achievements
  if (stats.totalRuns >= 10 && !unlocked.runs_10) unlockAchievement('runs_10');
  if (stats.totalRuns >= 50 && !unlocked.runs_50) unlockAchievement('runs_50');
  if (stats.totalRuns >= 100 && !unlocked.runs_100) unlockAchievement('runs_100');

  // 角色等级（progression.js 的 gainXp 在升级后直接调用本函数，无需等待战斗结束）
  if (typeof G !== 'undefined' && G && G.level >= 5 && !unlocked.level_5) unlockAchievement('level_5');
  if (typeof G !== 'undefined' && G && G.level >= 10 && !unlocked.level_10) unlockAchievement('level_10');

  // Shop spending
  if (stats.shopSpent >= 200 && !unlocked.shop_50) unlockAchievement('shop_50');

  // Relic diversity
  if (stats.uniqueRelics && stats.uniqueRelics.length >= 20 && !unlocked.all_relics) unlockAchievement('all_relics');

  // Daily challenges
  if (stats.dailyCompleted >= 30 && !unlocked.daily_30) unlockAchievement('daily_30');

  // Meta maxed
  const meta = getMetaProgress();
  if (meta.upgrades) {
    for (const upg of META_UPGRADES) {
      if ((meta.upgrades[upg.id] || 0) >= upg.maxLevel) {
        if (!unlocked.meta_maxed) unlockAchievement('meta_maxed');
        break;
      }
    }
  }
}

function showAchievements() {
  const data = getAchievements();
  const unlocked = data.unlocked || {};
  const container = document.getElementById('achievement-list');
  if (!container) return;

  const unlockedCount = Object.keys(unlocked).length;
  const totalCount = ACHIEVEMENTS.length;

  document.getElementById('achievement-count').textContent = `${unlockedCount} / ${totalCount}`;

  const frag = document.createDocumentFragment();
  ACHIEVEMENTS.forEach(ach => {
    const isUnlocked = !!unlocked[ach.id];
    const row = document.createElement('div');
    row.style.cssText = `display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--border);border-radius:8px;background:rgba(0,0,0,0.3);${isUnlocked ? '' : 'opacity:0.5;'}`;
    row.innerHTML = `
      <div style="font-size:24px;${isUnlocked ? '' : 'filter:grayscale(1);'}">${escapeHtml(isUnlocked ? ach.icon : (ach.hidden ? '❓' : ach.icon))}</div>
      <div style="flex:1;">
        <div style="font-size:13px;color:${isUnlocked ? 'var(--gold)' : '#666'};font-weight:bold;">${escapeHtml(isUnlocked ? ach.name : (ach.hidden ? '隐藏成就' : ach.name))}</div>
        <div style="font-size:11px;color:#888;">${escapeHtml(isUnlocked ? ach.desc : (ach.hidden ? '满足特定条件解锁' : ach.desc))}</div>
      </div>
      <div style="font-size:18px;">${isUnlocked ? '✅' : '🔒'}</div>
    `;
    frag.appendChild(row);
  });
  container.replaceChildren(frag);
  showOverlay('overlay-achievements');
}

function closeAchievements() { hideOverlay('overlay-achievements'); }

// ===================== ANALYTICS (P2-5) =====================
const ANALYTICS_KEY = 'shadow_rift_analytics';

function getAnalytics() {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    if (!raw) return _defaultAnalytics();
    return JSON.parse(raw);
  } catch(e) { return _defaultAnalytics(); }
}

function _defaultAnalytics() {
  return {
    classPicks: {},
    classWins: {},
    modePicks: { standard: 0, endless: 0, sprint: 0 },
    difficultyPicks: { easy: 0, normal: 0, hard: 0 },
    totalRuns: 0,
    victories: 0,
    defeats: 0,
    avgActsReached: 0,
    totalActsReached: 0,
    cardUsage: {},
    cardWinRate: {},
    relicUsage: {},
    eventChoices: {},
    sessionStart: Date.now(),
    playTimeMs: 0,
  };
}

function trackEvent(category, key, value) {
  const a = getAnalytics();
  switch(category) {
    case 'class_pick':
      a.classPicks[key] = (a.classPicks[key] || 0) + 1;
      break;
    case 'class_win':
      a.classWins[key] = (a.classWins[key] || 0) + 1;
      break;
    case 'mode_pick':
      a.modePicks[key] = (a.modePicks[key] || 0) + 1;
      break;
    case 'difficulty_pick':
      a.difficultyPicks[key] = (a.difficultyPicks[key] || 0) + 1;
      break;
    case 'card_played':
      a.cardUsage[key] = (a.cardUsage[key] || 0) + 1;
      break;
    case 'relic_get':
      a.relicUsage[key] = (a.relicUsage[key] || 0) + 1;
      break;
    case 'event_choice':
      a.eventChoices[key] = (a.eventChoices[key] || 0) + 1;
      break;
    case 'run_end':
      a.totalRuns++;
      if (value === 'victory') a.victories++; else a.defeats++;
      a.totalActsReached += G ? G.act : 0;
      a.avgActsReached = a.totalActsReached / a.totalRuns;
      break;
    case 'play_time':
      a.playTimeMs += value || 0;
      break;
  }
  try { localStorage.setItem(ANALYTICS_KEY, JSON.stringify(a)); } catch(e) {}
}

function exportAnalytics() {
  const a = getAnalytics();
  const summary = {
    totalRuns: a.totalRuns,
    winRate: a.totalRuns > 0 ? (a.victories / a.totalRuns * 100).toFixed(1) + '%' : 'N/A',
    avgActsReached: (a.avgActsReached || 0).toFixed(2),
    topClass: _getTopKey(a.classPicks),
    topCard: _getTopKey(a.cardUsage),
    topRelic: _getTopKey(a.relicUsage),
    playTimeMin: Math.floor((a.playTimeMs || 0) / 60000),
  };
  return JSON.stringify(summary, null, 2);
}

function _getTopKey(obj) {
  let max = 0, top = 'N/A';
  for (const [k, v] of Object.entries(obj)) {
    if (v > max) { max = v; top = k; }
  }
  return `${top} (${max})`;
}

// 页面隐藏 / 卸载时把未落盘的统计写回：
// - visibilitychange → document.hidden：PC 切标签 / 最小化、移动端切后台都会触发；
// - pagehide：刷新 / 关闭 / 前进后退（比 beforeunload 更可靠，移动端也不被忽略）。
// 这样批量窗口不会超过「一次战斗 / 一次节点切换 / 一次页面离开」，不改变持久化语义。
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushStatWrites();
  });
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pagehide', () => { flushStatWrites(); });
}

// Initialize on load
checkAchievements();

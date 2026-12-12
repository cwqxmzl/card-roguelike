/* card-roguelike — meta module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== TUTORIAL =====================
const TUTORIAL_STEPS = [
  { icon: '⚔️', title: '欢迎来到暗影裂境', text: '这是一款卡牌肉鸽冒险游戏。你将操控英雄穿越五翼冒险，击败敌人、收集卡牌和遗物、最终挑战裂境之主！' },
  { icon: '💎', title: '法力水晶', text: '每回合开始获得法力水晶（第1回合1个，之后每回合+1，上限10）。打出卡牌需要消耗法力，合理分配法力是关键！' },
  { icon: '🃏', title: '打出卡牌', text: '点击手牌中的卡牌即可打出。随从需要等下回合才能攻击；法术立即生效；武器装备后让英雄可以攻击。' },
  { icon: '🗡️', title: '攻击敌人', text: '点击自己的随从选中后，再点击敌方随从或英雄进行攻击。装备武器后英雄也可直接攻击。注意：有嘲讽随从时必须先消灭嘲讽！' },
  { icon: '⏭️', title: '结束回合', text: '操作完毕后点击右下角"结束回合"按钮，轮到敌方行动。敌方意图会显示在上方，提前规划应对策略。' },
  { icon: '📖', title: '冒险者手册', text: '· 长按或右键卡牌/随从 → 查看详细信息\n· 点击遗物图标 → 查看遗物效果\n· 📚查看抽牌堆 · 🗑️查看弃牌堆\n· 右侧战斗日志记录每一步操作\n· 战斗胜利后别忘了选择奖励来强化牌组！' },
  { icon: '⚡', title: '进化（新机制）', text: '拥有"进化"标识的随从，出场时头上会出现金色⚡按钮。点击即可进化：该随从+2/+2并获得专属进化效果（伤害/召唤/增益等）。每场战斗限用2次，进化后本回合即可攻击！' },
  { icon: '💫', title: '复生（新机制）', text: '拥有"复生"标识的随从被击败后会以部分生命值复活一次。合理利用复生随从能为你争取巨大场面优势！' },
  { icon: '🔍', title: '发现（新机制）', text: '带有"发现"效果的法术会弹出3张候选卡牌，从中选择1张直接加入手牌。发现是获取关键卡牌的最佳途径！' },
  { icon: '🔁', title: '回响（新机制）', text: '带有"回响"标识的卡牌打出后会回到手牌，本回合可以再次打出（每张只回响一次）。配合低费效果能打出惊人连击！' },
  { icon: '⛓️', title: '连锁（新机制）', text: '带有"连锁"标识的卡牌会在你本回合打出第N张卡牌时触发额外效果。规划好出牌顺序，让连锁效果最大化！' },
  { icon: '📈', title: '魔力增幅（新机制）', text: '带有"魔力增幅"标识的法术，每当你使用一张法术牌，它的费用就-1（有上限）。前期多用法术，后期就能低费打出强力大法术！' },
  { icon: '🧭', title: '检索（新机制）', text: '带有"检索"效果的法术会从你的牌库中定向抽取指定类型的牌（如随从、法术、野兽、低费牌等）直接加入手牌。检索是构筑关键卡组的核心手段，务必善用牌库！' },
  { icon: '🐾', title: '种族体系（新机制）', text: '卡牌带有种族标签：野兽、元素、机械、龙、鱼人、恶魔。同种族卡牌之间存在协同效果（如"你的野兽+1/+1"）。收集同种族卡牌能打出强大的体系combo！' },
  { icon: '🎮', title: '游戏模式', text: '· 标准模式：经典五翼通关（幽暗密林 → 熔火深渊 → 霜寂荒原 → 虚空回廊 → 星界终局）  · 无限模式：第5翼后无尽轮回，敌人每轮+18%生命/+12%攻击，可无限刷取碎晶  · 极速模式：双翼速通，初始+20%生命和25金币，适合快速体验' },
  { icon: '🎓', title: '教学关', text: '首次冒险会先进入2个教学战斗，跟着引导横幅学习打牌、随从、英雄技能和法术的用法。教学完成后将使用你的完整卡组正式冒险！' },
  { icon: '🏆', title: '局外成长（裂境碎晶）', text: '击败首领、通关或挑战失败都会获得💎裂境碎晶。在主菜单点击"裂境强化"可以永久升级：初始生命、初始金币、稀有奖励概率等，让每一次冒险都更强！' },
  { icon: '❓', title: '卡牌类型与稀有度', text: '· 随从：召唤上场，下回合可攻击 · 法术：立即生效，可分为伤害/治疗/增益/检索等 · 武器：装备后英雄可攻击，有耐久度 · 稀有度：普通→稀有→史诗→传说，越稀有通常越强力，奖励选择中传说卡出现率较低' },
  { icon: '⚡', title: '战斗小贴士', text: '· 关注敌方意图（攻击/防御/技能）提前规划 · 嘲讽随从保护英雄，潜行随从不会被打 · 圣盾抵挡一次伤害，风怒可攻击两次，剧毒秒杀被击中的随从 · 冲锋随从当回合即可攻击 · 手牌最多10张，抽牌溢出会弃置' },
];

let tutorialStep = 0;

function showTutorial() {
  tutorialStep = 0;
  renderTutorialStep();
  showOverlay('overlay-tutorial');
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[tutorialStep];
  if (!step) { skipTutorial(); return; }
  document.getElementById('tutorial-step-indicator').textContent = `${tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
  document.getElementById('tutorial-icon').textContent = step.icon;
  document.getElementById('tutorial-title').textContent = step.title;
  document.getElementById('tutorial-text').textContent = step.text;
  const nextBtn = document.getElementById('tutorial-next-btn');
  nextBtn.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? '开始冒险' : '下一步';
}

function nextTutorialStep() {
  tutorialStep++;
  if (tutorialStep >= TUTORIAL_STEPS.length) {
    skipTutorial();
  } else {
    renderTutorialStep();
  }
}

function skipTutorial() {
  hideOverlay('overlay-tutorial');
  localStorage.setItem('tutorialSeen', '1');
}

// ===================== DIFFICULTY SYSTEM =====================
let currentDifficulty = 'normal';
let currentChallenge = [];

function toggleChallenge(modId) {
  const idx = currentChallenge.indexOf(modId);
  if (idx >= 0) currentChallenge.splice(idx, 1);
  else currentChallenge.push(modId);
  document.querySelectorAll('.challenge-btn').forEach(btn => {
    btn.classList.toggle('active', currentChallenge.includes(btn.dataset.challenge));
  });
  playSfx('click');
}

let currentMode = 'standard';

function selectMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.difficulty-btn[data-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

const DIFFICULTY_SETTINGS = {
  easy:   { name: '简单', enemyHpMult: 0.8, enemyAtkMult: 0.8, goldMult: 1.2, startGold: 30, hpMult: 1.1, shardMult: 0.7, unlock: 'always', bossPowerBonus: 0 },
  normal: { name: '普通', enemyHpMult: 1.0, enemyAtkMult: 1.0, goldMult: 1.0, startGold: 0,  hpMult: 1.0, shardMult: 1.0, unlock: 'always', bossPowerBonus: 0 },
  hard:   { name: '困难', enemyHpMult: 1.2, enemyAtkMult: 1.15, goldMult: 0.8, startGold: -15, hpMult: 0.9, shardMult: 1.5, unlock: 'always', bossPowerBonus: 0 },
  // M3 高阶难度：通关一次任意难度解锁英雄；英雄难度通关后解锁神话。
  // bossPowerBonus = Boss 英雄技能 / 阶段技能的 every 缩短值（下限 1），让 Boss 机制真正变凶。
  heroic: { name: '英雄', enemyHpMult: 1.3, enemyAtkMult: 1.18, goldMult: 1.1, startGold: -10, hpMult: 0.95, shardMult: 2.0, unlock: 'victory', bossPowerBonus: 1 },
  mythic: { name: '神话', enemyHpMult: 1.55, enemyAtkMult: 1.3, goldMult: 1.2, startGold: -20, hpMult: 0.9, shardMult: 2.75, unlock: 'heroic', bossPowerBonus: 2 },
};

// 难度解锁状态：heroic 需要至少通关一次任意难度；mythic 需要至少通关一次英雄难度。
function isDifficultyUnlocked(diff) {
  const d = DIFFICULTY_SETTINGS[diff];
  if (!d) return false;
  if (d.unlock === 'victory') {
    const meta = getMetaProgress();
    return (meta.victories || 0) >= 1 || (meta.heroicClears || 0) >= 1;
  }
  if (d.unlock === 'heroic') {
    const meta = getMetaProgress();
    return (meta.heroicClears || 0) >= 1;
  }
  return true;
}

function difficultyLockHint(diff) {
  const d = DIFFICULTY_SETTINGS[diff];
  if (!d) return '';
  if (d.unlock === 'heroic') return '通关一次英雄难度后解锁「神话」';
  if (d.unlock === 'victory') return '通关一次冒险后解锁「英雄」难度';
  return '';
}

// 难度按钮的统一渲染：锁定态 / 当前选中态 / 文案与 aria 都从这里派生。
// 模板里有 5 个按钮；如果当前难度因重置进度而重新锁定，自动回落到「普通」。
function renderDifficultyButtons() {
  const buttons = document.querySelectorAll('.difficulty-btn[data-diff]');
  if (!buttons.length) return;
  if (!isDifficultyUnlocked(currentDifficulty)) currentDifficulty = 'normal';
  buttons.forEach((btn) => {
    const diff = btn.dataset.diff;
    const unlocked = isDifficultyUnlocked(diff);
    const active = diff === currentDifficulty;
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    const label = unlocked ? t('difficulty.' + diff) : '🔒 ' + DIFFICULTY_SETTINGS[diff].name;
    btn.textContent = label;
    btn.title = unlocked ? '' : difficultyLockHint(diff);
  });
}

function selectDifficulty(diff) {
  if (!DIFFICULTY_SETTINGS[diff]) return;
  if (!isDifficultyUnlocked(diff)) {
    if (typeof showToast === 'function') showToast(difficultyLockHint(diff), 'error');
    return;
  }
  currentDifficulty = diff;
  renderDifficultyButtons();
  playSfx('click');
}

function applyDifficulty() {
  const d = DIFFICULTY_SETTINGS[currentDifficulty];
  if (!d) return;
  G.difficulty = currentDifficulty;
  G.challengeMods = currentChallenge.slice();
  if (currentChallenge.includes('challenge_anemia')) {
    G.player.maxHp = Math.floor(G.player.maxHp * 0.8);
    G.player.hp = G.player.maxHp;
  }
  if (currentChallenge.includes('challenge_poverty')) {
    G.gold = Math.max(0, G.gold - 30);
  }
  if (currentChallenge.includes('challenge_cursed')) {
    ['curse_decrepit', 'curse_wound'].forEach(cid => {
      const cd = getCardData(cid);
      if (cd) G.player.deck.push({ ...cd, uid: uid() });
    });
  }
  if (currentChallenge.includes('challenge_feeble')) {
    G.player.maxMana = Math.max(1, (G.player.maxMana || 3) - 1);
    G.player.mana = Math.min(G.player.mana || 0, G.player.maxMana);
  }
  G.player.maxHp = Math.floor(G.player.maxHp * d.hpMult);
  G.player.hp = G.player.maxHp;
  G.gold = Math.max(0, G.gold + d.startGold);
  // 极速模式：单幕浓缩资源
  if (currentMode === 'sprint') {
    G.player.maxHp = Math.floor(G.player.maxHp * 1.2);
    G.player.hp = G.player.maxHp;
    G.gold += 25;
  }
}

// ===================== SETTINGS SYSTEM =====================
let SETTINGS = {
  music: false,
  sfx: true,
  animations: true,
  autolog: false,
};

const SETTINGS_KEY = 'shadow_rift_settings';

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) SETTINGS = { ...SETTINGS, ...JSON.parse(raw) };
  } catch(e) {}
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch(e) {}
}

// Animation pacing: when "战斗动画" is off, reduce battle pacing delays to 0.
// When fast-forward is active, halve the delay.
function animDelay(ms) {
  if (!SETTINGS.animations) return 0;
  if (G && G.fastForward) return Math.max(0, Math.floor(ms / 2));
  return ms;
}

// 把「战斗动画」开关同步到根节点 class：关闭时 CSS 里的装饰性动画 / 过渡完全不启动，
// 既省 CPU 也避免低端机在动画关闭后仍有残留动效（比只把 pacing 延时置 0 更彻底）。
function applyAnimationSetting() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.classList.toggle('animations-off', !SETTINGS.animations);
}

function showSettings() {
  loadSettings();
  // 语言切换入口就在本面板：打开前按当前语言刷新一遍静态文案，避免外部改了语言但面板仍是旧文
  if (typeof applyI18n === 'function') applyI18n();
  document.getElementById('setting-music').classList.toggle('on', SETTINGS.music);
  document.getElementById('setting-sfx').classList.toggle('on', SETTINGS.sfx);
  document.getElementById('setting-animations').classList.toggle('on', SETTINGS.animations);
  document.getElementById('setting-autolog').classList.toggle('on', SETTINGS.autolog);
  showOverlay('overlay-settings');
}

function closeSettings() { hideOverlay('overlay-settings'); }

function toggleSetting(key) {
  SETTINGS[key] = !SETTINGS[key];
  saveSettings();
  const el = document.getElementById('setting-' + key);
  if (el) el.classList.toggle('on', SETTINGS[key]);
  if (key === 'music') {
    if (SETTINGS.music) playMusic(); else stopMusic();
  }
  if (key === 'animations') {
    applyAnimationSetting();
  }
  // 「自动战斗日志」在战斗中切换要立刻生效（否则又是一个「点了没反应」的开关）
  if (key === 'autolog' && typeof applyBattleLogSetting === 'function') {
    applyBattleLogSetting();
  }
  playSfx('click');
}

function resetMetaProgress() {
  // 不再使用原生 confirm()/alert()：阻塞主线程、样式不可控、移动端体验差。
  // 改为页面内确认弹窗 + 非阻塞 Toast；确认后才真正清档。
  if (typeof showConfirm !== 'function') return;
  showConfirm(
    typeof t === 'function' ? t('confirm.reset_title') : '重置所有局外进度？',
    typeof t === 'function' ? t('confirm.reset_desc') : '裂境碎晶与全部永久升级都会被清除，且无法撤销。',
    typeof t === 'function' ? t('confirm.reset_yes') : '确认重置',
    function () {
      try { localStorage.removeItem(META_KEY); } catch(e) { /* ignore */ }
      _metaCache = null;
      _metaCacheRaw = null;
      updateMainMenu();
      if (typeof showToast === 'function') showToast('局外进度已重置', 'success');
    }
  );
}

// ===================== SOUND EFFECTS =====================
function playSfx(type) {
  if (!SETTINGS.sfx) return;
  initAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  
  switch(type) {
    case 'click':
      osc.frequency.value = 600; osc.type = 'sine';
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.08);
      osc.start(now); osc.stop(now + 0.08);
      break;
    case 'play':
      osc.frequency.value = 440; osc.type = 'triangle';
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
      break;
    case 'attack':
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);
      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.1);
      osc.start(now); osc.stop(now + 0.1);
      break;
    case 'heal':
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
      break;
    case 'death':
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.3);
      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      osc.start(now); osc.stop(now + 0.3);
      break;
    case 'victory':
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.1);
        g.gain.linearRampToValueAtTime(0.08, now + i * 0.1 + 0.02);
        g.gain.linearRampToValueAtTime(0, now + i * 0.1 + 0.15);
        o.start(now + i * 0.1); o.stop(now + i * 0.1 + 0.15);
      });
      break;
    case 'defeat':
      const dnotes = [400, 350, 300, 200];
      dnotes.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'sawtooth'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.15);
        g.gain.linearRampToValueAtTime(0.06, now + i * 0.15 + 0.02);
        g.gain.linearRampToValueAtTime(0, now + i * 0.15 + 0.2);
        o.start(now + i * 0.15); o.stop(now + i * 0.15 + 0.2);
      });
      break;
    case 'evolve':
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(900, now + 0.25);
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      osc.start(now); osc.stop(now + 0.3);
      break;
    case 'rebirth':
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.2);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      osc.start(now); osc.stop(now + 0.25);
      break;
    case 'discover':
      [660, 880, 1320].forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.08);
        g.gain.linearRampToValueAtTime(0.07, now + i * 0.08 + 0.02);
        g.gain.linearRampToValueAtTime(0, now + i * 0.08 + 0.12);
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.12);
      });
      break;
    // 升级：上行琶音 + 低音铺底，和普通点击音明显区分
    case 'levelup':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.07);
        g.gain.linearRampToValueAtTime(0.09, now + i * 0.07 + 0.02);
        g.gain.linearRampToValueAtTime(0, now + i * 0.07 + 0.22);
        o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.24);
      });
      (function () {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'sine'; o.frequency.value = 130.81;
        g.gain.setValueAtTime(0.05, now);
        g.gain.linearRampToValueAtTime(0, now + 0.5);
        o.start(now); o.stop(now + 0.52);
      })();
      break;
    // 选中成长祝福：短促双音确认
    case 'perk':
      [783.99, 1174.66].forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * 0.06);
        g.gain.linearRampToValueAtTime(0.07, now + i * 0.06 + 0.015);
        g.gain.linearRampToValueAtTime(0, now + i * 0.06 + 0.2);
        o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.22);
      });
      break;
  }
}

function returnToMenu() {
  hideOverlay('overlay-gameover');
  hideOverlay('overlay-victory');
  updateMainMenu();
  showScreen('menu');
}
function log(msg) {
  if (G && G.battle) addBattleLog(msg, 'system');
  if (G && G.eventLog) G.eventLog.push(msg);
}

// ===================== SAVE SYSTEM =====================
const SAVE_KEY = 'shadow_rift_save';
const META_KEY = 'shadow_rift_meta';

// P2-8：上一次写入存档的完整序列化串，用来识别「内容没变」的重复 saveGame。
// 只做写盘去重：内容相同且存储里仍是同一份时跳过 setItem（同步写是主开销）；
// 不做「廉价哈希跳过 stringify」——任何比全量序列化便宜的指纹都无法证明卡牌/地图图
// 完全没变，漏判会写出过期存档（丢进度），风险远大于那点 CPU。
let _lastSaveRaw = null;

function saveGame() {
  if (!G || !G.map) return;
  try {
    // saveGame 是所有进度保存的唯一入口（节点切换 / 地图推进 / 开新局），
    // 顺手把批量统计落盘，保证「节点切换时统计已持久化」。
    if (typeof flushStatWrites === 'function') flushStatWrites();
    const state = {
      act: G.act,
      mode: G.mode,
      selectedClass: G.selectedClass,
      map: G.map,
      player: {
        hp: G.player.hp, maxHp: G.player.maxHp, armor: G.player.armor,
        deck: G.player.deck,
        heroPower: G.player.heroPower,
        portrait: G.player.portrait,
        portraitImg: G.player.portraitImg,
      },
      gold: G.gold,
      relics: G.relics,
      difficulty: G.difficulty,
      // 每日挑战 / 挑战词条 / 自定义种子局的状态必须随存档保存，
      // 否则「存档 → 继续游戏」后会静默退化成普通对局（每日结算、词条倍率、种子复现全部丢失）。
      dailyChallenge: !!G.dailyChallenge,
      // M4：每周挑战标记（周规则效果已在开局应用，续档只需恢复「这是每周挑战」）
      weeklyChallenge: !!G.weeklyChallenge,
      challengeMods: G.challengeMods || [],
      // 冒险模式 2.0 M2：伙伴（被动天赋已并入 relics，这里保存展示信息与重选追溯）
      companion: G.companion || null,
      // 冒险模式 2.0 M2：异变（整局规则修正）必须随存档保存，否则续档后异变失效
      anomaly: G.anomaly || null,
      customSeed: G.customSeed || null,
      // 每日挑战修正落下的消费标志，读档后也要继续生效
      goldMult: G.goldMult || 1,
      noRelics: !!G.noRelics,
      attackBonus: G.attackBonus || 0,
      manaBoost: G.manaBoost || 0,
      // 角色等级 / 经验 / 成长祝福（含未选择的升级次数）：读档后未选的祝福会重新弹出，
      // 不能静默丢失一次升级；perks 只保存 effect id → 层数的白名单数字。
      level: G.level || 1,
      xp: G.xp || 0,
      perks: G.perks || {},
      pendingPerks: G.pendingPerks || 0,
      // 第17轮：存档携带本局数值快照，跨版本更新不影响进行中的对局
      numericSnapshot: getNumericSnapshot(),
      saveVersion: NumericConfig.SAVE_VERSION,
    };
    const raw = JSON.stringify(state);
    if (raw === _lastSaveRaw) {
      // 内容与上次写入完全一致：只确认存储里仍是这一份，是则跳过写盘。
      // （clearSave / 外部直接改写后这里会检测到差异并照常重写，不会留下空档）
      let current = null;
      try { current = localStorage.getItem(SAVE_KEY); } catch (e) { current = null; }
      if (current === raw) return;
    }
    localStorage.setItem(SAVE_KEY, raw);
    _lastSaveRaw = raw;
  } catch(e) { /* error handled */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    // 刚读到的存档就是「已落盘内容」，后续内容不变的 saveGame 可以直接跳过
    _lastSaveRaw = raw;
    return state;
  } catch(e) { return null; }
}

function hasSave() {
  return !!localStorage.getItem(SAVE_KEY);
}

function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  _lastSaveRaw = null;
}

function continueRun() {
  const state = loadGame();
  if (!state) return;
  // 第17轮：恢复本局数值快照（老对局保持老值）
  restoreNumericSnapshot(state.numericSnapshot);
  G = {
    act: state.act,
    mode: state.mode || 'endless',
    selectedClass: state.selectedClass,
    map: state.map,
    currentNode: null,
    player: {
      hp: state.player.hp, maxHp: state.player.maxHp, armor: state.player.armor,
      deck: state.player.deck, hand: [], drawPile: [], discardPile: [],
      minions: [], weapon: null,
      maxMana: 0, mana: 0, overload: 0,
      heroPower: state.player.heroPower,
      spellPower: 0,
      portrait: state.player.portrait,
      portraitImg: state.player.portraitImg,
    },
    enemy: null,
    battle: null,
    gold: state.gold,
    relics: state.relics || [],
    difficulty: state.difficulty,
    // 恢复每日挑战 / 挑战词条 / 自定义种子局状态（与 saveGame 白名单一一对应）
    dailyChallenge: !!state.dailyChallenge,
    weeklyChallenge: !!state.weeklyChallenge,
    challengeMods: state.challengeMods || [],
    // 冒险模式 2.0 M2：旧存档没有伙伴字段时回落到 null（不影响对局）
    companion: state.companion || null,
    anomaly: state.anomaly || null,
    customSeed: state.customSeed || null,
    // 恢复每日挑战修正的消费标志
    goldMult: state.goldMult || 1,
    noRelics: !!state.noRelics,
    attackBonus: state.attackBonus || 0,
    manaBoost: state.manaBoost || 0,
    // 恢复角色等级 / 经验 / 成长祝福（老存档没有这些字段时回落到 1 级 0 经验）
    level: state.level || 1,
    xp: state.xp || 0,
    perks: state.perks || {},
    pendingPerks: state.pendingPerks || 0,
    pendingUpgrade: false,
    shopInventory: null,
    eventLog: null,
  };
  G.player.spellPower = hasRelic('spell_power') ? 1 : 0;
  // 等级字段可能被外部改写 / 来自旧存档：收敛到合法区间，并补算溢出经验对应的等级
  if (typeof normalizeLevelState === 'function') normalizeLevelState();
  showScreen('map');
  renderMap();
  // 读档后仍有未选择的升级：立即弹出三选一，避免玩家「读档即少一次成长」
  if (G.pendingPerks > 0 && typeof showLevelUp === 'function') showLevelUp();
}

function challengeModDetailHtml() {
  if (!G || !G.challengeMods || !G.challengeMods.length) return '';
  let bonus = 0;
  const parts = [];
  G.challengeMods.forEach(id => {
    const mod = CHALLENGE_MODS.find(x => x.id === id);
    if (mod) { bonus += mod.shardBonus; parts.push(escapeHtml(mod.name) + ' +' + mod.shardBonus.toFixed(1)); }
  });
  let endlessNote = '';
  if (G.mode === 'endless') {
    const extra = Math.min(1.0, G.act * 0.1);
    if (extra > 0) { bonus += extra; parts.push('无尽深层 +' + extra.toFixed(1)); endlessNote = '（每幕+0.1，上限+1.0）'; }
  }
  return `<br><span style="color:#8ab4ff;font-size:12px;">词条倍率：${parts.join(' · ')} = +${bonus.toFixed(1)}，总倍率 ×${(1 + bonus).toFixed(2)}${endlessNote}</span>`;
}

// P2-8：局外进度（META_KEY）也做一层轻量缓存。
// checkAchievements 每次都会读 meta 判断「究极强化」；旧实现每个击杀都 parse 一次。
// 这里用「原始串比对」保持语义：内容没变就直接复用已解析对象（省 parse），
// 写入路径（saveMetaProgress / buyMetaUpgrade / resetMetaProgress）负责失效，
// 外部直接改写 META_KEY（存档迁移 / 测试）会被 raw 差异检测到并重新解析。
let _metaCache = null;
let _metaCacheRaw = null;

function _defaultMetaProgress() {
  return { totalRuns: 0, victories: 0, classWins: {}, shards: 0, upgrades: {} };
}

function saveMetaProgress(result) {
  try {
    let meta = {};
    const raw = localStorage.getItem(META_KEY);
    if (raw) meta = JSON.parse(raw);
    meta.totalRuns = (meta.totalRuns || 0) + 1;
    let shards = 0;
    if (result === 'victory') {
      meta.victories = (meta.victories || 0) + 1;
      shards = 8 + G.act * 3;
      const cls = G ? G.selectedClass : null;
      if (cls) {
        meta.classWins = meta.classWins || {};
        meta.classWins[cls] = (meta.classWins[cls] || 0) + 1;
      }
      // M3：高阶难度通关计数（英雄 / 神话；神话同时计入英雄清关，保持解锁链单调）
      if (G && G.difficulty === 'heroic') meta.heroicClears = (meta.heroicClears || 0) + 1;
      if (G && G.difficulty === 'mythic') {
        meta.mythicClears = (meta.mythicClears || 0) + 1;
        meta.heroicClears = (meta.heroicClears || 0) + 1;
      }
    } else {
      shards = 2 + Math.floor(G.act * 1.5);
    }
    // Apply difficulty shard multiplier
    if (G && G.difficulty) {
      const d = DIFFICULTY_SETTINGS[G.difficulty];
      if (d) shards = Math.floor(shards * d.shardMult);
    }
    // 挑战词条碎晶倍率（第34轮）
    if (G && G.challengeMods && G.challengeMods.length) {
      const modBonus = G.challengeMods.reduce((sum, id) => {
        const mod = CHALLENGE_MODS.find(x => x.id === id);
        return sum + (mod ? mod.shardBonus : 0);
      }, 0);
      let totalBonus = modBonus;
      if (G.mode === 'endless') totalBonus += Math.min(1.0, G.act * 0.1);
      shards = Math.floor(shards * (1 + totalBonus));
    }
    // 每日挑战碎晶翻倍（第33轮）
    if (G && G.dailyChallenge) shards = Math.floor(shards * 2);
    // M4：每周挑战碎晶 ×1.5（与每日可叠加时按先后顺序取整，保持整数）
    if (G && G.weeklyChallenge) shards = Math.floor(shards * 1.5);
    // 异变「凶兆」：高风险换取碎晶 +25%
    if (G && typeof hasAnomaly === 'function' && hasAnomaly('anomaly_omen')) shards = Math.floor(shards * 1.25);
    meta.shards = (meta.shards || 0) + shards;
    meta.lastShards = shards;
    const out = JSON.stringify(meta);
    localStorage.setItem(META_KEY, out);
    _metaCache = meta;
    _metaCacheRaw = out;
  } catch(e) { /* error handled */ }
}

function getMetaProgress() {
  const raw = (function () { try { return localStorage.getItem(META_KEY); } catch (e) { return null; } })();
  if (_metaCache && raw === _metaCacheRaw) return _metaCache;
  let data;
  try {
    data = raw ? JSON.parse(raw) : _defaultMetaProgress();
  } catch(e) { data = _defaultMetaProgress(); }
  _metaCache = data;
  _metaCacheRaw = raw;
  return data;
}

// 第9轮：读取某项局外强化的当前等级（供战斗/事件按等级生效）
function metaLevel(id) {
  try {
    const m = getMetaProgress();
    return m.upgrades?.[id] || 0;
  } catch(e) { return 0; }
}

// ===================== 冒险模式 2.0：图鉴 / 翼通关记录 =====================
// 只更新局外 meta 的增量计数，不改变 totalRuns / victories 等既有统计语义。
function persistMetaProgress(meta) {
  try {
    const out = JSON.stringify(meta);
    localStorage.setItem(META_KEY, out);
    _metaCache = meta;
    _metaCacheRaw = out;
  } catch (e) { /* 存储不可用时静默降级，不影响对局 */ }
}

function recordBossKill(bossId) {
  if (!bossId) return;
  try {
    const meta = getMetaProgress();
    meta.bossKills = meta.bossKills || {};
    meta.bossKills[bossId] = (meta.bossKills[bossId] || 0) + 1;
    persistMetaProgress(meta);
    // M4：首领图鉴集齐 → 成就（BOSSES 尚未定义时静默跳过，保持加载顺序安全）
    if (typeof BOSSES !== 'undefined' && Array.isArray(BOSSES) &&
        typeof unlockAchievement === 'function' && typeof isAchievementUnlocked === 'function' &&
        !isAchievementUnlocked('codex_all_boss') &&
        Object.keys(meta.bossKills).length >= BOSSES.length) {
      unlockAchievement('codex_all_boss');
    }
  } catch (e) { /* ignore */ }
}

function recordWingClear(wingId) {
  if (!wingId) return;
  try {
    const meta = getMetaProgress();
    meta.wingClears = meta.wingClears || {};
    meta.wingClears[wingId] = (meta.wingClears[wingId] || 0) + 1;
    persistMetaProgress(meta);
  } catch (e) { /* ignore */ }
}

function wingClearCount() {
  try {
    const clears = getMetaProgress().wingClears || {};
    return Object.keys(clears).filter((id) => clears[id] > 0).length;
  } catch (e) { return 0; }
}

function showMetaShop() {
  const meta = getMetaProgress();
  document.getElementById('meta-shards').textContent = meta.shards || 0;
  const container = document.getElementById('meta-upgrades');
  const frag = document.createDocumentFragment();
  META_UPGRADES.forEach(upg => {
    const level = meta.upgrades?.[upg.id] || 0;
    const maxed = level >= upg.maxLevel;
    const cost = maxed ? 0 : upg.costs[level];
    const canBuy = !maxed && (meta.shards || 0) >= cost;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--border);border-radius:8px;background:rgba(0,0,0,0.3);' + (maxed ? 'opacity:0.6;' : '');
    // 局外强化数据来自内置 META_UPGRADES；文本上下文统一转义（level / cost 是数字，
    // escapeHtml 对 number 恒等，显示不变），canBuy 只参与结构（禁用态 / 颜色）。
    row.innerHTML = `
      <div style="font-size:24px;">${escapeHtml(upg.icon)}</div>
      <div style="flex:1;">
        <div style="font-size:14px;color:var(--gold);font-weight:bold;">${escapeHtml(upg.name)} <span style="color:#666;font-weight:normal;font-size:12px;">Lv.${escapeHtml(level)}/${escapeHtml(upg.maxLevel)}</span></div>
        <div style="font-size:11px;color:#888;">${escapeHtml(upg.desc)}</div>
      </div>
      <div style="text-align:right;min-width:70px;">
        ${maxed ? '<span style="color:#27ae60;font-size:13px;">已满级</span>' : `<div style="color:${canBuy ? 'var(--gold)' : '#666'};font-size:14px;">💎 ${escapeHtml(cost)}</div><button class="overlay-btn" style="padding:4px 12px;font-size:12px;margin-top:4px;min-height:28px;${canBuy ? '' : 'opacity:0.4;cursor:not-allowed;'}" ${canBuy ? '' : 'disabled'}>升级</button>`}
      </div>
    `;
    if (canBuy) {
      row.querySelector('button').onclick = () => buyMetaUpgrade(upg.id);
    }
    frag.appendChild(row);
  });
  container.replaceChildren(frag);
  showOverlay('overlay-meta-shop');
}

function closeMetaShop() { hideOverlay('overlay-meta-shop'); }

function buyMetaUpgrade(upgradeId) {
  const meta = getMetaProgress();
  const upg = META_UPGRADES.find(u => u.id === upgradeId);
  if (!upg) return;
  const upgrades = meta.upgrades || {};
  const level = upgrades[upgradeId] || 0;
  if (level >= upg.maxLevel) return;
  const cost = upg.costs[level];
  if ((meta.shards || 0) < cost) return;
  meta.shards -= cost;
  upgrades[upgradeId] = level + 1;
  meta.upgrades = upgrades;
  const out = JSON.stringify(meta);
  localStorage.setItem(META_KEY, out);
  _metaCache = meta;
  _metaCacheRaw = out;
  showMetaShop();
}

// ===================== BACKGROUND MUSIC (Web Audio API) =====================
let audioCtx = null;
let musicNodes = [];
let musicPlaying = false;
let bgmSource = null;
let bgmGain = null;
let currentBgmTrack = null;
// 合成兜底音乐的循环句柄与状态：旧实现只用 musicPlaying 判断，切曲后残留的 setTimeout
// 仍会继续排下一轮（旧曲目与文件曲目叠在一起）。用独立标志 + 句柄精确停掉。
let legacyTimer = null;
let legacyPlaying = false;
const bgmBufferCache = {};
const BGM_TRACKS = {
  menu: 'assets/audio/bgm-menu.wav',
  battle: 'assets/audio/bgm-battle.wav',
  boss: 'assets/audio/bgm-boss.wav',
};
const BGM_VOLUME = 0.35;
const BGM_FADE_IN_SEC = 0.9;
const BGM_FADE_OUT_SEC = 0.45;

function initAudio() {
  if (audioCtx) return;
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { /* error handled */ }
}

// 播放背景音乐（支持曲目：menu/battle/boss；加载失败自动回退合成音）
// 切曲改为「旧曲目淡出 + 新曲目淡入」的交叉淡化：原来的 stopMusic() 是硬切，
// 战斗 ↔ 菜单之间会出现瞬间静音与爆音，听感很突兀。
function playMusic(track) {
  initAudio();
  if (!audioCtx) return;
  const want = track || 'menu';
  if (musicPlaying && currentBgmTrack === want) return;
  fadeOutBgm(BGM_FADE_OUT_SEC * 1000);
  stopLegacyMusic();
  musicPlaying = true;
  currentBgmTrack = want;
  const toggleBtn = document.getElementById('music-toggle');
  if (toggleBtn) toggleBtn.textContent = '🎵';

  // 有缓存直接用
  if (bgmBufferCache[want]) { startBgmSource(bgmBufferCache[want]); return; }

  const file = BGM_TRACKS[want];
  if (!file) { legacyPlayMusic(); return; }

  // 本地文件（file://）fetch 可能受限，但 GitHub Pages 正常；失败回退合成
  const wantTrack = want;
  fetch(file)
    .then(r => { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); })
    .then(buf => audioCtx.decodeAudioData(buf))
    .then(audioBuf => {
      if (!musicPlaying || currentBgmTrack !== wantTrack) return;
      bgmBufferCache[wantTrack] = audioBuf;
      startBgmSource(audioBuf);
    })
    .catch(() => {
      if (musicPlaying && currentBgmTrack === wantTrack) legacyPlayMusic();
    });
}

// 旧曲目淡出后停止（保留既有音量作为起点，避免从 0 重新爬升造成突兀）
function fadeOutBgm(ms) {
  if (!bgmSource) return;
  const src = bgmSource;
  const gain = bgmGain;
  bgmSource = null;
  bgmGain = null;
  if (!audioCtx || !gain) { try { src.stop(); } catch(e) { /* ignore */ } return; }
  try {
    const now = audioCtx.currentTime;
    const secs = Math.max(0.05, (Number(ms) || 0) / 1000);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + secs);
    src.stop(now + secs + 0.05);
  } catch(e) { try { src.stop(); } catch(_) { /* ignore */ } }
}

function startBgmSource(buffer) {
  if (!audioCtx || !musicPlaying || !buffer) return;
  // 上一个淡出中的 source 已在 fadeOutBgm 里脱离引用；这里只负责新曲目的淡入
  try {
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(BGM_VOLUME, now + BGM_FADE_IN_SEC);
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
    bgmSource = src;
    bgmGain = gain;
  } catch(e) { /* ignore */ }
}

// 振荡器合成兜底（作为本地 file:// 打开 / 音频解码失败时的回退）
function legacyPlayMusic() {
  if (!musicPlaying || !audioCtx || legacyPlaying) return;
  legacyPlaying = true;
  const baseNotes = [220, 246.94, 277.18, 329.63];
  const melody = [440, 493.88, 523.25, 587.33, 659.25, 523.25, 440, 392];
  let melodyIdx = 0;

  function playNote(freq, duration, time, type = 'sine', vol = 0.08) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.05);
    gain.gain.linearRampToValueAtTime(0, time + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + duration);
    musicNodes.push(osc);
    osc.onended = () => {
      const i = musicNodes.indexOf(osc);
      if (i >= 0) musicNodes.splice(i, 1);
    };
  }

  function playChord(freqs, time, duration) {
    freqs.forEach(f => playNote(f, duration, time, 'sine', 0.04));
  }

  function scheduleLoop() {
    legacyTimer = null;
    // 三个条件缺一不可：音乐总开关、音频上下文、本次合成循环仍是「当前」的。
    // 少了 legacyPlaying，切到文件曲目后残留的定时器会把旧旋律重新排起来。
    if (!musicPlaying || !audioCtx || !legacyPlaying) return;
    const now = audioCtx.currentTime;
    const beatLen = 0.5;
    for (let i = 0; i < 8; i++) {
      const time = now + i * beatLen;
      playNote(melody[melodyIdx % melody.length], beatLen * 0.9, time, 'triangle', 0.06);
      if (i % 2 === 0) playChord(baseNotes, time, beatLen * 1.8);
      melodyIdx++;
    }
    legacyTimer = setTimeout(scheduleLoop, 3500);
  }
  scheduleLoop();
}

// 停止合成兜底音乐并清掉循环定时器（与文件 BGM 的淡出互不影响）
function stopLegacyMusic() {
  legacyPlaying = false;
  if (legacyTimer) { clearTimeout(legacyTimer); legacyTimer = null; }
  musicNodes.forEach(n => { try { n.stop(); } catch(e) { /* ignore */ } });
  musicNodes = [];
}

function stopMusic() {
  musicPlaying = false;
  currentBgmTrack = null;
  // 文件曲目淡出（约 0.25s），合成兜底立即停
  fadeOutBgm(250);
  stopLegacyMusic();
  const toggleBtn = document.getElementById('music-toggle');
  if (toggleBtn) toggleBtn.textContent = '🔇';
}

function toggleMusic() {
  if (musicPlaying) stopMusic();
  else playMusic();
}

function updateMainMenu() {
  const continueBtn = document.getElementById('menu-continue-btn');
  if (continueBtn) {
    continueBtn.style.display = hasSave() ? '' : 'none';
  }
  // 「继续冒险」下方显示存档摘要（职业 / 幕 / 等级 / 生命 / 金币）。
  // 本函数在 ui-feedback.js 之前也可能被调用（模块加载顺序），用 typeof 守卫。
  if (typeof updateMenuSaveSummary === 'function') updateMenuSaveSummary();
  const statsEl = document.getElementById('menu-stats');
  if (statsEl) {
    const meta = getMetaProgress();
    if (meta.totalRuns > 0) {
      // meta 来自 localStorage（META_KEY），字段值可被同源页面或手改存档写成字符串，
      // 因此统计数字也要转义后再拼 innerHTML。
      const wingCleared = (typeof wingClearCount === 'function') ? wingClearCount() : 0;
      const bossKills = Object.keys(meta.bossKills || {}).length;
      statsEl.innerHTML = `总冒险 ${escapeHtml(meta.totalRuns)} 次 | 通关 ${escapeHtml(meta.victories || 0)} 次<br>` +
        `征服 ${escapeHtml(wingCleared)} 翼 · Boss 图鉴 ${escapeHtml(bossKills)} | 💎 裂境碎晶: ${escapeHtml(meta.shards || 0)}`;
    } else {
      statsEl.innerHTML = '';
    }
  }
}

// Initialize
loadSettings();
applyAnimationSetting();
updateMainMenu();
showScreen('menu');

// Keyboard shortcuts (desktop)
document.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || !!(e.target && e.target.isContentEditable);
  const digit = /^[1-3]$/.test(e.key) ? parseInt(e.key, 10) : 0;

  // 0) 键盘可达性：div 型可点击元素（职业卡 / 伙伴卡 / 构筑卡池 / 地图节点 / 菜单按钮）
  //    用 Enter / 空格触发；原生控件不拦截，避免和按钮默认行为冲突。
  const focusedEl = document.activeElement;
  if (!typing && (e.key === 'Enter' || e.key === ' ') && focusedEl && focusedEl !== document.body &&
      (focusedEl.hasAttribute('onclick') || focusedEl.getAttribute('data-a11y') === '1') &&
      !/^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(focusedEl.tagName || '')) {
    e.preventDefault();
    focusedEl.click();
    return;
  }

  // 1) 升级三选一：1/2/3 直接选择（任何界面优先；浮层打开时必须支持键盘）
  if (!typing && digit && typeof chooseLevelUpPerk === 'function') {
    const lvOverlay = document.getElementById('overlay-levelup');
    if (lvOverlay && lvOverlay.classList.contains('active')) {
      e.preventDefault();
      chooseLevelUpPerk(digit - 1);
      return;
    }
  }

  // 2) 奖励类型三选一：1/2/3 选择「卡牌包 / 主动宝藏 / 被动宝藏」
  if (!typing && digit) {
    const rewardOverlay = document.getElementById('overlay-reward');
    if (rewardOverlay && rewardOverlay.classList.contains('active')) {
      const typeCards = rewardOverlay.querySelectorAll('#reward-cards .reward-type-card');
      if (typeCards.length >= 3) {
        e.preventDefault();
        typeCards[digit - 1].click();
        return;
      }
    }
  }

  // 3) Esc：战斗中优先取消指向（原有语义），其次关闭「可安全关闭」的浮层
  //    （设置 / 规则 / 成就 / 每日 / 圣所 / 牌组 / 投降 / 详情）。
  //    升级与奖励是必选流程，不在可关列表里，避免把玩家关进软锁。
  if (e.key === 'Escape' && G && G.battle && !G.battle.ended && G.battle.targetingMode) {
    G.battle.targetingMode = null;
    G.battle.selectedMinion = null;
    G.battle.spellTargeting = null;
    G.battle.battlecryTargeting = null;
    G.battle.heroPowerTargeting = null;
    G.battle.isHeroAttacker = false;
    renderBattle();
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && typeof closeTopOverlay === 'function' && closeTopOverlay()) {
    e.preventDefault();
    return;
  }

  // 4) 战斗内快捷键：必须有真实战斗（地图界面的占位 G.battle 存在但 G.enemy 为空）
  if (!G || !G.battle || G.battle.ended || !G.enemy) return;
  if (typing) return;

  // 数字键快速打出手牌（费用不足时由 playCard 给出 Toast 反馈，不再静默无响应）
  if (G.battle.isPlayerTurn && !G.battle.targetingMode) {
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= 9) {
      const idx = num - 1;
      if (G.player.hand[idx]) {
        e.preventDefault();
        playCard(G.player.hand[idx], idx);
      }
      return;
    }
  }
  // Esc 取消指向
  if (e.key === 'Escape') {
    if (G.battle.targetingMode) {
      G.battle.targetingMode = null;
      G.battle.selectedMinion = null;
      G.battle.spellTargeting = null;
      G.battle.battlecryTargeting = null;
      G.battle.heroPowerTargeting = null;
      G.battle.isHeroAttacker = false;
      renderBattle();
    }
    return;
  }
  // Enter / 空格 结束回合
  if ((e.key === 'Enter' || e.key === ' ') && G.battle.isPlayerTurn && !G.battle.targetingMode) {
    e.preventDefault();
    endTurn();
  }
});

// Compact card tooltip content builder (desktop hover)
function buildCardTooltipHtml(card) {
  const typeNames = { minion: '随从', spell: '法术', weapon: '武器' };
  const rarityNames = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };
  // 卡牌名 / 描述 / 稀有度文案可能来自 localStorage 读档快照，拼 innerHTML 前必须转义
  // （本函数的返回值最终由 render-battle.js 写入 #card-tooltip）。颜色 / class 等结构值不转义。
  const name = escapeHtml(card.name || '未知');
  const text = card.text ? escapeHtml(card.text) : '';
  const rarity = card.rarity ? escapeHtml(rarityNames[card.rarity] || card.rarity) : '';
  const typeText = escapeHtml(typeNames[card.type] || '');
  let h = `<div style="font-size:14px;font-weight:bold;color:var(--gold);">${name}${card.upgraded ? ' ✨' : ''}</div>`;
  h += `<div style="font-size:11px;color:#888;margin-top:2px;">${typeText}${card.rarity ? ' · ' + rarity : ''} · 费用${escapeHtml(card.cost || 0)}</div>`;
  if (card.type === 'minion') h += `<div style="font-size:12px;color:#aaa;">攻击${escapeHtml(card.attack)} / 生命${escapeHtml(card.hp)}</div>`;
  else if (card.type === 'weapon') h += `<div style="font-size:12px;color:#aaa;">攻击${escapeHtml(card.attack)} / 耐久${escapeHtml(card.durability)}</div>`;
  if (text) h += `<div style="font-size:12px;color:#ccc;margin-top:4px;line-height:1.5;">${text}</div>`;
  if (card.lifesteal) h += '<div style="font-size:11px;color:#ff6464;">🩸 吸血</div>';
  if (card.poisonous) h += '<div style="font-size:11px;color:#66ff66;">☠ 剧毒</div>';
  if (card.taunt) h += '<div style="font-size:11px;color:#ffd700;">🛡 嘲讽</div>';
  if (card.divineShield) h += '<div style="font-size:11px;color:#ffd700;">✨ 圣盾</div>';
  if (card.charge) h += '<div style="font-size:11px;color:#ffd700;">⚡ 冲锋</div>';
  if (card.windfury) h += '<div style="font-size:11px;color:#ffd700;">🌀 风怒</div>';
  if (card.freezeOnHit) h += '<div style="font-size:11px;color:#7ec8e3;">❄ 冰冻攻击</div>';
  if (card.overload) h += '<div style="font-size:11px;color:#9b59b6;">⚡ 过载' + escapeHtml(card.overload) + '</div>';
  return h;
}

// Auto-play music if enabled
if (SETTINGS.music) {
  document.addEventListener('click', function autoPlay() {
    if (SETTINGS.music && !musicPlaying) playMusic();
    document.removeEventListener('click', autoPlay);
  }, { once: true });
}

/* card-roguelike — adventure module（冒险模式 2.0）
   五翼远征的流程层：冒险总览（Hub）、Boss 选择 / 入场演出、阶段横幅、翼间结算与推进。

   设计约束：
   - 随机选择只允许走 rng()（种子局可复现）；Boss 选择在 generateMap 时定下并随地图存档，
     读档后不会漂移。
   - 进入 innerHTML 的动态文本一律 escapeHtml；静态结构才直接拼接。
   - 本模块不定义新的全局状态字段（G.act 即翼索引）：存档白名单无需扩容，
     老存档（没有 map.bossId）走 bossForNode 的确定性兜底。 */

// ===================== 翼数据查询 =====================

// G.act 可能超出 WINGS（无尽模式）：取最后一翼的数据并标记轮次，数值缩放在战斗侧处理。
function wingData(act) {
  const idx = Math.max(0, Math.min(Number(act) || 0, WINGS.length - 1));
  const wing = WINGS[idx];
  const loop = Math.max(0, (Number(act) || 0) - (WINGS.length - 1));
  return { ...wing, index: idx, loop };
}

function currentWing() {
  return wingData(G ? G.act : 0);
}

function wingsToVictory() {
  const mode = (G && G.mode) || 'standard';
  if (mode === 'endless') return Infinity;
  return mode === 'sprint' ? 2 : WINGS.length;
}

function bossById(id) {
  if (!id || typeof BOSSES === 'undefined') return null;
  return BOSSES.find((b) => b.id === id) || null;
}

// 翼内 Boss 轮换：前四翼在池中随机，终局翼固定最终 Boss；无尽轮回从终局池随机（不含最终 Boss）。
function pickBossForWing(act) {
  const wing = wingData(act);
  if (typeof BOSSES === 'undefined' || !BOSSES.length) return null;
  if ((Number(act) || 0) === WINGS.length - 1) return FINAL_BOSS_ID;
  const pool = wing.bossPool.filter((id) => id !== FINAL_BOSS_ID && bossById(id));
  if (!pool.length) return FINAL_BOSS_ID;
  return pool[Math.floor(rng() * pool.length)];
}

// Boss 节点 → Boss 数据：优先用地图生成时定下的 id；老存档没有 id 时取该翼第一个 Boss（确定性兜底）。
function bossForNode(node) {
  if (node && node.bossId) return bossById(node.bossId);
  const fromMap = G && G.map && G.map.bossId ? bossById(G.map.bossId) : null;
  if (fromMap) return fromMap;
  const wing = currentWing();
  const fallbackId = wing.bossPool.find((id) => bossById(id));
  return bossById(fallbackId) || (typeof BOSSES !== 'undefined' ? BOSSES[0] : null);
}

// 翼规则修正：战斗开始时作用到敌方数值（生命 / 随从攻击 / 起手法力 / 起手手牌）。
function applyWingMods(enemyData) {
  const mod = currentWing().mod || {};
  const out = { ...enemyData };
  if (mod.enemyHpMult && mod.enemyHpMult !== 1) out.hp = Math.max(1, Math.round(out.hp * mod.enemyHpMult));
  out.wingAtkBonus = mod.enemyAtkBonus || 0;
  out.wingManaBonus = mod.enemyManaBonus || 0;
  out.wingHandBonus = mod.enemyHandBonus || 0;
  return out;
}

function wingModLabel(act) {
  const mod = wingData(typeof act === 'number' ? act : (G ? G.act : 0)).mod;
  return mod ? mod.label : '';
}

// 把当前翼的视觉主题挂到 #game 上；切换时先清掉旧主题，避免多主题叠加。
function applyWingTheme(act) {
  const host = document.getElementById('game');
  if (!host) return;
  const wing = wingData(typeof act === 'number' ? act : (G ? G.act : 0));
  [...host.classList].filter((c) => c.indexOf('wing-') === 0).forEach((c) => host.classList.remove(c));
  host.classList.add(wing.theme || 'wing-forest');
}

// 无尽模式轮次：供 UI 文案使用
function wingLoopLabel(act) {
  const wing = wingData(act);
  return wing.loop > 0 ? `无尽轮回 · 第${wing.loop + 1}回` : '';
}

// ===================== 冒险总览（Hub） =====================

function renderAdventureHub() {
  const meta = (typeof getMetaProgress === 'function') ? getMetaProgress() : {};
  const wingClears = meta.wingClears || {};
  const bossKills = meta.bossKills || {};
  const host = document.getElementById('adv-wings');
  if (!host) return;

  const clearedCount = WINGS.filter((w) => (wingClears[w.id] || 0) > 0).length;
  const killedCount = (typeof BOSSES !== 'undefined' ? BOSSES : []).filter((b) => (bossKills[b.id] || 0) > 0).length;
  const progress = document.getElementById('adv-hub-progress');
  if (progress) {
    progress.textContent = `已征服 ${clearedCount} / ${WINGS.length} 翼 · Boss 图鉴 ${killedCount} / ${(typeof BOSSES !== 'undefined' ? BOSSES.length : 0)}`;
  }

  const frag = document.createDocumentFragment();
  WINGS.forEach((wing, i) => {
    const card = document.createElement('div');
    card.className = 'adv-wing-card ' + (wing.theme || '');
    if ((wingClears[wing.id] || 0) > 0) card.classList.add('cleared');
    if (i === 0) card.classList.add('current');

    const bosses = wing.bossPool.map((id) => bossById(id)).filter(Boolean);
    const bossRows = bosses.map((b) => {
      const killed = (bossKills[b.id] || 0) > 0;
      return `<div class="adv-wing-boss${killed ? ' killed' : ''}">` +
        `<span class="adv-wing-boss-icon">${escapeHtml(b.portrait || '👹')}</span>` +
        `<span class="adv-wing-boss-name">${escapeHtml(b.name)}</span>` +
        `<span class="adv-wing-boss-state">${killed ? '✓' : '·'}</span>` +
        `</div>`;
    }).join('');
    const stars = (wingClears[wing.id] || 0) > 0 ? '★' : '☆';
    card.innerHTML =
      `<div class="adv-wing-head">` +
        `<div class="adv-wing-icon">${escapeHtml(wing.icon)}</div>` +
        `<div class="adv-wing-heading"><div class="adv-wing-name">${escapeHtml(wing.name)} <span class="adv-wing-star">${stars}</span></div>` +
        `<div class="adv-wing-sub">${escapeHtml(wing.subtitle)}</div></div>` +
        `<div class="adv-wing-index">${i + 1}/${WINGS.length}</div>` +
      `</div>` +
      `<div class="adv-wing-flavor">${escapeHtml(wing.flavor)}</div>` +
      `<div class="adv-wing-bosses">${bossRows}</div>` +
      `<div class="adv-wing-mod">⚙ ${escapeHtml(wing.mod ? wing.mod.label : '')}</div>`;
    frag.appendChild(card);
  });
  host.replaceChildren(frag);
  if (typeof a11yEnhance === 'function') a11yEnhance(host);
}

function showAdventureHub() {
  renderAdventureHub();
  showScreen('adventure');
  if (typeof playMusic === 'function') playMusic('menu');
}

function startAdventure() {
  // 从总览进入正式流程：沿用「清档 → 选职业 → 开局祝福 → 第一翼」的既有链路。
  startNewRun();
}

// ===================== Boss 入场演出 =====================

let _bossIntroBoss = null;

function openBossIntro(node) {
  const boss = bossForNode(node);
  if (!boss) { startBattle('boss'); return; }
  _bossIntroBoss = boss;
  const wing = currentWing();
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set('boss-intro-portrait', boss.portrait || '👹');
  set('boss-intro-name', boss.name || '未知首领');
  set('boss-intro-title', `${wing.name} · ${boss.title && boss.title.indexOf(wing.name) === 0 ? '首领' : (boss.title || '首领')}`);
  set('boss-intro-quote', (boss.intro && boss.intro[0]) || '……');
  set('boss-intro-power-name', boss.heroPower ? `💠 ${boss.heroPower.name}` : '💠 首领技能');
  set('boss-intro-power-desc', boss.heroPower ? boss.heroPower.description : '');
  set('boss-intro-intel', boss.intel || '');
  showOverlay('overlay-boss-intro');
}

function cancelBossIntro() {
  _bossIntroBoss = null;
  hideOverlay('overlay-boss-intro');
}

function confirmBossIntro() {
  hideOverlay('overlay-boss-intro');
  const boss = _bossIntroBoss;
  _bossIntroBoss = null;
  // 把本次选中的 Boss 交给 startBattle（节点上的 bossId 优先，这里作为保底）
  if (boss) G.pendingBossId = boss.id;
  startBattle('boss');
}

// ===================== Boss 阶段横幅 =====================

let _phaseBannerTimer = null;

function showBossPhaseBanner(bossName, phaseNo) {
  const el = document.getElementById('boss-phase-banner');
  if (!el) return;
  const nameEl = el.querySelector('.boss-phase-banner-name');
  const subEl = el.querySelector('.boss-phase-banner-sub');
  if (nameEl) nameEl.textContent = bossName || '首领';
  if (subEl) subEl.textContent = phaseNo >= 3 ? `第 ${phaseNo} 阶段 · 终局形态` : `第 ${phaseNo} 阶段`;
  el.classList.add('show');
  if (_phaseBannerTimer) clearTimeout(_phaseBannerTimer);
  _phaseBannerTimer = setTimeout(() => {
    el.classList.remove('show');
    _phaseBannerTimer = null;
  }, 1800);
}

// ===================== 翼间结算 =====================

let _pendingWingAdvance = -1;

function showWingClear(clearedWing) {
  const wing = WINGS[clearedWing] || currentWing();
  _pendingWingAdvance = clearedWing + 1;
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set('wing-clear-title', `${wing.name} · 已征服`);
  set('wing-clear-subtitle', wing.subtitle || '');
  const stats = G && G.battleStats ? G.battleStats : { dmgDealt: 0, dmgTaken: 0, cardsPlayed: 0 };
  set('wing-clear-stats', `本翼伤害 ${stats.dmgDealt} · 承受 ${stats.dmgTaken} · 出牌 ${stats.cardsPlayed}`);
  set('wing-clear-reward-hint', '选择一份翼间补给，然后进入下一翼');
  showOverlay('overlay-wing-clear');
}

function chooseWingReward(kind) {
  if (!G) return;
  let msg = '';
  if (kind === 'heal') {
    const amt = Math.max(1, Math.floor(G.player.maxHp * 0.3));
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + amt);
    msg = `恢复了 ${amt} 点生命`;
  } else if (kind === 'gold') {
    if (typeof gainGold === 'function') gainGold(G, 40); else G.gold += 40;
    msg = '获得 40 金币';
  } else if (kind === 'relic') {
    if (typeof grantRelic === 'function') grantRelic(G);
    msg = '获得一件遗物';
  }
  hideOverlay('overlay-wing-clear');
  if (typeof showToast === 'function') showToast(msg);
  advanceWing();
}

// 进入下一翼（先保存再切图，保证存档里是「下一翼」的状态）
function advanceWing() {
  const next = _pendingWingAdvance >= 0 ? _pendingWingAdvance : (G ? G.act + 1 : 1);
  _pendingWingAdvance = -1;
  if (!G) return;
  G.act = next;
  generateMap(G.act);
  showScreen('map');
  renderMap();
  renderAdventureHub();
  saveGame();
  if (typeof showToast === 'function') {
    const wing = currentWing();
    showToast(wing.loop > 0 ? `进入 ${wingLoopLabel(G.act)}` : `进入 ${wing.name}`);
  }
}

// ===================== 图鉴 / 通关记录（局外 meta） =====================
// 击杀 / 通关记录在 completeNode 里通过 meta.js 的 recordBossKill / recordWingClear 落盘；
// 本模块只负责把这些数据显示到 Hub（renderAdventureHub 读取 meta.bossKills / meta.wingClears）。
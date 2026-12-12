/* card-roguelike — render-battle module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== 渲染性能基座 =====================
// 背景：qa/perf.js 实测（HEAD 基线）单次 renderBattle ≈ 1.8~2.5ms，其中最大头是
// 「手牌 10 张的 DOM 创建 + 插入」（约 1.6ms），而 getElementById 全量查找仅约 0.014ms/帧。
// 因此优化方向是「按对象身份复用未变化的节点、只做最小更新」，而不是缓存 DOM 查询。
//
// 安全约束：
//  1) 结构性内容由「结构指纹」决定；指纹覆盖 renderMinion / renderCard 读取的全部字段。
//     qa/perf.js 的指纹完备性断言会把「复用渲染」与 renderBattle(true) 强制全量重绘的
//     DOM 逐字符比对（20+ 步状态变更），任何漏字段都会立刻变红。
//  2) 「战斗态」（能否攻击 / 是否指向目标 / 费用 / 是否可出牌 / 进化按钮）每帧重新计算，
//     只用受控 class 切换与事件重绑，不改变可观察行为。
//  3) renderBattle(true) 是强制全量重建的逃生舱（行为等于旧实现），供测试与排障使用。
const RENDER_METRICS = {
  battleCalls: 0,
  sectionRebuilds: 0, // 结构性重建次数：新建/替换手牌节点、随从节点、法力条节点
  sectionSkips: 0,
  logRebuilds: 0, // 战斗日志整块重建次数（由 battle-misc.js 递增）
  logAppends: 0, // 战斗日志增量追加次数
  logSkips: 0, // 战斗日志未变化、零 DOM 变更次数
};

function resetRenderMetrics() {
  RENDER_METRICS.battleCalls = 0;
  RENDER_METRICS.sectionRebuilds = 0;
  RENDER_METRICS.sectionSkips = 0;
  RENDER_METRICS.logRebuilds = 0;
  RENDER_METRICS.logAppends = 0;
  RENDER_METRICS.logSkips = 0;
}

// 按期望顺序就地排列容器子节点；顺序本就正确时零 DOM 操作。
function reconcileNodes(container, desired) {
  let cursor = container.firstChild;
  for (let i = 0; i < desired.length; i++) {
    const node = desired[i];
    if (node === cursor) { cursor = cursor.nextSibling; continue; }
    container.insertBefore(node, cursor || null);
  }
  while (cursor) {
    const next = cursor.nextSibling;
    container.removeChild(cursor);
    cursor = next;
  }
}

// ===================== 手牌节点复用 =====================
// 结构指纹：只有这些字段变化才重建卡牌节点。
// 费用 / 减费标记 / 可出牌 / 指向态属于「每帧动态更新」，不进指纹（否则每次出牌都会整手重建）。
function cardStructSig(card) {
  const stats = card.type === 'weapon'
    ? (card.attack + '/' + card.durability)
    : (card.type === 'minion' ? (card.attack + '/' + card.hp) : '');
  return [
    card.type || '', card.rarity || '', card.upgraded ? '1' : '0',
    card.artImg || '', card.art || '', card.name || '', card.text || '', stats,
  ].join('\u0001');
}

const _handNodeCache = new Map(); // card 对象 -> { node, sig }

// 结构与旧 renderCard 逐节点等价；用 createElement 取代 stats.innerHTML 的 HTML 解析。
function createCardNode(card) {
  const div = document.createElement('div');
  div.className = `card in-hand card-${card.type} rarity-${card.rarity || 'common'}`;

  const cost = document.createElement('div');
  cost.className = 'card-cost';
  div.appendChild(cost);
  div.__costEl = cost;

  if (card.rarity) {
    const rarity = document.createElement('div');
    rarity.className = `card-rarity rarity-${card.rarity}`;
    div.appendChild(rarity);
  }

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = card.name + (card.upgraded ? ' ✨' : '');
  div.appendChild(name);

  const art = document.createElement('div');
  art.className = 'card-art';
  if (card.artImg) {
    art.style.backgroundImage = `url('${card.artImg}')`;
    art.style.backgroundSize = 'cover';
    art.style.backgroundPosition = 'center';
  } else {
    art.textContent = card.art;
  }
  div.appendChild(art);

  const text = document.createElement('div');
  text.className = 'card-text';
  text.textContent = card.text || '';
  div.appendChild(text);

  if (card.type === 'minion' || card.type === 'weapon') {
    const stats = document.createElement('div');
    stats.className = 'card-stats';
    const atk = document.createElement('span');
    atk.className = 'card-attack';
    atk.textContent = card.attack;
    const hp = document.createElement('span');
    hp.className = 'card-hp';
    hp.textContent = card.type === 'weapon' ? card.durability : card.hp;
    stats.appendChild(atk);
    stats.appendChild(hp);
    div.appendChild(stats);
  }

  // 事件处理器只创建一次，读取节点上的 __card / __index（复用节点时动态更新）
  div.__longPressed = false;
  div.__pressTimer = null;
  div.addEventListener('touchstart', () => {
    div.__longPressed = false;
    div.__pressTimer = setTimeout(() => {
      div.__longPressed = true;
      showCardDetail(div.__card);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 400);
  });
  div.addEventListener('touchend', (e) => {
    if (div.__pressTimer) { clearTimeout(div.__pressTimer); div.__pressTimer = null; }
    if (div.__longPressed) { e.preventDefault(); e.stopPropagation(); }
  });
  div.addEventListener('touchmove', () => {
    if (div.__pressTimer) { clearTimeout(div.__pressTimer); div.__pressTimer = null; }
  });
  div.oncontextmenu = (e) => { e.preventDefault(); showCardDetail(div.__card); return false; };

  // 桌面悬浮提示（复用逻辑与原实现一致：触屏设备不挂 mouseenter）
  const isTouchDevice = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  const tooltipEl = document.getElementById('card-tooltip');
  if (tooltipEl && !isTouchDevice) {
    div.addEventListener('mouseenter', () => {
      if (G.battle.targetingMode) return;
      tooltipEl.innerHTML = buildCardTooltipHtml(div.__card);
      const r = div.getBoundingClientRect();
      tooltipEl.style.left = Math.max(4, Math.min(window.innerWidth - 240, r.left)) + 'px';
      tooltipEl.style.top = (r.top - 12) + 'px';
      tooltipEl.style.display = 'block';
    });
    div.addEventListener('mouseleave', () => { tooltipEl.style.display = 'none'; });
  }
  return div;
}

// 每帧动态更新：费用 / 减费 / 可出牌 / 点击行为（与原 onclick 判定顺序一致）
function updateCardNode(node, card, index) {
  node.__card = card;
  node.__index = index;

  const effCost = getCardCost(card);
  const costEl = node.__costEl;
  const costText = String(effCost);
  if (costEl.textContent !== costText) costEl.textContent = costText;
  const reduced = effCost < (card.cost || 0);
  if (costEl.classList.contains('reduced') !== reduced) costEl.classList.toggle('reduced', reduced);

  const playable = G.battle.isPlayerTurn && effCost <= G.player.mana;
  if (node.classList.contains('playable') !== playable) node.classList.toggle('playable', playable);
  if (node.classList.contains('unplayable') !== !playable) node.classList.toggle('unplayable', !playable);

  if (playable && !G.battle.targetingMode) {
    node.onclick = () => { if (!node.__longPressed) playCard(node.__card, node.__index); };
  } else if (G.battle.targetingMode) {
    node.onclick = () => {
      G.battle.spellTargeting = null;
      G.battle.battlecryTargeting = null;
      G.battle.heroPowerTargeting = null;
      G.battle.targetingMode = null;
      G.battle.selectedMinion = null;
      G.battle.isHeroAttacker = false;
      renderBattle();
    };
  } else {
    node.onclick = () => { if (!node.__longPressed) showCardDetail(node.__card); };
  }
}

function renderHandSection(force) {
  const area = document.getElementById('hand-area');
  if (!area) return;
  const cards = G.player.hand;

  // 离场卡牌：缓存与节点一起清掉
  const live = new Set(cards);
  _handNodeCache.forEach((entry, card) => {
    if (!live.has(card)) {
      if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
      _handNodeCache.delete(card);
    }
  });
  if (force) {
    _handNodeCache.forEach((entry) => {
      if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
    });
    _handNodeCache.clear();
  }

  const desired = [];
  const seen = new Set();
  let created = 0;
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const dup = seen.has(card); // 防御：同一卡牌对象在同一手牌里出现两次时退化为重建
    seen.add(card);
    let entry = dup ? null : _handNodeCache.get(card);
    const sig = cardStructSig(card);
    let node;
    if (entry && entry.sig === sig) {
      node = entry.node;
    } else {
      node = createCardNode(card);
      if (entry) {
        if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
        entry.node = node;
        entry.sig = sig;
      } else if (!dup) {
        _handNodeCache.set(card, { node, sig });
      }
      created++;
    }
    updateCardNode(node, card, i);
    desired.push(node);
  }
  if (created > 0) RENDER_METRICS.sectionRebuilds += created;
  else RENDER_METRICS.sectionSkips++;
  reconcileNodes(area, desired);
}

// ===================== 随从节点复用 =====================
// 结构指纹覆盖 renderMinion 创建期读取的所有字段（数值 / 美术 / 静态标记）；
// 战斗态 class（can-attack / exhausted / minion-target）与进化按钮每帧动态同步。
function minionStructSig(m) {
  return [
    m.uid || '', m.art || '', m.currentAttack, m.currentHp, m.maxHp, m.attack || 0,
    m.evolved ? '1' : '0', m.taunt ? '1' : '0', m.divineShield ? '1' : '0',
    m.frozen ? '1' : '0', m.windfury ? '1' : '0', m.rebirth ? '1' : '0',
  ].join('\u0001');
}

const _minionNodeCache = { player: new Map(), enemy: new Map() };

const MINION_BUFF_INFO = {
  taunt: { icon: '🛡', name: '嘲讽', desc: '敌方必须先攻击此随从' },
  divineShield: { icon: '✨', name: '圣盾', desc: '免疫下一次伤害' },
  frozen: { icon: '❄', name: '冻结', desc: '无法攻击，下回合解冻' },
  windfury: { icon: '🌀', name: '风怒', desc: '每回合可攻击两次' },
  evolved: { icon: '⚡', name: '进化', desc: '已进化，+2/+2' },
  rebirth: { icon: '💫', name: '复生', desc: '死亡时以' + '复活' },
};

function createMinionNode(m) {
  const div = document.createElement('div');
  div.className = 'minion';
  if (m.uid) div.setAttribute('data-uid', m.uid);
  if (m.taunt) div.classList.add('taunt');
  if (m.divineShield) div.classList.add('divine-shield');
  if (m.frozen) div.classList.add('frozen');
  div.__m = m;

  const art = document.createElement('div');
  art.className = 'minion-art';
  art.textContent = m.art;
  div.appendChild(art);

  const stats = document.createElement('div');
  stats.className = 'minion-stats';
  const atkSpan = document.createElement('span');
  atkSpan.className = 'card-attack';
  atkSpan.textContent = m.currentAttack;
  atkSpan.style.color = (m.evolved || m.currentAttack > (m.attack || 0)) ? '#20a040' : '#e67e22';
  const hpSpan = document.createElement('span');
  hpSpan.className = 'card-hp';
  hpSpan.textContent = m.currentHp;
  hpSpan.style.color = m.currentHp < m.maxHp ? '#e04040' : (m.currentHp > m.maxHp ? '#20a040' : '#fff');
  stats.appendChild(atkSpan);
  stats.appendChild(hpSpan);
  div.appendChild(stats);

  const buffs = document.createElement('div');
  buffs.className = 'minion-buffs';
  ['taunt', 'divineShield', 'frozen', 'windfury', 'evolved', 'rebirth'].forEach(key => {
    if (m[key]) {
      const b = document.createElement('div');
      b.className = 'buff-icon buff-' + key.replace('divineShield', 'divine');
      b.textContent = MINION_BUFF_INFO[key].icon;
      b.title = MINION_BUFF_INFO[key].name + ': ' + MINION_BUFF_INFO[key].desc;
      buffs.appendChild(b);
    }
  });
  if (buffs.children.length > 0) div.appendChild(buffs);

  div.oncontextmenu = (e) => { e.preventDefault(); showCardDetail(div.__m); return false; };
  let mPressTimer = null;
  let mLongPressed = false;
  div.addEventListener('touchstart', () => {
    // 与原实现一致：指向模式下不挂长按详情
    if (G.battle.targetingMode) return;
    mLongPressed = false;
    mPressTimer = setTimeout(() => {
      mLongPressed = true;
      showCardDetail(div.__m);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 500);
  });
  div.addEventListener('touchend', (e) => {
    if (mPressTimer) { clearTimeout(mPressTimer); mPressTimer = null; }
    if (mLongPressed) { e.preventDefault(); e.stopPropagation(); }
  });
  div.addEventListener('touchmove', () => { if (mPressTimer) { clearTimeout(mPressTimer); mPressTimer = null; } });
  return div;
}

const MINION_DYNAMIC_CLASSES = ['can-attack', 'exhausted', 'minion-target', 'attack-right', 'attack-left', 'dying', 'minion-just-summoned'];

function applyMinionDynamic(node, m, isPlayer) {
  node.__m = m;
  // 动画/指向/可攻击态全部每帧重算：先清掉动态 class，再按原实现的判定顺序逐条加回。
  for (let i = 0; i < MINION_DYNAMIC_CLASSES.length; i++) {
    const cls = MINION_DYNAMIC_CLASSES[i];
    if (node.classList.contains(cls)) node.classList.remove(cls);
  }
  if (isPlayer && G.battle.isPlayerTurn && m.canAttack && m.attacksLeft > 0) {
    node.classList.add('can-attack');
  } else if (!m.canAttack && !m.frozen) {
    node.classList.add('exhausted');
  }

  node.onclick = null;
  // 攻击：玩家随从
  if (isPlayer && m.canAttack && m.attacksLeft > 0 && G.battle.isPlayerTurn && !G.battle.targetingMode) {
    node.onclick = () => selectAttacker(node.__m);
  } else if (isPlayer && G.battle.isPlayerTurn && !G.battle.targetingMode) {
    // 无法攻击时给出原因（冻结 / 刚上场 / 已攻击过），避免「点了没反应」
    node.onclick = () => {
      const mm = node.__m;
      let reason;
      if (mm.frozen) reason = '随从被冻结，本回合无法攻击';
      else if (mm.turnPlayed === G.battle.turn && !mm.charge) reason = '随从本回合刚上场，下回合才能攻击';
      else if (mm.attacksLeft <= 0) reason = '该随从本回合已经攻击过了';
      else reason = '这个随从现在无法攻击';
      if (typeof showToast === 'function') showToast(reason, 'error');
    };
  }
  // 指向目标（随从攻击）
  if (G.battle.targetingMode === 'target' && G.battle.selectedMinion) {
    if (!isPlayer) {
      const taunts = G.enemy.minions.filter(mm => mm.taunt && !mm.dead && !mm.stealth);
      if ((taunts.length === 0 && !m.stealth) || m.taunt) {
        node.classList.add('minion-target');
        node.onclick = () => attackTarget(node.__m);
      }
    }
  }
  // 法术 / 战吼 / 英雄技能指向
  if (G.battle.targetingMode === 'spell' && isSpellTargetValid(m)) {
    node.classList.add('minion-target');
    node.onclick = () => castSpellOnTarget(node.__m);
  }
  if (G.battle.targetingMode === 'battlecry' && isBattlecryTargetValid(m)) {
    node.classList.add('minion-target');
    node.onclick = () => executeBattlecryOnTarget(node.__m);
  }
  if (G.battle.targetingMode === 'hero_power' && isHeroPowerTargetValid(m)) {
    node.classList.add('minion-target');
    node.onclick = () => executeHeroPowerOnTarget(node.__m);
  }

  // 进化按钮（影之诗）：可见性每帧同步，已存在时只更新提示，避免无谓重建
  const entity = isPlayer ? G.player : G.enemy;
  const canEvo = isPlayer && G.battle.isPlayerTurn && !G.battle.targetingMode && m.evolve && canEvolve(entity, m);
  if (canEvo) {
    if (!node.__evolveBtn) {
      maybeRenderEvolveButton(node, m, true);
      node.__evolveBtn = node.querySelector('.evolve-btn');
    } else {
      node.__evolveBtn.title = `进化：+2/+2（剩余${entity.evolvePoints}次）`;
    }
  } else if (node.__evolveBtn) {
    node.__evolveBtn.remove();
    node.__evolveBtn = null;
  }
}

function renderMinionSection(areaId, minions, isPlayer, force) {
  const area = document.getElementById(areaId);
  if (!area) return;
  const cache = isPlayer ? _minionNodeCache.player : _minionNodeCache.enemy;

  const live = new Set(minions);
  cache.forEach((entry, m) => {
    if (!live.has(m)) {
      if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
      cache.delete(m);
    }
  });
  if (force) {
    cache.forEach((entry) => {
      if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
    });
    cache.clear();
  }

  const desired = [];
  const seen = new Set();
  let created = 0;
  for (let i = 0; i < minions.length; i++) {
    const m = minions[i];
    const dup = seen.has(m);
    seen.add(m);
    let entry = dup ? null : cache.get(m);
    const sig = minionStructSig(m);
    let node;
    if (entry && entry.sig === sig) {
      node = entry.node;
    } else {
      node = createMinionNode(m);
      if (entry) {
        if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
        entry.node = node;
        entry.sig = sig;
      } else if (!dup) {
        cache.set(m, { node, sig });
      }
      created++;
    }
    applyMinionDynamic(node, m, isPlayer);
    desired.push(node);
  }
  if (created > 0) RENDER_METRICS.sectionRebuilds += created;
  else RENDER_METRICS.sectionSkips++;
  reconcileNodes(area, desired);
}

// ===================== BATTLE RENDER =====================
function renderBattle(forceFull) {
  if (!G.enemy) return;
  RENDER_METRICS.battleCalls++;

  // Tutorial banner
  const tutMsg = G.battle && G.battle.tutorialMsg;
  let bannerEl = document.getElementById('tutorial-banner');
  if (tutMsg) {
    if (!bannerEl) {
      bannerEl = document.createElement('div');
      bannerEl.id = 'tutorial-banner';
      bannerEl.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:rgba(20,20,40,0.92);color:#ffd700;border:1px solid #ffd700;border-radius:10px;padding:8px 16px;font-size:13px;z-index:99;max-width:90vw;text-align:center;box-shadow:0 0 12px rgba(255,215,0,0.3);pointer-events:none;line-height:1.5;';
      document.body.appendChild(bannerEl);
    }
    if (bannerEl.textContent !== tutMsg) bannerEl.textContent = tutMsg;
  } else if (bannerEl) {
    bannerEl.remove();
  }

  // Enemy info
  document.getElementById('enemy-portrait').textContent = G.enemy.portrait;
  const enemyNameEl = document.getElementById('enemy-name');
  enemyNameEl.textContent = G.enemy.name;
  enemyNameEl.style.cursor = 'pointer';
  enemyNameEl.onclick = () => showEnemyDetail();
  document.getElementById('enemy-hp-text').textContent = `${G.enemy.hp}/${G.enemy.maxHp}`;
  const enemyHpFill = document.getElementById('enemy-hp-fill');
  enemyHpFill.style.width = (G.enemy.hp / G.enemy.maxHp * 100) + '%';
  enemyHpFill.classList.toggle('low-hp', G.enemy.hp / G.enemy.maxHp < 0.3);
  document.getElementById('enemy-armor').textContent = G.enemy.armor > 0 ? `🛡️ ${G.enemy.armor}` : '';
  const enemyStatusEl = document.getElementById('enemy-status');
  if (enemyStatusEl) {
    const enemyStatusHtml = typeof getStatusIcons === 'function' ? getStatusIcons(G.enemy) : '';
    if (enemyStatusEl.__lastStatusHtml !== enemyStatusHtml) {
      enemyStatusEl.innerHTML = enemyStatusHtml;
      enemyStatusEl.__lastStatusHtml = enemyStatusHtml;
    }
  }
  const intentEl = document.getElementById('enemy-intent');
  if (intentEl) intentEl.textContent = getEnemyIntentText();

  // Enemy hand count, mana, and skill
  const enemyHandEl = document.getElementById('enemy-hand-count');
  if (enemyHandEl) enemyHandEl.textContent = `🃏 ${G.enemy.hand.length}`;
  const enemyManaEl = document.getElementById('enemy-mana-display');
  if (enemyManaEl) enemyManaEl.textContent = `💎 ${G.enemy.mana}/${G.enemy.maxMana}`;
  const enemySkillEl = document.getElementById('enemy-skill-display');
  if (enemySkillEl) {
    const aiTypes = { aggressive: '⚔️ 激进', control: '🛡️ 控制', spell: '🔮 法术', boss: '💀 首领' };
    const skillText = aiTypes[G.enemy.ai] || '⚔️';
    // 冒险模式 2.0：Boss 专属英雄技能优先展示（玩家需要随时能看到每 N 回合会触发什么）
    if (G.enemy.heroPower && G.enemy.heroPower.name) {
      enemySkillEl.textContent = `💠 ${G.enemy.heroPower.name}`;
      enemySkillEl.title = `${G.enemy.heroPower.description || ''}（每 ${G.enemy.heroPower.every || '?'} 回合）| AI策略：${skillText} | 牌库${G.enemy.drawPile.length}张`;
      enemySkillEl.classList.add('boss-power-badge');
    } else {
      enemySkillEl.textContent = skillText;
      enemySkillEl.title = `AI策略：${skillText} | 牌库${G.enemy.drawPile.length}张`;
      enemySkillEl.classList.remove('boss-power-badge');
    }
  }
  
  // Player info
  const playerPortraitEl = document.getElementById('player-portrait');
  if (G.player.portraitImg) {
    playerPortraitEl.style.backgroundImage = `url('${G.player.portraitImg}')`;
    playerPortraitEl.style.backgroundSize = 'cover';
    playerPortraitEl.style.backgroundPosition = 'center';
    playerPortraitEl.textContent = '';
  } else {
    playerPortraitEl.style.backgroundImage = '';
    playerPortraitEl.textContent = G.player.portrait || '🧙';
  }
  document.getElementById('player-hp-text').textContent = `${G.player.hp}/${G.player.maxHp}`;
  const playerHpFill = document.getElementById('player-hp-fill');
  playerHpFill.style.width = (G.player.hp / G.player.maxHp * 100) + '%';
  playerHpFill.classList.toggle('low-hp', G.player.hp / G.player.maxHp < 0.3);
  document.getElementById('player-armor').textContent = G.player.armor > 0 ? `🛡️ ${G.player.armor}` : '';
  const playerStatusEl = document.getElementById('player-status');
  if (playerStatusEl) {
    const playerStatusHtml = typeof getStatusIcons === 'function' ? getStatusIcons(G.player) : '';
    if (playerStatusEl.__lastStatusHtml !== playerStatusHtml) {
      playerStatusEl.innerHTML = playerStatusHtml;
      playerStatusEl.__lastStatusHtml = playerStatusHtml;
    }
  }
  document.getElementById('player-weapon').textContent = G.player.weapon ? `🗡️${G.player.weapon.attack} | ${G.player.weapon.currentDurability}` : '';
  
  // Hero power
  const hpEl = document.getElementById('hero-power');
  hpEl.className = 'hero-power';
  if (G.player.heroPower.used) hpEl.classList.add('used');
  if (!G.battle.isPlayerTurn || G.player.mana < G.player.heroPower.cost) hpEl.classList.add('disabled');

  // Player portrait - weapon attack or spell target
  const playerPortrait = document.getElementById('player-portrait');
  playerPortrait.classList.remove('can-attack', 'minion-target');
  playerPortrait.onclick = null;
  if (G.battle.targetingMode === 'spell' && isSpellTargetValid(G.player)) {
    playerPortrait.classList.add('minion-target');
    playerPortrait.onclick = () => castSpellOnTarget(G.player);
  } else if (G.battle.targetingMode === 'battlecry' && isBattlecryTargetValid(G.player)) {
    playerPortrait.classList.add('minion-target');
    playerPortrait.onclick = () => executeBattlecryOnTarget(G.player);
  } else if (G.battle.targetingMode === 'hero_power' && isHeroPowerTargetValid(G.player)) {
    playerPortrait.classList.add('minion-target');
    playerPortrait.onclick = () => executeHeroPowerOnTarget(G.player);
  } else if (G.battle.isPlayerTurn && G.player.weapon && G.battle.heroCanAttack && !G.battle.ended && !G.battle.targetingMode) {
    playerPortrait.classList.add('can-attack');
    playerPortrait.onclick = () => selectHeroAttacker();
  }

  // Enemy portrait - click to view details when not targeting
  const enemyPortrait = document.getElementById('enemy-portrait');
  enemyPortrait.classList.remove('minion-target');
  // 默认：非战斗操作时点击查看怪物详情
  if (!G.battle.targetingMode && !G.battle.selectedMinion && G.battle.isPlayerTurn && !G.battle.ended) {
    enemyPortrait.onclick = () => showEnemyDetail();
    enemyPortrait.title = '点击查看怪物详情';
  } else {
    enemyPortrait.onclick = null;
  }
  if (G.battle.targetingMode === 'target' && G.battle.selectedMinion) {
    const taunts = G.enemy.minions.filter(m => m.taunt && !m.dead);
    if (taunts.length === 0) {
      enemyPortrait.classList.add('minion-target');
      enemyPortrait.onclick = () => attackTarget(G.enemy);
    }
  } else if (G.battle.targetingMode === 'spell' && isSpellTargetValid(G.enemy)) {
    enemyPortrait.classList.add('minion-target');
    enemyPortrait.onclick = () => castSpellOnTarget(G.enemy);
  } else if (G.battle.targetingMode === 'battlecry' && isBattlecryTargetValid(G.enemy)) {
    enemyPortrait.classList.add('minion-target');
    enemyPortrait.onclick = () => executeBattlecryOnTarget(G.enemy);
  } else if (G.battle.targetingMode === 'hero_power' && isHeroPowerTargetValid(G.enemy)) {
    enemyPortrait.classList.add('minion-target');
    enemyPortrait.onclick = () => executeHeroPowerOnTarget(G.enemy);
  }
  
  // Mana bar
  renderMana(forceFull);
  
  // Deck/discard counts
  document.getElementById('deck-count').textContent = G.player.drawPile.length;
  document.getElementById('discard-count').textContent = G.player.discardPile.length;
  
  // Enemy minions / Player minions / Hand：按对象身份复用未变化节点，只做最小更新
  renderMinionSection('enemy-minions', G.enemy.minions, false, forceFull);
  renderMinionSection('player-minions', G.player.minions, true, forceFull);
  renderHandSection(forceFull);
  
  // Battle log
  renderBattleLog(forceFull);
  
  // Turn info
  if (G.battle.targetingMode === 'spell' && G.battle.spellTargeting) {
    document.getElementById('battle-turn-info').textContent = `选择目标 - ${G.battle.spellTargeting.card.name}（点击空白处取消）`;
  } else if (G.battle.targetingMode === 'battlecry' && G.battle.battlecryTargeting) {
    document.getElementById('battle-turn-info').textContent = `选择目标 - ${G.battle.battlecryTargeting.card.name}（点击空白处取消）`;
  } else if (G.battle.targetingMode === 'hero_power' && G.battle.heroPowerTargeting) {
    document.getElementById('battle-turn-info').textContent = `选择目标 - ${G.player.heroPower.name}（点击空白处取消）`;
  } else {
    const _turnNum = G.battle.isPlayerTurn ? Math.ceil(G.battle.turn / 2) : Math.floor(G.battle.turn / 2);
    document.getElementById('battle-turn-info').textContent = `第 ${_turnNum} 回合 - ${G.battle.isPlayerTurn ? '你的回合' : '敌方回合'}`;
  }
  setEndTurnButtonState(G.battle.isPlayerTurn && !G.battle.ended ? 'player' : 'enemy');
  applyBattleAnimations();
}


// Apply attack/death animations after render
function applyBattleAnimations() {
  if (!G.battle || !G.battle.animQueue) return;
  if (typeof SETTINGS !== 'undefined' && SETTINGS.animations === false) { G.battle.animQueue = []; return; }
  G.battle.animQueue.forEach(anim => {
    if (anim.type === 'attack' && anim.attackerUid) {
      const el = document.querySelector(`.minion[data-uid="${anim.attackerUid}"]`);
      if (el) {
        el.classList.add(anim.direction === 'right' ? 'attack-right' : 'attack-left');
        setTimeout(() => el.classList.remove('attack-right', 'attack-left'), 400);
      }
    }
    if (anim.type === 'death' && anim.uid) {
      const el = document.querySelector(`.minion[data-uid="${anim.uid}"]`);
      if (el) {
        el.classList.add('dying');
      }
    }
    if (anim.type === 'summon' && anim.uid) {
      const el = document.querySelector(`.minion[data-uid="${anim.uid}"]`);
      if (el) {
        el.classList.add('minion-just-summoned');
        setTimeout(() => el.classList.remove('minion-just-summoned'), 400);
      }
    }
  });
  G.battle.animQueue = [];
}

function queueAnim(anim) {
  if (!G.battle) return;
  if (!G.battle.animQueue) G.battle.animQueue = [];
  G.battle.animQueue.push(anim);
}

// 法力条：10 颗水晶复用节点，只在满/空状态变化时切换 class（未变时零 DOM 变更）
let _manaBarCache = null;
let _manaCrystalNodes = null;

function renderMana(force) {
  const bar = document.getElementById('mana-bar');
  if (!bar) return;
  if (force || _manaBarCache !== bar || !_manaCrystalNodes || _manaCrystalNodes.length !== 10 || bar.children.length !== 10) {
    const frag = document.createDocumentFragment();
    _manaCrystalNodes = [];
    for (let i = 0; i < 10; i++) {
      const crystal = document.createElement('div');
      crystal.className = 'mana-crystal';
      frag.appendChild(crystal);
      _manaCrystalNodes.push(crystal);
    }
    bar.replaceChildren(frag);
    _manaBarCache = bar;
    RENDER_METRICS.sectionRebuilds++;
  }
  const mana = G.player.mana;
  for (let i = 0; i < 10; i++) {
    const crystal = _manaCrystalNodes[i];
    const wantFull = i < mana;
    if (crystal.classList.contains('full') !== wantFull ||
        crystal.classList.contains('empty') !== !wantFull) {
      crystal.classList.toggle('full', wantFull);
      crystal.classList.toggle('empty', !wantFull);
    }
  }
}

function needsTarget(card) {
  if (card.type !== 'spell') return false;
  const targetedEffects = ['deal_3_face', 'deal_6_face', 'deal_10_face', 'heal_5', 'assassinate', 'polymorph', 'mind_control', 'deal_5_draw_1', 'heal_8', 'smite', 'pw_shield', 'holy_fire'];
  return targetedEffects.includes(card.effect);
}

function getSpellTargetType(card) {
  switch (card.effect) {
    case 'deal_3_face':
    case 'deal_6_face':
    case 'deal_5_draw_1':
      return 'enemy';
    case 'deal_10_face':
      return 'any';
    case 'smite':
    case 'holy_fire':
      return 'any';
    case 'heal_5':
    case 'heal_8':
      return 'friendly';
    case 'pw_shield':
      return 'friendly_minion';
    case 'assassinate':
    case 'polymorph':
    case 'mind_control':
      return 'enemy_minion';
    default:
      return 'none';
  }
}

function selectAttacker(minion) {
  G.battle.selectedMinion = minion;
  G.battle.isHeroAttacker = false;
  G.battle.targetingMode = 'target';
  renderBattle();
}

function cancelTargeting(e) {
  if (!G || !G.battle || !G.battle.targetingMode) return;
  if (e.target.closest('.minion') || e.target.closest('.enemy-portrait') ||
      e.target.closest('.card') || e.target.closest('.end-turn-btn') ||
      e.target.closest('.hero-power') || e.target.closest('.player-portrait')) return;
  G.battle.selectedMinion = null;
  G.battle.targetingMode = null;
  G.battle.isHeroAttacker = false;
  G.battle.spellTargeting = null;
  G.battle.battlecryTargeting = null;
  G.battle.heroPowerTargeting = null;
  renderBattle();
}

function selectHeroAttacker() {
  G.battle.selectedMinion = G.player;
  G.battle.isHeroAttacker = true;
  G.battle.targetingMode = 'target';
  renderBattle();
}

function isSpellTargetValid(target) {
  if (!G.battle.spellTargeting) return false;
  const tt = G.battle.spellTargeting.targetType;
  if (target === G.player || target === G.enemy) {
    if (tt === 'enemy') return target === G.enemy;
    if (tt === 'friendly') return target === G.player;
    if (tt === 'any') return true;
    if (tt === 'enemy_minion') return false;
    if (tt === 'friendly_minion') return false;
  } else {
    // It's a minion
    if (target.dead) return false;
    const isPlayerMinion = G.player.minions.includes(target);
    const isEnemyMinion = G.enemy.minions.includes(target);
    if (tt === 'enemy' || tt === 'enemy_minion') return isEnemyMinion;
    if (tt === 'friendly' || tt === 'friendly_minion') return isPlayerMinion;
    if (tt === 'any') return isPlayerMinion || isEnemyMinion;
  }
  return false;
}

function castSpellOnTarget(target) {
  const st = G.battle.spellTargeting;
  if (!st) return;
  if (!isSpellTargetValid(target)) { renderBattle(); return; }

  const card = st.card;
  G.player.mana -= getCardCost(card);
  G.battle.firstCardPlayed = true;
  G.player.hand.splice(st.index, 1);
  if (G.battleStats) { G.battleStats.cardsPlayed++; G.battleStats.spellsCast++; }
  addBattleLog(`你施放 ${card.name}`, 'player');

  executeSpell(card.effect, G.player, G.enemy, card, target);
  cleanupDeadMinions();
  G.player.discardPile.push(card);

  G.battle.spellTargeting = null;
  G.battle.targetingMode = null;
  renderBattle();
  if (G.enemy.hp <= 0) { onBattleWon(); return; }
  if (G.player.hp <= 0) { onBattleLost(); return; }
}


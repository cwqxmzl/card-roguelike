/* card-roguelike — codex module（冒险模式 2.0 M3）
   冒险图鉴 / 收藏：首领击杀、遗物发现、卡牌收集。

   数据来源：
   - 首领：meta.bossKills（M1 起由 recordBossKill 写入）
   - 遗物：meta.codex.relics（grantRelic / 签名遗物 / 伙伴被动会调用 markCodex）
   - 卡牌：meta.codex.cards（战前构筑确认、战斗奖励选牌、商店购卡会调用 markCodex）
   图鉴只读局外 meta，不参与战斗数值；写入统一走 meta.js 的 persistMetaProgress。 */

let _codexTab = 'boss';

function getCodexStore() {
  const meta = getMetaProgress();
  meta.codex = meta.codex || { relics: {}, cards: {} };
  if (!meta.codex.relics) meta.codex.relics = {};
  if (!meta.codex.cards) meta.codex.cards = {};
  return meta.codex;
}

// 记录一次「发现」；重复发现只保留一条，避免每次战斗都写盘。
function markCodex(kind, id) {
  if (!id) return;
  try {
    const meta = getMetaProgress();
    meta.codex = meta.codex || { relics: {}, cards: {} };
    const bucket = kind === 'relic' ? 'relics' : (kind === 'card' ? 'cards' : null);
    if (!bucket) return;
    if (!meta.codex[bucket]) meta.codex[bucket] = {};
    if (meta.codex[bucket][id]) return;
    meta.codex[bucket][id] = 1;
    persistMetaProgress(meta);
    // M4：图鉴累计发现 30 条 → 成就
    if (typeof unlockAchievement === 'function' && typeof isAchievementUnlocked === 'function' &&
        !isAchievementUnlocked('codex_30')) {
      const store = getCodexStore();
      const discovered = Object.keys(store.relics).length + Object.keys(store.cards).length;
      if (discovered >= 30) unlockAchievement('codex_30');
    }
  } catch (e) { /* 存储不可用时静默降级，不影响对局 */ }
}

// 遗物图鉴 = 常规遗物 RELICS + 被动宝藏（签名 / 伙伴）PASSIVE_TREASURES，按 id 去重。
function codexRelicEntries() {
  const list = [];
  const seen = new Set();
  const push = (r) => {
    if (!r || !r.id || seen.has(r.id)) return;
    seen.add(r.id);
    list.push(r);
  };
  (typeof RELICS !== 'undefined' ? RELICS : []).forEach(push);
  (typeof PASSIVE_TREASURES !== 'undefined' ? PASSIVE_TREASURES : []).forEach(push);
  return list;
}

function codexBossEntries() {
  const meta = getMetaProgress();
  const kills = meta.bossKills || {};
  return (typeof BOSSES !== 'undefined' ? BOSSES : []).map((b) => ({ ...b, kills: kills[b.id] || 0 }));
}

function codexCardEntries() {
  return (typeof CARD_POOL !== 'undefined' ? CARD_POOL : []).map((c) => ({ ...c }));
}

function codexTabCount(tab) {
  if (tab === 'boss') {
    const entries = codexBossEntries();
    return { got: entries.filter((e) => e.kills > 0).length, total: entries.length };
  }
  if (tab === 'relic') {
    const store = getCodexStore();
    const entries = codexRelicEntries();
    return { got: entries.filter((e) => store.relics[e.id]).length, total: entries.length };
  }
  const store = getCodexStore();
  const entries = codexCardEntries();
  return { got: entries.filter((e) => store.cards[e.id]).length, total: entries.length };
}

function codexCardTypeName(type) {
  return type === 'minion' ? '随从' : type === 'spell' ? '法术' : type === 'weapon' ? '武器' : '卡牌';
}

function renderCodex() {
  const tabsHost = document.getElementById('codex-tabs');
  if (tabsHost) {
    tabsHost.querySelectorAll('.codex-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === _codexTab);
    });
  }
  const count = codexTabCount(_codexTab);
  const progressEl = document.getElementById('codex-progress');
  if (progressEl) progressEl.textContent = t('codex.progress', count.got, count.total);

  const grid = document.getElementById('codex-grid');
  if (!grid) return;
  const frag = document.createDocumentFragment();
  const addEntry = (opts) => {
    const el = document.createElement('div');
    el.className = 'codex-entry' + (opts.locked ? ' locked' : '');
    if (opts.locked) el.title = t('codex.locked');
    el.innerHTML =
      `<div class="codex-entry-icon">${escapeHtml(opts.icon || '❔')}</div>` +
      `<div class="codex-entry-name">${escapeHtml(opts.locked ? t('codex.locked') : opts.name)}</div>` +
      (opts.desc ? `<div class="codex-entry-desc">${escapeHtml(opts.desc)}</div>` : '') +
      (opts.meta ? `<div class="codex-entry-meta">${escapeHtml(opts.meta)}</div>` : '');
    frag.appendChild(el);
  };

  if (_codexTab === 'boss') {
    codexBossEntries().forEach((b) => {
      const locked = b.kills <= 0;
      addEntry({
        locked,
        icon: b.portrait || '👹',
        name: b.name,
        desc: locked ? '' : (b.title || ''),
        meta: locked ? '' : `${t('codex.kills', b.kills)}${b.wing != null && WINGS[b.wing] ? ' · ' + WINGS[b.wing].name : ''}`,
      });
    });
  } else if (_codexTab === 'relic') {
    const store = getCodexStore();
    codexRelicEntries().forEach((r) => {
      const got = !!store.relics[r.id];
      addEntry({
        locked: !got,
        icon: r.icon || '🎁',
        name: r.name,
        desc: got ? (r.description || r.desc || '') : '',
        meta: got ? '已发现' : '',
      });
    });
  } else {
    const store = getCodexStore();
    codexCardEntries().forEach((c) => {
      const got = !!store.cards[c.id];
      addEntry({
        locked: !got,
        icon: c.art || '🃏',
        name: c.name,
        desc: got ? (c.text || '') : '',
        meta: got ? `${c.cost} 费 · ${codexCardTypeName(c.type)}${c.rarity ? ' · ' + c.rarity : ''}` : '',
      });
    });
  }
  grid.replaceChildren(frag);
  if (typeof a11yEnhance === 'function') a11yEnhance(grid);
}

function showCodex() {
  _codexTab = 'boss';
  showOverlay('overlay-codex');
  renderCodex();
}

function closeCodex() {
  hideOverlay('overlay-codex');
}

function setCodexTab(tab) {
  if (tab !== 'boss' && tab !== 'relic' && tab !== 'card') return;
  _codexTab = tab;
  renderCodex();
}
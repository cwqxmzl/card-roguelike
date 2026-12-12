/* card-roguelike — deckbuild module（冒险模式 2.0 M2）
   战前构筑台：从「职业卡池 + 中立卡池 + 伙伴专属卡」里组 20~30 张牌。

   规则：
   - 传说卡最多 1 张，其余最多 2 张；卡组 20~30 张。
   - 初始选中项 = 当前 G.player.deck（职业起始卡组），玩家可自由增删。
   - 确认后替换 G.player.deck（每张生成 uid）、保存「上次卡组」预设、进入开局祝福 → 第一翼。
   - 自动组牌走 rng()，种子局可复现。

   纯逻辑函数（deckCollectionIds / validateDeckIds / autoBuildDeck）同时供冒烟测试直接调用。 */

const DECK_MIN_SIZE = 20;
const DECK_MAX_SIZE = 30;
const DECK_MAX_COPIES = 2;
const DECK_MAX_LEGENDARY = 1;
const DECK_PRESET_KEY = 'shadow_rift_decks';

let _deckCounts = {};
let _deckFilter = 'all';
let _deckSearch = '';

// ===================== 数据访问 / 规则 =====================

function deckClass() {
  return (G && CLASSES[G.selectedClass]) ? CLASSES[G.selectedClass] : null;
}

// 中立卡池 = 不属于任何职业 cardPool 的卡（58 张左右）。
// 职业卡池之间大量复用中立卡，因此「职业池 + 中立池」不会产生重复项。
function deckNeutralIds() {
  if (typeof CLASSES === 'undefined' || typeof CARD_POOL === 'undefined') return [];
  const allClassCards = new Set();
  Object.values(CLASSES).forEach((cls) => (cls.cardPool || []).forEach((id) => allClassCards.add(id)));
  return CARD_POOL.filter((c) => !allClassCards.has(c.id)).map((c) => c.id);
}

function deckCollectionIds() {
  const cls = deckClass();
  const ids = [];
  const seen = new Set();
  const push = (id) => {
    if (!id || seen.has(id) || !getCardData(id)) return;
    seen.add(id);
    ids.push(id);
  };
  (cls ? cls.cardPool || [] : []).forEach(push);
  deckNeutralIds().forEach(push);
  companionBonusCardIds().forEach(push);
  return ids;
}

function deckCollectionCards() {
  return deckCollectionIds().map((id) => getCardData(id)).filter(Boolean);
}

function deckCardLimit(cardOrId) {
  const card = typeof cardOrId === 'string' ? getCardData(cardOrId) : cardOrId;
  if (!card) return 0;
  return card.rarity === 'legendary' ? DECK_MAX_LEGENDARY : DECK_MAX_COPIES;
}

function deckSelectedCount() {
  return Object.keys(_deckCounts).reduce((sum, id) => sum + (_deckCounts[id] || 0), 0);
}

// 校验一组「卡牌 id 列表」（可含重复）是否是一套合法冒险卡组；测试直接复用。
function validateDeckIds(ids) {
  const counts = {};
  (Array.isArray(ids) ? ids : []).forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  return validateDeckCounts(counts);
}

function validateDeckCounts(counts) {
  const errors = [];
  const legal = new Set(deckCollectionIds());
  let total = 0;
  Object.keys(counts || {}).forEach((id) => {
    const n = Math.floor(Number(counts[id]) || 0);
    if (n <= 0) return;
    total += n;
    if (!legal.has(id)) { errors.push(`卡牌不在可用卡池：${id}`); return; }
    const limit = deckCardLimit(id);
    if (n > limit) errors.push(`「${getCardData(id).name}」最多 ${limit} 张`);
  });
  if (total < DECK_MIN_SIZE) errors.push(`卡组至少 ${DECK_MIN_SIZE} 张（当前 ${total} 张）`);
  if (total > DECK_MAX_SIZE) errors.push(`卡组最多 ${DECK_MAX_SIZE} 张（当前 ${total} 张）`);
  return { ok: errors.length === 0, errors, total };
}

// ===================== 选择与渲染 =====================

function syncDeckFilterButtons() {
  const host = document.getElementById('deckbuild-filters');
  if (!host) return;
  host.querySelectorAll('.deck-filter').forEach((btn) => {
    const active = btn.getAttribute('data-filter') === _deckFilter;
    btn.classList.toggle('active', active);
  });
}

function showDeckBuilder() {
  _deckFilter = 'all';
  _deckSearch = '';
  _deckCounts = {};
  const legal = new Set(deckCollectionIds());
  ((G && G.player && G.player.deck) || []).forEach((card) => {
    const id = card && card.id;
    if (!id || !legal.has(id)) return;
    const limit = deckCardLimit(id);
    const next = (_deckCounts[id] || 0) + 1;
    if (next <= limit) _deckCounts[id] = next;
  });
  const searchEl = document.getElementById('deckbuild-search');
  if (searchEl) searchEl.value = '';
  renderDeckBuilder();
  syncDeckFilterButtons();
  showScreen('deckbuild');
  if (typeof playMusic === 'function') playMusic('menu');
}

// 当前筛选 / 搜索后的卡池（排序：费用 → 名称）
function deckPoolCards() {
  let cards = deckCollectionCards();
  if (_deckFilter === 'class') {
    const cls = deckClass();
    const classSet = new Set([...((cls && cls.cardPool) || []), ...companionBonusCardIds()]);
    cards = cards.filter((c) => classSet.has(c.id));
  } else if (_deckFilter !== 'all') {
    cards = cards.filter((c) => c.type === _deckFilter);
  }
  const q = (_deckSearch || '').trim().toLowerCase();
  if (q) cards = cards.filter((c) => String(c.name || '').toLowerCase().includes(q) || String(c.id).includes(q));
  return cards.sort((a, b) => ((a.cost || 0) - (b.cost || 0)) || String(a.name).localeCompare(String(b.name), 'zh'));
}

function renderDeckPool() {
  const host = document.getElementById('deckbuild-pool');
  if (!host) return;
  const cards = deckPoolCards();
  const frag = document.createDocumentFragment();
  cards.forEach((card) => {
    const count = _deckCounts[card.id] || 0;
    const el = document.createElement('div');
    el.className = 'deck-pool-card' + (count ? ' selected' : '');
    el.setAttribute('data-id', card.id);
    el.title = `${card.name}（${card.cost} 费）`;
    el.innerHTML =
      `<span class="deck-pool-cost">${escapeHtml(card.cost)}</span>` +
      `<span class="deck-pool-art">${escapeHtml(card.art || (card.type === 'spell' ? '✨' : card.type === 'weapon' ? '⚔️' : '🃏'))}</span>` +
      `<span class="deck-pool-name">${escapeHtml(card.name)}</span>` +
      (count ? `<span class="deck-pool-count">×${count}</span>` : '');
    el.onclick = () => addDeckCard(card.id);
    frag.appendChild(el);
  });
  host.replaceChildren(frag);
}

function renderDeckList() {
  const host = document.getElementById('deckbuild-list');
  if (!host) return;
  const ids = Object.keys(_deckCounts).filter((id) => _deckCounts[id] > 0)
    .sort((a, b) => ((getCardData(a) || {}).cost || 0) - ((getCardData(b) || {}).cost || 0) ||
      String((getCardData(a) || {}).name || '').localeCompare(String((getCardData(b) || {}).name || ''), 'zh'));
  const frag = document.createDocumentFragment();
  ids.forEach((id) => {
    const card = getCardData(id);
    if (!card) return;
    const row = document.createElement('div');
    row.className = 'deck-list-row';
    row.setAttribute('data-id', id);
    row.title = '点击移除一张';
    row.innerHTML =
      `<span class="deck-list-cost">${escapeHtml(card.cost)}</span>` +
      `<span class="deck-list-name">${escapeHtml(card.name)}</span>` +
      `<span class="deck-list-count">×${_deckCounts[id]}</span>` +
      `<span class="deck-list-minus">−</span>`;
    row.onclick = () => removeDeckCard(id);
    frag.appendChild(row);
  });
  host.replaceChildren(frag);
}

function renderDeckCurve() {
  const host = document.getElementById('deckbuild-curve');
  if (!host) return;
  const buckets = [0, 1, 2, 3, 4, 5, 6, 7];
  const counts = buckets.map(() => 0);
  Object.keys(_deckCounts).forEach((id) => {
    const card = getCardData(id);
    if (!card) return;
    const cost = Math.max(0, Math.min(7, Number(card.cost) || 0));
    counts[cost] += _deckCounts[id];
  });
  const max = Math.max(1, ...counts);
  const frag = document.createDocumentFragment();
  buckets.forEach((cost, i) => {
    const bar = document.createElement('div');
    bar.className = 'deck-curve-col';
    bar.innerHTML =
      `<span class="deck-curve-num">${counts[i] || ''}</span>` +
      `<span class="deck-curve-track"><span class="deck-curve-fill" style="height:${Math.round((counts[i] / max) * 100)}%"></span></span>` +
      `<span class="deck-curve-label">${cost === 7 ? '7+' : cost}</span>`;
    frag.appendChild(bar);
  });
  host.replaceChildren(frag);
}

function renderDeckBuilder() {
  const total = deckSelectedCount();
  const countEl = document.getElementById('deckbuild-count');
  if (countEl) countEl.textContent = t('deckbuild.count', total, DECK_MAX_SIZE);
  const hintEl = document.getElementById('deckbuild-hint');
  const check = validateDeckCounts(_deckCounts);
  if (hintEl) {
    if (total < DECK_MIN_SIZE) hintEl.textContent = t('deckbuild.hint_need_more', DECK_MIN_SIZE - total, DECK_MIN_SIZE);
    else if (!check.ok) hintEl.textContent = check.errors[0];
    else hintEl.textContent = t('deckbuild.hint_ready');
    hintEl.classList.toggle('ready', check.ok);
  }
  const startBtn = document.getElementById('deckbuild-start');
  if (startBtn) {
    startBtn.classList.toggle('disabled', !check.ok);
    startBtn.setAttribute('aria-disabled', check.ok ? 'false' : 'true');
  }
  renderDeckPool();
  renderDeckList();
  renderDeckCurve();
  // M3：卡池 / 卡组行是 div，重渲染后重新补键盘可达
  if (typeof a11yEnhance === 'function') a11yEnhance(document.getElementById('screen-deckbuild'));
}

// ===================== 交互 =====================

function setDeckFilter(filter) {
  _deckFilter = filter || 'all';
  syncDeckFilterButtons();
  renderDeckPool();
}

function searchDeckPool(value) {
  _deckSearch = value || '';
  renderDeckPool();
}

function addDeckCard(id) {
  if (!G) return;
  if (!deckCollectionIds().includes(id)) return;
  const card = getCardData(id);
  const limit = deckCardLimit(id);
  const current = _deckCounts[id] || 0;
  if (current >= limit) {
    if (typeof showToast === 'function') showToast(`「${card.name}」最多带 ${limit} 张`, 'error');
    return;
  }
  if (deckSelectedCount() >= DECK_MAX_SIZE) {
    if (typeof showToast === 'function') showToast(`卡组最多 ${DECK_MAX_SIZE} 张`, 'error');
    return;
  }
  _deckCounts[id] = current + 1;
  renderDeckBuilder();
}

function removeDeckCard(id) {
  const current = _deckCounts[id] || 0;
  if (current <= 0) return;
  if (current === 1) delete _deckCounts[id];
  else _deckCounts[id] = current - 1;
  renderDeckBuilder();
}

function clearDeckSelection() {
  _deckCounts = {};
  renderDeckBuilder();
}

// 自动组牌：按费用曲线 20 张打底（3/4/4/3/3/3），同费用优先职业卡 + 伙伴卡，不足时全池补齐。
function autoBuildDeck() {
  if (!G) return;
  const cards = deckCollectionCards();
  const classSet = new Set([...((deckClass() && deckClass().cardPool) || []), ...companionBonusCardIds()]);
  const buckets = [[0, 1, 3], [2, 2, 4], [3, 3, 4], [4, 4, 3], [5, 5, 3], [6, 99, 3]];
  const used = {};
  const picked = [];
  const take = (card) => {
    const limit = deckCardLimit(card);
    if ((used[card.id] || 0) >= limit) return false;
    used[card.id] = (used[card.id] || 0) + 1;
    picked.push(card.id);
    return true;
  };
  buckets.forEach(([lo, hi, need]) => {
    const pool = RNG.shuffle(cards.filter((c) => (c.cost || 0) >= lo && (c.cost || 0) <= hi));
    pool.sort((a, b) => (classSet.has(b.id) ? 1 : 0) - (classSet.has(a.id) ? 1 : 0));
    let left = need;
    for (let i = 0; i < pool.length && left > 0; i++) {
      if (take(pool[i])) left--;
    }
  });
  if (picked.length < DECK_MIN_SIZE) {
    const rest = RNG.shuffle(cards.slice());
    for (let i = 0; i < rest.length && picked.length < DECK_MIN_SIZE; i++) take(rest[i]);
  }
  _deckCounts = {};
  picked.slice(0, DECK_MAX_SIZE).forEach((id) => { _deckCounts[id] = (_deckCounts[id] || 0) + 1; });
  renderDeckBuilder();
  if (typeof showToast === 'function') showToast('已自动组牌');
}

// ===================== 卡组预设 =====================

function readDeckPresets() {
  try { return JSON.parse(localStorage.getItem(DECK_PRESET_KEY) || '{}') || {}; }
  catch (e) { return {}; }
}

function saveDeckPreset(ids) {
  try {
    const cls = (G && G.selectedClass) || 'mage';
    const all = readDeckPresets();
    all[cls] = { ids: ids.slice(), savedAt: Date.now() };
    localStorage.setItem(DECK_PRESET_KEY, JSON.stringify(all));
  } catch (e) { /* 存储不可用时静默降级 */ }
}

function loadDeckPreset() {
  const cls = (G && G.selectedClass) || 'mage';
  const rec = readDeckPresets()[cls];
  if (!rec || !Array.isArray(rec.ids)) {
    if (typeof showToast === 'function') showToast('还没有保存过卡组');
    return;
  }
  const check = validateDeckIds(rec.ids);
  if (!check.ok) {
    if (typeof showToast === 'function') showToast('上次卡组已不可用（卡池或伙伴变更）', 'error');
    return;
  }
  const counts = {};
  rec.ids.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  _deckCounts = counts;
  renderDeckBuilder();
  if (typeof showToast === 'function') showToast('已载入上次卡组');
}

// ===================== 确认 =====================

function confirmDeckBuild() {
  const check = validateDeckCounts(_deckCounts);
  if (!check.ok) {
    if (typeof showToast === 'function') showToast(check.errors[0], 'error');
    return;
  }
  const ids = [];
  Object.keys(_deckCounts).forEach((id) => {
    for (let i = 0; i < _deckCounts[id]; i++) ids.push(id);
  });
  G.player.deck = ids.map((id) => ({ ...getCardData(id), uid: uid() }));
  // M3 图鉴：进入过牌组的卡牌记为「已发现」
  if (typeof markCodex === 'function') ids.forEach((id) => markCodex('card', id));
  saveDeckPreset(ids);
  if (typeof trackEvent === 'function') trackEvent('deck_build', `${G.selectedClass || ''}:${ids.length}`);
  saveGame();
  // 冒险模式 2.0 M2：异变三选一 → 开局祝福 → 第一翼
  showAnomalyDraft();
}

function backToCompanion() {
  if (!_companionChoices.length) showCompanionSelect();
  else { renderCompanionChoices(); showScreen('companion'); }
}
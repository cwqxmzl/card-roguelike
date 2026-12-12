/* card-roguelike — companion module（冒险模式 2.0 M2）
   选完职业后的「伙伴」选择：从 3 名随机伙伴中选 1 名，获得
   - 一项被动天赋（复用既有 PASSIVE_TREASURES 遗物，消费点全部已被战斗/事件验证过）
   - 两张专属卡牌（进入战前构筑牌池，不直接塞进卡组）

   数据契约见 js/data-companions.js；随机选择只走 rng()。 */

let _companionChoices = [];

function companionById(id) {
  if (!id || typeof COMPANIONS === 'undefined') return null;
  return COMPANIONS.find((c) => c.id === id) || null;
}

function companionRelicData(companion) {
  if (!companion || typeof PASSIVE_TREASURES === 'undefined') return null;
  return PASSIVE_TREASURES.find((t) => t.id === companion.passiveRelic) || null;
}

function companionBonusCardIds() {
  const c = (G && G.companion) ? companionById(G.companion.id) : null;
  return c && Array.isArray(c.bonusCards) ? c.bonusCards.slice() : [];
}

// 从全部伙伴里随机抽 3 个候选（rng() 保证种子局可复现）
function rollCompanionChoices(count) {
  const pool = (typeof COMPANIONS !== 'undefined') ? COMPANIONS.slice() : [];
  if (!pool.length) return [];
  const picked = [];
  const limit = Math.min(count || 3, pool.length);
  for (let i = 0; i < limit; i++) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

function renderCompanionChoices() {
  const host = document.getElementById('companion-cards');
  if (!host) return;
  const cls = (G && CLASSES[G.selectedClass]) ? CLASSES[G.selectedClass] : null;
  const clsLine = document.getElementById('companion-class-line');
  if (clsLine) {
    clsLine.textContent = cls ? `${cls.name} · 选择与你并肩的伙伴` : '';
  }
  const frag = document.createDocumentFragment();
  _companionChoices.forEach((c) => {
    const relic = companionRelicData(c);
    const cards = (c.bonusCards || []).map((id) => getCardData(id)).filter(Boolean);
    const cardNames = cards.map((card) => escapeHtml(card.name)).join(' / ');
    const cardEl = document.createElement('div');
    cardEl.className = 'companion-card';
    cardEl.innerHTML =
      `<div class="companion-icon">${escapeHtml(c.icon || '🐾')}</div>` +
      `<div class="companion-name">${escapeHtml(c.name)}</div>` +
      `<div class="companion-card-title">${escapeHtml(c.title || '')}</div>` +
      `<div class="companion-passive">` +
        `<span class="companion-passive-icon">${escapeHtml(relic ? relic.icon : '💠')}</span>` +
        `<span>被动：${escapeHtml(c.description || (relic ? relic.description : ''))}</span>` +
      `</div>` +
      `<div class="companion-bonus">专属卡牌：${cardNames || '—'}</div>` +
      `<div class="companion-flavor">「${escapeHtml(c.flavor || '')}」</div>` +
      `<div class="companion-tags">${(c.tags || []).map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>` +
      `<div class="select-hint">${escapeHtml(t('companion.select'))}</div>`;
    cardEl.onclick = () => chooseCompanion(c.id);
    frag.appendChild(cardEl);
  });
  host.replaceChildren(frag);
  if (typeof a11yEnhance === 'function') a11yEnhance(host);
}

function showCompanionSelect() {
  _companionChoices = rollCompanionChoices(3);
  renderCompanionChoices();
  showScreen('companion');
  if (typeof playMusic === 'function') playMusic('menu');
}

function backToClassSelect() {
  showClassSelect();
}

function chooseCompanion(companionId) {
  const c = companionById(companionId);
  if (!c) return;
  if (!G) return;
  // 返回上一步重选伙伴时，先撤销上一次真正加入的被动遗物；
  // 若上次因「与签名遗物重复」只补偿了金币（appliedRelic=false），则这里不会误删签名遗物。
  if (G.companion && G.companion.appliedRelic && G.companion.passiveRelic) {
    const idx = (G.relics || []).findIndex((r) => r.id === G.companion.passiveRelic);
    if (idx >= 0) G.relics.splice(idx, 1);
  }
  G.companion = {
    id: c.id,
    name: c.name,
    title: c.title || '',
    icon: c.icon || '🐾',
    passiveRelic: c.passiveRelic || null,
    appliedRelic: false,
  };
  // 被动天赋：复用被动遗物。与职业签名遗物重复时不叠两份，改为 25 金币补偿（避免「选了没效果」）。
  const relic = companionRelicData(c);
  if (relic) {
    const dup = (G.relics || []).some((r) => r.id === relic.id);
    if (dup) {
      if (typeof gainGold === 'function') gainGold(G, 25); else G.gold += 25;
      if (typeof showToast === 'function') showToast(`伙伴被动与签名遗物重复，改为 +25 金币`);
    } else {
      G.relics.push({ ...relic });
      G.companion.appliedRelic = true;
      // M3 图鉴：伙伴被动（遗物形态）计入发现
      if (typeof markCodex === 'function') markCodex('relic', relic.id);
    }
  }
  if (typeof trackEvent === 'function') trackEvent('companion_pick', c.id);
  if (typeof saveGame === 'function') saveGame();
  if (typeof showToast === 'function') showToast(`伙伴「${c.name}」加入冒险`);
  showDeckBuilder();
}
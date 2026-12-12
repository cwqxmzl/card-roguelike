/* card-roguelike — anomaly module（冒险模式 2.0 M2）
   「异变」选择：战前构筑确认后，从 3 个随机异变中选 1 个整局生效的规则修正。

   钩子位置（实现层真实消费点）：
   - battle-turn.js startBattle：mana_battle_start / draw_battle_start / armor_battle_start / omen_risk（敌方生命）
   - battle-misc.js onBattleWon：gold_battle_win / elite_bonus_choice
   - meta.js saveMetaProgress：omen_risk（碎晶 +25%）
   随机选择只走 rng()，种子局可复现。 */

let _anomalyChoices = [];

function anomalyById(id) {
  if (!id || typeof ANOMALIES === 'undefined') return null;
  return ANOMALIES.find((a) => a.id === id) || null;
}

function hasAnomaly(id) {
  return !!(G && G.anomaly && G.anomaly.id === id);
}

function renderAnomalyChoices() {
  const host = document.getElementById('anomaly-cards');
  if (!host) return;
  const frag = document.createDocumentFragment();
  _anomalyChoices.forEach((a) => {
    const card = document.createElement('div');
    card.className = 'reward-type-card anomaly-card';
    card.innerHTML =
      `<div class="reward-type-icon" style="font-size:40px;">${escapeHtml(a.icon)}</div>` +
      `<div class="reward-type-title" style="font-size:17px;color:var(--gold);">${escapeHtml(a.name)}</div>` +
      `<div class="reward-type-desc" style="font-size:12px;color:#aaa;line-height:1.5;">${escapeHtml(a.description)}</div>` +
      `<div class="select-hint">${escapeHtml(t('anomaly.choose'))}</div>`;
    card.onclick = () => chooseAnomaly(a.id);
    frag.appendChild(card);
  });
  host.replaceChildren(frag);
  if (typeof a11yEnhance === 'function') a11yEnhance(host);
}

function rollAnomalyChoices(count) {
  const pool = (typeof ANOMALIES !== 'undefined') ? ANOMALIES.slice() : [];
  const picked = [];
  const limit = Math.min(count || 3, pool.length);
  for (let i = 0; i < limit; i++) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

// 战前构筑确认后调用：先选异变，再进开局祝福
function showAnomalyDraft() {
  if (!G) return;
  _anomalyChoices = rollAnomalyChoices(3);
  renderAnomalyChoices();
  showOverlay('overlay-anomaly');
}

function chooseAnomaly(id) {
  const a = anomalyById(id);
  if (!a || !G) return;
  G.anomaly = { id: a.id, name: a.name, icon: a.icon, description: a.description, effect: a.effect };
  hideOverlay('overlay-anomaly');
  if (typeof trackEvent === 'function') trackEvent('anomaly_pick', a.id);
  saveGame();
  showInitialReward();
}
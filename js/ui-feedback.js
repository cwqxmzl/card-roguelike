/* card-roguelike — ui-feedback module（体验层：Toast / 确认弹窗 / 菜单与退出）
   Classic script loaded via <script src>; shares global scope with siblings.

   设计要点：
   - Toast 只做「非阻塞的操作反馈」：失败原因（法力不足 / 不是你的回合 / 金币不足）、
     成功确认（购买 / 重置 / 已保存）。文本一律 textContent，绝不拼 innerHTML。
   - 相同文本在 900ms 内只弹一次、同时最多 3 条，连续误点不会刷屏；动画关闭时不做淡出。
   - 确认弹窗替代原生 confirm()/alert()：可定制文案、不阻塞页面、样式统一。
   - 菜单「继续冒险」附带存档摘要，地图提供「保存并退出」，结算页提供「再来一局」。 */

const TOAST_MAX_VISIBLE = 3;
const TOAST_DEDUPE_MS = 900;
let _toastLastText = '';
let _toastLastAt = 0;

// ===================== M3：键盘可达性 =====================
// 游戏里大量可点击元素是 div（职业卡 / 伙伴卡 / 构筑卡池 / 地图节点 / 菜单按钮），
// 原生不可聚焦。这里统一补 tabindex / role，让 Tab 能走到、Enter/空格能触发。
// 只处理「可点击但不是原生控件」的元素，不改变任何视觉与事件语义。
// 注意：JS 里用 el.onclick = fn 赋值不会产生 onclick 属性，因此还要按已知可点击 class 兜底匹配。
const A11Y_CLICKABLE_SELECTOR = '[onclick], .class-card, .companion-card, .deck-pool-card, .deck-list-row, ' +
  '.map-node, .reward-type-card, .anomaly-card, .codex-entry, .reward-card-wrapper, .tavern-option';
function a11yEnhance(container) {
  if (typeof document === 'undefined') return 0;
  const root = container || document;
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  let count = 0;
  root.querySelectorAll(A11Y_CLICKABLE_SELECTOR).forEach((el) => {
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '0');
      count++;
    }
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    // 键盘激活的标记：onclick 属性 / 动态绑定的 onclick 都统一走 data-a11y
    if (!el.hasAttribute('data-a11y')) el.setAttribute('data-a11y', '1');
  });
  return count;
}

// 初始化时把静态界面（主菜单 / 各屏静态按钮）纳入键盘可达；动态渲染的容器由各 render 函数补调。
if (typeof document !== 'undefined' && document.querySelectorAll) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => a11yEnhance(document));
  } else {
    a11yEnhance(document);
  }
}

// 非阻塞提示。type: 'info' | 'success' | 'error'（默认 info）
function showToast(text, type) {
  if (typeof text !== 'string') return false;
  const msg = text.trim();
  if (!msg) return false;
  const layer = document.getElementById('toast-layer');
  if (!layer) return false;
  const now = Date.now();
  // 相同提示短时间内只出现一次：连续点击「费用不够」的牌不会刷出一墙提示
  if (msg === _toastLastText && now - _toastLastAt < TOAST_DEDUPE_MS) return false;
  _toastLastText = msg;
  _toastLastAt = now;

  const kind = type === 'error' ? 'error' : (type === 'success' ? 'success' : 'info');
  const el = document.createElement('div');
  el.className = 'toast toast-' + kind;
  el.setAttribute('role', 'status');
  el.textContent = msg;
  layer.appendChild(el);
  while (layer.children.length > TOAST_MAX_VISIBLE) layer.removeChild(layer.firstChild);

  const animated = !(typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.animations === false);
  setTimeout(() => {
    if (!el.parentNode) return;
    if (animated) {
      el.classList.add('hide');
      setTimeout(() => { if (el.parentNode) el.remove(); }, 260);
    } else {
      el.remove();
    }
  }, animated ? 2400 : 1500);
  return true;
}

// ===================== 确认弹窗 =====================
let _confirmHandler = null;

function showConfirm(title, desc, confirmLabel, onConfirm) {
  const overlay = document.getElementById('overlay-confirm');
  if (!overlay) return false;
  const titleEl = document.getElementById('confirm-title');
  const descEl = document.getElementById('confirm-desc');
  const yesBtn = document.getElementById('confirm-yes-btn');
  if (titleEl) titleEl.textContent = String(title || '');
  if (descEl) descEl.textContent = String(desc || '');
  if (yesBtn) yesBtn.textContent = String(confirmLabel || '确认');
  _confirmHandler = (typeof onConfirm === 'function') ? onConfirm : null;
  showOverlay('overlay-confirm');
  return true;
}

function closeConfirm() {
  _confirmHandler = null;
  hideOverlay('overlay-confirm');
}

function confirmYes() {
  const fn = _confirmHandler;
  _confirmHandler = null;
  hideOverlay('overlay-confirm');
  if (!fn) return;
  try {
    fn();
  } catch (e) {
    // 确认回调里的异常不能把页面卡住：记录到诊断（测试会断言 DIAG 为空）
    if (typeof DIAG !== 'undefined') DIAG.error('confirm', e);
  }
}

// ===================== 菜单 / 退出 / 重开 =====================
// 「继续冒险」旁边显示存档摘要：职业 · 幕 · 等级 · 生命 · 金币，让玩家知道会回到哪里
function updateMenuSaveSummary() {
  const el = document.getElementById('menu-save-summary');
  if (!el) return;
  let state = null;
  try { state = (typeof loadGame === 'function') ? loadGame() : null; } catch (e) { state = null; }
  if (!state || !state.player) {
    el.textContent = '';
    el.style.display = 'none';
    return;
  }
  const cls = (typeof CLASSES !== 'undefined' && CLASSES[state.selectedClass])
    ? CLASSES[state.selectedClass].name : String(state.selectedClass || '');
  const actIdx = Math.max(0, Math.floor(Number(state.act)) || 0);
  let actName;
  if (typeof WINGS !== 'undefined' && WINGS[actIdx]) actName = WINGS[actIdx].name;
  else if (typeof wingLoopLabel === 'function' && typeof WINGS !== 'undefined' && actIdx >= WINGS.length) actName = wingLoopLabel(actIdx);
  else actName = '第' + (actIdx + 1) + '翼';
  const hp = Math.max(0, Math.floor(Number(state.player.hp)) || 0);
  const maxHp = Math.max(0, Math.floor(Number(state.player.maxHp)) || 0);
  const lv = Math.max(1, Math.floor(Number(state.level)) || 1);
  const gold = Math.max(0, Math.floor(Number(state.gold)) || 0);
  el.textContent = `继续：${cls} · ${actName} · Lv.${lv} · ❤️${hp}/${maxHp} · 💰${gold}`;
  el.style.display = '';
}

// 安全可关闭的浮层（按「最上层优先」的顺序尝试）。升级三选一 / 奖励 / 事件等
// 属于流程必选项，故意不在这里，避免 Esc 把玩家关进软锁。
const SAFE_OVERLAY_CLOSERS = [
  ['overlay-confirm', function () { closeConfirm(); }],
  ['overlay-card-detail', function () { closeCardDetail(); }],
  ['overlay-surrender', function () { hideOverlay('overlay-surrender'); }],
  ['overlay-settings', function () { closeSettings(); }],
  ['overlay-rules', function () { closeRules(); }],
  ['overlay-achievements', function () { closeAchievements(); }],
  ['overlay-daily', function () { hideOverlay('overlay-daily'); }],
  ['overlay-meta-shop', function () { closeMetaShop(); }],
  ['overlay-deck', function () { closeDeckView(); }],
  ['overlay-tutorial', function () { skipTutorial(); }],
  // 冒险模式 2.0：Boss 入场演出可 Esc 撤退（不消耗节点，回到地图）
  ['overlay-boss-intro', function () { cancelBossIntro(); }],
  // M3：图鉴浮层可 Esc 关闭
  ['overlay-codex', function () { closeCodex(); }],
];

// Esc 关闭最上层的「可安全关闭」浮层；返回是否关闭了东西
function closeTopOverlay() {
  for (let i = 0; i < SAFE_OVERLAY_CLOSERS.length; i++) {
    const id = SAFE_OVERLAY_CLOSERS[i][0];
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('active')) continue;
    try {
      SAFE_OVERLAY_CLOSERS[i][1]();
    } catch (e) {
      if (typeof DIAG !== 'undefined') DIAG.error('overlay-close', e);
    }
    return true;
  }
  return false;
}

// 地图「保存并退出」：非破坏性，随时可回来继续
function saveAndExitToMenu() {
  if (!G) return false;
  if (typeof saveGame === 'function') saveGame();
  showToast('进度已保存，可随时继续冒险', 'success');
  if (typeof updateMainMenu === 'function') updateMainMenu();
  if (typeof showScreen === 'function') showScreen('menu');
  if (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.music && typeof playMusic === 'function') playMusic('menu');
  return true;
}

// 结算页「再来一局」：清掉存档直接回到职业选择
function restartRun() {
  hideOverlay('overlay-gameover');
  hideOverlay('overlay-victory');
  if (typeof startNewRun === 'function') startNewRun();
}

// 本模块在 meta.js 之后加载：补一次菜单刷新，让首屏「继续冒险」就带存档摘要
if (typeof updateMainMenu === 'function') updateMainMenu();
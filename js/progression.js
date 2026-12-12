/* card-roguelike — progression module（角色等级 / 经验 / 升级三选一）
   Classic script loaded via <script src>; shares global scope with siblings.

   设计要点：
   - 经验只由「战斗胜利」与「非战斗节点完成」两个明确的入口发放（grantBattleXp / grantNodeXp），
     不在渲染或计时器里顺手加，避免同一场战斗被重复结算。
   - 等级与未选祝福都写进存档（saveGame 白名单见 js/meta.js），读档后未选的祝福会重新弹出选择，
     不会静默丢失一次升级。
   - 持久祝福以「效果 id → 层数」保存在 G.perks，战斗实现层通过 perkStacks(effectId) 读取，
     与遗物 / 局外强化是三条互不干扰的加成通道（不占用遗物数量，不影响遗物类成就）。
   - 三选一使用统一随机源 rng()，因此种子局可复现；选项按稀有度加权且不重复，达到叠加上限的
     持久祝福不再出现。 */

const LEVEL_XP_BASE = 30;
const LEVEL_XP_GROWTH = 12;
const LEVEL_HP_GROWTH = 2;
const LEVEL_CAP = 99;

// 升级三选一：稀有度权重（普通常见、史诗稀有）
const PERK_RARITY_WEIGHT = { common: 60, rare: 30, epic: 12 };
// 战斗经验基数（教学演示不计经验）
const BATTLE_XP = { normal: 14, elite: 24, boss: 42, tutorial_1: 0, tutorial_2: 0 };
const NODE_XP = { event: 10, rest: 8, treasure: 10, shop: 6 };

// 当前展示的三选一选项（只存在于内存；读档后按需重新抽取）
let _levelUpChoices = [];

// 升到下一级所需经验。等级非法时按 1 级处理，永不返回 0 或负数。
function levelXpNeed(level) {
  const lv = Math.max(1, Math.floor(Number(level)) || 1);
  return LEVEL_XP_BASE + (lv - 1) * LEVEL_XP_GROWTH;
}

// 读取某个持久祝福的层数（effectId 形如 perk_armor）。G 或 G.perks 缺失时返回 0。
function perkStacks(effectId) {
  if (!G || !G.perks || typeof effectId !== 'string') return 0;
  const n = Math.floor(Number(G.perks[effectId])) || 0;
  return n > 0 ? n : 0;
}

// 把等级相关字段收敛到合法区间（读档 / 外部改写存档时使用）
function normalizeLevelState() {
  if (!G) return;
  G.level = Math.max(1, Math.min(LEVEL_CAP, Math.floor(Number(G.level)) || 1));
  G.xp = Math.max(0, Math.floor(Number(G.xp)) || 0);
  G.pendingPerks = Math.max(0, Math.floor(Number(G.pendingPerks)) || 0);
  if (!G.perks || typeof G.perks !== 'object' || Array.isArray(G.perks)) G.perks = {};
  const clean = {};
  Object.keys(G.perks).forEach((key) => {
    if (!/^perk_[a-z_]+$/.test(key)) return;
    const n = Math.max(0, Math.floor(Number(G.perks[key])) || 0);
    if (n > 0) clean[key] = Math.min(99, n);
  });
  G.perks = clean;
  // 经验超过当前等级需求时补算等级（外部直接写大经验 / 旧存档迁移）。
  // 补算出的等级同样要给基础生命成长与一次待选祝福，否则读档会静默吞掉升级。
  let gained = 0;
  while (G.level < LEVEL_CAP && G.xp >= levelXpNeed(G.level) && gained < LEVEL_CAP) {
    G.xp -= levelXpNeed(G.level);
    G.level++;
    gained++;
  }
  if (gained > 0 && G.player) {
    G.player.maxHp += LEVEL_HP_GROWTH * gained;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + LEVEL_HP_GROWTH * gained);
    G.pendingPerks += gained;
  }
  // 满级后经验不再累积（避免长局数值无限膨胀 / 进度条永远 100% 以上）
  if (G.level >= LEVEL_CAP) G.xp = Math.min(G.xp, levelXpNeed(LEVEL_CAP) - 1);
}

// 发放经验。返回本次提升的等级数。
function gainXp(amount, source) {
  if (!G || !G.player) return 0;
  const gain = Math.floor(Number(amount));
  if (!isFinite(gain) || gain <= 0) return 0;
  normalizeLevelState();
  G.xp += gain;
  let levels = 0;
  while (G.level < LEVEL_CAP && G.xp >= levelXpNeed(G.level)) {
    G.xp -= levelXpNeed(G.level);
    G.level++;
    levels++;
  }
  if (G.level >= LEVEL_CAP) G.xp = Math.min(G.xp, levelXpNeed(LEVEL_CAP) - 1);
  if (levels > 0) {
    // 每级基础成长：最大生命 +2 并同步回复，祝福再从三选一里获得
    G.player.maxHp += LEVEL_HP_GROWTH * levels;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + LEVEL_HP_GROWTH * levels);
    G.pendingPerks = (G.pendingPerks || 0) + levels;
    if (typeof playSfx === 'function') playSfx('levelup');
    if (typeof playLevelUpFx === 'function') playLevelUpFx();
    if (typeof log === 'function') log(`等级提升！达到 Lv.${G.level}，选择一项成长祝福`);
    if (typeof checkAchievements === 'function') checkAchievements();
    showLevelUp();
  } else if (G.battle && G.enemy && typeof floatText === 'function') {
    floatText('battle-level', '+' + gain + ' XP', 'xp');
  }
  if (typeof renderLevelHud === 'function') renderLevelHud();
  return levels;
}

// 战斗胜利经验（按节点类型 + 幕数少量加成）；教学演示不计
function grantBattleXp(type) {
  if (!G) return 0;
  const base = Object.prototype.hasOwnProperty.call(BATTLE_XP, type) ? BATTLE_XP[type] : BATTLE_XP.normal;
  if (base <= 0) return 0;
  const actBonus = Math.min(20, Math.max(0, Math.floor(G.act) || 0) * 2);
  const xp = base + actBonus;
  const levels = gainXp(xp, type);
  if (typeof log === 'function') log(`获得 ${xp} 点经验`);
  return levels;
}

// 非战斗节点经验（事件 / 酒馆 / 宝箱 / 商店），由 completeNode 调用
function grantNodeXp(type) {
  if (!G) return 0;
  const base = NODE_XP[type];
  if (!base) return 0;
  const levels = gainXp(base, type);
  if (typeof log === 'function') log(`完成节点获得 ${base} 点经验`);
  return levels;
}

// 按稀有度权重抽取不重复的祝福；达到上限 / 不可用的条目直接过滤
function rollPerkChoices(count, level) {
  const lv = Math.max(1, Math.floor(Number(level)) || 1);
  const pool = LEVELUP_PERKS.filter((p) => {
    if (!p || !p.id) return false;
    if (p.minLevel && lv < p.minLevel) return false;
    if (p.kind === 'stat' && perkStacks(p.effect) >= (p.maxStacks || 99)) return false;
    if (p.kind === 'upgrade' && !(G && G.player && (G.player.deck || []).some((c) => !c.upgraded))) return false;
    if (p.kind === 'relic' && G && G.noRelics) return false;
    return true;
  });
  const picked = [];
  const remaining = pool.slice();
  const wanted = Math.min(Math.max(0, count), remaining.length);
  for (let i = 0; i < wanted; i++) {
    let total = 0;
    remaining.forEach((p) => { total += PERK_RARITY_WEIGHT[p.rarity] || 10; });
    let roll = rng() * total;
    let idx = remaining.length - 1;
    for (let j = 0; j < remaining.length; j++) {
      roll -= PERK_RARITY_WEIGHT[remaining[j].rarity] || 10;
      if (roll <= 0) { idx = j; break; }
    }
    picked.push(remaining.splice(idx, 1)[0]);
  }
  return picked;
}

// 结算一条祝福。返回是否成功。
function applyLevelPerk(perkOrId) {
  if (!G || !G.player) return false;
  const perk = typeof perkOrId === 'string'
    ? LEVELUP_PERKS.find((p) => p.id === perkOrId)
    : perkOrId;
  if (!perk || !perk.id) return false;

  switch (perk.kind) {
    case 'max_hp':
      G.player.maxHp += perk.amount || 8;
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + (perk.heal || 0));
      break;
    case 'heal':
      G.player.hp = Math.min(G.player.maxHp,
        G.player.hp + Math.max(1, Math.ceil(G.player.maxHp * (perk.ratio || 0.4))));
      break;
    case 'gold':
      gainGold(G, perk.amount || 45);
      break;
    case 'card': {
      let pool = (typeof getClassCardPool === 'function' ? getClassCardPool() : []).slice();
      if (!pool.length && typeof CARD_POOL !== 'undefined') pool = CARD_POOL.slice();
      if (!pool.length) {
        // 没有可抽的牌时退回金币，保证这次升级不会「空过」
        gainGold(G, 45);
        break;
      }
      const card = pool[Math.floor(rng() * pool.length)];
      G.player.deck.push(Object.assign({}, card, { uid: uid() }));
      break;
    }
    case 'upgrade': {
      const upgradable = (G.player.deck || []).filter((c) => !c.upgraded);
      if (!upgradable.length) {
        gainGold(G, 30);
        break;
      }
      const card = upgradable[Math.floor(rng() * upgradable.length)];
      if (typeof upgradeCard === 'function') upgradeCard(card);
      break;
    }
    case 'relic':
      if (typeof grantRelic === 'function') grantRelic(G);
      break;
    case 'stat':
      if (!perk.effect) return false;
      G.perks = G.perks || {};
      G.perks[perk.effect] = perkStacks(perk.effect) + 1;
      break;
    default:
      return false;
  }
  if (typeof log === 'function') log(`成长祝福：${perk.name} —— ${perk.desc}`);
  return true;
}

// 展示升级三选一浮层。没有待选升级 / 缺少容器时安全返回 false。
function showLevelUp() {
  if (!G || !(G.pendingPerks > 0)) return false;
  const overlay = document.getElementById('overlay-levelup');
  const list = document.getElementById('levelup-perks');
  if (!overlay || !list) return false;

  const displayLevel = Math.max(1, G.level - G.pendingPerks + 1);
  const levelEl = document.getElementById('levelup-level');
  if (levelEl) levelEl.textContent = 'Lv.' + displayLevel;
  const remainingEl = document.getElementById('levelup-remaining');
  if (remainingEl) {
    remainingEl.textContent = G.pendingPerks > 1 ? `（还有 ${G.pendingPerks} 次升级待选择）` : '';
  }

  _levelUpChoices = rollPerkChoices(3, displayLevel);
  const frag = document.createDocumentFragment();
  _levelUpChoices.forEach((perk, i) => {
    const card = document.createElement('div');
    // rarity 来自内置数据表，但进入 class 前仍按白名单收敛，避免将来数据外置后重新长出结构注入面
    const rarity = (perk.rarity === 'rare' || perk.rarity === 'epic') ? perk.rarity : 'common';
    card.className = 'reward-type-card perk-card perk-rarity-' + rarity;
    card.setAttribute('data-perk-id', perk.id);
    // 键盘可达：Tab 聚焦后 Enter / 空格选择（数字键 1/2/3 由 meta.js 的全局键盘处理器负责）
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        chooseLevelUpPerk(perk.id);
      }
    });
    if (SETTINGS && SETTINGS.animations) card.style.animationDelay = (i * 90) + 'ms';
    const stacks = perk.kind === 'stat' ? perkStacks(perk.effect) : 0;
    const maxStacks = perk.maxStacks || 0;
    card.innerHTML = `
      <div class="reward-type-icon">${escapeHtml(perk.icon)}</div>
      <div class="reward-type-title">${escapeHtml(perk.name)}</div>
      <div class="perk-rarity-label">${escapeHtml(rarity === 'epic' ? '史诗' : rarity === 'rare' ? '稀有' : '普通')}</div>
      <div class="reward-type-desc">${escapeHtml(perk.desc)}</div>
      ${stacks > 0 ? `<div class="perk-stack">已叠加 ${escapeHtml(stacks)}/${escapeHtml(maxStacks)}</div>` : ''}
    `;
    card.onclick = () => chooseLevelUpPerk(perk.id);
    frag.appendChild(card);
  });
  list.replaceChildren(frag);
  showOverlay('overlay-levelup');
  return true;
}

// 选择一条祝福。sel 可以是选项下标或祝福 id；返回是否成功（重复点击 / 无待选时安全失败）。
function chooseLevelUpPerk(sel) {
  if (!G || !(G.pendingPerks > 0)) return false;
  let perk = null;
  if (typeof sel === 'number') {
    perk = _levelUpChoices[sel] || null;
  } else if (typeof sel === 'string') {
    perk = _levelUpChoices.find((p) => p.id === sel) ||
      LEVELUP_PERKS.find((p) => p.id === sel) || null;
  }
  if (!perk) return false;

  applyLevelPerk(perk);
  G.pendingPerks = Math.max(0, G.pendingPerks - 1);
  if (typeof playSfx === 'function') playSfx('perk');

  if (G.pendingPerks > 0) {
    // 还有下一次升级：立即刷新三选一（选项重新抽取）
    showLevelUp();
  } else {
    _levelUpChoices = [];
    if (typeof hideOverlay === 'function') hideOverlay('overlay-levelup');
  }
  if (typeof renderLevelHud === 'function') renderLevelHud();
  // 非战斗状态（节点结算 / 读档后）立即落盘，避免刷新页面丢掉刚选的祝福
  if (typeof saveGame === 'function' && !(G.battle && G.enemy)) saveGame();
  return true;
}

// 同步等级 HUD（地图头 + 战斗角标）。所有文本走 textContent，数字字段不拼 HTML。
function renderLevelHud() {
  if (typeof document === 'undefined' || !G) return;
  normalizeLevelState();
  const lv = G.level;
  const need = levelXpNeed(lv);
  const xp = G.xp;
  const pct = Math.max(0, Math.min(100, Math.round((xp / need) * 100)));

  const lvEl = document.getElementById('map-level');
  if (lvEl) {
    lvEl.textContent = 'Lv.' + lv;
    lvEl.title = `等级 ${lv} · 经验 ${xp}/${need}`;
  }
  const bar = document.getElementById('map-xp-bar');
  if (bar) bar.title = `Lv.${lv} · ${xp}/${need} XP`;
  const fill = document.getElementById('map-xp-fill');
  if (fill) fill.style.width = pct + '%';
  const badge = document.getElementById('battle-level');
  if (badge) {
    badge.textContent = 'Lv.' + lv;
    badge.title = `等级 ${lv} · 经验 ${xp}/${need}`;
  }
  const perkCountEl = document.getElementById('map-perks');
  if (perkCountEl) {
    const total = Object.keys(G.perks || {}).reduce((sum, key) => sum + perkStacks(key), 0);
    perkCountEl.textContent = total > 0 ? '祝福 ×' + total : '';
    perkCountEl.title = total > 0 ? '已获得的成长祝福层数' : '';
  }
}

// 升级瞬间的视觉反馈（受「战斗动画」开关控制；动画关闭时完全跳过，不产生定时器）
function playLevelUpFx() {
  if (!SETTINGS || !SETTINGS.animations) return;
  const flash = document.getElementById('levelup-flash');
  if (flash) {
    flash.classList.remove('active');
    void flash.offsetWidth; // 重置动画
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 900);
  }
  const lvEl = document.getElementById('map-level');
  if (lvEl) {
    lvEl.classList.remove('level-up-pop');
    void lvEl.offsetWidth;
    lvEl.classList.add('level-up-pop');
    setTimeout(() => lvEl.classList.remove('level-up-pop'), 900);
  }
}
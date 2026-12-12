/* card-roguelike — state module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== GAME STATE =====================
let G = null;

// 手牌上限的基础值。局外强化 max_hand 是「每局生效」的效果，而 GAME_CONFIG 是全局单例，
// 若直接 += 会在同一页面内每开一局就累加一次（死亡 → 轮回再启 很常见），
// 使强化等级被无限放大直到上限。因此记录基础值，每局都从基础值重算。
const BASE_MAX_HAND_SIZE = GAME_CONFIG.battle.maxHandSize;

function initGame(classId, opts) {
  // 随机源策略：每日挑战 / 自定义种子局由调用方先 RNG.seed()，传 {seeded:true}；
  // 其余（普通对局、教学演示、调试）一律恢复系统随机。
  // 若不重置，上一局的自定义种子会泄漏到下一局，导致每局发牌完全一样（历史缺陷）。
  if (!(opts && opts.seeded) && typeof resetRNG === 'function') resetRNG();
  const cls = CLASSES[classId] || CLASSES.mage;
  G = {
    act: 0,
    mode: currentMode || 'standard',
    selectedClass: classId || 'mage',
    map: null,
    currentNode: null,
    player: {
      hp: cls.hp, maxHp: cls.hp, armor: 0,
      deck: [], hand: [], drawPile: [], discardPile: [],
      minions: [], weapon: null,
      maxMana: 0, mana: 0, overload: 0,
      heroPower: { used: false, cost: cls.heroPower.cost, type: cls.heroPower.type, name: cls.heroPower.name },
      spellPower: 0,
      portrait: cls.portrait,
      portraitImg: cls.portraitImg,
    },
    enemy: null,
    // 冒险模式 2.0：Boss 入场浮层确认后把选中的 Boss 交给 startBattle（正常路径用 map.bossId）
    pendingBossId: null,
    // 冒险模式 2.0 M2：伙伴选择结果（被动天赋 + 专属卡池）；null = 未选择 / 旧存档
    companion: null,
    // 冒险模式 2.0 M2：本次冒险的异变（整局规则修正）
    anomaly: null,
    battle: { turn: 1, isPlayerTurn: true, log: [], targetingMode: null, selectedMinion: null, isHeroAttacker: false, heroCanAttack: false, ended: false, enemyType: null, safetyTimer: null, attackSafetyTimer: null, spellTargeting: null, battlecryTargeting: null, heroPowerTargeting: null, firstCardPlayed: false },
    gold: 0,
    relics: [],
    pendingUpgrade: false,
    shopInventory: null,
    eventLog: null,
    // 角色等级 / 经验 / 成长祝福（js/progression.js）：每局从 1 级 0 经验开始，
    // 战斗与节点完成给经验，升级时三选一获得祝福；持久祝福以 effect id → 层数保存。
    level: 1,
    xp: 0,
    perks: {},
    pendingPerks: 0,
  };

  // Class starting deck
  cls.starterDeck.forEach(id => {
    const data = getCardData(id);
    if (data) G.player.deck.push({ ...data, uid: uid() });
  });

  // Signature treasure (passive relic)
  const sig = PASSIVE_TREASURES.find(t => t.id === cls.signature);
  if (sig) {
    G.relics.push({ ...sig });
    // M3 图鉴：职业签名遗物也算「已发现」
    if (typeof markCodex === 'function') markCodex('relic', sig.id);
  }

  // Mode-based starting deck tuning
  const modeDeck = (G.mode === 'endless' ? ['card_drawer', 'card_drawer']
                 : G.mode === 'sprint' ? ['wisp', 'wisp', 'vampire_bat']
                 : []);
  modeDeck.forEach(id => {
    const data = getCardData(id);
    if (data) G.player.deck.push({ ...data, uid: uid() });
  });

  // Apply meta upgrades
  const meta = getMetaProgress();
  const upgrades = meta.upgrades || {};
  if (upgrades.max_hp) { G.player.maxHp += 4 * upgrades.max_hp; G.player.hp = G.player.maxHp; }
  if (upgrades.start_gold) G.gold += 12 * upgrades.start_gold;
  if (upgrades.start_armor) G.relics.push({ id: 'meta_armor', name: '护甲精通', icon: '🛡️', effect: 'armor_start', level: upgrades.start_armor, description: `每场战斗开始+${2 * upgrades.start_armor}护甲` });
  if (upgrades.first_draw) G.relics.push({ id: 'meta_first_draw', name: '先手优势', icon: '🃏', effect: 'extra_draw', level: upgrades.first_draw, description: `第一回合多抽${upgrades.first_draw}张牌` });
  if (upgrades.first_mana) G.relics.push({ id: 'meta_first_mana', name: '法力涌动', icon: '🔷', effect: 'extra_mana_start', level: upgrades.first_mana, description: `第一回合+${upgrades.first_mana}法力` });
  if (upgrades.hero_power_discount) G.player.heroPower.cost = Math.max(1, G.player.heroPower.cost - upgrades.hero_power_discount);
  // 第9轮：初始遗物改为按等级提升获得概率（每级20%）
  if (upgrades.start_relic) {
    const relicChance = Math.min(1, 0.2 * upgrades.start_relic);
    for (let i = 0; i < upgrades.start_relic; i++) {
      if (rng() < relicChance) grantRelic(G);
    }
  }
  // 第9轮：手牌扩容（最大手牌+等级，上限15）
  // 每局从基础值重算，避免在同一页面内多次开局时把强化效果反复累加。
  GAME_CONFIG.battle.maxHandSize = Math.min(15, BASE_MAX_HAND_SIZE + (upgrades.max_hand || 0));

  // Meta upgrade: card_upgrade - upgrade 2 random starting cards per level
  if (upgrades.card_upgrade) {
    const n = 2 * upgrades.card_upgrade;
    const targets = RNG.shuffle(G.player.deck).slice(0, n);
    targets.forEach(c => {
      if (c.type === 'minion') { c.attack = (c.attack || 0) + 1; c.hp = (c.hp || 0) + 1; }
      else if (c.type === 'spell') { c.spellDamage = (c.spellDamage || 0) + 1; }
      else if (c.type === 'weapon') { c.attack = (c.attack || 0) + 1; }
    });
  }

  // Apply difficulty
  applyDifficulty();
}

function startNewRun() {
  clearSave();
  showClassSelect();
}

function showClassSelect() {
  showScreen('class-select');
  renderClassSelect();
  // M3：难度按钮的锁定态 / 选中态由局外进度决定，每次进入选职业页都重算
  if (typeof renderDifficultyButtons === 'function') renderDifficultyButtons();
}

function renderClassSelect() {
  const container = document.getElementById('class-cards-container');
  if (!container) return;
  const frag = document.createDocumentFragment();
  // 文本上下文统一转义：这里的职业数据来自内置 CLASSES，但渲染规则保持一致，
  // 避免将来数据外置 / 存档携带同名字段时重新长出注入面。
  // color / portraitImg 是结构值（CSS 颜色与 URL）：只出现在 style 属性里，数据来自静态
  // 数据表、不随存档变化，因此不做文本转义（见 README S19 的取舍说明）。
  Object.entries(CLASSES).forEach(([key, cls]) => {
    const card = document.createElement('div');
    card.className = 'class-card';
    card.style.borderColor = cls.color + '44';
    card.innerHTML = `
      <div class="class-card-portrait" style="${cls.portraitImg ? `background-image:url('${cls.portraitImg}');background-size:cover;background-position:center;` : `color:${cls.color}`}">${cls.portraitImg ? '' : escapeHtml(cls.portrait)}</div>
      <div class="class-card-name" style="color:${cls.color}">${escapeHtml(cls.name)}</div>
      <div class="class-card-power">${escapeHtml(t('class_select.hero_power', cls.heroPower.name, cls.heroPower.cost))}</div>
      <div class="class-card-desc">${escapeHtml(cls.heroPower.description)}</div>
      <div class="class-card-deck">${escapeHtml(t('class_select.deck_info', cls.starterDeck.length, cls.cardPool.length))}</div>
      <div class="class-card-archetypes" style="font-size:10px;color:#aaa;margin-top:4px;">${escapeHtml(t('class_select.archetypes', (cls.archetypes || []).join(' / ')))}</div>
      <div class="select-hint">${escapeHtml(t('class_select.select_hint'))}</div>
    `;
    card.onclick = () => selectClass(key);
    frag.appendChild(card);
  });
  container.replaceChildren(frag);
  // M3：职业卡是 div，补 tabindex 后才能用 Tab / Enter 选择
  if (typeof a11yEnhance === 'function') a11yEnhance(container);
}

function selectClass(classId) {
  const cls = CLASSES[classId];
  if (!cls) return;
  initGame(classId);
  G.selectedClass = classId;
  // 首次游玩进入教学关
  G.tutorial = localStorage.getItem('tutorialBattleDone') !== '1';
  generateMap(0);
  saveGame();
  // P2-5: Analytics tracking
  trackEvent('class_pick', classId);
  trackEvent('mode_pick', currentMode);
  trackEvent('difficulty_pick', currentDifficulty);
  // 冒险模式 2.0 M2：职业 → 伙伴 → 战前构筑 → 开局祝福 → 第一翼
  showCompanionSelect();
}

function showInitialReward() {
  const pool = [...STARTING_BONUSES];
  const choices = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    choices.push(pool.splice(idx, 1)[0]);
  }
  const container = document.getElementById('initial-reward-choices');
  const frag = document.createDocumentFragment();
  choices.forEach(bonus => {
    const card = document.createElement('div');
    card.className = 'reward-type-card';
    card.style.cssText = 'width:200px;min-height:120px;display:flex;flex-direction:column;align-items:center;gap:6px;';
    card.innerHTML = `
      <div class="reward-type-icon" style="font-size:36px;">${escapeHtml(bonus.icon)}</div>
      <div class="reward-type-title" style="font-size:16px;color:var(--gold);">${escapeHtml(bonus.name)}</div>
      <div class="reward-type-desc" style="font-size:12px;color:#aaa;line-height:1.4;">${escapeHtml(bonus.desc)}</div>
    `;
    card.onclick = () => applyStartingBonus(bonus.id);
    frag.appendChild(card);
  });
  container.replaceChildren(frag);
  if (typeof a11yEnhance === 'function') a11yEnhance(container);
  showOverlay('overlay-initial-reward');
}

function applyStartingBonus(bonusId) {
  const bonus = STARTING_BONUSES.find(b => b.id === bonusId);
  if (!bonus) return;
  switch(bonusId) {
    case 'gold': gainGold(G, 30); log('开局祝福：+30金币'); break;
    case 'hp': G.player.maxHp += 8; G.player.hp += 8; log('开局祝福：最大生命值+8'); break;
    case 'relic': grantRelic(G); log('开局祝福：获得随机遗物'); break;
    case 'rare_card': {
      const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
      const card = pool[Math.floor(rng() * pool.length)];
      G.player.deck.push({ ...card, uid: uid() });
      log(`开局祝福：获得 ${card.name}`);
      break;
    }
    case 'upgrade': {
      const upgradable = G.player.deck.filter(c => !c.upgraded);
      if (upgradable.length > 0) {
        const card = upgradable[Math.floor(rng() * upgradable.length)];
        upgradeCard(card);
        log(`开局祝福：${card.name} 被强化`);
      }
      break;
    }
    case 'armor': G.relics.push({ id: 'bonus_armor', name: '护甲卷轴', icon: '📜', effect: 'armor_start', description: '每场战斗开始+3护甲' }); log('开局祝福：护甲卷轴'); break;
    case 'draw': G.relics.push({ id: 'bonus_draw', name: '洞察之眼', icon: '👁️', effect: 'extra_draw', description: '每场战斗开始多抽1张牌' }); log('开局祝福：洞察之眼'); break;
    case 'mana': G.relics.push({ id: 'bonus_mana', name: '法力核心', icon: '🔷', effect: 'extra_mana_start', description: '第一回合+1法力' }); log('开局祝福：法力核心'); break;
  }
  hideOverlay('overlay-initial-reward');
  showScreen('map');
  renderMap();
  saveGame();
  if (!localStorage.getItem('tutorialSeen')) {
    setTimeout(() => showTutorial(), 400);
  }
}

function generateMap(act) {
  G.act = act;
  // 冒险模式 2.0：翼数据驱动地图规模 / 节点池 / Boss 池（无尽模式自动回落到最后一翼）
  const wing = wingData(act);
  const map = { act, wing: wing.id, rows: [], currentRow: 0 };
  const isSprint = G.mode === 'sprint';
  const numRows = isSprint ? Math.min(4, wing.rows || 7) : (wing.rows || 7);
  const nodePool = (wing.nodePool || ['battle','battle','battle','event','shop','rest','treasure']).slice();

  let paths = [0, 1, 2];
  for (let r = 0; r < numRows; r++) {
    const row = [];
    const numNodes = r === numRows - 1 ? 1 : (3 - Math.floor(rng() * 2));
    for (let i = 0; i < numNodes; i++) {
      let type;
      if (r === 0) type = 'battle';
      else if (r === numRows - 1) type = 'boss';
      else if (r === Math.floor(numRows / 2) && rng() < 0.5) type = 'shop';
      else if (r === Math.floor(numRows / 3) && rng() < 0.4) type = 'rest';
      else type = nodePool[Math.floor(rng() * nodePool.length)];
      if (act > 0 && r > 0 && r < numRows - 1 && rng() < 0.25) type = 'elite';
      row.push({ type, completed: false, row: r, col: i, id: `n${r}_${i}` });
    }
    map.rows.push(row);
  }
  // Ensure last row is boss：Boss 在选择地图时定下，随存档保存，读档后不会漂移。
  map.bossId = pickBossForWing(act);
  map.rows[numRows - 1] = [{ type: 'boss', completed: false, row: numRows - 1, col: 0, id: 'boss', bossId: map.bossId }];
  // Mark first available nodes
  map.rows[0].forEach(n => n.available = true);

  // 首局教学关：把前2个战斗节点标记为教学战斗
  if (G.tutorial && act === 0) {
    let marked = 0;
    map.rows.forEach((row, r) => {
      if (marked >= 2) return;
      row.forEach(n => {
        if (marked >= 2) return;
        if (n.type === 'battle' && r < numRows - 1) {
          n.type = marked === 0 ? 'tutorial_1' : 'tutorial_2';
          marked++;
        }
      });
    });
  }


  // Generate connections between rows (branching path system)
  for (let r = 0; r < numRows - 1; r++) {
    const currRow = map.rows[r];
    const nextRow = map.rows[r + 1];
    currRow.forEach(node => {
      node.connections = [];
      // Connect to adjacent columns in next row (col-1, col, col+1)
      const candidates = nextRow.filter(n =>
        Math.abs(n.col - node.col) <= 1 || nextRow.length === 1
      );
      if (candidates.length === 0) {
        // Fallback: connect to nearest
        const nearest = nextRow.reduce((a, b) =>
          Math.abs(a.col - node.col) < Math.abs(b.col - node.col) ? a : b
        );
        node.connections.push(nearest.id);
      } else {
        // Connect to 1-2 candidates (at least 1, randomly 2)
        const shuffled = RNG.shuffle(candidates);
        const numConn = Math.min(shuffled.length, 1 + Math.floor(rng() * 2));
        for (let i = 0; i < numConn; i++) {
          node.connections.push(shuffled[i].id);
        }
      }
    });
    // Ensure every node in next row has at least one incoming connection
    nextRow.forEach(n => {
      const hasIncoming = currRow.some(cn => cn.connections && cn.connections.includes(n.id));
      if (!hasIncoming) {
        // Connect from nearest node in current row
        const nearest = currRow.reduce((a, b) =>
          Math.abs(a.col - n.col) < Math.abs(b.col - n.col) ? a : b
        );
        if (!nearest.connections) nearest.connections = [];
        nearest.connections.push(n.id);
      }
    });
  }
  // Boss row: all previous row nodes connect to boss
  const prevRow = map.rows[numRows - 2];
  const boss = map.rows[numRows - 1][0];
  boss.connections = [];
  prevRow.forEach(n => { n.connections = [boss.id]; });

  G.map = map;
  G.currentNode = null;
}


/* card-roguelike — battle module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== BATTLE =====================
// 战斗纪元：每次 startBattle 自增，用于让「上一局遗留的定时器」识别自己已过期。
let battleEpoch = 0;

function startBattle(type) {
  let enemyData;
  const isTut1 = type === 'tutorial_1';
  const isTut2 = type === 'tutorial_2';
  if (isTut1 || isTut2) {
    enemyData = { ...TUTORIAL_ENEMIES[isTut1 ? 0 : 1] };
  } else {
    // 冒险模式 2.0：Boss 来自当前翼的 Boss 池（地图生成时已定下 id，随存档保存，读档不漂移）
    if (type === 'boss') {
      const boss = (G.currentNode && G.currentNode.bossId ? bossById(G.currentNode.bossId) : null)
        || (G.map && G.map.bossId ? bossById(G.map.bossId) : null)
        || bossForNode(G.currentNode || {});
      enemyData = boss ? { ...boss } : { ...ENEMIES.boss[Math.min(G.act, ENEMIES.boss.length - 1)] };
    } else if (type === 'elite') {
      // 第11轮：按当前幕筛选精英池（第N幕 = act N），增强后兜底全池
      const elitePool = ENEMIES.elite.filter(e => !e.act || e.act === Math.min(G.act + 1, 3));
      const ep = elitePool.length ? elitePool : ENEMIES.elite;
      enemyData = { ...ep[Math.floor(rng() * ep.length)] };
    } else {
      // 第11轮：按当前幕筛选普通怪池
      const normalPool = ENEMIES.normal.filter(e => !e.act || e.act === Math.min(G.act + 1, 3));
      const np = normalPool.length ? normalPool : ENEMIES.normal;
      enemyData = { ...np[Math.floor(rng() * np.length)] };
    }
    // 翼规则修正：生命 / 随从攻击 / 起手法力 / 起手手牌（战斗数值层生效，Hub 与地图只展示文案）
    enemyData = applyWingMods(enemyData);
  }
  // 无限模式缩放：超过最后一翼后每轮回 +18% 生命、+12% 攻击
  const endlessLoop = (G.mode === 'endless') ? Math.max(0, G.act - (WINGS.length - 1)) : 0;
  const endlessBoost = endlessLoop > 0 ? Math.pow(1.18, endlessLoop) : 1;
  const endlessAtkBoost = endlessLoop > 0 ? Math.pow(1.12, endlessLoop) : 1;
  if (endlessBoost !== 1) {
    enemyData.hp = Math.floor(enemyData.hp * endlessBoost);
    enemyData.attack = Math.max(1, Math.floor((enemyData.attack || 0) * endlessAtkBoost));
  }
  
  G.enemy = {
    ...enemyData,
    hp: enemyData.hp, maxHp: enemyData.hp,
    armor: 0,
    hand: [], drawPile: [], discardPile: [], minions: [],
    // 翼规则「起手 +N 法力」直接体现在敌方初始法力（首回合再 +1）
    maxMana: enemyData.wingManaBonus || 0, mana: enemyData.wingManaBonus || 0, overload: 0,
    weapon: null,
    spellPower: 0,
    intent: null,
    // 冒险模式 2.0：Boss 专属英雄技能（每 every 个敌方回合自动结算一次）
    heroPower: enemyData.heroPower || null,
    powerTick: 0,
    evolvePoints: enemyData.isBoss ? 2 : 1,
  };
  
  // Apply difficulty to enemy stats
  if (G.difficulty) {
    const d = DIFFICULTY_SETTINGS[G.difficulty];
    if (d) {
      const mods = (G.challengeMods || []).includes('challenge_wounds') ? 1.15 : 1;
      G.enemy.maxHp = Math.floor(G.enemy.maxHp * d.enemyHpMult * mods);
      G.enemy.hp = G.enemy.maxHp;
    }
  }
  // 异变「凶兆」：敌方生命 +10%（高风险换取碎晶 +25%，见 saveMetaProgress）
  if (typeof hasAnomaly === 'function' && hasAnomaly('anomaly_omen')) {
    G.enemy.maxHp = Math.floor(G.enemy.maxHp * 1.1);
    G.enemy.hp = G.enemy.maxHp;
  }
  // M3 高阶难度：Boss 英雄技能 / 阶段技能的触发间隔缩短。
  // 只改本场战斗的副本（G.enemy 是浅拷贝，直接改 phases[i].every 会污染 BOSSES 数据表）。
  const diffCfg = G.difficulty ? DIFFICULTY_SETTINGS[G.difficulty] : null;
  const bossPowerBonus = (diffCfg && diffCfg.bossPowerBonus) || 0;
  if (bossPowerBonus > 0 && G.enemy.heroPower) {
    G.enemy.heroPower = { ...G.enemy.heroPower, every: Math.max(1, (G.enemy.heroPower.every || 1) - bossPowerBonus) };
  }
  if (bossPowerBonus > 0 && Array.isArray(G.enemy.phases)) {
    G.enemy.phases = G.enemy.phases.map((p) => ({ ...p, every: p.every ? Math.max(1, p.every - bossPowerBonus) : p.every }));
  }
  
  // Build enemy deck
  const dEnemyAtk = (G.difficulty && DIFFICULTY_SETTINGS[G.difficulty]) ? ((DIFFICULTY_SETTINGS[G.difficulty].enemyAtkMult || 1) * ((G.challengeMods || []).includes('challenge_wounds') ? 1.15 : 1)) : 1;
  enemyData.deck.forEach(id => {
    const data = getCardData(id);
    if (data) {
      // Apply difficulty attack multiplier to enemy minions/weapons (getCardData returns a fresh copy)
      if (data.type === 'minion' || data.type === 'weapon') {
        if (dEnemyAtk !== 1) data.attack = Math.max(1, Math.round((data.attack || 0) * dEnemyAtk));
        // 翼规则「敌方随从攻击 +N」：只影响随从/武器攻击，不影响法术与生命
        if (enemyData.wingAtkBonus) data.attack = Math.max(1, (data.attack || 0) + enemyData.wingAtkBonus);
      }
      G.enemy.drawPile.push({ ...data, uid: uid() });
    }
  });
  shuffle(G.enemy.drawPile);
  
  // Reset player for battle
  let battleDeck = G.player.deck;
  if (isTut1 || isTut2) {
    battleDeck = TUTORIAL_DECK.map(id => { const data = getCardData(id); return data ? { ...data, uid: uid() } : null; }).filter(Boolean);
  }
  G.player.drawPile = [...battleDeck];
  shuffle(G.player.drawPile);
  G.player.hand = [];
  G.player.discardPile = [];
  G.player.minions = [];
  G.player.weapon = null;
  G.player.armor = 0;
  G.player.mana = 0;
  G.player.maxMana = 0;
  const MANA_CAP = 10 + (hasRelic('max_mana_plus') ? 1 : 0);
  G.player.spellPower = (hasRelic('spell_power') ? 1 : 0) + (hasRelic('spell_power_1') ? 1 : 0) + (hasRelic('spell_power_2') ? 2 : 0) + (hasRelic('spell_power_3') ? 3 : 0)
    // 升级祝福「奥术专注」：与遗物加成走同一条结算路径（来源区分开，便于日志排查）
    + (typeof perkStacks === 'function' ? perkStacks('perk_spell') : 0);
  G.player.heroPower.used = false;
  G.player.overload = 0;
  G.player.divineShield = false;
  // 第9轮：进化次数 = 基础2 + 局外强化 start_evolve 等级 + 进化之心遗物
  G.player.evolvePoints = 2 + (typeof metaLevel === 'function' ? metaLevel('start_evolve') : 0) + (hasRelic('evolve_boost') ? 1 : 0);

  // Relic: armor start（meta_armor 按等级提供护甲）
  if (hasRelic('armor_start')) {
    const metaArmor = G.relics.find(r => r.effect === 'armor_start' && r.level);
    G.player.armor += 3 + (metaArmor ? 2 * metaArmor.level : 0);
  }
  // 升级祝福「钢铁意志」：每层战斗开始 +4 护甲（与遗物护甲可叠加）
  const perkArmor = (typeof perkStacks === 'function') ? perkStacks('perk_armor') : 0;
  if (perkArmor > 0) G.player.armor += 4 * perkArmor;
  // 异变「磐石之躯」：每场战斗开始 +6 护甲
  if (typeof hasAnomaly === 'function' && hasAnomaly('anomaly_armor')) G.player.armor += 6;
  
  // Relic: extra mana start（按等级提升首回合法力）
  if (hasRelic('extra_mana_start')) {
    const mm = G.relics.find(r => r.effect === 'extra_mana_start' && r.level);
    G.player.maxMana = 1 + (mm ? mm.level : 0);
    G.player.mana = G.player.maxMana;
  }
  // 升级祝福「魔力涌动」：每层第 1 回合 +1 法力（只在战斗开始时结算，不会逐回合复利）
  const perkMana = (typeof perkStacks === 'function') ? perkStacks('perk_mana') : 0;
  if (perkMana > 0) {
    G.player.maxMana += perkMana;
    G.player.mana = G.player.maxMana;
  }
  // 异变「魔力涌动」：每场战斗首回合 +1 法力（startPlayerTurn 会再 +1 常规成长）
  if (typeof hasAnomaly === 'function' && hasAnomaly('anomaly_mana')) {
    G.player.maxMana += 1;
    G.player.mana = G.player.maxMana;
  }
  // 第9轮：战神之怒遗物（英雄技能免费）
  if (hasRelic('hero_power_free')) G.player.heroPower.cost = 0;
  // 第9轮：圣盾徽章遗物（战斗开始英雄获得圣盾）
  if (hasRelic('start_shield')) { G.player.divineShield = true; }
  
  // Draw starting hand (3 cards + relic bonus + 升级祝福「洞察先机」)
  let drawCount = NumericConfig.START_DRAW + (hasRelic('extra_draw') ? 1 : 0) + (hasRelic('extra_draw_2') ? 2 : 0) + (hasRelic('extra_draw_3') ? 3 : 0)
    + ((typeof perkStacks === 'function') ? perkStacks('perk_draw') : 0)
    // 异变「先见之明」：起手 +1 张
    + ((typeof hasAnomaly === 'function' && hasAnomaly('anomaly_draw')) ? 1 : 0);
  for (let i = 0; i < drawCount; i++) {
    drawCard(G.player, false);
  }
  // Enemy starting hand (difficulty affects it + 翼规则)
  const enemyDrawCount = (G.difficulty === 'easy' ? 3 : G.difficulty === 'hard' ? 5 : 4) + (enemyData.wingHandBonus || 0);
  for (let i = 0; i < enemyDrawCount; i++) {
    drawCard(G.enemy, false);
  }
  // Coin start
  if (hasRelic('coin_start')) {
    G.player.hand.push({ ...getCardData('the_coin'), uid: uid() });
  }

  // 第15轮：敌人专属被动——战斗开始召唤小怪
  if (G.enemy.passive === 'summon_on_start') {
    for (let i = 0; i < 2; i++) {
      if (G.enemy.minions.length < 7) {
        const m = createMinion({ id: 'passive_summon_' + uid(), name: '鱼人幼崽', art: '🐠', attack: 1, hp: 2, cost: 1, type: 'minion' }, false);
        G.enemy.minions.push(m);
      }
    }
    addBattleLog('鱼人领袖召唤了2只鱼人幼崽', 'enemy');
  }
  
  G.battle = { __epoch: ++battleEpoch, turn: 1, isPlayerTurn: true, turnPhase: 'player', log: [], targetingMode: null, selectedMinion: null, isHeroAttacker: false, heroCanAttack: false, ended: false, enemyType: type, safetyTimer: null, attackSafetyTimer: null, spellTargeting: null, battlecryTargeting: null, heroPowerTargeting: null, firstCardPlayed: false, tutorialMsg: (isTut1 || isTut2) ? enemyData.tutorialMsg : null };
  G.battleStats = { dmgDealt: 0, dmgTaken: 0, cardsPlayed: 0, spellsCast: 0, minionsKilled: 0 };
  // 每场战斗按「自动战斗日志」设置重置日志展开状态（战斗中手动切换只影响本场）
  if (typeof applyBattleLogSetting === 'function') applyBattleLogSetting();
  
  // Start player turn
  startPlayerTurn();
  
  showScreen('battle');
  renderBattle();
  playMusic(type === 'boss' ? 'boss' : 'battle');
  addBattleLog(`战斗开始！对手：${enemyData.name}`, 'system');
}

function startPlayerTurn() {
  if (G.battle.safetyTimer) { clearTimeout(G.battle.safetyTimer); G.battle.safetyTimer = null; }
  if (G.battle.attackSafetyTimer) { clearTimeout(G.battle.attackSafetyTimer); G.battle.attackSafetyTimer = null; }
  G.battle.isPlayerTurn = true;
  G.battle.turnPhase = 'player';
  G.battle.turn++;
  if (G.battle.turn > 1) {
    // 每日挑战「法力充盈」：每回合额外 +1 法力。与常规成长同处「每回合只结算一次」，
    // 不随回合数复利累加（上限仍受 GAME_CONFIG.battle.maxMana / 遗物约束）。
    G.player.maxMana = Math.min(GAME_CONFIG.battle.maxMana + (hasRelic('max_mana_plus') ? 1 : 0), G.player.maxMana + 1 + (G.manaBoost || 0));
  }
  G.player.mana = G.player.maxMana - G.player.overload - ((G.challengeMods || []).includes('challenge_weakness') ? 1 : 0);
  // 第21轮：法力之泉——每回合开始+1能量
  if (hasRelic('mana_spring')) {
    G.player.mana = Math.min(GAME_CONFIG.battle.maxMana, G.player.mana + 1);
    addBattleLog('法力之泉：额外+1能量', 'player');
  }
  // 第21轮：龙鳞护体——每回合开始+3护甲
  if (hasRelic('dragon_scale')) {
    G.player.armor += 3;
    if (typeof floatText === 'function') floatText('player-portrait', '+3', 'armor');
  }
  // 第21轮：咒术人偶——每回合开始使敌人虚弱
  if (hasRelic('hex_doll') && typeof applyStatus === 'function' && G.enemy) {
    applyStatus(G.enemy, 'weak', 1, 2);
  }
  // 第22轮：暗影王冠——每回合开始对敌人造成3点伤害
  if (hasRelic('shadow_crown') && G.enemy && !G.enemy.dead) {
    const before = G.enemy.hp;
    dealDamage(G.enemy, 3, G.player);
    if (typeof floatText === 'function' && G.enemy.hp < before) floatText('enemy-portrait', '-' + (before - G.enemy.hp), 'damage');
  }
  // 第22轮：灵魂棱镜——每回合开始恢复5点生命
  if (hasRelic('soul_prism')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 5);
    if (typeof floatText === 'function') floatText('player-portrait', '+5', 'heal');
  }
  // 第22轮：虚空之握——每回合开始使敌人获得2层易伤
  if (hasRelic('void_grasp') && typeof applyStatus === 'function' && G.enemy) {
    applyStatus(G.enemy, 'vulnerable', 2, 2);
  }
  // 第23轮：黑曜甲胄——每回合开始获得8点护甲
  if (hasRelic('obsidian_armor')) {
    G.player.armor += 8;
    if (typeof floatText === 'function') floatText('player-portrait', '+8甲', 'block');
  }
  // 第23轮：奥术洪流——每回合开始获得2点额外能量
  if (hasRelic('arcane_overflow')) {
    G.player.mana += 2;
    if (typeof floatText === 'function') floatText('player-portrait', '+2能', 'mana');
  }
  // 第23轮：凋零光环——每回合开始使敌人获得2层中毒
  if (hasRelic('withering_aura') && typeof applyStatus === 'function' && G.enemy) {
    applyStatus(G.enemy, 'poison', 2, 2);
  }
  // Relic: armor_turn
  if (hasRelic('armor_turn')) {
    G.player.armor += 1;
    floatText('player-portrait', '+1', 'heal');
  }
  // 第12轮：生命泉——每回合开始恢复2点生命
  if (hasRelic('regen_2')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 2);
    floatText('player-portrait', '+2', 'heal');
  }
  // 第12轮：智慧卷轴——每回合开始额外抽1张
  if (hasRelic('extra_draw')) {
    drawCard(G.player, true);
    addBattleLog('智慧卷轴：额外抽1张牌', 'player');
  }
  if (G.player.overload > 0) { addBattleLog(`你的法力被过载削减${G.player.overload}点`, 'system'); }
  addBattleLog(`—— 第 ${Math.ceil(G.battle.turn / 2)} 回合 · 你的回合 ——`, 'system');
  G.player.overload = 0;
  G.player.heroPower.used = false;
  G.battle.heroCanAttack = !!G.player.weapon;
  G.battle.firstCardPlayed = false;
  resetChain();

  // 第15轮：玩家回合开始结算状态（中毒扣血等）+ 敏捷护甲
  if (typeof tickStatuses === 'function') tickStatuses(G.player);
  if (typeof hasStatus === 'function' && hasStatus(G.player, 'agility')) {
    G.player.armor += G.player.states.agility.stacks;
    floatText('player-portrait', '+' + G.player.states.agility.stacks + '甲', 'armor');
  }

  // P1-1: start_of_turn effects on player minions
  G.player.minions.forEach(m => {
    if (m.startOfTurn && !m.dead) {
      switch (m.startOfTurn) {
    case 'draw_1':
          drawCard(G.player, true);
          addBattleLog(`${m.name}的回合开始效果：抽1张牌`, 'player');
          break;
        case 'heal_2':
          G.player.hp = Math.min(G.player.maxHp, G.player.hp + 2);
          floatText('player-portrait', '+2', 'heal');
          addBattleLog(`${m.name}的回合开始效果：恢复2点生命`, 'player');
          break;
        case 'buff_self':
          m.attack = (m.attack || 0) + 1;
          m.currentHp = (m.currentHp || 0) + 1;
          addBattleLog(`${m.name}的回合开始效果：+1/+1`, 'player');
          break;
        case 'armor_1':
          G.player.armor += 1;
          floatText('player-portrait', '+1', 'heal');
          addBattleLog(`${m.name}的回合开始效果：+1护甲`, 'player');
          break;
        case 'deal_enemy_1':
          if (G.enemy) { dealDamage(G.enemy, 1, m); }
          break;
      }
    }
  });

  // Draw card (extra draw relic)
  drawCard(G.player, true);
  if (hasRelic('extra_draw')) {
    const ed = G.relics.find(r => r.effect === 'extra_draw' && r.level);
    const extra = ed ? ed.level : 1;
    for (let i = 0; i < extra; i++) drawCard(G.player, true);
  }
  if (G.player.hp <= 0) { onBattleLost(); return; }

  // Unfreeze player minions and reset attacks
  G.player.minions.forEach(m => {
    if (m.frozen) {
      m.frozen = false;
      m.canAttack = false;
    } else {
      m.canAttack = true;
    }
    if (m.windfury) m.attacksLeft = 2;
    else m.attacksLeft = 1;
    if (!m.charge && m.turnPlayed === G.battle.turn) {
      m.canAttack = false;
      m.attacksLeft = 0;
    }
  });

  setEndTurnButtonState('player');
  const turnInfoEl = document.getElementById('battle-turn-info');
  if (turnInfoEl) turnInfoEl.textContent = `第 ${Math.ceil(G.battle.turn / 2)} 回合 - 你的回合`;

  computeEnemyIntent();
  renderBattle();
}

function endTurn() {
  if (!G.battle || G.battle.ended || !G.battle.isPlayerTurn) return;
  // 地图界面也会存在一个占位 G.battle（ended:false），但此时 G.enemy 为 null；
  // 若不加此守卫，在地图上按 Enter/空格 结束回合会抛 TypeError（读取 null.hp）。
  if (!G.enemy) return;
  // 第10轮：时空穿梭额外回合（连续玩家回合，敌方不动）
  if (G.battle.extraTurn) {
    G.battle.extraTurn = false;
    G.battle.turnPhase = 'extra';
    addBattleLog('—— 时空穿梭 · 额外回合 ——', 'system');
    startPlayerTurn();
    return;
  }
  G.battle.isPlayerTurn = false;
  G.battle.turnPhase = 'enemy_start';
  setEndTurnButtonState('enemy');

  // End of turn effects (player)
  G.player.minions.forEach(m => {
    if (m.endTurn === 'rag_damage') {
      const targets = [...G.enemy.minions, G.enemy].filter(t => !t.dead);
      if (targets.length > 0) {
        const target = targets[Math.floor(rng() * targets.length)];
        dealDamage(target, 8, G.player);
        addBattleLog(`${m.name}的火焰打击造成8点伤害！`, 'player');
      }
    }
  });

  // Relic: fire aura
  if (hasRelic('fire_aura')) {
    dealDamage(G.enemy, 1, G.player);
    addBattleLog('灼热光环对敌方造成1点伤害', 'player');
  }

  // Relic: regen (end of turn)
  if (hasRelic('regen')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 1);
    playSfx('heal');
  }
  // Relic: regen_2 (end of turn)
  if (hasRelic('regen_2')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 2);
    playSfx('heal');
  }
  // Relic: fire_aura_2
  if (hasRelic('fire_aura_2')) {
    dealDamage(G.enemy, 3, G.player);
    addBattleLog('烈焰王冠对敌方造成3点伤害', 'player');
  }
  // Relic: fire_aura_3 (第9轮新增末日之焰)
  if (hasRelic('fire_aura_3')) {
    dealDamage(G.enemy, 4, G.player);
    addBattleLog('末日之焰对敌方造成4点伤害', 'player');
  }
  // Relic: regen_3 (第9轮新增生命之环)
  if (hasRelic('regen_3')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 3);
    playSfx('heal');
  }

  // Relic: light_well (priest signature, end of turn)
  if (hasRelic('light_well')) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 2);
    floatText('player-portrait', '+2', 'heal');
    playSfx('heal');
  }

  renderBattle();
  if (G.enemy.hp <= 0) { onBattleWon(); return; }

  // Safety timer: force enemy turn to end after 10 seconds
  const myEpoch = G.battle.__epoch;
  G.battle.safetyTimer = setTimeout(() => {
    if (G && G.battle && G.battle.__epoch === myEpoch && !G.battle.ended && !G.battle.isPlayerTurn) {
      /* error handled */
      try { finishEnemyTurn(); } catch(e) { DIAG.error('safety-finish-enemy-turn', e); }
    }
  }, 10000);

  setTimeout(() => {
    // 战斗纪元校验：若这段时间内玩家重开一局 / 进入新战斗，G.battle 已被替换，
    // 上一局的定时器不能再操作新战斗（否则会把 isPlayerTurn 等状态改坏）。
    try {
      if (!G || !G.battle || !G.enemy || G.battle.__epoch !== myEpoch) return;
      startEnemyTurn();
    }
    catch(e) { DIAG.error('battle', e); forceStartPlayerTurn(); }
  }, animDelay(300));
}


// ===================== ENEMY PERSONALITY =====================
// Personality passive abilities that trigger during battle.
// 'vampiric'  - enemy heals for damage it deals
// 'frenzy'    - gains +1 attack each time it takes damage
// 'guardian'  - gains armor at start of its turn
// 'commander' - minions get +1 attack while alive
// 'swarm'     - summons a 1/1 at start of its turn if board empty
// 'reflect'   - reflects damage back when taking damage

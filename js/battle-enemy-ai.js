const ENEMY_PERSONALITY_INFO = {
  vampiric:  '🩸 吸血：造成伤害时恢复等量生命',
  frenzy:    '🔥 狂怒：受到伤害时攻击+1',
  guardian:  '🛡️ 守护：每回合获得3点护甲',
  commander: '⚔️ 指挥官：己方随从攻击+1',
  swarm:     '🐝 群聚：回合开始召唤1/1',
  reflect:   '🪞 反伤：受到伤害时反弹1点',
};

function getPersonalityText() {
  if (!G.enemy || !G.enemy.personality) return '';
  return ENEMY_PERSONALITY_INFO[G.enemy.personality] || '';
}

// Called at the start of the enemy turn
function applyEnemyPersonalityTurnStart() {
  if (!G.enemy || !G.enemy.personality || G.battle.ended) return;
  const p = G.enemy.personality;
  const e = G.enemy;

  if (p === 'guardian') {
    e.armor += 3;
    floatText('enemy-portrait', '+3甲', 'armor');
    addBattleLog(`${e.name}的守护特性生效，获得3点护甲`, 'enemy');
  }
  if (p === 'swarm') {
    const alive = e.minions.filter(m => !m.dead).length;
    if (alive < 2) {
      e.minions.push(createMinion({ id: 'person_swarm_' + uid(), name: '小生物', cost: 0, type: 'minion', attack: 1, hp: 1, art: '🐝', text: '' }, false));
      addBattleLog(`${e.name}的群聚特性生效，召唤一个1/1小生物`, 'enemy');
    }
  }
  if (p === 'commander') {
    e.minions.forEach(m => {
      if (!m.dead) { m.currentAttack = (m.currentAttack || m.attack || 0) + 1; }
    });
    addBattleLog(`${e.name}的指挥官特性生效，己方随从攻击+1`, 'enemy');
  }
}

// Called when the enemy deals damage (for vampiric)
function applyEnemyPersonalityOnDealDamage(dmg) {
  if (!G.enemy || G.enemy.personality !== 'vampiric' || !(dmg > 0)) return;
  const e = G.enemy;
  const before = e.hp;
  e.hp = Math.min(e.maxHp, e.hp + dmg);
  const healed = e.hp - before;
  if (healed > 0) {
    floatText('enemy-portrait', '+' + healed, 'heal');
    addBattleLog(`${e.name}的吸血特性生效，恢复${healed}点生命`, 'enemy');
  }
}

// Called when the enemy takes damage (for frenzy / reflect)
function applyEnemyPersonalityOnTakeDamage(dmg, source) {
  if (!G.enemy || !G.enemy.personality || !(dmg > 0) || G.enemy.dead) return;
  const p = G.enemy.personality;
  const e = G.enemy;

  if (p === 'frenzy') {
    e.frenzyBonus = (e.frenzyBonus || 0) + 1;
    // Apply to all enemy minions and hero attacks
    e.minions.forEach(m => {
      if (!m.dead) { m.currentAttack = (m.currentAttack || m.attack || 0) + 1; }
    });
    addBattleLog(`${e.name}的狂怒特性生效，攻击+1！`, 'enemy');
  }
  if (p === 'reflect' && source) {
    dealDamage(source, 1, e);
    floatText(source === G.player ? 'player-portrait' : 'enemy-portrait', '-1', 'damage');
    addBattleLog(`${e.name}的反伤特性生效，反弹1点伤害`, 'enemy');
  }
}


function startEnemyTurn() {
  // 敌方回合由定时器安排；若这期间玩家重开一局/退出，G/G.battle/G.enemy 可能已为空，
  // 迟到的回调不应继续操作战斗状态。
  if (!G || !G.battle || !G.enemy || !G.player) return;
  if (G.battle.ended) return;
  G.battle.isPlayerTurn = false;
  G.battle.turnPhase = 'enemy_play';
  G.battle.turn++;
  addBattleLog(`—— 敌方回合 ${Math.floor(G.battle.turn / 2)} 开始 ——`, 'enemy');
  G.enemy.maxMana = Math.min(GAME_CONFIG.battle.maxMana, G.enemy.maxMana + 1);
  G.enemy.mana = G.enemy.maxMana - (G.enemy.overload || 0);
  G.enemy.overload = 0;
  if ((G.challengeMods || []).includes('challenge_armored')) {
    G.enemy.armor += 2;
    addBattleLog('荆棘之墙：敌人获得2点护甲', 'enemy');
  }
  // 第15轮：敌人专属被动——回合开始效果
  if (G.enemy.passive === 'heal_turn') {
    const heal = Math.max(1, Math.floor(G.enemy.maxHp * 0.05));
    G.enemy.hp = Math.min(G.enemy.maxHp, G.enemy.hp + heal);
    floatText('enemy-portrait', '+' + heal, 'heal');
    addBattleLog('亡灵术士汲取生命恢复' + heal + '点', 'enemy');
  }
  if (G.enemy.passive === 'strength_gain') {
    if (typeof applyStatus === 'function') applyStatus(G.enemy, 'strength', 1);
    addBattleLog('兽人战狂怒火上涌，力量+1', 'enemy');
  }
  if (G.enemy.passive === 'spell_buff') {
    G.enemy.spellPower = (G.enemy.spellPower || 0) + 1;
    addBattleLog('暗影法师凝聚魔力，法术强度+1', 'enemy');
  }

  // Enemy personality: turn start effects
  applyEnemyPersonalityTurnStart();

  drawCard(G.enemy, false);
  addBattleLog(`敌方抽牌（手牌${G.enemy.hand.length}张）`, 'enemy');
  if (G.enemy.hp <= 0) { onBattleWon(); return; }

  // Unfreeze enemy minions
  G.enemy.minions.forEach(m => {
    if (m.frozen) { m.frozen = false; m.canAttack = false; }
    else { m.canAttack = true; m.attacksLeft = m.windfury ? 2 : 1; }
  });

  resetChain();
  G.enemy.intent = '敌方回合';
  // 第28轮：Boss 转阶段检查（阶段切换 + 每回合阶段技能）
  if (G.enemy && G.enemy.isBoss && G.enemy.phases) checkBossPhase(G.enemy);
  // 冒险模式 2.0：Boss 专属英雄技能（独立于阶段技能；每 every 个敌方回合结算一次）
  if (G.enemy && G.enemy.isBoss && G.enemy.heroPower && G.enemy.heroPower.skill && G.enemy.heroPower.every) {
    G.enemy.powerTick = (G.enemy.powerTick || 0) + 1;
    if (G.enemy.powerTick % G.enemy.heroPower.every === 0) {
      if (typeof applyBossPhaseSkill === 'function') applyBossPhaseSkill(G.enemy, G.enemy.heroPower.skill);
      addBattleLog(`💠 ${G.enemy.name} 使用英雄技能：${G.enemy.heroPower.name}`, 'enemy');
    }
  }
  // 第15轮：敌方回合开始结算状态 + 敏捷护甲
  if (typeof tickStatuses === 'function') tickStatuses(G.enemy);
  if (typeof hasStatus === 'function' && hasStatus(G.enemy, 'agility')) {
    G.enemy.armor += G.enemy.states.agility.stacks;
    floatText('enemy-portrait', '+' + G.enemy.states.agility.stacks + '甲', 'armor');
  }
  document.getElementById('battle-turn-info').textContent = `第 ${Math.floor(G.battle.turn / 2)} 回合 - 敌方回合`;
  setEndTurnButtonState('enemy');
  renderBattle();

  setTimeout(() => {
    try { enemyAITurn(); }
    catch(e) { DIAG.error('battle', e); forceFinishEnemyTurn(); }
  }, animDelay(700));
}

function enemyAITurn() {
  if (G.battle.ended) return;
  tryPlayEnemyCard();

  function tryPlayEnemyCard() {
    if (G.battle.ended) return;
    if (G.enemy.hp <= 0) { onBattleWon(); return; }
    if (G.enemy.mana <= 0 || G.enemy.hand.length === 0) { proceedToAttacks(); return; }

    const aiType = G.enemy.ai;
    const sortedHand = [...G.enemy.hand].sort((a, b) => enemyCardScore(b, aiType) - enemyCardScore(a, aiType));
    let played = false;
    for (let i = 0; i < sortedHand.length; i++) {
      const card = sortedHand[i];
      if ((card.cost || 0) <= G.enemy.mana) {
        if (card.type === 'minion' && G.enemy.minions.length < 7) {
          playEnemyMinion(card);
          played = true;
          break;
        } else if (card.type === 'spell') {
          if (canEnemyUseSpell(card)) {
            playEnemySpell(card);
            if (G.player.hp <= 0) { onBattleLost(); return; }
            played = true;
            break;
          }
        } else if (card.type === 'weapon' && !G.enemy.weapon) {
          playEnemyWeapon(card);
          played = true;
          break;
        }
      }
    }

    if (played) {
      renderBattle();
      setTimeout(() => {
        try { tryPlayEnemyCard(); }
        catch(e) { DIAG.error('enemy-play-card', e); proceedToAttacks(); }
      }, animDelay(600));
    } else {
      proceedToAttacks();
    }
  }

  function proceedToAttacks() {
    if (G.battle.ended) return;
    if (G.enemy.hp <= 0) { onBattleWon(); return; }
    // 敌方AI进化：自动进化场上可进化且值得进化的随从
    try {
      const evolvable = G.enemy.minions.filter(m => !m.dead && canEvolve(G.enemy, m));
      const priority = evolvable.filter(m => (m.evolveEffect === 'deal_2' || m.evolveEffect === 'deal_2_all' || m.evolveEffect === 'buff_beasts_1_1' || m.evolveEffect === 'summon_2_2'));
      const candidates = priority.length > 0 ? priority : evolvable;
      if (candidates.length > 0 && G.enemy.evolvePoints > 0) {
        const target = candidates[Math.floor(rng() * candidates.length)];
        evolveMinion(G.enemy, target);
        renderBattle();
      }
    } catch(e) { DIAG.error('ai-evolve', e); }
    G.enemy.intent = '攻击中...';
    renderBattle();
    setTimeout(() => {
      try { enemyAttacks(); }
      catch(e) { DIAG.error('battle', e); forceFinishEnemyTurn(); }
    }, animDelay(500));
  }
}

// Enemy AI behavior profile: aggressive goes face, control clears minions,
// spell is balanced, boss is aggressive-but-clear. Falls back to balanced.
function enemyAIProfile() {
  const t = G && G.enemy && G.enemy.ai;
  switch (t) {
    case 'aggressive': return { minionChance: 0.12, preferHighAtk: false };
    case 'control':    return { minionChance: 0.65, preferHighAtk: true };
    case 'spell':      return { minionChance: 0.35, preferHighAtk: true };
    case 'boss':       return { minionChance: 0.5,  preferHighAtk: true };
    default:           return { minionChance: 0.3,  preferHighAtk: false };
  }
}

// Score how much this enemy AI wants to play a given card (higher = earlier)
function enemyCardScore(card, ai) {
  let score = (card.cost || 0) * 10;
  const removal = ['assassinate','polymorph','mind_control','flamestrike','consecration','equality','blizzard','lightning_storm'];
  const faceDmg = ['deal_3_face','deal_6_face','deal_10_face','arcane_missiles'];
  if (ai === 'aggressive') {
    if (card.type === 'minion') score += 6;
    if (card.charge) score += 4;
    if (card.type === 'weapon') score += 5;
    if (card.type === 'spell' && card.effect && faceDmg.includes(card.effect)) score += 15;
    if (card.taunt) score -= 2;
  } else if (ai === 'control') {
    if (card.type === 'spell' && removal.includes(card.effect)) score += 20;
    if (card.taunt) score += 8;
    if (card.type === 'spell' && card.effect === 'heal_5') score += 6;
    if (card.type === 'minion' && card.attack <= 2) score -= 5;
  } else if (ai === 'spell') {
    if (card.type === 'spell') score += 9;
    if (card.spellDamage) score += 6;
    if (card.type === 'spell' && removal.includes(card.effect)) score += 8;
  }
  return score;
}

function enemyAttacks() {
  if (G.battle.ended) return;
  G.battle.turnPhase = 'enemy_attack';
  const minions = G.enemy.minions.filter(m => m.canAttack && m.attacksLeft > 0 && !m.dead);
  let idx = 0;

  // Safety: if attack phase takes too long, force finish
  G.battle.attackSafetyTimer = setTimeout(() => {
    if (G.battle && !G.battle.ended && !G.battle.isPlayerTurn && G.battle.turnPhase === 'enemy_attack') {
      /* error handled */
      forceFinishEnemyTurn();
    }
  }, 8000);

  function attackNext() {
    if (G.battle.ended) return;
    if (idx >= minions.length) {
      // Enemy hero weapon attack
      if (G.enemy.weapon && G.enemy.weapon.currentDurability > 0 && !G.battle.ended) {
        const taunts2 = G.player.minions.filter(pm => pm.taunt && !pm.dead && !pm.stealth);
        let wTarget;
        if (taunts2.length > 0) {
          wTarget = taunts2[Math.floor(rng() * taunts2.length)];
        } else if (G.player.minions.length > 0 && rng() < enemyAIProfile().minionChance) {
          wTarget = G.player.minions[Math.floor(rng() * G.player.minions.length)];
        } else {
          wTarget = G.player;
        }
        enemyWeaponAttack(wTarget);
        renderBattle();
        if (G.player.hp <= 0) { onBattleLost(); return; }
        if (G.enemy.hp <= 0) { onBattleWon(); return; }
      }
      finishEnemyTurn();
      return;
    }
    const m = minions[idx];
    idx++;
    if (!m || m.dead || !m.canAttack || m.attacksLeft <= 0) { setTimeout(() => { try { attackNext(); } catch(e) { DIAG.error('battle', e); forceFinishEnemyTurn(); } }, animDelay(50)); return; }

    // Choose target (AI-dependent: aggressive goes face, control clears minions)
    const taunts = G.player.minions.filter(pm => pm.taunt && !pm.dead && !pm.stealth);
    const aiProfile = enemyAIProfile();
    let target;
    if (taunts.length > 0) {
      target = taunts[Math.floor(rng() * taunts.length)];
    } else if (G.player.minions.length > 0 && rng() < aiProfile.minionChance) {
      // 潜行随从不能被指定为目标；若场上随从全部潜行，候选为空，
      // 此时必须回退打英雄，否则 target === undefined，attack() 解引用 target.name 抛 TypeError，
      // 被外层兜底吞掉后敌方回合提前结束、剩余攻击被静默跳过。
      const candidates = [...G.player.minions].filter(pm => !pm.stealth);
      if (aiProfile.preferHighAtk) candidates.sort((a, b) => (b.currentAttack || 0) - (a.currentAttack || 0));
      if (candidates.length > 0) {
        target = candidates[Math.floor(rng() * Math.min(3, candidates.length))];
      } else {
        target = G.player;
      }
    } else {
      target = G.player;
    }

    attack(m, target, true);
    m.attacksLeft--;
    if (m.attacksLeft <= 0) m.canAttack = false;
    renderBattle();

    if (G.player.hp <= 0) { onBattleLost(); return; }
    if (G.enemy.hp <= 0) { onBattleWon(); return; }

    setTimeout(() => {
      try { attackNext(); }
      catch(e) { DIAG.error('battle', e); forceFinishEnemyTurn(); }
    }, animDelay(600));
  }
  attackNext();
}

function enemyWeaponAttack(target) {
  if (!G.enemy.weapon) return;
  const atkDmg = G.enemy.weapon.attack;
  const targetName = target === G.player ? '你的英雄' : (target.name || '随从');
  addBattleLog(`敌方英雄装备 ${G.enemy.weapon.name} 攻击 ${targetName}，造成${atkDmg}点伤害`, 'enemy');
  if (target === G.player) {
    dealDamage(G.player, atkDmg, G.enemy);
    floatText('player-portrait', '-' + atkDmg, 'damage');
  } else {
    const targetDmg = target.currentAttack || 0;
    dealDamage(target, atkDmg, G.enemy);
    if (!target.dead && targetDmg > 0) {
      dealDamage(G.enemy, targetDmg, G.player);
    }
  }
  G.enemy.weapon.currentDurability--;
  if (G.enemy.weapon.currentDurability <= 0) G.enemy.weapon = null;
  cleanupDeadMinions();
}

function finishEnemyTurn() {
  if (G.battle.ended) return;
  if (G.battle.isPlayerTurn) return; // Already transitioned to player turn
  // Clear safety timers
  if (G.battle.safetyTimer) { clearTimeout(G.battle.safetyTimer); G.battle.safetyTimer = null; }
  if (G.battle.attackSafetyTimer) { clearTimeout(G.battle.attackSafetyTimer); G.battle.attackSafetyTimer = null; }
  addBattleLog(`—— 敌方回合结束 ——`, 'enemy');

  // End of enemy turn effects
  G.enemy.minions.forEach(m => {
    if (m.endTurn === 'rag_damage') {
      const targets = [...G.player.minions, G.player].filter(t => !t.dead);
      if (targets.length > 0) {
        const target = targets[Math.floor(rng() * targets.length)];
        dealDamage(target, 8, G.enemy);
      }
    }
  });

  renderBattle();
  if (G.player.hp <= 0) { onBattleLost(); return; }
  if (G.enemy.hp <= 0) { onBattleWon(); return; }

  // Start player turn
  setTimeout(() => {
    try { startPlayerTurn(); }
    catch(e) { DIAG.error('battle', e); forceStartPlayerTurn(); }
  }, animDelay(300));
}

// Safety fallbacks
function forceFinishEnemyTurn() {
  /* error handled */
  try { finishEnemyTurn(); } catch(e) { DIAG.error('battle', e); forceStartPlayerTurn(); }
}

function forceStartPlayerTurn() {
  /* error handled */
  // 同样可能被上一局的迟到定时器调用，需判空
  if (!G || !G.battle || !G.enemy) return;
  if (G.battle.safetyTimer) { clearTimeout(G.battle.safetyTimer); G.battle.safetyTimer = null; }
  if (G.battle.attackSafetyTimer) { clearTimeout(G.battle.attackSafetyTimer); G.battle.attackSafetyTimer = null; }
  G.battle.isPlayerTurn = true;
  G.battle.turnPhase = 'player';
  G.battle.ended = false;
  G.enemy.intent = null;
  G.player.heroPower.used = false;
  G.player.minions.forEach(m => {
    if (m.frozen) { m.frozen = false; m.canAttack = false; }
    else { m.canAttack = true; m.attacksLeft = m.windfury ? 2 : 1; }
  });
  try { drawCard(G.player, true); if (hasRelic('extra_draw')) drawCard(G.player, true); } catch(e) { DIAG.error('turn-start-draw', e); }
  setEndTurnButtonState('player');
  renderBattle();
}

function setEndTurnButtonState(state) {
  const btn = document.getElementById('end-turn-btn');
  if (!btn) return;
  btn.classList.remove('enemy-turn');
  if (state === 'enemy') {
    btn.classList.add('enemy-turn');
    btn.disabled = true;
    btn.textContent = '敌方回合';
  } else {
    btn.disabled = false;
    btn.textContent = '结束回合';
  }
}

// ===================== CARD PLAYING =====================
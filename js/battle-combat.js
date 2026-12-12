function attack(attacker, target, isEnemyAttacking) {
  const owner = isEnemyAttacking ? G.enemy : G.player;
  const opponent = isEnemyAttacking ? G.player : G.enemy;

  // 潜行：随从攻击后解除潜行
  if (attacker.stealth) attacker.stealth = false;

  // Deal damage
  let atkDmg = attacker.currentAttack || attacker.attack || 0;
  // 第15轮：力量状态——本方随从攻击力+层数
  if (typeof hasStatus === 'function' && !isEnemyAttacking && hasStatus(G.player, 'strength')) atkDmg += G.player.states.strength.stacks;
  if (typeof hasStatus === 'function' && isEnemyAttacking && hasStatus(G.enemy, 'strength')) atkDmg += G.enemy.states.strength.stacks;
  // Relic: crit_strike (30% double damage)
  if (!isEnemyAttacking && hasRelic('crit_strike') && rng() < 0.3) {
    atkDmg *= 2;
    addBattleLog('暴击！造成双倍伤害', 'player');
    floatText(target === G.player ? 'player-portrait' : (target === G.enemy ? 'enemy-portrait' : 'minion-' + (target.uid||'')), '暴击!', 'crit');
  }
  // Relic: lifesteal (minions heal for damage dealt)
  if (!isEnemyAttacking && hasRelic('lifesteal') && attacker !== G.player) {
    const healAmt = Math.max(1, atkDmg);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + Math.floor(healAmt / 2));
    floatText('player-portrait', '+' + Math.floor(healAmt / 2), 'heal');
  }

  // Log attack context (damage details logged by dealDamage)
  if (isEnemyAttacking) {
    const attackerName = attacker.name || '敌方随从';
    const targetName = target === G.player ? '你的英雄' : (target.name || '随从');
    addBattleLog(`敌方 ${attackerName} 攻击 ${targetName}`, 'enemy');
  } else {
    const attackerName = attacker.name || '随从';
    const targetName = target === G.enemy ? '敌方英雄' : (target.name || '随从');
    addBattleLog(`你的 ${attackerName} 攻击 ${targetName}`, 'player');
  }

  if (target === G.player || target === G.enemy) {
    dealDamage(target, atkDmg, owner);
    floatText(target === G.player ? 'player-portrait' : 'enemy-portrait', '-' + atkDmg, 'damage');
    // Enemy personality: vampiric heals the enemy for damage dealt
    if (isEnemyAttacking) applyEnemyPersonalityOnDealDamage(atkDmg);
    // Thorns relic: when the enemy hits your hero, reflect 1 damage to the attacker
    if (isEnemyAttacking && hasRelic('thorns') && !attacker.dead) {
      dealDamage(attacker, 1, G.player);
    }
    if (isEnemyAttacking && hasRelic('thorns_2') && !attacker.dead) {
      dealDamage(attacker, 2, G.player);
    }
    // Thorns_3 relic (第9轮新增荆棘圣域): reflect 3
    if (isEnemyAttacking && hasRelic('thorns_3') && !attacker.dead) {
      dealDamage(attacker, 3, G.player);
    }
  } else {
    // Minion vs minion
    const targetDmg = target.currentAttack || 0;

    // dealDamage handles divine shield and 0 damage correctly
    dealDamage(target, atkDmg, owner);
    // Enemy personality: vampiric heals the enemy for damage dealt
    if (isEnemyAttacking) applyEnemyPersonalityOnDealDamage(atkDmg);

    // Counterattack - only if target can fight back
    if (!attacker.dead && targetDmg > 0) {
      dealDamage(attacker, targetDmg, opponent);
    }
    
    // Freeze on hit (water elemental)
    if (attacker.freezeOnHit && !target.dead) {
      if (target === G.player || target === G.enemy) {
        // can't freeze hero in this simplified version
      } else {
        target.frozen = true;
        target.canAttack = false;
      }
    }
    
    // Thorns relic: when the enemy hits your minion, reflect 1 damage to the attacker
    if (isEnemyAttacking && hasRelic('thorns') && !attacker.dead) {
      dealDamage(attacker, 1, G.player);
    }
    // Thorns_2 relic: reflect 2
    if (isEnemyAttacking && hasRelic('thorns_2') && !attacker.dead) {
      dealDamage(attacker, 2, G.player);
    }
    // Thorns_3 relic (第9轮新增荆棘圣域): reflect 3
    if (isEnemyAttacking && hasRelic('thorns_3') && !attacker.dead) {
      dealDamage(attacker, 3, G.player);
    }
  }
  
  // Queue attack animation
  if (attacker.uid) {
    queueAnim({ type: 'attack', attackerUid: attacker.uid, direction: isEnemyAttacking ? 'left' : 'right' });
  }
  // Remove dead minions
  cleanupDeadMinions();
  renderBattle();
  
  if (G.player.hp <= 0) onBattleLost();
  if (G.enemy.hp <= 0) onBattleWon();
}

// Lifesteal: a minion with lifesteal heals its owner by the damage it deals
function applyLifesteal(source, dmg) {
  if (!source || !source.lifesteal || !(dmg > 0)) return;
  const healer = source.isPlayer ? G.player : G.enemy;
  const before = healer.hp;
  healer.hp = Math.min(healer.maxHp, healer.hp + dmg);
  const healed = healer.hp - before;
  if (healed > 0) {
    floatText(healer === G.player ? 'player-portrait' : 'enemy-portrait', '+' + healed, 'heal');
    addBattleLog(`${source.name || '随从'} 吸血，恢复${healed}点生命`, source.isPlayer ? 'player' : 'enemy');
  }
}

// ===================== 第28轮：Boss 转阶段机制 =====================
// Boss 配置 phases: [{ hpRatio: 0.4, onEnter: 'skill', skill: 'skill', every: 3 }, ...]
// hpRatio 为 HP 比例阈值；首次低于阈值触发 onEnter（转阶段一次性），此后每 every 回合触发 skill（阶段常驻技能）
function checkBossPhase(b) {
  if (!b || b.dead || b.enragedPhaseOver) return;
  b.phaseTurnCount = (b.phaseTurnCount || 0) + 1;
  const ratio = (b.hp || 0) / (b.maxHp || 1);
  let active = 0;
  for (let i = 0; i < b.phases.length; i++) {
    if (ratio <= b.phases[i].hpRatio) active = i + 1;
  }
  // 转阶段（进入更高阶段，一次性触发 onEnter）
  if (active > (b.activePhase || 0)) {
    const prev = b.activePhase || 0;
    b.activePhase = active;
    // 冒险模式 2.0：阶段切换是全屏演出（文字横幅），异步动画不影响战斗结算
    if (typeof showBossPhaseBanner === 'function') showBossPhaseBanner(b.name, active);
    for (let p = prev; p < active; p++) {
      const ph = b.phases[p];
      addBattleLog(`🔮 ${b.name} 进入第${p + 1}阶段！`, 'enemy');
      if (ph.onEnter) applyBossPhaseSkill(b, ph.onEnter);
    }
  }
  // 当前阶段常驻技能（每 every 回合触发）
  const cur = b.activePhase ? b.phases[b.activePhase - 1] : null;
  if (cur && cur.skill && cur.every) {
    b.phaseTick = (b.phaseTick || 0) + 1;
    if (b.phaseTick % cur.every === 0) applyBossPhaseSkill(b, cur.skill);
  }
}

function applyBossPhaseSkill(b, skill) {
  if (!skill || b.dead) return;
  switch (skill) {
    case 'summon': {
      let n = 0;
      for (let i = 0; i < 2 && b.minions.length < 7; i++) {
        b.minions.push(createMinion({ id: 'bps_' + uid(), name: b.name + '的爪牙', cost: 0, type: 'minion', attack: 3, hp: 3, art: '👾', text: '' }, false));
        n++;
      }
      if (n) addBattleLog(`${b.name} 召唤了${n}个爪牙！`, 'enemy');
      break;
    }
    case 'buff': {
      b.minions.forEach(m => { if (!m.dead) { m.currentAttack += 2; m.currentHp += 2; m.maxHp += 2; } });
      addBattleLog(`${b.name} 使随从获得+2/+2`, 'enemy');
      break;
    }
    case 'clear_armor': {
      const lost = G.player.armor || 0;
      G.player.armor = 0;
      addBattleLog(`${b.name} 撕裂了你的护甲（${lost}点）！`, 'enemy');
      break;
    }
    case 'aoe': {
      dealDamage(G.player, 3, b);
      G.player.minions.forEach(m => dealDamage(m, 3, b));
      addBattleLog(`${b.name} 发动裂境冲击，你方全体受到3点伤害`, 'enemy');
      break;
    }
    case 'heal': {
      const heal = Math.min(b.maxHp, b.hp + 10) - b.hp;
      b.hp += heal;
      floatText('enemy-portrait', '+' + heal, 'heal');
      addBattleLog(`${b.name} 汲取虚空能量恢复${heal}点生命`, 'enemy');
      break;
    }
    case 'weaken': {
      if (typeof applyStatus === 'function') applyStatus(G.player, 'weak', 2);
      addBattleLog(`${b.name} 对你施加了2层虚弱`, 'enemy');
      break;
    }
    case 'mana_burn': {
      G.player.overload = (G.player.overload || 0) + 1;
      addBattleLog(`${b.name} 扰乱魔力，你下回合过载1`, 'enemy');
      break;
    }
    case 'strike': {
      dealDamage(G.player, 3, b);
      addBattleLog(`${b.name} 对英雄造成3点伤害`, 'enemy');
      break;
    }
    case 'fortify': {
      b.armor = (b.armor || 0) + 5;
      floatText('enemy-portrait', '+5甲', 'armor');
      addBattleLog(`${b.name} 获得5点护甲`, 'enemy');
      break;
    }
    case 'insight': {
      for (let i = 0; i < 2; i++) drawCard(b, false);
      addBattleLog(`${b.name} 抽了2张牌`, 'enemy');
      break;
    }
    case 'drain': {
      dealDamage(G.player, 2, b);
      const heal = Math.min(b.maxHp, b.hp + 2) - b.hp;
      b.hp += heal;
      if (heal > 0) floatText('enemy-portrait', '+' + heal, 'heal');
      addBattleLog(`${b.name} 汲取生命：造成2点伤害并回复${heal}点生命`, 'enemy');
      break;
    }
    default: break;
  }
}

// Boss enrage: special effect once when a boss drops to half HP
function triggerBossEnrage() {
  const b = G.enemy;
  if (!b || !b.isBoss || b.enraged || !b.enrage || b.dead) return;
  b.enraged = true;
  addBattleLog(`⚡ ${b.name} 被激怒了！`, 'enemy');
  if (b.enrage.summons) {
    b.enrage.summons.forEach(s => {
      if (b.minions.length < 7) {
        b.minions.push(createMinion({ id: 'enrage_' + uid(), name: s.name, cost: 0, type: 'minion', attack: s.attack, hp: s.hp, art: s.art, taunt: !!s.taunt }, false));
      }
    });
    addBattleLog(`${b.name} 召唤了援军！`, 'enemy');
  }
  if (b.enrage.buff) {
    b.minions.forEach(m => { if (!m.dead) { m.currentAttack += b.enrage.buff; m.currentHp += b.enrage.buff; m.maxHp += b.enrage.buff; } });
    addBattleLog(`${b.name} 使随从获得+${b.enrage.buff}/+${b.enrage.buff}`, 'enemy');
  }
  renderBattle();
}

function dealDamage(target, amount, source) {
  if (target.dead || amount <= 0) return;
  // 第21轮：蛮力战斧——玩家造成的伤害+2
  if (source === G.player && hasRelic('brutal_axe')) amount += 2;
  // 第15轮：状态修正——易伤（受伤+50%）/ 虚弱（造成伤害-50%）
  if (typeof hasStatus === 'function' && hasStatus(target, 'vulnerable')) amount = Math.ceil(amount * NumericConfig.VULNERABLE_MULTI);
  if (typeof hasStatus === 'function' && source && hasStatus(source, 'weak')) amount = Math.max(1, Math.ceil(amount * NumericConfig.WEAK_MULTI));
  amount = clampDamage(amount);
  const targetName = target === G.player ? '你的英雄' : target === G.enemy ? '敌方英雄' : (target.name || '随从');
  const sourceName = source ? (source === G.player ? '你' : source === G.enemy ? '敌方' : (source.name || source)) : '疲劳';
  if (target === G.player || target === G.enemy) {
    let remaining = amount;
    let armorAbsorbed = 0;
    if (target.armor > 0) {
      armorAbsorbed = Math.min(target.armor, remaining);
      target.armor -= armorAbsorbed;
      remaining -= armorAbsorbed;
    }
    target.hp -= remaining;
    target.hp = Math.max(0, target.hp);
    // P2-1: Track big damage achievements
    if (remaining >= 15 && target === G.enemy) { if (!isAchievementUnlocked('big_damage')) unlockAchievement('big_damage'); }
    if (remaining >= 30 && target === G.enemy) { if (!isAchievementUnlocked('huge_damage')) unlockAchievement('huge_damage'); }
    if (G.battleStats) {
      const ps = (source === G.player || (source && source.isPlayer === true));
      const es = (source === G.enemy || (source && source.isPlayer === false));
      if (target === G.enemy && ps) G.battleStats.dmgDealt += remaining;
      if (target === G.player && es) G.battleStats.dmgTaken += remaining;
    }
    if (target === G.player) {
      const el = document.getElementById('player-portrait');
      el.classList.add('flash-damage');
      setTimeout(() => el.classList.remove('flash-damage'), 300);
    } else {
      const el = document.getElementById('enemy-portrait');
      el.classList.add('flash-damage');
      setTimeout(() => el.classList.remove('flash-damage'), 300);
    }
    let logMsg = `${sourceName} → ${targetName}：${amount}点伤害`;
    if (armorAbsorbed > 0) logMsg += `（护盾抵消${armorAbsorbed}）`;
    logMsg += `（剩余${target.hp}）`;
    addBattleLog(logMsg, source === G.player ? 'player' : source === G.enemy ? 'enemy' : 'system');
    // Boss enrage: triggers once when the boss drops to half HP
    if (target === G.enemy && G.enemy.isBoss && !G.enemy.enraged && !G.enemy.dead && G.enemy.hp <= G.enemy.maxHp * GAME_CONFIG.boss.enrageHpThreshold) {
      triggerBossEnrage();
    }
    // Lifesteal: source minion with lifesteal heals its owner by damage dealt
    applyLifesteal(source, remaining);
    // Enemy personality: frenzy / reflect on taking damage
    if (target === G.enemy && !G.enemy.dead) {
      applyEnemyPersonalityOnTakeDamage(remaining, source);
    }
    // 第15轮：敌人专属被动——受伤叠甲
    if (target === G.enemy && !G.enemy.dead && G.enemy.passive === 'armor_on_hit' && remaining > 0) {
      G.enemy.armor += 2;
      floatText('enemy-portrait', '+2甲', 'armor');
      addBattleLog('黑骑士的铁壁：受击获得2点护甲', 'enemy');
    }
    // 第15轮：死亡中断——英雄死亡立即结算胜负，终止后续效果链
    if (target.hp <= 0 && !G.battle.ended) {
      if (target === G.player) { onBattleLost(); } else { onBattleWon(); }
      return;
    }
  } else {
    if (target.divineShield) {
      target.divineShield = false;
      addBattleLog(`${sourceName} → ${targetName}：圣盾抵消伤害`, source === G.player ? 'player' : 'system');
      return;
    }
    target.currentHp -= amount;
    if (G.battleStats) {
      const ps = (source === G.player || (source && source.isPlayer === true));
      const es = (source === G.enemy || (source && source.isPlayer === false));
      if (target.isPlayer && es) G.battleStats.dmgTaken += amount;
      if (!target.isPlayer && ps) G.battleStats.dmgDealt += amount;
    }
    // Poisonous: a poisonous source destroys any minion it damages (divine shield blocks it)
    if (source && source.poisonous && !target.dead) {
      target.currentHp = 0;
      addBattleLog(`${sourceName} 的剧毒效果触发！`, source.isPlayer ? 'player' : 'enemy');
    }
    addBattleLog(`${sourceName} → ${targetName}：${amount}点伤害（剩余${target.currentHp}）`, source === G.player ? 'player' : source === G.enemy ? 'enemy' : 'system');
    if (target.currentHp <= 0) {
      target.dead = true;
      if (target.uid) queueAnim({ type: 'death', uid: target.uid });
      playSfx('death');
      if (G.battleStats && !target.isPlayer && (source === G.player || (source && source.isPlayer === true))) G.battleStats.minionsKilled++;
      addBattleLog(`${targetName}被消灭`, 'system');
      // P2-1: Track kill achievements
      if (!target.isPlayer) {
        trackStat('totalKills');
        if (!isAchievementUnlocked('first_blood')) unlockAchievement('first_blood');
        if (source && source.poisonous && G.enemy && G.enemy.isBoss) { if (!isAchievementUnlocked('poison_kill')) unlockAchievement('poison_kill'); }
        if (target.overkill && target.overkill > 0 && !isAchievementUnlocked('overkill')) unlockAchievement('overkill');
      }
      checkDeathrattle(target, target.isPlayer ? G.player : G.enemy, target.isPlayer ? G.enemy : G.player);
    }
    // Lifesteal: source minion with lifesteal heals its owner by damage dealt
    applyLifesteal(source, amount);
  }
}

function checkDeathrattle(minion, owner, opponent) {
  if (!minion.deathrattle) return;
  switch (minion.deathrattle) {
    case 'deal_face_1':
      dealDamage(opponent, 1, owner);
      break;
    case 'summon_2_2':
      if (owner.minions.length < 7) {
        const m = createMinion({ name: '幽灵', art: '👻', attack: 2, hp: 2, cost: 2, type: 'minion' }, owner === G.player);
        owner.minions.push(m);
      }
      break;
    case 'summon_4_4':
      if (owner.minions.length < 7) {
        const m = createMinion({ name: '亡灵', art: '💀', attack: 4, hp: 4, cost: 4, type: 'minion' }, owner === G.player);
        owner.minions.push(m);
      }
      break;
    case 'summon_0_2_taunt':
      if (owner.minions.length < 7) {
        const m = createMinion({ name: '镜像', art: '🪞', attack: 0, hp: 2, cost: 1, type: 'minion', taunt: true }, owner === G.player);
        owner.minions.push(m);
      }
      break;
    case 'buff_friendly_2_2':
      const friends = owner.minions.filter(m => !m.dead);
      if (friends.length > 0) {
        const f = friends[Math.floor(rng() * friends.length)];
        f.currentAttack += 2; f.currentHp += 2; f.maxHp += 2;
      }
      break;
    case 'draw_1_owner':
      drawCard(owner, true);
      break;
    case 'mind_control_random':
      if (opponent.minions.length > 0) {
        const m = opponent.minions[Math.floor(rng() * opponent.minions.length)];
        m.isPlayer = !m.isPlayer;
        opponent.minions = opponent.minions.filter(x => x.uid !== m.uid);
        if (owner === G.player) applyRelicToMinion(m);
        owner.minions.push(m);
      }
      break;

    case 'summon_3_3':
      if (owner.minions.length < 7) {
        owner.minions.push(createMinion({ id: 'dr_3_3_' + uid(), name: '召唤物', art: '🗿', attack: 3, hp: 3, cost: 3, type: 'minion' }, owner === G.player));
      }
      break;
    case 'draw_2_owner':
      drawCard(owner, true); drawCard(owner, true);
      break;
    case 'summon_1_1_charge':
      if (owner.minions.length < 7) {
        const m = createMinion({ id: 'dr_1_1_' + uid(), name: '小兵', art: '⚔️', attack: 1, hp: 1, cost: 1, type: 'minion', charge: true }, owner === G.player);
        m.canAttack = true; m.attacksLeft = 1;
        owner.minions.push(m);
      }
      break;
  }
}

function cleanupDeadMinions() {
  let deadPlayerCount = 0;
  let deadEnemyCount = 0;
  // 复生处理：死亡但可复生的随从复活
  G.player.minions.forEach(m => {
    if (m.dead) {
      if (maybeRebirth(m, G.player)) { deadPlayerCount = deadPlayerCount; }
      else { deadPlayerCount++; }
    }
  });
  G.enemy.minions.forEach(m => {
    if (m.dead) {
      if (maybeRebirth(m, G.enemy)) { deadEnemyCount = deadEnemyCount; }
      else { deadEnemyCount++; }
    }
  });
  G.player.minions = G.player.minions.filter(m => !m.dead);
  G.enemy.minions = G.enemy.minions.filter(m => !m.dead);
  // Relic: heal_on_kill (player heals when enemy minions die)
  if (deadEnemyCount > 0 && hasRelic('heal_on_kill') && G.battle && !G.battle.ended) {
    const healKill = deadEnemyCount * 2;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + healKill);
    floatText('player-portrait', '+' + healKill, 'heal');
    addBattleLog(`杀戮治疗：恢复${healKill}点生命`, 'player');
  }
  if (deadPlayerCount > 0 && hasRelic('deathrattle_draw') && G.battle && !G.battle.ended) {
    for (let i = 0; i < deadPlayerCount; i++) drawCard(G.player, true);
  }
}



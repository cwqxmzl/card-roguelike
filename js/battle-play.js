function playCard(card, index) {
  if (!G.battle.isPlayerTurn || G.battle.ended) {
    if (typeof showToast === 'function') showToast('现在不是你的回合', 'error');
    return;
  }
  if (getCardCost(card) > G.player.mana) {
    // 费用不足：给出明确原因（需要多少 / 当前多少），而不是点击后毫无反应
    if (typeof showToast === 'function') {
      showToast(`法力不足：${card.name} 需要 ${getCardCost(card)} 点法力（当前 ${G.player.mana}）`, 'error');
    }
    return;
  }
  // 连锁计数在打出时递增（结算在卡牌效果之后）

  // For targeted cards, enter targeting mode WITHOUT spending mana yet
  if (card.type === 'minion' && card.battlecry && needsBattlecryTarget(card) && hasBattlecryTargets(card) && G.player.minions.length < 7) {
    G.battle.battlecryTargeting = { card: card, index: index, targetType: getBattlecryTargetType(card) };
    G.battle.targetingMode = 'battlecry';
    renderBattle();
    return;
  }
  if (card.type === 'spell' && needsTarget(card)) {
    // 没有合法目标时不要进入指向模式：否则玩家会停留在一个点不了任何目标的界面，
    // 只能靠 Esc / 点击空白处退出（战吼牌在同一位置已有同类检查）。
    if (!hasSpellTargets(card)) {
      addBattleLog(`没有可选目标，无法施放 ${card.name}`, 'system');
      if (typeof showToast === 'function') showToast(`没有可选目标，无法施放 ${card.name}`, 'error');
      renderBattle();
      return;
    }
    G.battle.spellTargeting = { card: card, index: index, targetType: getSpellTargetType(card) };
    G.battle.targetingMode = 'spell';
    renderBattle();
    return;
  }

  // Board full: refuse to summon before spending mana (keeps hand order intact)
  if (card.type === 'minion' && G.player.minions.length >= GAME_CONFIG.battle.maxMinions) {
    addBattleLog('战场已满，无法召唤更多随从', 'system');
    if (typeof showToast === 'function') showToast('战场已满，无法召唤更多随从', 'error');
    return;
  }

  // Spend mana and remove from hand
  const effCost = getCardCost(card);
  G.player.mana -= effCost;
  G.battle.firstCardPlayed = true;
  // 第27轮：费用返还（打出后返还法力）
  if (card.refund) {
    G.player.mana = Math.min(G.player.maxMana, G.player.mana + card.refund);
    addBattleLog(`${card.name} 返还了${card.refund}点法力`, 'player');
  }
  // Relic: echo_relic (first card each turn returns to hand)
  if (hasRelic('echo_relic') && card.type === 'spell' && !card.echoCopy) {
    const echoCopy = { ...card, uid: uid(), echoCopy: true, echo: true };
    if (G.player.hand.length < GAME_CONFIG.battle.maxHandSize) G.player.hand.push(echoCopy);
    else G.player.discardPile.push(echoCopy);
    addBattleLog(`回响之笛：${card.name}回到了你的手牌`, 'player');
  }
  if (G.battleStats) G.battleStats.cardsPlayed++;
  if (card.type === 'spell' && G.battleStats) G.battleStats.spellsCast++;
  // Overload: this card taxes your next turn's mana
  if (card.overload) {
    G.player.overload += card.overload;
    addBattleLog(`${card.name} 造成过载${card.overload}`, 'system');
  }
  G.player.hand.splice(index, 1);
  playSfx('play');

  // === Advanced mechanics ===
  // 连锁：打出后递增计数并检查触发
  incrementChain();
  checkChainTrigger(card, G.player, G.enemy);
  // 发现：从候选池发现卡牌
  if (card.discoverFrom && card.type === 'spell') {
    triggerDiscover(card, G.player);
  }
  // 魔力增幅：法术计数（在 executeSpell 内部会调用 applySpellboost）
  if (card.type === 'minion') {
    const minion = createMinion(card, true);
    G.player.minions.push(minion);
    addBattleLog(`你打出 ${card.name}`, 'player');

    // Battlecry
    if (card.battlecry) {
      executeBattlecry(card, minion, G.player, G.enemy);
    }
    renderBattle();
    if (G.enemy.hp <= 0) { onBattleWon(); return; }
    if (G.player.hp <= 0) { onBattleLost(); return; }
  } else if (card.type === 'spell') {
    addBattleLog(`你施放 ${card.name}`, 'player');
    executeSpell(card.effect, G.player, G.enemy, card);
    // 魔力增幅：使用法术触发（影之诗 Spellboost）
    applySpellboost();
    cleanupDeadMinions();
    G.player.discardPile.push(card);
    // 回响：返回副本到手牌
    maybeCreateEchoCopy(card);
    renderBattle();
    if (G.enemy.hp <= 0) { onBattleWon(); return; }
    if (G.player.hp <= 0) { onBattleLost(); return; }
  } else if (card.type === 'weapon') {
    G.player.weapon = { ...card, durability: card.durability, currentDurability: card.durability };
    G.battle.heroCanAttack = true;
    if (card.battlecry === 'deal_1_face') {
      dealDamage(G.enemy, 1, G.player);
    }
    addBattleLog(`你装备了 ${card.name}`, 'player');
    renderBattle();
    if (G.enemy.hp <= 0) { onBattleWon(); return; }
  }
}

function createMinion(card, isPlayer) {
  let attack = card.attack || 0;
  let hp = card.hp || 0;
  // Relic: 强化水晶 (+1/+1)
  if (isPlayer && hasRelic('plus_1_1')) { attack += 1; hp += 1; }
  // Relic: 力量符文 (+1 攻击力)
  if (isPlayer && hasRelic('strength')) { attack += 1; }
  // Relic: beast master (+1/+1 for beasts)
  if (isPlayer && hasRelic('beast_master') && card.race === 'beast') { attack += 1; hp += 1; }
  // Relic: battlecry boost (+1/+1 for battlecry minions)
  if (isPlayer && hasRelic('battlecry_boost') && (card.battlecry || (card.text && card.text.includes('战吼')))) { attack += 1; hp += 1; }
  // Relic: taunt bulk (+0/+2 for taunt minions)
  if (isPlayer && hasRelic('taunt_bulk') && card.taunt) { hp += 2; }
  // Relic: divine shield attack (+1 attack for divine shield minions)
  if (isPlayer && hasRelic('divine_shield_attack') && card.divineShield) { attack += 1; }
  // Relic: charge_boost (+1/+1 for charge minions)
  if (isPlayer && hasRelic('charge_boost') && card.charge) { attack += 1; hp += 1; }
  // 第12轮：力量图腾——你的随从攻击力+1
  if (isPlayer && hasRelic('minion_attack_1')) { attack += 1; }
  // 升级祝福「战争号角」：每层让你召唤的随从 +1 攻击力
  if (isPlayer && typeof perkStacks === 'function') { attack += perkStacks('perk_strength'); }
  // Relic: divine protection (divine shield on summon)
  const hasDivine = (isPlayer && hasRelic('divine_protection')) || card.divineShield || false;

  return {
    ...card,
    uid: uid(),
    currentAttack: attack,
    currentHp: hp,
    maxHp: hp,
    taunt: card.taunt || false,
    divineShield: hasDivine,
    frozen: false,
    canAttack: card.charge || false,
    attacksLeft: card.charge ? (card.windfury ? 2 : 1) : 0,
    // turnPlayed 用于「同回合召唤的随从不能立刻攻击」判定。读档后首战 / startBattle 的
    // 敌人被动召唤发生在 G.battle 赋值之前，此时 G.battle 为 null；旧实现直接读
    // G.battle.turn 会抛 TypeError，让「读档 → 进入带召唤被动的战斗」直接开不了局。
    turnPlayed: (G && G.battle) ? G.battle.turn : 0,
    windfury: card.windfury || false,
    charge: card.charge || false,
    stealth: card.stealth || false,
    // 第12轮：法术迸发标记（卡牌自带或法术迸发护符光环）
    spellburst: card.spellburst || (isPlayer && hasRelic('spellburst_aura')) || false,
    spellDamage: card.spellDamage || 0,
    isPlayer: isPlayer,
    dead: false,
    // === Advanced mechanics fields ===
    evolve: card.evolve || false,
    evolved: false,
    evolveEffect: card.evolveEffect || null,
    rebirth: card.rebirth || false,
    rebirthHp: card.rebirthHp || 1,
    rebirthUsed: false,
  };
}

// Battlecry core: applies a single battlecry trigger
function applyBattlecryOnce(card, minion, owner, opponent, target) {
  switch (card.battlecry) {
    case 'deal_1':
      dealDamage(target || opponent, 1, owner);
      break;
    case 'deal_1_face':
      dealDamage(opponent, 1, owner);
      break;
    case 'heal_3':
      if (target) {
        if (target === G.player || target === G.enemy) {
          target.hp = Math.min(target.maxHp, target.hp + 3);
          floatText(target === G.player ? 'player-portrait' : 'enemy-portrait', '+3', 'heal');
        } else {
          target.currentHp = Math.min(target.maxHp, target.currentHp + 3);
        }
      } else {
        owner.hp = Math.min(owner.maxHp, owner.hp + 3);
        floatText(owner === G.player ? 'player-portrait' : 'enemy-portrait', '+3', 'heal');
      }
      break;
    case 'draw_1':
      drawCard(owner, true);
      break;
    case 'freeze_enemy':
      if (target && !target.dead) {
        target.frozen = true;
        target.canAttack = false;
      } else if (opponent.minions.length > 0) {
        const m = opponent.minions[0];
        m.frozen = true;
        m.canAttack = false;
      }
      break;
    case 'dragon_buff':
      const hasDragon = owner.hand.some(c => c.id === 'dragon' || c.art === '🐉');
      if (hasDragon) { minion.currentAttack += 1; minion.currentHp += 1; minion.maxHp += 1; }
      break;
    case 'deathwing':
      // Destroy all other minions, discard hand
      G.player.minions = G.player.minions.filter(m => m.uid === minion.uid);
      G.enemy.minions = [];
      G.player.hand = [];
      break;
    case 'faceless_copy':
      if (target && target.uid !== minion.uid) {
        minion.currentAttack = target.currentAttack;
        minion.currentHp = target.currentHp;
        minion.maxHp = target.maxHp;
        minion.taunt = target.taunt;
        minion.divineShield = target.divineShield;
        minion.art = target.art;
        minion.name = target.name + ' (复制)';
      } else {
        const targets = owner.minions.filter(m => m.uid !== minion.uid);
        if (targets.length > 0) {
          const copy = targets[0];
          minion.currentAttack = copy.currentAttack;
          minion.currentHp = copy.currentHp;
          minion.maxHp = copy.maxHp;
          minion.taunt = copy.taunt;
          minion.divineShield = copy.divineShield;
          minion.art = copy.art;
          minion.name = copy.name + ' (复制)';
        }
      }
      break;
    case 'deal_2_all':
      opponent.minions.filter(m => !m.dead).forEach(m => dealDamage(m, 2, owner));
      break;
    case 'gain_armor_3':
      owner.armor += 3;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得3点护甲`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'heal_4':
      owner.hp = Math.min(owner.maxHp, owner.hp + 4);
      floatText(owner === G.player ? 'player-portrait' : 'enemy-portrait', '+4', 'heal');
      addBattleLog(`${owner === G.player ? '你' : '敌方'}恢复4点生命`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'deal_3_all':
      opponent.minions.filter(m => !m.dead).forEach(m => dealDamage(m, 3, owner));
      break;
    case 'gain_armor_5':
      owner.armor += 5;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得5点护甲`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'gain_armor_8':
      owner.armor += 8;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得8点护甲`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'heal_8':
      owner.hp = Math.min(owner.maxHp, owner.hp + 8);
      floatText(owner === G.player ? 'player-portrait' : 'enemy-portrait', '+8', 'heal');
      addBattleLog(`${owner === G.player ? '你' : '敌方'}恢复8点生命`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'buff_all_2_2':
      owner.minions.forEach(m => { if (!m.dead) { m.currentAttack += 2; m.currentHp += 2; m.maxHp += 2; } });
      addBattleLog(`${owner === G.player ? '你的' : '敌方的'}随从获得+2/+2`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'heal_6':
      owner.hp = Math.min(owner.maxHp, owner.hp + 6);
      floatText(owner === G.player ? 'player-portrait' : 'enemy-portrait', '+6', 'heal');
      addBattleLog(`${owner === G.player ? '你' : '敌方'}恢复6点生命`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'reduce_hand_spells':
      owner.hand.forEach(c => { if (c.type === 'spell' && c.cost > 0) c.cost = Math.max(0, c.cost - 1); });
      addBattleLog(`${owner === G.player ? '你的' : '敌方的'}手牌中所有法术费用-1`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'draw_for_beasts':
      const beastCount = owner.minions.filter(m => !m.dead && m.race === 'beast').length;
      for (let i = 0; i < beastCount; i++) drawCard(owner, true);
      addBattleLog(`${owner === G.player ? '你' : '敌方'}有${beastCount}个野兽随从，抽取${beastCount}张牌`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'buff_murlocs_1_1':
      owner.minions.filter(m => !m.dead && m.race === 'murloc').forEach(m => { m.currentAttack += 1; m.currentHp += 1; m.maxHp += 1; });
      addBattleLog(`${owner === G.player ? '你' : '敌方'}的鱼人获得+1/+1`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'buff_beasts_1_1':
      owner.minions.filter(m => !m.dead && m.race === 'beast').forEach(m => { m.currentAttack += 1; m.currentHp += 1; m.maxHp += 1; });
      addBattleLog(`${owner === G.player ? '你的' : '敌方的'}野兽随从获得+1/+1`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'deal_3_all_incl_hero':
      opponent.minions.filter(m => !m.dead).forEach(m => dealDamage(m, 3, owner));
      dealDamage(opponent, 3, owner);
      addBattleLog(`${owner === G.player ? '你' : '敌方'}对所有敌人造成3点伤害`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'gain_armor_9':
      owner.armor += 9;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得9点护甲`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'gain_armor_2':
      owner.armor += 2;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得2点护甲`, owner === G.player ? 'player' : 'enemy');
      break;

    case 'summon_3_3':
      if (owner.minions.length < 7) {
        owner.minions.push(createMinion({ id: 'summon_3_3_' + uid(), name: '召唤物', cost: 0, type: 'minion', attack: 3, hp: 3, art: '🗿', text: '' }, owner === G.player));
      }
      addBattleLog(`${owner === G.player ? '你' : '敌方'}召唤了一个3/3召唤物`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'gain_armor_4':
      owner.armor += 4;
      addBattleLog(`${owner === G.player ? '你' : '敌方'}获得4点护甲`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'deal_2':
      if (target) dealDamage(target, 2, owner);
      else dealDamage(opponent, 2, owner);
      break;
    case 'summon_1_1_charge':
      if (owner.minions.length < 7) {
        const m = createMinion({ id: 'summon_1_1_' + uid(), name: '小兵', cost: 0, type: 'minion', attack: 1, hp: 1, art: '⚔️', text: '', charge: true }, owner === G.player);
        m.canAttack = true; m.attacksLeft = 1;
        owner.minions.push(m);
      }
      addBattleLog(`${owner === G.player ? '你' : '敌方'}召唤了一个1/1冲锋小兵`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'buff_all_1_1':
      owner.minions.forEach(m => { if (!m.dead) { m.currentAttack += 1; m.currentHp += 1; m.maxHp += 1; } });
      addBattleLog(`${owner === G.player ? '你的' : '敌方的'}随从获得+1/+1`, owner === G.player ? 'player' : 'enemy');
      break;
    // === 第9轮修复：补齐此前缺失的战吼效果（野兽/鱼人体系） ===
    case 'summon_2_2':
      if (owner.minions.length < 7) {
        owner.minions.push(createMinion({ id: 'bc_2_2_' + uid(), name: '召唤物', cost: 0, type: 'minion', attack: 2, hp: 2, art: '✨', text: '' }, owner === G.player));
        addBattleLog(`${owner === G.player ? '你' : '敌方'}召唤了一个2/2随从`, owner === G.player ? 'player' : 'enemy');
      }
      break;
    case 'summon_two_2_2':
      for (let _i = 0; _i < 2 && owner.minions.length < 7; _i++) {
        owner.minions.push(createMinion({ id: 'bc_22_' + uid(), name: '召唤物', cost: 0, type: 'minion', attack: 2, hp: 2, art: '✨', text: '' }, owner === G.player));
      }
      addBattleLog(`${owner === G.player ? '你' : '敌方'}召唤了两个2/2随从`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'buff_beasts_2_2':
      owner.minions.filter(m => !m.dead && m.race === 'beast').forEach(m => { m.currentAttack += 2; m.currentHp += 2; m.maxHp += 2; });
      addBattleLog(`${owner === G.player ? '你的' : '敌方的'}野兽随从获得+2/+2`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'draw_2':
      drawCard(owner, true); drawCard(owner, true);
      addBattleLog(`${owner === G.player ? '你' : '敌方'}抽了两张牌`, owner === G.player ? 'player' : 'enemy');
      break;
    case 'self_hurt_4_draw_2':
      dealDamage(owner, 4, opponent);
      drawCard(owner, true); drawCard(owner, true);
      addBattleLog(`${owner === G.player ? '你' : '敌方'}自伤4点并抽了两张牌`, owner === G.player ? 'player' : 'enemy');
      break;
  }
}

function executeBattlecry(card, minion, owner, opponent, target) {
  applyBattlecryOnce(card, minion, owner, opponent, target);
  // Relic: double battlecry (player only, not for deathwing/faceless)
  if (owner === G.player && hasRelic('double_battlecry') && card.battlecry !== 'deathwing' && card.battlecry !== 'faceless_copy') {
    applyBattlecryOnce(card, minion, owner, opponent, target);
  }
}

function getSpellPower(player) {
  let sp = player.spellPower || 0;
  if (player === G.player && hasRelic('spell_power_3')) sp += 3;
  player.minions.forEach(m => {
    if (!m.dead && m.spellDamage) sp += m.spellDamage;
  });
  return sp;
}

function applyRelicToMinion(m) {
  if (hasRelic('plus_1_1')) { m.currentAttack += 1; m.maxHp += 1; m.currentHp += 1; }
  if (hasRelic('strength')) { m.currentAttack += 1; }
  if (hasRelic('beast_master') && m.race === 'beast') { m.currentAttack += 1; m.maxHp += 1; m.currentHp += 1; }
  if (hasRelic('battlecry_boost') && (m.battlecry || (m.text && m.text.includes('战吼')))) { m.currentAttack += 1; m.maxHp += 1; m.currentHp += 1; }
  if (hasRelic('taunt_bulk') && m.taunt) { m.maxHp += 2; m.currentHp += 2; }
  if (hasRelic('divine_shield_attack') && m.divineShield) { m.currentAttack += 1; }
}

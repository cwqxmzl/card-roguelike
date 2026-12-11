function executeSpell(effect, player, enemy, card, target) {
  const sp = getSpellPower(player);
  const isPlayer = player === G.player;
  const caster = isPlayer ? '你' : '敌方';
  const logType = isPlayer ? 'player' : 'enemy';
  // 第19轮：卡牌升级附带效果（extraEffect）
  if (card && card.extraEffect) {
    if (card.extraEffect === 'draw_1') { drawCard(player, true); }
    else if (card.extraEffect === 'heal_2') {
      const amt = 2;
      player.hp = Math.min(player.maxHp, (player.hp || 0) + amt);
      if (typeof floatText === 'function') floatText('player-portrait', '+' + amt, 'heal');
      if (typeof addBattleLog === 'function') addBattleLog('附带回血：恢复' + amt + '点生命', 'player');
    }
  }
  switch (effect) {
    case 'curse_mire': {
      const cd = getCardData('curse_decrepit');
      if (cd) player.deck.push({ ...cd, uid: uid() });
      addBattleLog('泥沼诅咒：牌组被加入1张朽木诅咒', 'system');
      break;
    }
    case 'arcane_missiles':
      let missileCount = 0;
      for (let i = 0; i < 3 + sp; i++) {
        const targets = [...enemy.minions.filter(m => !m.dead), enemy];
        if (targets.length > 0) {
          const t = targets[Math.floor(Math.random() * targets.length)];
          dealDamage(t, 1, player);
          missileCount++;
        }
      }
      break;
    case 'heal_5':
      if (!target) target = player;
      if (target === G.player || target === G.enemy) {
        target.hp = Math.min(target.maxHp, target.hp + 5);
        floatText(target === G.player ? 'player-portrait' : 'enemy-portrait', '+' + 5, 'heal');
      } else {
        target.currentHp = Math.min(target.maxHp, target.currentHp + 5);
      }
      addBattleLog(`${caster}恢复5点生命（${target === G.player ? '你的英雄' : target === G.enemy ? '敌方英雄' : target.name}）`, logType);
      break;
    case 'deal_1':
      dealDamage(target || enemy, 1 + sp, player);
      break;
    case 'deal_3_face':
      dealDamage(target || enemy, 3 + sp, player);
      break;
    case 'poison_face_5':
      if (typeof applyStatus === 'function') applyStatus(enemy, 'poison', 5);
      else dealDamage(enemy, 5 + sp, player);
      addBattleLog(`${caster}施加了5层中毒`, logType);
      break;
    case 'poison_face_3_draw':
      if (typeof applyStatus === 'function') applyStatus(enemy, 'poison', 3);
      else dealDamage(enemy, 3 + sp, player);
      drawCard(player, true);
      addBattleLog(`${caster}施加了3层中毒并抽1张牌`, logType);
      break;
    case 'vuln_face_2_dmg2':
      if (typeof applyStatus === 'function') applyStatus(enemy, 'vulnerable', 2, 3);
      dealDamage(enemy, 2 + sp, player);
      addBattleLog(`${caster}施加了2层易伤并造成${2 + sp}点伤害`, logType);
      break;
    case 'weak_face_3_draw':
      if (typeof applyStatus === 'function') applyStatus(enemy, 'weak', 3, 3);
      drawCard(player, true);
      addBattleLog(`${caster}施加了3层虚弱并抽1张牌`, logType);
      break;
    case 'deal_6_face':
      dealDamage(target || enemy, 6 + sp, player);
      break;
    case 'deal_10_face':
      dealDamage(target || enemy, 10 + sp, player);
      break;
    case 'draw_2':
      drawCard(player, true);
      drawCard(player, true);
      addBattleLog(`${caster}抽了两张牌`, logType);
      break;
    case 'tutor_minion':
      tutorCard(player, c => c.type === 'minion', '随从');
      break;
    case 'tutor_spell':
      tutorCard(player, c => c.type === 'spell', '法术');
      break;
    case 'tutor_spell_2':
      tutorCard(player, c => c.type === 'spell', '法术');
      tutorCard(player, c => c.type === 'spell', '法术');
      break;
    case 'tutor_weapon':
      tutorCard(player, c => c.type === 'weapon', '武器');
      break;
    case 'tutor_cost_le2':
      tutorCard(player, c => (c.cost || 0) <= 2, '低费');
      break;
    case 'tutor_race_beast':
      tutorCard(player, c => c.race === 'beast', '野兽');
      break;
    case 'tutor_rare_plus':
      tutorCard(player, c => c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'legendary', '稀有');
      break;
    case 'tutor_race_elemental':
      tutorCard(player, c => c.race === 'elemental', '元素');
      break;
    case 'tutor_race_mech':
      tutorCard(player, c => c.race === 'mech', '机械');
      break;
    case 'tutor_race_dragon':
      tutorCard(player, c => c.race === 'dragon', '龙');
      break;
    case 'tutor_race_murloc':
      tutorCard(player, c => c.race === 'murloc', '鱼人');
      break;
    case 'fan_of_knives':
      enemy.minions.forEach(m => dealDamage(m, 1 + sp, player));
      drawCard(player, true);
      addBattleLog(`${caster}使用刀扇${sp > 0 ? '(法术强度+' + sp + ')' : ''}，抽一张牌`, logType);
      break;
    case 'consecration':
      enemy.minions.forEach(m => dealDamage(m, 2 + sp, player));
      break;
    case 'flamestrike':
      enemy.minions.forEach(m => dealDamage(m, 5 + sp, player));
      break;
    case 'lightning_storm':
      enemy.minions.forEach(m => dealDamage(m, 2 + sp, player));
      break;
    case 'blizzard':
      enemy.minions.forEach(m => { dealDamage(m, 3 + sp, player); m.frozen = true; m.canAttack = false; });
      addBattleLog(`${caster}暴风雪${sp > 0 ? '(法术强度+' + sp + ')' : ''}冻结所有敌方随从`, logType);
      break;
    case 'polymorph':
      if (target && !target.dead) {
        const m = target;
        m.currentAttack = 1; m.currentHp = 1; m.maxHp = 1;
        m.taunt = false; m.divineShield = false;
        m.art = '🐑'; m.name = '绵羊';
      } else if (enemy.minions.length > 0) {
        const m = enemy.minions[0];
        m.currentAttack = 1; m.currentHp = 1; m.maxHp = 1;
        m.taunt = false; m.divineShield = false;
        m.art = '🐑'; m.name = '绵羊';
      }
      addBattleLog(`${caster}将随从变形为1/1绵羊`, logType);
      break;
    case 'assassinate':
      if (target && !target.dead) {
        addBattleLog(`${caster}刺杀了 ${target.name}`, logType);
        target.dead = true;
        checkDeathrattle(target, enemy, player);
        enemy.minions = enemy.minions.filter(x => !x.dead);
      } else if (enemy.minions.length > 0) {
        const m = enemy.minions[0];
        addBattleLog(`${caster}刺杀了 ${m.name}`, logType);
        m.dead = true;
        checkDeathrattle(m, enemy, player);
        enemy.minions = enemy.minions.filter(x => !x.dead);
      }
      break;
    case 'mind_control':
      if (target && enemy.minions.includes(target)) {
        addBattleLog(`${caster}控制了 ${target.name}`, logType);
        target.isPlayer = !target.isPlayer;
        if (player === G.player) {
          G.enemy.minions = G.enemy.minions.filter(x => x.uid !== target.uid);
          applyRelicToMinion(target);
          G.player.minions.push(target);
        } else {
          G.player.minions = G.player.minions.filter(x => x.uid !== target.uid);
          G.enemy.minions.push(target);
        }
      } else if (enemy.minions.length > 0) {
        const m = enemy.minions[0];
        addBattleLog(`${caster}控制了 ${m.name}`, logType);
        m.isPlayer = !m.isPlayer;
        if (player === G.player) {
          G.enemy.minions = G.enemy.minions.filter(x => x.uid !== m.uid);
          applyRelicToMinion(m);
          G.player.minions.push(m);
    if (m.uid) queueAnim({ type: 'summon', uid: m.uid });
        } else {
          G.player.minions = G.player.minions.filter(x => x.uid !== m.uid);
          G.enemy.minions.push(m);
        }
      }
      break;
    case 'equality':
      [...G.player.minions, ...G.enemy.minions].forEach(m => { m.currentHp = 1; m.maxHp = 1; });
      addBattleLog(`${caster}将所有随从生命值变为1`, logType);
      break;
    case 'mass_heal':
      player.minions.forEach(m => { m.currentHp = Math.min(m.maxHp, m.currentHp + 2); });
      player.hp = Math.min(player.maxHp, player.hp + 4);
      addBattleLog(`${caster}恢复友方随从2点生命，英雄恢复4点`, logType);
      break;
    case 'gain_mana_1':
      player.mana = Math.min(10, player.mana + 1);
      addBattleLog(`${caster}获得1个法力水晶`, logType);
      break;
    case 'deal_5_draw_1':
      dealDamage(target || enemy, 5 + sp, player);
      drawCard(player, true);
      addBattleLog(`${caster}抽了一张牌`, logType);
      break;
    case 'summon_two_2_2':
      for (let i = 0; i < 2; i++) {
        if (player.minions.length < 7) {
          player.minions.push(createMinion({ id: 'treant_token', name: '树人', cost: 2, attack: 2, hp: 2, rarity: 'common', art: '🌲', text: '' }, player === G.player));
        }
      }
      addBattleLog(`${caster}召唤了两个2/2树人`, logType);
      break;
    case 'summon_two_0_2':
      for (let i = 0; i < 2; i++) {
        if (player.minions.length < 7) {
          player.minions.push(createMinion({ id: 'totem_token', name: '图腾', cost: 1, attack: 2, hp: 2, rarity: 'common', art: '🪔', text: '', taunt: true }, player === G.player));
        }
      }
      addBattleLog(`${caster}召唤了两个2/2嘲讽图腾`, logType);
      break;
    case 'deal_3_draw_1':
      dealDamage(target || enemy, 3 + sp, player);
      drawCard(player, true);
      addBattleLog(`${caster}抽了一张牌`, logType);
      break;
    case 'summon_two_3_3':
      for (let i = 0; i < 2; i++) {
        if (player.minions.length < 7) {
          player.minions.push(createMinion({ id: 'treasure_token', name: '宝藏守护者', cost: 3, attack: 3, hp: 3, rarity: 'common', art: '🗿', text: '' }, player === G.player));
        }
      }
      addBattleLog(`${caster}召唤了两个3/3宝藏守护者`, logType);
      break;
    case 'heal_8':
      if (!target) target = player;
      if (target === G.player || target === G.enemy) {
        target.hp = Math.min(target.maxHp, target.hp + 8);
        floatText(target === G.player ? 'player-portrait' : 'enemy-portrait', '+' + 8, 'heal');
      } else {
        target.currentHp = Math.min(target.maxHp, target.currentHp + 8);
      }
      addBattleLog(`${caster}恢复8点生命`, logType);
      break;
    case 'smite':
      dealDamage(target, 3 + sp, player);
      break;
    case 'pw_shield':
      if (target && target !== G.player && target !== G.enemy && !target.dead) {
        target.currentAttack += 2; target.currentHp += 2; target.maxHp += 2;
        drawCard(player, true);
        addBattleLog(`${caster}为${target.name}施加真言术·盾，+2/+2并抽一张牌`, logType);
      }
      break;
    case 'holy_nova':
      enemy.minions.forEach(m => dealDamage(m, 2 + sp, player));
      player.minions.forEach(m => { m.currentHp = Math.min(m.maxHp, m.currentHp + 2); });
      player.hp = Math.min(player.maxHp, player.hp + 2);
      addBattleLog(`${caster}神圣新星：对敌方随从造成${2 + sp}点伤害，治疗友方角色`, logType);
      break;
    case 'deal_3_all':
      enemy.minions.forEach(m => dealDamage(m, 3 + sp, player));
      addBattleLog(`${caster}对所有敌方随从造成${3 + sp}点伤害`, logType);
      break;
    // === 第29轮：术士自伤换资源 / 牧师加强 ===
    case 'self_hurt_2_draw_2':
      dealDamage(player, 2, enemy);
      drawCard(player, true); drawCard(player, true);
      addBattleLog(`${caster}自伤2点并抽了两张牌`, logType);
      break;
    case 'siphon_5': {
      dealDamage(enemy, 5 + sp, player);
      const sip_heal = Math.min(player.maxHp, player.hp + 5 + sp) - player.hp;
      player.hp += sip_heal;
      floatText('player-portrait', '+' + sip_heal, 'heal');
      addBattleLog(`${caster}造成${5 + sp}点伤害并恢复${sip_heal}点生命`, logType);
      break;
    }
    case 'fel_flame':
      enemy.minions.forEach(m => dealDamage(m, 3 + sp, player));
      dealDamage(enemy, 3 + sp, player);
      dealDamage(player, 3, enemy);
      addBattleLog(`${caster}对所有敌人造成${3 + sp}点伤害，你受到3点反噬`, logType);
      break;
    case 'discard_1_draw_3':
      if (player.hand.length > 0) player.hand.splice(Math.floor(Math.random() * player.hand.length), 1);
      drawCard(player, true); drawCard(player, true); drawCard(player, true);
      addBattleLog(`${caster}弃1张牌并抽了三张牌`, logType);
      break;
    case 'deal_8_discard_1':
      dealDamage(enemy, 8 + sp, player);
      if (player.hand.length > 0) player.hand.splice(Math.floor(Math.random() * player.hand.length), 1);
      addBattleLog(`${caster}造成${8 + sp}点伤害并弃1张牌`, logType);
      break;
    case 'self_hurt_5_summon_55':
      dealDamage(player, 5, enemy);
      if (player.minions.length < 7) player.minions.push(createMinion({ id: 'fel_55_' + uid(), name: '地狱火魔', cost: 0, type: 'minion', attack: 5, hp: 5, art: '🔥', text: '' }, player === G.player));
      addBattleLog(`${caster}自伤5点并召唤5/5地狱火魔`, logType);
      break;
    case 'self_hurt_6_deal_12':
      dealDamage(player, 6, enemy);
      dealDamage(enemy, 12 + sp, player);
      addBattleLog(`${caster}自伤6点并对敌人造成${12 + sp}点伤害`, logType);
      break;
    case 'deal_6_heal_6': {
      dealDamage(enemy, 6 + sp, player);
      const dh_heal = Math.min(player.maxHp, player.hp + 6) - player.hp;
      player.hp += dh_heal;
      floatText('player-portrait', '+' + dh_heal, 'heal');
      addBattleLog(`${caster}造成${6 + sp}点伤害并恢复${dh_heal}点生命`, logType);
      break;
    }
    case 'mass_dispel':
      if (enemy.states) enemy.states = {};
      enemy.minions.forEach(m => { if (m.states) m.states = {}; });
      addBattleLog(`${caster}驱散了所有敌方效果`, logType);
      break;
    case 'heal_8_draw_1':
      player.hp = Math.min(player.maxHp, player.hp + 8);
      drawCard(player, true);
      addBattleLog(`${caster}恢复8点生命并抽一张牌`, logType);
      break;
    case 'holy_nova_3':
      enemy.minions.forEach(m => dealDamage(m, 3 + sp, player));
      player.minions.forEach(m => { m.currentHp = Math.min(m.maxHp, m.currentHp + 3); });
      player.hp = Math.min(player.maxHp, player.hp + 3);
      addBattleLog(`${caster}圣光普照：对敌方随从造成${3 + sp}点伤害，恢复友方3点生命`, logType);
      break;
    case 'deal_8':
      dealDamage(enemy, 8 + sp, player);
      addBattleLog(`${caster}造成${8 + sp}点伤害`, logType);
      break;
    case 'gain_armor_8_draw_1':
      player.armor += 8;
      drawCard(player, true);
      addBattleLog(`${caster}获得8点护甲并抽1张牌`, logType);
      break;
    case 'draw_3':
      drawCard(player, true); drawCard(player, true); drawCard(player, true);
      addBattleLog(`${caster}抽了三张牌`, logType);
      break;
    case 'gain_armor_8':
      player.armor += 8;
      addBattleLog(`${caster}获得8点护甲`, logType);
      break;
    case 'buff_all_2_2':
      player.minions.forEach(m => { if (!m.dead) { m.currentAttack += 2; m.currentHp += 2; m.maxHp += 2; } });
      addBattleLog(`${caster}的所有随从获得+2/+2`, logType);
      break;
    case 'freeze_all':
      enemy.minions.forEach(m => { if (!m.dead) { m.frozen = true; m.canAttack = false; } });
      addBattleLog(`${caster}冻结了所有敌方随从`, logType);
      break;
    case 'deal_5':
      dealDamage(target || enemy, 5 + sp, player);
      break;
    case 'deal_armor':
      dealDamage(enemy, (player.armor || 0), player);
      break;
    case 'holy_fire':
      dealDamage(target || enemy, 6 + sp, player);
      player.hp = Math.min(player.maxHp, player.hp + 6);
      addBattleLog(`${caster}神圣之火：造成${6 + sp}点伤害并恢复6点生命`, logType);
      break;

    case 'deal_2':
      dealDamage(target || enemy, 2 + sp, player);
      break;
    case 'deal_4_all':
      enemy.minions.forEach(m => dealDamage(m, 4 + sp, player));
      dealDamage(enemy, 4 + sp, player);
      addBattleLog(`${caster}对所有敌人造成${4 + sp}点伤害`, logType);
      break;
    case 'gain_armor_4':
      player.armor += 4;
      addBattleLog(`${caster}获得4点护甲`, logType);
      break;
    case 'buff_all_3_3':
      player.minions.forEach(m => { if (!m.dead) { m.currentAttack += 3; m.currentHp += 3; m.maxHp += 3; } });
      addBattleLog(`${caster}的所有随从获得+3/+3`, logType);
      break;
    case 'buff_beasts_2_2':
      player.minions.filter(m => !m.dead && m.race === 'beast').forEach(m => { m.currentAttack += 2; m.currentHp += 2; m.maxHp += 2; });
      addBattleLog(`${caster}的野兽随从获得+2/+2`, logType);
      break;
    // === 第9轮修复：补齐此前缺失的法术效果（德鲁伊/萨满/盗贼体系） ===
    case 'gain_armor_2':
      player.armor += 2;
      addBattleLog(`${caster}获得2点护甲`, logType);
      break;
    case 'gain_armor_3':
      player.armor += 3;
      addBattleLog(`${caster}获得3点护甲`, logType);
      break;
    case 'buff_friendly_2_2':
      {
        const friends = player.minions.filter(m => !m.dead);
        if (friends.length > 0) {
          const f = friends[Math.floor(Math.random() * friends.length)];
          f.currentAttack += 2; f.currentHp += 2; f.maxHp += 2;
          addBattleLog(`${caster}为${f.name}施加印记，+2/+2`, logType);
        }
      }
      break;
    case 'freeze_enemy':
      if (target && !target.dead) {
        target.frozen = true; target.canAttack = false;
        addBattleLog(`${caster}冻结了 ${target.name}`, logType);
      } else if (enemy.minions.length > 0) {
        const m = enemy.minions[0];
        m.frozen = true; m.canAttack = false;
        addBattleLog(`${caster}冻结了 ${m.name}`, logType);
      }
      break;
    case 'buff_all_1_1':
      player.minions.forEach(m => { if (!m.dead) { m.currentAttack += 1; m.currentHp += 1; m.maxHp += 1; } });
      addBattleLog(`${caster}的所有随从获得+1/+1`, logType);
      break;
    case 'summon_1_1_charge':
      if (player.minions.length < 7) {
        const w = createMinion({ id: 'wolf_token_' + uid(), name: '幽灵狼', cost: 2, attack: 1, hp: 1, rarity: 'common', art: '🐺', text: '冲锋', charge: true }, player === G.player);
        w.canAttack = true; w.attacksLeft = 1;
        player.minions.push(w);
        addBattleLog(`${caster}召唤了一只1/1冲锋幽灵狼`, logType);
      }
      break;
    case 'time_warp':
      drawCard(player, true); drawCard(player, true); drawCard(player, true);
      G.battle.extraTurn = true;
      addBattleLog(`${caster}发动时空穿梭！抽3张牌并获得1个额外回合`, logType);
      break;
    case 'summon_two_3_2':
      for (let i = 0; i < 2; i++) {
        if (player.minions.length < 7) {
          player.minions.push(createMinion({ id: 'treant_token2', name: '树人', cost: 3, attack: 3, hp: 2, rarity: 'common', art: '🌲', text: '' }, player === G.player));
        }
      }
      addBattleLog(`${caster}召唤了两个3/2树人`, logType);
      break;
    case 'gain_mana_2':
      player.mana = Math.min(10, player.mana + 2);
      addBattleLog(`${caster}获得2个法力水晶`, logType);
      break;
    case 'gain_mana_draw':
      player.mana = Math.min(10, player.mana + 1);
      drawCard(player, true);
      addBattleLog(`${caster}获得1个法力水晶并抽一张牌`, logType);
      break;
    case 'tutor_rare_plus_2':
      tutorCard(player, c => c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'legendary', '稀有');
      tutorCard(player, c => c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'legendary', '稀有');
      break;
    case 'draw_1':
      drawCard(player, true);
      addBattleLog(`${caster}抽了一张牌`, logType);
      break;
    // === 第9轮新增效果补齐（新职业卡用到的通用数值） ===
    case 'deal_3':
      dealDamage(target || enemy, 3 + sp, player);
      break;
    case 'deal_4':
      dealDamage(target || enemy, 4 + sp, player);
      break;
    case 'heal_4':
      if (!target) target = player;
      if (target === G.player || target === G.enemy) {
        target.hp = Math.min(target.maxHp, target.hp + 4);
        floatText(target === G.player ? 'player-portrait' : 'enemy-portrait', '+4', 'heal');
      } else {
        target.currentHp = Math.min(target.maxHp, target.currentHp + 4);
      }
      addBattleLog(`${caster}恢复4点生命`, logType);
      break;
  }
  // 第12轮：法术迸发机制——玩家施放法术后，有法术迸发的随从+1/+1
  if (isPlayer) {
    G.player.minions.forEach(m => {
      if (!m.dead && m.spellburst) {
        m.currentAttack += 1;
        m.currentHp += 1;
        m.maxHp += 1;
        addBattleLog(`${m.name}的法术迸发：+1/+1`, 'player');
      }
    });
  }
}

// ===================== COMBAT =====================
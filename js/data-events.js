const EVENTS = [
  {
    title: '神秘商人', act: 1,
    text: '一位披着斗篷的商人向你展示一瓶发光的药水。"50金币，这瓶药水能让你在冒险中恢复全部生命。" 他微笑道。',
    choices: [
      { text: '购买药水（花费50金币）', cond: g => g.gold >= 50, action: g => { g.gold -= 50; g.player.maxHp += 5; g.player.hp = g.player.maxHp; log('你喝下药水，全身焕然一新！最大生命值+5'); } },
      { text: '抢夺药水', cond: g => true, action: g => { const dmg = Math.floor(Math.random()*8)+5; g.player.hp -= dmg; log(`商人反击！你受到${dmg}点伤害`); g.gold += 30; log('但你抢到了30金币'); } },
      { text: '离开', cond: g => true, action: g => { log('你转身离去'); } },
    ]
  },
  {
    title: '受伤的旅人', act: 1,
    text: '路旁躺着一位受伤的旅人，他似乎快死了。你可以帮助他，或者搜刮他身上仅剩的财物。',
    choices: [
      { text: '为他疗伤（消耗5点生命）', cond: g => g.player.hp > 5, action: g => { g.player.hp -= 5; g.gold += 40; log('旅人紧紧握住你的手，塞给你40金币作为答谢'); } },
      { text: '搜刮他的财物', cond: g => true, action: g => { g.gold += 25; log('你从旅人身上翻出25金币，心中隐隐不安'); } },
      { text: '继续赶路', cond: g => true, action: g => { log('你不予理会，继续前行'); } },
    ]
  },
  {
    title: '远古祭坛', act: 3,
    text: '你发现了一座发光的远古祭坛。祭坛上刻着古老的符文，似乎可以通过献祭获得力量。',
    choices: [
      { text: '以血为祭（消耗8点生命，获得遗物）', cond: g => g.player.hp > 8, action: g => { g.player.hp -= 8; grantRelic(g); log('祭坛符文亮起刺目红光，一件遗物从虚空中浮现！'); } },
      { text: '献上金币（消耗40金币，升级一张牌）', cond: g => g.gold >= 40, action: g => { g.gold -= 40; g.pendingUpgrade = true; log('金币沉入祭坛，符文闪烁，选择一张卡牌接受祝福'); } },
      { text: '离开祭坛', cond: g => true, action: g => { log('你尊重古老的力量，转身离开'); } },
    ]
  },
  {
    title: '魔法泉眼', act: 1,
    text: '一股清澈的魔法泉水从地下涌出。饮用它可以恢复生命，但你也可以将其收集起来留待后用。',
    choices: [
      { text: '饮用泉水（恢复15点生命）', cond: g => true, action: g => { const heal = Math.min(15, g.player.maxHp - g.player.hp); g.player.hp += heal; log(`清凉的泉水流入体内，你恢复了${heal}点生命`); } },
      { text: '收集泉水（牌组加入2枚幸运币）', cond: g => true, action: g => { g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); log('你将泉水灌入瓶中，获得2张幸运币'); } },
      { text: '两者都要（失去10金币）', cond: g => g.gold >= 10, action: g => { g.gold -= 10; const heal = Math.min(10, g.player.maxHp - g.player.hp); g.player.hp += heal; g.player.deck.push({ ...getCardData('the_coin'), uid: uid() }); log(`你恢复了${heal}点生命并获得1张幸运币`); } },
    ]
  },
  {
    title: '流浪的铁匠', act: 2,
    text: '一位流浪的铁匠提出可以强化你的武器（升级一张武器牌），或者你也可以花金币购买他的护甲。',
    choices: [
      { text: '强化武器（升级一张随机武器牌）', cond: g => g.player.deck.some(c => c.type === 'weapon'), action: g => { const weapons = g.player.deck.filter(c => c.type === 'weapon'); if (weapons.length) { const w = weapons[Math.floor(Math.random()*weapons.length)]; w.upgraded = true; w.attack = (w.attack||0)+1; w.durability = (w.durability||0)+1; log(`${w.name}被强化了！`); } } },
      { text: '购买护甲（消耗25金币，获得3点护甲）', cond: g => g.gold >= 25, action: g => { g.gold -= 25; g.player.armor += 3; log('铁匠为你披上一件坚固的护甲，获得3点护甲'); } },
      { text: '告别铁匠', cond: g => true, action: g => { log('你向铁匠道别'); } },
    ]
  },
  {
    title: '神秘宝箱', act: 2,
    text: '你在路边发现一个布满灰尘的宝箱，锁已经锈迹斑斑。你可以尝试打开它，但要小心陷阱。',
    choices: [
      { text: '强行撬开（可能触发陷阱）', cond: g => true, action: g => { if (Math.random() < 0.5) { g.gold += 60; log('宝箱里装满了金币！获得60金币'); } else { const dmg = Math.floor(Math.random()*6)+4; g.player.hp -= dmg; log(`陷阱触发！你受到${dmg}点伤害，但还是拿到了20金币`); g.gold += 20; } } },
      { text: '用钥匙技巧开启（消耗10金币）', cond: g => g.gold >= 10, action: g => { g.gold -= 10; g.gold += 50; log('你巧妙地打开了宝箱，获得50金币'); } },
      { text: '离开', cond: g => true, action: g => { log('你决定不冒险，继续前行'); } },
    ]
  },
  {
    title: '冒险者营地', act: 2,
    text: '你来到一个冒险者营地，篝火旁坐着几位旅人。他们提供各种服务。',
    choices: [
      { text: '购买治疗（花费30金币，恢复15点生命）', cond: g => g.gold >= 30, action: g => { g.gold -= 30; g.player.hp = Math.min(g.player.maxHp, g.player.hp + 15); log('营地医师为你疗伤，恢复15点生命'); } },
      { text: '购买强化（花费50金币，随机升级一张牌）', cond: g => g.gold >= 50, action: g => { g.gold -= 50; g.pendingUpgrade = true; log('营地锻造师为你强化卡牌'); } },
      { text: '休息（恢复5点生命）', cond: g => true, action: g => { g.player.hp = Math.min(g.player.maxHp, g.player.hp + 5); log('你在篝火旁休息，恢复5点生命'); } },
    ]
  },
  {
    title: '时空裂隙', act: 3,
    text: '一道扭曲的时空裂隙出现在你面前，里面传来未知的能量。进入可能获得强大的力量，也可能迷失在时空之中。',
    choices: [
      { text: '进入裂隙（消耗10点生命，获得一件遗物）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; grantRelic(g); log('你穿越时空裂隙，在虚空中获得了一件遗物！'); } },
      { text: '汲取能量（获得40金币和1张随机牌）', cond: g => true, action: g => { g.gold += 40; log('你汲取了裂隙的能量，获得40金币'); } },
      { text: '绕行', cond: g => true, action: g => { log('你小心翼翼地绕过裂隙，继续冒险'); } },
    ]
  },
  {
    title: '诅咒宝箱', act: 2,
    text: '你发现了一个散发着不祥气息的宝箱。直觉告诉你打开它会有代价，但里面可能有珍贵的东西...',
    choices: [
      { text: '强行开启（消耗6点生命，获得一张稀有卡牌）', cond: g => g.player.hp > 6, action: g => {
        g.player.hp -= 6;
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`宝箱中被诅咒的 ${card.name} 加入了你的牌组`);
      } },
      { text: '解除诅咒（消耗30金币）', cond: g => g.gold >= 30, action: g => {
        g.gold -= 30;
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你安全地获取了 ${card.name}`);
      } },
      { text: '离开宝箱', cond: g => true, action: g => { log('你明智地离开了'); } },
    ]
  },
  {
    title: '许愿池', act: 2,
    text: '清澈的池水映出你的面容。传说向池中投入金币，愿望就会实现...',
    choices: [
      { text: '许愿力量（消耗25金币，随机升级一张牌）', cond: g => g.gold >= 25, action: g => {
        g.gold -= 25;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const card = upgradable[Math.floor(Math.random() * upgradable.length)];
          card.upgraded = true;
          if (card.type === 'minion') { card.attack = (card.attack||0)+1; card.hp = (card.hp||0)+1; }
          else if (card.type === 'spell' && card.cost > 0) card.cost = Math.max(0, card.cost - 1);
          else if (card.type === 'weapon') { card.attack = (card.attack||0)+1; card.durability = (card.durability||0)+1; }
          log(`${card.name} 被许愿池祝福！`);
        } else { log('没有可升级的卡牌，金币沉入池底...'); }
      } },
      { text: '许愿财富（消耗10金币，获得随机宝物）', cond: g => g.gold >= 10, action: g => {
        g.gold -= 10;
        g.gold += Math.floor(Math.random() * 40) + 15;
        log('池水泛起金光，你获得了金币！');
      } },
      { text: '许愿健康（消耗15金币，恢复20点生命）', cond: g => g.gold >= 15, action: g => {
        g.gold -= 15;
        const heal = Math.min(20, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`你恢复了${heal}点生命`);
      } },
      { text: '离开', cond: g => true, action: g => { log('你离开了许愿池'); } },
    ]
  },
  {
    title: '黑暗交易', act: 2,
    text: '一个戴着兜衫的神秘人低声说："我可以给你力量，但你必须付出代价..."',
    choices: [
      { text: '交换生命（失去10生命，获得一个遗物）', cond: g => g.player.hp > 10, action: g => {
        g.player.hp -= 10;
        grantRelic(g);
        log('黑暗的力量涌入，你获得了一件遗物');
      } },
      { text: '交换卡牌（删除3张牌，获得2张稀有牌）', cond: g => g.player.deck.length > 3, action: g => {
        for (let i = 0; i < 3; i++) g.player.deck.pop();
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        for (let i = 0; i < 2; i++) {
          const card = pool[Math.floor(Math.random() * pool.length)];
          g.player.deck.push({ ...card, uid: uid() });
        }
        log('你完成了黑暗交易');
      } },
      { text: '拒绝交易', cond: g => true, action: g => { log('你拒绝了黑暗的诱惑'); } },
    ]
  },
  {
    title: '迷路的冒险者', act: 1,
    text: '一位迷路的冒险者向你求助。作为回报，他可以分享地图信息或给你一些补给。',
    choices: [
      { text: '分享补给（获得15金币和1张牌）', cond: g => true, action: g => {
        g.gold += 15;
        const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`冒险者给了你 ${card.name} 和15金币`);
      } },
      { text: '请求指路（恢复10点生命）', cond: g => true, action: g => {
        const heal = Math.min(10, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`冒险者为你疗伤，恢复${heal}点生命`);
      } },
      { text: '抢夺他的装备', cond: g => true, action: g => {
        const dmg = Math.floor(Math.random() * 6) + 3;
        g.player.hp -= dmg;
        g.gold += 35;
        log(`冒险者反抗！你受到${dmg}点伤害，但抢到了35金币`);
      } },
    ]
  },
  {
    title: '时空裂隙', act: 3,
    text: '空间在你面前扭曲，一个闪光的裂隙悬浮在空中。你能感受到其中蕴含的强大能量，但靠近它也充满危险。',
    choices: [
      { text: '进入裂隙（随机正负面效果）', cond: g => g.player.hp > 5, action: g => {
        const roll = Math.random();
        if (roll < 0.35) {
          g.player.maxHp += 5; g.player.hp = g.player.maxHp;
          log('时空能量强化了你！最大生命值+5');
        } else if (roll < 0.65) {
          for (let i = 0; i < 2; i++) {
            const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
            g.player.deck.push({ ...card, uid: uid() });
          }
          log('裂隙中飘出2张卡牌！');
        } else {
          const dmg = Math.floor(Math.random() * 8) + 5;
          g.player.hp -= dmg;
          log(`时空能量失控！你受到${dmg}点伤害`);
        }
      } },
      { text: '在远处观察（获得10金币）', cond: g => true, action: g => {
        g.gold += 10;
        log('你安全地观察了裂隙，获得10金币');
      } },
      { text: '绕道而行', cond: g => true, action: g => { log('你避开了裂隙'); } },
    ]
  },
  {
    title: '遗忘的卷轴', act: 3,
    text: '一卷落满灰尘的卷轴半埋在泥土中。上面的文字已模糊，但能感受到残留的魔法能量。',
    choices: [
      { text: '阅读卷轴（随机获得1张史诗牌，但失去5生命）', cond: g => g.player.hp > 5, action: g => {
        g.player.hp -= 5;
        const epics = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        const card = epics[Math.floor(Math.random() * epics.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`卷轴化为 ${card.name}！`);
      } },
      { text: '抄录卷轴（花费20金币，获得1张稀有牌）', cond: g => g.gold >= 20, action: g => {
        g.gold -= 20;
        const rares = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = rares[Math.floor(Math.random() * rares.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你抄录了 ${card.name}`);
      } },
      { text: '卖掉卷轴（获得25金币）', cond: g => true, action: g => {
        g.gold += 25;
        log('你把卷轴卖给了路过的商人');
      } },
    ]
  },
  {
    title: '角斗场', act: 2,
    text: '一座废弃的角斗场中回荡着远古的战吼。中央的火盆邀请你接受挑战。',
    choices: [
      { text: '接受挑战（战斗：1/1随从，胜则获2张牌+30金）', cond: g => g.player.hp > 8, action: g => {
        g.player.hp -= 4;
        for (let i = 0; i < 2; i++) {
          const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
          g.player.deck.push({ ...card, uid: uid() });
        }
        g.gold += 30;
        log('你在角斗场中获胜！获得2张牌和30金币');
      } },
      { text: '只是搜刮（获得15金币）', cond: g => true, action: g => {
        g.gold += 15;
        log('你在角落找到了15金币');
      } },
      { text: '离开', cond: g => true, action: g => { log('你离开了角斗场'); } },
    ]
  },
  {
    title: '炼金术士的帐篷', act: 2,
    text: '一位炼金术士正在帐篷里忙碌。桌上摆满了五颜六色的药剂。"想要力量？那就帮我试一瓶吧！"',
    choices: [
      { text: '喝蓝色药剂（可能恢复或受伤）', cond: g => true, action: g => {
        if (Math.random() < 0.6) {
          const heal = Math.min(20, g.player.maxHp - g.player.hp);
          g.player.hp += heal;
          log(`药剂生效！恢复${heal}点生命`);
        } else {
          const dmg = Math.floor(Math.random() * 6) + 4;
          g.player.hp -= dmg;
          log(`药剂变质！受到${dmg}点伤害`);
        }
      } },
      { text: '喝红色药剂（随机升级1张牌或失去8生命）', cond: g => g.player.hp > 8, action: g => {
        if (Math.random() < 0.5) {
          const upgradable = g.player.deck.filter(c => !c.upgraded);
          if (upgradable.length > 0) {
            const card = upgradable[Math.floor(Math.random() * upgradable.length)];
            upgradeCard(card);
            log(`${card.name} 被强化了！`);
          } else { log('没有可升级的牌'); }
        } else {
          g.player.hp -= 8;
          log('药剂灼烧了你的身体！失去8点生命');
        }
      } },
      { text: '买下所有药剂（花费40金币，获得2张牌+升级1张）', cond: g => g.gold >= 40, action: g => {
        g.gold -= 40;
        for (let i = 0; i < 2; i++) {
          const rarePool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
          const card = rarePool[Math.floor(Math.random() * rarePool.length)];
          if (card) g.player.deck.push({ ...card, uid: uid() });
        }
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const c = upgradable[Math.floor(Math.random() * upgradable.length)];
          upgradeCard(c);
          log(`炼金术士帮你强化了 ${c.name}！`);
        }
        log('你买下了全部药剂');
      } },
    ]
  },
  {
    title: '命运十字', act: 3,
    text: '小径在此分岔为三条路。一块古老的石碑刻着："选择命运，承担后果。"',
    choices: [
      { text: '财富之路（+50金币但-6生命）', cond: g => g.player.hp > 6, action: g => {
        g.player.hp -= 6; g.gold += 50;
        log('你踩过陷阱拿到了50金币');
      } },
      { text: '力量之路（升级1张牌+获得1张稀有牌）', cond: g => true, action: g => {
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length > 0) {
          const c = upgradable[Math.floor(Math.random() * upgradable.length)];
          upgradeCard(c);
          log(`${c.name} 被强化了`);
        }
        const pool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`你获得了 ${card.name}`);
      } },
      { text: '命运之路（随机大奖励或大惩罚）', cond: g => g.player.hp > 10, action: g => {
        const roll = Math.random();
        if (roll < 0.3) { g.player.maxHp += 5; g.player.hp += 5; log('命运眷顾你！最大生命值+5'); }
        else if (roll < 0.55) { grantRelic(g); log('命运赐予你一件遗物！'); }
        else { g.player.hp -= 12; log('命运重击！失去12点生命'); }
      } },
    ]
  },
  {
    title: '精灵泉源', act: 1,
    text: '一座精灵泉水隐藏在密林深处。泉水散发着柔和的光芒，据说拥有净化与增幅的双重力量。',
    choices: [
      { text: '净化（删除1张牌，恢复15生命）', cond: g => g.player.deck.length > 1, action: g => {
        g.player.deck.splice(Math.floor(Math.random() * g.player.deck.length), 1);
        const heal = Math.min(15, g.player.maxHp - g.player.hp);
        g.player.hp += heal;
        log(`泉水净化了你的牌组，恢复${heal}点生命`);
      } },
      { text: '增幅（花费20金币，所有随从获得+1/+1永久）', cond: g => g.gold >= 20, action: g => {
        g.gold -= 20;
        G.player.deck.forEach(c => { if (c.type === 'minion') { c.attack = (c.attack||0)+1; c.hp = (c.hp||0)+1; } });
        log('泉水增幅了你的随从牌！');
      } },
      { text: '取水（获得2张幸运币）', cond: g => true, action: g => {
        for (let i = 0; i < 2; i++) g.player.deck.push({ ...getCardData('the_coin'), uid: uid() });
        log('你收集了精灵泉水，获得2张幸运币');
      } },
    ]
  },
  {
    title: '古树之约', act: 1,
    text: '一棵参天古树的树皮上浮现出一张苍老的面孔："旅人，留下你的贡品，我将以森林之力回馈于你。"',
    choices: [
      { text: '献上10生命换取生命精华（最大生命+6）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; g.player.maxHp += 6; g.player.hp += 6; log('古树赐予你生命精华，最大生命+6'); } },
      { text: '献上20金币换取随机卡牌', cond: g => g.gold >= 20, action: g => { g.gold -= 20; const card = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)]; g.player.deck.push({ ...card, uid: uid() }); log(`古树赠予你 ${card.name}`); } },
      { text: '恭敬离开', cond: g => true, action: g => { log('古树微微晃动枝叶，似在道别'); } },
    ]
  },
  {
    title: '梦魇回廊', act: 2,
    text: '一条扭曲的回廊在你眼前展开。两侧的镜子映出不同的自己——一个伤痕累累，一个满载珍宝。',
    choices: [
      { text: '直面梦魇（六成几率强化一张牌，否则受5伤）', cond: g => true, action: g => {
        if (Math.random() < 0.6) {
          const upgradable = g.player.deck.filter(c => !c.upgraded);
          if (upgradable.length > 0) {
            const c = upgradable[Math.floor(Math.random() * upgradable.length)];
            upgradeCard(c);
            log(`你在梦魇中战胜了自己，${c.name} 被强化！`);
          } else {
            const heal = Math.min(10, g.player.maxHp - g.player.hp);
            g.player.hp += heal;
            log('你直面恐惧，内心变得强大（恢复10点生命）');
          }
        } else {
          g.player.hp -= 5;
          log('梦魇撕裂了你的意志，受到5点伤害');
        }
      } },
      { text: '打破镜子（获得25金币，但失去4生命）', cond: g => g.player.hp > 4, action: g => { g.player.hp -= 4; g.gold += 25; log('镜子碎片化为25金币'); } },
      { text: '离开回廊', cond: g => true, action: g => { log('你转身离去'); } },
    ]
  },
  {
    title: '虚空低语', act: 3,
    text: '虚空深处的低语在耳边回荡："抉择吧，凡人——以凡俗之物换取虚空之力，或拥抱永夜的馈赠。"',
    choices: [
      { text: '献上30金币换取强大卡牌', cond: g => g.gold >= 30, action: g => {
        g.gold -= 30;
        const pool = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        const card = pool[Math.floor(Math.random() * pool.length)];
        g.player.deck.push({ ...card, uid: uid() });
        log(`虚空赐予你 ${card.name}`);
      } },
      { text: '接受虚空之力（最大生命-3，获得一个遗物）', cond: g => g.player.hp > 3, action: g => { g.player.maxHp -= 3; if (g.player.hp > g.player.maxHp) g.player.hp = g.player.maxHp; grantRelic(g); log('虚空之力渗入你的身体，你获得了一件遗物'); } },
      { text: '拒绝低语', cond: g => true, action: g => { log('你捂住耳朵，快步离开'); } },
    ]
  },
  {
    title: '神秘书架', act: 2,
    text: '一间废弃书房里矗立着高大的书架，魔法卷轴与古老典籍在微光中低语。',
    choices: [
      { text: '研读典籍（发现一张稀有或史诗卡牌）', cond: g => true, action: g => {
        g.pendingDiscover = true;
        g.pendingDiscoverPool = CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic');
        g.pendingDiscoverTitle = '发现一张卡牌';
        log('书架上泛起魔法光芒，典籍在你面前展开...');
      } },
      { text: '搜索书架（获得15金币）', cond: g => true, action: g => { g.gold += 15; log('你在书页之间找到了15金币'); } },
      { text: '离开书房', cond: g => true, action: g => { log('你轻轻合上门离去'); } },
    ]
  },
  {
    title: '符文祭坛', act: 2,
    text: '一座被藤蔓缠绕的石制祭坛矗立在空地中央，祭坛表面刻满古老的符文，隐约散发着血红色的微光。',
    choices: [
      { text: '献祭生命（失去10点生命，获得一件随机遗物）', cond: g => g.player.hp > 10, action: g => { g.player.hp -= 10; grantRelic(g); log('祭坛吸收了你的鲜血，一件遗物从光芒中浮现！'); } },
      { text: '献祭金币（花费40金币，升级一张随机牌）', cond: g => g.gold >= 40 && g.player.deck.some(c => !c.upgraded), action: g => {
        g.gold -= 40;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        if (upgradable.length) { const card = upgradable[Math.floor(Math.random()*upgradable.length)]; upgradeCard(card); log(`祭坛的力量注入了 ${card.name}！`); }
      } },
      { text: '离开祭坛', cond: g => true, action: g => { log('你不敢触碰这古老的力量，悄然离去'); } },
    ]
  },
  {
    title: '暗影商人', act: 2,
    text: '一个披着黑色斗篷的商人从阴影中走出，他的眼睛闪烁着诡异的紫光。"我这里有你想要的东西……不过，代价可不一般。"',
    choices: [
      { text: '以血换卡（失去8点生命，发现一张史诗卡）', cond: g => g.player.hp > 8, action: g => {
        g.player.hp -= 8;
        g.pendingDiscover = true;
        g.pendingDiscoverPool = CARD_POOL.filter(c => c.rarity === 'epic' || c.rarity === 'legendary');
        g.pendingDiscoverTitle = '以血换卡';
        log('商人割开你的手掌，三张卡牌在血雾中浮现……');
      } },
      { text: '购买遗物（花费70金币，获得一件随机遗物）', cond: g => g.gold >= 70, action: g => { g.gold -= 70; grantRelic(g); log('商人递给你一件散发着微光的遗物'); } },
      { text: '离开', cond: g => true, action: g => { log('你摇摇头，商人消失在阴影中'); } },
    ]
  },
  {
    title: '神秘熔炉', act: 3,
    text: '一座巨大的熔炉散发着炽热的橙红色光芒，炉中燃烧着永不熄灭的魔法之火。旁边的铁砧上放着一把古老的锤子。',
    choices: [
      { text: '双重强化（花费50金币，升级两张随机牌）', cond: g => g.gold >= 50 && g.player.deck.filter(c => !c.upgraded).length >= 2, action: g => {
        g.gold -= 50;
        const upgradable = g.player.deck.filter(c => !c.upgraded);
        for (let i = 0; i < 2 && upgradable.length > 0; i++) {
          const idx = Math.floor(Math.random() * upgradable.length);
          const card = upgradable.splice(idx, 1)[0];
          upgradeCard(card);
        }
        log('熔炉的火焰淬炼了你的两张卡牌！');
      } },
      { text: '生命熔铸（花费30金币，最大生命值+5）', cond: g => g.gold >= 30, action: g => { g.gold -= 30; g.player.maxHp += 5; g.player.hp += 5; log('熔炉的火焰重塑了你的体魄，最大生命值+5！'); } },
      { text: '离开熔炉', cond: g => true, action: g => { log('你感受着熔炉的余温，继续前行'); } },
    ]
  },
];

// Helper: get card data by id
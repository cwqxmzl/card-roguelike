/* card-roguelike — render-ui module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== SCREEN MANAGEMENT =====================
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${name}`).classList.add('active');
}

function showOverlay(id) { document.getElementById(id).classList.add('active'); }
function hideOverlay(id) { document.getElementById(id).classList.remove('active'); }

// ===================== MAP RENDERING =====================
function renderMap() {
  const diffName = G.difficulty ? DIFFICULTY_SETTINGS[G.difficulty]?.name || '' : '';
  let actName = ACT_NAMES[G.act];
  if (G.act >= ACT_NAMES.length) {
    const loop = G.act - ACT_NAMES.length + 1;
    actName = `无尽轮回 · 第${loop}回`;
  }
  document.getElementById('map-act-title').textContent = actName + (diffName ? ` · ${diffName}` : '');
  document.getElementById('map-hp').textContent = `${G.player.hp}/${G.player.maxHp}`;
  document.getElementById('map-gold').textContent = G.gold;
  document.getElementById('map-deck').textContent = G.player.deck.length;
  renderRelics('map-relics');
  
  const container = document.getElementById('map-nodes');
  const frag = document.createDocumentFragment();

  // SVG connection lines (branching path visualization)
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'map-connections');
  svg.setAttribute('style', 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:0;overflow:visible;');
  const rowH = 100;
  const nodeCenter = 45;
  for (let ri = 0; ri < G.map.rows.length - 1; ri++) {
    const row = G.map.rows[ri];
    const nextRow = G.map.rows[ri + 1];
    row.forEach(node => {
      if (!node.connections) return;
      node.connections.forEach(connId => {
        let target = null;
        nextRow.forEach(n => { if (n.id === connId) target = n; });
        if (!target) return;
        const x1 = ((node.col + 0.5) / row.length) * 100;
        const y1 = ri * rowH + nodeCenter;
        const x2 = ((target.col + 0.5) / nextRow.length) * 100;
        const y2 = (ri + 1) * rowH + nodeCenter;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', x1 + '%');
        line.setAttribute('y1', y1 + 'px');
        line.setAttribute('x2', x2 + '%');
        line.setAttribute('y2', y2 + 'px');
        const isDone = node.completed && target.completed;
        const isActive = node.completed && target.available && !target.completed;
        line.setAttribute('stroke', isDone ? '#5cb85c' : isActive ? '#ffd700' : 'rgba(255,255,255,0.12)');
        line.setAttribute('stroke-width', isActive || isDone ? '3' : '2');
        line.setAttribute('stroke-dasharray', isActive || isDone ? '' : '5,4');
        line.setAttribute('stroke-linecap', 'round');
        svg.appendChild(line);
      });
    });
  }
  frag.appendChild(svg);

  G.map.rows.forEach((row, ri) => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'map-row';
    rowDiv.setAttribute('style', 'position:relative;z-index:1;');
    row.forEach(node => {
      const nodeDiv = document.createElement('div');
      const info = NODE_TYPES[node.type];
      nodeDiv.className = 'map-node';
      if (node.type === 'boss') nodeDiv.classList.add('boss');
      if (node.completed) nodeDiv.classList.add('completed');
      else if (node.available) nodeDiv.classList.add('available');
      else nodeDiv.classList.add('locked');
      nodeDiv.textContent = info.icon;
      nodeDiv.title = info.label;
      const label = document.createElement('div');
      label.className = 'map-node-label';
      label.textContent = node.completed ? '已完成' : info.label;
      nodeDiv.appendChild(label);

      // Detail view: long-press or right-click
      nodeDiv.oncontextmenu = (e) => { e.preventDefault(); showNodeDetail(node, info); return false; };
      let nodePressTimer = null;
      let nodeLongPressed = false;
      nodeDiv.addEventListener('touchstart', () => {
        nodeLongPressed = false;
        nodePressTimer = setTimeout(() => {
          nodeLongPressed = true;
          showNodeDetail(node, info);
          if (navigator.vibrate) navigator.vibrate(30);
        }, 500);
      });
      nodeDiv.addEventListener('touchend', (e) => {
        if (nodePressTimer) { clearTimeout(nodePressTimer); nodePressTimer = null; }
        if (nodeLongPressed) { e.preventDefault(); e.stopPropagation(); }
      });
      nodeDiv.addEventListener('touchmove', () => { if (nodePressTimer) { clearTimeout(nodePressTimer); nodePressTimer = null; } });

      if (node.available) {
        nodeDiv.onclick = () => { if (!nodeLongPressed) enterNode(node); };
      }
      rowDiv.appendChild(nodeDiv);
    });
    frag.appendChild(rowDiv);
  });
  container.replaceChildren(frag);
  // 等级 / 经验条与地图同步刷新（等级 HUD 由 progression.js 统一渲染）
  if (typeof renderLevelHud === 'function') renderLevelHud();
}

function showNodeDetail(node, info) {
  const nodeDesc = {
    battle: '普通战斗，击败敌人可获得金币和卡牌奖励',
    tutorial_1: '教学关：学习如何打出卡牌攻击敌人',
    tutorial_2: '教学关：学习英雄技能与随从配合',
    elite: '精英战斗，难度较高但奖励更丰厚',
    shop: '商店，可花费金币购买卡牌和遗物',
    event: '随机事件，可能带来机遇或风险',
    rest: '酒馆，可恢复生命值或强化卡牌',
    treasure: '宝箱，免费获取一件遗物',
    boss: '首领战，击败后进入下一幕',
  };
  const inner = document.getElementById('card-detail-inner');
  if (!inner) return;
  // info 来自 NODE_TYPES（内置结构表），但文本上下文统一转义；color 是结构值（CSS 颜色），
  // 只在 style 属性里使用，不经过 escapeHtml —— 它来自静态数据表，不随存档变化。
  let html = '<div style="text-align:center;">';
  html += `<div style="font-size:36px;margin-bottom:6px;">${escapeHtml(info.icon)}</div>`;
  html += `<div style="font-size:16px;font-weight:bold;color:${info.color || 'var(--gold)'};">${escapeHtml(info.label)}</div>`;
  html += `<div style="font-size:13px;color:#ccc;margin-top:8px;padding:6px 10px;background:rgba(0,0,0,0.3);border-radius:6px;line-height:1.5;">${escapeHtml(nodeDesc[node.type] || '未知节点')}</div>`;
  if (node.completed) html += '<div style="font-size:12px;color:#888;margin-top:6px;">✓ 已完成</div>';
  else if (node.available) html += '<div style="font-size:12px;color:#ffd700;margin-top:6px;">▶ 可进入</div>';
  else html += '<div style="font-size:12px;color:#666;margin-top:6px;">🔒 未解锁</div>';
  html += '</div>';
  inner.innerHTML = html;
  document.getElementById('card-detail-overlay').classList.add('active');
}

function enterNode(node) {
  G.currentNode = node;
  switch (node.type) {
    case 'battle': case 'elite': case 'tutorial_1': case 'tutorial_2': startBattle(node.type); break;
    case 'shop': openShop(); break;
    case 'event': openEvent(); break;
    case 'rest': showOverlay('overlay-rest'); break;
    case 'treasure': openTreasure(); break;
    case 'boss': startBattle('boss'); break;
  }
}

function completeNode() {
  const node = G.currentNode;
  if (!node) return;
  // 非战斗节点（事件 / 酒馆 / 宝箱 / 商店）在首次完成时给经验；战斗节点经验在胜利时已结算。
  // 用 firstCompletion 保证同一节点重复调用 completeNode 不会重复发经验。
  const firstCompletion = !node.completed;
  node.completed = true;
  node.available = false;
  if (firstCompletion && typeof grantNodeXp === 'function') grantNodeXp(node.type);
  // Unlock only connected nodes in next row (branching path)
  if (node.connections && node.connections.length > 0) {
    node.connections.forEach(connId => {
      G.map.rows.forEach(row => {
        row.forEach(n => {
          if (n.id === connId) n.available = true;
        });
      });
    });
  } else {
    // Fallback: unlock next row if no connections (old saves)
    const nextRow = node.row + 1;
    if (nextRow < G.map.rows.length) {
      G.map.rows[nextRow].forEach(n => n.available = true);
    }
  }
  G.currentNode = null;
  
  // Check if act completed (boss defeated)
  if (node.type === 'boss') {
    const mode = G.mode || 'endless';
    G.act++;
    const victoryAt = mode === 'sprint' ? 1 : 3;
    // 无尽模式没有“终局”：打完 3 幕 Boss 后继续生成更强的地图，永远进不了下面的
    // 通关分支。此前 first_victory_endless 的判断被写在 `mode !== 'endless'` 分支内部，
    // 条件与分支互斥、成就没有任何可达路径。按成就定义「通关无限模式（3幕后继续）」，
    // 在无尽模式首次打完第 3 幕 Boss 时单独解锁；标准/极速模式的成就逻辑不变。
    if (mode === 'endless' && G.act >= victoryAt &&
        !isAchievementUnlocked('first_victory_endless')) {
      unlockAchievement('first_victory_endless');
    }
    if (mode !== 'endless' && G.act >= victoryAt) {
      clearSave();
      saveMetaProgress('victory');
      // P2-1: Achievement tracking on victory
      trackStat('totalRuns');
      trackEvent('run_end', G.selectedClass, 'victory');
      trackEvent('class_win', G.selectedClass);
      trackEvent('mode_pick', G.mode);
      trackEvent('difficulty_pick', G.difficulty || 'normal');
      if (!isAchievementUnlocked('first_victory')) unlockAchievement('first_victory');
      if (G.difficulty === 'hard' && !isAchievementUnlocked('first_victory_hard')) unlockAchievement('first_victory_hard');
      if (G.mode === 'sprint' && !isAchievementUnlocked('first_victory_sprint')) unlockAchievement('first_victory_sprint');
      if (G.player.hp <= 1 && !isAchievementUnlocked('low_hp_victory')) unlockAchievement('low_hp_victory');
      if (G.relics.length === 1 && !isAchievementUnlocked('no_relic_run')) unlockAchievement('no_relic_run');
      // Check all-classes achievement
      const meta = getMetaProgress();
      if (meta.classWins) {
        const winCount = Object.keys(meta.classWins).length;
        if (winCount >= 9 && !isAchievementUnlocked('all_classes')) unlockAchievement('all_classes');
      }
      // Daily challenge result
      if (G.dailyChallenge) {
        const score = getDailyScore();
        saveDailyResult('victory', score);
        trackStat('dailyCompleted');
        if (getStat('dailyCompleted') >= 7 && !isAchievementUnlocked('daily_7')) unlockAchievement('daily_7');
      }
      // Relic diversity tracking
      G.relics.forEach(r => {
        const data = getAchievements();
        data.stats = data.stats || {};
        data.stats.uniqueRelics = data.stats.uniqueRelics || [];
        if (!data.stats.uniqueRelics.includes(r.id)) data.stats.uniqueRelics.push(r.id);
        saveAchievements(data);
      });
      checkAchievements();
      // P2-8：终局（胜利结算）不经过 saveGame，这里显式把本局统计落盘
      if (typeof flushStatWrites === 'function') flushStatWrites();
      document.getElementById('victory-info').innerHTML = `你征服了暗影裂境！<br><span style="color:var(--gold);">获得 💎 ${escapeHtml(meta.lastShards || 8)} 裂境碎晶</span><br><span style="color:#9dd;">最终等级 Lv.${escapeHtml(G.level || 1)} · 成长祝福 ${escapeHtml(Object.keys(G.perks || {}).reduce((sum, k) => sum + perkStacks(k), 0))} 层</span>${challengeModDetailHtml()}`;
      playSfx('victory');
      showOverlay('overlay-victory');
    } else {
      // 无限模式：持续生成更强的地图
      generateMap(G.act);
      showScreen('map');
      renderMap();
      saveGame();
    }
  } else {
    showScreen('map');
    renderMap();
    saveGame();
  }
}


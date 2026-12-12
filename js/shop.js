/* card-roguelike — shop module
   Split from card_roguelike.html inline <script> for maintainability.
   Classic script loaded via <script src>; shares global scope with siblings. */

// ===================== SHOP =====================
function shopMetaMult() {
  if ((G && G.challengeMods && G.challengeMods.includes('challenge_greed'))) return 1.3;
  try {
    const up = getMetaProgress().upgrades || {};
    const lv = up.shop_discount || 0;
    if (lv <= 0) return 1;
    return Math.max(0.5, 1 - lv * 0.03);
  } catch (e) { return 1; }
}

function openShop() {
  G.shopInventory = { cards: [], relics: [], healCost: 0, discoverCost: GAME_CONFIG.shop.discoverCost, discoverSold: false, rerollCount: 0, removeCost: Math.floor(GAME_CONFIG.shop.removeCardCost * shopMetaMult()), removeSold: false };
  
  // Generate shop cards (5)
  const pool = CARD_POOL.filter(c => {
    if (G.act === 0) return c.rarity === 'common' || c.rarity === 'rare';
    return c.rarity !== 'legendary' || rng() < 0.1;
  });
  for (let i = 0; i < 5; i++) {
    // 第18轮：商店卡牌按稀有度权重生成，倾向稀有（rareBonus=6）
    const card = pool[pickRewardIndex(pool, 6)];
    G.shopInventory.cards.push({
      ...card,
      uid: uid(),
      price: Math.floor((GAME_CONFIG.shop.cardPrices[card.rarity] || 80) * (hasRelic('shop_discount') ? 0.8 : 1) * shopMetaMult()),
      sold: false,
    });
  }
  
  // Generate shop relics (3) 第23轮：品质权重 + 定价
  const RELIC_PRICE_MULT = { common: 1, rare: 1.5, epic: 2, boss: 2.5 };
  const availableRelics = RELICS.filter(r => !G.relics.find(gr => gr.id === r.id));
  for (let i = 0; i < Math.min(3, availableRelics.length); i++) {
    const relic = pickRelicByTier(availableRelics, 'elite');
    const rIdx = availableRelics.indexOf(relic);
    if (rIdx >= 0) availableRelics.splice(rIdx, 1);
    const base = GAME_CONFIG.shop.relicPriceBase + Math.floor(rng() * GAME_CONFIG.shop.relicPriceRange);
    G.shopInventory.relics.push({ ...relic, price: Math.floor(base * (RELIC_PRICE_MULT[relic.rarity] || 1) * shopMetaMult()), sold: false });
  }
  
  // Heal option
  G.shopInventory.healCost = Math.floor(GAME_CONFIG.shop.healCost * shopMetaMult());
  
  renderShop();
  showOverlay('overlay-shop');
}

function renderShop() {
  const container = document.getElementById('shop-content');

  // Cards section
  const cardSection = document.createElement('div');
  cardSection.className = 'shop-section';
  const cardTitle = document.createElement('div');
  cardTitle.className = 'shop-section-title';
  cardTitle.textContent = '卡牌';
  cardSection.appendChild(cardTitle);
  
  const cardGrid = document.createElement('div');
  cardGrid.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center;max-width:500px;';
  const cardFrag = document.createDocumentFragment();
  G.shopInventory.cards.forEach((item, i) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'shop-item';
    makeCardClickable(wrapper.appendChild(renderCardStatic(item)), item);
    const price = document.createElement('div');
    price.className = 'shop-price';
    price.textContent = `💰 ${item.price}`;
    wrapper.appendChild(price);
    const btn = document.createElement('button');
    btn.className = 'shop-buy-btn';
    btn.textContent = '购买';
    btn.disabled = item.sold || G.gold < item.price;
    if (!item.sold && G.gold < item.price) btn.title = '金币不足（需要 ' + item.price + '）';
    btn.onclick = () => {
      G.gold -= item.price;
      item.sold = true;
      G.player.deck.push({ ...item, uid: uid() });
      if (typeof markCodex === 'function') markCodex('card', item.id);
      if (typeof showToast === 'function') showToast('已购买：' + item.name, 'success');
      renderShop();
      renderMap();
    };
    if (item.sold) { btn.textContent = '已售'; btn.disabled = true; btn.title = '已售出'; }
    wrapper.appendChild(btn);
    cardFrag.appendChild(wrapper);
  });
  cardGrid.appendChild(cardFrag);
  cardSection.appendChild(cardGrid);

  // Discover pack option
  const discoverDiv = document.createElement('div');
  discoverDiv.className = 'shop-item';
  discoverDiv.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:12px;';
  const dIcon = document.createElement('div');
  dIcon.style.fontSize = '36px';
  dIcon.textContent = '📖';
  discoverDiv.appendChild(dIcon);
  const dName = document.createElement('div');
  dName.style.cssText = 'font-size:13px;color:var(--gold);';
  dName.textContent = '发现卡包';
  discoverDiv.appendChild(dName);
  const dDesc = document.createElement('div');
  dDesc.style.cssText = 'font-size:11px;color:#888;text-align:center;max-width:140px;';
  dDesc.textContent = '从3张稀有/史诗卡中选1张加入牌组';
  discoverDiv.appendChild(dDesc);
  const dPrice = document.createElement('div');
  dPrice.className = 'shop-price';
  dPrice.textContent = `💰 ${G.shopInventory.discoverCost}`;
  discoverDiv.appendChild(dPrice);
  const dBtn = document.createElement('button');
  dBtn.className = 'shop-buy-btn';
  dBtn.textContent = '发现';
  dBtn.disabled = G.shopInventory.discoverSold || G.gold < G.shopInventory.discoverCost;
  if (dBtn.disabled) dBtn.title = G.shopInventory.discoverSold ? '已购买' : '金币不足（需要 ' + G.shopInventory.discoverCost + '）';
  dBtn.onclick = () => {
    if (G.shopInventory.discoverSold || G.gold < G.shopInventory.discoverCost) return;
    hideOverlay('overlay-shop');
    offerDiscover(CARD_POOL.filter(c => c.rarity === 'rare' || c.rarity === 'epic'), '发现一张卡牌', (card) => {
      if (card) {
        G.gold -= G.shopInventory.discoverCost;
        G.shopInventory.discoverSold = true;
        G.player.deck.push({ ...card, uid: uid() });
        if (typeof markCodex === 'function') markCodex('card', card.id);
        if (typeof showToast === 'function') showToast('已获得：' + card.name, 'success');
      }
      showOverlay('overlay-shop');
      renderShop();
      renderMap();
    });
  };
  if (G.shopInventory.discoverSold) { dBtn.textContent = '已购'; dBtn.disabled = true; }
  discoverDiv.appendChild(dBtn);
  cardSection.appendChild(discoverDiv);
  
  // Relics section
  const relicSection = document.createElement('div');
  relicSection.className = 'shop-section';
  const relicTitle = document.createElement('div');
  relicTitle.className = 'shop-section-title';
  relicTitle.textContent = '遗物';
  relicSection.appendChild(relicTitle);
  
  G.shopInventory.relics.forEach((item, i) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'shop-item';
    wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:5px;';
    const icon = document.createElement('div');
    icon.style.fontSize = '36px';
    icon.textContent = item.icon;
    wrapper.appendChild(icon);
    const name = document.createElement('div');
    name.style.cssText = 'font-size:13px;color:var(--gold);';
    name.textContent = item.name;
    wrapper.appendChild(name);
    const desc = document.createElement('div');
    desc.style.cssText = 'font-size:11px;color:#888;text-align:center;max-width:120px;';
    desc.textContent = item.desc || item.description || '';
    wrapper.appendChild(desc);
    const price = document.createElement('div');
    price.className = 'shop-price';
    price.textContent = `💰 ${item.price}`;
    wrapper.appendChild(price);
    const btn = document.createElement('button');
    btn.className = 'shop-buy-btn';
    btn.textContent = '购买';
    btn.disabled = item.sold || G.gold < item.price;
    if (!item.sold && G.gold < item.price) btn.title = '金币不足（需要 ' + item.price + '）';
    btn.onclick = () => {
      G.gold -= item.price;
      item.sold = true;
      G.relics.push({ ...item });
      applyRelic(item);
      if (typeof showToast === 'function') showToast('已获得遗物：' + item.name, 'success');
      renderShop();
      renderMap();
    };
    if (item.sold) { btn.textContent = '已售'; btn.disabled = true; btn.title = '已售出'; }
    wrapper.appendChild(btn);
    relicSection.appendChild(wrapper);
  });
  
  // Heal option
  const healDiv = document.createElement('div');
  healDiv.className = 'shop-item';
  healDiv.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:10px;';
  const healIcon = document.createElement('div');
  healIcon.style.fontSize = '36px';
  healIcon.textContent = '❤️';
  healDiv.appendChild(healIcon);
  const healName = document.createElement('div');
  healName.style.cssText = 'font-size:13px;color:var(--green);';
  healName.textContent = '恢复生命';
  healDiv.appendChild(healName);
  const healDesc = document.createElement('div');
  healDesc.style.cssText = 'font-size:11px;color:#888;text-align:center;max-width:120px;';
  healDesc.textContent = '恢复15点生命';
  healDiv.appendChild(healDesc);
  const healPrice = document.createElement('div');
  healPrice.className = 'shop-price';
  healPrice.textContent = `💰 ${G.shopInventory.healCost}`;
  healDiv.appendChild(healPrice);
  const healBtn = document.createElement('button');
  healBtn.className = 'shop-buy-btn';
  healBtn.textContent = '购买';
  healBtn.disabled = G.gold < G.shopInventory.healCost || G.player.hp >= G.player.maxHp;
  if (healBtn.disabled) healBtn.title = G.player.hp >= G.player.maxHp ? '生命值已满' : '金币不足（需要 ' + G.shopInventory.healCost + '）';
  healBtn.onclick = () => {
    G.gold -= G.shopInventory.healCost;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 15);
    G.shopInventory.healCost = 999;
    if (typeof showToast === 'function') showToast('恢复了 15 点生命', 'success');
    renderShop();
    renderMap();
  };
  if (G.shopInventory.healCost >= 999) { healBtn.textContent = '已用'; healBtn.disabled = true; healBtn.title = '本次商店已购买'; }
  healDiv.appendChild(healBtn);
  relicSection.appendChild(healDiv);

  // Services section
  const svcSection = document.createElement('div');
  svcSection.className = 'shop-section';
  const svcTitle = document.createElement('div');
  svcTitle.className = 'shop-section-title';
  svcTitle.textContent = '服务';
  svcSection.appendChild(svcTitle);

  // Reroll shop
  const rerollCost = GAME_CONFIG.shop.rerollBaseCost + G.shopInventory.rerollCount * GAME_CONFIG.shop.rerollIncrement;
  const rerollDiv = document.createElement('div');
  rerollDiv.className = 'shop-item';
  rerollDiv.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:10px;';
  const rIcon = document.createElement('div');
  rIcon.style.fontSize = '36px'; rIcon.textContent = '🔄';
  rerollDiv.appendChild(rIcon);
  const rName = document.createElement('div');
  rName.style.cssText = 'font-size:13px;color:var(--gold);'; rName.textContent = '刷新商店';
  rerollDiv.appendChild(rName);
  const rDesc = document.createElement('div');
  rDesc.style.cssText = 'font-size:11px;color:#888;text-align:center;max-width:120px;';
  rDesc.textContent = '重新生成卡牌和遗物（费用递增）';
  rerollDiv.appendChild(rDesc);
  const rPrice = document.createElement('div');
  rPrice.className = 'shop-price'; rPrice.textContent = `💰 ${rerollCost}`;
  rerollDiv.appendChild(rPrice);
  const rBtn = document.createElement('button');
  rBtn.className = 'shop-buy-btn'; rBtn.textContent = '刷新';
  rBtn.disabled = G.gold < rerollCost;
  if (rBtn.disabled) rBtn.title = '金币不足（需要 ' + rerollCost + '）';
  rBtn.onclick = () => rerollShop();
  rerollDiv.appendChild(rBtn);
  svcSection.appendChild(rerollDiv);

  // Card removal service
  const removeDiv = document.createElement('div');
  removeDiv.className = 'shop-item';
  removeDiv.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:10px;';
  const rmIcon = document.createElement('div');
  rmIcon.style.fontSize = '36px'; rmIcon.textContent = '🗑️';
  removeDiv.appendChild(rmIcon);
  const rmName = document.createElement('div');
  rmName.style.cssText = 'font-size:13px;color:#ff9999;'; rmName.textContent = '移除卡牌';
  removeDiv.appendChild(rmName);
  const rmDesc = document.createElement('div');
  rmDesc.style.cssText = 'font-size:11px;color:#888;text-align:center;max-width:120px;';
  rmDesc.textContent = '从牌组中永久移除一张牌';
  removeDiv.appendChild(rmDesc);
  const rmPrice = document.createElement('div');
  rmPrice.className = 'shop-price'; rmPrice.textContent = `💰 ${G.shopInventory.removeCost}`;
  removeDiv.appendChild(rmPrice);
  const rmBtn = document.createElement('button');
  rmBtn.className = 'shop-buy-btn'; rmBtn.textContent = '移除';
  rmBtn.disabled = G.shopInventory.removeSold || G.gold < G.shopInventory.removeCost;
  if (rmBtn.disabled) rmBtn.title = G.shopInventory.removeSold ? '本次商店已使用' : '金币不足（需要 ' + G.shopInventory.removeCost + '）';
  rmBtn.onclick = () => shopRemoveCard();
  if (G.shopInventory.removeSold) { rmBtn.textContent = '已用'; rmBtn.disabled = true; }
  removeDiv.appendChild(rmBtn);
  svcSection.appendChild(removeDiv);

  container.replaceChildren(cardSection, relicSection, svcSection);
}

function rerollShop() {
  const cost = GAME_CONFIG.shop.rerollBaseCost + G.shopInventory.rerollCount * GAME_CONFIG.shop.rerollIncrement;
  if (G.gold < cost) {
    if (typeof showToast === 'function') showToast(`金币不足：刷新需要 ${cost} 金币（当前 ${G.gold}）`, 'error');
    return;
  }
  G.gold -= cost;
  G.shopInventory.rerollCount++;
  const pool = CARD_POOL.filter(c => {
    if (G.act === 0) return c.rarity === 'common' || c.rarity === 'rare';
    return c.rarity !== 'legendary' || rng() < 0.1;
  });
  G.shopInventory.cards = [];
  for (let i = 0; i < 5; i++) {
    // 第18轮：重刷商店同样按稀有度权重（rareBonus=6）
    const card = pool[pickRewardIndex(pool, 6)];
    G.shopInventory.cards.push({
      ...card, uid: uid(),
      price: GAME_CONFIG.shop.cardPrices[card.rarity] || 80,
      sold: false,
    });
  }
  const RELIC_PRICE_MULT = { common: 1, rare: 1.5, epic: 2, boss: 2.5 };
  const availableRelics = RELICS.filter(r => !G.relics.find(gr => gr.id === r.id));
  G.shopInventory.relics = [];
  for (let i = 0; i < Math.min(3, availableRelics.length); i++) {
    const relic = pickRelicByTier(availableRelics, 'elite');
    const rIdx = availableRelics.indexOf(relic);
    if (rIdx >= 0) availableRelics.splice(rIdx, 1);
    const base = GAME_CONFIG.shop.relicPriceBase + Math.floor(rng() * GAME_CONFIG.shop.relicPriceRange);
    G.shopInventory.relics.push({ ...relic, price: Math.floor(base * (RELIC_PRICE_MULT[relic.rarity] || 1)), sold: false });
  }
  renderShop();
  renderMap();
  if (typeof showToast === 'function') showToast('商店已刷新', 'success');
}

function shopRemoveCard() {
  if (G.shopInventory.removeSold || G.gold < G.shopInventory.removeCost) {
    if (typeof showToast === 'function') {
      showToast(G.shopInventory.removeSold
        ? '本次商店的移除服务已经用过'
        : `金币不足：移除卡牌需要 ${G.shopInventory.removeCost} 金币（当前 ${G.gold}）`, 'error');
    }
    return;
  }
  hideOverlay('overlay-shop');
  const container = document.getElementById('delete-cards');
  const frag = document.createDocumentFragment();
  G.player.deck.forEach((card, i) => {
    const wrapper = document.createElement('div');
    wrapper.style.cursor = 'pointer';
    const cardEl = renderCardStatic(card);
    cardEl.style.transform = 'scale(0.85)';
    wrapper.appendChild(cardEl);
    const label = document.createElement('div');
    label.style.cssText = 'text-align:center;margin-top:5px;color:#ff6666;font-size:12px;';
    label.textContent = `移除（💰${G.shopInventory.removeCost}）`;
    wrapper.appendChild(label);
    wrapper.onmouseover = () => { wrapper.style.transform = 'translateY(-10px)'; };
    wrapper.onmouseout = () => { wrapper.style.transform = ''; };
    wrapper.onclick = () => {
      G.gold -= G.shopInventory.removeCost;
      if (typeof metaLevel === 'function' && metaLevel('card_refund') > 0) {
        const refund = 2 * metaLevel('card_refund');
        gainGold(G, refund);
        log(`卡牌回收返还了 ${refund} 金币`);
      }
      G.shopInventory.removeSold = true;
      G.player.deck.splice(i, 1);
      log(`商店移除了 ${card.name}`);
      if (typeof showToast === 'function') showToast('已移除卡牌：' + card.name, 'success');
      hideOverlay('overlay-delete');
      showOverlay('overlay-shop');
      renderShop();
      renderMap();
    };
    frag.appendChild(wrapper);
  });
  container.replaceChildren(frag);
  const cancelBtn = document.querySelector('#overlay-delete .overlay-btn');
  if (cancelBtn) cancelBtn.onclick = cancelShopRemove;
  showOverlay('overlay-delete');
}

function cancelShopRemove() {
  hideOverlay('overlay-delete');
  showOverlay('overlay-shop');
}

function closeShop() {
  hideOverlay('overlay-shop');
  completeNode();
}


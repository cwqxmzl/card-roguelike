/* card-roguelike — i18n（界面外壳中/英双语）
   Lightweight text-key system with Chinese (default) and English support.

   覆盖范围（本轮）：**界面外壳**——主菜单、职业选择页、各 overlay 面板的标题与按钮、
   设置面板、规则页等模板里的静态文案，以及 state.js 职业选择卡片的少量动态文案。
   游戏内文本（卡牌 / 事件 / 剧情 / 战斗日志 / 敌人名 / 奖励标题等由 JS 动态生成的文案）
   本轮仍为中文，可按同一 key 体系后续扩展（见 README「多语言」）。

   约定：
   - data-i18n="key"            → 替换 textContent（纯文本文案）
   - data-i18n-html="key"       → 替换 innerHTML（**仅**用于词典里自带排版标记的静态文案，
                                  如规则页的 <b>/<br>；词典是受信任的静态字符串，绝不把
                                  玩家数据 / 存档内容走这条路径，数据文本一律 escapeHtml）
   - data-i18n-placeholder="key"→ 替换 placeholder
   - data-i18n-title="key"      → 替换 title 属性
   - data-i18n-content="key"    → 替换 content 属性（如 meta description）
   - t(key) 找不到时回退 zh，再回退 key 本身，绝不返回 undefined / 抛错。

   Classic script loaded via <script src>; shares global scope with siblings. */

const I18N_KEY = 'shadow_rift_lang';
const I18N_DEFAULT_LANG = 'zh';
// <html lang> 取值：中文沿用模板里的 zh-CN，英文用 en（语言切换时同步更新，便于无障碍/搜索）
const I18N_HTML_LANG = { zh: 'zh-CN', en: 'en' };

let currentLang = I18N_DEFAULT_LANG;

const I18N_TEXTS = {
  zh: {
    // ---- document / 主菜单 ----
    'doc.title': '暗影裂境 - 卡牌肉鸽冒险',
    'doc.description': '暗影裂境 - 一款基于浏览器的卡牌肉鸽冒险游戏',
    'menu.title': '暗影裂境',
    'menu.subtitle': '卡牌肉鸽冒险',
    'menu.continue': '继续冒险',
    'menu.adventure': '🗺️ 冒险模式',
    'adventure.title': '暗影裂境 · 冒险模式',
    'adventure.subtitle': '五翼远征，直抵星界终局',
    'adventure.begin': '开始远征',
    'boss.retreat': '暂避锋芒',
    'boss.fight': '开 战',
    'wing.cleared_kicker': 'WING CLEARED',
    'wing.reward_heal': '回复 30% 生命',
    'wing.reward_gold': '获得 40 金币',
    'wing.reward_relic': '随机遗物',
    'companion.title': '选择你的伙伴',
    'companion.subtitle': '伙伴提供一项被动天赋与两张专属卡牌，只能选一位',
    'companion.select': '▶ 选择此伙伴',
    'deckbuild.title': '构筑你的冒险牌组',
    'deckbuild.subtitle': '从职业卡池与中立卡池挑选 20~30 张牌（传说卡限 1 张，其余最多 2 张）',
    'deckbuild.filter_all': '全部',
    'deckbuild.filter_minion': '随从',
    'deckbuild.filter_spell': '法术',
    'deckbuild.filter_weapon': '武器',
    'deckbuild.filter_class': '仅职业',
    'deckbuild.search': '搜索卡牌',
    'deckbuild.auto': '自动组牌',
    'deckbuild.preset': '上次卡组',
    'deckbuild.clear': '清空',
    'deckbuild.start': '开始冒险',
    'deckbuild.count': '{0} / {1} 张',
    'deckbuild.hint_ready': '牌组合法，可以开始冒险',
    'deckbuild.hint_need_more': '还需 {0} 张（至少 {1} 张）',
    'anomaly.title': '选择本次冒险的异变',
    'anomaly.subtitle': '异变会改变整局规则，只能选择一项',
    'anomaly.choose': '▶ 选择此异变',
    'menu.daily': '📅 每日挑战',
    'menu.weekly': '🗓️ 每周挑战',
    'menu.achievements': '🏆 成就',
    'menu.meta_shop': '💎 裂境圣所',
    'menu.settings': '⚙️ 设置',
    'menu.rules': '游戏规则',
    'menu.tutorial': '🎓 教学关卡',
    'menu.info1': '深入暗影裂境，穿越五翼冒险。',
    'menu.info2': '收集卡牌、获取遗物、击败首领，构建你的专属牌组。',
    'menu.info3': '每次冒险地图随机生成，死亡即重新开始。',
    'menu.info4': '通关或失败可获得裂境碎晶，用于永久强化。',

    // ---- 职业选择 ----
    'class_select.title': '选择你的英雄',
    'class_select.subtitle': '每个职业拥有专属卡组、技能和卡牌池',
    'class_select.difficulty': '难度:',
    'class_select.mode': '模式:',
    'class_select.challenge_label': '挑战词条（负面效果换碎晶倍率，可多选）',
    'class_select.hint': '点击职业卡片开始冒险 →',
    'class_select.back': '返回',
    'class_select.hero_power': '技能: {0} ({1}费)',
    'class_select.deck_info': '初始卡组: {0}张 · 专属卡池: {1}张',
    'class_select.archetypes': '流派: {0}',
    'class_select.select_hint': '▶ 选择此职业',
    'difficulty.easy': '😊 简单',
    'difficulty.normal': '⚔️ 普通',
    'difficulty.hard': '💀 困难',
    'difficulty.heroic': '👑 英雄',
    'difficulty.mythic': '🌌 神话',
    'menu.codex': '📖 图鉴',
    'codex.title': '冒险图鉴',
    'codex.tab_boss': '首领',
    'codex.tab_relic': '遗物',
    'codex.tab_card': '卡牌',
    'codex.locked': '未发现',
    'codex.progress': '已收集 {0} / {1}',
    'codex.kills': '击败 {0} 次',
    'mode.standard': '🗺️ 标准',
    'mode.endless': '♾️ 无限',
    'mode.sprint': '⚡ 极速',
    'challenge.wounds': '🩸 伤痕累累 ×1.4',
    'challenge.anemia': '🩹 贫血诅咒 ×1.4',
    'challenge.poverty': '💸 财富诅咒 ×1.2',
    'challenge.weakness': '🌀 虚弱之印 ×1.3',
    'challenge.cursed': '💀 诅咒缠身 ×1.3',
    'challenge.armored': '🛡️ 荆棘之墙 ×1.3',
    'challenge.feeble': '📉 基础薄弱 ×1.3',
    'challenge.greed': '💰 贪婪诅咒 ×1.2',

    // ---- 地图 / 战斗（仅静态控件；战斗内动态文案仍由战斗渲染层写中文） ----
    'map.view_deck': '查看牌组',
    'map.save_exit': '💾 保存退出',
    'battle.end_turn': '结束回合',
    'battle.stats': '📊 统计',
    'battle.fast_forward': '⏩ 快进',
    'battle.surrender': '🏳️ 投降',
    'battle.log_toggle': '📜 收起日志',
    'battle.log_show': '📜 战斗日志',
    'battle.stat_dealt': '⚔️ 造成伤害：',
    'battle.stat_taken': '💥 受到伤害：',
    'battle.stat_cards': '🃏 打出卡牌：',
    'battle.stat_spells': '✨ 施放法术：',
    'battle.stat_kills': '💀 击杀随从：',
    'hero_power.tooltip': '英雄技能',

    // ---- 战斗结算 / 奖励 ----
    'battle.victory': '胜利！',
    'battle.defeat': '你失败了',
    'reward.skip': '跳过',
    'levelup.title': '等级提升！',
    'levelup.desc': '选择一项成长祝福，效果会立即生效',
    'levelup.hint': '每次升级三选一（可按 1 / 2 / 3 快捷选择）；部分祝福可以叠加，达到上限后不再出现',

    // ---- 商店 / 酒馆 / 宝箱 / 升级 / 删牌 / 换技能 ----
    'shop.title': '商店',
    'shop.leave': '离开',
    'rest.title': '酒馆',
    'rest.heal': '恢复30%生命',
    'rest.upgrade': '升级一张卡牌',
    'rest.delete': '删除一张卡牌',
    'rest.change_power': '更换英雄技能',
    'rest.leave': '离开',
    'treasure.title': '宝箱',
    'treasure.take': '收下',
    'upgrade.title': '选择要升级的卡牌',
    'delete.title': '选择要删除的卡牌',
    'power.title': '选择新的英雄技能',

    // ---- 投降确认 ----
    'surrender.title': '确认投降？',
    'surrender.desc': '投降将结束本次冒险，<br>你将获得部分裂境碎晶作为奖励。',
    'surrender.confirm': '确认投降',

    // ---- 规则 ----
    'rules.title': '游戏规则',
    'rules.body':
      '<b style="color:var(--gold);">基本玩法</b><br> ' +
      '每回合获得法力水晶（第1回合1个，每回合+1，上限10）。使用法力打出卡牌。<br><br> ' +
      '<b style="color:var(--gold);">卡牌类型</b><br> ' +
      '<b>随从</b>：有攻击力和生命值，打出后下回合可攻击。<br> ' +
      '<b>法术</b>：立即产生效果（伤害、治疗、抽牌等）。<br> ' +
      '<b>武器</b>：装备后英雄可攻击，有耐久度。<br><br> ' +
      '<b style="color:var(--gold);">战斗</b><br> ' +
      '随从可攻击敌方随从或敌方英雄。有嘲讽时必须先攻击嘲讽随从。<br> ' +
      '冲锋随从打出即可攻击。圣盾抵消一次伤害。亡语在随从死亡时触发。<br><br> ' +
      '<b style="color:var(--gold);">高级机制</b><br> ' +
      '<b>⚡进化</b>：随从头上的金色按钮，点击+2/+2并触发进化效果，每场限2次。<br> ' +
      '<b>💫复生</b>：被击败后以部分生命复活一次。<br> ' +
      '<b>🔍发现</b>：从3张候选中选择1张加入手牌。<br> ' +
      '<b>🔁回响</b>：打出后回手，本回合可再打一次。<br> ' +
      '<b>⛓️连锁</b>：本回合第N张打出时触发额外效果。<br> ' +
      '<b>📈魔力增幅</b>：每用一张法术，此牌费用-1。<br> ' +
      '<b>🔮法术迸发</b>：你施放法术后，该随从获得+1/+1。<br> ' +
      '<b>🔥激怒</b>：随从受到伤害后，攻击力提升。<br> ' +
      '<b>☠️剧毒</b>：随从造成任何伤害时，直接消灭目标随从。<br> ' +
      '<b>🩸吸血</b>：随从造成伤害时，你的英雄恢复等量生命。<br> ' +
      '<b>💨风怒</b>：随从每回合可攻击两次。<br> ' +
      '<b>👤潜行</b>：随从在首次攻击前无法被法术或随从指定。<br> ' +
      '<b>⚡过载</b>：打出后下回合法力水晶减少。<br><br> ' +
      '<b style="color:var(--gold);">冒险模式</b><br> ' +
      '五翼冒险，每翼有随机分支路径与专属首领。节点类型：普通战斗、精英战、商店、事件、休息、宝箱、首领。<br> ' +
      '击败敌人获得卡牌奖励和金币。商店购买卡牌和遗物。遗物提供被动加成。<br> ' +
      '生命值不会在战斗间完全恢复，合理规划路线！<br><br> ' +
      '<b style="color:var(--gold);">开局祝福</b><br> ' +
      '选择职业后，从3个随机祝福中选1个（金币、生命、遗物、卡牌等）。<br><br> ' +
      '<b style="color:var(--gold);">角色升级</b><br> ' +
      '战斗胜利以及事件 / 酒馆 / 宝箱 / 商店节点都会给经验，经验满后角色升级。<br> ' +
      '每次升级从3个「成长祝福」里选1个：即时补给（回血、金币、加卡等）或可叠加的常驻加成（护甲、抽牌、法力、随从攻击、法术强度等）。<br> ' +
      '升级进度会随存档保留，未选的升级在读档后会重新弹出。<br><br> ' +
      '<b style="color:var(--gold);">裂境圣所（局外肉鸽）</b><br> ' +
      '每次冒险结束（胜利或失败）都会获得裂境碎晶。<br> ' +
      '在主菜单进入裂境圣所，用碎晶购买永久升级：生命强化、初始金币、初始护甲、先手抽牌、初始遗物、法力涌动、英雄觉醒等。<br> ' +
      '升级在每次新冒险中自动生效！<br><br> ' +
      '<b style="color:var(--gold);">背景音乐</b><br> ' +
      '点击左上角🎵按钮开关背景音乐。',

    // ---- 设置 ----
    'settings.title': '设置',
    'settings.language_label': '🌐 语言 / Language',
    'settings.language_desc': '切换界面语言（游戏内卡牌 / 事件文本仍为中文）',
    'settings.language_switch': 'English',
    'settings.music_label': '🎵 背景音乐',
    'settings.music_desc': '开启或关闭背景音乐',
    'settings.sfx_label': '🔊 音效',
    'settings.sfx_desc': '按钮和战斗音效',
    'settings.animations_label': '✨ 战斗动画',
    'settings.animations_desc': '显示战斗 / 升级动画与特效',
    'settings.autolog_label': '💬 自动战斗日志',
    'settings.autolog_desc': '战斗时自动展开日志',
    'settings.reset_label': '🔄 重置进度',
    'settings.reset_desc': '清除所有局外进度和碎晶',
    'settings.reset_button': '重置',
    'settings.tutorial_label': '📖 新手教程',
    'settings.tutorial_desc': '重新查看游戏操作指南',
    'settings.tutorial_button': '查看',
    'settings.tips_title': '操作提示',
    'settings.tip1': '· 长按/右键卡牌或随从 → 查看详情',
    'settings.tip2': '· 点击遗物图标 → 查看遗物效果',
    'settings.tip3': '· 📚 查看抽牌堆 · 🗑️ 查看弃牌堆',
    'settings.tip4': '· ⌨️ 数字键 1~9 打出手牌 · 升级/奖励浮层用 1/2/3 选择 · Esc 关闭面板',

    // ---- 其它面板 ----
    'initial_reward.title': '开局祝福',
    'initial_reward.desc': '冒险开始前，选择一份祝福',
    'meta.title': '裂境圣所',
    'meta.shards': '裂境碎晶',
    'ach.title': '🏆 成就',
    'tutorial.skip': '跳过教程',
    'tutorial_demo.desc': '在正式冒险外独立练习核心机制，教学战斗不会消耗进度或产生奖励。点击任意关卡即可进入练习。',
    'music.tooltip': '背景音乐',
    'common.cancel': '取消',
    'common.close': '关闭',
    'common.back': '返回',
    'common.back_menu': '返回主菜单',
    'common.retry': '🔄 再来一局',
    // ---- 确认弹窗（替代原生 confirm/alert） ----
    'confirm.reset_title': '重置所有局外进度？',
    'confirm.reset_desc': '裂境碎晶与全部永久升级都会被清除，且无法撤销。',
    'confirm.reset_yes': '确认重置',
  },
  en: {
    // ---- document / main menu ----
    'doc.title': 'Shadow Rift — Card Roguelike Adventure',
    'doc.description': 'Shadow Rift - a browser-based card roguelike adventure',
    'menu.title': 'Shadow Rift',
    'menu.subtitle': 'Card Roguelike Adventure',
    'menu.continue': 'Continue Adventure',
    'menu.adventure': '🗺️ Adventure Mode',
    'adventure.title': 'Shadow Rift · Adventure',
    'adventure.subtitle': 'Five wings stand between you and the Astral End',
    'adventure.begin': 'Begin Expedition',
    'boss.retreat': 'Fall Back',
    'boss.fight': 'FIGHT',
    'wing.cleared_kicker': 'WING CLEARED',
    'wing.reward_heal': 'Restore 30% Health',
    'wing.reward_gold': 'Gain 40 Gold',
    'wing.reward_relic': 'Random Relic',
    'companion.title': 'Choose Your Companion',
    'companion.subtitle': 'A companion grants one passive talent and two signature cards. Choose one.',
    'companion.select': '▶ Choose this companion',
    'deckbuild.title': 'Build Your Adventure Deck',
    'deckbuild.subtitle': 'Pick 20–30 cards from your class pool and neutral pool (1 copy of legendaries, up to 2 of others)',
    'deckbuild.filter_all': 'All',
    'deckbuild.filter_minion': 'Minions',
    'deckbuild.filter_spell': 'Spells',
    'deckbuild.filter_weapon': 'Weapons',
    'deckbuild.filter_class': 'Class only',
    'deckbuild.search': 'Search cards',
    'deckbuild.auto': 'Auto Build',
    'deckbuild.preset': 'Last Deck',
    'deckbuild.clear': 'Clear',
    'deckbuild.start': 'Begin Adventure',
    'deckbuild.count': '{0} / {1} cards',
    'deckbuild.hint_ready': 'Deck is legal — ready to begin',
    'deckbuild.hint_need_more': '{0} more needed (minimum {1})',
    'anomaly.title': 'Choose This Run’s Anomaly',
    'anomaly.subtitle': 'An anomaly rewrites the rules for the whole run. Pick one.',
    'anomaly.choose': '▶ Choose this anomaly',
    'menu.daily': '📅 Daily Challenge',
    'menu.weekly': '🗓️ Weekly Challenge',
    'menu.achievements': '🏆 Achievements',
    'menu.meta_shop': '💎 Rift Sanctuary',
    'menu.settings': '⚙️ Settings',
    'menu.rules': 'How to Play',
    'menu.tutorial': '🎓 Tutorial',
    'menu.info1': 'Descend into the Shadow Rift and brave a five-wing adventure.',
    'menu.info2': 'Collect cards, claim relics and defeat bosses to forge your own deck.',
    'menu.info3': 'Every run maps out a new path. Death sends you back to the start.',
    'menu.info4': 'Win or lose, you earn Rift Shards to spend on permanent upgrades.',

    // ---- class selection ----
    'class_select.title': 'Choose Your Hero',
    'class_select.subtitle': 'Every class brings its own deck, hero power and card pool',
    'class_select.difficulty': 'Difficulty:',
    'class_select.mode': 'Mode:',
    'class_select.challenge_label': 'Challenge modifiers (drawbacks raise your shard payout, pick any number)',
    'class_select.hint': 'Click a class card to begin →',
    'class_select.back': 'Back',
    'class_select.hero_power': 'Hero Power: {0} ({1} mana)',
    'class_select.deck_info': 'Starting deck: {0} cards · Class pool: {1} cards',
    'class_select.archetypes': 'Archetypes: {0}',
    'class_select.select_hint': '▶ Choose this class',
    'difficulty.easy': '😊 Easy',
    'difficulty.normal': '⚔️ Normal',
    'difficulty.hard': '💀 Hard',
    'difficulty.heroic': '👑 Heroic',
    'difficulty.mythic': '🌌 Mythic',
    'menu.codex': '📖 Codex',
    'codex.title': 'Adventure Codex',
    'codex.tab_boss': 'Bosses',
    'codex.tab_relic': 'Relics',
    'codex.tab_card': 'Cards',
    'codex.locked': 'Undiscovered',
    'codex.progress': 'Collected {0} / {1}',
    'codex.kills': 'Defeated {0}×',
    'mode.standard': '🗺️ Standard',
    'mode.endless': '♾️ Endless',
    'mode.sprint': '⚡ Sprint',
    'challenge.wounds': '🩸 Wounded ×1.4',
    'challenge.anemia': '🩹 Anemia Curse ×1.4',
    'challenge.poverty': '💸 Curse of Poverty ×1.2',
    'challenge.weakness': '🌀 Sigil of Weakness ×1.3',
    'challenge.cursed': '💀 Cursed ×1.3',
    'challenge.armored': '🛡️ Wall of Thorns ×1.3',
    'challenge.feeble': '📉 Feeble Foundation ×1.3',
    'challenge.greed': '💰 Curse of Greed ×1.2',

    // ---- map / battle (static controls only) ----
    'map.view_deck': 'View Deck',
    'map.save_exit': '💾 Save & Exit',
    'battle.end_turn': 'End Turn',
    'battle.stats': '📊 Stats',
    'battle.fast_forward': '⏩ Fast Forward',
    'battle.surrender': '🏳️ Surrender',
    'battle.log_toggle': '📜 Hide Log',
    'battle.log_show': '📜 Battle Log',
    'battle.stat_dealt': '⚔️ Damage dealt: ',
    'battle.stat_taken': '💥 Damage taken: ',
    'battle.stat_cards': '🃏 Cards played: ',
    'battle.stat_spells': '✨ Spells cast: ',
    'battle.stat_kills': '💀 Minions killed: ',
    'hero_power.tooltip': 'Hero Power',

    // ---- results / rewards ----
    'battle.victory': 'Victory!',
    'battle.defeat': 'You have been defeated',
    'reward.skip': 'Skip',
    'levelup.title': 'Level Up!',
    'levelup.desc': 'Choose a growth blessing — it takes effect immediately',
    'levelup.hint': 'Pick 1 of 3 each level; some blessings stack until their cap',

    // ---- shop / tavern / treasure / upgrade / delete / power ----
    'shop.title': 'Shop',
    'shop.leave': 'Leave',
    'rest.title': 'Tavern',
    'rest.heal': 'Restore 30% Health',
    'rest.upgrade': 'Upgrade a Card',
    'rest.delete': 'Remove a Card',
    'rest.change_power': 'Swap Hero Power',
    'rest.leave': 'Leave',
    'treasure.title': 'Treasure',
    'treasure.take': 'Take',
    'upgrade.title': 'Choose a Card to Upgrade',
    'delete.title': 'Choose a Card to Remove',
    'power.title': 'Choose a New Hero Power',

    // ---- surrender confirm ----
    'surrender.title': 'Surrender this run?',
    'surrender.desc': 'Surrendering ends this adventure.<br>You will still earn some Rift Shards.',
    'surrender.confirm': 'Confirm Surrender',

    // ---- rules ----
    'rules.title': 'How to Play',
    'rules.body':
      '<b style="color:var(--gold);">Basics</b><br> ' +
      'You gain mana crystals each turn (1 on turn 1, then +1 per turn, up to 10). Spend mana to play cards.<br><br> ' +
      '<b style="color:var(--gold);">Card Types</b><br> ' +
      '<b>Minions</b>: they have attack and health, and can attack the turn after they are played.<br> ' +
      '<b>Spells</b>: take effect immediately (damage, healing, card draw and more).<br> ' +
      '<b>Weapons</b>: equip one so your hero can attack; it has durability.<br><br> ' +
      '<b style="color:var(--gold);">Combat</b><br> ' +
      'Minions can attack enemy minions or the enemy hero. While a taunt minion is present, it must be attacked first.<br> ' +
      'Charge minions can attack the turn they are played. Divine Shield negates one instance of damage. Deathrattles trigger when a minion dies.<br><br> ' +
      '<b style="color:var(--gold);">Advanced Mechanics</b><br> ' +
      '<b>⚡Evolve</b>: the golden button above a minion grants +2/+2 and triggers its evolve effect; twice per battle.<br> ' +
      '<b>💫Rebirth</b>: after being defeated, the minion revives once with partial health.<br> ' +
      '<b>🔍Discover</b>: pick 1 of 3 options to add to your hand.<br> ' +
      '<b>🔁Echo</b>: returns to your hand after being played, so you can play it again this turn.<br> ' +
      '<b>⛓️Chain</b>: triggers a bonus effect when it is the Nth card played this turn.<br> ' +
      '<b>📈Spellpower Growth</b>: its cost drops by 1 each time you cast a spell.<br> ' +
      '<b>🔮Spellburst</b>: after you cast a spell, the minion gains +1/+1.<br> ' +
      '<b>🔥Enrage</b>: the minion gains attack after taking damage.<br> ' +
      '<b>☠️Poisonous</b>: any damage the minion deals destroys the target minion outright.<br> ' +
      '<b>🩸Lifesteal</b>: your hero heals for the damage the minion deals.<br> ' +
      '<b>💨Windfury</b>: the minion can attack twice each turn.<br> ' +
      '<b>👤Stealth</b>: the minion cannot be targeted by spells or minions until it attacks.<br> ' +
      '<b>⚡Overload</b>: your mana crystals are reduced next turn after you play it.<br><br> ' +
      '<b style="color:var(--gold);">Adventure Mode</b><br> ' +
      'A five-wing adventure with branching paths and its own bosses in every wing. Node types: normal battle, elite battle, shop, event, rest, treasure, boss.<br> ' +
      'Defeat enemies to earn card rewards and gold. Buy cards and relics in the shop. Relics grant passive bonuses.<br> ' +
      'Health does not fully recover between battles, so plan your route carefully!<br><br> ' +
      '<b style="color:var(--gold);">Starting Blessing</b><br> ' +
      'After choosing a class, pick one of 3 random blessings (gold, health, relic, card and more).<br><br> ' +
      '<b style="color:var(--gold);">Character Leveling</b><br> ' +
      'Winning battles and completing event / tavern / treasure / shop nodes grants XP; fill the bar to level up.<br> ' +
      'Each level offers 1 of 3 growth blessings: instant supplies (healing, gold, cards) or stackable permanent bonuses (armor, card draw, mana, minion attack, spell power and more).<br> ' +
      'Leveling progress is saved, and any unchosen level-up reappears after loading.<br><br> ' +
      '<b style="color:var(--gold);">Rift Sanctuary (meta progression)</b><br> ' +
      'Every run, win or lose, earns Rift Shards.<br> ' +
      'Open the Rift Sanctuary from the main menu and spend shards on permanent upgrades: health, starting gold, starting armor, first-draw bonus, starting relic, mana surge, hero awakening and more.<br> ' +
      'Upgrades apply automatically at the start of every new run!<br><br> ' +
      '<b style="color:var(--gold);">Music</b><br> ' +
      'Click the 🎵 button to toggle the background music.',

    // ---- settings ----
    'settings.title': 'Settings',
    'settings.language_label': '🌐 Language',
    'settings.language_desc': 'Switch the interface language (card and event text stays Chinese for now)',
    'settings.language_switch': '中文',
    'settings.music_label': '🎵 Background Music',
    'settings.music_desc': 'Toggle background music',
    'settings.sfx_label': '🔊 Sound Effects',
    'settings.sfx_desc': 'UI and battle sound effects',
    'settings.animations_label': '✨ Battle Animations',
    'settings.animations_desc': 'Play battle and level-up animations',
    'settings.autolog_label': '💬 Auto Battle Log',
    'settings.autolog_desc': 'Expand the battle log automatically',
    'settings.reset_label': '🔄 Reset Progress',
    'settings.reset_desc': 'Wipe all meta progress and Rift Shards',
    'settings.reset_button': 'Reset',
    'settings.tutorial_label': '📖 Tutorial',
    'settings.tutorial_desc': 'Revisit the controls guide',
    'settings.tutorial_button': 'View',
    'settings.tips_title': 'Controls',
    'settings.tip1': '· Long-press / right-click a card or minion → details',
    'settings.tip2': '· Click a relic icon → relic effect',
    'settings.tip3': '· 📚 View draw pile · 🗑️ View discard pile',
    'settings.tip4': '· ⌨️ Keys 1–9 play hand cards · 1/2/3 pick level-up or rewards · Esc closes panels',

    // ---- other panels ----
    'initial_reward.title': 'Starting Blessing',
    'initial_reward.desc': 'Choose a blessing before your adventure begins',
    'meta.title': 'Rift Sanctuary',
    'meta.shards': 'Rift Shards',
    'ach.title': '🏆 Achievements',
    'tutorial.skip': 'Skip Tutorial',
    'tutorial_demo.desc': 'Practice the core mechanics outside a real run. Training battles cost no progress and give no rewards. Pick any lesson to jump in.',
    'music.tooltip': 'Background Music',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.back': 'Back',
    'common.back_menu': 'Back to Main Menu',
    'common.retry': '🔄 Play Again',
    // ---- confirm dialog (replaces native confirm/alert) ----
    'confirm.reset_title': 'Reset all meta progress?',
    'confirm.reset_desc': 'All Rift Shards and permanent upgrades will be wiped. This cannot be undone.',
    'confirm.reset_yes': 'Reset Progress',
  },
};

// 语言 → lang 属性；未知语言回退默认值
function i18nLangAttr(lang) {
  return I18N_HTML_LANG[lang] || I18N_HTML_LANG[I18N_DEFAULT_LANG];
}

// 取文案：当前语言 → zh → key 本身。缺失/非法 key 不抛错、不返回 undefined。
// 支持 {0} {1} … 占位（全量替换，不依赖出现次数）。
function t(key, ...args) {
  if (typeof key !== 'string' || !key) return '';
  const dict = I18N_TEXTS[currentLang] || I18N_TEXTS[I18N_DEFAULT_LANG];
  let text = dict[key];
  if (typeof text !== 'string') text = I18N_TEXTS[I18N_DEFAULT_LANG][key];
  if (typeof text !== 'string') text = key;
  args.forEach((arg, i) => {
    text = text.split('{' + i + '}').join(String(arg));
  });
  return text;
}

// 切换语言：非法语言返回 false 且不改变当前状态；成功则落盘 + 同步渲染 + 更新 <html lang>
function setLanguage(lang) {
  if (!I18N_TEXTS[lang]) return false;
  currentLang = lang;
  try { localStorage.setItem(I18N_KEY, lang); } catch (e) { /* 隐私模式等场景忽略 */ }
  applyI18n();
  return true;
}

// 从 localStorage 恢复上次选择的语言（默认 zh），返回最终语言
function loadLanguage() {
  try {
    const saved = localStorage.getItem(I18N_KEY);
    if (saved && I18N_TEXTS[saved]) currentLang = saved;
  } catch (e) { /* 忽略 */ }
  return currentLang;
}

// 把词典重新应用到所有带 data-i18n* 的静态节点，并同步 <html lang>
function applyI18n() {
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  if (document.documentElement) document.documentElement.lang = i18nLangAttr(currentLang);
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  // 仅静态词典里自带排版标记的文案（规则页 / 投降说明）走 innerHTML；
  // 玩家数据与存档内容永远不走这条路径（见文件头说明）。
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (key) el.innerHTML = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });
  document.querySelectorAll('[data-i18n-content]').forEach((el) => {
    const key = el.getAttribute('data-i18n-content');
    if (key) el.setAttribute('content', t(key));
  });
  // 职业选择卡片文案由 state.js 动态生成（含 t() 输出）：语言切换时一并重渲染。
  // i18n.js 在 state.js 之前加载，初次初始化时该函数尚不存在，用 typeof 守卫跳过。
  if (typeof renderClassSelect === 'function' && document.getElementById('class-cards-container')) {
    renderClassSelect();
  }
}

function toggleLanguage() {
  return setLanguage(currentLang === 'en' ? 'zh' : 'en');
}

// 页面加载：按已保存语言初始化（脚本在 </body> 前内联，此时模板 DOM 已就绪）
if (typeof document !== 'undefined') {
  loadLanguage();
  applyI18n();
}
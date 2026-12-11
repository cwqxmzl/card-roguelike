/* card-roguelike — 运行时诊断（DIAG）
 *
 * 背景：战斗 / 事件回调里的异常被 try/catch 接住后只 console.error 再走兜底
 * （forceFinishEnemyTurn / forceStartPlayerTurn / 事件总线继续派发）。
 * 这对线上的「不白屏」是有益的，但副作用是：**真实缺陷在测试里完全不可见** ——
 * 页面没崩、断言全绿，实际上已经走进过异常分支。
 *
 * DIAG 不改变兜底行为，只把这类异常额外收进内存：
 *   - 测试：window.DIAG.count() / window.DIAG.errors 断言为 0，异常一旦发生就红；
 *   - 线上：照旧 console.error，并保留最近 50 条，便于玩家反馈时排查。
 *
 * 注意：DIAG 自身绝不允许抛错（否则会把兜底路径变成二次崩溃）。
 */

const DIAG = {
  errors: [],
  MAX: 50,

  error(channel, err, context) {
    let message = '';
    let stack = '';
    try {
      if (err && typeof err === 'object') {
        message = String(err.message || err);
        stack = String(err.stack || '');
      } else {
        message = String(err);
      }
    } catch (_) {
      message = '<unprintable>';
    }
    const entry = {
      channel: String(channel || 'unknown'),
      message: message.slice(0, 500),
      stack: stack.slice(0, 2000),
      context: context === undefined ? '' : String(context).slice(0, 300),
      at: Date.now(),
    };
    try {
      this.errors.push(entry);
      while (this.errors.length > this.MAX) this.errors.shift();
    } catch (_) { /* 内存异常也不能抛 */ }
    try {
      console.error('[' + entry.channel + ']', err, context === undefined ? '' : context);
    } catch (_) { /* 控制台不可用时静默 */ }
    return entry;
  },

  reset() {
    try { this.errors.length = 0; } catch (_) { /* ignore */ }
  },

  count() {
    return this.errors.length;
  },

  summary() {
    try {
      return this.errors
        .slice(0, 5)
        .map((e) => e.channel + ': ' + e.message)
        .join(' | ');
    } catch (_) {
      return '<summary failed>';
    }
  },
};
/* card-roguelike — 统一随机源（RNG）
 *
 * 为什么要单独一个模块：
 *   之前 83 处随机数直接在业务代码里调 Math.random()，导致
 *   ① 可复现性只能靠测试「覆写 window.Math.random」这种全局 hack，结构上没有保证；
 *   ② 每日挑战 / 自定义种子只能悄悄改 seedRNG，且忘记恢复，会把后续普通对局的随机
 *      也变成固定序列（同一个种子重复出现同样的敌人、同样的抽牌）。
 *   现在全部随机都经过 rng()，种子状态集中在这里，可显式 seed/reset/withSeed。
 *
 * 约定（qa/smoke.js 有静态断言防回潮）：
 *   - 只有本文件允许出现 Math.random；其余模块一律 rng() / seededXxx()。
 *   - 默认无种子 = 透传 Math.random（正常对局随机）。
 */

let _seedState = null;

// 固定种子：后续 rng() 走 mulberry32 可复现序列
function seedRNG(seed) {
  _seedState = seed >>> 0;
}

// 恢复为系统随机（普通对局必须调用，避免上一局的种子泄漏到下一局）
function resetRNG() {
  _seedState = null;
}

function rngIsSeeded() {
  return _seedState !== null;
}

// 唯一随机入口：返回 [0, 1)
function rng() {
  if (_seedState === null) return Math.random();
  _seedState = (_seedState + 0x6D2B79F5) >>> 0;
  let t = _seedState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// 兼容旧名（daily.js 早期暴露的 API）
function seededRandom() { return rng(); }

// [0, max) 的整数；max <= 0 时安全返回 0（避免空池随机取到 undefined）
function seededInt(max) {
  if (!(max > 0)) return 0;
  return Math.floor(rng() * max);
}

function seededPick(arr) {
  if (!arr || arr.length === 0) return undefined;
  return arr[seededInt(arr.length)];
}

// Fisher–Yates：无偏洗牌（替代 [...a].sort(() => Math.random() - 0.5) 那种有偏写法）
function seededShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = seededInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const RNG = {
  seed: seedRNG,
  reset: resetRNG,
  isSeeded: rngIsSeeded,
  next: rng,
  int: seededInt,
  pick: seededPick,
  shuffle: seededShuffle,
  chance(p) { return rng() < p; },

  // 临时种子：用于「只算规则、不影响当前对局」的场景（如查看每日挑战规则）。
  // 无论 fn 是否抛错都会恢复原状态。
  withSeed(seed, fn) {
    const prev = _seedState;
    _seedState = seed >>> 0;
    try {
      return fn();
    } finally {
      _seedState = prev;
    }
  },
};
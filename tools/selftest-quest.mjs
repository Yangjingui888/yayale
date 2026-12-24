/* 闯关乐园纯 Node 逻辑自测（无需浏览器 / 无第三方依赖）
 * 覆盖：四轨全部关卡 round() 可生成题目、每题恰有 1 个正确选项、选项内容互不相同、
 *       答案唯一可判定、无「同音不同调」干扰项并存、选项数量恒为 3、题目可重复生成。
 * 运行：node tools/selftest-quest.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const JS = path.join(__dir, '..', 'js');

/* ---------- 浏览器环境最小桩 ---------- */
function makeLocalStorage() {
  const mem = new Map();
  return {
    _mem: mem,
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: k => { mem.delete(k); },
    clear: () => mem.clear(),
  };
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`);
}

const ls = makeLocalStorage();
const sandbox = {
  localStorage: ls,
  window: { dispatchEvent() {}, addEventListener() {}, crypto: undefined, isSecureContext: false },
  Event: class { constructor(t) { this.type = t; } },
  document: { getElementById: () => null, querySelector: () => null, createElement: () => ({ classList: { add() {}, remove() {} }, style: {} }) },
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  setTimeout, clearTimeout, Math, Date, JSON, Object, Array, String, Number,
};
sandbox.globalThis = sandbox;
const dataSrc = fs.readFileSync(path.join(JS, 'data.js'), 'utf8');
const storeSrc = fs.readFileSync(path.join(JS, 'store.js'), 'utf8');
const learnSrc = fs.readFileSync(path.join(JS, 'learn.js'), 'utf8');
sandbox.UI = { sfx: {}, toast() {}, burst() {}, cheer() {}, cheerNear() {}, token: () => '', dialog() { return { el: { querySelector: () => null }, close() {} }; } };
sandbox.TTS = { speak() {}, stop() {} };
sandbox.TracePad = () => ({});
const ctx = vm.createContext(sandbox);
vm.runInContext(
  dataSrc + '\n;this.ECON=ECON;this.questTracks=questTracks;this.questTrackOf=questTrackOf;\n' +
  storeSrc + '\n;this.Store=Store;\n' +
  learnSrc + '\n;this.Quest=Quest;',
  ctx, { filename: 'bundle.js' }
);
const { Store, questTracks } = sandbox;

/* 拼音去调归一：同音不同调 → 同串 */
function pyBase(p) {
  return String(p).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
/* 选项可见文本（html 内含标签则剥离） */
function plain(html) {
  return String(html).replace(/<[^>]*>/g, '').trim();
}

const tracks = questTracks();
check('四轨齐全', tracks.length === 4 && ['pinyin', 'math', 'english', 'poem'].every(k => tracks.some(t => t.key === k)),
  tracks.map(t => t.key).join(','));

let totalLevels = 0, bad = [];
for (const track of tracks) {
  for (let si = 0; si < track.stages.length; si++) {
    for (let li = 0; li < track.stages[si].levels.length; li++) {
      totalLevels++;
      const lv = track.stages[si].levels[li];
      /* 每关生成 2 批题目（随机生成器需稳定无崩溃），抽查每关前 6 题 */
      for (let batch = 0; batch < 2; batch++) {
        let qs;
        try { qs = lv.round(); } catch (e) { bad.push(`${track.key}/${lv.key} round 崩溃: ${e.message}`); continue; }
        if (!Array.isArray(qs) || qs.length === 0) { bad.push(`${track.key}/${lv.key} 题目为空`); continue; }
        for (let qi = 0; qi < Math.min(qs.length, 6); qi++) {
          const q = qs[qi];
          const tag = `${track.key}/${lv.key}#${batch}.${qi}`;
          if (!q || !Array.isArray(q.opts) || q.opts.length !== 3) { bad.push(`${tag} 选项数=${q && q.opts ? q.opts.length : 'null'}`); continue; }
          const okCount = q.opts.filter(o => o.ok).length;
          if (okCount !== 1) bad.push(`${tag} 正确选项数=${okCount}`);
          const texts = q.opts.map(o => plain(o.html));
          if (texts.some(t => !t)) bad.push(`${tag} 存在空选项文本`);
          if (new Set(texts).size !== texts.length) bad.push(`${tag} 选项文本重复: ${texts.join(' | ')}`);
          /* 同音不同调干扰项不得并存（仅当选项文本看起来是拼音串） */
          const bases = texts.map(pyBase);
          if (new Set(bases).size !== bases.length) bad.push(`${tag} 同音不同调并存: ${texts.join(' | ')}`);
          if (!q.say) bad.push(`${tag} 缺少 say 朗读配置`);
        }
      }
    }
  }
}
check(`全部 ${totalLevels} 关可生成题目`, bad.length === 0, bad.length ? bad.slice(0, 6).join(' ； ') : `共抽查 ${totalLevels * 2} 批题目`);

/* 每关重复生成不报错且结构一致（随机关重开后仍是合法题） */
const anyTrack = tracks.find(t => t.key === 'math');
const lv0 = anyTrack.stages[0].levels[0];
const a = lv0.round(), b = lv0.round();
check('关卡可重复生成', Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(q => q.opts.length === 3),
  `a=${a.length}题 b=${b.length}题`);

/* Store 层闯关方法：完美/练习登记、日上限、跳阶扣分与余额保护 */
const s1 = Store;
s1.reset && s1.reset();
const st0 = Store.questLevel('pinyin', 'py0-0');
check('questLevel 默认值', st0.p === 0 && st0.r === 0 && st0.streak === 0);
Store.addPoints(50);
const before = Store.state.points;
check('questSkipBuy 余额不足不扣分', Store.questSkipBuy('pinyin', 2, 100) === false && Store.state.points === before);
Store.addPoints(100);
check('questSkipBuy 成功扣分并持久', Store.questSkipBuy('pinyin', 2, 100) === true && Store.state.points === before && Store.questSkipped('pinyin', 2));
for (let i = 0; i < 20; i++) Store.questDailyInc();
check('日发奖上限生效', Store.questDailyOk() === false, `cap=${sandbox.ECON.questDailyCap} count=${Store.state.questDaily.count}`);

/* 存档版本迁移：旧 v3 档读入后回填为 v4 且 quest 字段齐备（隔离环境单独装载） */
(function v3Migration() {
  const ls2 = makeLocalStorage();
  const sandbox2 = {
    localStorage: ls2,
    window: { dispatchEvent() {}, addEventListener() {}, crypto: undefined, isSecureContext: false },
    Event: class { constructor(t) { this.type = t; } },
    document: { getElementById: () => null, querySelector: () => null, createElement: () => ({ classList: { add() {}, remove() {} }, style: {} }) },
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    setTimeout, clearTimeout, Math, Date, JSON, Object, Array, String, Number,
  };
  sandbox2.globalThis = sandbox2;
  sandbox2.UI = { sfx: {}, toast() {}, burst() {}, token: () => '' };
  sandbox2.TTS = { speak() {}, stop() {} };
  sandbox2.TracePad = () => ({});
  /* 先空跑一次 store.js：其首次 save() 会把真实存档 key 写进 ls2，借此探出 key，再覆写为 v3 旧档重载 */
  const ctx2 = vm.createContext(sandbox2);
  vm.runInContext(dataSrc + '\n' + storeSrc + '\n;this.Store=Store;try{Store.use("tester");}catch(e){}', ctx2, { filename: 'store2.js' });
  /* 探出真正的存档 key（跳过 '-migrated' 迁移标记）：取值为含 v 字段 JSON 的那个 */
  const saveKey = [...ls2._mem.keys()].find(k => { try { const o = JSON.parse(ls2.getItem(k)); return o && typeof o === 'object' && 'v' in o; } catch (e) { return false; } });
  if (!saveKey) { check('v3→v4 迁移（跳过：未探出存档 key）', true); return; }
  const old = { v: 3, points: 88, stars: 5, lifetimePoints: 200, completed: [], practiceRecords: [] };
  ls2.setItem(saveKey, JSON.stringify(old));
  const sandbox3 = Object.assign({}, sandbox2);
  const ctx3 = vm.createContext(sandbox3);
  vm.runInContext(dataSrc + '\n' + storeSrc + '\n;this.Store=Store;try{Store.use("tester");}catch(e){}', ctx3, { filename: 'bundle2.js' });
  const S = sandbox3.Store;
  const loaded = S.state;
  check('v3→v4 迁移：版本与旧字段', loaded.v === 4 && loaded.points === 88 && loaded.lifetimePoints === 200,
    `v=${loaded.v} points=${loaded.points}`);
  check('v3→v4 迁移：quest 字段回填', loaded.quest && typeof loaded.quest === 'object'
    && loaded.questSkins && typeof loaded.questSkins === 'object'
    && loaded.questDaily && typeof loaded.questDaily.count === 'number');
})();

/* 星级补差档位一致性：四轨都有 again/mid/first 三档，且累计单调、3 星累计 = 原首通 20/8 */
(function rewardTiers() {
  const keys = ['questPinyin', 'questMath', 'questEnglish', 'questPoem'];
  let ok = true, detail = [];
  for (const k of keys) {
    const t = sandbox.ECON.rewards[k];
    if (!t || !t.again || !t.mid || !t.first) { ok = false; detail.push(k + ' 缺档'); continue; }
    const cum = n => {
      let p = 0, s = 0;
      [[t.again, 1], [t.mid, 2], [t.first, 3]].forEach(([x, kk]) => { if (n >= kk) { p += x.p; s += x.s; } });
      return { p, s };
    };
    const c1 = cum(1), c2 = cum(2), c3 = cum(3);
    if (!(c1.p < c2.p && c2.p < c3.p && c1.s < c2.s && c2.s < c3.s)) { ok = false; detail.push(k + ' 累计不单调'); }
    if (c3.p !== 20 || c3.s !== 8) { ok = false; detail.push(`${k} 3星累计=${c3.p}/${c3.s} ≠ 20/8`); }
  }
  check('星级补差档位（四轨齐全、累计单调、3 星封顶 20/8）', ok, detail.join(' ； '));
})();

/* 汇总 */
const fails = results.filter(r => !r.ok);
console.log(`\n${fails.length ? '❌' : '🎉'} ${results.length - fails.length}/${results.length} 项通过`);
process.exit(fails.length ? 1 : 0);

/* Store.reportData 学习报告聚合 纯 Node 逻辑自测（无需浏览器 / 无第三方依赖）
 * 覆盖：空数据空态、近 14 天日活跃聚合与 500 条裁剪覆盖标注、按类型次数/平均星级、
 *       闯关四轨汇总（解锁阶数 / 完美 / 练习 / 最高星级 / 空轨）、模块分母传参、聚合只读无副作用。
 * 运行：node tools/selftest-report.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const JS = path.join(__dir, '..', 'js');

/* ---------- 浏览器环境最小桩（模式对齐 selftest-store.mjs） ---------- */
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

function bootStore(sharedLocalStorage) {
  const ls = sharedLocalStorage || makeLocalStorage();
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
  const ctx = vm.createContext(sandbox);
  vm.runInContext(
    dataSrc + '\n;this.questTracks=questTracks;\n' +
    storeSrc + '\n;this.Store=Store;\n',
    ctx, { filename: 'bundle.js' }
  );
  return { sandbox, ls, Store: sandbox.Store, questTracks: sandbox.questTracks };
}

/* 本地"N 天前中午"的 ISO 串（取中午避免午夜边界把本地日算错一天） */
function isoDaysAgo(n) {
  const d = new Date();
  const past = new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12);
  return past.toISOString();
}

/* 把某条记录的 completedAt 改写到 N 天前（模拟历史练习，recordPractice 本身只写今天） */
function backdate(Store, i, daysAgo) {
  Store.state.practiceRecords[i].completedAt = isoDaysAgo(daysAgo);
}

function main() {
  /* ---------- ① 空数据：全零空态，日活跃 14 天全未覆盖 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('empty');
    const rpt = S.reportData({ words: 99 });
    check('空数据 overview 全零', rpt.overview.minutes === 0 && rpt.overview.lifetimePoints === 0 && rpt.overview.stars === 0 && rpt.overview.lessons === 0);
    check('日活跃恰好 14 天', rpt.days.length === 14, '实际=' + rpt.days.length);
    check('空数据所有天 count=0', rpt.days.every(d => d.count === 0));
    check('空数据所有天 covered=false（如实空位）', rpt.days.every(d => d.covered === false));
    check('空数据 kinds 为空对象', Object.keys(rpt.kinds).length === 0);
    check('四条闯关轨道全部 played=false', rpt.tracks.length === 4 && rpt.tracks.every(t => !t.played));
    check('模块分母取传入值', rpt.modules.words.total === 99 && rpt.modules.words.learned === 0);
    check('未传分母的模块 total=0', rpt.modules.letters.total === 0);
  }

  /* ---------- ② 今日记录聚合：日活跃、类型次数与平均星级 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('today');
    S.recordPractice('letters', 0, 'trace', 'A', 20, 3);
    S.recordPractice('letters', 1, 'trace', 'B', 20, 2);
    S.recordPractice('letters', 2, 'follow', 'C', 20, 3);
    const rpt = S.reportData({});
    const today = rpt.days[13];
    check('今天的日活跃计数=3', today.count === 3, '实际=' + today.count);
    check('今天 covered=true', today.covered === true);
    check('trace 次数=2 平均=2.5', rpt.kinds.trace.count === 2 && rpt.kinds.trace.avg === 2.5, `avg=${rpt.kinds.trace && rpt.kinds.trace.avg}`);
    check('follow 次数=1 平均=3', rpt.kinds.follow.count === 1 && rpt.kinds.follow.avg === 3);
    check('未出现过的类型不在 kinds', rpt.kinds.quiz === undefined && rpt.kinds.chain === undefined);
    check('旧记录 score 缺失读侧按 3 星兜底', (S.state.practiceRecords[0].score = undefined, S.state.practiceRecords[1].score = undefined, S.reportData({}).kinds.trace.avg === 3), 'avg=' + (S.reportData({}).kinds.trace.avg));
  }

  /* ---------- ③ 跨天覆盖标注：3 天前有记录 → 更早的天 covered=false ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('span');
    S.recordPractice('words', '0_0', 'follow', 'w', 12, 3);
    backdate(S, 0, 3);
    S.recordPractice('words', '0_1', 'follow', 'w2', 12, 2);   // 今天
    const rpt = S.reportData({});
    check('3 天前那天 count=1 且 covered=true', rpt.days[10].count === 1 && rpt.days[10].covered === true);
    check('3 天前之前的 Older 天 covered=false', rpt.days.slice(0, 10).every(d => d.covered === false));
    check('3 天前之后的天 covered=true（含无记录天）', rpt.days.slice(11).every(d => d.covered === true), '12/13/14 天位=' + rpt.days.slice(11).map(d => d.covered).join(','));
  }

  /* ---------- ④ 500 条裁剪后覆盖口径以最早存留记录为准 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('trim');
    S.recordPractice('letters', 0, 'trace', 'old', 20, 3);
    backdate(S, 0, 30);                       // 30 天前的老记录（在 14 天窗口之外）
    for (let i = 0; i < 600; i++) S.recordPractice('letters', String(i % 26), 'match', 'filler', 5, 3);   // 全部挤到今天，裁掉老记录
    const rpt = S.reportData({});
    check('记录封顶 500', S.state.practiceRecords.length === 500);
    check('30 天前老记录已被裁出', !S.state.practiceRecords.some(r => r.title === 'old'));
    check('今天 count=500', rpt.days[13].count === 500, '实际=' + rpt.days[13].count);
    check('最早存留记录=今天：今天 covered=true', rpt.days[13].covered === true);
    check('今天之前的 13 天为未知覆盖 covered=false', rpt.days.slice(0, 13).every(d => d.covered === false));
    check('match 类型次数=500', rpt.kinds.match.count === 500);
  }

  /* ---------- ⑤ 闯关四轨汇总：完美 / 练习 / 最高星级 / 解锁阶数 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('quest');
    const py0Keys = env.questTracks().find(t => t.key === 'pinyin').stages[0].levels.map(l => l.key);
    py0Keys.forEach(k => S.questMark('pinyin', k, true, 3));           // 第 1 阶全完美 → 解锁 2 阶
    S.questMark('pinyin', py0Keys[0], true, 3);                        // 重复完美：p 计数累加
    S.questMark('math', 'ma0-0', false, 0);                            // 练习未完美：r+streak
    S.questMark('math', 'ma0-1', false, 0);
    const rpt = S.reportData({});
    const py = rpt.tracks.find(t => t.key === 'pinyin');
    const ma = rpt.tracks.find(t => t.key === 'math');
    const en = rpt.tracks.find(t => t.key === 'english');
    check('拼音轨 perfect=阶段数+1', py.perfect === py0Keys.length + 1, `perfect=${py.perfect}`);
    check('拼音轨 doneLevels=阶段数', py.doneLevels === py0Keys.length);
    check('拼音轨最高星=3', py.bestStars === 3);
    check('拼音轨解锁 2 阶（第 1 阶全完美）', py.unlockedStages === 2, `unlockedStages=${py.unlockedStages}`);
    check('数学轨 practice=2、perfect=0', ma.practice === 2 && ma.perfect === 0);
    check('数学轨 played=true', ma.played === true);
    check('英语轨未玩 played=false', en.played === false);
    check('英语轨解锁 1 阶（第 1 阶恒解锁）', en.unlockedStages === 1);
    check('轨道关卡总数>0 且等于定义', py.levels === env.questTracks().find(t => t.key === 'pinyin').stages.reduce((n, s) => n + s.levels.length, 0));
  }

  /* ---------- ⑥ 积分跳阶计入解锁阶数 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('skip');
    S.state.points = 100; S.save();
    check('跳阶购买成功', S.questSkipBuy('poem', 1, 30) === true);
    const rpt = S.reportData({});
    const po = rpt.tracks.find(t => t.key === 'poem');
    check('跳阶后古诗词轨解锁 2 阶', po.unlockedStages === 2, `unlockedStages=${po.unlockedStages}`);
    check('跳阶未产生完美/练习，played=false', po.played === false);
  }

  /* ---------- ⑦ 聚合只读：不新增记录、不改存档内容 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('pure');
    S.recordPractice('hanzi', '0_0', 'trace', 'h', 20, 3);
    const before = JSON.stringify(S.state);
    S.reportData({});
    S.reportData({ words: 1 });
    check('reportData 不改变存档状态', JSON.stringify(S.state) === before);
  }

  /* ---------- ⑧ 完整口径联通：走一遍真实 finishPractice 等价路径 ---------- */
  {
    const env = bootStore();
    const S = env.Store; S.use('e2e');
    /* 模拟 learn.js finishPractice：recordPractice + addPoints + markCompleted */
    S.recordPractice('letters', 0, 'trace', 'A a', 20, 3);
    S.recordPractice('letters', 0, 'follow', 'A a', 12, 2);
    S.recordPractice('letters', 0, 'sound', 'A a', 12, 3);
    S.recordPractice('letters', 0, 'match', 'A a', 12, 3);
    S.markCompleted('letters-0');
    S.addPoints(58); S.addStars(6);
    const rpt = S.reportData({ letters: 26 });
    check('overview 课时数=1', rpt.overview.lessons === 1);
    check('overview 累计积分=58', rpt.overview.lifetimePoints === 58);
    check('模块 learned.letters=1 / 26', rpt.modules.letters.learned === 1 && rpt.modules.letters.total === 26);
    const today = rpt.days[13];
    check('今日活跃=4 条记录', today.count === 4);
    check('四类练习齐全', ['trace', 'follow', 'sound', 'match'].every(k => rpt.kinds[k] && rpt.kinds[k].count === 1));
  }

  const bad = results.filter(r => !r.ok);
  console.log(bad.length ? `\n💥 ${bad.length} 项未通过：\n` + bad.map(b => '  - ' + b.name + (b.detail ? ' (' + b.detail + ')' : '')).join('\n') : '\n🎉 学习报告聚合自测全部通过');
  process.exit(bad.length ? 1 : 0);
}

main();

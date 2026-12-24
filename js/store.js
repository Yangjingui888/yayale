/* ============ 全局状态（demo 状态模型 + 按账号隔离的 localStorage 存档） ============ */
const Store = (() => {
  const SAVE_PREFIX = 'qiqu启蒙乐园v2:';   // 每账号一份存档：前缀 + 用户名
  const OLD_KEY = 'qiqu启蒙乐园v1';        // 升级前的单一存档（迁移给首个登录账号）
  const MIG_KEY = 'qiqu-启蒙乐园-migrated';
  const defaultState = () => ({
    v: 4,                   // 存档版本：v3→v4 新增闯关乐园（quest 进度 / 已授皮肤 / 闯关日奖励计数）
    points: 0,              // 积分余额（购粮消耗；买皮肤耗星星）
    stars: 0,               // 星星余额
    lifetimePoints: 0,      // 累计积分（解锁依据，只增不减）
    completed: [],          // 已完成的课时 key（首次通关判定，无界永久）
    progress: {},           // {课时key: {练习kind: true}} 各环节永久打勾状态（无界，与有界 practiceRecords 解耦）
    practiceRecords: [],    // 练习记录（近 500 条，带 1-3 星评分；仅用于展示历史，不作为完成状态唯一来源）
    learned: { letters: 0, words: 0, hanzi: 0, pinyin: 0, math: 0, chengyu: 0 },
    minutes: 0,             // 总学习分钟（completeTask +1，兼容 tick 秒表）
    seconds: 0,
    timer: 10,              // 防沉迷分钟（demo 默认 10；0=不限）
    motion: true,           // 动画效果
    clean: true,            // 纯净模式（徽章展示）
    pet: 0,                 // 当前查看的宠物索引
    affection: {},          // {petIdx: 好感值}（Lv = floor(aff/20)+1，封顶 5）
    food: {},               // {petIdx: [食物0库存, 食物1库存, 食物2库存]}（每槽上限 99）
    skinOwned: {},          // {petIdx: {skinId: true}}（forest 恒拥有）
    skinEquipped: {},       // {petIdx: skinId}
    daily: { date: '', keys: [] },   // 今日练过的课时（首页进度卡）
    quest: {},              // 闯关乐园 {trackKey: {levels:{lvlKey:{p:完美次数,r:练习次数,streak:连续练习未完美}}, skip:{stageIdx:true}}}
    questSkins: {},         // 闯关奖励已授予的皮肤 {skinId: petIdx}（全局一次性，一套皮肤只授一次）
    questDaily: { date: '', count: 0 },   // 今日闯关发奖轮次（防刷分，跨天归零；达上限可玩但无奖励）
  });

  let user = null;
  let s = defaultState();

  /* 旧版单存档一次性迁移给首个登录账号（旧记录无评分按满星 3 记） */
  function migrateIfNeeded(username) {
    try {
      if (localStorage.getItem(MIG_KEY)) return;
      const raw = localStorage.getItem(OLD_KEY);
      if (raw && !localStorage.getItem(SAVE_PREFIX + username)) {
        const obj = JSON.parse(raw);
        if (obj && obj.v === 2) localStorage.setItem(SAVE_PREFIX + username, JSON.stringify(obj));
      }
      localStorage.setItem(MIG_KEY, '1');
    } catch (e) {}
  }

  /* 登录 / 切账号时显式装载该账号存档 */
  function use(username) {
    if (!username || user === username) return;
    migrateIfNeeded(username);
    user = username;
    s = load();
    unlockQueue = [];
    save();
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + user);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && (obj.v === 4 || obj.v === 3)) {
          /* 当前版本直读（v3 旧档缺省 quest 字段由 defaultState 补齐），归一化到 v4：下次 save() 即自愈为新版本 */
          const merged = Object.assign(defaultState(), obj);
          merged.v = 4;
          return merged;
        }
        if (obj && obj.v === 2) {
          /* v2→v3 迁移：食物库存从单一数字改为 [n,0,0] 三槽位（旧食物全部归入第一槽） */
          const migrated = Object.assign(defaultState(), obj);
          migrated.v = 3;
          if (migrated.food && typeof migrated.food === 'object') {
            for (const k of Object.keys(migrated.food)) {
              const old = Number(migrated.food[k] || 0);
              migrated.food[k] = [old, 0, 0];
            }
          }
          return migrated;
        }
      }
    } catch (e) {}
    return defaultState();
  }
  function save() {
    if (!user) return;
    try { localStorage.setItem(SAVE_PREFIX + user, JSON.stringify(s)); } catch (e) {}
    window.dispatchEvent(new Event('qsave'));
  }

  /* ---------- 双货币 ---------- */
  function bump(el) { if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  function addStars(n) { if (n) { s.stars += n; bump(document.getElementById('hudStars')); save(); } }
  function addPoints(n) {
    if (n > 0) { s.lifetimePoints += n; checkUnlock(); }
    s.points += n; bump(document.getElementById('hudPoints')); save();
  }
  function spendStars(n) { if (s.stars < n) return false; s.stars -= n; save(); return true; }
  function spendPoints(n) { if (s.points < n) return false; s.points -= n; save(); return true; }

  /* ---------- 宠物解锁（严格 A-Z，累计积分达标自动解锁，不扣除） ---------- */
  let unlockQueue = [];
  function unlockCount() {
    let n = 0;
    for (let i = 0; i < 26; i++) { if (s.lifetimePoints >= ECON.unlockAt(i)) n++; else break; }
    return n;
  }
  function checkUnlock() {
    const n = unlockCount();
    while ((s._seenUnlocks || (s._seenUnlocks = s._lastSeen || 0)) < n) {
      s._seenUnlocks++;
      unlockQueue.push(s._seenUnlocks - 1);
    }
  }
  /* 兼容：启动时把已解锁但未庆祝的补进队列（仅一次） */
  function initUnlockQueue() {
    if (s._lastSeen === undefined) s._lastSeen = unlockCount();
    const n = unlockCount();
    for (let i = s._lastSeen; i < n; i++) unlockQueue.push(i);
    s._seenUnlocks = n; s._lastSeen = n;
  }
  function popUnlock() { const v = unlockQueue.shift(); if (unlockQueue.length === 0) { s._lastSeen = unlockCount(); save(); } return v === undefined ? null : v; }
  function peekUnlock() { return unlockQueue.length ? unlockQueue[0] : null; }

  /* ---------- 养成 ---------- */
  function petLevel(idx) { return Math.min(ECON.maxLevel, Math.floor(Number(s.affection[idx] || 0) / ECON.feedGain) + 1); }
  function petAff(idx) {
    const lv = petLevel(idx);
    if (lv >= ECON.maxLevel) return 100;
    return Math.round((Number(s.affection[idx] || 0) % ECON.feedGain) / ECON.feedGain * 100);
  }
  function isUnlocked(idx) { return idx < unlockCount(); }
  function ensureFood(idx) { if (!Array.isArray(s.food[idx])) s.food[idx] = [0, 0, 0]; return s.food[idx]; }
  function addFood(idx, slot, n) { const arr = ensureFood(idx); arr[slot] = Math.min(ECON.foodCap, (arr[slot] || 0) + n); save(); }
  function foodCount(idx, slot) { const arr = ensureFood(idx); return slot !== undefined ? (arr[slot] || 0) : arr.reduce((a, b) => a + (b || 0), 0); }
  function takeFood(idx, slot) { const arr = ensureFood(idx); if (!arr[slot]) return false; arr[slot]--; save(); return true; }
  function addAffection(idx, n) { s.affection[idx] = Number(s.affection[idx] || 0) + n; save(); }
  function skinOwned(idx, id) { return id === 'forest' || !!(s.skinOwned[idx] && s.skinOwned[idx][id]); }
  function buySkin(idx, id) { s.skinOwned[idx] = Object.assign({}, s.skinOwned[idx], { [id]: true }); save(); }
  function equipSkin(idx, id) { s.skinEquipped[idx] = id; save(); }
  function curSkin(idx) { return s.skinEquipped[idx] || 'forest'; }

  /* ---------- 闯关乐园（v4：进度 / 跳阶购买 / 皮肤奖励 / 日奖励上限） ---------- */
  function questTrack(track) {
    if (!s.quest[track]) s.quest[track] = { levels: {}, skip: {} };
    if (!s.quest[track].levels) s.quest[track].levels = {};
    if (!s.quest[track].skip) s.quest[track].skip = {};
    return s.quest[track];
  }
  function questLevel(track, key) {
    const t = questTrack(track);
    if (!t.levels[key]) t.levels[key] = { p: 0, r: 0, streak: 0 };
    if (t.levels[key].bs === undefined) t.levels[key].bs = 0;   // 历史最高星级（1-3，0=未拿过奖），旧档自动补 0
    return t.levels[key];
  }
  /* 一轮结束登记：perfect=完美通关（全对且未用提示）；否则计练习一次并累加连续未完美（防挫败兜底依据）；
     stars=本轮星级（1-3）：仅在发奖时传入并刷新历史最高（bs），日上限触顶不发奖也不升档，保护孩子隔天仍能补差 */
  function questMark(track, key, perfect, stars) {
    const lv = questLevel(track, key);
    if (perfect) { lv.p++; lv.streak = 0; } else { lv.r++; lv.streak++; }
    if (stars) lv.bs = Math.max(lv.bs || 0, stars);
    save();
  }
  /* 积分跳阶解锁：只能买"下一个未解锁的阶"，余额不足返回 false（扣分与解锁同事务） */
  function questSkipBuy(track, stageIdx, cost) {
    if (Number(s.points) < cost) return false;
    s.points -= cost;
    questTrack(track).skip[stageIdx] = true;
    save();
    return true;
  }
  function questSkipped(track, stageIdx) { return !!(s.quest[track] && s.quest[track].skip && s.quest[track].skip[stageIdx]); }
  /* 闯关皮肤奖励：随机授予当前宠物一套「未拥有且从未被闯关授予」的皮肤（全局一次性），自动装备；集齐返回 null（由调用方降级星星补偿） */
  function questGrantSkin(idx) {
    const pool = SKIN_CATALOG.filter(sk => sk[0] !== 'forest' && !skinOwned(idx, sk[0]) && !s.questSkins[sk[0]]);
    if (!pool.length) return null;
    const sk = pool[Math.floor(Math.random() * pool.length)];
    s.questSkins[sk[0]] = idx;
    buySkin(idx, sk[0]);
    equipSkin(idx, sk[0]);
    save();
    return sk[0];
  }
  /* 闯关日奖励上限：达上限仍可玩，但不再发放货币奖励（防刷分，跨天归零） */
  function questDailyOk() {
    if (s.questDaily.date !== todayStr()) s.questDaily = { date: todayStr(), count: 0 };
    return s.questDaily.count < ECON.questDailyCap;
  }
  function questDailyInc() {
    if (s.questDaily.date !== todayStr()) s.questDaily = { date: todayStr(), count: 0 };
    s.questDaily.count++;
    save();
  }

  /* ---------- 课时完成 / 练习打勾 ---------- */
  function isCompleted(key) { return s.completed.includes(key); }
  function markCompleted(key) { if (!s.completed.includes(key)) { s.completed.push(key); s.learned[learnedKey(key)] = (s.learned[learnedKey(key)] || 0) + 1; } }
  function learnedKey(key) { return key.split('-')[0]; }
  function recordPractice(module, index, kind, title, value, score) {
    s.practiceRecords.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), module, index, kind, title, value, score: score || 3, completedAt: new Date().toISOString() });
    if (s.practiceRecords.length > 500) s.practiceRecords = s.practiceRecords.slice(-500);
    /* 永久进度与有界日志分离：练习记录被 500 条裁剪后，完成状态仍以 progress 为准，不回退 */
    const k = keyOf(module, index);
    if (!s.progress[k]) s.progress[k] = {};
    s.progress[k][kind] = true;
    markDaily(k);
  }
  function practiceDone(module, index, kind) {
    const k = keyOf(module, index);
    const p = s.progress[k];
    if (p && (p[kind] || (kind === 'sound' && p.game))) return true;
    /* 兼容旧存档 / 已被裁剪的历史记录：整课首次通关过，则所有环节都视为完成 */
    if (s.completed.includes(k)) return true;
    return s.practiceRecords.some(r => r.module === module && String(r.index) === String(index) && (r.kind === kind || (kind === 'sound' && r.kind === 'game')));
  }
  /* 练习记录展示：同一「课时 x 练习类型」只保留最新一条（旧存档无评分按 3 星），时间倒序 */
  function recordList(module, index) {
    const latest = {};
    s.practiceRecords.forEach(r => {
      const k = r.module + '|' + r.index + '|' + r.kind;
      if (!latest[k] || String(r.completedAt) > String(latest[k].completedAt)) latest[k] = r;
    });
    let list = Object.values(latest);
    if (module !== undefined) list = list.filter(r => r.module === module && String(r.index) === String(index));
    return list.sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));
  }
  const keyOf = (module, index) => module + '-' + index;

  /* ---------- 学习时长 ---------- */
  function tick(sec) { s.seconds += sec; }

  /* ---------- 今日进度（首页卡：今天练过的课时数，封顶模块总数） ---------- */
  function todayStr() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function markDaily(key) {
    if (s.daily.date !== todayStr()) s.daily = { date: todayStr(), keys: [] };
    if (!s.daily.keys.includes(key)) s.daily.keys.push(key);
  }
  function dailyCount() { return s.daily.date === todayStr() ? Math.min(MODULE_TOTAL, s.daily.keys.length) : 0; }

  /* ---------- 统计（家长中心，照 demo renderParent） ---------- */
  function stats() {
    const n = unlockCount();
    let affSum = 0;
    for (let i = 0; i < n; i++) affSum += Number(s.affection[i] || 0);
    return {
      learned: s.learned, minutes: Math.max(s.minutes, Math.floor(s.seconds / 60)),
      petsUnlocked: n, stars: s.stars, points: s.points, lifetime: s.lifetimePoints,
      avgLevel: n ? Math.max(1, Math.round(affSum / n / 20) + 1) : 1,
      foodTotal: Object.values(s.food).reduce((a, v) => a + (Array.isArray(v) ? v.reduce((x, y) => x + (y || 0), 0) : Number(v || 0)), 0),
    };
  }

  /* ---------- 学习报告聚合（只读统计：不发奖、不改状态、不 save） ----------
     六模块课时总数由 pages.js 经参数传入（依赖方向：store.js 不得引用 learn.js 的 LESSONS）；
     闯关轨道元数据来自 data.js questTracks()（低层引用合法）。
     页面只消费返回结果渲染模板，禁止在 pages.js 重复写聚合公式。 */
  function reportData(moduleTotals) {
    const st = stats();
    /* 近 14 天每日完成练习数：practiceRecords 按 completedAt 归一本地日聚合；
       覆盖判定 = 该天不早于最早一条记录（500 条裁剪范围外的天 covered=false，页面如实空位展示） */
    const now = new Date();
    const dayKey = d => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    const days = [];
    const dayMap = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const o = { label: (d.getMonth() + 1) + '/' + d.getDate(), count: 0, covered: false };
      days.push(o); dayMap[dayKey(d)] = o;
    }
    let firstMs = Infinity;
    s.practiceRecords.forEach(r => {
      const d = new Date(r.completedAt);
      const t = d.getTime(); if (t < firstMs) firstMs = t;
      const o = dayMap[dayKey(d)];
      if (o) o.count++;
    });
    if (isFinite(firstMs)) {
      const fd = new Date(firstMs);
      const fMs0 = new Date(fd.getFullYear(), fd.getMonth(), fd.getDate()).getTime();
      for (let i = 0; i < days.length; i++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (13 - i));
        days[i].covered = d.getTime() >= fMs0;
      }
    }
    /* 练习熟练度（按类型）：次数 + 平均星级（1-3，旧记录无分按 3 计） */
    const kinds = {};
    s.practiceRecords.forEach(r => {
      const k = kinds[r.kind] || (kinds[r.kind] = { count: 0, starSum: 0 });
      k.count++; k.starSum += (r.score || 3);
    });
    Object.keys(kinds).forEach(k => {
      kinds[k].avg = Math.round(kinds[k].starSum / kinds[k].count * 10) / 10;
      delete kinds[k].starSum;
    });
    /* 闯关四轨汇总：解锁阶数 / 完美通关 / 练习轮次 / 最高星级（bs）；从未动过的轨 played=false 供空态 */
    const tracks = questTracks().map(t => {
      const q = s.quest[t.key] || { levels: {}, skip: {} };
      const lvls = q.levels || {};
      let perfect = 0, practice = 0, best = 0, doneLevels = 0;
      Object.keys(lvls).forEach(k => {
        const lv = lvls[k];
        perfect += lv.p || 0; practice += lv.r || 0; best = Math.max(best, lv.bs || 0);
        if ((lv.p || 0) >= 1) doneLevels++;
      });
      /* 已解锁阶数：第 1 阶恒解锁；后续阶 = 上一阶全部小关完美或积分购买（与页面 questStageUnlocked 同口径） */
      let unlockedStages = 0;
      for (let si = 0; si < t.stages.length; si++) {
        const ok = si === 0 || !!(q.skip && q.skip[si]) ||
          t.stages[si - 1].levels.every(lv => (lvls[lv.key] || {}).p >= 1);
        if (!ok) break;
        unlockedStages++;
      }
      return {
        key: t.key, name: t.name, em: t.em,
        stages: t.stages.length,
        levels: t.stages.reduce((n, stg) => n + stg.levels.length, 0),
        doneLevels, perfect, practice, bestStars: best, unlockedStages,
        played: doneLevels > 0 || practice > 0 || Object.keys(lvls).length > 0,
      };
    });
    /* 模块进度：learned 计数 + 传入的分母（缺省 0 时页面按空态处理） */
    const modules = {};
    Object.keys(s.learned).forEach(m => {
      modules[m] = { learned: s.learned[m] || 0, total: Number((moduleTotals && moduleTotals[m]) || 0) };
    });
    return {
      overview: { minutes: st.minutes, lifetimePoints: st.lifetime, stars: st.stars, lessons: s.completed.length },
      modules, days, kinds, tracks,
    };
  }

  /* ---------- 存档导出 / 导入 / 重置 ---------- */
  function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
  function importCode(code) {
    try {
      const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (typeof obj !== 'object' || !obj.v || obj.v > 4) return false;
      /* v2 导入兼容：迁移食物结构 */
      if (obj.v === 2) {
        obj.v = 3;
        if (obj.food && typeof obj.food === 'object') {
          for (const k of Object.keys(obj.food)) {
            const old = Number(obj.food[k] || 0);
            obj.food[k] = [old, 0, 0];
          }
        }
      }
      s = Object.assign(defaultState(), obj); save(); return true;
    } catch (e) { return false; }
  }
  function reset() { s = defaultState(); unlockQueue = []; save(); }

  return {
    SAVE_PREFIX,
    get state() { return s; },
    get user() { return user; },
    use, save, addStars, addPoints, spendStars, spendPoints,
    initUnlockQueue, checkUnlock, popUnlock, peekUnlock, unlockCount,
    petLevel, petAff, isUnlocked, addFood, foodCount, takeFood, addAffection,
    skinOwned, buySkin, equipSkin, curSkin,
    questTrack, questLevel, questMark, questSkipBuy, questSkipped, questGrantSkin, questDailyOk, questDailyInc,
    isCompleted, markCompleted, recordPractice, practiceDone, recordList, keyOf,
    tick, stats, dailyCount, reportData, exportCode, importCode, reset,
  };
})();

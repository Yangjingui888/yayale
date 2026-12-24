/* ============ 芽芽乐 · 五页路由（demo 模型：home / learn / pets / detail / parent，练习走底部弹层） ============ */
const Pages = {};

/* 打开底部弹层并自动绑定右上角关闭按钮 */
function openSheet(html, opts) {
  const d = UI.dialog(html, opts);
  const x = d.el.querySelector('[data-x="hide"]');
  if (x) x.onclick = () => { UI.sfx.tap(); d.close(); };
  decoratePasswordInputs(d.el);
  return d;
}

/* 按时段问候 */
function greet() {
  const h = new Date().getHours();
  return h < 12 ? '早上好' : h < 18 ? '下午好' : '晚上好';
}

/* 皮肤图（成品 webp + emoji 兜底 + CSS 视觉皮肤系统） */
function skinVisual(pet, skinId) {
  /* 每套皮肤的独特配饰（保持宠物本体 + 皮肤特色配饰） */
  const skinAccessories = {
    forest: '',
    party: '<span class="skin-hat">🎉</span>',
    chef: '<span class="skin-hat">👨‍🍳</span>',
    pirate: '<span class="skin-hat">‍☠️</span>',
    royal: '<span class="skin-hat"></span>',
    candy: '<span class="skin-hat">🌈</span>',
    hero: '<span class="skin-hat"></span>',
    ocean: '<span class="skin-hat">🐠</span>',
    space: '<span class="skin-hat"></span>',
    dream: '<span class="skin-hat">✨</span>',
  };
  const accessory = skinAccessories[skinId] || '';
  return `<span class="wear-stack" data-skin="${skinId}"><img class="pet-photo" src="${skinImg(pet.L, skinId)}" alt="${pet.name} · ${skinId}" onerror="skinImgFail(this)"><span class="skin-fallback">${pet.em}${accessory}</span></span>`;
}
function skinLabel(id) { const s = SKIN_CATALOG.find(x => x[0] === id); return s ? s[1] : '自然森林'; }

/* qsave 时刷新学习页打勾状态（仅当学习页在屏） */
let learnRefresh = null;
window.addEventListener('qsave', () => {
  const host = document.getElementById('lessonList');
  if (host && host.isConnected && learnRefresh) learnRefresh();
});

/* ---------- ① 首页 ---------- */
Pages.home = (el) => {
  const s = Store.state;
  const n = Store.unlockCount();
  const pi = Math.min(n, 25);
  const nextPet = n < 26 ? PETS[n] : null;
  const need = nextPet ? ECON.unlockAt(n) : 0;
  const gap = nextPet ? Math.max(0, need - s.lifetimePoints) : 0;
  const teaserPet = PETS[pi];
  /* 今日学习进度卡：用「今天练过的课时数」（dailyCount，跨天自动归零），
     不能用 s.completed.length（历史累计通关数，会导致卡片常年显示满格、与今日无关） */
  const done = Store.dailyCount();

  el.innerHTML = `
    <div class="hero">
      <img class="hero-art" src="assets/home/rabbit.webp" width="351" height="296" alt="">
      <div class="hero-copy">
        <h1>${greet()}，<br>小小探险家！</h1>
        <p>今天也来认识一个新朋友吧</p>
        <button class="primary hero-btn" data-go="#/learn/letters">继续学习 <span aria-hidden="true">→</span></button>
      </div>
    </div>

    <div class="section-head"><h2>今天学什么？</h2><button id="rules">奖励规则</button></div>
    <div class="modules">
      <button class="module m-blue" data-go="#/learn/letters"><em>英语</em><b>字母乐园</b><small>听一听 · 读一读</small><img class="module-art" src="assets/home/letters.webp" alt=""></button>
      <button class="module m-cyan" data-go="#/learn/words"><em>英语</em><b>单词乐园</b><small>看图学单词</small><img class="module-art" src="assets/home/words.webp" alt=""></button>
      <button class="module m-lavender" data-go="#/learn/hanzi"><em>汉字</em><b>汉字小课堂</b><small>描一描 · 认一认</small><img class="module-art" src="assets/home/hanzi.webp" alt=""></button>
      <button class="module m-rose" data-go="#/learn/pinyin"><em>拼音</em><b>拼音小火车</b><small>听音来拼读</small><img class="module-art" src="assets/home/pinyin.webp" alt=""></button>
      <button class="module m-green" data-go="#/learn/math"><em>数学</em><b>数学乐园</b><small>数数 · 口算 · 口诀</small><img class="module-art" src="assets/home/math.webp" alt=""></button>
      <button class="module m-orange" data-go="#/learn/chengyu"><em>成语</em><b>成语接龙</b><small>《登鹳雀楼》20 字龙头</small><img class="module-art" src="assets/home/chengyu.webp" alt=""></button>
      <button class="module m-sun" data-go="#/quest"><em>闯关</em><b>闯关乐园</b><small>拼音 · 数学 · 英语 · 古诗</small><span class="module-em">🎡</span></button>
    </div>

    <div class="progress-card">
      <div class="progress-head"><b>今日学习进度</b><span>${done} / ${MODULE_TOTAL} 项</span></div>
      <div class="bar"><i style="width:${done * (100 / MODULE_TOTAL)}%"></i></div>
      <div class="progress-foot"><span>${done >= MODULE_TOTAL ? '今天的学习任务完成啦，明天见！' : '完成一关，收集你的第一颗星星'}</span><span>答题有奖励</span></div>
    </div>

    <div class="pet-teaser">
      <div class="pet-teaser-art">${skinVisual(teaserPet, Store.curSkin(pi))}</div>
      <div class="pet-teaser-main">
        <h3>小伙伴在宠物小屋等你</h3>
        <p>${n >= 26 ? '26 位小伙伴都已到齐！' : `再攒 ${gap} 积分，解锁 ${teaserPet.L} · ${teaserPet.name}`}</p>
      </div>
      <button class="pill-btn" data-go="#/pets">${n}/26 去看看</button>
    </div>`;

  el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { UI.sfx.tap(); location.hash = b.dataset.go; });
  el.querySelector('#rules').onclick = () => {
    UI.sfx.tap();
    openSheet(`
      <div class="sheet-head"><h3>芽芽乐奖励规则</h3><button class="close" data-x="hide">×</button></div>
      <div class="rule">${RULES.map(r => `<div class="rule-row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>
      <p class="study-sub" style="margin-top:10px">学习有奖励 · 只鼓励 · 不惩罚</p>`);
  };
};

/* ---------- ② 学习页（模块四 tab + 筛选 + 课时列表） ---------- */
const LEARN_META = {
  letters: { title: '字母乐园', sub: '跟着小伙伴，一起开口读 · 26 个字母', emoji: '🦊', grad: 'g-blue', steps: '发音认知 → 描红练习 → AI跟读 → 小游戏闯关', filters: ['A-Z', '已学', '待学习'] },
  words:   { title: '单词乐园', sub: '看图识词 · 8 大主题', emoji: '🍎', grad: 'g-pink', steps: '看图认词 → 描红练习 → AI跟读 → 小游戏闯关', filters: null },
  hanzi:   { title: '汉字小课堂', sub: `描一描 · 认一认 · ${HANZI_GROUPS.reduce((sum, group) => sum + group.items.length, 0)} 个常用字`, emoji: '🖌️', grad: 'g-lavender', steps: '字形认知 → 描红练习 → AI跟读 → 小游戏闯关', filters: null },
  pinyin:  { title: '拼音小火车', sub: '听音来拼读 · 声母韵母', emoji: '🚂', grad: 'g-lavender', steps: '拼音认知 → 描红练习 → AI跟读 → 小游戏闯关', filters: null },
  math:    { title: '数学乐园', sub: '数数 · 100 以内加减 · 九九乘法表', emoji: '💯', grad: 'g-rose', steps: '数字认知 → 描一描数字 → 开口认算式 → 口算闯关', filters: null },
  chengyu: { title: '成语接龙', sub: '《登鹳雀楼》20 字龙头 · 每字 12 条成语', emoji: '🐉', grad: 'g-rose', steps: '读整条接龙链 → 描红龙字 → AI跟读成语 → 接龙闯关', filters: null },
};
/* 学习页顶部入口 tab（数学等模块按课时练习集自动回退；字母的「音标」已提升为上方视图切换不入此行；接龙为成语模块专属玩法，不在字母出现） */
const LEARN_TABS = [['trace', '描红'], ['follow', 'AI跟读'], ['sound', '小游戏'], ['chain', '接龙']];
function learnTabsOf(module) {
  return LEARN_TABS.filter(t => t[0] !== 'chain' || module !== 'letters');
}

/* ---------- 音标音频播放（字母乐园「音标」页签专用，页面级小工具） ----------
   真人音素音频优先；加载/播放失败时降级到 TTS 播例词（诚实降级，不静默失败） */
let ipaAudioEl = null;
let ipaQueueSeq = 0;   // 连播队列世代令牌：单点/切页/停播都会作废旧队列
function haltIpaAudio() {   // 只停声，不作废旧队列（供连播内部换曲用）
  if (ipaAudioEl) { try { ipaAudioEl.pause(); } catch (e) {} ipaAudioEl = null; }
}
function stopIpaAudio() {   // 用户主动停止：连播队列一并作废
  ipaQueueSeq++;
  haltIpaAudio();
}
function playIpaAudio(item, cardEl) {
  stopIpaAudio();
  TTS.stop();
  const a = new Audio(ipaAudio(item[1]));
  ipaAudioEl = a;
  const fail = () => {
    if (ipaAudioEl !== a) return;
    ipaAudioEl = null;
    TTS.speak({ text: item[2], lang: 'en-US' });
    UI.toast('音标音频加载失败，改读例词给你听～');
  };
  a.onerror = fail;
  a.play().catch(fail);
  if (cardEl) {
    cardEl.classList.add('playing');
    a.onended = () => { cardEl.classList.remove('playing'); if (ipaAudioEl === a) ipaAudioEl = null; };
  }
  UI.sfx.pop();
}

Pages.learn = (el, module) => {
  if (!LEARN_META[module]) return location.hash = '#/home';
  const meta = LEARN_META[module];
  const isHanzi = module === 'hanzi';
  const filters = isHanzi ? HANZI_GROUPS.map(g => g.name) : meta.filters || ['全部'].concat(
    module === 'words' ? WORD_THEMES.map(t => t.name) :
    module === 'pinyin' ? PINYIN_GROUPS.map(g => g.name) :
    module === 'math' ? MATH_GROUPS.map(g => g.name) :
    CHENGYU_GROUPS.map(g => g.em + ' ' + g.name));
  let fi = 0;
  el.innerHTML = `
    <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
      <div><h1>${meta.title}</h1><small>${meta.sub}</small></div></div>
    <div class="learn-hero ${meta.grad}"><h2>${meta.title}</h2><p>${meta.steps}</p><div class="learn-hero-art">${meta.emoji}</div></div>
    ${module === 'letters' ? `<div class="view-switch" id="viewSwitch">
      <button class="active" data-view="letters">A-Z 字母</button>
      <button data-view="ipa">音标</button>
    </div>` : ''}
    <div class="learn-tabs" id="learnTabs">
      <button class="active" data-tab="learn">学习</button>
      ${learnTabsOf(module).map(t => `<button data-tab="${t[0]}">${t[1]}</button>`).join('')}
    </div>
    <div class="lesson-filter" id="flt"></div>
    ${isHanzi ? `<div class="hanzi-group-nav" role="group" aria-label="汉字分组导航">
      <button class="primary ghost" id="hzPrev">上一组</button>
      <button class="primary ghost" id="hzNext">下一组</button>
    </div>` : ''}
    <div class="lesson-list" id="lessonList"></div>
    <div class="ipa-panel" id="ipaPanel" hidden></div>
    <button class="play-row" id="modPlay"><span>🔊 ${module === 'chengyu' ? '点我听当前课时的成语接龙' : module === 'letters' ? '点我听当前课时发音（音标页连播全体音标）' : '点我听当前模块标准发音'}</span><span class="rp">播放声音</span></button>`;
  el.querySelector('#pgBack').onclick = () => { TTS.stop(); stopIpaAudio(); location.hash = '#/home'; };

  /* 当前课时：第一个未整体完成的行 */
  const list = Learn.LESSONS(module);
  const currentLesson = () => {
    const lessons = isHanzi ? list.filter(rowVisible) : list;
    return lessons.find(x => !lessonDone(module, x.id)) || lessons[0];
  };

  function categoryOf(x) {
    if (module === 'words') return WORD_THEMES[+String(x.id).split('_')[0]].name;
    if (module === 'pinyin') return PINYIN_GROUPS[+String(x.id).split('_')[0]].name;
    if (module === 'chengyu') return CHENGYU_GROUPS[+String(x.id).split('_')[0]].em + ' ' + CHENGYU_GROUPS[+String(x.id).split('_')[0]].name;
    if (module === 'math') {
      const id = String(x.id);
      return MATH_GROUPS[/^num_/.test(id) ? 0 : /^calc_/.test(id) ? 1 : 2].name;
    }
    return '';
  }
  function rowVisible(x) {
    if (isHanzi) return x.id.startsWith(fi + '_');
    if (fi === 0) return true;
    if (module === 'letters') {
      const doneRow = lessonDone(module, x.id);
      return filters[fi] === '已学' ? doneRow : !doneRow;
    }
    return categoryOf(x) === filters[fi];
  }

  const flt = el.querySelector('#flt'), lst = el.querySelector('#lessonList');
  const prevGroup = el.querySelector('#hzPrev'), nextGroup = el.querySelector('#hzNext');
  function selectGroup(index) {
    fi = index;
    UI.sfx.tap();
    flt.querySelector('select').value = fi;
    prevGroup.disabled = fi === 0;
    nextGroup.disabled = fi === filters.length - 1;
    paintList();
  }
  function paintFilter() {
    if (isHanzi) {
      flt.innerHTML = `<label class="hanzi-group-picker" for="hzGroup">字组
        <select id="hzGroup">${filters.map((name, index) => `<option value="${index}">${index + 1} / ${filters.length} · ${name}</option>`).join('')}</select>
      </label>`;
      flt.querySelector('select').onchange = (event) => selectGroup(Number(event.target.value));
      prevGroup.disabled = fi === 0;
      nextGroup.disabled = fi === filters.length - 1;
      return;
    }
    flt.innerHTML = filters.map((n, k) => `<button class="${k === fi ? 'active' : ''}" data-f="${k}">${n}</button>`).join('');
    flt.querySelectorAll('button').forEach(b => b.onclick = () => { fi = +b.dataset.f; UI.sfx.tap(); paintFilter(); paintList(); });
  }
  function paintList() {
    lst.innerHTML = '';
    list.forEach(x => {
      if (!rowVisible(x)) return;
      const done = lessonDone(module, x.id);
      const row = document.createElement('div');
      row.className = 'lesson';
      const icon = module === 'letters' ? x.title.replace('字母 ', '')
        : module === 'pinyin' ? '<span class="dup">' + x.quizLabel + '</span>'
        : module === 'chengyu' ? '<span class="dup">' + x.quizLabel + '</span>'
        : module === 'math' && /^num_/.test(String(x.id)) ? x.quizLabel
        : x.quizVisual;
      const ipaBadge = module === 'letters' && x.ipa ? `<small class="lesson-ipa">/${x.ipa}/</small>` : '';
      const wordChips = (module === 'hanzi' && x.words) ? `<div class="hanzi-words">${x.words.map((w, wi) => `<button class="hw-chip" data-w="${wi}"><span class="hw-py">${w[1]}</span><span class="hw-word">${w[0]}</span></button>`).join('')}</div>` : '';
      row.innerHTML = `
        <div class="lesson-icon${String(icon).length > 4 ? ' wide' : ''}">${icon}</div>
        <div class="lesson-main"><b>${x.title}${ipaBadge}</b><small>${x.sub} · ${done ? '已完成，可无限复习' : '点击开始学习'}</small>${wordChips}</div>
        <button class="lesson-go${done ? ' done' : ''}">${done ? '✓ 再练' : '开始'}</button>`;
      row.querySelector('.lesson-go').onclick = () => { UI.sfx.pop(); Learn.openStudy(module, x.id); };
      if (module === 'hanzi' && x.words) row.querySelectorAll('.hw-chip').forEach(c => c.onclick = (e) => { e.stopPropagation(); UI.sfx.tap(); const w = x.words[+c.dataset.w]; TTS.speak([{ text: w[0], lang: 'zh-CN' }]); });
      lst.appendChild(row);
    });
    if (!lst.children.length) lst.innerHTML = '<p class="study-sub" style="text-align:center;padding:18px">这一类全都练过啦，真棒！换个分类看看吧</p>';
  }
  learnRefresh = () => { paintList(); };
  if (isHanzi) {
    prevGroup.onclick = () => selectGroup(fi - 1);
    nextGroup.onclick = () => selectGroup(fi + 1);
  }

  /* ---------- 音标页签（仅字母模块）：分类筛选 + 48 音素卡片网格 ---------- */
  const ipaPanel = el.querySelector('#ipaPanel');
  let ipaFi = 0;
  const ipaFilters = ['全部'].concat(IPA_GROUPS.map(g => g.name));
  function ipaItems() {
    return ipaFi === 0 ? IPA_GROUPS.flatMap(g => g.items) : IPA_GROUPS[ipaFi - 1].items;
  }
  function paintIpa() {
    ipaPanel.innerHTML = `
      <div class="lesson-filter ipa-flt" id="ipaFlt">${ipaFilters.map((n, k) => `<button class="${k === ipaFi ? 'active' : ''}" data-f="${k}">${n}</button>`).join('')}</div>
      <div class="ipa-grid">${ipaItems().map((it, k) => `
        <div class="ipa-card" data-k="${k}" role="button" tabindex="0">
          <b class="ipa-sym">/${it[0]}/</b>
          <span class="ipa-tag">${ipaFi === 0 ? (IPA_GROUPS.find(g => g.items.includes(it)) || {}).name || '' : IPA_GROUPS[ipaFi - 1].name}</span>
          <button class="ipa-word">${it[2]} · ${it[3]}</button>
        </div>`).join('')}</div>
      <p class="study-sub ipa-tip">点卡片听音标标准读音 · 点下方词语听例词</p>`;
    ipaPanel.querySelectorAll('#ipaFlt button').forEach(b => b.onclick = () => { ipaFi = +b.dataset.f; UI.sfx.tap(); paintIpa(); });
    ipaPanel.querySelectorAll('.ipa-card').forEach((c, k) => {
      const it = ipaItems()[k];
      c.onclick = () => playIpaAudio(it, c);
      c.querySelector('.ipa-word').onclick = (e) => { e.stopPropagation(); stopIpaAudio(); TTS.stop(); UI.sfx.tap(); TTS.speak([{ text: it[2], lang: 'en-US' }, { text: it[3], lang: 'zh-CN' }]); };
    });
  }
  function showIpa(on) {
    ipaPanel.hidden = !on;
    /* 音标视图与学习页签行互斥：回到字母视图时才恢复练习页签/筛选/列表 */
    el.querySelector('#learnTabs').hidden = on;
    el.querySelector('#flt').hidden = on;
    el.querySelector('#lessonList').hidden = on;
    if (!on) { stopIpaAudio(); return; }
    paintIpa();
  }

  /* 字母模块专属视图切换：A-Z 字母（列表+练习）与音标（48 音素面板）互斥展示 */
  const viewSwitch = el.querySelector('#viewSwitch');
  if (viewSwitch) viewSwitch.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (b.classList.contains('active')) return;
    UI.sfx.tap();
    viewSwitch.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    showIpa(b.dataset.view === 'ipa');
  });

  /* 练习 tab：非「学习」直接打开当前课时对应练习（该课时没有此练习则回退到第一个） */
  el.querySelectorAll('#learnTabs button').forEach(b => b.onclick = () => {
    UI.sfx.tap();
    el.querySelectorAll('#learnTabs button').forEach(x => x.classList.toggle('active', x === b));
    if (viewSwitch) viewSwitch.querySelector('[data-view="letters"]').classList.add('active');
    showIpa(false);
    if (b.dataset.tab === 'learn') return;
    const x = currentLesson();
    const want = b.dataset.tab === 'game' ? 'sound' : b.dataset.tab;
    const kinds = Learn.practicesOf(module, x.id).map(p => p.kind);
    if (want === 'chain' && !kinds.includes('chain')) { UI.toast('接龙闯关在「成语接龙」模块里哦'); el.querySelectorAll('#learnTabs button').forEach(y => y.classList.toggle('active', y.dataset.tab === 'learn')); return; }
    Learn.openStudy(module, x.id);
    Learn.startPractice(kinds.includes(want) ? want : kinds[0]);
  });

  el.querySelector('#modPlay').onclick = () => {
    if (!ipaPanel.hidden) {
      /* 音标页：连播当前筛选分类的全体音素（真人音频队列，失败项降级 TTS 例词） */
      UI.sfx.pop();
      const items = ipaItems();
      let i = 0;
      const mySeq = ++ipaQueueSeq;
      const playNext = () => {
        if (mySeq !== ipaQueueSeq || i >= items.length || ipaPanel.hidden) return;
        const it = items[i++];
        haltIpaAudio(); TTS.stop();
        const a = new Audio(ipaAudio(it[1]));
        ipaAudioEl = a;
        a.onended = () => { if (ipaAudioEl === a) ipaAudioEl = null; setTimeout(playNext, 250); };
        a.onerror = () => { ipaAudioEl = null; TTS.speak({ text: it[2], lang: 'en-US' }).then(() => setTimeout(playNext, 250)); };
        a.play().catch(a.onerror);
      };
      playNext();
      UI.toast(`开始连播「${ipaFilters[ipaFi]}」共 ${items.length} 个音标`);
      return;
    }
    UI.sfx.pop(); TTS.speak(currentLesson().play);
  };
  paintFilter(); paintList();
};

/* ---------- ③ 宠物小屋 ---------- */
Pages.pets = (el) => {
  const s = Store.state;
  const n = Store.unlockCount();
  const next = n < 26 ? PETS[n] : null;
  const need = next ? ECON.unlockAt(n) : 0;
  el.innerHTML = `
    <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
      <div><h1>宠物小屋</h1><small>收集 26 位字母小伙伴 · 点未解锁的朋友可预览新衣服</small></div></div>
    <div class="pets-wrap">
      <div class="pet-banner"><div><h2>我的小伙伴</h2><p>累计积分，按 A-Z 顺序解锁 · 积分不清零</p></div><div class="pet-banner-art">🏡</div></div>
      <div class="pet-progress">${next
        ? `<strong>${s.lifetimePoints} / ${need} 积分</strong> · 再学习一点，就能解锁 ${next.L} · ${next.name}<div class="bar"><i style="width:${Math.min(100, s.lifetimePoints / need * 100)}%"></i></div>`
        : '<strong>26 / 26</strong> · 所有字母小伙伴都到齐啦！'}</div>
      <div class="pet-grid">
        ${PETS.map((p, i) => {
          const unlocked = i < n, prev = i === 0 || i - 1 < n;
          const skin = Store.curSkin(i);
          const caption = unlocked ? `好感 Lv${Store.petLevel(i)} · ${skinLabel(skin)}`
            : prev ? `${s.lifetimePoints} / ${ECON.unlockAt(i)} 积分` : '请先解锁上一只宠物';
          return `<button class="pet ${unlocked ? '' : 'locked'}" data-i="${i}">
            <span class="lock">${unlocked ? '' : '🔒'}</span>
            <span class="pet-art">${skinVisual(p, skin)}</span>
            <b>${p.L} · ${p.name}</b><small>${caption}</small></button>`;
        }).join('')}
      </div>
    </div>`;
  el.querySelector('#pgBack').onclick = () => { TTS.stop(); location.hash = '#/home'; };
  el.querySelectorAll('.pet').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    /* 未解锁也可进入预览模式：看皮肤激起学习欲望（只读，不可购买/穿戴） */
    UI.sfx.tap(); location.hash = `#/pet/${i}`;
  });
  setTimeout(() => UI.checkUnlockCelebration(), 400);
};

/* ---------- ④ 宠物详情页（购粮 / 投喂 / 换装一站式） ---------- */
Pages.pet = (el, arg) => {
  const idx = +arg;
  const p = PETS[idx];
  const locked = !Store.isUnlocked(idx);   // 未解锁 = 只读预览模式（看皮肤、看进度，不可购买/穿戴/投喂）
  const draw = () => {
    if (locked) return drawPreview();
    const lv = Store.petLevel(idx), aff = Number(Store.state.affection[idx] || 0);
    const skin = Store.curSkin(idx);
    const lvMax = lv >= ECON.maxLevel;
    const heartPct = lvMax ? 100 : (aff % ECON.feedGain) / ECON.feedGain * 100;
    el.innerHTML = `
      <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
        <div><h1 class="pet-title">${p.L} · ${p.en} ${p.name}</h1><small>一站式养成小天地</small></div></div>
      <div class="detail-hero">
        <div class="big-pet" id="petStage">${skinVisual(p, skin)}</div>
        <h2 id="petName">${p.L} · ${p.en} ${p.name} <button class="play-word" id="sayEn">🔊</button></h2>
        <p>专属食物：${p.food.map(f => f[2]).join(' ')}</p>
        <div class="heart-bar"><span>好感度 Lv${lv}　${'♥'.repeat(lv)}${'♡'.repeat(ECON.maxLevel - lv)}</span>
          <div class="bar"><i class="heart-fill" style="width:${heartPct}%"></i></div></div>
      </div>
      <div class="detail-card">
        ${p.food.map((f, fi) => `
        <div class="food-line">
          <div class="food-icon">${f[2]}</div>
          <div><b>${f[0]} · ${f[1]}</b><small>只给 ${p.name} 的专属食物</small></div>
          <div class="food-count"><span>${Store.foodCount(idx, fi)}</span><small> / ${ECON.foodCap}</small></div>
        </div>`).join('')}
      </div>
      <div class="detail-actions">
        <button id="actBuy">🛒 去商店购粮</button>
        <button id="actFeed">🍬 投喂宠物</button>
        <button id="actDress">✨ 换装</button>
      </div>
      <div class="detail-card">
        <div class="section-head flush"><h2>我的皮肤</h2>
          <span id="skinBalance">⭐ ${Store.state.stars} · 10 套主题（5原色+5彩色）</span></div>
        <div class="skins" id="skinList">
          ${SKIN_CATALOG.map(s => {
            const owned = Store.skinOwned(idx, s[0]), active = skin === s[0];
            return `<button class="skin ${active ? 'active ' : ''}${owned ? '' : 'locked'}" data-skin="${s[0]}">
              <span class="skin-preview">${skinVisual(p, s[0])}</span>
              <small>${s[1]} · ${s[4]}</small>
              <em>${owned ? (active ? '使用中' : '已拥有') : s[3] + '⭐'}</em></button>`;
          }).join('')}
        </div>
      </div>`;
    el.querySelector('#pgBack').onclick = () => { TTS.stop(); location.hash = '#/pets'; };
    el.querySelector('#sayEn').onclick = () => TTS.speak([{ text: p.en, lang: 'en-US' }, { text: p.name, lang: 'zh-CN' }]);
    el.querySelector('#actBuy').onclick = shopModal;
    el.querySelector('#actFeed').onclick = feed;
    el.querySelector('#actDress').onclick = dressModal;
    el.querySelectorAll('#skinList .skin').forEach(b => b.onclick = () => tapSkin(b.dataset.skin));

    /* ---- 投喂：抛物线飞入 + 好感升级（demo 外观 + PRD 数值） ---- */
    function feed() {
      /* 找到第一个有库存的食物槽位 */
      let slot = -1;
      for (let i = 0; i < p.food.length; i++) {
        if (Store.foodCount(idx, i) > 0) { slot = i; break; }
      }
      if (slot < 0 || !Store.takeFood(idx, slot)) {
        UI.sfx.wrong();
        UI.toast('没有口粮啦，先去商店购粮吧～');
        TTS.speak({ text: '没有食物了，先去商店购买食物吧', lang: 'zh-CN' });
        return;
      }
      UI.sfx.feed();
      const stage = el.querySelector('#petStage');
      const fly = document.createElement('span');
      fly.textContent = p.food[slot][2];
      fly.style.cssText = 'position:absolute;font-size:40px;left:50%;bottom:6px;z-index:5;transition:all .7s cubic-bezier(.5,-.4,.9,.6)';
      stage.appendChild(fly);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        fly.style.bottom = '55%'; fly.style.transform = 'scale(.4) rotate(360deg)'; fly.style.opacity = '.9';
      }));
      setTimeout(() => {
        fly.remove();
        const petEl = stage.querySelector('.wear-stack');
        if (petEl) { petEl.style.transition = 'transform .25s'; petEl.style.transform = 'scale(1.25) rotate(8deg)'; setTimeout(() => { petEl.style.transform = ''; }, 300); }
        const prevLv = Store.petLevel(idx);
        Store.addAffection(idx, ECON.feedGain);
        UI.burst(60);
        if (Store.petLevel(idx) > prevLv) {
          UI.sfx.levelup(); UI.burst(160);
          TTS.speak({ text: `${p.name}更喜欢你了！`, lang: 'zh-CN' });
          UI.toast(`${p.name} 好感度升到 Lv${Store.petLevel(idx)} 啦！💕`);
        } else {
          UI.toast(`${p.name}吃得津津有味～`);
        }
        draw();
      }, 700);
    }

    /* ---- 购粮弹层（3 种食物可选，10 积分/份，扣余额） ---- */
    function shopModal() {
      const d = openSheet(`
        <div class="sheet-head"><h3>🛒 ${p.name}的专属粮仓</h3><button class="close" data-x="hide">×</button></div>
        <p class="study-sub"><b>${p.name}</b> 爱吃这些食物哦</p>
        ${p.food.map((f, fi) => {
          const cnt = Store.foodCount(idx, fi);
          const atCap = cnt >= ECON.foodCap;
          return `
        <div class="sheet-item">
          <span class="food-big">${f[2]}</span>
          <div class="sheet-item-main"><b>${f[0]} · ${f[1]}</b><small>现有 ${cnt} 个（上限 ${ECON.foodCap}）</small></div>
          <button class="buy" data-slot="${fi}">${atCap ? '已满' : `🟡${ECON.foodPrice}<br>购买`}</button>
        </div>`;
        }).join('')}
        <p class="study-sub" style="margin-top:12px">可用积分：<b class="t-points">🟡${Store.state.points}</b>（购买只扣积分，不影响累计解锁进度）`);
      d.el.querySelectorAll('.buy').forEach(btn => {
        btn.onclick = () => {
          const fi = Number(btn.dataset.slot);
          if (Store.foodCount(idx, fi) >= ECON.foodCap) return;
          if (!Store.spendPoints(ECON.foodPrice)) {
            UI.toast('积分还不够，去学习攒一攒吧～');
            TTS.speak({ text: '积分不够啦，去学习可以攒积分哦', lang: 'zh-CN' });
            UI.sfx.wrong(); return;
          }
          Store.addFood(idx, fi, 1);
          UI.sfx.star(); UI.toast('购买成功！');
          draw(); shopModal();   // 刷新弹层内库存/积分数字
        };
      });
    }

    /* ---- 换装弹层（demo openDress 结构） ---- */
    function dressModal() {
      const d = openSheet(`
        <div class="sheet-head"><h3>给 ${p.name} 换装</h3><button class="close" data-x="hide">×</button></div>
        <p class="study-sub" style="margin:10px 0 4px">每只动物专属 10 套成品图：5 套原色、5 套彩色 · 当前 ⭐ ${Store.state.stars}</p>
        <div class="dress-grid">
          ${SKIN_CATALOG.map(s => {
            const owned = Store.skinOwned(idx, s[0]), active = Store.curSkin(idx) === s[0];
            return `<button class="dress-card ${active ? 'active ' : ''}${owned ? '' : 'locked'}" data-skin="${s[0]}">
              <span class="dress-preview">${skinVisual(p, s[0])}</span>
              <b>${s[1]}</b><small>${s[4]} · ${owned ? (active ? '正在穿着' : '点击切换') : s[3] + ' ⭐ 解锁'}</small></button>`;
          }).join('')}
        </div>`);
      d.el.querySelectorAll('.dress-card').forEach(b => b.onclick = () => { d.close(); tapSkin(b.dataset.skin); });
    }

    /* ---- 星星购皮肤 / 穿戴 ---- */
    function tapSkin(skinId) {
      const cat = SKIN_CATALOG.find(x => x[0] === skinId);
      if (!cat) return;
      if (!Store.skinOwned(idx, skinId)) {
        if (Store.state.stars < cat[3]) {
          UI.sfx.wrong();
          UI.toast('星星还不够，完成学习就能解锁这套皮肤');
          return;
        }
        Store.spendStars(cat[3]);
        Store.buySkin(idx, skinId);
        Store.equipSkin(idx, skinId);
        UI.burst(120); UI.sfx.star();
        TTS.speak({ text: `哇！${cat[1]}！${p.name}变得更漂亮了！`, lang: 'zh-CN' });
        UI.toast('已解锁并穿上 ' + cat[1]);
        draw(); return;
      }
      if (Store.curSkin(idx) === skinId) return;
      Store.equipSkin(idx, skinId);
      UI.sfx.pop();
      UI.toast(skinId === 'forest' ? '已换回自然森林套装' : '已穿上 ' + cat[1]);
      draw();
    }
  };

  /* ---- 未解锁预览模式：彩色皮肤橱窗 + 解锁进度 + 学习引导（只读） ---- */
  function drawPreview() {
    const skin = Store.curSkin(idx);
    const pts = Store.state.lifetimePoints, need = ECON.unlockAt(idx);
    const prevOk = idx === 0 || Store.isUnlocked(idx - 1);
    const progress = prevOk
      ? `<strong>${pts} / ${need} 积分</strong> · 再攒 ${Math.max(0, need - pts)} 积分就能解锁 ${p.name}<div class="bar"><i style="width:${Math.min(100, pts / need * 100)}%"></i></div>`
      : `<strong>先解锁 ${PETS[idx - 1].L} · ${PETS[idx - 1].name}</strong> · 再攒积分迎接 ${p.name}`;
    el.innerHTML = `
      <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
        <div><h1 class="pet-title">${p.L} · ${p.en} ${p.name}</h1><small>还未解锁 · 新衣服预览</small></div></div>
      <div class="detail-hero">
        <div class="big-pet" id="petStage">${skinVisual(p, skin)}</div>
        <h2 id="petName">${p.L} · ${p.en} ${p.name} <button class="play-word" id="sayEn">🔊</button></h2>
        <p>专属食物：${p.food.map(f => f[2]).join(' ')}</p>
        <div class="pet-progress">${progress}</div>
      </div>
      <div class="detail-actions single">
        <button class="a-buy" id="actStudy">🟡 去学习攒积分 · 解锁 ${p.name}</button>
      </div>
      <div class="detail-card">
        <div class="section-head flush"><h2>皮肤橱窗预览</h2>
          <span>10 套主题 · 解锁后可装扮</span></div>
        <div class="skins" id="skinList">
          ${SKIN_CATALOG.map(s => `
            <button class="skin" data-skin="${s[0]}">
              <span class="skin-preview">${skinVisual(p, s[0])}</span>
              <small>${s[1]} · ${s[4]}</small>
              <em>${s[3]}⭐</em></button>`).join('')}
        </div>
        <p class="study-sub t-center" style="margin-top:10px">点任意一套看大图 · 解锁 ${p.name} 并攒够 ⭐ 就能给它穿上</p>
      </div>`;
    el.querySelector('#pgBack').onclick = () => { TTS.stop(); location.hash = '#/pets'; };
    el.querySelector('#sayEn').onclick = () => TTS.speak([{ text: p.en, lang: 'en-US' }, { text: p.name, lang: 'zh-CN' }]);
    el.querySelector('#actStudy').onclick = () => { UI.sfx.tap(); location.hash = '#/home'; };
    el.querySelectorAll('#skinList .skin').forEach(b => b.onclick = () => { UI.sfx.tap(); previewSkin(b.dataset.skin); });
  }

  /* ---- 预览大图弹层（只读：无购买按钮，只有学习引导） ---- */
  function previewSkin(skinId) {
    const cat = SKIN_CATALOG.find(x => x[0] === skinId);
    if (!cat) return;
    const d = openSheet(`
      <div class="sheet-head"><h3>${cat[1]} · ${cat[4]}</h3><button class="close" data-x="hide">×</button></div>
      <div class="skin-big">${skinVisual(p, skinId)}</div>
      <p class="study-sub t-center" style="margin-top:10px"><b>${p.name}</b> 的 ${cat[1]} 套装 · ${cat[3]}⭐</p>
      <p class="study-sub t-center" style="margin-top:6px">解锁 ${p.name} 并攒够星星，就能给它穿上这套衣服～</p>
      <div class="detail-actions single"><button class="a-buy" id="pvStudy">🟡 去学习攒积分</button></div>`);
    d.el.querySelector('#pvStudy').onclick = () => { d.close(); UI.sfx.tap(); location.hash = '#/home'; };
  }

  draw();
  if (locked) TTS.speak({ text: `${p.name}还没解锁，先看看它的新衣服吧！`, lang: 'zh-CN' });
};

/* ---------- ⑤ 家长中心（demo 三卡 + 存档备份 + 家长门） ---------- */
Pages.parent = (el, arg, done) => {
  /* 简易家长门：防止孩子自行修改管控 */
  const gate = sessionStorage.getItem('parentOK');
  if (!gate) {
    const a = 7 + Math.random() * 9 | 0, b = 6 + Math.random() * 8 | 0;
    el.innerHTML = `
      <div class="gate">
        <div class="emoji">🔒</div>
        <h2>家长请验证</h2>
        <p>请输入答案，进入家长中心</p>
        <div class="q">${a} + ${b} = ?</div>
        <input id="ans" inputmode="numeric" autocomplete="off" />
        <div class="flow-btns" style="margin:14px 0 0"><button class="primary" id="ok">确认</button></div>
      </div>`;
    const chk = () => {
      if (+el.querySelector('#ans').value === a + b) { sessionStorage.setItem('parentOK', '1'); Pages.parent(el, arg, done); }
      else UI.toast('答案不对哦，再算一算');
    };
    el.querySelector('#ok').onclick = chk;
    el.querySelector('#ans').onkeydown = e => { if (e.key === 'Enter') chk(); };
    return;
  }
  const s = Store.state, st = Store.stats();
  const fmtMin = Math.max(s.minutes, Math.floor(s.seconds / 60));
  el.innerHTML = `
    <div class="parent-top"><span class="brand-chip">🌱 芽芽乐</span><h1>家长中心</h1></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">📊</span><h3>本周学习小报告</h3></div>
      <div class="stats">
        <div class="stat"><span class="stat-ico stx ico-lavender">ABC</span><div class="stat-main"><span>已学字母</span><b>${st.learned.letters}</b></div></div>
        <div class="stat"><span class="stat-ico ico-sun">词</span><div class="stat-main"><span>已学单词</span><b>${st.learned.words}</b></div></div>
        <div class="stat"><span class="stat-ico ico-pink">字</span><div class="stat-main"><span>已学汉字</span><b>${st.learned.hanzi}</b></div></div>
        <div class="stat"><span class="stat-ico ico-blue">拼</span><div class="stat-main"><span>已学拼音</span><b>${st.learned.pinyin}</b></div></div>
        <div class="stat"><span class="stat-ico ico-sun">➗</span><div class="stat-main"><span>已学数学</span><b>${st.learned.math || 0}</b></div></div>
        <div class="stat"><span class="stat-ico ico-lavender">🔗</span><div class="stat-main"><span>已学接龙</span><b>${st.learned.chengyu || 0}</b></div></div>
        <div class="stat wide"><span class="stat-ico ico-blue">🕐</span><div class="stat-main"><span>总学习时长</span><b>${fmtMin}min</b></div></div>
      </div>
      <button class="primary rp-more" id="goReport">查看完整学习报告 →</button></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">🐾</span><h3>宠物养成数据</h3></div>
      <div class="stats">
        <div class="stat"><span class="stat-ico ico-lavender">🐾</span><div class="stat-main"><span>已解锁宠物</span><b>${st.petsUnlocked} / 26</b></div></div>
        <div class="stat"><span class="stat-ico ico-sun">⭐</span><div class="stat-main"><span>星星余额</span><b>${st.stars} ⭐</b></div></div>
        <div class="stat"><span class="stat-ico ico-sun">🏅</span><div class="stat-main"><span>累计积分</span><b>${st.lifetime}</b></div></div>
        <div class="stat"><span class="stat-ico ico-pink">❤️</span><div class="stat-main"><span>平均好感等级</span><b>Lv.${st.avgLevel}</b></div></div>
        <div class="stat wide"><span class="stat-ico ico-sun">🍚</span><div class="stat-main"><span>食物库存总量</span><b>${st.foodTotal}</b></div></div>
      </div></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">⚙️</span><h3>使用设置</h3></div>
      <div class="setting"><span class="s-ico ico-blue">⏰</span><div><b>每日学习时长</b><small id="timerHint">本次学习 ${s.timer} 分钟后温柔提醒休息</small></div></div>
      <div class="seg" id="timerBtns">${[5, 10, 15].map(m => `<button class="timer-btn ${s.timer === m ? 'active' : ''}" data-min="${m}">${m}分钟</button>`).join('')}</div>
      <div class="setting"><span class="s-ico ico-lavender">🎬</span><div><b>动画效果</b><small>低配设备可以关闭</small></div>
        <button class="switch ${s.motion ? 'on' : ''}" id="motionSwitch" aria-label="动画效果开关"><i></i></button></div>
      <div class="setting"><span class="s-ico ico-green">🛡️</span><div><b>纯净模式</b><small>无广告 · 无外部跳转 · 正向鼓励</small></div>
        <button class="switch ${s.clean ? 'on' : ''}" id="cleanSwitch" aria-label="纯净模式开关"><i></i></button></div>
      <div class="t-center" style="margin-top:14px"><button class="btn-outline" id="rstBtn">重置本机体验数据</button></div>
    </div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">☁️</span><h3>存档备份（换设备时迁移）</h3></div>
      <p class="t-hint" style="margin-bottom:10px">导出存档码保存到安全的地方，在新设备粘贴即可恢复。</p>
      <div class="data-btns">
        <button class="data-btn d-export" id="exp"><span class="db-em">📤</span>导出存档码</button>
        <button class="data-btn d-import" id="imp"><span class="db-em">📥</span>导入存档码</button>
      </div>
    </div>`;

  el.querySelector('#goReport').onclick = () => { UI.sfx.tap(); location.hash = '#/report'; };
  el.querySelectorAll('#timerBtns .timer-btn').forEach(b => b.onclick = () => {
    Store.state.timer = +b.dataset.min; Store.save();
    if (window.sessionSecReset) window.sessionSecReset();
    UI.toast(`已设置为 ${b.dataset.min} 分钟，今天会温柔提醒休息`);
    Pages.parent(el, arg, done);
  });
  el.querySelector('#motionSwitch').onclick = () => {
    Store.state.motion = !Store.state.motion; Store.save();
    applyMotion();
    UI.toast(Store.state.motion ? '动画效果已开启' : '动画效果已关闭');
    Pages.parent(el, arg, done);
  };
  el.querySelector('#cleanSwitch').onclick = () => {
    Store.state.clean = !Store.state.clean; Store.save();
    UI.toast(Store.state.clean ? '纯净模式已开启' : '纯净模式已关闭');
    Pages.parent(el, arg, done);
  };
  el.querySelector('#rstBtn').onclick = () => {
    const d = openSheet(`<div class="sheet-head"><h3>⚠️ 确认重置？</h3><button class="close" data-x="hide">×</button></div>
      <p class="study-sub">将清空所有学习进度、星星、积分和宠物养成数据，无法恢复</p>
      <div class="btns"><button class="primary ghost" data-x="no">取消</button>
        <button class="primary btn-danger" data-x="yes">确认重置</button></div>`);
    d.el.querySelector('[data-x="no"]').onclick = () => d.close();
    d.el.querySelector('[data-x="yes"]').onclick = () => { Store.reset(); d.close(); UI.toast('已重置'); setTimeout(() => location.hash = '#/home', 500); };
  };
  el.querySelector('#exp').onclick = () => {
    const code = Store.exportCode();
    const d = openSheet(`<div class="sheet-head"><h3>📤 存档码</h3><button class="close" data-x="hide">×</button></div>
      <p class="study-sub">长按复制，妥善保管</p>
      <textarea class="export-ta" readonly id="ta">${code}</textarea>
      <div class="btns"><button class="primary" data-x="copy">📋 复制</button></div>`);
    d.el.querySelector('[data-x="copy"]').onclick = () => { navigator.clipboard.writeText(code).then(() => UI.toast('已复制 ✅')); };
  };
  el.querySelector('#imp').onclick = () => {
    const d = openSheet(`<div class="sheet-head"><h3>📥 导入存档</h3><button class="close" data-x="hide">×</button></div>
      <p class="study-sub">粘贴之前导出的存档码</p>
      <textarea class="export-ta" id="ta"></textarea>
      <div class="btns"><button class="primary" data-x="do">恢复</button></div>`);
    d.el.querySelector('[data-x="do"]').onclick = () => {
      if (Store.importCode(d.el.querySelector('#ta').value)) { d.close(); UI.toast('恢复成功 🎉'); location.hash = '#/home'; }
      else UI.toast('存档码不正确哦');
    };
  };
};

/* ---------- ⑧ 学习报告（家长端只读统计：沿用家长门 · 不发奖 · 无弹层） ----------
   聚合公式全部在 Store.reportData()（需求-学习报告.md §七）；本页只渲染结果。
   模块课时分母由本页经 Learn.LESSONS 现算后传入（依赖方向：store.js 不得引用 learn.js）。 */
Pages.report = (el) => {
  if (!sessionStorage.getItem('parentOK')) { location.hash = '#/parent'; return; }   // 家长门：未验证先去家长中心
  const MODULE_KEYS = ['letters', 'words', 'hanzi', 'pinyin', 'math', 'chengyu'];
  const totals = {};
  MODULE_KEYS.forEach(m => { totals[m] = Learn.LESSONS(m).length; });
  const rpt = Store.reportData(totals);
  const ov = rpt.overview;
  /* 熟练度按类型：有记录才展示，按完成次数降序排列（只陈述事实，不做排名批评） */
  const kinds = PRACTICE_DEFS
    .map(p => Object.assign({}, p, rpt.kinds[p.kind] || { count: 0 }))
    .filter(k => k.count > 0)
    .sort((a, b) => b.count - a.count);
  const maxDay = Math.max(1, Math.max.apply(null, rpt.days.map(d => d.count)));
  const hasMiss = rpt.days.some(d => !d.covered);
  const noData = rpt.days.every(d => !d.covered);
  const recent = Store.recordList().slice(0, 20);
  /* 闯关轨道行的浅色底沿用轨道渐变类（g-*），低层 data.js 合法引用 */
  const gradOf = {};
  questTracks().forEach(t => { gradOf[t.key] = t.grad; });

  el.innerHTML = `
    <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
      <div><h1>学习报告</h1><small>${Store.user || ''} · 数据仅保存在本机 · 只看成长，不打扰孩子</small></div></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">📈</span><h3>学习总览（累计）</h3></div>
      <div class="ov-tiles">
        <div class="ov-tile t-blue"><span class="ov-ico">⏱️</span><b>${ov.minutes}min</b><span>总学习时长</span></div>
        <div class="ov-tile t-lav"><span class="ov-ico">🚩</span><b>${ov.lessons}</b><span>已完成课时</span></div>
        <div class="ov-tile t-pink"><span class="ov-ico">🪙</span><b>${ov.lifetimePoints}</b><span>累计积分</span></div>
        <div class="ov-tile t-sun"><span class="ov-ico">⭐</span><b>${ov.stars}</b><span>星星余额</span></div>
      </div></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">📚</span><h3>模块进度</h3></div>
      <div class="rp-mods">${MODULE_KEYS.map(m => {
        const md = rpt.modules[m] || { learned: 0, total: totals[m] };
        const pct = md.total ? Math.min(100, Math.round(md.learned / md.total * 100)) : 0;
        return `<div class="rp-mod"><span class="rp-mod-name">${LEARN_META[m].emoji} ${LEARN_META[m].title}</span>
          <span class="bar rp-bar"><i style="width:${pct}%"></i></span>
          <small class="rp-mod-n">${md.learned} / ${md.total}${md.total ? '' : ' · 待开放'}</small></div>`;
      }).join('')}</div></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">🗓️</span><h3>近 14 天活跃</h3></div>
      <div class="rp-days">${rpt.days.map(d => `
        <div class="rp-day"><span class="rp-day-col ${d.covered ? '' : 'miss'}" style="height:${d.count ? Math.max(6, Math.round(d.count / maxDay * 72)) : 4}px"></span><small>${d.label}</small></div>`).join('')}</div>
      <p class="t-hint">${noData ? '还没有练习记录，从今天开始积累吧～' : '按每天完成的练习次数统计' + (hasMiss ? ' · 更早的天数超出记录保存范围，如实留空' : '')}</p></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">⭐</span><h3>练习熟练度</h3></div>
      ${kinds.length ? `<div class="rp-kind-list">${kinds.map(k => `
        <div class="rp-kind"><b>${k.icon} ${k.label}</b><small>练过 ${k.count} 次 · 平均 ${k.avg} 星</small></div>`).join('')}</div>`
      : '<p class="t-hint">还没做过练习，去学习乐园逛逛吧～</p>'}</div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">🎡</span><h3>闯关乐园</h3></div>
      <div class="rp-quest">${rpt.tracks.map(t => `
        <div class="rp-track-row ${gradOf[t.key] || 'g-lavender'}">
          <span class="rt-ico">${t.em}</span>
          <div class="rt-main"><b>${t.name}</b><small>${t.played
            ? `已解锁 ${t.unlockedStages} / ${t.stages} 阶 · 完美通关 ${t.perfect} 次${t.bestStars ? ' · 最高 ' + t.bestStars + ' 星' : ''}`
            : '还没闯过关，去闯关乐园看看吧～'}</small></div>
          <button class="rt-go" data-go="#/questtrack/${t.key}" aria-label="进入${t.name}">›</button>
        </div>`).join('')}</div></div>

    <div class="parent-card"><div class="card-head"><span class="card-ico">🕒</span><h3>最近练习</h3></div>
      ${recent.length ? recent.map(recRowHtml).join('')
      : '<p class="t-hint">还没有练习记录，完成一次练习就会出现在这里～</p>'}</div>

    <p class="study-sub" style="text-align:center">学习有奖励 · 只鼓励 · 不惩罚</p>`;

  el.querySelector('#pgBack').onclick = () => { UI.sfx.tap(); location.hash = '#/parent'; };
  el.querySelectorAll('.rt-go').forEach(b => b.onclick = () => { UI.sfx.tap(); location.hash = b.dataset.go; });
};

/* ---------- 记录行公用：星级 + 练习名 + 积分 + 日期（评分 1-3 星，旧记录无分按 3） ---------- */
const PRACTICE_LABEL = { trace: '✍️ 描红', follow: '🎙️ 跟读', sound: '👂 听音识图', match: '🧩 图文配对', quiz: '➗ 口算闯关', game: '👂 听音识图' };
/* 密码框统一加「显示/隐藏」小眼睛：给 type=password 输入包一层 wrap 并挂切换按钮 */
function decoratePasswordInputs(root) {
  (root || document).querySelectorAll('input[type="password"]').forEach(decoratePwdInput);
}
function decoratePwdInput(inp) {
  if (inp.dataset.pwdDeco) return;
  inp.dataset.pwdDeco = '1';
  const wrap = document.createElement('span');
  wrap.className = 'pwd-wrap';
  inp.parentNode.insertBefore(wrap, inp);
  wrap.appendChild(inp);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pwd-eye';
  btn.setAttribute('aria-label', '显示密码');
  btn.innerHTML = '<svg class="pw-hide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg><svg class="pw-show" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/></svg>';
  btn.onclick = () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.classList.toggle('showing', show);
    btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    UI.sfx.tap();
  };
  wrap.appendChild(btn);
}

function starsHtml(n) {
  n = Math.min(3, Math.max(1, n || 3));
  return `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
}
function recRowHtml(r) {
  const d = new Date(r.completedAt);
  return `<div class="rec-row"><span class="rec-ico" aria-hidden="true">${r.title.slice(0, 1)}</span><div class="rec-main"><b>${r.title}</b><small>${PRACTICE_LABEL[r.kind] || r.kind} · 获得 ${r.value} 🟡 · ${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</small></div>${starsHtml(r.score)}</div>`;
}

/* ---------- ⑦ 登录 / 注册（本机账号，未登录时唯一入口） ---------- */
Pages.login = (el) => {
  let mode = 'login';
  let pickedAvatar = Auth.AVATARS[Math.random() * Auth.AVATARS.length | 0];
  const draw = () => {
    el.innerHTML = `
      <div class="login-wrap">
        ${mode === 'reg' ? '<img class="login-art" src="assets/home/rabbit.webp" width="160" height="135" alt="">' : ''}
        <div class="login-brand"><span class="lb-mark">芽</span><div><b>芽芽乐</b><small>中英双语启蒙小屋</small></div></div>
        <div class="login-card">
          <div class="login-tabs">
            <button class="${mode === 'login' ? 'active' : ''}" data-m="login">登录</button>
            <button class="${mode === 'reg' ? 'active' : ''}" data-m="reg">注册新账号</button>
          </div>
          ${mode === 'login' ? `
          <label class="fld"><span>账号</span><input id="lu" autocomplete="username" placeholder="汉字 / 字母 / 数字"></label>
          <label class="fld"><span>密码</span><input id="lp" type="password" autocomplete="current-password" placeholder="请输入密码"></label>
          <button class="primary login-submit" id="doLogin">进入芽芽乐 →</button>
          <p class="login-tip">忘记了密码？请超级管理员（账号 admin）帮你重置</p>` : `
          <label class="fld"><span>账号</span><input id="lu" placeholder="2-12 位，如：小明"></label>
          <label class="fld"><span>密码</span><input id="lp" type="password" placeholder="至少 4 位"></label>
          <label class="fld"><span>昵称（选填）</span><input id="ln" maxlength="8" placeholder="和账号一样"></label>
          ${AvatarBadge.picker(Auth.AVATARS, pickedAvatar, '选个头像')}
          <button class="primary login-submit" id="doReg">注册并进入 →</button>`}
          <div class="form-err" id="loginErr" hidden></div>
        </div>
      </div>`;
    decoratePasswordInputs(el);
    el.querySelectorAll('.login-tabs button').forEach(b => b.onclick = () => { UI.sfx.tap(); mode = b.dataset.m; draw(); });
    AvatarBadge.bind(el, avatar => { pickedAvatar = avatar; });
    const err = m => { const e = el.querySelector('#loginErr'); e.textContent = m; e.hidden = false; };
    if (mode === 'login') {
      el.querySelector('#doLogin').onclick = async () => {
        const r = await Auth.login(el.querySelector('#lu').value, el.querySelector('#lp').value);
        if (!r.ok) return err(r.err);
        UI.sfx.star(); APP.enter(r.u);
      };
    } else {
      el.querySelector('#doReg').onclick = async () => {
        const r = await Auth.register(el.querySelector('#lu').value, el.querySelector('#lp').value, el.querySelector('#ln').value, pickedAvatar);
        if (!r.ok) return err(r.err);
        UI.sfx.star(); APP.enter(r.u);
      };
    }
  };
  draw();
};

/* ---------- ⑧ 个人中心：账号 / 资料 / 改密 / 练习记录 / 超管管理 / 退出 ---------- */
Pages.me = (el) => {
  if (!Auth.get()) return location.hash = '#/login';
  const draw = () => {
    const a = Auth.get();
    const recs = Store.recordList();
    el.innerHTML = `
      <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
        <div><h1>个人中心</h1><small>账号与学习小档案 · 数据仅保存在本机</small></div></div>

      <div class="parent-card"><h3>我的账号</h3>
        <div class="me-id"><span class="me-avatar">${AvatarBadge.render(a.avatar)}</span>
          <div><b>${a.nickname}</b>${a.role === 'admin' ? '<em class="me-badge">超级管理员</em>' : ''}
            <small>账号 ${a.u} · 注册于 ${new Date(a.createdAt).toLocaleDateString()}</small></div>
        </div>
      </div>

      <div class="parent-card"><h3>个人资料</h3>
        <label class="fld"><span>昵称</span><input id="meNick" maxlength="8" value="${a.nickname}"></label>
        ${AvatarBadge.picker(Auth.AVATARS, a.avatar, '头像')}
        <button class="primary" id="meSave" style="margin-top:10px">保存资料</button>
      </div>

      <div class="parent-card"><h3>修改密码</h3>
        <label class="fld"><span>旧密码</span><input id="po" type="password"></label>
        <label class="fld"><span>新密码（至少 4 位）</span><input id="pn" type="password"></label>
        <button class="primary" id="pwdBtn">确认修改</button>
        <div class="form-err" id="pwdErr" hidden></div>
      </div>

      <div class="parent-card"><h3>📒 我的练习记录</h3>
        <p class="me-note">重复练习只保留最新一次成绩</p>
        ${recs.length ? `<div class="rec-list">${recs.slice(0, 50).map(recRowHtml).join('')}</div>` : '<p class="me-empty">还没有练习记录，快去学一关吧</p>'}
      </div>

      ${Auth.isAdmin() ? `
      <div class="parent-card"><h3>🛡️ 账号管理（超级管理员）</h3>
        <p class="me-note">孩子忘记了密码？在这里重置。删除账号会同时清空它在本机的学习存档。</p>
        <div class="admin-list">${Auth.listUsers().map(u => `
          <div class="admin-row"><span class="admin-av">${AvatarBadge.render(u.avatar)}</span>
            <div class="admin-info"><b>${u.nickname}</b><small>${u.u} · ${u.role === 'admin' ? '超管' : '用户'} · ${new Date(u.createdAt).toLocaleDateString()}</small></div>
            ${u.u === Auth.ADMIN ? '<span class="admin-fixed">不可操作</span>' : `<button class="mini-btn" data-reset="${u.u}">重置密码</button><button class="mini-btn danger" data-del="${u.u}">删除</button>`}
          </div>`).join('')}</div>
      </div>` : ''}

      <div class="parent-card"><button class="primary warn" id="logoutBtn" style="width:100%">退出登录</button></div>`;

    decoratePasswordInputs(el);

    el.querySelector('#pgBack').onclick = () => { TTS.stop(); location.hash = '#/home'; };
    let picked = a.avatar;
    AvatarBadge.bind(el, avatar => { picked = avatar; });
    el.querySelector('#meSave').onclick = () => {
      Auth.updateProfile({ nickname: el.querySelector('#meNick').value, avatar: picked });
      UI.toast('资料已保存'); APP.hud(); draw();
    };
    el.querySelector('#pwdBtn').onclick = async () => {
      const e = el.querySelector('#pwdErr'); e.hidden = true;
      const r = await Auth.changePassword(el.querySelector('#po').value, el.querySelector('#pn').value);
      if (!r.ok) { e.textContent = r.err; e.hidden = false; return; }
      UI.toast('密码修改成功，下次登录用新密码哦'); draw();
    };
    if (Auth.isAdmin()) {
      el.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => {
        const target = b.dataset.reset;
        const d = openSheet(`<div class="sheet-head"><h3>重置「${target}」的密码</h3><button class="close" data-x="hide">×</button></div>
          <label class="fld"><span>新密码（至少 4 位）</span><input id="np" type="password" autocomplete="new-password"></label>
          <div class="btns"><button class="primary" data-x="ok">确认重置</button></div>`);
        d.el.querySelector('[data-x="ok"]').onclick = async () => {
          const r = await Auth.resetPasswordByAdmin(target, d.el.querySelector('#np').value);
          if (!r.ok) return UI.toast(r.err);
          d.close(); UI.toast('已重置，告诉小朋友新密码吧');
        };
      });
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const target = b.dataset.del;
        const d = openSheet(`<div class="sheet-head"><h3>删除账号 ${target}？</h3><button class="close" data-x="hide">×</button></div>
          <p class="study-sub">它的本机学习存档会一起删除，无法恢复</p>
          <div class="btns"><button class="primary ghost" data-x="no">取消</button><button class="primary btn-danger" data-x="yes">确认删除</button></div>`);
        d.el.querySelector('[data-x="no"]').onclick = () => d.close();
        d.el.querySelector('[data-x="yes"]').onclick = () => {
          const r = Auth.deleteUser(target);
          d.close();
          if (!r.ok) return UI.toast(r.err);
          UI.toast('账号已删除'); draw();
        };
      });
    }
    el.querySelector('#logoutBtn').onclick = () => {
      const d = openSheet(`<div class="sheet-head"><h3>退出登录？</h3><button class="close" data-x="hide">×</button></div>
        <p class="study-sub">学习存档会保留，下次用这个账号登录就能继续</p>
        <div class="btns"><button class="primary ghost" data-x="no">再想想</button><button class="primary" data-x="yes">退出</button></div>`);
      d.el.querySelector('[data-x="no"]').onclick = () => d.close();
      d.el.querySelector('[data-x="yes"]').onclick = () => APP.logout();
    };
  };
  draw();
};

/* 动效开关：body.no-motion + 去阴影（demo toggleSetting 同款） */
function applyMotion() {
  const on = Store.state.motion;
  document.body.classList.toggle('no-motion', !on);
  document.documentElement.classList.toggle('no-motion', !on);
  document.body.style.setProperty('--shadow', on ? '' : 'none');
}

/* ---------- ⑤ 闯关乐园（四轨共用引擎 · 动态解锁 · 积分跳阶） ----------
   阶解锁：第 1 阶免费开放；其余需「上一阶全部小关完美通关」或已购跳阶。
   小关解锁：本阶第 1 关随阶开放；其余需「上一小关完美通关」。练习可无限重复、不推进解锁。 */

/* 阶序号取价表（1-based，第 1 阶不可购买；费用统一在 ECON，页面禁止硬编码） */
function questStageCost(si) { return ECON.questSkipCost[si + 1] || 0; }
function questStageUnlocked(track, si) {
  if (si === 0) return true;
  if (Store.questSkipped(track.key, si)) return true;
  const prev = track.stages[si - 1].levels;
  return prev.every(lv => Store.questLevel(track.key, lv.key).p >= 1);
}
function questLevelPerfect(track, lv) { return Store.questLevel(track.key, lv.key).p >= 1; }
function questTrackPerfect(track) {
  return track.stages.reduce((n, st) => n + st.levels.filter(lv => questLevelPerfect(track, lv)).length, 0);
}

Pages.quest = (el) => {
  const tracks = questTracks();
  el.innerHTML = `
    <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
      <div><h1>闯关乐园</h1><small>消灭式答题闯关 · 全对自动进入下一阶 · 练习不扣分</small></div></div>
    <div class="learn-hero g-lavender"><h2>闯关乐园</h2><p>四条闯关轨道 · 每题消灭消灭消灭！答错了不扣分，多练几轮再来 · 最高阶完美通关随机奖励动物皮肤</p><div class="learn-hero-art">🎡</div></div>
    <div class="section-head"><h2>选择闯关轨道</h2></div>
    <div class="quest-tracks">${tracks.map(t => `
      <button class="quest-track" data-k="${t.key}">
        <span class="quest-track-em">${t.em}</span>
        <span class="quest-track-main"><b>${t.name}</b><small>${t.sub}</small>
        <small>已完美通关 ${questTrackPerfect(t)} / ${t.stages.reduce((n, st) => n + st.levels.length, 0)} 关</small></span>
        <span class="quest-track-go">›</span>
      </button>`).join('')}</div>
    <p class="study-sub" style="text-align:center">答对消灭一题 · 全对解锁下一关 · 💡提示可用但用了就不算完美通关哦</p>`;
  el.querySelector('#pgBack').onclick = () => { UI.sfx.tap(); location.hash = '#/home'; };
  el.querySelectorAll('.quest-track').forEach(b => b.onclick = () => { UI.sfx.tap(); location.hash = '#/questtrack/' + b.dataset.k; });
};

Pages.questTrack = (el, key) => {
  const track = questTrackOf(key);
  if (!track) return location.hash = '#/quest';
  function draw() {
    el.innerHTML = `
      <div class="sub-top back-row"><button class="back" id="pgBack">‹</button>
        <div><h1>${track.em} ${track.name}</h1><small>${track.sub} · 已完美通关 ${questTrackPerfect(track)} / ${track.stages.reduce((n, st) => n + st.levels.length, 0)} 关</small></div></div>
      <div class="learn-hero ${track.grad}"><h2>${track.name}</h2><p>一题不错、不用提示 = 完美通关 · 答错不扣分，练熟了再来</p><div class="learn-hero-art">${track.em}</div></div>
      <div class="quest-levels" id="questLevels"></div>`;
    el.querySelector('#pgBack').onclick = () => { UI.sfx.tap(); location.hash = '#/quest'; };
    const host = el.querySelector('#questLevels');
    track.stages.forEach((st, si) => {
      const unlocked = questStageUnlocked(track, si);
      const head = document.createElement('div');
      head.className = 'section-head quest-stage-head';
      head.innerHTML = `<h2>${si + 1}. ${st.name}${unlocked ? '' : ' 🔒'}</h2>` +
        (unlocked ? '' : `<button class="pill-btn quest-skip" data-si="${si}">🔓 扣 ${questStageCost(si)} 积分解锁</button>`);
      host.appendChild(head);
      st.levels.forEach((lv, li) => {
        const perfect = questLevelPerfect(track, lv);
        const canPlay = unlocked && (li === 0 || questLevelPerfect(track, st.levels[li - 1]));
        const state = Store.questLevel(track.key, lv.key);
        const row = document.createElement('div');
        row.className = 'lesson quest-level' + (canPlay ? '' : ' off');
        row.innerHTML = `
          <div class="lesson-icon">${perfect ? '✓' : canPlay ? (si + 1) + '-' + (li + 1) : '🔒'}</div>
          <div class="lesson-main"><b>${lv.title}</b><small>${perfect ? '已完美通关 · 可无限复习'
            : canPlay ? (state.streak >= 3 ? '连续答错？下一局会有提示帮你哦' : '已解锁 · 点击挑战')
            : '先完美通过上一关吧'}</small></div>
          <button class="lesson-go ${perfect ? 'done' : canPlay ? '' : 'lock'}" ${canPlay ? '' : 'disabled'}>${perfect ? '再练' : canPlay ? '开始' : '未解锁'}</button>`;
        if (canPlay) row.querySelector('.lesson-go').onclick = () => { UI.sfx.pop(); Quest.launch(el, track.key, si, li, draw); };
        host.appendChild(row);
      });
    });
    host.querySelectorAll('.quest-skip').forEach(b => b.onclick = () => askSkip(+b.dataset.si));
  }
  /* 积分跳阶：只允许购买「下一个尚未解锁的阶」（UI 上仅出现在该阶头部），二次确认后经 Store 扣分 */
  function askSkip(si) {
    UI.sfx.tap();
    const cost = questStageCost(si);
    const st = track.stages[si];
    const d = openSheet(`
      <div class="sheet-head"><h3>扣积分解锁「${st.name}」？</h3><button class="close" data-x="hide">×</button></div>
      <p class="study-sub">将消耗 <b>${cost}</b> 积分，一次解锁本阶全部 ${st.levels.length} 个关卡。上一阶随时可以回来复习。</p>
      <p class="study-sub">当前积分：${Store.state.points} · 余额不足不会扣除</p>
      <div class="btns"><button class="primary ghost" data-x="no">再想想</button><button class="primary" data-x="yes">确认解锁</button></div>`);
    d.el.querySelector('[data-x="no"]').onclick = () => d.close();
    d.el.querySelector('[data-x="yes"]').onclick = () => {
      if (!Store.questSkipBuy(track.key, si, cost)) { UI.toast('积分还不够，去学习攒一攒吧～'); return; }
      UI.sfx.pop(); UI.cheer(); d.close(); draw();
    };
  }
  draw();
};

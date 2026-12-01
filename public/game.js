'use strict';
/* SPARK!E 董事长模拟 · 原型 v0.2
 * 纯前端,无依赖。双击 index.html 或用任意静态服务器打开。
 * 规则全部由代码计算,没有接任何 API。
 * 2027 四个季度达标后,进入可玩的 F'est Vie 开张季,
 * 结算后如果还没把账花空,再玩开张后的第一周,然后是第一个月末。 */

const KEY = 'spark_ceo_v1';
const FIXED = 5000;        // 每季固定支出:工位、软件、云算力、你自己的生活补贴
const ASSIST = 4000;       // 助理每季费用
const BASE_TIME = 10;      // 每季基础时间点
const GOAL = { cash: 40000, rep: 15, works: 4 };
const FEST_TIME = 8;       // 开张季基础时间点。助理和换机加成照算
const WEEK_TIME = 4;       // 开张后第一周。不再加助理和机器的时间
const MONTH_TIME = 5;      // 第一个月末。两件 3 点的事做不完
const FEST_FEE = 1500;     // 开张季结算杂费
const MONTH_RENT = 800;    // 月末场地尾款
const PRODUCT_COST = 800;
const POPUP_COST = 3000;
const RESTOCK_COST = 600;
const PHOTO_COST = 200;

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const chance = (p) => Math.random() < p;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const yen = (n) => (n < 0 ? '-¥' : '¥') + Math.abs(Math.round(n)).toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ====================================================== state */
let S = null;
let pickedMode = 'real';

function newState(mode) {
  return {
    mode,
    year: 2027, quarter: 1, phase: 'start',
    cash: 20000, buffer: 20000, debt: 0,
    rep: 3, works: 1, gigs: 0, soldIP: 0,
    timeClient: 0, timeOwn: 0,
    assistant: false, boost: 0,
    time: BASE_TIME, applied: false,
    pending: [], seen: [], log: [],
  };
}
const real = () => S.mode === 'real';
const maxTime = () => BASE_TIME + (S.assistant ? 2 : 0) + (S.boost || 0);
const festTime = () => FEST_TIME + (S.assistant ? 2 : 0) + (S.boost || 0);
const inWeek = () => !!(S && S.phase === 'fest-week');
const inMonth = () => !!(S && S.phase === 'fest-month');
const inFest = () => !!(S && (
  S.phase === 'fest-start' || S.phase === 'fest-plan' || S.phase === 'fest-end' ||
  S.phase === 'fest-week' || S.phase === 'fest-month'
));
const timeCap = () => (inMonth() ? MONTH_TIME : inWeek() ? WEEK_TIME : inFest() ? festTime() : maxTime());
const goalsMet = () => S.cash >= GOAL.cash && S.rep >= GOAL.rep && S.works >= GOAL.works;
const useTime = (n) => { S.time = Math.max(0, S.time - n); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
const clearSave = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };

/* ====================================================== stage scaling */
function fit() {
  const s = Math.min(window.innerWidth / 810, window.innerHeight / 570);
  $('stage').style.transform = `scale(${s}) translate(-50%, -50%)`;
}
window.addEventListener('resize', fit);

/* ====================================================== pixel scene */
const SKY = [
  ['#1e1450', '#4a2a7a', '#8a4a98'],
  ['#162a5a', '#2e4a8a', '#6a7ab8'],
  ['#2a1450', '#6a2a78', '#c86a90'],
  ['#101838', '#2a2a5a', '#5a4a88'],
];
const CITY = [[0, 12], [5, 20], [11, 14], [16, 27], [22, 16], [28, 23], [34, 12], [39, 19]];
const FRAME_COL = ['#f0a0c8', '#80d0e8', '#f8e088', '#a8e0b0'];

function drawScene() {
  const g = $('sceneCv').getContext('2d');
  const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const q = S ? clamp(S.quarter - 1, 0, 3) : 0;
  const works = S ? S.works : 1;
  const fest = inFest();

  // wall with dither. F'est Vie warms the room up.
  if (fest) {
    r('#f2d2c0', 0, 0, 130, 44);
    for (let y = 0; y < 44; y += 2) for (let x = (y / 2) % 2 * 2; x < 130; x += 4) r('#e7c2ae', x, y, 1, 1);
  } else {
    r('#d8a0c4', 0, 0, 130, 44);
    for (let y = 0; y < 44; y += 2) for (let x = (y / 2) % 2 * 2; x < 130; x += 4) r('#cf96ba', x, y, 1, 1);
  }
  r(fest ? '#8a5a62' : '#8a5a8a', 0, 43, 130, 2);
  // floor + carpet
  r('#6a3e72', 0, 45, 130, 17);
  for (let y = 46; y < 62; y += 3) r('#5e3466', 0, y, 130, 1);
  r('#a65a8e', 8, 49, 74, 12);
  for (let x = 8; x < 82; x += 2) { r('#c878a8', x, 49, 1, 1); r('#c878a8', x + 1, 60, 1, 1); }

  // window + night sky + skyline
  r('#2a1840', 78, 2, 48, 36);
  const sky = fest ? ['#4a2040', '#c45a58', '#f6c090'] : SKY[q];
  r(sky[0], 80, 4, 44, 11);
  r(sky[1], 80, 15, 44, 11);
  r(sky[2], 80, 26, 44, 10);
  for (let x = 80; x < 124; x += 2) { r(sky[1], x, 14, 1, 1); r(sky[2], x + 1, 25, 1, 1); }
  if (fest) {
    r('#ffe7a8', 108, 16, 7, 7);
    r('#fff6d0', 110, 18, 3, 3);
  } else {
    r('#fff8d0', 116, 8, 3, 3);
    [[84, 6], [92, 9], [100, 5], [108, 11]].forEach(([x, y]) => r('#ffffff', x, y, 1, 1));
  }
  CITY.forEach(([ox, h], i) => {
    const w = i % 2 ? 6 : 5;
    r('#1a1030', 80 + ox, 36 - h, w, h);
    for (let j = 0; j < h - 2; j += 3) {
      if ((i * 7 + j * 3) % 5 < 2) r('#f8e060', 81 + ox + (j % 2), 34 - j, 1, 1);
    }
  });
  r('#2a1840', 101, 4, 2, 32);
  r('#2a1840', 80, 20, 44, 2);

  // framed works on the wall (one per work, up to 4)
  for (let i = 0; i < Math.min(works, 4); i++) {
    const x = 14 + i * 14;
    r('#2a1840', x, 6, 11, 10);
    r(FRAME_COL[i], x + 1, 7, 9, 8);
    r('#ffffff', x + 2, 8, 2, 1);
  }

  // plant
  r('#8a4a3a', 4, 38, 8, 7);
  r('#2a8a5a', 3, 27, 3, 11); r('#3aaa6a', 6, 22, 3, 16); r('#2a8a5a', 9, 28, 3, 10);

  // desk
  r('#8a5a3a', 14, 34, 58, 3);
  r('#6a4228', 14, 37, 58, 2);
  r('#6a4228', 16, 39, 3, 6); r('#6a4228', 67, 39, 3, 6);
  // monitor
  r('#2a1840', 26, 18, 22, 15);
  r('#58c8e8', 28, 20, 18, 11);
  r('#ffffff', 30, 22, 10, 1); r('#b8f0ff', 30, 25, 14, 1); r('#ffffff', 30, 28, 8, 1);
  r('#2a1840', 35, 33, 4, 1);
  // lamp + mug
  r('#f8d860', 51, 24, 5, 3); r('#2a1840', 53, 27, 1, 7);
  r('#ffffff', 18, 31, 3, 3); r('#e86aa0', 18, 31, 3, 1);
  // chair
  r('#b84a80', 30, 41, 14, 3); r('#b84a80', 31, 36, 3, 6); r('#6a2a58', 36, 44, 2, 3);

  // F'est Vie: a sign on the glass, and goods on the desk as they get made
  if (fest) {
    r('#2a1840', 84, 28, 16, 7);
    r('#f8e6a0', 85, 29, 14, 5);
    r('#2a1840', 87, 30, 1, 3); r('#2a1840', 87, 30, 3, 1); r('#2a1840', 87, 31, 2, 1);
    r('#2a1840', 92, 30, 1, 3); r('#2a1840', 95, 30, 1, 3); r('#2a1840', 92, 30, 4, 1);
    const n = Math.min((S.fest && S.fest.products) || 0, 3);
    ['#e86aa0', '#58c8e8', '#f8d860'].slice(0, n).forEach((cap, i) => {
      const x = 58 + i * 5;
      r('#f7efe4', x, 29, 3, 5);
      r(cap, x, 28, 3, 2);
    });
    if (S.fest && S.fest.listed) {
      r('#f8d860', 52, 25, 6, 4);
      r('#2a1840', 53, 26, 4, 1);
    }
    if (S.fest && S.fest.monthMade && S.fest.monthMade.length) {
      r('#f7efe4', 46, 30, 4, 4);
      r('#c45a58', 46, 29, 4, 2);
    }
    if (S.fest && S.fest.monthPhotos) {
      r('#ffffff', 74, 31, 6, 4);
      r('#58c8e8', 75, 32, 4, 2);
    }
  }

  // assistant
  if (S && S.assistant) {
    r('#4a3a2a', 60, 24, 4, 2); r('#f4d0b8', 60, 26, 4, 4); r('#58c8e8', 59, 30, 6, 4);
  }

  // low cash: the room goes dim
  if (S && S.cash < 5000) { g.fillStyle = 'rgba(10, 0, 30, 0.38)'; g.fillRect(0, 0, 130, 62); }
}

/* ====================================================== pixel portraits */
const PORT = {
  self:    { hair: '#e86aa0', skin: '#f8d8c0', cloth: '#58c8e8', bg: '#6a3a8a', style: 'long' },
  client:  { hair: '#2a2038', skin: '#f0c8a8', cloth: '#3a3a5a', bg: '#3a5a8a', style: 'short', glasses: true },
  curator: { hair: '#5a3a8a', skin: '#f8d8c0', cloth: '#e8e0f0', bg: '#8a4a78', style: 'bob' },
  friend:  { hair: '#7a4a2a', skin: '#f4d0b0', cloth: '#f8d860', bg: '#4a8a78', style: 'short' },
  brand:   { hair: '#d88a3a', skin: '#f8d8c0', cloth: '#e86aa0', bg: '#5a4a98', style: 'bob', glasses: true },
  buyer:   { hair: '#2f6a52', skin: '#f6d2b4', cloth: '#f4e2c8', bg: '#8d5a48', style: 'bob' },
};
const SPK = {
  narr:    { name: '旁白', kind: 'cat' },
  self:    { name: '你', kind: 'self' },
  client:  { name: '客户', kind: 'client' },
  curator: { name: '策展人', kind: 'curator' },
  friend:  { name: '朋友', kind: 'friend' },
  brand:   { name: '品牌方', kind: 'brand' },
  buyer:   { name: '买手 · 裴', kind: 'buyer' },
};

function drawPortrait(kind) {
  const g = $('portrait').getContext('2d');
  const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const speckle = () => {
    g.fillStyle = 'rgba(255,255,255,0.07)';
    for (let y = 0; y < 24; y++) for (let x = y % 2; x < 24; x += 2) g.fillRect(x, y, 1, 1);
  };
  if (kind === 'cat') {
    r('#3a2a58', 0, 0, 24, 24); speckle();
    r('#14101c', 5, 4, 3, 4); r('#14101c', 16, 4, 3, 4);
    r('#e8a0b8', 6, 5, 1, 2); r('#e8a0b8', 17, 5, 1, 2);
    r('#14101c', 5, 7, 14, 11); r('#14101c', 4, 18, 16, 6);
    r('#c8f060', 8, 11, 3, 3); r('#c8f060', 13, 11, 3, 3);
    r('#14101c', 9, 11, 1, 3); r('#14101c', 14, 11, 1, 3);
    r('#e8809c', 11, 15, 2, 1); r('#9a90b0', 2, 14, 4, 1); r('#9a90b0', 18, 14, 4, 1);
    r('#e86aa0', 8, 18, 8, 1);
    return;
  }
  const p = PORT[kind] || PORT.self;
  r(p.bg, 0, 0, 24, 24); speckle();
  if (p.style === 'long') r(p.hair, 4, 4, 16, 19);
  else if (p.style === 'bob') r(p.hair, 5, 4, 14, 13);
  else r(p.hair, 6, 4, 12, 6);
  r(p.cloth, 2, 19, 20, 5); r(p.cloth, 4, 18, 16, 2);
  r(p.skin, 10, 16, 4, 3);
  r(p.skin, 8, 6, 8, 12);
  r(p.hair, 6, 4, 12, 3); r(p.hair, 6, 7, 3, 3); r(p.hair, 15, 7, 3, 3); r(p.hair, 9, 7, 6, 1);
  r('#2a1840', 9, 11, 2, 3); r('#2a1840', 13, 11, 2, 3);
  r('#ffffff', 9, 11, 1, 1); r('#ffffff', 13, 11, 1, 1);
  r('#f090b0', 8, 15, 2, 1); r('#f090b0', 14, 15, 2, 1);
  r('#c04060', 11, 16, 2, 1);
  if (p.glasses) {
    ['#2a1840'].forEach((c) => {
      r(c, 8, 10, 4, 1); r(c, 8, 14, 4, 1); r(c, 8, 10, 1, 5); r(c, 11, 10, 1, 5);
      r(c, 12, 10, 4, 1); r(c, 12, 14, 4, 1); r(c, 12, 10, 1, 5); r(c, 15, 10, 1, 5);
    });
  }
}

/* ====================================================== HUD */
function renderStats() {
  if (!S) return;
  const rows = [
    ['日期', inMonth() ? '月末' : inWeek() ? '开张后' : inFest() ? 'F\'est Vie' : `${S.year} 第${S.quarter}季`, ''],
    ['现金', yen(S.cash), S.cash < 5000 ? 'warn' : ''],
    ['声誉', S.rep, ''],
    ['时间', `${S.time} / ${timeCap()}`, ''],
    ['安全垫', yen(S.buffer), ''],
    ['作品', S.works, ''],
  ];
  if (S.debt > 0) rows.push(['个人债务', yen(S.debt), 'warn']);
  else if (inFest()) rows.push(['单品', S.fest ? S.fest.products : 0, '']);
  else rows.push(['商单', S.gigs, '']);
  $('stats').innerHTML = rows.map(([a, b, c]) => `<div class="row ${c}"><span>${a}</span><b>${b}</b></div>`).join('');

  if (inMonth()) {
    const aim = (S.fest && S.fest.aim) || 'stay';
    const dir = { own: '只做自己喜欢的', stay: '照定调继续', sell: '先把货推出去' }[aim];
    $('hint').textContent =
      `第一个月末:${dir}。做一件或补货 3 点,给人看 3 点,拍照 2 点。两件 3 点的做不完。月末尾款 ${yen(MONTH_RENT)}。`;
  } else if (inWeek()) {
    $('hint').textContent =
      `开张后的第一周:只有 ${WEEK_TIME} 个时间点,助理和机器都不加。标价上架、接待来客,或给裴回信。三件做不完。`;
  } else if (inFest()) {
    $('hint').textContent =
      `F'est Vie 开张季:做出单品、办一场快闪,或谈成联名,这条线就算开了。结算时扣杂费 ${yen(FEST_FEE)}。(${real() ? '真实' : '轻松'}模式)`;
  } else {
    const g = (label, v, goal, fmt) => `${label} ${fmt(v)}/${fmt(goal)}${v >= goal ? '(达成)' : ''}`;
    $('hint').textContent =
      `今年目标:${g('现金', S.cash, GOAL.cash, yen)} · ${g('声誉', S.rep, GOAL.rep, String)} · ${g('作品', S.works, GOAL.works, String)}。全部达成,年底开张 F'est\u00a0Vie。(${real() ? '真实' : '轻松'}模式)`;
  }
}
function renderAll() {
  renderStats();
  drawScene();
  syncCmdFace();
  $('stage').classList.toggle('fest', inFest());
}

function setSpeaker(who, name) {
  const info = SPK[who] || SPK.narr;
  $('speaker').textContent = name || info.name;
  $('nameBar').textContent = name || info.name;
  drawPortrait(info.kind);
}

/* ====================================================== dialogue engine */
let advanceFn = null;
const showNext = (on) => { $('next').style.display = on ? 'block' : 'none'; };

function say(who, text, name) {
  renderAll();
  setSpeaker(who, name);
  $('choices').innerHTML = '';
  $('text').classList.remove('compact');
  showNext(false);
  return new Promise((resolve) => {
    const el = $('text');
    let i = 0;
    let done = false;
    let timer = null;
    const finish = () => { clearInterval(timer); done = true; el.textContent = text; showNext(true); };
    timer = setInterval(() => { i++; el.textContent = text.slice(0, i); if (i >= text.length) finish(); }, 16);
    advanceFn = () => {
      if (!done) { finish(); return; }
      advanceFn = null; showNext(false); resolve();
    };
  });
}

function setPrompt(text) {
  renderAll();
  setSpeaker('narr');
  advanceFn = null;
  showNext(false);
  $('choices').innerHTML = '';
  $('text').classList.remove('compact');
  $('text').textContent = text;
}

function choose(who, prompt, options, name) {
  renderAll();
  setSpeaker(who, name);
  advanceFn = null;
  showNext(false);
  $('text').textContent = prompt;
  $('text').classList.add('compact');
  const box = $('choices');
  box.innerHTML = '';
  return new Promise((resolve) => {
    options.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'choice';
      b.innerHTML = `${i + 1}. ${esc(o.label)}${o.hint ? `<span class="hint">${esc(o.hint)}</span>` : ''}`;
      b.disabled = o.enabled === false;
      b.addEventListener('click', (e) => { e.stopPropagation(); box.innerHTML = ''; $('text').classList.remove('compact'); resolve(i); });
      box.appendChild(b);
    });
  });
}

$('dialog').addEventListener('click', () => { if (advanceFn) advanceFn(); });
document.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    if (advanceFn) { e.preventDefault(); advanceFn(); }
  } else if (/^[1-5]$/.test(e.key)) {
    const btns = $('choices').querySelectorAll('button');
    const b = btns[Number(e.key) - 1];
    if (b && !b.disabled) b.click();
  }
});

/* ---- commands ---- */
let cmdResolve = null;
function updateCmds(on) {
  syncCmdFace();
  const fest = inFest();
  document.querySelectorAll('.cmd').forEach((b) => {
    const c = b.dataset.cmd;
    if (c === 'restart') { b.disabled = false; return; }
    if (!on || !S) { b.disabled = true; return; }
    if (fest) {
      const f = S.fest || emptyFest();
      if (inMonth()) {
        if (c === 'gig') b.disabled = S.time < 3 || S.cash < makeCost() || (f.monthMade && f.monthMade.length > 0);
        else if (c === 'work') b.disabled = S.time < 3 || S.cash < showCost() || f.monthShows > 0;
        else if (c === 'apply') b.disabled = S.time < 2 || S.cash < PHOTO_COST || f.monthPhotos;
        else b.disabled = false;
        return;
      }
      if (inWeek()) {
        if (c === 'gig') b.disabled = S.time < 2 || f.products < 1 || f.listed;
        else if (c === 'work') b.disabled = S.time < 2 || f.visit !== 'none';
        else if (c === 'apply') b.disabled = S.time < 1 || !!f.letter;
        else b.disabled = false;
        return;
      }
      if (c === 'gig') b.disabled = S.time < 3 || S.cash < PRODUCT_COST;
      else if (c === 'work') b.disabled = S.time < 4 || S.cash < POPUP_COST || f.popups > 0;
      else if (c === 'apply') b.disabled = S.time < 2 || f.collab !== 'none';
      else b.disabled = false;
      return;
    }
    if (c === 'gig' || c === 'work') b.disabled = S.time < 3;
    else if (c === 'apply') b.disabled = S.time < 2 || S.applied;
    else b.disabled = false;
  });
}
document.querySelectorAll('.cmd').forEach((b) => b.addEventListener('click', () => {
  const c = b.dataset.cmd;
  if (c === 'restart') {
    if (window.confirm('清除存档并重新开始?')) { clearSave(); location.reload(); }
    return;
  }
  if (cmdResolve) { const r = cmdResolve; cmdResolve = null; r(c); }
}));
const waitCmd = () => new Promise((res) => { cmdResolve = res; });


/* ---- pixel icons for the command buttons ---- */
const ICONS = {
  gig:     ['########', '##....##', '#.#..#.#', '#..##..#', '#......#', '#......#', '########', '........'],
  work:    ['...##...', '...##...', '..####..', '########', '########', '..####..', '...##...', '...##...'],
  apply:   ['#.......', '######..', '#######.', '#######.', '######..', '#.......', '#.......', '#.......'],
  ledger:  ['.######.', '##....##', '#.####.#', '#......#', '#.####.#', '#......#', '#.####.#', '.######.'],
  end:     ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  restart: ['..####..', '.#....#.', '#.....##', '#....###', '#.......', '.#.....#', '..#####.', '........'],
};
const ICONS_FEST = {
  gig:     ['...##...', '..#..#..', '..#..#..', '..####..', '..#..#..', '..#..#..', '..####..', '........'],
  work:    ['...##...', '..####..', '.######.', '########', '##....##', '##....##', '##....##', '########'],
  apply:   ['##....##', '##....##', '##.#..##', '##.##.##', '##..#.##', '##....##', '##....##', '##....##'],
};
const ICONS_WEEK = {
  gig:     ['########', '#......#', '#.##...#', '#......#', '#...##.#', '#......#', '########', '........'],
  work:    ['...##...', '..#..#..', '..####..', '..#..#..', '..#..#..', '..#..#..', '..####..', '........'],
  apply:   ['########', '##....##', '#.#..#.#', '#..##..#', '#......#', '#......#', '########', '........'],
};
const ICONS_MONTH = {
  gig:     ['..####..', '.#....#.', '#......#', '#......#', '#......#', '.#....#.', '..####..', '........'],
  work:    ['...##...', '..#..#..', '..####..', '...##...', '..#..#..', '..#..#..', '..####..', '........'],
  apply:   ['..####..', '.#....#.', '#.####.#', '#.#..#.#', '#.####.#', '.#....#.', '..####..', '........'],
};
const CMD_FACE = {
  year: {
    gig: ['接商单', '3 时间'],
    work: ['做自己的作品', '3 时间'],
    apply: ['投展览/基金', '2 时间'],
    end: ['结束本季度', '进入结算'],
  },
  fest: {
    gig: ['做生活单品', '3 时间'],
    work: ['布置快闪', '4 时间'],
    apply: ['谈联名', '2 时间'],
    end: ['结束开张季', '进入结算'],
  },
  week: {
    gig: ['标价上架', '2 时间'],
    work: ['接待来客', '2 时间'],
    apply: ['给裴写信', '1 时间'],
    end: ['结束这一周', '去到月末'],
  },
  month: {
    gig: ['做下一批', '3 时间'],
    work: ['给人看', '3 时间'],
    apply: ['拍一组照片', '2 时间'],
    end: ['结束这个月', '写下结局'],
  },
};
function syncCmdFace() {
  const fest = inFest();
  const face = inMonth() ? CMD_FACE.month : inWeek() ? CMD_FACE.week : fest ? CMD_FACE.fest : CMD_FACE.year;
  document.querySelectorAll('.cmd').forEach((b) => {
    const pair = face[b.dataset.cmd];
    if (!pair) return;
    let sub = pair[1];
    let label = pair[0];
    if (inMonth() && S && S.fest) {
      const aim = S.fest.aim || 'stay';
      if (b.dataset.cmd === 'gig') {
        label = { own: '做自己喜欢的', stay: '按定调做一件', sell: '补一批能卖的' }[aim];
        sub = (S.fest.monthMade && S.fest.monthMade.length) ? '这批做过了' : `材料 ${yen(makeCost())}`;
      } else if (b.dataset.cmd === 'work') {
        label = { own: '请人来看', stay: '周末摆半天', sell: '清一批库存' }[aim];
        sub = S.fest.monthShows > 0 ? '已经看过' : (showCost() ? `场地 ${yen(showCost())}` : '不另收费');
      } else if (b.dataset.cmd === 'apply') {
        sub = S.fest.monthPhotos ? '已经拍过' : `花费 ${yen(PHOTO_COST)}`;
      }
    } else if (inWeek() && S && S.fest) {
      if (b.dataset.cmd === 'gig' && S.fest.products < 1) sub = '没有货';
      if (b.dataset.cmd === 'gig' && S.fest.listed) sub = '已经上架';
      if (b.dataset.cmd === 'work' && S.fest.visit !== 'none') sub = '已经接待';
      if (b.dataset.cmd === 'apply' && S.fest.letter) sub = '信已寄出';
    } else if (fest && S && S.fest) {
      if (b.dataset.cmd === 'work' && S.fest.popups > 0) sub = '本季已办';
      if (b.dataset.cmd === 'apply' && S.fest.collab !== 'none') sub = '本季已谈';
    }
    const lb = b.querySelector('.lb');
    const subEl = b.querySelector('.sub');
    if (lb) lb.textContent = label;
    if (subEl) subEl.textContent = sub;
  });
  drawIcons();
}
function drawIcons() {
  const set = Object.assign({}, ICONS, inMonth() ? ICONS_MONTH : inWeek() ? ICONS_WEEK : inFest() ? ICONS_FEST : null);
  document.querySelectorAll('.cmd').forEach((b) => {
    const rows = set[b.dataset.cmd];
    const holder = b.querySelector('.ico');
    if (!rows || !holder) return;
    const cv = document.createElement('canvas');
    cv.width = 8; cv.height = 8;
    const g = cv.getContext('2d');
    g.fillStyle = '#e86aa0';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') g.fillRect(x, y, 1, 1); }));
    holder.textContent = '';
    holder.appendChild(cv);
  });
}

/* ====================================================== actions */
const GIG_TITLES = ['咖啡品牌的社交媒体动态视觉', '独立音乐人的实时演出画面', '展会开场的 AE 动画', '新品发布会的 AI 生成视觉', '快闪店的互动投影'];
const WORK_TITLES = ['情绪可视化的实时画面', '会呼吸的 TouchDesigner 装置', 'AI 生成的梦境影像短片', '"危险的浪漫"系列视觉'];

async function doGig() {
  useTime(3); S.gigs++; S.timeClient += 3; S.rep += 1;
  const pay = rnd(30, 50) * 100;
  const title = pick(GIG_TITLES);
  if (real() && chance(0.25)) {
    S.pending.push({ amount: pay, label: title });
    await say('narr', `《${title}》交付了。客户说财务流程走得慢,${yen(pay)} 要下个季度才到账。声誉 +1。`);
  } else {
    S.cash += pay;
    await say('narr', `《${title}》交付了,客户付款 ${yen(pay)}。声誉 +1。`);
  }
}

async function doWork() {
  useTime(3); S.works++; S.rep += 2; S.cash -= 500; S.timeOwn += 3;
  await say('narr', `你做完了《${pick(WORK_TITLES)}》。没有人付钱,但它是你自己的作品。作品 +1,声誉 +2,材料费 ${yen(500)}。`);
}

async function doApply() {
  useTime(2); S.applied = true;
  const p = clamp(0.15 + S.rep * 0.03 + S.works * 0.06, 0.1, 0.8);
  if (chance(p)) {
    S.cash += 8000; S.rep += 3;
    await say('narr', `申请通过了。基金给了 ${yen(8000)},声誉 +3。(命中率约 ${Math.round(p * 100)}%)`);
  } else {
    await say('narr', `这次没有通过。评审说方案有意思,但作品还不够成熟。(命中率约 ${Math.round(p * 100)}%)`);
  }
}

async function showLedger() {
  const pend = S.pending.reduce((a, p) => a + p.amount, 0);
  const fixed = FIXED + (S.assistant ? ASSIST : 0);
  const interest = real() && S.debt > 0 ? Math.round(S.debt * 0.05) : 0;
  await say('narr',
    `现金 ${yen(S.cash)}  ·  个人安全垫 ${yen(S.buffer)}${S.debt ? `  ·  个人债务 ${yen(S.debt)}` : ''}\n` +
    `待到账 ${yen(pend)}\n` +
    `每季固定支出 ${yen(fixed)}${interest ? `,另有利息 ${yen(interest)}` : ''}\n` +
    `商单 ${S.gigs} 个 · 自己的作品 ${S.works} 件 · 买断版权 ${S.soldIP} 次` +
    (inFest() && S.fest
      ? `\nF'est Vie 单品 ${S.fest.products} 件 · 进账 ${yen(S.fest.sales)}` +
        (inWeek() ? `\n这一周:上架 ${S.fest.listed ? '已标价' : '还没有'} · 来客 ${S.fest.visit === 'none' ? '还没接待' : '接待过'}` : '') +
        (inMonth() ? `\n这个月:${{ own: '只做自己喜欢的', stay: '照定调继续', sell: '先推货' }[S.fest.aim] || ''} · 新做 ${S.fest.monthMade.length} · 给人看 ${S.fest.monthShows ? '有' : '还没有'}` : '')
      : ''));
}

/* ====================================================== events */
const EVENTS = {
  buyout: {
    title: '版权买断', who: 'client', name: '品牌方 · 林总监',
    cond: () => true,
    pages: ['我们看了你的实时视觉作品,很喜欢。', '有个新品发布会想用一套类似的装置内容,预算 ¥10,000。'],
    ask: '不过合同要买断版权,作品归品牌方所有。你怎么答?',
    choices: [
      { label: '接受买断', hint: '+¥10,000,时间 -3,版权归对方',
        run() { S.cash += 10000; S.gigs++; S.soldIP++; S.rep += 1; useTime(3); S.timeClient += 3;
          return ['你签了合同,钱当天到账。不过这批作品以后不能放进你自己的作品集。']; } },
      { label: '谈判:保留版权,价格降到 ¥6,000', hint: '约 55% 成功;失败则客户离开,时间 -1',
        run() {
          if (chance(0.55)) { S.cash += 6000; S.works++; S.gigs++; S.rep += 1; useTime(3); S.timeClient += 3;
            return ['对方同意了。钱少了,但作品留在你手里。作品 +1。']; }
          useTime(1);
          return ['对方说预算和流程都定了,没法改。这个单子没谈成,白花了一点时间。'];
        } },
      { label: '拒绝', hint: '没有变化',
        run() { return ['你把机会让给了别人。账上没变,心里踏实了点。']; } },
    ],
  },

  gpu: {
    title: '设备故障', who: 'narr',
    cond: () => true,
    pages: ['渲染到一半,笔记本的显卡突然黑屏了。散热口飘出一股焦味。'],
    ask: '设备要怎么处理?',
    choices: [
      { label: '送去修', hint: '-¥3,000', enabled: () => S.cash >= 3000,
        run() { S.cash -= 3000; return ['修好了,继续用。']; } },
      { label: '换新机器', hint: '-¥12,000,以后每季度 +1 时间点', enabled: () => S.cash >= 12000,
        run() { S.cash -= 12000; S.boost += 1; S.time += 1; return ['新机器渲染快多了,每季度能多出 1 个时间点。']; } },
      { label: '先凑合用', hint: '不花钱,本季度时间 -2',
        run() { useTime(2); return ['你用核显硬撑着渲染,慢得像在等一场雨停。本季度时间 -2。']; } },
    ],
  },

  hire: {
    title: '第一个帮手', who: 'friend', name: '朋友 · 阿宁',
    cond: () => !S.assistant,
    pages: ['我最近有空,可以来帮你做 TouchDesigner 的活。', '我不想白帮忙,每季度 ¥4,000 就行。你每季度能多出 2 个时间点。'],
    ask: '要不要请他?',
    choices: [
      { label: '请他做长期助理', hint: '每季度 -¥4,000,时间点上限 +2',
        run() { S.assistant = true; S.time += 2; return ['阿宁坐到了你旁边的桌子。工作室不再只有你一个人。']; } },
      { label: '只请他做这一个季度的项目', hint: '一次性 -¥2,000,本季度 +2 时间点', enabled: () => S.cash >= 2000,
        run() { S.cash -= 2000; S.time += 2; return ['阿宁帮你把积压的活清了一批。本季度时间 +2。']; } },
      { label: '先不请', hint: '维持现状',
        run() { return ['你说再等等。阿宁笑了笑,说随时找他。']; } },
    ],
  },

  install: {
    title: '艺术节装置', who: 'curator', name: '策展人 · 周',
    cond: () => true,
    pages: ['艺术节想邀请你做一件互动装置,放在主展厅。',
      '制作费需要你先垫付 ¥20,000,展后补贴 ¥28,000,还有展位和宣传。',
      '补贴要到下个季度才发,主办方的预算有一定风险。'],
    ask: '你打算怎么做?',
    choices: [
      { label: '公司现金垫付', hint: '-¥20,000 现金', enabled: () => S.cash >= 20000,
        run() { S.cash -= 20000; return installOutcome(); } },
      { label: '向机构贷款 ¥20,000',
        hint: '', // filled in below
        run() { if (real()) S.debt += 20000; return installOutcome(); } },
      { label: '做缩小版', hint: '-¥6,000,时间 -2,补贴 ¥9,000,几乎没有风险', enabled: () => S.cash >= 6000,
        run() { S.cash -= 6000; useTime(2); S.pending.push({ amount: 9000, label: '艺术节(缩小版)' }); S.works++; S.rep += 2; S.timeOwn += 2;
          return ['你把装置缩小成一面互动墙。补贴 ¥9,000 下个季度到账。作品 +1,声誉 +2。']; } },
      { label: '婉拒', hint: '没有变化',
        run() { return ['你说时间和钱都不够。周老师说下次还找你。']; } },
    ],
  },

  viral: {
    title: '作品出圈', who: 'brand', name: '品牌 · 小夏',
    cond: () => S.works >= 2,
    pages: ['你的作品在社交平台被转发了很多次。', '一个潮流品牌来问联名的事。'],
    ask: '怎么处理这个机会?',
    choices: [
      { label: '做联名', hint: '+¥6,000,时间 -2,声誉 +1',
        run() { S.cash += 6000; S.gigs++; S.rep += 1; useTime(2); S.timeClient += 2; return ['联名款上线了。钱到手,风格也被对方改掉了一些。']; } },
      { label: '保持低调,继续做自己的', hint: '声誉 +2',
        run() { S.rep += 2; return ['你没有回复。热度慢慢退去,留下了一批关注你的人。']; } },
      { label: '趁势办一个线上展', hint: '-¥1,000,时间 -2,声誉 +4', enabled: () => S.cash >= 1000,
        run() { S.cash -= 1000; useTime(2); S.timeOwn += 2; S.rep += 4; return ['线上展做得很快,来看展的人比预想的多。声誉 +4。']; } },
    ],
  },

  seoul: {
    title: '首尔的公开征集', who: 'friend', name: '朋友',
    cond: () => true,
    pages: ['首尔有个独立展览在公开征集,要交作品和一页方案。', '报名费 ¥1,500。我觉得你的作品很适合。'],
    ask: '要报名吗?',
    choices: [
      { label: '报名', hint: '-¥1,500,时间 -1,入选可得补助 ¥5,000', enabled: () => S.cash >= 1500,
        run() {
          S.cash -= 1500; useTime(1);
          const p = clamp(0.2 + S.works * 0.08 + S.rep * 0.02, 0.2, 0.75);
          if (chance(p)) { S.cash += 5000; S.rep += 4; return [`入选了。补助 ${yen(5000)} 到账,声誉 +4。`]; }
          return ['这次没有入选。不过你顺便把作品集整理了一遍,下次会更顺。'];
        } },
      { label: '不报名', hint: '没有变化',
        run() { return ['你把链接存起来了。说不定下次。']; } },
    ],
  },
};

function installOutcome() {
  useTime(3); S.timeOwn += 3; S.works++;
  const roll = Math.random();
  if (roll < 0.6) {
    S.pending.push({ amount: 28000, label: '艺术节补贴' }); S.rep += 4;
    return ['展出很成功,有人在装置前站了很久。补贴 ¥28,000 将在下个季度到账。作品 +1,声誉 +4。'];
  }
  if (roll < 0.85 || !real()) {
    S.pending.push({ amount: 16000, label: '艺术节补贴(缩水)' }); S.rep += 3;
    return ['主办方砍了预算,补贴只剩 ¥16,000,下个季度到账。装置还是展出了。作品 +1,声誉 +3。'];
  }
  S.rep += 2;
  return ['主办方资金出了问题,补贴取消了。装置展出了,但这笔钱没有了。作品 +1,声誉 +2。'];
}

function pickEvent() {
  const q = S.quarter;
  let pool;
  if (q === 1) pool = ['buyout', 'gpu', 'hire'];
  else if (q === 2) pool = ['install'];
  else pool = ['hire', 'gpu', 'buyout', 'viral', 'seoul'];
  const ok = (id) => !S.seen.includes(id) && EVENTS[id].cond();
  let list = pool.filter(ok);
  if (!list.length) list = Object.keys(EVENTS).filter(ok);
  if (!list.length) return null;
  const id = pick(list);
  S.seen.push(id);
  return id;
}

async function runEvent(id) {
  const ev = EVENTS[id];
  for (const t of ev.pages) await say(ev.who, t, ev.name);
  const opts = ev.choices.map((c) => {
    let hint = c.hint;
    if (id === 'install' && c.label.startsWith('向机构贷款')) {
      hint = real() ? '需要你个人担保,年底前要还,每季度 5% 利息' : '轻松模式:没有个人担保';
    }
    return { label: c.label, hint, enabled: c.enabled ? c.enabled() : true };
  });
  const i = await choose(ev.who, ev.ask, opts, ev.name);
  const lines = ev.choices[i].run();
  S.log.push(`第${S.quarter}季度 · ${ev.title}:${ev.choices[i].label}`);
  for (const t of lines) await say('narr', t);
}

/* ====================================================== quarter flow */
async function startQuarter() {
  if (S.quarter === 1 && S.log.length === 0) {
    await say('narr', '2027 年 1 月。SPARK!E 还只有你一个人,一台笔记本,和一些没做完的想法。');
    await say('narr', `今年的目标:现金 ≥ ${yen(GOAL.cash)}、声誉 ≥ ${GOAL.rep}、作品 ≥ ${GOAL.works}。做到就能在年底开张 F'est Vie。`);
    await say('narr', real()
      ? '真实模式:钱不够时会动用你的个人安全垫;贷款需要你个人担保。公司可以倒,但别让债落到自己头上。'
      : '轻松模式:现金不会见底,没有个人担保。慢慢看故事就好。');
  } else {
    await say('narr', `${S.year} 年 第 ${S.quarter} 季度开始。`);
  }
  if (S.pending.length) {
    const total = S.pending.reduce((a, p) => a + p.amount, 0);
    const names = S.pending.map((p) => p.label).join('、');
    S.pending = [];
    S.cash += total;
    await say('narr', `上个季度拖着的款项到账了:${names},共 ${yen(total)}。`);
  }
  const id = pickEvent();
  if (id) await runEvent(id);
  S.phase = 'plan';
}

async function planPhase() {
  for (;;) {
    save();
    if (S.time < 2) setPrompt('这个季度的时间用完了。可以看看账本,或者结束本季度。');
    else setPrompt(`${S.year} 年第 ${S.quarter} 季度。还有 ${S.time} 个时间点。要做什么?`);
    updateCmds(true);
    const cmd = await waitCmd();
    updateCmds(false);
    if (cmd === 'ledger') { await showLedger(); continue; }
    if (cmd === 'end') {
      if (S.time >= 3) {
        const i = await choose('narr', `还有 ${S.time} 个时间点没用。现在结束本季度吗?`, [{ label: '结束本季度' }, { label: '再想想' }]);
        if (i === 1) continue;
      }
      return;
    }
    if (cmd === 'gig') await doGig();
    else if (cmd === 'work') await doWork();
    else if (cmd === 'apply') await doApply();
  }
}

async function settle() {
  const fixed = FIXED + (S.assistant ? ASSIST : 0);
  const interest = real() && S.debt > 0 ? Math.round(S.debt * 0.05) : 0;
  S.cash -= fixed + interest;
  await say('narr', `季度结算。固定支出 ${yen(fixed)}${interest ? `,贷款利息 ${yen(interest)}` : ''}。现金剩余 ${yen(S.cash)}。`);

  if (S.cash < 0) {
    if (real()) {
      const take = Math.min(S.buffer, -S.cash);
      S.buffer -= take; S.cash += take;
      if (take > 0) await say('narr', `账上的钱不够,你动用了个人安全垫 ${yen(take)}。安全垫剩余 ${yen(S.buffer)}。`);
      if (S.cash < 0) return 'bankrupt';
    } else {
      const gap = -S.cash; S.cash = 0;
      await say('narr', `(轻松模式)现金见底了,有人悄悄补上了 ${yen(gap)} 的缺口。`);
    }
  }
  if (S.quarter >= 4) return 'yearend';
  S.quarter++; S.time = maxTime(); S.applied = false; S.phase = 'start';
  save();
  return null;
}

/* ====================================================== F'est Vie opening season */
const PRODUCT_TITLES = {
  pure: ['变色玻璃小灯', '一版窗边画', '素色亚麻桌旗'],
  steady: ['雨停之前 · 香氛', '编号陶瓷杯', '门把小铃'],
  cash: ['三色香薰蜡烛', '图案帆布袋', '明信片一组'],
};

function emptyFest() {
  return {
    products: 0, popups: 0, collab: 'none', stance: null, sales: 0, made: [], broke: false, brokeAt: null,
    listed: false, visit: 'none', letter: null, weekSales: 0,
    aim: null, aimFrom: null, monthMade: [], monthShows: 0, monthShownGoods: false,
    monthPhotos: false, photosFirst: false, monthSales: 0,
  };
}

function beginFest() {
  S.line = 'fest';
  S.phase = 'fest-start';
  S.time = festTime();
  S.fest = emptyFest();
  save();
}

function takeProductTitle() {
  const pool = PRODUCT_TITLES[S.fest.stance] || PRODUCT_TITLES.steady;
  const left = pool.filter((t) => !S.fest.made.includes(t));
  return pick(left.length ? left : pool);
}

function collabChance() {
  const f = S.fest;
  let p = 0.22 + f.products * 0.16 + Math.min(S.rep, 30) * 0.008;
  if (f.stance === 'pure') p -= 0.06;
  if (f.stance === 'cash') p += 0.14;
  return clamp(p, 0.18, 0.86);
}

async function startFest() {
  if (!S.fest) S.fest = emptyFest();
  await say('narr', '2027 年四个季度都走完了。现金、声誉、作品,三条都过了线。');
  await say('narr', 'SPARK!E 还在这间屋子里。敲门的人说,想谈下一条业务线。');
  await say('buyer', '我做生活器物的选品。你的画面,我想让它们住进别人家里。', '买手 · 裴');
  await say('buyer', '名字我写好了:F\'est Vie。生活美学部。不是再接一单发布会。', '买手 · 裴');
  await say('buyer', '开张季的时间要另算,基础 8 个点。做单品、办快闪,或者去谈联名。', '买手 · 裴');
  await say('buyer', `季末有一笔 ${yen(FEST_FEE)} 的杂费,是场地和打样的零头。`, '买手 · 裴');
  const stanceOpts = [
    { label: '只做自己喜欢的', hint: '卖得慢,声誉涨得快,联名更挑' },
    { label: '好卖,也耐看', hint: '回款和样子都留一点' },
    { label: '先做能回款的', hint: '卖得快,样子普通,联名更好谈' },
  ];
  const i = await choose('buyer', '第一件东西,你想怎么定调?', stanceOpts, '买手 · 裴');
  S.fest.stance = ['pure', 'steady', 'cash'][i];
  S.log.push(`F'est Vie · 定调:${stanceOpts[i].label}`);
  const follow = [
    '裴点了点头。这一季别做讨好货架的东西。',
    '裴说,这样最适合第一季:好看,也有人愿意付钱。',
    '裴没反对。她说回款能让这条线活过第一季,颜色的事以后再拧。',
  ][i];
  await say('narr', follow);
  const total = festTime();
  if (S.assistant && S.boost) {
    await say('narr', `阿宁还在,新机器也在。开张季一共 ${total} 个时间点,三件事排得下。`);
  } else if (S.assistant) {
    await say('narr', `阿宁说他可以留下来搬货。开张季一共 ${total} 个时间点。`);
  } else if (S.boost) {
    await say('narr', `新机器这里也能用。开张季一共 ${total} 个时间点。`);
  } else {
    await say('narr', '就你一个人,8 个时间点。三件事里,总有一件要放到以后。');
  }
  S.phase = 'fest-plan';
  S.time = total;
  save();
}

async function doFestProduct() {
  useTime(3);
  S.cash -= PRODUCT_COST;
  const title = takeProductTitle();
  const stance = S.fest.stance;
  S.fest.products++;
  S.fest.made.push(title);
  const repGain = stance === 'pure' ? 2 : stance === 'cash' ? 0 : 1;
  S.rep += repGain;
  const saleP = stance === 'pure' ? 0.45 : stance === 'cash' ? 0.82 : 0.64;
  let sale = 0;
  if (chance(saleP)) {
    const range = stance === 'pure' ? [15, 30] : stance === 'cash' ? [30, 50] : [20, 40];
    sale = rnd(range[0], range[1]) * 100;
    S.cash += sale;
    S.fest.sales += sale;
  }
  S.log.push(`F'est Vie · 单品:「${title}」`);
  const repText = repGain ? `,声誉 +${repGain}` : ',声誉没变';
  if (sale) {
    await say('narr', `你做出了「${title}」。材料费 ${yen(PRODUCT_COST)}。当天卖掉,收回 ${yen(sale)}${repText}。`);
  } else if (stance === 'cash') {
    await say('narr', `你做出了「${title}」。材料费 ${yen(PRODUCT_COST)}。样子比较普通,暂时没人买${repText}。`);
  } else {
    await say('narr', `你做出了「${title}」。材料费 ${yen(PRODUCT_COST)}。先放在架子上,还没有人买${repText}。`);
  }
}

async function doFestPopup() {
  useTime(4);
  S.cash -= POPUP_COST;
  const f = S.fest;
  f.popups++;
  let pay;
  let repGain;
  if (f.products <= 0) {
    pay = rnd(8, 15) * 100;
    repGain = 1;
  } else {
    pay = rnd(22, 36) * 100 + f.products * 1000;
    if (f.stance === 'pure') pay = Math.round(pay * 0.8);
    if (f.stance === 'cash') pay += 800;
    repGain = f.stance === 'pure' ? 3 : 2;
  }
  S.cash += pay;
  f.sales += pay;
  S.rep += repGain;
  S.log.push('F\'est Vie · 快闪');
  if (f.products <= 0) {
    await say('narr', `快闪摆在商场角落,场地费 ${yen(POPUP_COST)}。桌上几乎没有货,只卖了 ${yen(pay)}。声誉 +${repGain}。`);
  } else {
    await say('narr', `快闪摆在商场角落,场地费 ${yen(POPUP_COST)}。来的人拿起了你的东西,现场卖了 ${yen(pay)}。声誉 +${repGain}。`);
  }
}

async function doFestCollab() {
  useTime(2);
  const p = collabChance();
  const pct = Math.round(p * 100);
  const stance = S.fest.stance;
  if (!chance(p)) {
    S.fest.collab = 'fail';
    S.log.push('F\'est Vie · 联名:没谈成');
    await say('narr', `家居品牌把样品带走了,说下一季再看。这 2 个时间点没有换成合同。(命中率约 ${pct}%)`);
    return;
  }
  S.fest.collab = 'won';
  let pay;
  let repGain;
  let detail;
  if (stance === 'pure') {
    pay = 6000; repGain = 3; detail = '他们想改配色,你没让。';
  } else if (stance === 'cash') {
    pay = 10000; repGain = 1; detail = '包装换成了他们的主色。';
  } else {
    pay = 8000; repGain = 2; detail = '包装上有你的名字,也有他们的。';
  }
  S.rep += repGain;
  S.fest.sales += pay;
  S.log.push('F\'est Vie · 联名:谈成');
  if (real() && chance(0.3)) {
    S.pending.push({ amount: pay, label: 'F\'est Vie 联名' });
    await say('narr', `联名谈成了。${detail}合同 ${yen(pay)},声誉 +${repGain}。对方按月结,钱要到本季结算才进账。(命中率约 ${pct}%)`);
  } else {
    S.cash += pay;
    await say('narr', `联名谈成了。${detail}合同 ${yen(pay)} 到账,声誉 +${repGain}。(命中率约 ${pct}%)`);
  }
}

async function festPlan() {
  for (;;) {
    save();
    if (S.time < 2) setPrompt('开张季的时间用完了。可以看看账本,或者结束开张季。');
    else setPrompt(`F'est Vie 开张季,还有 ${S.time} 个时间点。\n单品 ${yen(PRODUCT_COST)} / 3 点 · 快闪 ${yen(POPUP_COST)} / 4 点,限一次 · 联名 2 点,限一次。`);
    updateCmds(true);
    const cmd = await waitCmd();
    updateCmds(false);
    if (cmd === 'ledger') { await showLedger(); continue; }
    if (cmd === 'end') {
      if (S.time >= 3) {
        const i = await choose('narr', `还有 ${S.time} 个时间点没用。开张季现在就收吗?`, [
          { label: '结束开张季' },
          { label: '再做一点' },
        ]);
        if (i === 1) continue;
      }
      return;
    }
    if (cmd === 'gig') await doFestProduct();
    else if (cmd === 'work') await doFestPopup();
    else if (cmd === 'apply') await doFestCollab();
  }
}

async function settleFest() {
  const f = S.fest;
  let react;
  if (f.products && f.popups) react = '裴在快闪的桌子边站了一会儿。她说,这已经像一个部门了。';
  else if (f.collab === 'won' && f.products) react = '裴看了看合同,又看了看架子。她说,货是你的,牌子可以一起用。';
  else if (f.products) react = '裴看着架子上的东西,说,有货,这条线就成立。';
  else if (f.popups) react = '裴说,人来过了。下次把能卖掉的东西一起带上。';
  else if (f.collab === 'won') react = '裴说,合同比货先到。下一件东西得是你自己的。';
  else if (f.collab === 'fail') react = '裴说,没谈成也正常。名字先留在门上。';
  else react = '裴没催你。她把写着 F\'est Vie 的纸留在桌上,说名字可以先占着。';
  await say('buyer', react, '买手 · 裴');

  if (S.pending.length) {
    const total = S.pending.reduce((a, p) => a + p.amount, 0);
    const names = S.pending.map((p) => p.label).join('、');
    S.pending = [];
    S.cash += total;
    await say('narr', `开张季里拖着的款项到账了:${names},共 ${yen(total)}。`);
  }
  S.cash -= FEST_FEE;
  await say('narr', `开张季结算。杂费 ${yen(FEST_FEE)}。现金剩余 ${yen(S.cash)}。`);
  if (S.cash < 0) {
    if (real()) {
      const take = Math.min(S.buffer, -S.cash);
      S.buffer -= take;
      S.cash += take;
      if (take > 0) await say('narr', `账上的钱不够,你动用了个人安全垫 ${yen(take)}。安全垫剩余 ${yen(S.buffer)}。`);
      if (S.cash < 0) {
        f.broke = true;
        await say('narr', '安全垫也用完了。F\'est Vie 的牌子还在,账上是空的。');
      }
    } else {
      const gap = -S.cash;
      S.cash = 0;
      await say('narr', `(轻松模式)现金见底了,有人悄悄补上了 ${yen(gap)} 的缺口。`);
    }
  }
  S.phase = 'fest-end';
}

function shelfUnit() {
  const stance = S.fest.stance;
  if (stance === 'pure') return 900;
  if (stance === 'cash') return 2000;
  return 1400;
}

function shelfPayout() {
  const f = S.fest;
  let pay = f.products * shelfUnit();
  if (f.popups) pay += 1200;
  if (f.collab === 'won') pay += 800;
  return pay;
}

function weekVisitor() {
  const f = S.fest;
  if (f.collab === 'won') return 'brand';
  if (f.collab === 'fail') return 'junior';
  if (f.products > 0 && f.popups) return 'mall';
  if (f.products > 0) return 'neighbor';
  return 'passer';
}

async function openWeek() {
  S.phase = 'fest-week';
  S.time = WEEK_TIME;
  save();
  await say('buyer', '杂费结完了。牌子可以留在门上。', '买手 · 裴');
  await say('buyer', '这一周我不帮你排期。把开张季留下的东西,变成能继续的生意。', '买手 · 裴');
  const kept = (S.assistant || S.boost) ? '这一周不再加助理和机器的时间。' : '';
  await say('narr', `${kept}标价上架要 2 点,接待来客要 2 点,给裴回信要 1 点。一共 ${WEEK_TIME} 点,三件里总有一件做不完。`);
}

async function doWeekList() {
  useTime(2);
  const pay = shelfPayout();
  const repGain = S.fest.stance === 'pure' ? 2 : S.fest.stance === 'cash' ? 0 : 1;
  S.cash += pay;
  S.fest.sales += pay;
  S.fest.weekSales += pay;
  S.fest.listed = true;
  S.rep += repGain;
  S.log.push(`F'est Vie · 上架:卖出 ${yen(pay)}`);
  const repText = repGain ? `,声誉 +${repGain}` : ',声誉没变';
  await say('narr', `你给架子上的东西写了价签。这一周卖出 ${yen(pay)}${repText}。`);
}

async function noteVisit(code, line, logLine) {
  S.fest.visit = code;
  S.log.push(logLine);
  await say('narr', line);
}

async function visitShelf(who, name, opener, unit) {
  await say(who, opener, name);
  const pay = unit + S.fest.products * 400;
  const i = await choose(who, '对方看着架子上的东西。', [
    { label: '按这个价钱卖', hint: `+${yen(pay)}` },
    { label: '送给对方', hint: '声誉 +2,不收钱' },
    { label: '约下周再来', hint: '先留一个联系方式' },
  ], name);
  if (i === 0) {
    S.cash += pay;
    S.fest.sales += pay;
    S.fest.weekSales += pay;
    const how = S.fest.listed ? `${name}看了价签,又定了一件` : `${name}从架子上拿走一件`;
    await noteVisit('sold', `${how},付了 ${yen(pay)}。`, `F'est Vie · 来客:卖出 ${yen(pay)}`);
  } else if (i === 1) {
    S.rep += 2;
    await noteVisit('gift', `你把一件东西递给了${name}。没有收钱。声誉 +2。`, 'F\'est Vie · 来客:送出一件');
  } else {
    await noteVisit('later', `${name}留下了联系方式。这周没有成交。`, 'F\'est Vie · 来客:约了下周');
  }
}

async function visitBrand() {
  await say('brand', '包装我看了。标志再大一号,渠道更好铺。', '联名品牌 · 编辑');
  const i = await choose('brand', '开张这一周,包装要不要改?', [
    { label: '标志加大', hint: '+¥2,500,声誉 -1' },
    { label: '两个名字一样大', hint: '+¥800,声誉 +1' },
    { label: '包装不改', hint: '声誉 +2,不加钱' },
  ], '联名品牌 · 编辑');
  if (i === 0) {
    S.cash += 2500;
    S.fest.sales += 2500;
    S.fest.weekSales += 2500;
    S.rep = Math.max(0, S.rep - 1);
    await noteVisit('logo', '对方的标志大了一号。这周多进账 ¥2,500,声誉 -1。', 'F\'est Vie · 来客:标志加大');
  } else if (i === 1) {
    S.cash += 800;
    S.fest.sales += 800;
    S.fest.weekSales += 800;
    S.rep += 1;
    await noteVisit('share', '包装上两个名字一样大。进账 ¥800,声誉 +1。', 'F\'est Vie · 来客:名字并列');
  } else {
    S.rep += 2;
    await noteVisit('refuse', '包装还是你原来的样子。没有多收钱。声誉 +2。', 'F\'est Vie · 来客:不改包装');
  }
}

async function visitJunior() {
  await say('brand', '上次样品我们退回去了。如果还有一件,我可以再看一眼。', '品牌助理');
  const hasGoods = S.fest.products > 0;
  const i = await choose('brand', '要再给一次样品吗?', [
    { label: '再给一件样品', hint: hasGoods ? '约 45% 拿下一小单' : '架子上没有货' },
    { label: '谢谢,先不做', hint: '声誉 +1' },
  ], '品牌助理');
  if (i === 1) {
    S.rep += 1;
    await noteVisit('quiet', '你谢过了对方。这一周不做联名。声誉 +1。', 'F\'est Vie · 来客:先不做');
    return;
  }
  if (!hasGoods) {
    await noteVisit('nosample', '你打开架子,里面是空的。对方点点头,走了。', 'F\'est Vie · 来客:没有样品');
    return;
  }
  if (chance(0.45)) {
    S.cash += 4000;
    S.fest.sales += 4000;
    S.fest.weekSales += 4000;
    S.rep += 1;
    await noteVisit('retry-won', '对方留下了一小单,¥4,000 到账。声誉 +1。(命中率约 45%)', 'F\'est Vie · 来客:小单谈成');
  } else {
    await noteVisit('retry-lost', '对方又看了一眼,还是说再等等。(命中率约 45%)', 'F\'est Vie · 来客:还是没谈成');
  }
}

async function visitPasser() {
  await say('friend', 'F\'est Vie 是咖啡馆吗?我找了半天菜单。', '路过的人');
  const i = await choose('friend', '对方还站在门口。', [
    { label: '解释这是做什么的', hint: '声誉 +1' },
    { label: '请对方坐下聊聊', hint: '-¥200,声誉 +2', enabled: S.cash >= 200 },
    { label: '指一下旁边的店', hint: '没有变化' },
  ], '路过的人');
  if (i === 0) {
    S.rep += 1;
    await noteVisit('explain', '你说这里做能放进家里的东西,不卖咖啡。声誉 +1。', 'F\'est Vie · 来客:解释了招牌');
  } else if (i === 1) {
    S.cash -= 200;
    S.rep += 2;
    await noteVisit('tea', '你花了 ¥200 请对方坐下来。对方记住了这个名字。声誉 +2。', 'F\'est Vie · 来客:坐下来聊了');
  } else {
    await noteVisit('point', '你往旁边指了指。对方道了谢,去找菜单了。', 'F\'est Vie · 来客:指了旁边');
  }
}

async function doWeekVisit() {
  useTime(2);
  const kind = weekVisitor();
  if (kind === 'brand') await visitBrand();
  else if (kind === 'junior') await visitJunior();
  else if (kind === 'mall') {
    await visitShelf('client', '商场客人', '快闪那天我拿起来看过。这周还在卖吗?', 1200);
  } else if (kind === 'neighbor') {
    await visitShelf('friend', '邻居', '我住楼上。门口的新牌子是你的吗?', 600);
  } else await visitPasser();
}

async function doWeekLetter() {
  useTime(1);
  const i = await choose('buyer', '裴不在屋里。信只有三句,寄出一句。', [
    { label: '下一批只做我喜欢的', hint: '声誉 +1' },
    { label: '照这一季的定调继续', hint: '不改方向' },
    { label: '先把架子上的卖掉', hint: '先清库存' },
  ], '买手 · 裴');
  S.fest.letter = ['own', 'stay', 'sell'][i];
  const follow = [
    '你写下:下一批只做自己喜欢的。声誉 +1。',
    '你写下:照这一季的定调继续。方向没改。',
    '你写下:先把架子上的东西卖掉,再做下一批。',
  ][i];
  if (i === 0) S.rep += 1;
  S.log.push(`F'est Vie · 给裴的信:${['只做自己喜欢的', '照定调继续', '先清库存'][i]}`);
  await say('narr', follow);
}

async function weekPlan() {
  for (;;) {
    save();
    if (S.time < 1) setPrompt('这一周的时间用完了。可以看看账本,或者去到月末。');
    else setPrompt(`开张后的第一周,还有 ${S.time} 个时间点。\n标价上架 2 点 · 接待来客 2 点 · 给裴写信 1 点。`);
    updateCmds(true);
    const cmd = await waitCmd();
    updateCmds(false);
    if (cmd === 'ledger') { await showLedger(); continue; }
    if (cmd === 'end') {
      if (S.time >= 2) {
        const i = await choose('narr', `还有 ${S.time} 个时间点没用。这一周现在就收,去到月末吗?`, [
          { label: '去到月末' },
          { label: '再做一点' },
        ]);
        if (i === 1) continue;
      }
      return;
    }
    if (cmd === 'gig') await doWeekList();
    else if (cmd === 'work') await doWeekVisit();
    else if (cmd === 'apply') await doWeekLetter();
  }
}

const VISIT_LINE = {
  sold: '上门的人付了钱,把东西带走了',
  gift: '你把一件东西送给了上门的人',
  later: '你约上门的人下周再来',
  logo: '联名包装上,对方的标志更大了',
  share: '联名包装上,两个名字一样大',
  refuse: '你没让对方改包装',
  'retry-won': '上次没谈成的品牌,又拿了一小单',
  'retry-lost': '你又递了一次样品,对方还是没要',
  nosample: '架子是空的,对方没有再看样品',
  quiet: '你谢过了上次的品牌,这一周不做联名',
  explain: '有人以为这是咖啡馆,你解释了招牌',
  tea: '你留上门的人坐了一会儿',
  point: '有人找错了门,你指了旁边的店',
};

function makeCost() {
  return S.fest.aim === 'sell' ? RESTOCK_COST : PRODUCT_COST;
}

function showCost() {
  const aim = S.fest.aim;
  if (aim === 'own') return 0;
  if (aim === 'sell') return 400;
  return 600;
}

const MONTH_TITLES = {
  own: ['手感釉小碟', '只做一只的木勺', '窗光布样'],
  stay: {
    pure: ['另一块变色玻璃', '第二版窗边画', '更深的亚麻'],
    steady: ['同一支香的补充', '第二只编号杯', '另一枚门把铃'],
    cash: ['同一组蜡烛', '同样图案的袋子', '加印的明信片'],
  },
  sell: ['补货的三支蜡烛', '好卖的那只袋子', '价签旁的小套装'],
};

function resolveAim(f) {
  if (f.letter) return { aim: f.letter, from: 'letter' };
  const aim = f.stance === 'pure' ? 'own' : f.stance === 'cash' ? 'sell' : 'stay';
  return { aim, from: 'pei' };
}

function takeMonthTitle() {
  const f = S.fest;
  if (f.aim === 'sell' && f.made.length) {
    const base = f.made.find((t) => !String(t).startsWith('补货 · ')) || f.made[0];
    return `补货 · ${base}`;
  }
  if (f.aim === 'stay') return pick(MONTH_TITLES.stay[f.stance] || MONTH_TITLES.stay.steady);
  if (f.aim === 'own') return pick(MONTH_TITLES.own);
  return pick(MONTH_TITLES.sell);
}

function showPay() {
  const f = S.fest;
  const bonus = f.photosFirst ? 1 : 0;
  if (f.aim === 'own') {
    if (f.products < 1) return 0;
    return 500 + f.products * 200 + bonus * 400;
  }
  if (f.aim === 'sell') {
    if (f.products < 1) return 200;
    return 700 + f.products * 450 + bonus * 700;
  }
  if (f.products < 1) return 300 + bonus * 200;
  return 900 + f.products * 250 + bonus * 500;
}

async function openMonth() {
  const f = S.fest;
  if (!f.aim) {
    const resolved = resolveAim(f);
    f.aim = resolved.aim;
    f.aimFrom = resolved.from;
  }
  S.phase = 'fest-month';
  S.time = MONTH_TIME;
  save();
  const fromPei = f.aimFrom === 'pei';
  const lines = {
    own: fromPei
      ? ['你没写信。我按你开张时的脾气写了一句。', '下一批还是只做你喜欢的。卖得慢没关系。']
      : ['信收到了。下一批只做你喜欢的。', '卖得慢没关系。别做成货架上随便的一件。'],
    stay: fromPei
      ? ['你没写信。我替你把这个月定下来了。', '照现在的定调,做到这个月末。']
      : ['信收到了。照这一季的定调继续。', '好看的留下,卖得动的也留下。我月末来看一次。'],
    sell: fromPei
      ? ['你没写信。那我按回款来排。', '这个月末先把能卖的推出去。']
      : ['信收到了。先把架子上的卖掉。', '这个月末适合清一批,不适合再开一条新的。'],
  }[f.aim];
  await say('buyer', lines[0], '买手 · 裴');
  await say('buyer', lines[1], '买手 · 裴');
  if (f.aim === 'sell' && f.products < 1) {
    await say('buyer', '架子上本来就没有多少货。要清,得先有东西。', '买手 · 裴');
  } else if (f.aim === 'sell' && f.listed) {
    await say('buyer', '价签已经写过了。月末再推一次,给没赶上的人。', '买手 · 裴');
  }
  const kept = (S.assistant || S.boost) ? '助理和机器这个月也不加。' : '';
  await say('narr', `${kept}第一个月末有 ${MONTH_TIME} 个时间点。做一件要 3 点,给人看要 3 点,拍照要 2 点。两件 3 点的做不完。月末还有一笔场地尾款 ${yen(MONTH_RENT)}。`);
  const aimName = { own: '只做自己喜欢的', stay: '照定调继续', sell: '先清库存' }[f.aim];
  S.log.push(`F'est Vie · 月末方向:${aimName}(${fromPei ? '裴替你定的' : '按信'})`);
}

async function doMonthMake() {
  useTime(3);
  const cost = makeCost();
  S.cash -= cost;
  const title = takeMonthTitle();
  const aim = S.fest.aim;
  S.fest.monthMade.push(title);
  S.fest.made.push(title);
  S.fest.products++;
  const repGain = aim === 'own' ? 2 : aim === 'sell' ? 0 : 1;
  const saleP = aim === 'own' ? 0.35 : aim === 'sell' ? 0.85 : 0.6;
  const sale = aim === 'own' ? 1600 : aim === 'sell' ? 3200 : 2400;
  S.rep += repGain;
  let sold = false;
  if (chance(saleP)) {
    sold = true;
    S.cash += sale;
    S.fest.sales += sale;
    S.fest.monthSales += sale;
  }
  S.log.push(`F'est Vie · 月末新做:「${title}」`);
  const repText = repGain ? `,声誉 +${repGain}` : ',声誉没变';
  const kind = aim === 'sell' ? '补了一批能卖的' : aim === 'own' ? '做了自己喜欢的一件' : '按这一季的定调做了一件';
  if (sold) {
    await say('narr', `你${kind}:「${title}」。材料 ${yen(cost)},当天卖掉,收回 ${yen(sale)}${repText}。(卖掉的概率约 ${Math.round(saleP * 100)}%)`);
  } else {
    await say('narr', `你${kind}:「${title}」。材料 ${yen(cost)}。先留在屋里${repText}。(卖掉的概率约 ${Math.round(saleP * 100)}%)`);
  }
}

async function doMonthShow() {
  useTime(3);
  const cost = showCost();
  if (cost) S.cash -= cost;
  const f = S.fest;
  const pay = showPay();
  f.monthShows = 1;
  f.monthShownGoods = f.products > 0;
  const fee = cost ? `场地 ${yen(cost)}。` : '';
  if (f.aim === 'own' && !f.monthShownGoods) {
    S.rep += 1;
    S.log.push('F\'est Vie · 月末给人看:屋里是空的');
    await say('narr', `${fee}你请了人来,屋里没有东西可看。人坐了一会儿就走了。声誉 +1。`);
    return;
  }
  if (f.aim === 'own') S.rep += 2;
  else if (f.aim === 'stay') S.rep += 1;
  if (pay) {
    f.sales += pay;
    f.monthSales += pay;
  }
  const photoNote = f.photosFirst ? '有人是看着照片来的。' : '';
  let how;
  if (f.aim === 'own') how = '人在屋里把东西拿起来看。';
  else if (f.aim === 'sell') how = f.monthShownGoods ? '你把库存又推了一次。' : '你去清库存,架子上几乎是空的。';
  else how = f.monthShownGoods ? '周末把东西摆出来半天。' : '周末摆了半天,货不多。';
  S.log.push(`F'est Vie · 月末给人看:${pay ? yen(pay) : '没有进账'}`);
  if (pay && real() && f.aim !== 'own' && chance(0.3)) {
    S.pending.push({ amount: pay, label: 'F\'est Vie 月末' });
    await say('narr', `${fee}${how}${photoNote}这笔 ${yen(pay)} 要到这个月末才进账。`);
    return;
  }
  if (pay) S.cash += pay;
  const got = pay ? `进账 ${yen(pay)}。` : '没有进账。';
  const repBit = f.aim === 'own' ? '声誉 +2。' : f.aim === 'stay' ? '声誉 +1。' : '';
  await say('narr', `${fee}${how}${photoNote}${got}${repBit}`);
}

async function doMonthPhoto() {
  useTime(2);
  S.cash -= PHOTO_COST;
  const f = S.fest;
  f.monthPhotos = true;
  const after = f.monthShows > 0;
  if (!after) f.photosFirst = true;
  let trickle = 0;
  let repGain = 0;
  if (f.aim === 'own') {
    repGain = 2;
    if (after) trickle = 400;
  } else if (f.aim === 'sell') {
    repGain = 0;
    if (after) trickle = 1200;
  } else {
    repGain = 1;
    if (after) trickle = 700;
  }
  S.rep += repGain;
  if (trickle) {
    S.cash += trickle;
    f.sales += trickle;
    f.monthSales += trickle;
  }
  S.log.push('F\'est Vie · 月末照片');
  const repText = repGain ? `声誉 +${repGain}。` : '声誉没变。';
  if (!after) {
    const focus = f.aim === 'sell' ? '价签也拍进去了。' : f.aim === 'own' ? '拍的是东西本身,没有拍价签。' : '照片里有东西,也有一个小小的价钱。';
    await say('narr', `你花 ${yen(PHOTO_COST)} 拍了一组。${focus}先发出去。${repText}等人来看的时候,会有人带着照片来。`);
    return;
  }
  const late = trickle ? `看过的人又转了一圈,收回 ${yen(trickle)}。` : '看过的人没有再因为照片回来。';
  await say('narr', `照片是给人看过之后才拍的。花了 ${yen(PHOTO_COST)}。${late}${repText}`);
}

async function monthPlan() {
  for (;;) {
    save();
    const aim = { own: '只做自己喜欢的', stay: '照定调继续', sell: '先把货推出去' }[S.fest.aim] || '';
    if (S.time < 2) setPrompt(`第一个月末的时间用完了。方向是${aim}。可以看看账本,或者写下结局。`);
    else setPrompt(`第一个月末,还有 ${S.time} 个时间点。方向:${aim}。\n做一件或补货 3 点 · 给人看 3 点 · 拍照 2 点。`);
    updateCmds(true);
    const cmd = await waitCmd();
    updateCmds(false);
    if (cmd === 'ledger') { await showLedger(); continue; }
    if (cmd === 'end') {
      if (S.time >= 2) {
        const i = await choose('narr', `还有 ${S.time} 个时间点没用。这个月现在就写下结局吗?`, [
          { label: '结束这个月' },
          { label: '再做一点' },
        ]);
        if (i === 1) continue;
      }
      return;
    }
    if (cmd === 'gig') await doMonthMake();
    else if (cmd === 'work') await doMonthShow();
    else if (cmd === 'apply') await doMonthPhoto();
  }
}

async function settleMonth() {
  if (S.pending.length) {
    const total = S.pending.reduce((a, p) => a + p.amount, 0);
    const names = S.pending.map((p) => p.label).join('、');
    S.pending = [];
    S.cash += total;
    await say('narr', `月末拖着的款项到账了:${names},共 ${yen(total)}。`);
  }
  S.cash -= MONTH_RENT;
  await say('narr', `第一个月末结算。场地尾款 ${yen(MONTH_RENT)}。现金剩余 ${yen(S.cash)}。`);
  if (S.cash < 0) {
    if (real()) {
      const take = Math.min(S.buffer, -S.cash);
      S.buffer -= take;
      S.cash += take;
      if (take > 0) await say('narr', `账上的钱不够,你动用了个人安全垫 ${yen(take)}。安全垫剩余 ${yen(S.buffer)}。`);
      if (S.cash < 0) {
        S.fest.broke = true;
        S.fest.brokeAt = 'month';
        await say('narr', '安全垫也用完了。F\'est Vie 的牌子还在,账上是空的。');
      }
    } else {
      const gap = -S.cash;
      S.cash = 0;
      await say('narr', `(轻松模式)现金见底了,有人悄悄补上了 ${yen(gap)} 的缺口。`);
    }
  }
  S.phase = 'fest-end';
}

function weekSentence(f) {
  const bits = [];
  if (f.listed) bits.push('第一周把架子标了价');
  if (VISIT_LINE[f.visit]) bits.push(VISIT_LINE[f.visit]);
  if (f.letter === 'own') bits.push('给裴的信里写着,下一批只做自己喜欢的');
  else if (f.letter === 'stay') bits.push('给裴的信里写着,照这一季的定调继续');
  else if (f.letter === 'sell') bits.push('给裴的信里写着,先把架子上的东西卖掉');
  if (!bits.length) return '开张后的第一周,你几乎没动。牌子还在门上。';
  const money = f.weekSales ? `这一周进账 ${yen(f.weekSales)}。` : '';
  return `${bits.join('。')}。${money}`;
}

function monthSentence(f) {
  if (!f.aim) return '';
  const fromPei = f.aimFrom === 'pei';
  const open = fromPei ? '你没写信,裴替你定了这个月。' : '裴回了信。';
  const aimLine = {
    own: fromPei ? '她让下一批只做你喜欢的。' : '她同意下一批只做你喜欢的。',
    stay: fromPei ? '她让这个月照定调继续。' : '她同意照这一季的定调继续。',
    sell: fromPei ? '她让这个月先把货推出去。' : '她同意先把架子上的东西卖掉。',
  }[f.aim] || '';
  const bits = [];
  if (f.monthMade.length) bits.push(`月末做了${f.monthMade.map((t) => `「${t}」`).join('、')}`);
  if (f.monthShows) {
    if (f.aim === 'own') bits.push(f.monthShownGoods ? '你请人来屋里看了东西' : '你请了人,屋里没有东西可看');
    else if (f.aim === 'sell') bits.push(f.monthShownGoods ? '你又清了一次库存' : '你去清库存,架子是空的');
    else bits.push(f.monthShownGoods ? '周末把东西摆出来给人看' : '周末摆了半天,货不多');
  }
  if (f.monthPhotos) bits.push(f.photosFirst ? '照片是先发出去的' : '照片是给人看过之后才拍的');
  const did = f.aim === 'sell' ? (f.monthShows && f.monthShownGoods) : f.monthMade.length > 0;
  const follow = did
    ? (fromPei ? '这个月末按裴写的做了。' : '这个月末按信里写的做了。')
    : (fromPei ? '裴写的方向,这个月末没有照做。' : '信里写的方向,这个月末没有照做。');
  const money = f.monthSales ? `月末进账 ${yen(f.monthSales)}。` : '';
  const made = bits.length ? `${bits.join('。')}。` : '';
  return `${open}${aimLine}${made}${follow}${money}`;
}

function festCopy() {
  const f = S.fest || emptyFest();
  const stanceLine = {
    pure: '这一季你只做自己喜欢的。',
    steady: '这一季你走了好卖也耐看的中间。',
    cash: '这一季你先保回款。',
  }[f.stance] || '';
  const bits = [];
  if (f.made.length) bits.push(`做出了${f.made.map((t) => `「${t}」`).join('、')}`);
  if (f.popups) bits.push(f.products ? '快闪上有人把东西拿起来看' : '快闪摆过,货还不多');
  if (f.collab === 'won') bits.push('联名合同落了笔');
  else if (f.collab === 'fail') bits.push('联名没有谈成');
  const done = bits.length ? `${bits.join('。')}。` : '';
  const week = weekSentence(f);
  const month = monthSentence(f);
  const collabLabel = f.collab === 'won' ? '谈成' : f.collab === 'fail' ? '没谈成' : '没谈';
  const letterLabel = { own: '只做自己喜欢的', stay: '照定调继续', sell: '先清库存' }[f.letter] || '没写';
  const aimLabel = { own: '只做自己喜欢的', stay: '照定调继续', sell: '先清库存' }[f.aim] || '';
  const playedMonth = !!f.aim;
  const hideWeek = f.broke && f.brokeAt !== 'month';
  const extra =
    '<h2>F\'est Vie</h2><p class="ok">生活美学部 · 已开张</p>' +
    `<p class="sub">单品 ${f.products} 件 · 快闪 ${f.popups ? '办过' : '没办'} · 联名 ${collabLabel} · 进账 ${yen(f.sales)}</p>` +
    (hideWeek ? '' : `<p class="sub">开张后第一周:上架 ${f.listed ? '卖过' : '没有'} · 来客 ${f.visit === 'none' ? '没有' : '接待过'} · 给裴的信 ${letterLabel}</p>`) +
    (playedMonth ? `<p class="sub">第一个月末:${aimLabel}${f.aimFrom === 'pei' ? '(裴定的)' : '(按信)'} · 新做 ${f.monthMade.length} · 给人看 ${f.monthShows ? '有' : '没有'} · 照片 ${f.monthPhotos ? '拍了' : '没拍'} · 月末进账 ${yen(f.monthSales)}</p>` : '');
  if (f.broke) {
    const body = f.brokeAt === 'month'
      ? `${stanceLine}${done}${week}${month}月末的场地尾款把现金和安全垫都花完了。线是开了,下一步得先把账补上。`
      : `${stanceLine}F'est Vie 已经挂上门,可开张季把现金和安全垫都花完了。${done}线是开了,下一步得先把账补上。`;
    return { cls: 'bad', title: '牌子在,现金空了', body, extra };
  }
  const selling = f.listed || f.visit === 'sold' || f.visit === 'logo' || f.visit === 'share' || f.visit === 'retry-won';
  if (playedMonth) {
    return {
      cls: 'ok',
      title: 'F\'est Vie 过了第一个月',
      body: `${stanceLine}${done}${week}${month}生活美学部过完了第一个月。`,
      extra,
    };
  }
  if (!f.made.length && !f.popups && f.collab !== 'won') {
    return {
      cls: 'ok',
      title: 'F\'est Vie 挂上了门',
      body: `${stanceLine}开张季的时间你几乎没拿来做货。裴还是把部门的名字留在门上:货可以以后再做,线已经算开了。${week}`,
      extra,
    };
  }
  const full = f.products > 0 && f.popups > 0 && f.collab === 'won';
  return {
    cls: 'ok',
    title: selling ? 'F\'est Vie 卖出了第一批' : 'F\'est Vie 开张了',
    body: full
      ? `${stanceLine}${done}${week}单品、快闪、联名都落在开张季里。生活美学部不再是预告。`
      : `${stanceLine}${done}${week}生活美学部不再是预告。SPARK!E 的下一条线,现在开张了。`,
    extra,
  };
}

/* ====================================================== endings */
function overlay(html) { const o = $('overlay'); o.innerHTML = html; o.hidden = false; o.scrollTop = 0; }

function summaryTable() {
  const tot = S.timeClient + S.timeOwn;
  const pct = tot ? Math.round((S.timeClient / tot) * 100) : 0;
  const rows = [
    ['现金', yen(S.cash)], ['个人安全垫', yen(S.buffer)], ['个人债务', yen(S.debt)],
    ['声誉', S.rep], ['自己的作品', `${S.works} 件`], ['商单', `${S.gigs} 个`], ['买断版权', `${S.soldIP} 次`],
  ];
  return `<table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` +
    (tot ? `<p class="sub">这一年你的时间:${pct}% 用在商单上,${100 - pct}% 用在自己的作品上。</p>` : '');
}

function hydrate(raw) {
  if (!raw || typeof raw !== 'object' || !raw.mode) return null;
  if (!Array.isArray(raw.pending)) raw.pending = [];
  if (!Array.isArray(raw.log)) raw.log = [];
  if (!Array.isArray(raw.seen)) raw.seen = [];
  if (raw.phase === 'fest-start' || raw.phase === 'fest-plan' || raw.phase === 'fest-end' || raw.phase === 'fest-week' || raw.phase === 'fest-month') {
    raw.fest = Object.assign(emptyFest(), raw.fest || {});
    if (!Array.isArray(raw.fest.made)) raw.fest.made = [];
    if (!Array.isArray(raw.fest.monthMade)) raw.fest.monthMade = [];
    if (raw.fest.visit == null) raw.fest.visit = 'none';
    if (raw.phase === 'fest-month' && !raw.fest.aim) {
      const resolved = resolveAim(raw.fest);
      raw.fest.aim = resolved.aim;
      raw.fest.aimFrom = resolved.from;
    }
  }
  return raw;
}

async function finish(kind) {
  let title; let body; let cls = 'ok'; let extra = '';
  if (kind === 'yearend' || kind === 'bankrupt') {
    S.pending.forEach((p) => { S.cash += p.amount; }); S.pending = [];
    if (kind === 'bankrupt') {
      if (S.debt > 0) kind = 'debt';
    } else if (S.debt > 0) {
      let owe = S.debt;
      const fromCash = Math.min(S.cash, owe); S.cash -= fromCash; owe -= fromCash;
      const fromBuf = Math.min(S.buffer, owe); S.buffer -= fromBuf; owe -= fromBuf;
      S.debt = owe;
      if (owe > 0) kind = 'debt';
    }
    if (kind === 'yearend' && goalsMet()) return 'fest';
  }

  if (kind === 'fest') {
    const fest = festCopy();
    title = fest.title; body = fest.body; cls = fest.cls; extra = fest.extra;
  } else if (kind === 'debt') {
    cls = 'bad';
    title = '公司倒了,债留给了你';
    body = `现金和安全垫都用完了,担保的贷款还挂在你名下:个人债务 ${yen(Math.max(S.debt, 0) + Math.max(-S.cash, 0))}。<br>公司可以倒,但这笔债不该落在你身上。下次试试缩小版方案,或者先不贷款。`;
  } else if (kind === 'bankrupt') {
    cls = 'bad';
    title = '公司关门了';
    body = '现金和安全垫都用完了。但你没有欠任何个人债务,账是清的。你手里还有作品、经验和一份明白账,可以重新开始。';
  } else if (S.works >= 4 && S.gigs <= 2) {
    title = '有作品,没现金的艺术家';
    body = '你把时间都给了自己的作品,声誉在涨,账上不宽裕。现金再稳一些,就能开 F\'est Vie。';
  } else if (S.gigs >= S.works * 2) {
    title = '稳稳的接单工作室';
    body = '你活得不错,账也好看。这一年的时间大多用在商单上,自己的作品还不多。作品和声誉再多一些,年底才能开张 F\'est Vie。';
  } else {
    title = '活下来了';
    body = '这一年没出大事,也没有大突破。离开张 F\'est Vie 还差一点。';
  }

  const logHead = kind === 'fest' ? '你做过的决定' : '这一年你做过的决定';
  const logHtml = S.log.length ? `<h2>${logHead}</h2><div class="log">${S.log.map(esc).join('<br>')}</div>` : '';
  clearSave();
  overlay(
    `<h1 class="${cls === 'bad' ? 'bad' : ''}">${title}</h1><p>${body}</p>${extra}<h2>最终状态</h2>${summaryTable()}${logHtml}` +
    '<p><button class="big" data-act="again">再来一局</button><button class="big" data-act="title">回到标题</button></p>');
  return 'done';
}

/* ====================================================== title + boot */
const MODE_DESC = {
  real: '真实:钱不够会动用个人安全垫,贷款要个人担保并计利息,客户可能拖款。没有倒计时,想多久都行。',
  easy: '轻松:现金不会见底,没有个人担保,不会拖款。适合看故事、熟悉规则。',
};

function showTitle() {
  let hasSave = false;
  try { hasSave = !!localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  overlay(
    '<h1>SPARK!E</h1><p class="sub">董事长模拟 · 原型 v0.2</p>' +
    '<p>你是一家刚起步的数字艺术工作室的老板:一个人、几万块钱、一堆想法。<br>一年四个季度。每个季度先遇到一件事,再安排时间。<br>现金、声誉和作品都达标,年底就能开张 F\'est Vie,玩过开张后的第一周,再过第一个月末。</p>' +
    '<h2>难度</h2>' +
    `<button class="big ${pickedMode === 'easy' ? 'sel' : ''}" data-mode="easy">轻松</button>` +
    `<button class="big ${pickedMode === 'real' ? 'sel' : ''}" data-mode="real">真实</button>` +
    `<p class="sub" id="modeDesc">${MODE_DESC[pickedMode]}</p>` +
    '<h2>开始</h2>' +
    '<button class="big" data-act="start">新游戏</button>' +
    (hasSave ? '<button class="big" data-act="continue">继续上次</button>' : '') +
    '<p class="sub">点击对话框或按空格继续;按 1–4 选择选项。</p>');
}

$('overlay').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.mode) {
    pickedMode = t.dataset.mode;
    $('overlay').querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('sel', b === t));
    $('modeDesc').textContent = MODE_DESC[pickedMode];
    return;
  }
  const act = t.dataset.act;
  if (act === 'start') { S = newState(pickedMode); $('overlay').hidden = true; run(false); }
  else if (act === 'continue') {
    try { S = hydrate(JSON.parse(localStorage.getItem(KEY))); } catch (err) { S = null; }
    if (!S) { showTitle(); return; }
    $('overlay').hidden = true; run(true);
  } else if (act === 'again') { S = newState(S ? S.mode : pickedMode); $('overlay').hidden = true; run(false); }
  else if (act === 'title') {
    S = null;
    $('stage').classList.remove('fest');
    syncCmdFace();
    showTitle();
  }
});

async function run(resume) {
  let skipStart = resume && (S.phase === 'plan' || S.phase === 'fest-plan' || S.phase === 'fest-week' || S.phase === 'fest-month');
  for (;;) {
    if (S.phase === 'fest-end') { await finish('fest'); return; }
    if (S.phase === 'fest-month') {
      if (!skipStart) await openMonth();
      skipStart = false;
      await monthPlan();
      await settleMonth();
      await finish('fest');
      return;
    }
    if (S.phase === 'fest-week') {
      if (!skipStart) await openWeek();
      skipStart = false;
      await weekPlan();
      if (S.fest && S.fest.broke) { await finish('fest'); return; }
      await openMonth();
      await monthPlan();
      await settleMonth();
      await finish('fest');
      return;
    }
    if (S.phase === 'fest-start' || S.phase === 'fest-plan') {
      if (!skipStart) await startFest();
      skipStart = false;
      await festPlan();
      await settleFest();
      if (S.fest && S.fest.broke) {
        await finish('fest');
        return;
      }
      await openWeek();
      await weekPlan();
      if (S.fest && S.fest.broke) { await finish('fest'); return; }
      await openMonth();
      await monthPlan();
      await settleMonth();
      await finish('fest');
      return;
    }
    if (!skipStart) await startQuarter();
    skipStart = false;
    await planPhase();
    const r = await settle();
    if (r === 'bankrupt' || r === 'yearend') {
      const due = (S.pending || []).map((p) => ({ amount: p.amount, label: p.label }));
      const debtBefore = S.debt;
      const out = await finish(r);
      if (out === 'fest') {
        if (due.length) {
          const total = due.reduce((a, p) => a + p.amount, 0);
          await say('narr', `这一年还没到的款项,在开张前进了账:${due.map((p) => p.label).join('、')},共 ${yen(total)}。`);
        }
        if (debtBefore > 0 && S.debt === 0) {
          await say('narr', `担保的贷款已经还清。现在现金 ${yen(S.cash)},可以开下一条线了。`);
        }
        beginFest();
        continue;
      }
      return;
    }
  }
}

fit();
drawIcons();
S = null;
drawScene();
drawPortrait('cat');
updateCmds(false);
showTitle();

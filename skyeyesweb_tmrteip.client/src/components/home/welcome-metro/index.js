/* 首頁歡迎卡：捷運列車進出站循環動畫（只有車站與列車，無背景、無人物、無時段天氣）
   素材與登入頁共用 assets/scene（station.svg、train.svg、train-door.svg、scene.json），打包時以文字內嵌，可直接以 file:// 開啟
   視覺稿：<div class="welcome__metro" aria-hidden="true"></div>，載入 js/welcome-metro.js（由 auto.js 打包）即自動啟動
   正式系統（Vue）：const metro = initWelcomeMetro(el)（onMounted）→ metro.destroy()（onUnmounted）
     el 須放在 .welcome 卡片內（用來量卡片寬度、避開 .welcome__text 與 .welcome__actions） */
/* 本專案版本：複製自 system_web 設計稿 src/welcome-metro/index.js，只把素材改成以 Vite ?raw 匯入 src/assets/scene（與登入頁共用）。
   使用處：components/home/HomeWelcomeWidget.vue；型別宣告見 index.d.ts。 */
import stationSvg from '@/assets/scene/station.svg?raw';
import trainSvg from '@/assets/scene/train.svg?raw';
import doorSvg from '@/assets/scene/train-door.svg?raw';
import cfg from '@/assets/scene/scene.json';

const NS = 'http://www.w3.org/2000/svg';
const SCALE = 0.4;            // 1 素材單位 = 0.4 px
const PSD_H = 24;             // 月台門高度（與登入頁相同）
const VMAX = 520;             // 進出站最高速度（素材單位／秒）
const FADE = 56;              // 卡片左右邊緣淡出寬度（px）

/* 列車循環：進站 → 停 5 秒（開關門）→ 出站 → 等 3 秒 → 反向進站 → … */
const SEQ = [
  { k: 'enter', dir: 1 }, { k: 'stop', dir: 1, T: 5 }, { k: 'depart', dir: 1 }, { k: 'wait', T: 3 },
  { k: 'enter', dir: -1 }, { k: 'stop', dir: -1, T: 5 }, { k: 'depart', dir: -1 }, { k: 'wait', T: 3 },
];

const parse = (s) => new DOMParser().parseFromString(s, 'image/svg+xml').documentElement;
const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const smooth = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const box = (svg) => svg.getAttribute('viewBox').split(/\s+/).map(Number);

export function initWelcomeMetro(host) {
  const st = parse(stationSvg), tr = parse(trainSvg), dr = parse(doorSvg);
  const [, , SW] = box(st), [, , TL, TH] = box(tr);
  const FLOOR = cfg.station.floor;                         // 月台地板（SVG y，卡片底邊對齊這裡）
  const T = cfg.train, half = T.doorWidth / 2;
  const doorRel = T.doors.map((d) => d - TL / 2);          // 車門相對列車中心
  const [p1, p2] = cfg.station.platform;

  const svg = el('svg', { class: 'welcome__metro-svg', 'aria-hidden': 'true', focusable: 'false' });
  const defs = el('defs', {}, svg);
  for (const d of [st, tr, dr]) for (const n of d.querySelectorAll('defs > *')) defs.appendChild(document.importNode(n, true));
  const layer = (doc, id, parent) => {
    const g = doc.querySelector(`[id="${id}"]`);
    const n = document.importNode(g, true); n.removeAttribute('id'); parent.appendChild(n); return n;
  };

  /* 車站（station.svg 座標，中心 x = SW/2）：後方 → 列車 → 月台門 → 玻璃帷幕 → 屋頂結構 */
  const stationG = el('g', {}, svg);
  layer(st, 'back', stationG);
  const trainG = el('g', {}, stationG);
  const psdG = el('g', {}, stationG);
  layer(st, 'front', stationG);
  layer(st, 'frame', stationG);

  /* 列車：車身＋車門門扇（右片左右鏡像） */
  layer(tr, 'body', trainG);
  const doorId = 'wm-door';
  const doorDef = document.importNode(dr.querySelector('[id="door"]'), true);
  doorDef.setAttribute('id', doorId); defs.appendChild(doorDef);
  const leaves = [];
  for (const d of T.doors) for (const side of [-1, 1]) leaves.push({ d, side, n: el('use', { href: `#${doorId}` }, trainG) });

  /* 月台門：固定框＋可動門扇（列車停妥時與車門對齊） */
  const cx = SW / 2, top = FLOOR - PSD_H;
  let cur = p1;
  const panel = (a, b) => {
    if (b - a < 1) return;
    el('rect', { x: a, y: top + 2.5, width: b - a, height: PSD_H - 2.5, fill: 'rgba(190,236,226,.26)' }, psdG);
    el('rect', { x: a, y: top, width: b - a, height: 2.5, fill: '#F4F6F8' }, psdG);
    for (let x = a; x < b - 4; x += 26) el('rect', { x, y: top, width: 1.4, height: PSD_H, fill: '#E3E8EC' }, psdG);
  };
  for (const r of doorRel) {
    const a = cx + r - half - 1.5, b = cx + r + half + 1.5;
    panel(cur, a);
    el('rect', { x: a, y: top, width: 1.5, height: PSD_H, fill: '#C3CAD1' }, psdG);
    el('rect', { x: b - 1.5, y: top, width: 1.5, height: PSD_H, fill: '#C3CAD1' }, psdG);
    el('rect', { x: a + 3, y: top + 0.5, width: b - a - 6, height: 1.5, fill: '#8DC21F' }, psdG);
    cur = b;
  }
  panel(cur, p2);
  const psdLeaves = [];
  for (const r of doorRel) for (const side of [-1, 1]) {
    const n = el('rect', { y: top + 2, width: half, height: PSD_H - 2, fill: 'rgba(226,244,250,.3)', stroke: '#F5F7F9', 'stroke-width': 1.2 }, psdG);
    psdLeaves.push({ d: r, side, n });
  }

  host.appendChild(svg);

  /* ---------- 版面：依卡片寬度決定車站位置；空間不足就隱藏 ---------- */
  const card = host.closest('.welcome') || host.parentElement;
  let Wu = 0, Xs = 0, durs = [];
  function layout() {
    const cw = card.clientWidth;
    const actions = card.querySelector('.welcome__actions');
    const text = card.querySelector('.welcome__text');
    const cr = card.getBoundingClientRect();
    let textRight = 0;
    if (text) for (const n of text.querySelectorAll('h1, .welcome__meta > *')) {
      const r = document.createRange(); r.selectNodeContents(n);
      textRight = Math.max(textRight, r.getBoundingClientRect().right - cr.left);
    }
    const actLeft = actions ? actions.getBoundingClientRect().left - cr.left : cw;
    const halfPx = (SW / 2) * SCALE;
    const centerPx = Math.min(cw * 0.667, actLeft - 24 - halfPx);
    host.hidden = centerPx - halfPx < textRight + 24;
    Wu = cw / SCALE; Xs = centerPx / SCALE;
    svg.setAttribute('viewBox', `0 0 ${Wu} ${FLOOR}`);
    svg.style.width = `${cw}px`; svg.style.height = `${FLOOR * SCALE}px`;
    host.style.setProperty('--fade', `${FADE}px`);
    stationG.setAttribute('transform', `translate(${Xs - cx} 0)`);
    /* 進出站時間依距離計算（等加速／等減速） */
    const left = -TL / 2 - 20, right = Wu + TL / 2 + 20;
    durs = SEQ.map((s) => s.T ?? (2 * (s.k === 'enter' ? (s.dir > 0 ? Xs - left : right - Xs) : (s.dir > 0 ? right - Xs : Xs - left))) / VMAX);
  }

  /* ---------- 動畫 ---------- */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = new URLSearchParams(location.search).get('metroSeq');   // 檢視用：直接跳到循環中的第 N 秒
  let si = reduced ? 1 : 0, t = reduced ? 0 : 0, last = performance.now();
  function trainX() {
    const s = SEQ[si], u = Math.min(1, t / durs[si]);
    const left = -TL / 2 - 20, right = Wu + TL / 2 + 20;
    switch (s.k) {
      case 'enter': return s.dir > 0 ? left + (Xs - left) * (1 - (1 - u) ** 2) : right - (right - Xs) * (1 - (1 - u) ** 2);
      case 'stop': return Xs;
      case 'depart': return s.dir > 0 ? Xs + (right - Xs) * u * u : Xs - (Xs - left) * u * u;
      default: return null;
    }
  }
  function draw() {
    const x = trainX();
    trainG.style.display = x == null ? 'none' : '';
    if (x != null) trainG.setAttribute('transform', `translate(${x - Xs + cx - TL / 2} ${FLOOR - TH})`);
    const s = SEQ[si];
    const open = s.k === 'stop' && !reduced ? smooth(t, 0.7, 1.5) * (1 - smooth(t, 3.7, 4.5)) : 0;
    const slide = open * (half - 0.5);
    for (const { d, side, n } of leaves) {
      const c = d + side * (half / 2 + slide);
      n.setAttribute('transform', side < 0 ? `translate(${c - half / 2} ${T.doorTop})` : `translate(${c + half / 2} ${T.doorTop}) scale(-1 1)`);
    }
    for (const { d, side, n } of psdLeaves) {
      const c = cx + d + side * (half / 2 + slide);
      n.setAttribute('x', c - half / 2);
    }
  }
  function step(dt) {
    t += dt;
    while (t >= durs[si]) { t -= durs[si]; si = (si + 1) % SEQ.length; }
  }

  layout();
  if (q && !reduced) step(+q);
  draw();
  const ro = new ResizeObserver(() => { layout(); draw(); });
  ro.observe(card);
  let raf = 0;
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (!host.hidden) { step(dt); draw(); }
    raf = requestAnimationFrame(frame);
  }
  if (!reduced) raf = requestAnimationFrame(frame);
  return {
    /** 停止動畫、移除畫面（離開頁面時呼叫） */
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); svg.remove(); host.hidden = false; },
  };
}

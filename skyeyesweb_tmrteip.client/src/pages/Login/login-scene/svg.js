/* =========================================================
   SVG 素材：依圖層（最上層 <g id>，即 Illustrator 的圖層名稱）
   分別繪製成 Canvas，供 three.js 當貼圖
   ・id 以 guide 開頭的圖層是編輯用參考，一律不畫
   ========================================================= */
export const nums = s => String(s || '').split(/[\s,]+/).filter(Boolean).map(Number);

export function parseSvg(text) {
  const root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg') throw new Error('SVG 解析失敗');
  return root;
}

/** 畫板尺寸（viewBox，沒有時用 width/height） */
export function svgBox(root) {
  const vb = nums(root.getAttribute('viewBox'));
  if (vb.length === 4) return vb;
  return [0, 0, parseFloat(root.getAttribute('width')) || 100, parseFloat(root.getAttribute('height')) || 100];
}

/** 只保留指定圖層（layer 可為字串或陣列；null 時保留全部非 guide 圖層），畫進 canvas（非同步） */
export function drawLayer(root, layer, canvas) {
  const svg = root.cloneNode(true);
  const keep = layer == null ? null : [].concat(layer);
  for (const el of [...svg.children]) {
    const id = el.getAttribute('id') || '';
    if (el.nodeName.toLowerCase() === 'defs' || el.nodeName.toLowerCase() === 'style') continue;
    if (/^guide/i.test(id) || (keep && !keep.includes(id))) { el.remove(); continue; }
    if (keep) {                     // 編輯時隱藏的圖層也照樣畫
      el.removeAttribute('display');
      if (el.style) el.style.display = '';
    }
  }
  const vb = svgBox(root);
  svg.setAttribute('viewBox', vb.join(' '));
  svg.setAttribute('width', canvas.width);
  svg.setAttribute('height', canvas.height);
  svg.setAttribute('preserveAspectRatio', 'none');
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/** 以網頁伺服器瀏覽時，讀取 assets/scene/ 底下最新的檔案（修改後重新整理即可看到） */
export async function fetchText(url) {
  if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return null;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    return res.ok ? await res.text() : null;
  } catch (e) {
    return null;
  }
}

/* ---------- B2 城市：依窗戶玻璃自動產生夜間點燈圖層 ----------
   ・玻璃＝偏藍的 rect（藍 − 紅 ≥ 30、亮度 < 225），最短邊 ≥ 3
   ・同一個群組內、落在玻璃範圍裡的細長 rect（最短邊 ≤ 2.6）視為窗框，用來把玻璃切成一格一格的窗
   ・玻璃裡面還有其他玻璃時，外面那塊視為底板不點燈
   ・後畫的不透明 rect（同圖層內較前排的建物、陽台欄杆等）會遮住先畫玻璃的燈
   ・寬大於高的橫式燈不畫
   ・以固定亂數種子決定哪些窗亮，每次載入都一樣 */
export function buildWindowLights(root, layerIds, opts = {}) {
  const ratio = opts.ratio ?? 0.36, seed = opts.seed ?? 7;
  const fills = {};
  const styleText = [...root.querySelectorAll('style')].map(s => s.textContent).join('\n');
  for (const [, sel, body] of styleText.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const fm = body.match(/fill:\s*([^;]+)/);
    if (!fm) continue;
    for (const c of sel.split(',')) { const m = c.trim().match(/^\.([\w-]+)$/); if (m) fills[m[1]] = fm[1].trim(); }
  }
  const fillOf = el => {
    let f = el.getAttribute('fill');
    for (const c of (el.getAttribute('class') || '').split(/\s+/)) if (fills[c]) f = fills[c];
    return f || '';
  };
  const isGlass = f => {
    const m = /^#([0-9a-f]{6})$/i.exec(f); if (!m) return false;
    const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return b - r >= 30 && 0.3 * r + 0.59 * g + 0.11 * b < 225;
  };
  let t = seed >>> 0;
  const rnd = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const WARM = ['#F5A64A', '#FFBE5C', '#FFCF7D', '#F0B060', '#FFD996'];   // 暖黃燈色（疊加後偏白，故用較飽和的色）
  const out = [];
  const box = el => ['x', 'y', 'width', 'height'].map(k => parseFloat(el.getAttribute(k)) || 0);
  const inside = (a, b, e = .2) => a[0] >= b[0] - e && a[1] >= b[1] - e && a[0] + a[2] <= b[0] + b[2] + e && a[1] + a[3] <= b[1] + b[3] + e;
  const cuts = (lo, hi, segs, maxLen) => {                    // 依窗框把 [lo,hi] 切段，太長的再均分
    const parts = []; let a = lo;
    for (const [s0, s1] of segs.sort((p, q) => p[0] - q[0])) { if (s0 - a > .8) parts.push([a, s0]); a = Math.max(a, s1); }
    if (hi - a > .8) parts.push([a, hi]);
    return parts.flatMap(([p, q]) => { const n = Math.max(1, Math.round((q - p) / maxLen)), d = (q - p) / n; return Array.from({ length: n }, (_, i) => [p + i * d, p + (i + 1) * d]); });
  };
  /* 依文件順序列出所有 rect：後畫的不透明 rect 會遮住先畫玻璃的燈（同一圖層內也有前後排建物） */
  const all = layerIds.flatMap(id => { const l = root.querySelector(`#${CSS.escape(id)}`); return l ? [...l.querySelectorAll('rect')] : []; })
    .filter(r => !r.getAttribute('transform'))
    .map((el, i) => ({ el, i, b: box(el), f: fillOf(el) }));
  const subtract = (piece, o) => {                            // 矩形 piece 扣掉 o，回傳剩下的矩形們
    const [x0, y0, x1, y1] = piece, [ox0, oy0, ox1, oy1] = o;
    if (ox0 >= x1 || ox1 <= x0 || oy0 >= y1 || oy1 <= y0) return [piece];
    const out = [];
    if (oy0 > y0) out.push([x0, y0, x1, oy0]);
    if (oy1 < y1) out.push([x0, oy1, x1, y1]);
    const my0 = Math.max(y0, oy0), my1 = Math.min(y1, oy1);
    if (ox0 > x0) out.push([x0, my0, ox0, my1]);
    if (ox1 < x1) out.push([ox1, my0, x1, my1]);
    return out;
  };
  const byParent = new Map();
  for (const r of all) { const k = r.el.parentNode; if (!byParent.has(k)) byParent.set(k, []); byParent.get(k).push(r); }
  for (const rects of byParent.values()) {
    const thin = rects.filter(r => Math.min(r.b[2], r.b[3]) <= 2.6);
    const glass = rects.filter(r => isGlass(r.f) && Math.min(r.b[2], r.b[3]) >= 3);
    for (const G of glass) {
      const [gx, gy, gw, gh] = G.b;
      if (glass.some(o => o !== G && o.b[2] * o.b[3] < gw * gh && inside(o.b, G.b))) continue;   // 底板
      const div = thin.filter(d => inside(d.b, G.b));
      const vx = div.filter(d => d.b[3] >= gh * .6).map(d => [d.b[0], d.b[0] + d.b[2]]);
      const hy = div.filter(d => d.b[2] >= gw * .6).map(d => [d.b[1], d.b[1] + d.b[3]]);
      const shop = gy > (opts.shopY ?? 900);
      const occ = all.filter(o => o.i > G.i && Math.min(o.b[2], o.b[3]) > 2.6 &&
        o.b[0] < gx + gw && o.b[0] + o.b[2] > gx && o.b[1] < gy + gh && o.b[1] + o.b[3] > gy).map(o => [o.b[0], o.b[1], o.b[0] + o.b[2], o.b[1] + o.b[3]]);
      for (const [x0, x1] of cuts(gx, gx + gw, vx, 16)) for (const [y0, y1] of cuts(gy, gy + gh, hy, 24)) {
        if (rnd() > (shop ? 0.75 : ratio)) continue;
        const c = WARM[Math.floor(rnd() * WARM.length)], o = ((shop ? .4 : .5) + rnd() * .4).toFixed(2), i = .45;
        let pieces = [[x0 + i, y0 + i, x1 - i, y1 - i]];
        for (const ob of occ) pieces = pieces.flatMap(pc => subtract(pc, ob));
        for (const [a0, b0, a1, b1] of pieces) {
          const w = a1 - a0, h = b1 - b0;
          if (w < 1.5 || h < 1.5 || w > h) continue;               // 不畫橫式（寬大於高）與過小的燈
          out.push(`<rect x="${a0.toFixed(2)}" y="${b0.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${c}" fill-opacity="${o}"/>`);
        }
      }
    }
  }
  const vb = svgBox(root);
  return parseSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"><g id="lights">${out.join('')}</g></svg>`);
}

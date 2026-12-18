/* =========================================================
   Canvas 2D 繪製：山、高架橋、橋墩、月台門、鳥
   （列車、車站、城市、雲朵、人影改用 assets/scene/*.svg）
   全部以「設計單位」繪製（場景高度 900），再依 scale 放大成貼圖解析度。
   ========================================================= */

export function makeCanvas(w, h, scale = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * scale);
  c.height = Math.ceil(h * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  return { canvas: c, ctx, w, h };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* 固定種子亂數（城市每次長得一樣） */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* ---------- 光暈 ---------- */
export function paintGlow(size = 128, mid = 0.3) {
  const { canvas, ctx } = makeCanvas(size, size, 1);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(mid, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return canvas;
}

/* =========================================================
   月台門（半高）：依列車車門位置留出開口
   ========================================================= */
export const PSD_H = 24;
export function paintPsd(width, doorXs, doorW, scale = 3) {
  const W = width, H = PSD_H;
  const { canvas, ctx } = makeCanvas(W, H, scale);
  const x0 = -W / 2;
  const panel = (a, b) => {
    if (b - a < 1) return;
    ctx.fillStyle = 'rgba(190,236,226,.26)'; ctx.fillRect(a - x0, 2.5, b - a, H - 2.5);
    ctx.fillStyle = '#F4F6F8'; ctx.fillRect(a - x0, 0, b - a, 2.5);
    ctx.fillStyle = '#E3E8EC';
    for (let x = a; x < b - 4; x += 26) ctx.fillRect(x - x0, 0, 1.4, H);
  };
  let cur = x0;
  for (const d of doorXs) {
    const a = d - doorW / 2 - 1.5, b = d + doorW / 2 + 1.5;
    panel(cur, a);
    ctx.fillStyle = '#C3CAD1'; ctx.fillRect(a - x0, 0, 1.5, H); ctx.fillRect(b - 1.5 - x0, 0, 1.5, H);
    ctx.fillStyle = '#8DC21F'; ctx.fillRect(a + 3 - x0, 0.5, b - a - 6, 1.5);
    cur = b;
  }
  panel(cur, -x0);
  return { canvas, w: W, h: H };
}

export function paintPsdLeaf(w, scale = 3) {
  const H = PSD_H - 2;
  const { canvas, ctx } = makeCanvas(w, H, scale);
  ctx.fillStyle = 'rgba(226,244,250,.3)'; ctx.fillRect(0, 0, w, H);
  ctx.strokeStyle = '#F5F7F9'; ctx.lineWidth = 1.2; ctx.strokeRect(0.6, 0.6, w - 1.2, H - 1.2);
  return { canvas, w, h: H };
}

/* =========================================================
   高架橋：橋面梁（全寬，頂面 y=142、底面 y=104）＋橋墩（另外擺放，避開車站）
   ========================================================= */
export const DECK = { top: 142, bottom: 104 };
export function paintViaduct(width, scale = 1.5) {
  const H = DECK.top - DECK.bottom + 2;            // 多 2 單位給頂部護欄邊
  const { canvas, ctx } = makeCanvas(width, H, scale);
  const g = ctx.createLinearGradient(0, 2, 0, H);
  g.addColorStop(0, '#F5F7F8'); g.addColorStop(.55, '#E3E7EA'); g.addColorStop(1, '#C8CED3');
  ctx.fillStyle = g; ctx.fillRect(0, 2, width, H - 2);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, width, 3.4);         // 護欄頂邊
  ctx.fillStyle = 'rgba(120,132,144,.25)'; ctx.fillRect(0, 3.4, width, .8);
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(0, 9, width, 1);
  ctx.fillStyle = 'rgba(90,100,112,.08)';
  for (let x = 0; x < width; x += 96) ctx.fillRect(x, 3.4, 1, H - 3.4);
  ctx.fillStyle = 'rgba(70,80,92,.18)'; ctx.fillRect(0, H - 1.6, width, 1.6);
  return { canvas, w: width, h: H };
}

/** 橋墩（寬 52、高 104：柱頭 + 圓柱 + 基座） */
export const PIER = { w: 52, h: DECK.bottom };
export function paintPier(scale = 3) {
  const { w: W, h: H } = PIER;
  const { canvas, ctx } = makeCanvas(W, H, scale);
  const cx = W / 2;
  let g = ctx.createLinearGradient(cx - 16, 0, cx + 16, 0);
  g.addColorStop(0, '#BCC3C9'); g.addColorStop(.42, '#E9ECEE'); g.addColorStop(1, '#B0B7BE');
  ctx.fillStyle = g; ctx.fillRect(cx - 16, 14, 32, H - 26);
  ctx.fillStyle = '#D3D8DC';                                            // 柱頭
  ctx.beginPath(); ctx.moveTo(cx - 25, 0); ctx.lineTo(cx + 25, 0); ctx.lineTo(cx + 25, 5); ctx.lineTo(cx + 16, 16); ctx.lineTo(cx - 16, 16); ctx.lineTo(cx - 25, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(cx - 25, 0, 50, 1.2);
  ctx.fillStyle = 'rgba(80,90,100,.18)'; ctx.fillRect(cx - 16, 16, 32, 2);
  g = ctx.createLinearGradient(cx - 19, 0, cx + 19, 0);                 // 基座
  g.addColorStop(0, '#C2C8CE'); g.addColorStop(.45, '#E1E5E8'); g.addColorStop(1, '#B5BCC3');
  ctx.fillStyle = g; rr(ctx, cx - 19, H - 13, 38, 13, 1.5); ctx.fill();
  return canvas;
}

/* =========================================================
   鳥
   ========================================================= */
export function paintBird(up, scale = 4) {
  const { canvas, ctx } = makeCanvas(16, 10, scale);
  ctx.strokeStyle = '#2E3440'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (up) { ctx.moveTo(1.5, 2); ctx.quadraticCurveTo(5, 3, 8, 6.5); ctx.quadraticCurveTo(11, 3, 14.5, 2); }
  else { ctx.moveTo(1.5, 7.5); ctx.quadraticCurveTo(5, 4.5, 8, 5.5); ctx.quadraticCurveTo(11, 4.5, 14.5, 7.5); }
  ctx.stroke();
  return canvas;
}

/** 垂直漸層（薄霧用）：上淡下濃 */
export function paintVerticalFade(scale = 1) {
  const { canvas, ctx } = makeCanvas(4, 256, scale);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
  return canvas;
}

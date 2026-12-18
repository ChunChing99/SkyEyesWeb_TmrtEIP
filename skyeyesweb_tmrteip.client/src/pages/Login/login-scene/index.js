/* =========================================================
   臺中捷運資訊整合平台｜登入頁動態背景（three.js）
   圖層（後 → 前）：天空 → 星星／日月 → 雲 → 鳥 → 山 → 遠景城市 → 近景大樓
     → 薄霧 → 夜間窗燈 → 車站後方 → 列車 → 高架橋護欄 → 月台門 → 候車人影
     → 車站燈光 → 正面玻璃 → 車站結構 → 透明灰（陰天／雨天）→ 雨
   素材：assets/scene/ 底下的 SVG 與 scene.json
     ・打包時內嵌進 js/login-scene.js（直接開 HTML 也能用）
     ・以網頁伺服器瀏覽時優先讀取最新檔案（修改後重新整理即可）
   ---------------------------------------------------------
   本專案（Vue）版本：複製自 system_web 設計稿 src/login-scene（素材在 src/assets/scene，與首頁歡迎卡捷運動畫共用），修改處：
     ・SVG 以 Vite 的 ?raw 匯入（設計稿用 esbuild 的 text loader）
     ・assetBase 傳 null 時只用內嵌素材、不另外 fetch（SPA 會把找不到的路徑回成 index.html）
     ・不再掛 window.TmrtLoginScene，請 import { initLoginScene }
   型別宣告見 index.d.ts。設計稿更新時，覆蓋 .js 與 src/assets/scene 後重新套用以上三點即可。
   ========================================================= */
import * as THREE from 'three';
import trainSvg from '@/assets/scene/train.svg?raw';
import trainDoorSvg from '@/assets/scene/train-door.svg?raw';
import stationSvg from '@/assets/scene/station.svg?raw';
import cityB2Svg from '@/assets/scene/city-b2.svg?raw';
import peopleSvg from '@/assets/scene/people.svg?raw';
import sceneJson from '@/assets/scene/scene.json';
import { parseSvg, svgBox, drawLayer, fetchText, buildWindowLights } from './svg.js';
import {
  PSD_H, DECK, PIER, paintGlow, paintPsd, paintPsdLeaf, paintViaduct, paintPier,
  paintBird, paintVerticalFade,
} from './draw.js';
import { PALETTES, SUNRISE, SUNSET, labelAt, mixPalette, minuteForLabel, nowMinute } from './time.js';
import { WEATHER, WEATHER_NAMES } from './weather.js';

const BASE_H = 900;          // 設計高度
const MIN_W = 1180;          // 直式螢幕時確保場景至少這麼寬
const HORIZON_Y = 200;
const SCENE_TOP = 300;       // 車站最高點（給登入卡片預留空間）
const B2_BUILDING_ZOOM = 2;  // B2 建物群放大倍數（以右下角為基準）
const PHASE_FADE = 3;        // 切換時段時的漸變秒數

/* 列車循環：進站 → 停 5 秒 → 出站 → 等 3 秒 → 反向進站 → 停 5 秒 → 出站 → 等 3 秒 */
const SEQ = [
  { k: 'enter', dir: 1, T: 7 },
  { k: 'stop', dir: 1, T: 5 },
  { k: 'depart', dir: 1, T: 8 },
  { k: 'wait', T: 3 },
  { k: 'enter', dir: -1, T: 8.5 },
  { k: 'stop', dir: -1, T: 5 },
  { k: 'depart', dir: -1, T: 7 },
  { k: 'wait', T: 3 },
];

const ORDER = {
  sky: 0, stars: 1, sun: 2, clouds: 3, birds: 4, mountain: 5, farCity: 6, nearCity: 7, nearLights: 7.2, residences: 7.5, haze: 8, cityLights: 9, trees: 9.5,
  pier: 10, stationBack: 12, train: 14, doors: 15, trainLights: 16, headGlow: 17, viaduct: 18,
  psd: 19, psdLeaf: 20, people: 21, stationGlow: 22, glass: 23, frame: 24, tone: 24.5, veil: 25, rainTop: 25.5, rain: 26,
};

/* 素材清單：檔名 → 內嵌內容 */
const ASSETS = {
  train: ['train.svg', trainSvg],
  trainDoor: ['train-door.svg', trainDoorSvg],
  station: ['station.svg', stationSvg],
  cityB2: ['city-b2.svg', cityB2Svg],
  people: ['people.svg', peopleSvg],
};

const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = v => Math.min(1, Math.max(0, v));

/* 貼圖解析度依螢幕實際像素決定：螢幕最多顯示到的像素 ×1.1 即可，避免產生用不到的超大貼圖（首次開啟很慢的主因） */
const PR = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
const SCR_W = typeof window === 'undefined' ? 1920 : Math.max(screen.width || 0, window.innerWidth) * PR;
const SCR_H = typeof window === 'undefined' ? 1080 : Math.max(screen.height || 0, window.innerHeight) * PR;
const SPRITE_RES = Math.min(4, Math.max(1.5, SCR_H / BASE_H * 1.25));   // 車站、列車：場景 1 單位 = 螢幕 SCR_H/900 像素

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function mat(map, opts = {}) {
  return new THREE.MeshBasicMaterial({
    map, transparent: true, depthTest: false, depthWrite: false,
    color: opts.color || 0xffffff, opacity: opts.opacity ?? 1,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

/** 平面：以「左下角」定位 */
function plane(material, w, h, order) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.renderOrder = order;
  m.userData.w = w; m.userData.h = h;
  return m;
}
function placeLB(m, left, bottom) { m.position.set(left + m.userData.w / 2, bottom + m.userData.h / 2, 0); }

/** SVG 素材的某個圖層 → 貼圖（SVG 解碼完成後才更新畫面） */
function svgLayer(root, layer, scale, maxPx = 8192, viewBox = null) {
  if (viewBox) { root = root.cloneNode(true); root.setAttribute('viewBox', viewBox.join(' ')); }
  const [, , w, h] = svgBox(root);
  const k = Math.min(scale, maxPx / w, maxPx / h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * k); canvas.height = Math.ceil(h * k);
  const t = tex(canvas);
  const ready = drawLayer(root, layer, canvas).then(() => { t.needsUpdate = true; });
  return { tex: t, w, h, ready };
}

/** 貼圖的模糊版（雨天依遠近模糊用；瀏覽器不支援 canvas filter 時就是原圖）
    模糊後細節本來就看不到，所以只做原圖 1/3 解析度，省記憶體與上傳時間
    pad：四周留白（原圖像素），讓模糊的邊緣不被裁掉（雲用） */
const BLUR_DOWN = 3;
function blurredTex(t, px, pad = 0) {
  const src = t.tex.image, c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil((src.width + pad * 2) / BLUR_DOWN)); c.height = Math.max(1, Math.ceil((src.height + pad * 2) / BLUR_DOWN));
  const bt = tex(c);
  t.ready.then(() => {
    const ctx = c.getContext('2d');
    ctx.filter = `blur(${(px / BLUR_DOWN).toFixed(1)}px)`;
    ctx.drawImage(src, pad / BLUR_DOWN, pad / BLUR_DOWN, src.width / BLUR_DOWN, src.height / BLUR_DOWN);
    bt.needsUpdate = true;
  });
  return bt;
}

/** 讀取素材：網頁伺服器上讀最新檔，否則用打包時內嵌的內容 */
async function loadAssets(base) {
  const out = {};
  await Promise.all(Object.entries(ASSETS).map(async ([key, [file, embedded]]) => {
    const text = base ? await fetchText(base + file) : null;
    try { out[key] = parseSvg(text && text.includes('<svg') ? text : embedded); }
    catch (e) { out[key] = parseSvg(embedded); }
  }));
  let config = sceneJson;
  const cfgText = base ? await fetchText(base + 'scene.json') : null;
  if (cfgText) { try { config = JSON.parse(cfgText); } catch (e) { /* 格式錯誤時用內嵌設定 */ } }
  out.config = config;
  return out;
}

/* ========================================================= */
export function initLoginScene(container, options = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (e) {
    return null;                                   // 不支援 WebGL：保留 CSS 漸層背景
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  container.appendChild(renderer.domElement);

  const opts = { ...options };
  let api = null, destroyed = false;
  loadAssets('assetBase' in opts ? opts.assetBase : 'assets/scene/').then(A => {
    if (!destroyed) api = buildScene(renderer, container, opts, A);
  });
  return {
    setTime(v) { opts.time = v; api?.setTime(v); },
    setWeather(v) { opts.weather = v; api?.setWeather(v); },
    get status() { return api ? api.status : {}; },
    destroy() { destroyed = true; api?.destroy(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

function buildScene(renderer, container, options, A) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1600, BASE_H, 0, -10, 10);
  let D = BASE_H, W = 1600, Xs = 420;
  const cfg = A.config;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const weather0 = WEATHER[options.weather] ? options.weather : 'clear';   // 'clear'（預設）| 'cloudy' | 'rain'
  const state = {
    timeOverride: options.time || null,           // 'dawn' | 'day' | 'dusk' | 'night' | 'HH:MM'
    weatherState: weather0,
    w: { ...WEATHER[weather0] },                 // 目前（平滑後）天氣參數；切換時平滑過渡
    label: null, pal: null,
    fadeFrom: null, fadeStart: 0,                // 時段漸變：起始配色與開始時間
  };

  /* ---------- 幾何設定（scene.json） ---------- */
  const [, , TL, TH] = svgBox(A.train);
  const TRAIN = {
    L: TL, H: TH,
    doors: cfg.train.doors,
    doorW: cfg.train.doorWidth,
    doorTop: cfg.train.doorTop,
    doorBottom: cfg.train.doorBottom,
    head: cfg.train.headlight || [15, 50],
  };
  const [, , SW, SH] = svgBox(A.station);
  const FLOOR = SH - cfg.station.floor;                            // 月台地板（場景 y）
  const [px1, px2] = cfg.station.platform || [20, SW - 20];
  const PLATFORM = { x1: px1 - SW / 2, x2: px2 - SW / 2 };          // 相對車站中心
  const STATION_HALF = SW / 2;

  /* ---------- 天空 ---------- */
  const skyMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
      uSunPos: { value: new THREE.Vector2() }, uGlow: { value: 0 }, uH: { value: BASE_H }, uHorizonY: { value: HORIZON_Y },
    },
    vertexShader: `varying vec2 vPos;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vPos = wp.xy; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec2 uSunPos;
      uniform float uGlow; uniform float uH; uniform float uHorizonY; varying vec2 vPos;
      void main(){
        float t = clamp((vPos.y - uHorizonY) / (uH - uHorizonY), 0.0, 1.0);
        vec3 c = mix(uHorizon, uTop, pow(t, 0.7));
        float d = distance(vPos, uSunPos);
        c += uSun * uGlow * (0.5 * exp(-d / 150.0) + 0.35 * exp(-d / 560.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skyMat);
  sky.renderOrder = ORDER.sky;
  scene.add(sky);

  /* ---------- 星星 ---------- */
  const STAR_N = 180;
  const starGeo = new THREE.BufferGeometry();
  const starSeed = Array.from({ length: STAR_N }, () => [Math.random(), Math.random()]);
  starGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STAR_N * 3), 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, opacity: 0 });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = ORDER.stars;
  scene.add(stars);

  /* ---------- 太陽／月亮 ---------- */
  const glowTex = tex(paintGlow(128, 0.25));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false }));
  sun.renderOrder = ORDER.sun;
  const sunGlow = plane(mat(glowTex, { additive: true }), 300, 300, ORDER.sun);
  const sunBloom = plane(mat(tex(paintGlow(256, 0.45)), { additive: true }), 560, 560, ORDER.sun);
  /* 弦月：直接畫成鏤空的月牙貼圖（不再用天空色圓形遮擋，避免遮罩圓露出來） */
  const crescent = document.createElement('canvas'); crescent.width = crescent.height = 256;
  {
    const g = crescent.getContext('2d'), R = 120, c = 128;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(c + R * 7 / 18, c - R * 4 / 18, R * 17 / 18, 0, Math.PI * 2); g.fill();
  }
  const moon = plane(mat(tex(crescent), { color: 0xF1F4FA }), 36, 36, ORDER.sun);
  const moonShade = new THREE.Mesh(new THREE.CircleGeometry(17, 48), new THREE.MeshBasicMaterial({ color: 0x0B1430, transparent: true, depthTest: false, depthWrite: false }));
  moonShade.renderOrder = ORDER.sun;
  const moonGlow = plane(mat(glowTex, { additive: true, color: 0xC9D6F2 }), 150, 150, ORDER.sun);
  scene.add(sunBloom, sunGlow, sun, moonGlow, moon, moonShade);

  /* ---------- 雲（city-b2.svg 的 clouds 圖層，依每朵範圍裁切） ---------- */
  const B2K = BASE_H / svgBox(A.cityB2)[3];                // B2 原圖座標 → 場景單位
  const B2_CLOUDS = [[59.1, 184.4, 160.1, 101.8], [466.7, 45.2, 170.6, 102.4], [1432.5, 214.7, 149.3, 82]];   // 三朵雲的範圍（getBBox）
  const cloudTex = B2_CLOUDS.map(([x, y, w, h]) => svgLayer(A.cityB2, 'clouds', 2, 8192, [x - 2, y - 2, w + 4, h + 4]));
  const CLOUD_BASE = 4, CLOUD_EXTRA = 8;                              // 晴天 4 朵；陰天、雨天再加 8 朵
  const clouds = Array.from({ length: CLOUD_BASE + CLOUD_EXTRA }, (_, i) => {
    const extra = i >= CLOUD_BASE;
    const s = B2K * (extra ? 1.1 + Math.random() * 0.6 : 0.95 + Math.random() * 0.35), ct = cloudTex[i % 3];
    const m = plane(mat(ct.tex), ct.w * s, ct.h * s, ORDER.clouds);
    m.userData.cloud = extra
      ? { extra, speed: 3 + Math.random() * 6, fy: 0.52 + Math.random() * 0.42, x: (i - CLOUD_BASE) * 300 + Math.random() * 240 }
      : { extra, speed: 4 + Math.random() * 7, fy: 0.66 + (i % 2) * 0.12 + Math.random() * 0.12, x: i * 520 + Math.random() * 260 };
    scene.add(m);
    return m;
  });
  /* 雨天雲的模糊：雲是最遠的物件，模糊程度比山（6）再大一點；模糊版第一次下雨時才產生，掛在每朵雲底下 */
  const CLOUD_BLUR = 8;
  let cloudBlurMade = false;
  function makeCloudBlur() {
    cloudBlurMade = true;
    const blurTex = cloudTex.map((ct) => {
      const pxPerUnit = ct.tex.image.width / (ct.w * B2K);          // 貼圖像素／場景單位
      const px = CLOUD_BLUR * pxPerUnit, pad = Math.ceil(px * 2.5);
      return { t: blurredTex(ct, px, pad), kx: 1 + (pad * 2) / ct.tex.image.width, ky: 1 + (pad * 2) / ct.tex.image.height };
    });
    clouds.forEach((m, i) => {
      const b = blurTex[i % 3];
      const bm = plane(mat(b.t, { opacity: 0 }), m.userData.w * b.kx, m.userData.h * b.ky, ORDER.clouds + 0.01);
      m.add(bm); m.userData.blur = bm;
    });
  }

  /* ---------- 鳥群 ---------- */
  const birdTex = [tex(paintBird(true)), tex(paintBird(false))];
  const birds = Array.from({ length: 5 }, (_, i) => {
    const m = plane(mat(birdTex[0]), 16, 10, ORDER.birds);
    m.userData.bird = { ox: -i * 22 - (i % 2) * 8, oy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9, ph: Math.random() };
    m.visible = false;
    scene.add(m);
    return m;
  });
  const flock = { active: false, x: 0, y: 0, dir: 1, next: 6, t: 0 };

  /* ---------- 山、城市 ----------
     city-b2.svg（Illustrator 檔，整張 B2 晴天城市背景）：取 mountains、skyline、office-district＋residences＋trees 三組圖層，
     依畫面左右滿版（cover，貼齊右下）；建物群再以右下角為基準放大 200%。 */
  let mountain, farCity, nearCity, cityLights, trees, residences, nearLights;
  const b2Planes = [], blurPairs = [];
  {
    const [, , bw, bh] = svgBox(A.cityB2);
    const top = bh * 0.58;                                             // 只取下方有建物的一段
    /* 解析度：依螢幕實際像素決定（最多為原本的 2×zoom 倍），不再一律用最高解析度
       放大 zoom 倍、貼齊右下時，畫面最多只看得到右側 1/zoom 寬，左側不畫（多留 4% 邊） */
    const b2Res = (zoom) => Math.min(2 * zoom, Math.max(1, zoom * Math.max(SCR_W / bw, SCR_H / bh) * 1.1));
    /* blur：雨天模糊程度（場景單位）；另做一張模糊貼圖疊在上面，依雨量淡入（第一次下雨時才產生） */
    const b2 = (id, order, zoom, mopts, src = A.cityB2, blur = 0) => {
      const x0 = zoom > 1 ? Math.max(0, bw * (1 - 1 / zoom - 0.04)) : 0;
      const crop = [x0, top, bw - x0, bh - top], res = b2Res(zoom);
      const t = svgLayer(src, id, res, 8192, crop);
      const m = plane(mat(t.tex, mopts), 1, 1, order);
      m.userData.b2 = { w: crop[2], h: crop[3], zoom, bw, bh };
      scene.add(m); b2Planes.push(m);
      if (blur) {
        const bm = plane(mat(null, { ...mopts, opacity: 0 }), 1, 1, order + 0.01);
        bm.userData.b2 = m.userData.b2; bm.visible = false;
        scene.add(bm); b2Planes.push(bm);
        blurPairs.push({
          sharp: m.material, blur: bm.material, additive: !!mopts?.additive,
          make() { bm.material.map = blurredTex(t, blur * res * bh / (zoom * BASE_H)); bm.material.needsUpdate = true; bm.visible = true; },
        });
      }
      return m;
    };
    mountain = b2('mountains', ORDER.mountain, 1, undefined, undefined, 6);
    farCity = b2('skyline', ORDER.farCity, 1, undefined, undefined, 5).material;
    /* 層級：後排建物（office-district）→ 後排窗燈 → 前排住宅（residences）→ 薄霧 → 前排窗燈 → 路樹 →（高架橋石柱）
       窗燈依窗戶自動產生，分兩層，前排住宅才會擋住後排的燈 */
    const lightsOf = (id, seed) => buildWindowLights(A.cityB2, [id], { shopY: bh * 0.955, seed });
    nearCity = b2('office-district', ORDER.nearCity, B2_BUILDING_ZOOM, undefined, undefined, 3).material;
    nearLights = b2('lights', ORDER.nearLights, B2_BUILDING_ZOOM, { additive: true, opacity: 0 }, lightsOf('office-district', 7), 3).material;
    residences = b2('residences', ORDER.residences, B2_BUILDING_ZOOM, undefined, undefined, 2).material;
    cityLights = b2('lights', ORDER.cityLights, B2_BUILDING_ZOOM, { additive: true, opacity: 0 }, lightsOf('residences', 11), 2).material;
    trees = b2('trees', ORDER.trees, B2_BUILDING_ZOOM, undefined, undefined, 1.2).material;
  }
  /* B2 的山與遠景本身有顏色：白天維持原色，其他時段依「該時段 ÷ 白天」的比例壓暗偏色 */
  const ratioTint = (out, c, base) => out.setRGB(Math.min(1, c.r / Math.max(base.r, .01)), Math.min(1, c.g / Math.max(base.g, .01)), Math.min(1, c.b / Math.max(base.b, .01)));
  const DAY = { mountain: new THREE.Color(PALETTES.day.mountain), farCity: new THREE.Color(PALETTES.day.farCity) };

  /* ---------- 薄霧（淡化城市） ---------- */
  const haze = plane(mat(tex(paintVerticalFade()), { opacity: 0.3 }), 1, 560, ORDER.haze);
  scene.add(haze);

  /* ---------- 高架橋 ---------- */
  const via = paintViaduct(3600);
  const viaduct = plane(mat(tex(via.canvas)), 3600, via.h, ORDER.viaduct);
  placeLB(viaduct, 0, DECK.bottom);
  const viaduct2 = plane(viaduct.material, 3600, via.h, ORDER.viaduct);
  placeLB(viaduct2, 3600, DECK.bottom);
  scene.add(viaduct, viaduct2);
  /* 橋墩：以車站為基準每 300 單位一座，車站底下不放（車站有自己的橋墩） */
  const pierMat = mat(tex(paintPier()));
  const piers = Array.from({ length: 16 }, () => { const m = plane(pierMat, PIER.w, PIER.h, ORDER.pier); scene.add(m); return m; });
  function placePiers() {
    const xs = [];
    for (let x = Xs + STATION_HALF + 140; x < W + 300; x += 300) xs.push(x);
    for (let x = Xs - STATION_HALF - 140; x > -300; x -= 300) xs.push(x);
    piers.forEach((m, i) => { m.visible = i < xs.length; if (m.visible) placeLB(m, xs[i] - PIER.w / 2, 0); });
  }

  /* ---------- 車站（station.svg 各圖層共用同一座標） ---------- */
  const station = new THREE.Group();
  const stLayer = (name, order, opts) => {
    const L = svgLayer(A.station, name, SPRITE_RES);
    const m = plane(mat(L.tex, opts), L.w, L.h, order);
    placeLB(m, -SW / 2, 0);
    station.add(m);
    return m;
  };
  const stBack = stLayer('back', ORDER.stationBack);
  const stGlow = stLayer('night', ORDER.stationGlow, { additive: true, opacity: 0 });
  const stGlass = stLayer('front', ORDER.glass);
  const stFrame = stLayer('frame', ORDER.frame);

  /* 月台門 */
  const doorRel = TRAIN.doors.map(d => d - TRAIN.L / 2);           // 相對列車中心的車門位置
  const ps = paintPsd(PLATFORM.x2 - PLATFORM.x1, doorRel, TRAIN.doorW);
  const psd = plane(mat(tex(ps.canvas)), ps.w, ps.h, ORDER.psd);
  placeLB(psd, (PLATFORM.x1 + PLATFORM.x2) / 2 - ps.w / 2, FLOOR);
  const psdLeafTex = tex(paintPsdLeaf(TRAIN.doorW / 2).canvas);
  const psdLeaves = [];
  for (const d of doorRel) {
    for (const side of [-1, 1]) {
      const m = plane(mat(psdLeafTex), TRAIN.doorW / 2, PSD_H - 2, ORDER.psdLeaf);
      m.userData.leaf = { d, side };
      m.scale.x = side < 0 ? 1 : -1;
      psdLeaves.push(m);
    }
  }
  station.add(psd, ...psdLeaves);
  scene.add(station);

  /* ---------- 列車（train.svg、train-door.svg） ---------- */
  const train = new THREE.Group();
  const bodyL = svgLayer(A.train, 'body', SPRITE_RES);
  const body = plane(mat(bodyL.tex), TRAIN.L, TRAIN.H, ORDER.train);
  placeLB(body, 0, 0);
  const lightL = svgLayer(A.train, 'night', SPRITE_RES);
  const lights = plane(mat(lightL.tex, { additive: true, opacity: 0 }), TRAIN.L, TRAIN.H, ORDER.trainLights);
  placeLB(lights, 0, 0);
  const leafL = svgLayer(A.trainDoor, null, 8);
  const leafH = TRAIN.doorBottom - TRAIN.doorTop;
  const leafY = TRAIN.H - (TRAIN.doorTop + TRAIN.doorBottom) / 2;
  const leafMat = mat(leafL.tex);
  const leaves = [];
  for (const d of TRAIN.doors) {
    for (const side of [-1, 1]) {
      const m = plane(leafMat, TRAIN.doorW / 2, leafH, ORDER.doors);
      m.userData.leaf = { d, side };
      m.scale.x = side < 0 ? 1 : -1;                              // 右片鏡像
      leaves.push(m);
    }
  }
  const headTex = tex(paintGlow(64, 0.2));
  const headL = plane(mat(headTex, { additive: true, opacity: 0 }), 50, 50, ORDER.headGlow);
  const headR = plane(mat(headTex, { additive: true, opacity: 0 }), 50, 50, ORDER.headGlow);
  const lampY = TRAIN.H - TRAIN.head[1];
  headL.position.set(TRAIN.head[0], lampY, 0); headR.position.set(TRAIN.L - TRAIN.head[0], lampY, 0);
  train.add(body, ...leaves, lights, headL, headR);
  train.position.y = FLOOR - (TRAIN.H - TRAIN.doorBottom);          // 車門下緣對齊月台地板
  scene.add(train);

  /* ---------- 候車人影（people.svg，每格一個人；站立 6 種、男女走路各 2 格） ---------- */
  const PC = cfg.people || { cell: [16, 36], height: 28, standing: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], female: ['p2', 'p4', 'p6'], walkMale: ['w1', 'w2'], walkFemale: ['w3', 'w4'] };
  const [CW, CH] = PC.cell;
  const PK = PC.height / (CH - 2);                                   // 人物高約 34（腳底 y=CH-1）
  const PERSON = { w: CW * PK, h: CH * PK, foot: PK };
  const cellIds = [...PC.standing, ...PC.walkMale, ...PC.walkFemale];
  const personTex = {};
  cellIds.forEach((id, i) => { personTex[id] = svgLayer(A.people, id, 8, 8192, [i * CW, 0, CW, CH]).tex; });
  const people = Array.from({ length: 9 }, (_, i) => {
    const id = PC.standing[i % PC.standing.length];
    const m = plane(mat(personTex[id], { opacity: 0 }), PERSON.w, PERSON.h, ORDER.people);
    const s = 0.9 + Math.random() * 0.16;
    m.scale.set(s, s, 1);
    const walk = PC.female.includes(id) ? PC.walkFemale : PC.walkMale;
    m.userData.p = { mode: 'hidden', x: 0, alpha: 0, target: 0, door: 0, h: PERSON.h * s, foot: PERSON.foot * s, delay: 0, stand: personTex[id], walk: walk.map(w => personTex[w]), ph: Math.random() };
    station.add(m);
    return m;
  });
  const clampX = x => Math.min(PLATFORM.x2 - 10, Math.max(PLATFORM.x1 + 10, x));

  function spawn(mode, x, opts = {}) {
    const m = people.find(p => p.userData.p.mode === 'hidden');
    if (!m) return;
    Object.assign(m.userData.p, { mode, x: clampX(x), alpha: opts.alpha ?? 0, target: clampX(opts.target ?? x), door: opts.door ?? 0, delay: opts.delay ?? 0 });
  }
  function spawnWaiting(n, instant = false) {
    const ds = [...doorRel].sort(() => Math.random() - 0.5).slice(0, n);
    ds.forEach((d, i) => spawn('wait', d + (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 18), { door: d, alpha: instant ? 1 : 0, delay: instant ? 0 : i * 0.6 }));
  }
  spawnWaiting(3, true);

  /* ---------- 透明灰（陰天／雨天） ---------- */
  const veil = plane(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), 1, 1, ORDER.veil);
  scene.add(veil);
  /* 傍晚的暖色薄層、雨天上方的暗色漸層（黑） */
  const tone = plane(new THREE.MeshBasicMaterial({ color: 0xE3A48C, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), 1, 1, ORDER.tone);
  scene.add(tone);
  const rtc = document.createElement('canvas'); rtc.width = 4; rtc.height = 256;
  { const g = rtc.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }
  const rainTop = plane(mat(tex(rtc), { opacity: 0 }), 1, 1, ORDER.rainTop);
  rainTop.material.color.setRGB(0, 0, 0);
  scene.add(rainTop);

  /* ---------- 雨 ---------- */
  const RAIN_N = 640;
  const rainPos = new Float32Array(RAIN_N * 6);
  const drops = Array.from({ length: RAIN_N }, () => ({ x: Math.random(), y: Math.random(), l: 14 + Math.random() * 18 }));
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xE6EDF4, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.renderOrder = ORDER.rain;
  rain.frustumCulled = false;
  scene.add(rain);

  /* ========================================================= */
  function resize() {
    const vw = container.clientWidth || window.innerWidth, vh = container.clientHeight || window.innerHeight;
    const aspect = vw / vh;
    D = Math.max(BASE_H, MIN_W / aspect);
    W = D * aspect;
    camera.right = W; camera.top = D; camera.updateProjectionMatrix();
    renderer.setSize(vw, vh, false);
    sky.scale.set(W, D, 1); sky.position.set(W / 2, D / 2, 0);
    veil.scale.set(W, D, 1); veil.position.set(W / 2, D / 2, 0);
    tone.scale.set(W, D, 1); tone.position.set(W / 2, D / 2, 0);
    rainTop.scale.set(W, D * 0.62, 1); rainTop.position.set(W / 2, D - D * 0.31, 0);
    skyMat.uniforms.uH.value = D;
    haze.scale.x = W; haze.position.set(W / 2, haze.userData.h / 2, 0);
    for (const m of b2Planes) {                      // B2 背景：左右滿版、貼齊右下
      const { w, h, zoom, bw, bh } = m.userData.b2, k = Math.max(W / bw, D / bh) * zoom;
      m.scale.set(w * k, h * k, 1);
      m.position.set(W - w * k / 2, h * k / 2, 0);
    }
    /* 給登入卡片預留的下方空間（vh） */
    document.documentElement.style.setProperty('--scene-reserve', ((SCENE_TOP / D) * 100).toFixed(2) + 'vh');
    Xs = Math.max(STATION_HALF + 20, W * 0.27);
    /* 螢幕較矮、卡片下緣壓到車站高度時，把車站往左移開 */
    const card = options.avoid && options.avoid.getBoundingClientRect();
    if (card && card.width) {
      const u = D / vh, cardBottom = (vh - card.bottom) * u;
      if (cardBottom < SCENE_TOP + 8) Xs = Math.max(STATION_HALF + 6, Math.min(Xs, card.left * u - STATION_HALF - 24));
    }
    Xs = Math.round(Xs);
    station.position.x = Xs;
    placePiers();
    const sp = starGeo.attributes.position.array;
    starSeed.forEach(([a, b], i) => { sp[i * 3] = a * W; sp[i * 3 + 1] = D * (0.42 + b * 0.58); sp[i * 3 + 2] = 0; });
    starGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- 列車控制 ---------- */
  const trainCtl = { si: 0, st: reduced ? 2.5 : 0 };
  if (reduced) trainCtl.si = 1;                      // 減少動態：停在車站
  else if (options.seq) {                            // 檢視用：直接跳到循環中的第 N 秒
    let t = (+options.seq) % SEQ.reduce((a, s) => a + s.T, 0);
    while (t >= SEQ[trainCtl.si].T) { t -= SEQ[trainCtl.si].T; trainCtl.si++; }
    trainCtl.st = t;
  }
  function trainX() {
    const seg = SEQ[trainCtl.si], u = clamp01(trainCtl.st / seg.T), half = TRAIN.L / 2, m = 60;
    const left = -half - m, right = W + half + m;
    switch (seg.k) {
      case 'enter': return seg.dir > 0 ? left + (Xs - left) * (1 - (1 - u) ** 2) : right - (right - Xs) * (1 - (1 - u) ** 2);
      case 'stop': return Xs;
      case 'depart': return seg.dir > 0 ? Xs + (right - Xs) * u * u : Xs - (Xs - left) * u * u;
      default: return -9999;
    }
  }
  function updateTrain(dt) {
    const prev = trainCtl.st;
    trainCtl.st += dt;
    let seg = SEQ[trainCtl.si];
    if (seg.k === 'stop' && prev < 1.5 && trainCtl.st >= 1.5) onDoorsOpen();
    while (trainCtl.st >= seg.T) {
      trainCtl.st -= seg.T;
      trainCtl.si = (trainCtl.si + 1) % SEQ.length;
      seg = SEQ[trainCtl.si];
      if (seg.k === 'wait') spawnWaiting(2 + (Math.random() < 0.5 ? 1 : 0));
    }
    const x = trainX();
    train.visible = seg.k !== 'wait';
    train.position.x = x - TRAIN.L / 2;
    const dir = seg.dir || 1;
    const open = seg.k === 'stop' ? smooth(trainCtl.st, 0.7, 1.5) * (1 - smooth(trainCtl.st, 3.7, 4.5)) : 0;
    const slide = open * (TRAIN.doorW / 2 - 0.5);
    for (const m of leaves) {
      const { d, side } = m.userData.leaf;
      m.position.set(d + side * (TRAIN.doorW / 4 + slide), leafY, 0);
    }
    for (const m of psdLeaves) {
      const { d, side } = m.userData.leaf;
      m.position.set(d + side * (TRAIN.doorW / 4 + slide), FLOOR + (PSD_H - 2) / 2, 0);
    }
    /* 頭燈（行進方向白光、車尾紅光） */
    const front = dir > 0 ? headR : headL, rear = dir > 0 ? headL : headR;
    front.material.color.set(0xFFF1D2); front.scale.setScalar(1);
    rear.material.color.set(0xFF3B30); rear.scale.setScalar(0.45);
  }

  function onDoorsOpen() {
    for (const m of people) {
      const p = m.userData.p;
      if (p.mode === 'wait') { p.mode = 'board'; p.target = p.door; }
    }
    const n = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const d = doorRel[Math.floor(Math.random() * doorRel.length)];
      spawn('alight', d, { target: d + (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 80), delay: 0.2 + i * 0.5 });
    }
  }

  function updatePeople(dt) {
    for (const m of people) {
      const p = m.userData.p;
      if (p.mode === 'hidden') { m.visible = false; continue; }
      m.visible = true;
      if (p.delay > 0) { p.delay -= dt; m.material.opacity = 0; continue; }
      const dx = p.target - p.x;
      if (p.mode === 'wait') {
        p.alpha = Math.min(1, p.alpha + dt * 1.2);
      } else if (p.mode === 'board') {
        if (Math.abs(dx) > 1.2) { p.x += Math.sign(dx) * Math.min(Math.abs(dx), 24 * dt); m.scale.x = Math.abs(m.scale.x) * Math.sign(dx); }
        else { p.alpha -= dt * 2.2; if (p.alpha <= 0) p.mode = 'hidden'; }
      } else if (p.mode === 'alight') {
        if (p.alpha < 1 && Math.abs(dx) > 40) p.alpha = Math.min(1, p.alpha + dt * 2.5);
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), 20 * dt);
        m.scale.x = Math.abs(m.scale.x) * Math.sign(dx || 1);
        if (Math.abs(dx) < 30) { p.alpha -= dt * 1.2; if (p.alpha <= 0) p.mode = 'hidden'; }
      }
      m.material.opacity = clamp01(p.alpha);
      const moving = p.mode !== 'wait' && Math.abs(dx) > 1.2;
      p.ph += dt * 2.6;
      m.material.map = moving ? p.walk[Math.floor(p.ph * 2) % 2] : p.stand;
      m.position.set(p.x, FLOOR + p.h / 2 - p.foot, 0);
    }
  }

  /* ---------- 雲、鳥、雨 ---------- */
  const CLOUD_OPACITY = 0.5;
  function updateClouds(dt, pal) {
    if (!cloudBlurMade && state.w.blur > 0.001) makeCloudBlur();
    for (const m of clouds) {
      const c = m.userData.cloud;
      c.x += c.speed * dt;
      if (c.x - m.userData.w / 2 > W + 40) c.x = -m.userData.w / 2 - 40 - Math.random() * 200;
      m.position.set(c.x, D * c.fy, 0);
      /* 各種天氣都是 50% 不透明；陰天、雨天加入額外的雲，顏色依 cloudDark 調深（陰天 20%、雨天 50%） */
      const ov = state.w.overcast, bl = state.w.blur, op = CLOUD_OPACITY * (c.extra ? ov : 1);
      m.material.opacity = op * (1 - bl);                    // 雨天：清晰版淡出、模糊版淡入
      m.visible = op > 0.01;
      m.material.color.copy(pal.cloudTint).multiplyScalar(1 - state.w.cloudDark);
      const bm = m.userData.blur;
      if (bm) { bm.material.opacity = op * bl; bm.material.color.copy(m.material.color); }
    }
  }

  function updateBirds(dt, pal) {
    const allowed = pal.birds > 0.5 && state.weatherState === 'clear';
    if (!flock.active) {
      flock.next -= dt;
      if (flock.next <= 0 && allowed) {
        flock.active = true; flock.dir = Math.random() < 0.5 ? 1 : -1;
        flock.x = flock.dir > 0 ? -80 : W + 80; flock.y = D * (0.6 + Math.random() * 0.2); flock.t = 0;
      }
    }
    if (flock.active) {
      flock.t += dt;
      flock.x += flock.dir * 70 * dt;
      if (flock.x < -200 || flock.x > W + 200) { flock.active = false; flock.next = 18 + Math.random() * 20; }
    }
    for (const m of birds) {
      const b = m.userData.bird;
      m.visible = flock.active;
      if (!flock.active) continue;
      m.position.set(flock.x + b.ox * flock.dir, flock.y + b.oy + Math.sin(flock.t * 2 + b.ph * 6) * 3, 0);
      m.scale.x = flock.dir;
      m.material.map = birdTex[Math.floor(flock.t * 5 + b.ph * 2) % 2];
      m.material.opacity = 0.85;
    }
  }

  function updateRain(dt) {
    const k = state.w.rain;
    rain.visible = k > 0.02;
    rainMat.opacity = k * 0.75;
    if (!rain.visible) return;
    const vx = -150, vy = -980;
    for (let i = 0; i < RAIN_N; i++) {
      const d = drops[i];
      d.y += (vy / D) * dt; d.x += (vx / W) * dt;
      if (d.y < 0) { d.y += 1; d.x = Math.random() * 1.15; }
      if (d.x < -0.05) d.x += 1.1;
      const x = d.x * W, y = d.y * D, j = i * 6, s = d.l / 980;
      rainPos[j] = x; rainPos[j + 1] = y; rainPos[j + 2] = 0;
      rainPos[j + 3] = x - vx * s; rainPos[j + 4] = y - vy * s; rainPos[j + 5] = 0;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- 時段與配色（晴天的正常畫面；天氣只另外疊透明灰與雨） ---------- */
  function currentMinute() {
    const o = state.timeOverride;
    if (!o) return nowMinute();
    if (PALETTES[o]) return minuteForLabel(o);
    const m = /^(\d{1,2}):(\d{2})$/.exec(o);
    return m ? (+m[1]) * 60 + (+m[2]) : nowMinute();
  }

  function applyPalette() {
    const minute = currentMinute();
    const label = PALETTES[state.timeOverride] ? state.timeOverride : labelAt(minute);
    if (label !== state.label) {                       // 進入新時段：從目前畫面漸變過去（第一次直接套用）
      state.fadeFrom = state.pal; state.fadeStart = performance.now();
      state.label = label;
      options.onPhase?.({ label, dark: label === 'night' });   // 傍晚畫面是淺色調，卡片維持淺色
    }
    let pal;
    if (state.fadeFrom) {
      const u = clamp01((performance.now() - state.fadeStart) / (PHASE_FADE * 1000));
      pal = mixPalette(state.fadeFrom, PALETTES[label], u * u * (3 - 2 * u), THREE.Color);
      if (u >= 1) state.fadeFrom = null;
    } else {
      pal = mixPalette(PALETTES[label], PALETTES[label], 0, THREE.Color);
    }

    skyMat.uniforms.uTop.value.copy(pal.skyTop);
    skyMat.uniforms.uHorizon.value.copy(pal.skyHorizon);
    skyMat.uniforms.uSun.value.copy(pal.sun);
    skyMat.uniforms.uGlow.value = pal.glow;

    ratioTint(mountain.material.color, pal.mountain, DAY.mountain); ratioTint(farCity.color, pal.farCity, DAY.farCity);
    nearCity.color.copy(pal.cityTint);
    trees.color.copy(pal.cityTint);
    residences.color.copy(pal.cityTint);
    viaduct.material.color.copy(pal.structTint);
    pierMat.color.copy(pal.structTint).lerp(pal.cityTint, 0.25);
    for (const m of [stFrame, stGlass, psd, ...psdLeaves]) m.material.color.copy(pal.structTint);
    const lit = pal.windowLight;
    stBack.material.color.copy(pal.structTint).lerp(new THREE.Color(1, 1, 1), lit * 0.35);
    body.material.color.copy(pal.structTint).lerp(new THREE.Color(1, 1, 1), 0.15);
    leafMat.color.copy(body.material.color);
    const pc = new THREE.Color(0x4A5059).lerp(new THREE.Color(0x262A31), lit);
    for (const m of people) m.material.color.copy(pc);
    cityLights.opacity = lit * 0.85;
    nearLights.opacity = lit * 0.85;
    stGlow.material.opacity = lit * 0.7;
    lights.material.opacity = Math.max(lit, 0.12);
    headL.material.opacity = headR.material.opacity = 0.35 + lit * 0.65;
    /* 天氣：雲層（overcast）讓星星、月亮淡出、陽光變弱；雨天依遠近模糊 */
    const ov = state.w.overcast, bl = state.w.blur;
    starMat.opacity = pal.stars * (1 - ov);
    skyMat.uniforms.uGlow.value = pal.glow * (1 - 0.5 * ov);
    for (const p of blurPairs) {
      if (bl > 0.001 && p.make) { p.make(); p.make = null; }
      p.blur.color.copy(p.sharp.color);
      if (p.additive) { const o = p.sharp.opacity; p.blur.opacity = o * bl; p.sharp.opacity = o * (1 - bl); }   // 窗燈：上面才剛依時段設定過亮度，這裡改成清晰／模糊交替
      else p.blur.opacity = bl;
    }
    tone.material.color.copy(pal.tone); tone.material.opacity = pal.toneAlpha;
    rainTop.material.opacity = state.w.rainTop;
    haze.material.color.copy(pal.fog).lerp(pal.skyHorizon, 0.5);
    haze.material.opacity = 0.22;
    veil.material.opacity = veilOpacity();

    /* 太陽／月亮位置 */
    const f = (minute - SUNRISE) / (SUNSET - SUNRISE);
    const sunVis = f > -0.05 && f < 1.05;
    sun.visible = sunGlow.visible = sunBloom.visible = sunVis;
    if (sunVis) {
      const x = W * (0.1 + 0.8 * f), y = HORIZON_Y + Math.sin(Math.PI * clamp01(f)) * (D * 0.6 - HORIZON_Y);
      sun.position.set(x, y, 0); sunGlow.position.set(x, y, 0); sunBloom.position.set(x, y, 0);
      sun.material.color.copy(pal.sun);
      sunGlow.material.color.copy(pal.sun); sunGlow.material.opacity = (0.45 + pal.glow * 0.6) * (1 - 0.55 * ov);
      sunBloom.material.color.copy(pal.sun); sunBloom.material.opacity = (0.3 + pal.glow * 0.5) * (1 - 0.55 * ov);
      sun.material.opacity = 1 - 0.7 * ov;
      skyMat.uniforms.uSunPos.value.set(x, y);
    } else {
      skyMat.uniforms.uSunPos.value.set(W * 0.5, -400);
    }
    const nightLen = 1440 - (SUNSET - SUNRISE);
    const g = (((minute - SUNSET) % 1440) + 1440) % 1440 / nightLen;
    const moonVis = g > 0.02 && g < 0.98 && !sunVis;
    moon.visible = moonGlow.visible = moonVis;
    moonShade.visible = false;
    if (moonVis) {
      const x = W * (0.12 + 0.76 * g), y = HORIZON_Y + 80 + Math.sin(Math.PI * g) * (D * 0.62 - HORIZON_Y - 80);
      moon.position.set(x, y, 0); moonGlow.position.set(x, y, 0); moonShade.position.set(x + 7, y + 4, 0);
      moonShade.material.color.copy(pal.skyTop);
      moonGlow.material.opacity = 0.5 * (1 - 0.95 * ov);
      moon.material.opacity = 1 - 0.95 * ov;
    }

    state.pal = pal;
    options.onStatus?.({ label, weather: state.weatherState, weatherName: WEATHER_NAMES[state.weatherState] });
  }

  /* ---------- 天氣（手動切換） ---------- */
  /* 透明黑圖層不透明度（各時段相同，切換天氣時平滑過渡） */
  function veilOpacity() { return state.w.veil; }

  function lerpWeather(dt) {
    const target = WEATHER[state.weatherState] || WEATHER.clear;
    const k = Math.min(1, dt * 1.2);
    for (const key of Object.keys(target)) state.w[key] += (target[key] - state.w[key]) * k;
    veil.material.opacity = veilOpacity();
  }

  /* ---------- 主迴圈 ---------- */
  let last = performance.now(), raf = 0, running = true, palTimer = 0;
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    let dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (reduced) {                               // 減少動態：每秒更新一次靜態畫面
      palTimer += dt;
      if (palTimer < 1 && state.pal) return;
      palTimer = 0; dt = 0;
      state.w = { ...(WEATHER[state.weatherState] || WEATHER.clear) };
      veil.material.opacity = veilOpacity();
    } else {
      lerpWeather(dt);
    }
    palTimer += dt;
    if (palTimer > 0.25 || !state.pal || state.fadeFrom) { palTimer = 0; applyPalette(); }
    updateTrain(dt);
    updatePeople(dt);
    updateClouds(dt, state.pal);
    updateBirds(dt, state.pal);
    updateRain(dt);
    starMat.opacity *= 0.85 + 0.15 * Math.sin(now / 700);
    renderer.render(scene, camera);
  }

  function onVisibility() {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); }
    else if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  resize();
  applyPalette();
  updateTrain(0);
  veil.material.opacity = veilOpacity();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    setTime(v) { state.timeOverride = v || null; applyPalette(); },
    setWeather(v) { state.weatherState = WEATHER[v] ? v : 'clear'; applyPalette(); },
    get status() { return { label: state.label, weather: state.weatherState }; },
    destroy() {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}


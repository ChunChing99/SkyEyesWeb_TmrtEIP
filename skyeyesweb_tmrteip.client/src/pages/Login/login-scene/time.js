/* =========================================================
   時段：讀取電腦系統時間，依固定區間分成 清晨 / 白天 / 傍晚 / 夜晚
     清晨 05:00:00～07:59:59　白天 08:00:00～16:29:59
     傍晚 16:30:00～19:29:59　夜晚 19:30:00～04:59:59
   進入新時段時，畫面在數秒內漸變（見 index.js 的 PHASE_FADE）
   ========================================================= */
export const PHASES = [            // [開始分鐘, 時段]
  [5 * 60, 'dawn'], [8 * 60, 'day'], [16 * 60 + 30, 'dusk'], [19 * 60 + 30, 'night'],
];

/** 太陽升落（分鐘）：太陽在清晨開始時升起、夜晚開始時落下，只用來決定太陽／月亮在天空的位置 */
export const SUNRISE = 5 * 60;
export const SUNSET = 19 * 60 + 30;

/* ---------- 各時段配色 ----------
   （陰天、雨天的透明黑圖層各時段相同，設定在 weather.js） */
export const PALETTES = {
  night: {
    skyTop: '#07102A', skyHorizon: '#1C2B52', sun: '#DDE6F5', glow: 0.10,
    mountain: '#16213D', farCity: '#1A2645', cityTint: '#3C4866', structTint: '#5D6B8C',
    cloudTint: '#3A4867', fog: '#2A3550',
    windowLight: 1, stars: 1, birds: 0, tone: '#E3A48C', toneAlpha: 0,
  },
  /* 清晨：淺藍色籠罩（與傍晚的暖色區隔） */
  dawn: {
    skyTop: '#9CBEE0', skyHorizon: '#DCE9F5', sun: '#F4F8FF', glow: 0.3,
    mountain: '#A7BAD0', farCity: '#B8C8DA', cityTint: '#DDE7F2', structTint: '#E6EEF7',
    cloudTint: '#E8F0F9', fog: '#D3E1EF',
    windowLight: 0.3, stars: 0.05, birds: 1, tone: '#E3A48C', toneAlpha: 0,
  },
  day: {
    skyTop: '#DDF0FD', skyHorizon: '#FFFFFF', sun: '#FFFFFF', glow: 0.3,
    mountain: '#C2E1EC', farCity: '#C4E2F4', cityTint: '#FFFFFF', structTint: '#FFFFFF',
    cloudTint: '#FFFFFF', fog: '#E4F2FB',
    windowLight: 0, stars: 0, birds: 1, tone: '#E3A48C', toneAlpha: 0,
  },
  /* 傍晚：整體染上淡淡橘紅、降低彩度（tone 為疊在整個畫面上的暖色薄層） */
  dusk: {
    skyTop: '#C9B7B6', skyHorizon: '#F1D2BE', sun: '#FFD0A6', glow: 0.45,
    mountain: '#BFC1BD', farCity: '#C2C4C3', cityTint: '#ECD8CF', structTint: '#F1DDD3',
    cloudTint: '#F4D8C7', fog: '#E9D3C8',
    windowLight: 0.6, stars: 0.05, birds: 0.6, tone: '#E3A48C', toneAlpha: 0.16,
  },
};

const NUM_KEYS = ['glow', 'windowLight', 'stars', 'birds', 'toneAlpha'];

/** 依「分鐘」（0～1440，可含秒的小數）取得時段 */
export function labelAt(minute) {
  let label = 'night';
  for (const [start, l] of PHASES) if (minute >= start) label = l;
  return label;
}

/** 混合兩組配色（顏色交給呼叫端以 THREE.Color 處理） */
export function mixPalette(pa, pb, t, ColorCtor) {
  const out = {};
  for (const k of Object.keys(pa)) {
    if (NUM_KEYS.includes(k)) out[k] = pa[k] + (pb[k] - pa[k]) * t;
    else out[k] = new ColorCtor(pa[k]).lerp(new ColorCtor(pb[k]), t);
  }
  return out;
}

/** 手動指定時段時使用的代表時間（決定太陽／月亮位置） */
export function minuteForLabel(label) {
  return { dawn: 6 * 60 + 30, day: 12 * 60, dusk: 19 * 60, night: 23 * 60 }[label];
}

export function nowMinute() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

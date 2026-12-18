/* =========================================================
   天氣：內部系統無法介接天氣資料，由登入頁左下角的面板手動切換（預設晴天）
   ========================================================= */
/* 天氣只分 3 種：
   晴天 = 正常畫面（依時段）
   陰天 = 疊一層透明黑、雲調深 20%
   雨天 = 疊一層較深的透明黑、雲調深 50% + 飄雨、遠景模糊
   veil：整個畫面疊的透明黑圖層不透明度（各時段相同）；rain：雨量 0～1
   overcast：雲層（0＝晴天 4 朵雲；1＝再加雲，星星月亮淡出、陽光變弱）；雲一律 50% 不透明
   cloudDark：雲的顏色調深比例
   rainTop：畫面上方的暗色漸層；blur：依遠近模糊（山與遠景最糊，車站列車不糊） */
export const WEATHER = {
  clear:  { veil: 0,   rain: 0,    overcast: 0, cloudDark: 0,   rainTop: 0,    blur: 0 },
  cloudy: { veil: 0.2, rain: 0,    overcast: 1, cloudDark: 0.2, rainTop: 0,    blur: 0 },
  rain:   { veil: 0.3, rain: 0.85, overcast: 1, cloudDark: 0.5, rainTop: 0.55, blur: 1 },
};
export const WEATHER_NAMES = { clear: '晴天', cloudy: '陰天', rain: '雨天' };

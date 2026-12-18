// 登入頁動態背景（index.js）的型別宣告；實作為設計稿的 JS 原始碼，不改寫成 TS。

/** 時段：dawn 清晨、day 白天、dusk 傍晚、night 夜晚；也可傳 'HH:MM' */
export type SceneTime = 'dawn' | 'day' | 'dusk' | 'night' | string;
export type SceneWeather = 'clear' | 'cloudy' | 'rain';

export interface LoginSceneOptions {
    /** 指定時段；未指定（空值）時依電腦系統時間 */
    time?: SceneTime | null;
    weather?: SceneWeather | null;
    /** 檢視用：直接跳到列車循環中的第 N 秒 */
    seq?: string | number | null;
    /** 素材目錄；傳 null 只用內嵌素材 */
    assetBase?: string | null;
    /** 車站要避開的元素（登入卡片） */
    avoid?: Element | null;
    /** 時段改變時通知；dark 為 true 表示夜晚，卡片應切成深色 */
    onPhase?: (info: { label: string; dark: boolean }) => void;
    onStatus?: (info: { label: string; weather: SceneWeather; weatherName: string }) => void;
}

export interface LoginScene {
    setTime(v: SceneTime | ''): void;
    setWeather(v: SceneWeather): void;
    readonly status: { label?: string; weather?: SceneWeather };
    destroy(): void;
}

/** 不支援 WebGL 時回傳 null（保留 CSS 漸層背景） */
export function initLoginScene(container: HTMLElement, options?: LoginSceneOptions): LoginScene | null;

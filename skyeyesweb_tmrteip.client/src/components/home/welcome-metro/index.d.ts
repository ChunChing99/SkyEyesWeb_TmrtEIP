// 首頁歡迎卡捷運動畫（index.js）的型別宣告；實作為設計稿的 JS 原始碼，不改寫成 TS。

export interface WelcomeMetro {
    /** 停止動畫、移除畫面（元件卸載時呼叫） */
    destroy(): void;
}

/**
 * host 須放在 .welcome 卡片內：會量卡片寬度，並避開 .welcome__text（h1、.welcome__meta 的子元素）與 .welcome__actions；
 * 空間不足時把 host 設為 hidden。
 */
export function initWelcomeMetro(host: HTMLElement): WelcomeMetro;

import type { LayoutConfig } from '@/sakai/layout/composables/layout';
import { generatePalette, relativeLuminance } from '@/sakai/utils/colorPalette';
import { $t } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import Lara from '@primeuix/themes/lara';
import Nora from '@primeuix/themes/nora';

export interface ThemeConfigFile {
    version: 1;
    preset: string;
    primary: string;
    surface: string;
    content: string;
    menu: string;
    /** 選填：舊版設定檔沒有此欄位時，Header 沿用 Content 色 */
    header?: string;
    /** 選填：Header 字色；未設定時依 Header 底色亮度自動決定 */
    headerText?: string;
    menuMode: string;
    darkTheme: boolean;
}

export const PRESETS = { Aura, Lara, Nora };
export const PRESET_NAMES = Object.keys(PRESETS);
export const MENU_MODE_VALUES = ['static', 'overlay'];

const HEX_COLOR_PATTERN = /^#?[0-9a-fA-F]{6}$/;

export function isValidThemeConfig(value: unknown): value is ThemeConfigFile {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const v = value as Record<string, unknown>;

    return (
        typeof v.preset === 'string' &&
        PRESET_NAMES.includes(v.preset) &&
        typeof v.primary === 'string' &&
        HEX_COLOR_PATTERN.test(v.primary) &&
        typeof v.surface === 'string' &&
        HEX_COLOR_PATTERN.test(v.surface) &&
        typeof v.content === 'string' &&
        HEX_COLOR_PATTERN.test(v.content) &&
        typeof v.menu === 'string' &&
        HEX_COLOR_PATTERN.test(v.menu) &&
        (v.header === undefined || (typeof v.header === 'string' && HEX_COLOR_PATTERN.test(v.header))) &&
        (v.headerText === undefined || (typeof v.headerText === 'string' && HEX_COLOR_PATTERN.test(v.headerText))) &&
        typeof v.menuMode === 'string' &&
        MENU_MODE_VALUES.includes(v.menuMode) &&
        typeof v.darkTheme === 'boolean'
    );
}

export function buildPresetExtension(colors: { primary: string; content: string; menu: string }) {
    const primaryPalette = generatePalette(colors.primary);
    const contentPalette = generatePalette(colors.content);
    const menuPalette = generatePalette(colors.menu);

    return {
        semantic: {
            primary: primaryPalette,
            colorScheme: {
                light: {
                    primary: {
                        color: '{primary.500}',
                        contrastColor: '#ffffff',
                        hoverColor: '{primary.600}',
                        activeColor: '{primary.700}'
                    },
                    highlight: {
                        background: '{primary.50}',
                        focusBackground: '{primary.100}',
                        color: '{primary.700}',
                        focusColor: '{primary.800}'
                    },
                    content: {
                        background: contentPalette['50']
                    },
                    overlay: {
                        popover: {
                            background: menuPalette['50']
                        }
                    }
                },
                dark: {
                    primary: {
                        color: '{primary.400}',
                        contrastColor: '{surface.900}',
                        hoverColor: '{primary.300}',
                        activeColor: '{primary.200}'
                    },
                    highlight: {
                        background: 'color-mix(in srgb, {primary.400}, transparent 84%)',
                        focusBackground: 'color-mix(in srgb, {primary.400}, transparent 76%)',
                        color: 'rgba(255,255,255,.87)',
                        focusColor: 'rgba(255,255,255,.87)'
                    },
                    content: {
                        background: contentPalette['900']
                    },
                    overlay: {
                        popover: {
                            background: menuPalette['900']
                        }
                    }
                }
            }
        }
    };
}

export function buildSurfacePalette(surfaceHex: string) {
    return { 0: '#ffffff', ...generatePalette(surfaceHex) };
}

const HEADER_VAR_NAMES = [
    '--topbar-bg-light',
    '--topbar-bg-dark',
    '--topbar-hover-light',
    '--topbar-hover-dark',
    '--topbar-text-light',
    '--topbar-text-dark'
] as const;

type HeaderVarName = (typeof HEADER_VAR_NAMES)[number];

/** 背景亮度低於此值時，白字的對比度高於黑字（WCAG 對比度兩者相等的分界點） */
const DARK_BACKGROUND_LUMINANCE = 0.179;

/**
 * 依背景色決定文字與 hover 色：深底配白字、hover 往白色混；淺底沿用主題文字色（空字串 = 不覆寫）、hover 往黑色混。
 */
function colorsOn(background: string) {
    const isDark = relativeLuminance(background) < DARK_BACKGROUND_LUMINANCE;

    return {
        text: isDark ? '#ffffff' : '',
        hover: isDark ? `color-mix(in srgb, ${background}, #ffffff 15%)` : `color-mix(in srgb, ${background}, #000000 8%)`
    };
}

const MENU_VAR_NAMES = ['--menu-bg-light', '--menu-bg-dark', '--menu-hover-light', '--menu-hover-dark', '--menu-text-light', '--menu-text-dark'] as const;

type MenuVarName = (typeof MENU_VAR_NAMES)[number];

/** 深色模式的選單配色固定使用 system_web 設計稿 tokens.css（app-dark 的 --c-sidebar-*），不隨 Menu 色變動 */
const MENU_DARK = { background: '#0f1828', hover: '#172335', text: '#c9d4e1' } as const;

/**
 * 側邊選單與 Header 手機版選單的底色：淺色模式直接使用設定的 Menu 色（不淡化），hover 與文字色依背景亮度自動決定（同 Header）；
 * 深色模式固定使用 MENU_DARK。
 */
export function computeMenuVars(menuHex: string): Record<MenuVarName, string> {
    const lightBackground = menuHex.startsWith('#') ? menuHex : `#${menuHex}`;
    const light = colorsOn(lightBackground);

    return {
        '--menu-bg-light': lightBackground,
        '--menu-bg-dark': MENU_DARK.background,
        '--menu-hover-light': light.hover,
        '--menu-hover-dark': MENU_DARK.hover,
        '--menu-text-light': light.text,
        '--menu-text-dark': MENU_DARK.text
    };
}

/** 寫入選單專用 CSS 變數；值為空字串的變數移除，改用主題預設值 */
export function applyMenuVars(menuHex: string) {
    const style = document.documentElement.style;
    const vars = computeMenuVars(menuHex);

    MENU_VAR_NAMES.forEach((name) => {
        if (vars[name]) {
            style.setProperty(name, vars[name]);
        } else {
            style.removeProperty(name);
        }
    });
}

/**
 * 淺色模式直接使用設定的 Header 色（不淡化）；深色模式使用同色系的 900 色階，避免在深色畫面中出現亮色區塊。
 * hover 色依背景亮度自動決定；文字色有指定 textHex 時固定使用（淺色、深色模式皆同），否則依背景亮度自動決定。
 */
export function computeHeaderVars(headerHex: string, textHex = ''): Record<HeaderVarName, string> {
    const lightBackground = headerHex.startsWith('#') ? headerHex : `#${headerHex}`;
    const darkBackground = generatePalette(headerHex)['900'] ?? lightBackground;
    const light = colorsOn(lightBackground);
    const dark = colorsOn(darkBackground);
    const fixedText = textHex && !textHex.startsWith('#') ? `#${textHex}` : textHex;

    return {
        '--topbar-bg-light': lightBackground,
        '--topbar-bg-dark': darkBackground,
        '--topbar-hover-light': light.hover,
        '--topbar-hover-dark': dark.hover,
        '--topbar-text-light': fixedText || light.text,
        '--topbar-text-dark': fixedText || dark.text
    };
}

/**
 * 寫入 Header 專用 CSS 變數；傳入空字串則全部移除，讓 Header 退回沿用 Content 色。
 * 值為空字串的變數同樣移除，改用主題預設值。
 */
export function applyHeaderVars(headerHex: string, textHex = '') {
    const style = document.documentElement.style;
    const vars = headerHex ? computeHeaderVars(headerHex, textHex) : null;

    HEADER_VAR_NAMES.forEach((name) => {
        const value = vars?.[name];

        if (value) {
            style.setProperty(name, value);
        } else {
            style.removeProperty(name);
        }
    });

    // 有自訂 Header 色時關閉預設的流動漸層（_topbar.scss），改顯示純色；未自訂則恢復漸層
    if (vars) {
        style.setProperty('--topbar-bg-image', 'none');
    } else {
        style.removeProperty('--topbar-bg-image');
    }
}

/**
 * Applies a full theme configuration: mutates layoutConfig, swaps the active
 * PrimeVue preset/palettes, sets dark mode, and updates the menu and header vars.
 */
export function applyThemeConfig(config: ThemeConfigFile, layoutConfig: LayoutConfig, setDarkTheme: (value: boolean) => void) {
    layoutConfig.primary = config.primary;
    layoutConfig.surface = config.surface;
    layoutConfig.content = config.content;
    layoutConfig.menu = config.menu;
    layoutConfig.header = config.header ?? '';
    layoutConfig.headerText = config.headerText ?? '';
    layoutConfig.menuMode = config.menuMode;
    layoutConfig.preset = config.preset;

    setDarkTheme(config.darkTheme);

    const presetValue = PRESETS[config.preset as keyof typeof PRESETS];

    $t().preset(presetValue).preset(buildPresetExtension(config)).surfacePalette(buildSurfacePalette(config.surface)).use({ useDefaultOptions: true });

    applyMenuVars(config.menu);
    applyHeaderVars(layoutConfig.header, layoutConfig.headerText);
}

/**
 * Fetches theme-config.json (served from public/, under the app's base path) if present, validating its
 * shape. Returns null when the file is missing or invalid so callers can fall
 * back to the built-in defaults without treating it as an error.
 */
export async function fetchDefaultThemeConfig(): Promise<ThemeConfigFile | null> {
    try {
        // 正式環境部署於 IIS 子路徑（VITE_BASE_PATH），需加上 BASE_URL 才找得到 public/ 下的檔案
        const response = await fetch(`${import.meta.env.BASE_URL}theme-config.json`, { cache: 'no-store' });

        if (!response.ok) {
            return null;
        }

        const data: unknown = await response.json();

        if (!isValidThemeConfig(data)) {
            console.warn('Ignoring theme-config.json: file does not match the expected theme configuration shape.');

            return null;
        }

        return data;
    } catch {
        return null;
    }
}

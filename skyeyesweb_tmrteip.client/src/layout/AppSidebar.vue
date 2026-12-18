<script setup lang="ts">
// 比照 src/sakai/layout/AppSidebar.vue，差別只在改用本專案的 AppMenu。
import { useLayout } from '@/sakai/layout/composables/layout';
import { onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppMenu from './AppMenu.vue';

const { layoutState, isDesktop, hasOpenOverlay } = useLayout();
const route = useRoute();
const sidebarRef = ref<HTMLElement | null>(null);
let outsideClickListener: ((event: Event) => void) | null = null;

watch(
    () => route.path,
    (newPath) => {
        if (isDesktop()) layoutState.activePath = null;
        else layoutState.activePath = newPath;

        layoutState.overlayMenuActive = false;
        layoutState.mobileMenuActive = false;
        layoutState.menuHoverActive = false;
    },
    { immediate: true }
);

watch(hasOpenOverlay, (newVal) => {
    if (isDesktop()) {
        if (newVal) bindOutsideClickListener();
        else unbindOutsideClickListener();
    }
});

const bindOutsideClickListener = () => {
    if (!outsideClickListener) {
        outsideClickListener = (event: Event) => {
            if (isOutsideClicked(event)) {
                layoutState.overlayMenuActive = false;
            }
        };

        document.addEventListener('click', outsideClickListener);
    }
};

const unbindOutsideClickListener = () => {
    if (outsideClickListener) {
        document.removeEventListener('click', outsideClickListener);
        outsideClickListener = null;
    }
};

const isOutsideClicked = (event: Event) => {
    const target = event.target as Node | null;
    const topbarButtonEl = document.querySelector('.layout-menu-button');

    return !(sidebarRef.value?.isSameNode(target) || sidebarRef.value?.contains(target) || topbarButtonEl?.isSameNode(target) || topbarButtonEl?.contains(target));
};

onBeforeUnmount(() => {
    unbindOutsideClickListener();
});
</script>

<template>
    <div ref="sidebarRef" class="layout-sidebar">
        <AppMenu />
    </div>
</template>

<style scoped lang="scss">
/*
 * 選單項目的選取、hover 樣式比照 system_web 設計稿（css/app.css 的 .menu-item）：
 * hover 只換底色；選取為淡色底 + 主色粗體字 + 左側 4px 色條。
 * 顏色由主色（theme-config.json 的 primary）推算，主題設定器改主色時跟著變；hover 底色沿用 --menu-hover（依 Menu 色自動計算）。
 * 只套在 DEMO 的側邊選單，不影響 src/sakai 範本頁共用的 _menu.scss。
 */
.layout-sidebar {
    --menu-active-bg: color-mix(in srgb, var(--primary-color) 10%, #ffffff);
    --menu-active-text: var(--primary-color);
    --menu-active-bar: var(--p-primary-400);
}

/* 整段寫在 :global() 內：Vue 會把 `:global(.app-dark) .layout-sidebar` 編譯成只剩 .app-dark，變數蓋不過上方規則 */
:global(.app-dark .layout-sidebar) {
    --menu-active-bg: color-mix(in srgb, var(--primary-color) 14%, transparent);
    --menu-active-bar: var(--primary-color);
}

.layout-sidebar :deep(.layout-menu ul a) {
    transition:
        background-color var(--element-transition-duration),
        color var(--element-transition-duration);

    &:hover {
        background-color: var(--menu-hover);
    }

    &.active-route {
        background-color: var(--menu-active-bg);
        color: var(--menu-active-text);
        font-weight: 700;

        .layout-menuitem-icon {
            color: var(--menu-active-text);
        }

        &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0.5rem;
            bottom: 0.5rem;
            width: 4px;
            border-radius: 0 4px 4px 0;
            background-color: var(--menu-active-bar);
        }
    }
}
</style>

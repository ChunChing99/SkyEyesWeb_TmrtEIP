<script setup lang="ts">
// 歡迎卡底部的捷運進出站動畫比照 system_web 設計稿（.welcome__metro）：見 ./welcome-metro。
// 動畫程式靠 class 找版面：.welcome（卡片）、.welcome__meta 的子元素（文字右緣）、.welcome__actions（按鈕左緣），
// 兩者之間放不下車站時自動隱藏（例如手機版按鈕換到下一行）。
import { HomeDemoService, type HomeUser } from '@/pages/Home/homeDemoService';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { initWelcomeMetro, type WelcomeMetro } from './welcome-metro/index.js';

const emit = defineEmits<{ (e: 'demo', label: string): void }>();

const user = ref<HomeUser | null>(null);
const now = new Date();

const greeting = computed(() => {
    const hour = now.getHours();
    if (hour < 12) return '早安';
    if (hour < 18) return '午安';
    return '晚安';
});

const weekDay = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
const today = `${now.format('yyyy 年 M 月 d 日')}（星期${weekDay}）`;

const metroEl = ref<HTMLElement | null>(null);
let metro: WelcomeMetro | null = null;

onMounted(async () => {
    user.value = await HomeDemoService.getUser();
    // 等姓名、部門渲染後再啟動，車站位置才會避開文字（之後卡片尺寸變動由動畫內的 ResizeObserver 處理）
    await nextTick();
    if (metroEl.value) metro = initWelcomeMetro(metroEl.value);
});

onBeforeUnmount(() => {
    metro?.destroy();
    metro = null;
});
</script>

<template>
    <div class="welcome card mb-0 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-linear-to-r from-primary-50 to-surface-0 dark:from-primary-400/10 dark:to-surface-900">
        <div class="welcome__text flex items-center gap-4">
            <Avatar :label="user?.name.charAt(0)" size="xlarge" shape="circle" class="bg-primary! text-primary-contrast! shrink-0" />
            <div class="welcome__meta">
                <div class="text-2xl font-semibold text-surface-900 dark:text-surface-0 mb-1">{{ greeting }}，{{ user?.name }}</div>
                <div class="text-muted-color">{{ user?.dept }} · {{ user?.position }}</div>
                <div class="text-muted-color mt-1"><i class="pi pi-calendar mr-2"></i>{{ today }}</div>
            </div>
        </div>
        <div class="welcome__actions flex flex-wrap gap-2">
            <Button label="新增申請" icon="pi pi-plus" @click="emit('demo', '新增申請')" />
            <Button label="待我簽核" icon="pi pi-pen-to-square" severity="secondary" outlined @click="emit('demo', '待我簽核')" />
        </div>
        <!-- 捷運進出站動畫：貼齊卡片底邊、左右邊緣淡出 -->
        <div ref="metroEl" class="welcome__metro" aria-hidden="true"></div>
    </div>
</template>

<style scoped>
.welcome {
    position: relative;
    overflow: hidden;
}

/* 文字與按鈕疊在動畫上方 */
.welcome__text,
.welcome__actions {
    position: relative;
    z-index: 1;
}

.welcome__metro {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    line-height: 0;
    /* --fade 由動畫程式寫入（56px） */
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 56px), #000 calc(100% - var(--fade, 56px)), transparent);
    mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 56px), #000 calc(100% - var(--fade, 56px)), transparent);
}

.welcome__metro[hidden] {
    display: none;
}

.welcome__metro :deep(.welcome__metro-svg) {
    display: block;
    overflow: hidden;
}

/* 整段寫在 :global() 內：Vue 會把 `:global(.app-dark) .x` 編譯成只剩 .app-dark */
:global(.app-dark .welcome__metro) {
    filter: brightness(0.86) saturate(0.92);
}
</style>

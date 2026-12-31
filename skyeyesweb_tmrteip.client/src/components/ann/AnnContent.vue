<script setup lang="ts">
// 公告內文顯示（公告管理詳細浮窗／首頁最新公告共用）：輸出前再次清理 HTML
import { sanitizeHtml } from '@/pages/ANN/annDemoService';
import { computed } from 'vue';

const props = defineProps<{ html: string }>();
const safeHtml = computed(() => sanitizeHtml(props.html));
</script>

<template>
    <!-- eslint-disable-next-line vue/no-v-html -- 已經 sanitizeHtml 清理 -->
    <div class="ann-content" v-html="safeHtml"></div>
</template>

<style scoped>
.ann-content :deep(ul) {
    list-style: disc;
    padding-left: 1.5rem;
    margin: 0 0 0.75rem;
}
.ann-content :deep(ol) {
    list-style: decimal;
    padding-left: 1.5rem;
    margin: 0 0 0.75rem;
}
.ann-content :deep(p) {
    margin: 0 0 0.75rem;
}
.ann-content :deep(img) {
    display: inline-block;
    max-width: 100%;
    height: auto;
}
</style>

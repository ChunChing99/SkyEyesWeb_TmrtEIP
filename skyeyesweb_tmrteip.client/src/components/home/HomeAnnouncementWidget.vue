<script setup lang="ts">
// 首頁版塊「最新公告」：讀取公告管理 DEMO（pages/ANN/annDemoService.ts），固定以 DEMO 登入者（王小明）呈現。
// 只列出上架中且對象包含本人的公告；開啟明細才算已讀並累計點閱次數，只看到清單不算。
import AnnReadDialog from '@/components/ann/AnnReadDialog.vue';
import { AnnDemoService, categorySeverity, type Announcement } from '@/pages/ANN/annDemoService';
import { HOME_USER, orgName } from '@/pages/RES/resDemoService';
import { computed, onMounted, onUnmounted, ref } from 'vue';

const board = computed(() => AnnDemoService.board(HOME_USER));

/** 只列出目前有公告的分類；停用的分類若仍有上架公告也要能篩選 */
const categories = computed(() => [
    { label: '全部', value: 0 },
    ...AnnDemoService.getCategories()
        .filter((c) => board.value.some((a) => a.Category_id === c.Id))
        .map((c) => ({ label: c.Name, value: c.Id }))
]);
const category = ref(0);
// 選取的分類可能因公告下架而消失，此時視同全部
const activeCategory = computed({
    get: () => (categories.value.some((c) => c.value === category.value) ? category.value : 0),
    set: (v: number) => (category.value = v)
});
const filtered = computed(() => board.value.filter((a) => !activeCategory.value || a.Category_id === activeCategory.value));

const categoryName = (a: Announcement) => AnnDemoService.categoryName(a.Category_id);

const reader = ref<InstanceType<typeof AnnReadDialog> | null>(null);

// 定時更新目前時間，讓公告到點自動出現或消失
let timer: number | undefined;
onMounted(() => {
    AnnDemoService.tick();
    timer = window.setInterval(() => AnnDemoService.tick(), 15_000);
});
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
    <div class="card">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div class="font-semibold text-xl">最新公告</div>
            <SelectButton v-model="activeCategory" :options="categories" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
        </div>
        <ul class="list-none p-0 m-0">
            <li v-for="item in filtered" :key="item.AnnouncementId" class="border-b border-surface last:border-b-0">
                <button type="button" class="flex items-center gap-3 w-full text-left py-3 px-2 cursor-pointer rounded-border hover:bg-emphasis transition-colors" @click="reader?.open(item)">
                    <Tag :value="categoryName(item)" :severity="categorySeverity(categoryName(item))" class="shrink-0" />
                    <span class="flex-1 min-w-0">
                        <span class="block truncate text-surface-900 dark:text-surface-0" :class="{ 'font-semibold': !AnnDemoService.isRead(item.AnnouncementId, HOME_USER) }">
                            <i v-if="item.IsTop" class="pi pi-thumbtack text-red-500 mr-1" title="置頂"></i>
                            {{ item.Subject }}
                        </span>
                        <span class="block text-muted-color text-sm">{{ orgName(item.PublishOrg_id) }} · {{ item.StartTime.slice(0, 10) }}</span>
                    </span>
                    <Badge v-if="!AnnDemoService.isRead(item.AnnouncementId, HOME_USER)" value="未讀" severity="danger" class="shrink-0" />
                </button>
            </li>
            <li v-if="filtered.length === 0" class="text-center text-muted-color py-6">目前沒有公告</li>
        </ul>

        <AnnReadDialog ref="reader" :user="HOME_USER" />
    </div>
</template>

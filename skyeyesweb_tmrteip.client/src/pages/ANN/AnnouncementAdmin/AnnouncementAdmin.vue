<script setup lang="ts">
// 公告管理（DEMO）：依 docs/schemas/database_schema.md「公告資料表」建置。
//   公告清單：ANN_tbAnnouncement＋ANN_tbAnnouncementTarget；只列出本人發布的，系統管理員可看全部（作廢不顯示）。
//   公告審核：直屬主管或其代理人核准／退回，每次動作寫入 ANN_ttAnnouncementReview；不走電子簽核。
//   置頂排序、分類維護（ANN_tcCategory）：資訊處管理者專用。
// DEMO 可切換身分（公告管理者／主管／資訊處管理者）體驗完整流程；
// 資料來自 annDemoService.ts，不串接後端，重新整理頁面即還原。
// 支援 ?tab=list|review|top|category、?id={公告編號} 直接開啟公告。
import AnnCategoryManager from '@/components/ann/AnnCategoryManager.vue';
import AnnDetail from '@/components/ann/AnnDetail.vue';
import AnnEditDialog from '@/components/ann/AnnEditDialog.vue';
import AnnReviewPanel from '@/components/ann/AnnReviewPanel.vue';
import AnnTable from '@/components/ann/AnnTable.vue';
import AnnTopPanel from '@/components/ann/AnnTopPanel.vue';
import { ANN_PERSONAS, AnnDemoService, DISPLAY_STATUS, displayStatus, type DisplayStatus } from '@/pages/ANN/annDemoService';
import { userName } from '@/pages/RES/resDemoService';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

//#region DEMO 身分

const persona = computed({
    get: () => AnnDemoService.currentUser,
    set: (v: string) => (AnnDemoService.currentUser = v)
});
const personaOptions = ANN_PERSONAS.map((p) => ({ ...p, label: `${userName(p.User_No)}－${p.role}` }));
const isAnnAdmin = computed(() => AnnDemoService.isAnnAdmin());
const isSystemAdmin = computed(() => AnnDemoService.isSystemAdmin());

//#endregion

//#region 公告清單

const managed = computed(() => AnnDemoService.managed());
const keyword = ref('');
const categoryFilter = ref<number | null>(null);
const statusFilter = ref<DisplayStatus | null>(null);
const onlyMine = ref(false);

const LIST_STATUSES: DisplayStatus[] = ['REVIEWING', 'RETURNED', 'SCHEDULED', 'ONLINE', 'OFFLINE'];
const statusOptions = LIST_STATUSES.map((value) => ({ label: DISPLAY_STATUS[value].label, value }));
const categoryOptions = computed(() => AnnDemoService.getCategories().map((c) => ({ label: c.Enabled ? c.Name : `${c.Name}（已停用）`, value: c.Id })));

const rows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    return managed.value.filter(
        (a) =>
            (!k || a.Subject.toLowerCase().includes(k) || a.AnnouncementId.toLowerCase().includes(k)) &&
            (!categoryFilter.value || a.Category_id === categoryFilter.value) &&
            (!statusFilter.value || displayStatus(a) === statusFilter.value) &&
            (!onlyMine.value || a.Publisher_User_No === persona.value)
    );
});

const SUMMARY_STYLE: Record<string, { icon: string; cls: string }> = {
    REVIEWING: { icon: 'pi pi-hourglass', cls: 'text-orange-500 bg-orange-100 dark:bg-orange-400/10' },
    RETURNED: { icon: 'pi pi-undo', cls: 'text-red-500 bg-red-100 dark:bg-red-400/10' },
    SCHEDULED: { icon: 'pi pi-clock', cls: 'text-blue-500 bg-blue-100 dark:bg-blue-400/10' },
    ONLINE: { icon: 'pi pi-megaphone', cls: 'text-green-500 bg-green-100 dark:bg-green-400/10' },
    OFFLINE: { icon: 'pi pi-eye-slash', cls: 'text-slate-500 bg-slate-100 dark:bg-slate-400/10' }
};
const summary = computed(() => statusOptions.map((s) => ({ ...s, ...SUMMARY_STYLE[s.value]!, count: managed.value.filter((a) => displayStatus(a) === s.value).length })));

function filterByStatus(value: DisplayStatus) {
    statusFilter.value = statusFilter.value === value ? null : value;
}

//#endregion

//#region 頁籤（公告審核固定顯示，其餘依身分）

const pendingCount = computed(() => AnnDemoService.pendingReview().length);
const canManage = computed(() => isAnnAdmin.value || isSystemAdmin.value);
const tabs = computed(() => [
    ...(canManage.value ? [{ value: 'list', label: '公告清單', icon: 'pi pi-list', badge: 0 }] : []),
    { value: 'review', label: '公告審核', icon: 'pi pi-pen-to-square', badge: pendingCount.value },
    ...(isSystemAdmin.value
        ? [
              { value: 'top', label: '置頂排序', icon: 'pi pi-thumbtack', badge: 0 },
              { value: 'category', label: '分類維護', icon: 'pi pi-tags', badge: 0 }
          ]
        : [])
]);
const tab = ref('list');

function ensureTab() {
    if (!tabs.value.some((t) => t.value === tab.value)) tab.value = tabs.value[0]!.value;
}
watch(tabs, ensureTab);

//#endregion

//#region 詳細浮窗與編輯視窗

const detailVisible = ref(false);
const detailId = ref<string | null>(null);
const editVisible = ref(false);
const editId = ref<string | null>(null);

function openDetail(id: string) {
    detailId.value = id;
    detailVisible.value = true;
}

function openEdit(id: string | null) {
    detailVisible.value = false;
    editId.value = id;
    editVisible.value = true;
}

// 切換身分後清除前一身分的篩選與開啟中的公告
watch(persona, () => {
    detailVisible.value = false;
    editVisible.value = false;
    keyword.value = '';
    categoryFilter.value = null;
    statusFilter.value = null;
    onlyMine.value = false;
    // 有待審核公告的身分直接進入審核，其餘回到第一個頁籤
    tab.value = pendingCount.value ? 'review' : tabs.value[0]!.value;
});

watch(
    () => route.query,
    (q) => {
        if (typeof q.tab === 'string') tab.value = q.tab;
        ensureTab();
        const a = typeof q.id === 'string' ? AnnDemoService.get(q.id) : undefined;
        if (a && AnnDemoService.canView(a)) openDetail(a.AnnouncementId);
    },
    { immediate: true }
);

//#endregion

// 定時更新目前時間，讓排程中／上架／下架自動變化
let timer: number | undefined;
onMounted(() => {
    AnnDemoService.tick();
    timer = window.setInterval(() => AnnDemoService.tick(), 15_000);
});
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">公告管理</div>
                <div class="text-muted-color mt-1">公告由發布單位的直屬主管審核後，依上架時間自動顯示（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <div class="flex flex-col gap-1 w-full sm:w-auto min-w-0">
                <label for="annPersona" class="text-xs text-muted-color"><i class="pi pi-user-edit mr-1"></i>DEMO 切換身分</label>
                <Select v-model="persona" inputId="annPersona" :options="personaOptions" optionLabel="label" optionValue="User_No" class="w-full sm:w-96">
                    <template #option="{ option }">
                        <i :class="option.icon" class="mr-2 text-muted-color"></i>
                        <span>{{ userName(option.User_No) }}</span>
                        <span class="text-muted-color text-sm ml-2">{{ option.role }}</span>
                    </template>
                </Select>
            </div>
        </div>

        <Tabs v-model:value="tab" scrollable>
            <TabList>
                <Tab v-for="t in tabs" :key="t.value" :value="t.value">
                    <i :class="t.icon" class="mr-2"></i>{{ t.label }}
                    <Badge v-if="t.badge" :value="t.badge" severity="danger" size="small" class="ml-2" />
                </Tab>
            </TabList>
            <TabPanels class="px-0!">
                <TabPanel v-if="canManage" value="list">
                    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                        <button
                            v-for="s in summary"
                            :key="s.value"
                            type="button"
                            class="flex items-center gap-3 rounded-border border p-3 text-left hover:border-primary transition-colors cursor-pointer"
                            :class="statusFilter === s.value ? 'border-primary' : 'border-surface-200 dark:border-surface-700'"
                            :aria-pressed="statusFilter === s.value"
                            @click="filterByStatus(s.value)"
                        >
                            <span class="flex items-center justify-center w-10 h-10 rounded-full shrink-0" :class="s.cls"><i :class="s.icon"></i></span>
                            <span>
                                <span class="block text-xl font-semibold leading-tight">{{ s.count }}</span>
                                <span class="block text-xs text-muted-color">{{ s.label }}</span>
                            </span>
                        </button>
                    </div>

                    <div class="flex flex-wrap items-center gap-3 mb-4">
                        <InputText v-model="keyword" placeholder="搜尋主旨或公告編號" aria-label="搜尋主旨或公告編號" class="w-full sm:w-64" />
                        <Select v-model="categoryFilter" :options="categoryOptions" optionLabel="label" optionValue="value" showClear placeholder="全部分類" aria-label="分類" class="w-full sm:w-40" />
                        <Select v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" showClear placeholder="全部狀態" aria-label="狀態" class="w-full sm:w-40" />
                        <div v-if="isSystemAdmin" class="flex items-center gap-2">
                            <Checkbox v-model="onlyMine" inputId="annOnlyMine" binary />
                            <label for="annOnlyMine" class="text-sm">只看我發布的</label>
                        </div>
                        <Button v-if="isAnnAdmin" label="新增公告" icon="pi pi-plus" class="sm:ml-auto" @click="openEdit(null)" />
                    </div>
                    <AnnTable :rows="rows" :emptyText="managed.length ? '沒有符合條件的公告' : '您還沒有發布過公告'" @open="openDetail" />
                </TabPanel>

                <TabPanel value="review">
                    <AnnReviewPanel @open="openDetail" />
                </TabPanel>

                <TabPanel v-if="isSystemAdmin" value="top"><AnnTopPanel @open="openDetail" /></TabPanel>
                <TabPanel v-if="isSystemAdmin" value="category"><AnnCategoryManager /></TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <AnnDetail v-model:visible="detailVisible" :announcementId="detailId" @edit="openEdit" />
    <AnnEditDialog v-model:visible="editVisible" :announcementId="editId" @submitted="openDetail" />
</template>

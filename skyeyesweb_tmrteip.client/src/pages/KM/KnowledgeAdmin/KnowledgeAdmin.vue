<script setup lang="ts">
// 知識管理後台（DEMO）：依 docs/schemas/database_schema.md「知識管理資料表」建置。
//   知識清單：KM_tbKnowledge（主檔）＋ KM_ttKnowledgeVersion（上架版本／進行中版本），左側以 KM_tbCategory 分類樹篩選；
//             點選後開啟詳細抽屜（components/km/KmKnowledgeDetail.vue）處理改版、草稿編輯、送審、停用。
//   分類維護：KM_tbCategory 樹狀多層級（components/km/KmCategoryManager.vue）。
//   操作紀錄：KM_ttKnowledgeLog（components/km/KmLogTable.vue）。
// 資料來自 kmDemoService.ts，不串接後端，重新整理頁面即還原。
import KmCategoryManager from '@/components/km/KmCategoryManager.vue';
import KmKnowledgeDetail from '@/components/km/KmKnowledgeDetail.vue';
import KmLogTable from '@/components/km/KmLogTable.vue';
import { KmDemoService, KmRuleError, ORG_CODE_OPTIONS, VERSION_STATUS, today, type KmKnowledgeRow } from '@/pages/KM/kmDemoService';
import type { TreeNode } from 'primevue/treenode';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';

const toast = useToast();
const route = useRoute();

const tab = ref('knowledge');

//#region 知識清單

const keyword = ref('');
const statusFilter = ref<'all' | 'published' | 'working' | 'reviewing' | 'unpublished' | 'disabled'>('all');
const statusOptions = [
    { label: '全部', value: 'all' },
    { label: '上架中', value: 'published' },
    { label: '有草稿', value: 'working' },
    { label: '簽核中', value: 'reviewing' },
    { label: '未發行', value: 'unpublished' },
    { label: '已停用', value: 'disabled' }
];

const rows = computed(() => KmDemoService.getRows());

const summary = computed(() => ({
    total: rows.value.length,
    published: rows.value.filter((r) => r.published && r.knowledge.Enabled && !r.notStarted && !r.expired).length,
    reviewing: rows.value.filter((r) => r.working?.VersionStatus === 'REVIEWING').length,
    draft: rows.value.filter((r) => r.working?.VersionStatus === 'DRAFT').length,
    disabled: rows.value.filter((r) => !r.knowledge.Enabled).length
}));

// 左側分類樹（含子分類一併篩選）
const selectedCategory = ref<Record<string, boolean>>({ all: true });
const selectedCategoryId = computed(() => {
    const key = Object.keys(selectedCategory.value)[0];
    return key && key !== 'all' ? Number(key) : null;
});

function countIn(ids: Set<number>): number {
    return rows.value.filter((r) => ids.has(r.shown.Category_id)).length;
}

function descendants(id: number): Set<number> {
    const all = KmDemoService.getCategories();
    const set = new Set<number>([id]);
    const walk = (pid: number) =>
        all
            .filter((c) => c.ParentId === pid)
            .forEach((c) => {
                set.add(c.Id);
                walk(c.Id);
            });
    walk(id);
    return set;
}

function buildTree(parentId: number): TreeNode[] {
    return KmDemoService.getCategories()
        .filter((c) => c.ParentId === parentId)
        .sort((a, b) => a.Ord - b.Ord || a.Id - b.Id)
        .map((c) => ({
            key: String(c.Id),
            label: c.Name,
            data: { count: countIn(descendants(c.Id)), usable: KmDemoService.isCategoryUsable(c.Id) },
            children: buildTree(c.Id)
        }));
}

const categoryTree = computed<TreeNode[]>(() => [{ key: 'all', label: '全部分類', data: { count: rows.value.length, usable: true }, icon: 'pi pi-th-large', children: [] }, ...buildTree(0)]);
const expandedKeys = ref<Record<string, boolean>>(Object.fromEntries(KmDemoService.getCategories().filter((c) => c.ParentId === 0).map((c) => [String(c.Id), true])));

const filteredRows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    const catIds = selectedCategoryId.value ? descendants(selectedCategoryId.value) : null;
    return rows.value
        .filter((r) => {
            if (catIds && !catIds.has(r.shown.Category_id)) return false;
            if (k) {
                const v = r.shown;
                const tags = KmDemoService.getTags(v.KnowledgeId, v.VersionNo);
                if (![r.knowledge.KnowledgeId, v.Subject, v.TmrtProjectCode ?? '', ...tags].some((x) => x.toLowerCase().includes(k))) return false;
            }
            switch (statusFilter.value) {
                case 'published':
                    return !!r.published && r.knowledge.Enabled;
                case 'working':
                    return r.working?.VersionStatus === 'DRAFT';
                case 'reviewing':
                    return r.working?.VersionStatus === 'REVIEWING';
                case 'unpublished':
                    return !r.published;
                case 'disabled':
                    return !r.knowledge.Enabled;
            }
            return true;
        })
        .sort((a, b) => (b.shown.update_dt ?? b.shown.insert_dt).localeCompare(a.shown.update_dt ?? a.shown.insert_dt));
});

function orgLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? (code || '不分部門');
}

//#endregion

//#region 詳細抽屜

const detailVisible = ref(false);
const detailId = ref<string | null>(null);

function openDetail(r: KmKnowledgeRow | string) {
    detailId.value = typeof r === 'string' ? r : r.knowledge.KnowledgeId;
    detailVisible.value = true;
}

//#endregion

//#region 新增知識

const newVisible = ref(false);
const newSubmitted = ref(false);
const newForm = ref<{ OrgCode: string; Category_id: number | null; Subject: string }>({ OrgCode: 'IT', Category_id: null, Subject: '' });

const categoryOptions = computed(() =>
    KmDemoService.getCategories()
        .map((c) => ({ label: KmDemoService.categoryPath(c.Id), value: c.Id, disabled: !KmDemoService.isCategoryUsable(c.Id) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'zh-Hant'))
);

function openNew() {
    newForm.value = { OrgCode: 'IT', Category_id: selectedCategoryId.value && KmDemoService.isCategoryUsable(selectedCategoryId.value) ? selectedCategoryId.value : null, Subject: '' };
    newSubmitted.value = false;
    newVisible.value = true;
}

function doCreate() {
    newSubmitted.value = true;
    const f = newForm.value;
    if (!f.Category_id || !f.Subject.trim()) return;
    try {
        const k = KmDemoService.createKnowledge(f.OrgCode, f.Category_id, f.Subject);
        newVisible.value = false;
        toast.add({ severity: 'success', summary: '已建立知識', detail: `${k.KnowledgeId}（v1 草稿）`, life: 3000 });
        openDetail(k.KnowledgeId);
    } catch (e) {
        if (e instanceof KmRuleError) toast.add({ severity: 'error', summary: '無法建立', detail: e.message, life: 4000 });
        else throw e;
    }
}

//#endregion

// 支援 ?id=KM-... 直接開啟某則知識（例如首頁或簽核畫面連結過來）
if (typeof route.query.id === 'string' && rows.value.some((r) => r.knowledge.KnowledgeId === route.query.id)) openDetail(route.query.id);
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">知識管理</div>
                <div class="text-muted-color mt-1">知識分類、版本控管、電子簽核發行與操作稽核（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <Button v-if="tab === 'knowledge'" label="新增知識" icon="pi pi-plus" @click="openNew" />
        </div>

        <!-- 統計 -->
        <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div
                v-for="s in [
                    { label: '知識總數', value: summary.total, icon: 'pi pi-book', cls: 'text-blue-500 bg-blue-100 dark:bg-blue-400/10' },
                    { label: '前台可見', value: summary.published, icon: 'pi pi-globe', cls: 'text-green-500 bg-green-100 dark:bg-green-400/10' },
                    { label: '簽核中', value: summary.reviewing, icon: 'pi pi-send', cls: 'text-cyan-500 bg-cyan-100 dark:bg-cyan-400/10' },
                    { label: '草稿', value: summary.draft, icon: 'pi pi-pencil', cls: 'text-orange-500 bg-orange-100 dark:bg-orange-400/10' },
                    { label: '已停用', value: summary.disabled, icon: 'pi pi-ban', cls: 'text-surface-500 bg-surface-100 dark:bg-surface-800' }
                ]"
                :key="s.label"
                class="flex items-center gap-3 rounded-border border border-surface-200 dark:border-surface-700 p-3"
            >
                <span class="flex items-center justify-center w-10 h-10 rounded-full shrink-0" :class="s.cls"><i :class="s.icon"></i></span>
                <div>
                    <div class="text-xl font-semibold leading-tight">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </div>
        </div>

        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="knowledge"><i class="pi pi-book mr-2"></i>知識清單</Tab>
                <Tab value="category"><i class="pi pi-sitemap mr-2"></i>分類維護</Tab>
                <Tab value="log"><i class="pi pi-history mr-2"></i>操作紀錄</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <!-- 知識清單 -->
                <TabPanel value="knowledge">
                    <div class="grid grid-cols-12 gap-6">
                        <div class="col-span-12 lg:col-span-3">
                            <div class="rounded-border border border-surface-200 dark:border-surface-700 p-2">
                                <Tree v-model:selectionKeys="selectedCategory" v-model:expandedKeys="expandedKeys" :value="categoryTree" selectionMode="single" :metaKeySelection="false" class="p-0! text-sm">
                                    <template #default="{ node }">
                                        <span class="flex items-center gap-2 w-full" :class="{ 'text-muted-color line-through': !node.data.usable }">
                                            <span class="truncate">{{ node.label }}</span>
                                            <Badge :value="node.data.count" severity="secondary" size="small" class="ml-auto" />
                                        </span>
                                    </template>
                                </Tree>
                            </div>
                            <div class="text-xs text-muted-color mt-2 px-1">選取分類時包含其下所有子分類；刪除線為已停用分類（含上層停用）。</div>
                        </div>

                        <div class="col-span-12 lg:col-span-9 min-w-0">
                            <div class="flex flex-wrap items-center gap-3 mb-4">
                                <IconField class="w-full md:w-72">
                                    <InputIcon class="pi pi-search" />
                                    <InputText v-model="keyword" placeholder="主題、知識代碼、專案編碼、標籤" class="w-full" />
                                </IconField>
                                <SelectButton v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
                            </div>

                            <DataTable :value="filteredRows" :dataKey="(r: KmKnowledgeRow) => r.knowledge.KnowledgeId" stripedRows scrollable :rows="10" paginator @rowDblclick="(e: { data: KmKnowledgeRow }) => openDetail(e.data)">
                                <template #empty>
                                    <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>查無符合的知識</div>
                                </template>
                                <Column header="主題" style="min-width: 16rem">
                                    <template #body="{ data }">
                                        <a class="font-medium text-primary cursor-pointer hover:underline" @click="openDetail(data)">{{ data.shown.Subject }}</a>
                                        <div class="text-xs text-muted-color mt-1">
                                            <span class="font-mono">{{ data.knowledge.KnowledgeId }}</span>
                                            <template v-if="data.shown.TmrtProjectCode"> · <span class="font-mono">{{ data.shown.TmrtProjectCode }}</span></template>
                                        </div>
                                    </template>
                                </Column>
                                <Column header="分類" style="min-width: 10rem">
                                    <template #body="{ data }"><span class="text-sm">{{ KmDemoService.categoryPath(data.shown.Category_id) }}</span></template>
                                </Column>
                                <Column header="上架版本" style="min-width: 9rem">
                                    <template #body="{ data }">
                                        <template v-if="data.published">
                                            <Tag :value="`v${data.published.VersionNo}`" severity="success" />
                                            <Tag v-if="data.notStarted" value="未開始" severity="info" class="ml-1" />
                                            <Tag v-if="data.expired" value="已過期" severity="warn" class="ml-1" />
                                            <div class="text-muted-color text-xs mt-1">{{ data.published.Published_dt }}</div>
                                        </template>
                                        <Tag v-else value="未發行" severity="secondary" />
                                    </template>
                                </Column>
                                <Column header="進行中版本" style="min-width: 8rem">
                                    <template #body="{ data }">
                                        <Tag v-if="data.working" :value="`v${data.working.VersionNo} ${VERSION_STATUS[data.working.VersionStatus as 'DRAFT' | 'REVIEWING'].label}`" :severity="VERSION_STATUS[data.working.VersionStatus as 'DRAFT' | 'REVIEWING'].severity" />
                                        <span v-else class="text-muted-color">-</span>
                                    </template>
                                </Column>
                                <Column header="上架期間" style="min-width: 9rem">
                                    <template #body="{ data }">
                                        <div class="text-sm" :class="{ 'text-blue-500': data.shown.StartDate && data.shown.StartDate > today() }">{{ data.shown.StartDate ?? '即時' }} 起</div>
                                        <div class="text-sm" :class="{ 'text-orange-500': data.shown.EndDate && data.shown.EndDate < today() }">{{ data.shown.EndDate ? `${data.shown.EndDate} 止` : '不限期' }}</div>
                                    </template>
                                </Column>
                                <Column header="歸屬組織" style="min-width: 6rem">
                                    <template #body="{ data }"><span class="text-sm">{{ orgLabel(data.knowledge.OrgCode) }}</span></template>
                                </Column>
                                <Column header="狀態" style="width: 6rem">
                                    <template #body="{ data }"><Tag :value="data.knowledge.Enabled ? '啟用' : '停用'" :severity="data.knowledge.Enabled ? 'success' : 'danger'" /></template>
                                </Column>
                                <Column style="width: 6rem">
                                    <template #body="{ data }"><Button label="管理" icon="pi pi-cog" size="small" outlined @click="openDetail(data)" /></template>
                                </Column>
                            </DataTable>
                        </div>
                    </div>
                </TabPanel>

                <TabPanel value="category">
                    <KmCategoryManager />
                </TabPanel>

                <TabPanel value="log">
                    <KmLogTable />
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <KmKnowledgeDetail v-model:visible="detailVisible" :knowledgeId="detailId" />

    <Dialog v-model:visible="newVisible" header="新增知識" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">歸屬組織</label>
                <Select v-model="newForm.OrgCode" :options="[{ label: '不分部門', value: '' }, ...ORG_CODE_OPTIONS]" optionLabel="label" optionValue="value" />
                <small class="text-muted-color">預設帶入建立人主要任職單位，兼任者可改選其他有效任職單位。</small>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">分類 <span class="text-red-500">*</span></label>
                <Select v-model="newForm.Category_id" :options="categoryOptions" optionLabel="label" optionValue="value" optionDisabled="disabled" filter placeholder="請選擇分類" :invalid="newSubmitted && !newForm.Category_id" />
                <Message v-if="newSubmitted && !newForm.Category_id" severity="error" size="small" variant="simple">請選擇分類</Message>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">主題 <span class="text-red-500">*</span></label>
                <InputText v-model="newForm.Subject" maxlength="200" :invalid="newSubmitted && !newForm.Subject.trim()" />
                <Message v-if="newSubmitted && !newForm.Subject.trim()" severity="error" size="small" variant="simple">請輸入主題</Message>
            </div>
            <div class="text-muted-color text-sm">
                知識編號將自動產生：<span class="font-mono">{{ ['KM', newForm.OrgCode, new Date().format('yyyyMMdd'), '流水號'].filter((x) => x).join('-') }}</span>；建立後為 v1 草稿，並預設加入建立人「指定人員／EDIT」權限，可接著上傳主要文件後送審。
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="newVisible = false" />
            <Button label="建立並編輯" icon="pi pi-check" @click="doCreate" />
        </template>
    </Dialog>

    <ConfirmDialog />
</template>

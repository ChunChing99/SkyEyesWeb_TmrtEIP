<script setup lang="ts">
// 簽核流程清單（DEMO）：電子簽核樣板的入口頁，列出所有流程定義（WF_tbDefine）與其版本狀態；
// 點「設計」進入 WF/FlowVersions 該流程的版本清單，再選擇版本進入 WF/FlowDesign 以拖曳方式設計關卡。資料來自 wfDemoService.ts，不串接後端。
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { FlowDesignDemoService, ORG_CODE_OPTIONS, analyzeFlow, formatIssuedCode, userLabel, type WfDefineDetail, type WfVersion } from '../wfDemoService';

const router = useRouter();
const toast = useToast();
const confirm = useConfirm();

const defines = ref<WfDefineDetail[]>([]);
const keyword = ref('');
const statusFilter = ref<'all' | 'published' | 'unpublished' | 'draft'>('all');

const statusOptions = [
    { label: '全部', value: 'all' },
    { label: '使用中', value: 'published' },
    { label: '未發行', value: 'unpublished' },
    { label: '有草稿', value: 'draft' }
];

/** 清單顯示用的彙整資料列 */
interface Row {
    define: WfDefineDetail;
    DefineId: string;
    ProcessName: string;
    OrgCode: string;
    current: WfVersion | null;
    draft: WfVersion | null;
    nodeCount: number;
    issueCount: number;
}

const rows = computed<Row[]>(() =>
    defines.value.map((d) => {
        const current = d.Versions.find((v) => v.VersionNo === d.VersionNo) ?? null;
        const draft = d.Versions.find((v) => !v.Published_dt) ?? null;
        const shown = draft ?? current ?? d.Versions[d.Versions.length - 1]!;
        return {
            define: d,
            DefineId: d.DefineId,
            ProcessName: (current ?? shown).ProcessName,
            OrgCode: d.OrgCode,
            current,
            draft,
            nodeCount: shown.Nodes.length,
            issueCount: draft ? analyzeFlow(draft.Nodes, draft.GatewayGroups).length : 0
        };
    })
);

const filteredRows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    return rows.value.filter((r) => {
        if (k && !r.DefineId.toLowerCase().includes(k) && !r.ProcessName.toLowerCase().includes(k)) return false;
        if (statusFilter.value === 'published') return !!r.current;
        if (statusFilter.value === 'unpublished') return !r.current;
        if (statusFilter.value === 'draft') return !!r.draft;
        return true;
    });
});

const summary = computed(() => ({
    total: rows.value.length,
    published: rows.value.filter((r) => r.current).length,
    draft: rows.value.filter((r) => r.draft).length
}));

function orgLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? code;
}

function openVersions(defineId: string) {
    router.push({ path: '/WF/FlowVersions', query: { id: defineId } });
}

//#region 新增流程定義

const newVisible = ref(false);
const newForm = ref({ OrgCode: '', ProcessName: '', ProcessDesc: '' });
const newSubmitted = ref(false);

function openNew() {
    newForm.value = { OrgCode: '', ProcessName: '', ProcessDesc: '' };
    newSubmitted.value = false;
    newVisible.value = true;
}

async function doCreate() {
    newSubmitted.value = true;
    const f = newForm.value;
    if (!f.OrgCode || !f.ProcessName.trim()) return;
    const d = await FlowDesignDemoService.createDefine(f.OrgCode, f.ProcessName.trim(), f.ProcessDesc.trim() || null);
    newVisible.value = false;
    toast.add({ severity: 'success', summary: '已建立流程', detail: `${d.DefineId}（版本 1 草稿）`, life: 3000 });
    router.push({ path: '/WF/FlowDesign', query: { id: d.DefineId, v: 1 } });
}

//#endregion

function doDelete(r: Row) {
    confirm.require({
        header: '刪除流程',
        message: `確定刪除「${r.ProcessName}」（${r.DefineId}）？此流程從未發行，刪除後無法復原。`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: async () => {
            await FlowDesignDemoService.deleteDefine(r.DefineId);
            toast.add({ severity: 'info', summary: '已刪除流程', detail: r.DefineId, life: 2500 });
        }
    });
}

onMounted(async () => {
    defines.value = await FlowDesignDemoService.getDefines();
});
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">簽核流程設計</div>
                <div class="text-muted-color mt-1">
                    共 {{ summary.total }} 個流程，{{ summary.published }} 個使用中，{{ summary.draft }} 個有草稿版本
                </div>
            </div>
            <Button label="新增流程" icon="pi pi-plus" @click="openNew" />
        </div>

        <div class="flex flex-wrap items-center gap-3 mb-4">
            <IconField class="w-full md:w-80">
                <InputIcon class="pi pi-search" />
                <InputText v-model="keyword" placeholder="搜尋流程名稱或代碼" class="w-full" />
            </IconField>
            <SelectButton v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" :allowEmpty="false" />
        </div>

        <DataTable :value="filteredRows" dataKey="DefineId" stripedRows scrollable :rows="10" paginator @rowDblclick="(e: { data: Row }) => openVersions(e.data.DefineId)">
            <template #empty>
                <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>查無符合的流程</div>
            </template>
            <Column header="流程名稱" style="min-width: 14rem">
                <template #body="{ data }">
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="openVersions(data.DefineId)">{{ data.ProcessName }}</a>
                    <div class="text-muted-color text-xs font-mono mt-1">{{ data.DefineId }}</div>
                </template>
            </Column>
            <Column header="歸屬組織" style="min-width: 7rem">
                <template #body="{ data }">{{ orgLabel(data.OrgCode) }}</template>
            </Column>
            <Column header="使用中版本" style="min-width: 10rem">
                <template #body="{ data }">
                    <template v-if="data.current">
                        <Tag :value="`v${data.current.VersionNo}`" severity="success" />
                        <div class="text-muted-color text-xs mt-1">{{ data.current.Published_dt }} 發行</div>
                    </template>
                    <Tag v-else value="未發行" severity="secondary" />
                </template>
            </Column>
            <Column header="草稿" style="min-width: 9rem">
                <template #body="{ data }">
                    <template v-if="data.draft">
                        <Tag :value="`v${data.draft.VersionNo} 草稿`" severity="warn" />
                        <div v-if="data.issueCount" class="text-orange-500 text-xs mt-1"><i class="pi pi-exclamation-triangle mr-1 text-xs!"></i>{{ data.issueCount }} 項待檢查</div>
                    </template>
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>
            <Column header="版本數" style="width: 6rem">
                <template #body="{ data }">{{ data.define.Versions.length }}</template>
            </Column>
            <Column field="nodeCount" header="關卡數" style="width: 6rem" />
            <Column header="發起權限" style="min-width: 7rem">
                <template #body="{ data }">
                    <span v-if="data.define.Permissions.length">{{ data.define.Permissions.length }} 筆規則</span>
                    <span v-else class="text-orange-500"><i class="pi pi-lock mr-1 text-xs!"></i>未設定</span>
                </template>
            </Column>
            <Column header="建立" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.define.insert_dt }}</div>
                    <div class="text-muted-color text-xs">{{ userLabel(data.define.insert_user) }}</div>
                </template>
            </Column>
            <Column style="width: 9rem">
                <template #body="{ data }">
                    <Button label="設計" icon="pi pi-sitemap" size="small" outlined @click="openVersions(data.DefineId)" />
                    <Button v-if="!data.current && data.define.Versions.every((v: WfVersion) => !v.Published_dt)" v-tooltip.top="'刪除（僅限從未發行的流程）'" icon="pi pi-trash" severity="danger" text rounded size="small" class="ml-1" @click="doDelete(data)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <Dialog v-model:visible="newVisible" header="新增簽核流程" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">歸屬組織 <span class="text-red-500">*</span></label>
                <Select v-model="newForm.OrgCode" :options="ORG_CODE_OPTIONS" optionLabel="label" optionValue="value" placeholder="請選擇負責維護此流程的組織" :invalid="newSubmitted && !newForm.OrgCode" />
                <Message v-if="newSubmitted && !newForm.OrgCode" severity="error" size="small" variant="simple">請選擇歸屬組織</Message>
                <small class="text-muted-color">歸屬組織為流程的負責單位，建立後不可變更；可發起此流程的人員請於設計頁「發起權限」另行設定。</small>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">流程名稱 <span class="text-red-500">*</span></label>
                <InputText v-model="newForm.ProcessName" maxlength="100" :invalid="newSubmitted && !newForm.ProcessName.trim()" />
                <Message v-if="newSubmitted && !newForm.ProcessName.trim()" severity="error" size="small" variant="simple">請輸入流程名稱</Message>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">流程說明</label>
                <Textarea v-model="newForm.ProcessDesc" maxlength="500" rows="3" />
            </div>
            <div class="text-muted-color text-sm">
                流程代碼將自動產生：<span class="font-mono">{{ formatIssuedCode('WFD', newForm.OrgCode || '歸屬組織', FlowDesignDemoService.periodKey(), '流水號') }}</span>（流水號補零 4 碼，如 0001）；建立後直接進入設計頁（版本 1 草稿：簽核發起 → 發起人處理 → 結案）。
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="newVisible = false" />
            <Button label="建立並設計" icon="pi pi-check" @click="doCreate" />
        </template>
    </Dialog>

    <ConfirmDialog />
</template>

<script setup lang="ts">
// 我的申請（DEMO）：目前登入者發起的流程實例（WF_ttProcess.InitiatorUser_No），含草稿。
// 發起申請：僅列出已發行、且符合發起權限（WF_tbDefineInitiatorPermission）的流程；建立草稿時依
// SYS_ttIssuedSerialNumber 慣例發號（WF-{OrgCode}-{YYYYMMDD}-{Seq}），送出時才複製關卡快照。
// 資料來自 wfRuntimeDemoService.ts，不串接後端；支援 ?id={流程單號} 直接開啟。
import WfApplyEditor from '@/components/wf/WfApplyEditor.vue';
import WfPersonaSwitch from '@/components/wf/WfPersonaSwitch.vue';
import WfProcessDetail from '@/components/wf/WfProcessDetail.vue';
import { ORG_CODE_OPTIONS } from '@/pages/WF/wfDemoService';
import { initiatorTask, PROCESS_STATUS, userName, WfRuleError, WfRuntimeDemoService, type ProcessStatus, type WfProcess } from '@/pages/WF/wfRuntimeDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const toast = useToast();
const confirm = useConfirm();

const user = computed(() => WfRuntimeDemoService.currentUser);
const list = computed(() => WfRuntimeDemoService.myProcesses(user.value));

/** 停在發起人關卡、等待發起人送出（Initiator 正常到達，或退件待修改重送） */
function isReturned(p: WfProcess): boolean {
    return !!initiatorTask(p);
}
/** 是否因退件而停在發起人關卡 */
function byReject(p: WfProcess): boolean {
    return !!initiatorTask(p)?.byReject;
}

type Filter = 'all' | ProcessStatus | 'RETURNED';
const filter = ref<Filter>('all');
const keyword = ref('');

const filterOptions = computed(() => {
    const count = (f: (p: WfProcess) => boolean) => list.value.filter(f).length;
    return [
        { label: `全部（${list.value.length}）`, value: 'all' },
        { label: `草稿（${count((p) => p.ProcessStatus === 'DRAFT')}）`, value: 'DRAFT' },
        { label: `簽核中（${count((p) => p.ProcessStatus === 'IN_PROGRESS')}）`, value: 'IN_PROGRESS' },
        { label: `待我處理（${count(isReturned)}）`, value: 'RETURNED' },
        { label: `已核准（${count((p) => p.ProcessStatus === 'APPROVED')}）`, value: 'APPROVED' },
        { label: `已撤回（${count((p) => p.ProcessStatus === 'WITHDRAWN')}）`, value: 'WITHDRAWN' }
    ];
});

const rows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    return list.value.filter((p) => {
        if (filter.value === 'RETURNED' ? !isReturned(p) : filter.value !== 'all' && p.ProcessStatus !== filter.value) return false;
        if (k && !`${p.Id} ${p.Subject} ${processName(p)}`.toLowerCase().includes(k)) return false;
        return true;
    });
});

function processName(p: WfProcess): string {
    return WfRuntimeDemoService.versionOf(p)?.ProcessName ?? p.DefineId;
}

function handlers(p: WfProcess) {
    return WfRuntimeDemoService.currentHandlers(p);
}

//#region 發起申請

const launchVisible = ref(false);
const launchKeyword = ref('');
const launchable = computed(() => WfRuntimeDemoService.launchable(user.value));
type LaunchRow = (typeof launchable.value)[number];

/** 關鍵字比對流程名稱、說明、流程代碼與歸屬組織 */
const launchRows = computed(() => {
    const k = launchKeyword.value.trim().toLowerCase();
    if (!k) return launchable.value;
    return launchable.value.filter((l) => `${l.version.ProcessName} ${l.version.ProcessDesc ?? ''} ${l.define.DefineId} ${orgLabel(l.define.OrgCode)}`.toLowerCase().includes(k));
});

function openLaunch() {
    launchKeyword.value = '';
    launchVisible.value = true;
}

function orgLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? code;
}

/** 簽核關卡數（審核關卡，不含發起、知會、網關等） */
function approveCount(l: LaunchRow): number {
    return l.version.Nodes.filter((n) => n.NodeType === 'Approve').length;
}

function launch(defineId: string) {
    try {
        const p = WfRuntimeDemoService.createDraft(defineId, user.value);
        launchVisible.value = false;
        toast.add({ severity: 'info', summary: '已建立草稿', detail: p.Id, life: 2500 });
        openEditor(p.Id);
    } catch (e) {
        toast.add({ severity: 'error', summary: '無法發起', detail: e instanceof WfRuleError ? e.message : String(e), life: 4000 });
    }
}

//#endregion

//#region 詳細／編輯

const detailVisible = ref(false);
const editorVisible = ref(false);
const currentId = ref<string | null>(null);

function open(id: string) {
    currentId.value = id;
    detailVisible.value = true;
}

function openEditor(id: string) {
    currentId.value = id;
    detailVisible.value = false;
    editorVisible.value = true;
}

function deleteDraft(p: WfProcess) {
    confirm.require({
        header: '刪除草稿',
        message: `確定刪除草稿「${p.Subject}」（${p.Id}）？`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            WfRuntimeDemoService.deleteDraft(p.Id, user.value);
            toast.add({ severity: 'info', summary: '已刪除草稿', detail: p.Id, life: 2500 });
        }
    });
}

watch(
    () => route.query.id,
    (id) => {
        if (typeof id === 'string' && WfRuntimeDemoService.getProcess(id)) open(id);
    },
    { immediate: true }
);

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">我的申請</div>
                <div class="text-muted-color mt-1">您發起的簽核申請與草稿；簽核中可撤回，流程停在發起人處理或退件時可修改後送出（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <div class="flex flex-wrap items-end gap-3">
                <WfPersonaSwitch />
                <Button label="發起申請" icon="pi pi-plus" @click="openLaunch" />
            </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 mb-4">
            <IconField class="w-full md:w-72">
                <InputIcon class="pi pi-search" />
                <InputText v-model="keyword" placeholder="搜尋單號、主旨或流程" class="w-full" />
            </IconField>
            <SelectButton v-model="filter" :options="filterOptions" optionLabel="label" optionValue="value" :allowEmpty="false" />
        </div>

        <DataTable :value="rows" dataKey="Id" stripedRows scrollable :rows="10" paginator @rowDblclick="(e: { data: WfProcess }) => open(e.data.Id)">
            <template #empty>
                <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>沒有符合的申請</div>
            </template>
            <Column header="主旨" style="min-width: 16rem">
                <template #body="{ data }">
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="open(data.Id)">{{ data.Subject }}</a>
                    <div class="text-muted-color text-xs font-mono mt-1">{{ data.Id }}</div>
                </template>
            </Column>
            <Column header="流程" style="min-width: 8rem">
                <template #body="{ data }">
                    {{ processName(data) }} <span class="text-muted-color text-xs">v{{ data.DefineVersionNo }}</span>
                </template>
            </Column>
            <Column header="狀態" style="min-width: 7rem">
                <template #body="{ data }">
                    <Tag v-if="isReturned(data)" :value="byReject(data) ? '退件待修改' : '待發起人送出'" :severity="byReject(data) ? 'danger' : 'info'" :icon="byReject(data) ? 'pi pi-replay' : 'pi pi-user-edit'" />
                    <Tag v-else :value="PROCESS_STATUS[data.ProcessStatus as ProcessStatus].label" :severity="PROCESS_STATUS[data.ProcessStatus as ProcessStatus].severity" />
                </template>
            </Column>
            <Column header="目前處理" style="min-width: 12rem">
                <template #body="{ data }">
                    <template v-if="handlers(data).length">
                        <div v-for="h in handlers(data)" :key="h.node.NodeCode" class="text-sm">
                            <span class="font-medium">{{ h.node.NodeName }}</span>
                            <span class="text-muted-color">：{{ h.users.map(userName).join('、') }}</span>
                        </div>
                    </template>
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>
            <Column header="送出／結束" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.StartTime ?? '未送出' }}</div>
                    <div v-if="data.EndTime" class="text-muted-color text-xs">{{ data.EndTime }} 結束</div>
                </template>
            </Column>
            <Column style="width: 11rem">
                <template #body="{ data }">
                    <template v-if="data.ProcessStatus === 'DRAFT'">
                        <Button label="編輯" icon="pi pi-pencil" size="small" outlined @click="openEditor(data.Id)" />
                        <Button v-tooltip.top="'刪除草稿'" icon="pi pi-trash" severity="danger" text rounded size="small" class="ml-1" @click="deleteDraft(data)" />
                    </template>
                    <Button v-else-if="isReturned(data)" :label="byReject(data) ? '修改重送' : '處理送出'" icon="pi pi-pencil" size="small" :severity="byReject(data) ? 'danger' : 'info'" outlined @click="openEditor(data.Id)" />
                    <Button v-else label="檢視" icon="pi pi-eye" size="small" outlined severity="secondary" @click="open(data.Id)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <Dialog v-model:visible="launchVisible" header="發起申請" modal :style="{ width: '60rem' }" :breakpoints="{ '960px': '96vw' }">
        <div class="flex flex-col gap-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <IconField class="w-full md:w-80">
                    <InputIcon class="pi pi-search" />
                    <InputText v-model="launchKeyword" placeholder="搜尋流程名稱、說明、代碼或歸屬組織" class="w-full" autofocus />
                </IconField>
                <span class="text-sm text-muted-color">您具發起權限、且已發行的流程，共 {{ launchable.length }} 個</span>
            </div>
            <DataTable :value="launchRows" :dataKey="(l: LaunchRow) => l.define.DefineId" stripedRows scrollable scrollHeight="24rem" :rows="10" :paginator="launchRows.length > 10" @rowDblclick="(e: { data: LaunchRow }) => launch(e.data.define.DefineId)">
                <template #empty>
                    <div class="text-center text-muted-color py-8">
                        <template v-if="launchable.length"><i class="pi pi-search mr-2"></i>查無符合「{{ launchKeyword }}」的流程</template>
                        <template v-else><i class="pi pi-lock mr-2"></i>目前沒有您可發起的流程</template>
                    </div>
                </template>
                <Column header="流程名稱" style="min-width: 12rem">
                    <template #body="{ data }">
                        <a class="font-medium text-primary cursor-pointer hover:underline" @click="launch(data.define.DefineId)">{{ data.version.ProcessName }}</a>
                        <div class="text-muted-color text-xs font-mono mt-1">{{ data.define.DefineId }}</div>
                    </template>
                </Column>
                <Column header="說明" style="min-width: 16rem">
                    <template #body="{ data }">
                        <span v-if="data.version.ProcessDesc" class="text-sm line-clamp-2" :title="data.version.ProcessDesc">{{ data.version.ProcessDesc }}</span>
                        <span v-else class="text-muted-color">-</span>
                    </template>
                </Column>
                <Column header="歸屬組織" style="min-width: 7rem">
                    <template #body="{ data }">{{ orgLabel(data.define.OrgCode) }}</template>
                </Column>
                <Column header="版本" style="width: 5rem">
                    <template #body="{ data }"><Tag :value="`v${data.version.VersionNo}`" severity="success" /></template>
                </Column>
                <Column header="簽核關卡" style="width: 6rem">
                    <template #body="{ data }">{{ approveCount(data) }}</template>
                </Column>
                <Column header="欄位數" style="width: 5rem">
                    <template #body="{ data }">{{ data.version.Fields.length }}</template>
                </Column>
                <Column style="width: 7rem">
                    <template #body="{ data }">
                        <Button v-tooltip.top="'建立草稿並開啟申請單填寫'" label="發起" icon="pi pi-file-plus" size="small" @click="launch(data.define.DefineId)" />
                    </template>
                </Column>
            </DataTable>
        </div>
        <template #footer>
            <Button label="關閉" severity="secondary" text @click="launchVisible = false" />
        </template>
    </Dialog>

    <WfProcessDetail v-model:visible="detailVisible" :processId="currentId" @edit="openEditor" />
    <WfApplyEditor v-model:visible="editorVisible" :processId="currentId" />
    <ConfirmDialog />
</template>

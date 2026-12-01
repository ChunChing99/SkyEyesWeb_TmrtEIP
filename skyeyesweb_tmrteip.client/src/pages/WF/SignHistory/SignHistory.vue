<script setup lang="ts">
// 簽核歷程（DEMO）：目前登入者實際執行過的簽核事件（WF_ttProcessSign，ActorType = 'USER' 且 ApproveUser_No = 本人），
// 含同意／退件／轉簽／前加簽／會辦／並行加簽、代理他人簽核（OriginalApproveUser_No ≠ ApproveUser_No），以及身為發起人的送出／撤回。
// 點選可開啟流程詳細，查看完整簽核歷程與目前進度。資料來自 wfRuntimeDemoService.ts，不串接後端。
import WfApplyEditor from '@/components/wf/WfApplyEditor.vue';
import WfPersonaSwitch from '@/components/wf/WfPersonaSwitch.vue';
import WfProcessDetail from '@/components/wf/WfProcessDetail.vue';
import { PROCESS_STATUS, SIGN_STATUS, userName, WfRuntimeDemoService, type SignStatus, type WfHistoryItem } from '@/pages/WF/wfRuntimeDemoService';
import { computed, ref } from 'vue';

const user = computed(() => WfRuntimeDemoService.currentUser);
const items = computed(() => WfRuntimeDemoService.history(user.value));

const keyword = ref('');
const actions = ref<SignStatus[]>([]);
const range = ref<Date[] | null>(null);
const delegateOnly = ref(false);

const actionOptions = (['APPROVE', 'REJECT', 'TRANSFER', 'ADD_SIGN', 'COORDINATE', 'PARALLEL_ADD', 'SUBMIT', 'WITHDRAW'] as SignStatus[]).map((s) => ({ label: SIGN_STATUS[s].label, value: s }));

const rows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    const [from, to] = range.value ?? [];
    const fromText = from ? from.format('yyyy-MM-dd') : '';
    const toText = to ? to.format('yyyy-MM-dd') : fromText;
    return items.value.filter((h) => {
        if (actions.value.length && !actions.value.includes(h.sign.SignStatus)) return false;
        if (delegateOnly.value && !h.isDelegate) return false;
        const day = h.sign.SignTime.slice(0, 10);
        if (fromText && (day < fromText || day > toText)) return false;
        if (k && !`${h.process.Id} ${h.process.Subject} ${processName(h)} ${userName(h.process.InitiatorUser_No)} ${h.sign.SignComment ?? ''}`.toLowerCase().includes(k)) return false;
        return true;
    });
});

const summary = computed(() => {
    const count = (s: SignStatus) => items.value.filter((h) => h.sign.SignStatus === s).length;
    return [
        { label: '同意', value: count('APPROVE'), icon: SIGN_STATUS.APPROVE.icon, cls: 'text-green-500 bg-green-100 dark:bg-green-400/10' },
        { label: '退件', value: count('REJECT'), icon: SIGN_STATUS.REJECT.icon, cls: 'text-red-500 bg-red-100 dark:bg-red-400/10' },
        { label: '轉簽／加簽／會辦', value: count('TRANSFER') + count('ADD_SIGN') + count('COORDINATE') + count('PARALLEL_ADD'), icon: SIGN_STATUS.TRANSFER.icon, cls: 'text-purple-500 bg-purple-100 dark:bg-purple-400/10' },
        { label: '代理簽核', value: items.value.filter((h) => h.isDelegate).length, icon: 'pi pi-user-edit', cls: 'text-blue-500 bg-blue-100 dark:bg-blue-400/10' }
    ];
});

function processName(h: WfHistoryItem): string {
    return WfRuntimeDemoService.versionOf(h.process)?.ProcessName ?? h.process.DefineId;
}

function signSeverity(s: SignStatus): string {
    return { APPROVE: 'success', REJECT: 'danger', TRANSFER: 'contrast', ADD_SIGN: 'info', COORDINATE: 'success', PARALLEL_ADD: 'info', SUBMIT: 'info', WITHDRAW: 'secondary' }[s as string] ?? 'secondary';
}

function clearFilters() {
    keyword.value = '';
    actions.value = [];
    range.value = null;
    delegateOnly.value = false;
}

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
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">簽核歷程</div>
                <div class="text-muted-color mt-1">您處理過的簽核紀錄（含代理他人簽核與發起人的送出／撤回）；簽核紀錄只增不改，可點選查看流程完整歷程</div>
            </div>
            <WfPersonaSwitch />
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div v-for="s in summary" :key="s.label" class="flex items-center gap-3 rounded-border border border-surface-200 dark:border-surface-700 p-3">
                <span class="flex items-center justify-center w-10 h-10 rounded-full shrink-0" :class="s.cls"><i :class="s.icon"></i></span>
                <div>
                    <div class="text-xl font-semibold leading-tight">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 mb-4">
            <IconField class="w-full md:w-72">
                <InputIcon class="pi pi-search" />
                <InputText v-model="keyword" placeholder="搜尋單號、主旨、申請人或意見" class="w-full" />
            </IconField>
            <MultiSelect v-model="actions" :options="actionOptions" optionLabel="label" optionValue="value" placeholder="全部動作" display="chip" class="w-full md:w-64" />
            <DatePicker v-model="range" selectionMode="range" :manualInput="false" dateFormat="yy/mm/dd" placeholder="簽核日期區間" showIcon showButtonBar class="w-full md:w-64" />
            <label class="flex items-center gap-2 text-sm cursor-pointer">
                <ToggleSwitch v-model="delegateOnly" />
                僅代理簽核
            </label>
            <Button label="清除" icon="pi pi-filter-slash" text size="small" @click="clearFilters" />
        </div>

        <DataTable :value="rows" :dataKey="(h: WfHistoryItem) => `${h.process.Id}|${h.sign.NodeCode}|${h.sign.RoundId}|${h.sign.SignSeq}`" stripedRows scrollable :rows="10" paginator @rowDblclick="(e: { data: WfHistoryItem }) => open(e.data.process.Id)">
            <template #empty>
                <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>沒有符合的簽核紀錄</div>
            </template>
            <Column header="簽核時間" style="min-width: 9rem">
                <template #body="{ data }">{{ data.sign.SignTime.slice(0, 16) }}</template>
            </Column>
            <Column header="動作" style="min-width: 7rem">
                <template #body="{ data }">
                    <Tag :value="SIGN_STATUS[data.sign.SignStatus as SignStatus].label" :icon="SIGN_STATUS[data.sign.SignStatus as SignStatus].icon" :severity="signSeverity(data.sign.SignStatus)" />
                    <div v-if="data.isDelegate" class="text-xs text-blue-500 mt-1"><i class="pi pi-user-edit mr-1 text-xs!"></i>代理 {{ userName(data.sign.OriginalApproveUser_No) }}</div>
                </template>
            </Column>
            <Column header="主旨" style="min-width: 15rem">
                <template #body="{ data }">
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="open(data.process.Id)">{{ data.process.Subject }}</a>
                    <div class="text-muted-color text-xs mt-1"><span class="font-mono">{{ data.process.Id }}</span> · {{ processName(data) }} · {{ userName(data.process.InitiatorUser_No) }}</div>
                </template>
            </Column>
            <Column header="關卡" style="min-width: 8rem">
                <template #body="{ data }">{{ data.node?.NodeName ?? data.sign.NodeCode }}</template>
            </Column>
            <Column header="意見" style="min-width: 14rem">
                <template #body="{ data }">
                    <span v-if="data.sign.SignComment" class="text-sm line-clamp-2">{{ data.sign.SignComment }}</span>
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>
            <Column header="流程目前狀態" style="min-width: 8rem">
                <template #body="{ data }">
                    <Tag :value="PROCESS_STATUS[data.process.ProcessStatus as keyof typeof PROCESS_STATUS].label" :severity="PROCESS_STATUS[data.process.ProcessStatus as keyof typeof PROCESS_STATUS].severity" />
                </template>
            </Column>
            <Column style="width: 5rem">
                <template #body="{ data }">
                    <Button v-tooltip.top="'檢視流程'" icon="pi pi-eye" text rounded severity="secondary" @click="open(data.process.Id)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <WfProcessDetail v-model:visible="detailVisible" :processId="currentId" @edit="openEditor" />
    <WfApplyEditor v-model:visible="editorVisible" :processId="currentId" />
    <ConfirmDialog />
</template>

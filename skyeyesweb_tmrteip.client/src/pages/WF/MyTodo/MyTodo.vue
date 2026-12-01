<script setup lang="ts">
// 待我簽核（DEMO）：列出目前登入者在 WF_ttProcessNode.NodeStatus = 'PENDING' 關卡中、最新一輪尚未回應的
// WF_ttProcessSign PENDING 席位；包含本人席位，以及依 SYS_tbDelegate 代理中的被代理人席位（代理簽核）。
// 退件至發起人關卡（Start／Initiator）的流程也會出現在發起人的待辦，需修改重送或取消。
// 資料來自 wfRuntimeDemoService.ts，不串接後端；支援 ?id={流程單號} 直接開啟。
import WfApplyEditor from '@/components/wf/WfApplyEditor.vue';
import WfPersonaSwitch from '@/components/wf/WfPersonaSwitch.vue';
import WfProcessDetail from '@/components/wf/WfProcessDetail.vue';
import WfProcessFlowDialog from '@/components/wf/WfProcessFlowDialog.vue';
import { APPROVE_MODES } from '@/pages/WF/wfDemoService';
import { demoUser, orgName, parseDateTime, userName, WfRuntimeDemoService, type WfTodo } from '@/pages/WF/wfRuntimeDemoService';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const user = computed(() => WfRuntimeDemoService.currentUser);
const todos = computed(() => WfRuntimeDemoService.todos(user.value));

const keyword = ref('');
const filter = ref<'all' | 'own' | 'delegate' | 'returned'>('all');

/** 距離逾時的天數（負數為已逾時） */
function remainDays(t: WfTodo): number {
    const due = parseDateTime(t.dueTime)!.getTime();
    return Math.floor((due - Date.now()) / 86400000);
}

const summary = computed(() => [
    { key: 'all', label: '待處理', value: todos.value.length, icon: 'pi pi-pen-to-square', cls: 'text-orange-500 bg-orange-100 dark:bg-orange-400/10' },
    { key: 'delegate', label: '代理簽核', value: todos.value.filter((t) => t.delegatedFrom).length, icon: 'pi pi-user-edit', cls: 'text-blue-500 bg-blue-100 dark:bg-blue-400/10' },
    { key: 'returned', label: '退件待修改', value: todos.value.filter((t) => t.isReturned).length, icon: 'pi pi-replay', cls: 'text-red-500 bg-red-100 dark:bg-red-400/10' },
    { key: 'all', label: '1 天內到期／已逾時', value: todos.value.filter((t) => remainDays(t) < 1).length, icon: 'pi pi-hourglass', cls: 'text-purple-500 bg-purple-100 dark:bg-purple-400/10' }
]);

const filterOptions = computed(() => [
    { label: `全部（${todos.value.length}）`, value: 'all' },
    { label: '本人', value: 'own' },
    { label: '代理', value: 'delegate' },
    { label: '退件待修改', value: 'returned' }
]);

const rows = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    return todos.value.filter((t) => {
        if (filter.value === 'own' && (t.delegatedFrom || t.isReturned)) return false;
        if (filter.value === 'delegate' && !t.delegatedFrom) return false;
        if (filter.value === 'returned' && !t.isReturned) return false;
        if (k && !`${t.process.Id} ${t.process.Subject} ${processName(t)} ${userName(t.process.InitiatorUser_No)}`.toLowerCase().includes(k)) return false;
        return true;
    });
});

function processName(t: WfTodo): string {
    return WfRuntimeDemoService.versionOf(t.process)?.ProcessName ?? t.process.DefineId;
}

//#region 詳細／編輯

const detailVisible = ref(false);
const detailId = ref<string | null>(null);
const editorVisible = ref(false);

function open(id: string) {
    detailId.value = id;
    detailVisible.value = true;
}

/** 簽核流程圖：原簽核流程（樣板版本）／目前簽核流程（執行期快照＋進度） */
const flowVisible = ref(false);
const flowMode = ref<'template' | 'current'>('current');

function openFlow(id: string, mode: 'template' | 'current') {
    detailId.value = id;
    flowMode.value = mode;
    flowVisible.value = true;
}

function openEditor(id: string) {
    detailId.value = id;
    detailVisible.value = false;
    editorVisible.value = true;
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
                <div class="font-semibold text-2xl">待我簽核</div>
                <div class="text-muted-color mt-1">輪到您（或您代理的人員）處理的簽核關卡；退件至發起人的申請也會列在這裡（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <WfPersonaSwitch />
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <button
                v-for="s in summary"
                :key="s.label"
                type="button"
                class="flex items-center gap-3 rounded-border border border-surface-200 dark:border-surface-700 p-3 text-left hover:border-primary transition-colors cursor-pointer"
                @click="filter = s.key as typeof filter"
            >
                <span class="flex items-center justify-center w-10 h-10 rounded-full shrink-0" :class="s.cls"><i :class="s.icon"></i></span>
                <div>
                    <div class="text-xl font-semibold leading-tight">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </button>
        </div>

        <div class="flex flex-wrap items-center gap-3 mb-4">
            <IconField class="w-full md:w-80">
                <InputIcon class="pi pi-search" />
                <InputText v-model="keyword" placeholder="搜尋單號、主旨、流程或申請人" class="w-full" />
            </IconField>
            <SelectButton v-model="filter" :options="filterOptions" optionLabel="label" optionValue="value" :allowEmpty="false" />
        </div>

        <DataTable :value="rows" :dataKey="(t: WfTodo) => `${t.process.Id}|${t.node.NodeCode}|${t.seat}`" stripedRows scrollable :rows="10" paginator @rowDblclick="(e: { data: WfTodo }) => open(e.data.process.Id)">
            <template #empty>
                <div class="text-center text-muted-color py-8"><i class="pi pi-check-circle mr-2"></i>目前沒有待處理的簽核</div>
            </template>
            <Column header="主旨" style="min-width: 16rem">
                <template #body="{ data }">
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="open(data.process.Id)">{{ data.process.Subject }}</a>
                    <div class="text-muted-color text-xs font-mono mt-1">{{ data.process.Id }}</div>
                </template>
            </Column>
            <Column header="流程" style="min-width: 8rem">
                <template #body="{ data }">{{ processName(data) }}</template>
            </Column>
            <Column header="申請人" style="min-width: 8rem">
                <template #body="{ data }">
                    <div>{{ userName(data.process.InitiatorUser_No) }}</div>
                    <div class="text-muted-color text-xs">{{ orgName(data.process.InitiatorOrg_id ?? demoUser(data.process.InitiatorUser_No)?.Org_id ?? null) }}</div>
                </template>
            </Column>
            <Column header="待處理關卡" style="min-width: 11rem">
                <template #body="{ data }">
                    <div class="font-medium">{{ data.node.NodeName }}</div>
                    <div class="flex flex-wrap gap-1 mt-1">
                        <Tag v-if="data.isReturned" value="退件待修改" severity="danger" icon="pi pi-replay" />
                        <Tag v-else-if="data.node.ApproveMode" :value="APPROVE_MODES[data.node.ApproveMode as keyof typeof APPROVE_MODES]" severity="secondary" />
                        <Tag v-if="data.delegatedFrom" :value="`代理 ${userName(data.delegatedFrom)}`" severity="info" icon="pi pi-user-edit" />
                    </div>
                </template>
            </Column>
            <Column header="到達時間" style="min-width: 9rem">
                <template #body="{ data }">{{ data.pending.SignTime.slice(0, 16) }}</template>
            </Column>
            <Column header="處理期限" style="min-width: 8rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.dueTime.slice(0, 10) }}</div>
                    <div v-if="remainDays(data) < 0" class="text-xs text-red-500"><i class="pi pi-exclamation-circle mr-1 text-xs!"></i>已逾時 {{ -remainDays(data) }} 天</div>
                    <div v-else-if="remainDays(data) < 1" class="text-xs text-orange-500">今日到期</div>
                    <div v-else class="text-xs text-muted-color">剩 {{ remainDays(data) }} 天</div>
                </template>
            </Column>
            <Column header="簽核流程" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="flex flex-col items-start gap-1">
                        <Button label="原簽核流程" icon="pi pi-sitemap" size="small" text class="py-1!" @click="openFlow(data.process.Id, 'template')" />
                        <Button label="目前簽核流程" icon="pi pi-chart-line" size="small" text class="py-1!" @click="openFlow(data.process.Id, 'current')" />
                    </div>
                </template>
            </Column>
            <Column style="width: 8rem">
                <template #body="{ data }">
                    <Button v-if="data.isReturned" label="修改重送" icon="pi pi-pencil" size="small" severity="danger" outlined @click="openEditor(data.process.Id)" />
                    <Button v-else label="簽核" icon="pi pi-pen-to-square" size="small" outlined @click="open(data.process.Id)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <WfProcessDetail v-model:visible="detailVisible" :processId="detailId" @edit="openEditor" />
    <WfApplyEditor v-model:visible="editorVisible" :processId="detailId" />
    <WfProcessFlowDialog v-model:visible="flowVisible" :processId="detailId" :mode="flowMode" />
    <ConfirmDialog />
</template>

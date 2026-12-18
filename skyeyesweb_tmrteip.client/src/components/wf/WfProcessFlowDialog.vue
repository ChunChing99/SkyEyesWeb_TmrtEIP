<script setup lang="ts">
// 簽核流程圖對話框（唯讀）：
//   template ─ 原簽核流程：流程實例發起時採用的樣板版本（WF_tbDefineNode／WF_tbDefineGatewayGroup，依 DefineId＋DefineVersionNo）
//   current  ─ 目前簽核流程：執行期快照（WF_ttProcessNode／WF_ttProcessGatewayGroup），含加簽／轉簽等動態插入節點，
//              並依 NodeStatus 與最新一輪 WF_ttProcessNodeAssignee／WF_ttProcessSign 標示簽核進度
// 版面沿用設計頁的 WfFlowDiagram（readonly），點選節點可查看該關卡的簽核對象與處理狀況。
import WfFlowDiagram from '@/components/wf/WfFlowDiagram.vue';
import { APPROVE_MODES, NODE_TYPES, approverText, type NodeType, type WfDefineGatewayGroup, type WfDefineNode, type WfNodeOverlay } from '@/pages/WF/wfDemoService';
import { NODE_STATUS, SIGN_STATUS, WfRuntimeDemoService, isHumanNode, isRejectReturn, nodeTypeLabel, userName, type NodeStatus, type WfProcessNode } from '@/pages/WF/wfRuntimeDemoService';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ processId: string | null; mode: 'template' | 'current' }>();
const visible = defineModel<boolean>('visible', { default: false });

const p = computed(() => (props.processId ? WfRuntimeDemoService.getProcess(props.processId) : undefined));
const version = computed(() => (p.value ? WfRuntimeDemoService.versionOf(p.value) : undefined));
const fields = computed(() => (p.value ? WfRuntimeDemoService.fieldsOf(p.value) : []));
const isCurrent = computed(() => props.mode === 'current' && !!p.value?.Nodes.length);

const showReject = ref(false);
const selectedCode = ref<string | null>(null);

watch(
    () => [visible.value, props.processId, props.mode],
    () => {
        selectedCode.value = null;
        showReject.value = false;
    }
);

/** 執行期節點轉為流程圖節點格式；動態插入類型（加簽／會辦／轉簽）以「審核」外觀呈現 */
function toDiagramNode(n: WfProcessNode): WfDefineNode {
    const proc = p.value!;
    return {
        NodeCode: n.NodeCode,
        NodeName: n.NodeName,
        PrevNodeCode: n.PrevNodeCode,
        RejectNodeCode: n.RejectNodeCode,
        NodeSeq: n.NodeSeq,
        NodeType: (n.NodeType in NODE_TYPES ? n.NodeType : 'Approve') as NodeType,
        ApproveMode: n.ApproveMode,
        TimeoutDays: n.TimeoutDays,
        TimeoutAction: n.TimeoutAction,
        IsDigitalSignature: n.IsDigitalSignature,
        ConditionJson: n.ConditionJson,
        Approvers: proc.Approvers.filter((a) => a.NodeCode === n.NodeCode && a.IsActive).map((a) => ({ ApproverSeq: a.ApproverSeq, ApproverType: a.ApproverType, ApproveUser_No: a.ApproveUser_No, ApproveOrg_id: a.ApproveOrg_id, ApproveRank_id: a.ApproveRank_id, ApproveOrgLevel: a.ApproveOrgLevel })),
        EditableFields: proc.NodeFields.filter((f) => f.NodeCode === n.NodeCode).map((f) => ({ FieldCode: f.FieldCode, IsRequired: f.IsRequired }))
    };
}

const nodes = computed<WfDefineNode[]>(() => {
    if (isCurrent.value) return p.value!.Nodes.map(toDiagramNode);
    return version.value?.Nodes ?? [];
});

const gatewayGroups = computed<WfDefineGatewayGroup[]>(() => {
    if (isCurrent.value) return p.value!.GatewayGroups.map((g) => ({ ...g, WaitNodes: g.WaitNodes.map((w) => ({ ...w })) }));
    return version.value?.GatewayGroups ?? [];
});

//#region 進度標示

const STATUS_STYLE: Record<NodeStatus, Pick<WfNodeOverlay, 'boxClass' | 'iconClass' | 'badgeIcon' | 'badgeClass'>> = {
    APPROVED: { boxClass: 'border-green-500 bg-green-50 dark:bg-green-400/10', iconClass: 'text-green-600', badgeIcon: 'pi pi-check', badgeClass: 'bg-green-500' },
    PENDING: { boxClass: 'border-orange-500 bg-orange-50 dark:bg-orange-400/10 ring-4 ring-orange-200 dark:ring-orange-500/30', iconClass: 'text-orange-600', badgeIcon: 'pi pi-clock', badgeClass: 'bg-orange-500' },
    WAITING: { boxClass: 'border-dashed border-surface-300 dark:border-surface-600 bg-surface-0 dark:bg-surface-900', iconClass: 'text-surface-400', badgeIcon: 'pi pi-ellipsis-h', badgeClass: 'bg-surface-400' },
    SKIPPED: { boxClass: 'border-surface-300 dark:border-surface-600 bg-surface-100 dark:bg-surface-800 opacity-50', iconClass: 'text-surface-400', badgeIcon: 'pi pi-forward', badgeClass: 'bg-surface-400' },
    WITHDRAWN: { boxClass: 'border-surface-400 bg-surface-100 dark:bg-surface-800 opacity-60', iconClass: 'text-surface-500', badgeIcon: 'pi pi-ban', badgeClass: 'bg-surface-500' }
};

function names(users: string[]): string {
    return users.length > 2 ? `${users.slice(0, 2).map(userName).join('、')} 等 ${users.length} 人` : users.map(userName).join('、');
}

function overlayText(n: WfProcessNode): string {
    const proc = p.value!;
    const seats = WfRuntimeDemoService.nodeSeats(proc, n.NodeCode);
    if (n.NodeType === 'Gateway') {
        const g = proc.GatewayGroups.find((x) => x.SplitNodeCode === n.NodeCode || x.GatewayNodeCode === n.NodeCode);
        const role = g ? (g.SplitNodeCode === n.NodeCode ? '分流' : g.JoinMode === 'XOR' ? '擇一合流' : '合流') : '網關';
        return n.NodeStatus === 'PENDING' ? `${role}：等待分支完成` : `${role}・${NODE_STATUS[n.NodeStatus].label}`;
    }
    if (n.NodeType === 'Condition') {
        // 擇一合流的合流 Gateway 上一關也指向條件分歧，不是候選分支
        const join = proc.GatewayGroups.find((x) => x.SplitNodeCode === n.NodeCode)?.GatewayNodeCode;
        const chosen = proc.Nodes.find((c) => c.PrevNodeCode === n.NodeCode && c.NodeCode !== join && c.NodeStatus !== 'SKIPPED' && c.NodeStatus !== 'WAITING');
        return chosen ? `已選：${chosen.NodeName}` : `條件分歧・${NODE_STATUS[n.NodeStatus].label}`;
    }
    if (n.NodeType === 'End') return n.NodeStatus === 'APPROVED' ? '已結案' : NODE_STATUS[n.NodeStatus].label;
    if (n.NodeStatus === 'SKIPPED') return '已跳過';
    if (n.NodeType === 'Notify') {
        const users = WfRuntimeDemoService.plannedUsers(proc, n);
        return n.NodeStatus === 'APPROVED' ? `已知會：${names(users)}` : `知會：${names(users)}`;
    }
    if (n.NodeType === 'RejectNotify') {
        // 退回知會只在被退件退回時知會；前進經過不通知
        const notified = WfRuntimeDemoService.latestNodeNotifies(proc, n.NodeCode);
        if (notified.length) return `已退件知會：${names(notified.map((x) => x.NotifyUser_No))}`;
        return n.NodeStatus === 'APPROVED' ? '已通過（未退件，不知會）' : `退件時知會：${names(WfRuntimeDemoService.plannedUsers(proc, n))}`;
    }
    if (n.NodeType === 'Start' || n.NodeType === 'Initiator') {
        if (n.NodeStatus === 'PENDING') return `${isRejectReturn(proc, n) ? '退件待修改' : '待發起人送出'}：${userName(proc.InitiatorUser_No)}`;
        return n.NodeStatus === 'APPROVED' && n.NodeType === 'Start' ? `已送出：${userName(proc.InitiatorUser_No)}` : NODE_STATUS[n.NodeStatus].label;
    }
    if (n.NodeStatus === 'PENDING') {
        const waiting = seats.filter((s) => s.last?.SignStatus === 'PENDING').map((s) => s.user);
        const done = seats.length - waiting.length;
        return `待簽：${names(waiting)}${done ? `（${done}/${seats.length} 已簽）` : ''}`;
    }
    if (n.NodeStatus === 'APPROVED' && seats.length) {
        const signed = seats.filter((s) => ['APPROVE', 'TRANSFER', 'COORDINATE'].includes(s.last?.SignStatus ?? '')).map((s) => s.last!.ApproveUser_No ?? s.user);
        return `已同意：${names(signed.length ? signed : seats.map((s) => s.user))}`;
    }
    const planned = WfRuntimeDemoService.plannedUsers(proc, n);
    return planned.length ? `預定：${names(planned)}` : NODE_STATUS[n.NodeStatus].label;
}

const overlay = computed<Record<string, WfNodeOverlay> | undefined>(() => {
    if (!isCurrent.value) return undefined;
    return Object.fromEntries(p.value!.Nodes.map((n) => [n.NodeCode, { ...STATUS_STYLE[n.NodeStatus], text: overlayText(n), badgeTitle: NODE_STATUS[n.NodeStatus].label }]));
});

const pendingSummary = computed(() => (p.value && isCurrent.value ? WfRuntimeDemoService.currentHandlers(p.value) : []));
const dynamicNodes = computed(() => (isCurrent.value ? p.value!.Nodes.filter((n) => n.IsDynamicNode) : []));
const doneCount = computed(() => (isCurrent.value ? p.value!.Nodes.filter((n) => isHumanNode(n.NodeType) && n.NodeType !== 'Start' && n.NodeType !== 'Initiator' && (n.NodeStatus === 'APPROVED' || n.NodeStatus === 'SKIPPED')).length : 0));
const humanCount = computed(() => (isCurrent.value ? p.value!.Nodes.filter((n) => isHumanNode(n.NodeType) && n.NodeType !== 'Start' && n.NodeType !== 'Initiator' && n.NodeStatus !== 'SKIPPED').length : 0));

//#endregion

//#region 選取節點明細

const selectedTemplate = computed(() => (!isCurrent.value ? nodes.value.find((n) => n.NodeCode === selectedCode.value) : undefined));
const selectedRun = computed(() => (isCurrent.value ? p.value!.Nodes.find((n) => n.NodeCode === selectedCode.value) : undefined));
const selectedSeats = computed(() => (p.value && selectedRun.value ? WfRuntimeDemoService.nodeSeats(p.value, selectedRun.value.NodeCode) : []));
const selectedEvents = computed(() => (p.value && selectedRun.value ? p.value.Signs.filter((s) => s.NodeCode === selectedRun.value!.NodeCode && s.ActorType !== 'SYSTEM') : []));

//#endregion
</script>

<template>
    <Dialog
        v-model:visible="visible"
        modal
        maximizable
        dismissableMask
        :header="mode === 'template' ? '原簽核流程' : '目前簽核流程'"
        :style="{ width: '72rem' }"
        :breakpoints="{ '1200px': '96vw' }"
        :contentStyle="{ maxHeight: '80vh' }"
    >
        <div v-if="p" class="flex flex-col gap-4">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span class="font-semibold text-base">{{ p.Subject }}</span>
                <span class="font-mono text-muted-color">{{ p.Id }}</span>
                <span class="text-muted-color">{{ version?.ProcessName }} v{{ p.DefineVersionNo }}</span>
                <label class="flex items-center gap-2 ml-auto cursor-pointer text-muted-color">
                    <ToggleSwitch v-model="showReject" />
                    顯示退回路徑
                </label>
            </div>

            <Message v-if="mode === 'template'" severity="secondary" icon="pi pi-info-circle">
                發起時採用的流程版本（v{{ p.DefineVersionNo }}）原始設計；執行中因轉簽、加簽等動作產生的變化請見「目前簽核流程」。
            </Message>
            <Message v-else-if="!isCurrent" severity="secondary" icon="pi pi-info-circle">草稿尚未送出，沒有執行中的簽核流程。</Message>
            <template v-else>
                <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm rounded-border bg-surface-50 dark:bg-surface-800 px-4 py-3">
                    <span>
                        <span class="text-muted-color">簽核進度：</span><span class="font-semibold">{{ doneCount }} / {{ humanCount }}</span>
                        <span class="text-muted-color"> 關完成</span>
                    </span>
                    <span v-if="pendingSummary.length">
                        <span class="text-muted-color">目前處理：</span>
                        <template v-for="(h, i) in pendingSummary" :key="h.node.NodeCode">
                            <span v-if="i">；</span><span class="font-medium">{{ h.node.NodeName }}</span>（{{ h.users.map(userName).join('、') }}）
                        </template>
                    </span>
                    <span v-else-if="p.ProcessStatus === 'APPROVED'" class="text-green-600"><i class="pi pi-check-circle mr-1"></i>流程已核准結案</span>
                    <span v-else-if="p.ProcessStatus === 'WITHDRAWN'" class="text-muted-color"><i class="pi pi-ban mr-1"></i>流程已撤回</span>
                    <span v-if="dynamicNodes.length" class="text-purple-600 dark:text-purple-400">
                        <i class="pi pi-info-circle mr-1"></i>含 {{ dynamicNodes.length }} 個執行期新增關卡：{{ dynamicNodes.map((n) => `${n.NodeName}（${nodeTypeLabel(n.NodeType)}）`).join('、') }}
                    </span>
                </div>
                <div class="flex flex-wrap items-center gap-4 text-xs text-muted-color">
                    <span v-for="(s, key) in STATUS_STYLE" :key="key" class="flex items-center gap-1">
                        <span class="w-4 h-4 rounded-full flex items-center justify-center text-white" :class="s.badgeClass"><i :class="s.badgeIcon" class="text-[0.6rem]!"></i></span>
                        {{ NODE_STATUS[key].label }}
                    </span>
                </div>
            </template>

            <WfFlowDiagram
                v-if="mode === 'template' || isCurrent"
                :nodes="nodes"
                :gatewayGroups="gatewayGroups"
                :fields="fields"
                :selectedCode="selectedCode"
                :showReject="showReject"
                :issueCodes="new Set()"
                :nodeOverlay="overlay"
                readonly
                @select="(c: string | null) => (selectedCode = c)"
                @dropOnNode="() => {}"
                @dropOnEdge="() => {}"
                @dropIntoGateway="() => {}"
            />

            <!-- 點選節點明細 -->
            <div v-if="selectedTemplate" class="rounded-border border border-surface-200 dark:border-surface-700 p-4 text-sm flex flex-col gap-1">
                <div class="font-semibold">{{ selectedTemplate.NodeName }} <span class="text-muted-color font-normal">· {{ NODE_TYPES[selectedTemplate.NodeType].label }}</span></div>
                <div v-if="selectedTemplate.ApproveMode" class="text-muted-color">過關規則：{{ APPROVE_MODES[selectedTemplate.ApproveMode] }}</div>
                <div v-if="selectedTemplate.Approvers.length" class="text-muted-color">{{ selectedTemplate.NodeType === 'RejectNotify' ? '退件時知會' : selectedTemplate.NodeType === 'Notify' ? '知會對象' : '簽核人' }}：{{ selectedTemplate.Approvers.map(approverText).join('；') }}</div>
                <div v-if="selectedTemplate.RejectNodeCode" class="text-muted-color">退件退回：{{ nodes.find((n) => n.NodeCode === selectedTemplate!.RejectNodeCode)?.NodeName }}</div>
            </div>
            <div v-else-if="selectedRun" class="rounded-border border border-surface-200 dark:border-surface-700 p-4 text-sm flex flex-col gap-2">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold">{{ selectedRun.NodeName }}</span>
                    <span class="text-muted-color">· {{ nodeTypeLabel(selectedRun.NodeType) }}<template v-if="selectedRun.ApproveMode">・{{ APPROVE_MODES[selectedRun.ApproveMode] }}</template></span>
                    <Tag :value="NODE_STATUS[selectedRun.NodeStatus].label" :severity="NODE_STATUS[selectedRun.NodeStatus].severity" />
                    <span v-if="selectedRun.CompleteTime" class="text-xs text-muted-color">完成於 {{ selectedRun.CompleteTime }}</span>
                </div>
                <div v-if="selectedSeats.length" class="flex flex-wrap gap-3">
                    <span v-for="s in selectedSeats" :key="s.user" class="inline-flex items-center gap-1">
                        {{ userName(s.user) }}
                        <Tag v-if="s.last" :value="SIGN_STATUS[s.last.SignStatus].label" severity="secondary" class="text-xs! py-0!" />
                        <span v-if="s.last?.ApproveUser_No && s.last.ApproveUser_No !== s.user" class="text-xs text-muted-color">（{{ userName(s.last.ApproveUser_No) }} 代理）</span>
                    </span>
                </div>
                <div v-for="e in selectedEvents" :key="`${e.RoundId}-${e.SignSeq}`" class="text-xs text-muted-color">
                    {{ e.SignTime.slice(0, 16) }} · {{ e.ActorNameSnapshot }} {{ SIGN_STATUS[e.SignStatus].label }}<template v-if="e.SignComment">：{{ e.SignComment }}</template>
                </div>
            </div>
            <div v-else class="text-xs text-muted-color">點選關卡可查看簽核對象與處理狀況。</div>
        </div>
        <template #footer>
            <Button label="關閉" severity="secondary" text @click="visible = false" />
        </template>
    </Dialog>
</template>

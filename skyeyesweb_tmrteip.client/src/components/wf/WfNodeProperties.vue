<script setup lang="ts">
// 關卡屬性面板：直接編輯選取中的 WF_tbDefineNode 與其 WF_tbDefineNodeApprover（即時套用，不另按儲存）。
// 依 NodeType 決定可填欄位：Start/Gateway/Condition/Initiator/End 不配置簽核人；Gateway/Condition 也沒有退回關卡；
// Condition（條件分歧）以 JSON 編輯 ConditionJson，依表單欄位條件擇一分支前進；
// 每筆簽核對象依 ApproverType 只填該類型所需欄位（人員／部門／職級／層級），其餘為 NULL；
// 僅 Approve 需指定 ApproveMode，其餘固定為 NULL。
// node 為版本資料中的 reactive 物件，面板刻意就地修改（屬性面板即時生效），因此關閉 no-mutating-props。
/* eslint-disable vue/no-mutating-props */
import WfApproverPickerDialog, { type ApproverPickKind } from '@/components/wf/WfApproverPickerDialog.vue';
import {
    APPROVE_MODES,
    APPROVER_TYPES,
    NODE_TYPES,
    ORG_LEVEL_OPTIONS,
    RANK_OPTIONS,
    TIMEOUT_ACTIONS,
    TIMEOUT_ACTION_NONE_LABEL,
    CONDITION_OPS,
    conditionBranches,
    conditionErrors,
    conditionRuleText,
    newApprover,
    normalizeApprover,
    orgLabel,
    userLabel,
    type ApproveMode,
    type ApproverType,
    type NodeType,
    type TimeoutAction,
    type WfDefineField,
    type WfDefineGatewayGroup,
    type WfDefineNode,
    type WfDefineNodeApprover,
    type WfNodeCondition
} from '@/pages/WF/wfDemoService';
import { computed, ref } from 'vue';

const props = defineProps<{
    node: WfDefineNode;
    nodes: WfDefineNode[];
    gatewayGroups: WfDefineGatewayGroup[];
    /** 表單欄位：條件分歧以 FieldCode 判斷 */
    fields: WfDefineField[];
    readonly: boolean;
}>();

const emit = defineEmits<{
    /** 上一關卡變更後需重算 NodeSeq */
    relink: [];
    delete: [code: string];
}>();

// Start 只能有一個，不開放由其他類型切換成 Start
const typeOptions = computed(() =>
    (Object.keys(NODE_TYPES) as NodeType[]).filter((k) => k !== 'Start' || props.node.NodeType === 'Start').map((k) => ({ label: NODE_TYPES[k].label, value: k }))
);
const approverTypeOptions = (Object.keys(APPROVER_TYPES) as ApproverType[]).map((k) => ({ label: APPROVER_TYPES[k].label, value: k }));
const modeOptions = (Object.keys(APPROVE_MODES) as ApproveMode[]).map((k) => ({ label: APPROVE_MODES[k], value: k }));
const timeoutOptions: { label: string; value: TimeoutAction | null }[] = [
    { label: TIMEOUT_ACTION_NONE_LABEL, value: null },
    ...(Object.keys(TIMEOUT_ACTIONS) as TimeoutAction[]).map((k) => ({ label: TIMEOUT_ACTIONS[k], value: k }))
];
const nodeOption = (n: WfDefineNode) => ({ label: `${n.NodeCode}｜${n.NodeName}`, value: n.NodeCode });
const otherNodes = computed(() => props.nodes.filter((n) => n.NodeCode !== props.node.NodeCode).map(nodeOption));
// Gateway／條件分歧為純邏輯節點，不可作為退回目標
const rejectOptions = computed(() => props.nodes.filter((n) => n.NodeCode !== props.node.NodeCode && n.NodeType !== 'Gateway' && n.NodeType !== 'Condition').map(nodeOption));

const info = computed(() => NODE_TYPES[props.node.NodeType]);
const isStart = computed(() => props.node.NodeType === 'Start');
const isGateway = computed(() => props.node.NodeType === 'Gateway');
const isCondition = computed(() => props.node.NodeType === 'Condition');

//#region 條件分歧（ConditionJson）

/** JSON 編輯文字；可解析時立即寫回 node.ConditionJson，解析失敗則保留上一次有效值並顯示錯誤 */
const conditionText = ref(props.node.ConditionJson ? JSON.stringify(props.node.ConditionJson, null, 2) : '');
const conditionParseError = ref<string | null>(null);

function onConditionInput(text: string | undefined) {
    conditionText.value = text ?? '';
    try {
        const parsed = JSON.parse(conditionText.value);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('必須是 JSON 物件');
        props.node.ConditionJson = parsed as WfNodeCondition;
        conditionParseError.value = null;
    } catch (err) {
        conditionParseError.value = `JSON 格式錯誤：${(err as Error).message}`;
    }
}

const conditionIssues = computed(() => (isCondition.value ? conditionErrors(props.node, props.nodes, props.fields, props.gatewayGroups) : []));
/** 條件分歧的候選分支（不含擇一合流的合流 Gateway） */
const childNodes = computed(() => conditionBranches(props.node, props.nodes, props.gatewayGroups));
const nodeLabel = (code: string | null | undefined) => {
    const n = props.nodes.find((x) => x.NodeCode === code);
    return n ? `${n.NodeCode}｜${n.NodeName}` : (code ?? '（未指定）');
};
/** 依目前下一關分支產生範本：第一個分支給一條規則，最後一個分支作為預設 */
function insertConditionTemplate() {
    const kids = childNodes.value.map((n) => n.NodeCode);
    const firstField = props.fields.find((f) => f.FieldType === 'InputNumber') ?? props.fields[0];
    const tpl: WfNodeCondition = {
        rules: [{ name: '規則 1', to: kids[0] ?? 'B', logic: 'AND', conditions: [{ field: firstField?.FieldCode ?? 'FieldCode', op: 'gte', value: 0 }] }],
        default: kids[kids.length - 1] ?? null
    };
    onConditionInput(JSON.stringify(tpl, null, 2));
}

//#endregion
const splitGroup = computed(() => props.gatewayGroups.find((group) => group.SplitNodeCode === props.node.NodeCode));
const joinGroup = computed(() => props.gatewayGroups.find((group) => group.GatewayNodeCode === props.node.NodeCode));
const isGroupedJoin = computed(() => !!joinGroup.value);
const joinWaitText = computed(() =>
    (joinGroup.value?.WaitNodes ?? [])
        .map((w) => {
            const n = props.nodes.find((x) => x.NodeCode === w.NodeCode);
            return n ? `${n.NodeCode}｜${n.NodeName}` : w.NodeCode;
        })
        .join('、')
);

function onTypeChange() {
    const n = props.node;
    if (!NODE_TYPES[n.NodeType].hasApproveMode) {
        n.ApproveMode = null;
        n.IsDigitalSignature = false; // 僅審核節點可要求數位簽章
    } else n.ApproveMode ??= 'Single';
    // ConditionJson 僅條件分歧使用；條件分歧與網關同為純邏輯節點，不設退回關卡
    if (n.NodeType === 'Condition') {
        n.ConditionJson ??= { rules: [], default: null };
        n.RejectNodeCode = null;
        props.nodes.filter((x) => x.RejectNodeCode === n.NodeCode).forEach((x) => (x.RejectNodeCode = null));
    } else n.ConditionJson = null;
    conditionText.value = n.ConditionJson ? JSON.stringify(n.ConditionJson, null, 2) : '';
    conditionParseError.value = null;
    if (!NODE_TYPES[n.NodeType].hasApprover) n.Approvers = [];
    // Gateway 沒有退回關卡，也不可作為其他關卡的退回目標
    if (n.NodeType === 'Gateway') {
        n.RejectNodeCode = null;
        props.nodes.filter((x) => x.RejectNodeCode === n.NodeCode).forEach((x) => (x.RejectNodeCode = null));
    }
}

function addApprover() {
    props.node.Approvers.push(newApprover(props.node.Approvers.length + 1));
}

// 簽核對象：先選對象類型（ApproverType），再依類型填寫所需欄位；人員與部門清單以浮窗挑選並可搜尋
const picker = ref<{ visible: boolean; kind: ApproverPickKind; target: WfDefineNodeApprover | null }>({ visible: false, kind: 'USER', target: null });

function openPicker(a: WfDefineNodeApprover, kind: ApproverPickKind) {
    if (props.readonly) return;
    picker.value = { visible: true, kind, target: a };
}

function onPick(code: string) {
    const a = picker.value.target;
    if (!a) return;
    if (picker.value.kind === 'USER') a.ApproveUser_No = code;
    else a.ApproveOrg_id = Number(code);
}

const pickerValue = computed(() => {
    const a = picker.value.target;
    if (!a) return null;
    return picker.value.kind === 'USER' ? a.ApproveUser_No : a.ApproveOrg_id !== null ? String(a.ApproveOrg_id) : null;
});

function removeApprover(index: number) {
    props.node.Approvers.splice(index, 1);
    props.node.Approvers.forEach((a, i) => (a.ApproverSeq = i + 1));
}
</script>

<template>
    <!-- eslint-disable vue/no-mutating-props -->
    <div class="flex flex-col gap-4">
        <div class="flex items-center gap-2">
            <i :class="[info.icon, info.iconClass]" class="text-xl!"></i>
            <div class="font-semibold flex-1">關卡屬性</div>
        </div>

        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">關卡代碼</label>
            <InputText :modelValue="node.NodeCode" readonly disabled class="font-mono" />
            <small class="text-muted-color">系統自動編號，供上一關卡、退回關卡與條件分歧（rules[].to／default）引用</small>
        </div>

        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">關卡名稱 <span class="text-red-500">*</span></label>
            <InputText v-model="node.NodeName" maxlength="100" :disabled="readonly" :invalid="!node.NodeName.trim()" />
            <Message v-if="!node.NodeName.trim()" severity="error" size="small" variant="simple">請輸入關卡名稱</Message>
        </div>
        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">節點類型</label>
            <Select v-model="node.NodeType" :options="typeOptions" optionLabel="label" optionValue="value" :disabled="readonly || isStart" @change="onTypeChange" />
        </div>
        <div v-if="info.hasApproveMode" class="flex flex-col gap-2">
            <label class="font-medium text-sm">過關規則 <span class="text-red-500">*</span></label>
            <SelectButton v-model="node.ApproveMode" :options="modeOptions" optionLabel="label" optionValue="value" :allowEmpty="false" :disabled="readonly" size="small" />
        </div>
        <div v-if="info.hasApproveMode" class="flex items-center gap-2">
            <ToggleSwitch v-model="node.IsDigitalSignature" inputId="wf-node-digital-signature" :disabled="readonly" />
            <label for="wf-node-digital-signature" class="font-medium text-sm">是否數位簽章</label>
            <small class="text-muted-color">同意／退件時需以自然人憑證簽章</small>
        </div>
        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">上一關卡</label>
            <Select v-model="node.PrevNodeCode" :options="otherNodes" optionLabel="label" optionValue="value" showClear placeholder="（無）" :disabled="readonly || isStart || isGroupedJoin" @change="emit('relink')" />
            <small class="text-muted-color">{{ isGroupedJoin ? '合流 Gateway 的上一關由分流群組設定' : '也可直接在流程圖上拖曳關卡調整' }}</small>
        </div>
        <div v-if="!isGateway && !isCondition" class="flex flex-col gap-2">
            <label class="font-medium text-sm">退回關卡</label>
            <Select v-model="node.RejectNodeCode" :options="rejectOptions" optionLabel="label" optionValue="value" showClear placeholder="（由簽核引擎預設處理）" :disabled="readonly" />
        </div>
        <!-- 條件分歧：ConditionJson（rules 依序判斷，第一個成立者決定走向；皆不成立走 default） -->
        <div v-if="isCondition" class="flex flex-col gap-2">
            <div class="flex items-center justify-between">
                <label class="font-medium text-sm">條件（JSON） <span class="text-red-500">*</span></label>
                <Button v-if="!readonly" label="插入範本" icon="pi pi-file-edit" size="small" text @click="insertConditionTemplate" />
            </div>
            <Textarea
                :modelValue="conditionText"
                rows="12"
                class="font-mono text-xs!"
                spellcheck="false"
                :disabled="readonly"
                :invalid="!!conditionParseError || conditionIssues.length > 0"
                @update:modelValue="onConditionInput"
            />
            <Message v-if="conditionParseError" severity="error" size="small" variant="simple">{{ conditionParseError }}</Message>
            <Message v-for="(msg, i) in conditionIssues" :key="i" severity="error" size="small" variant="simple">{{ msg }}</Message>
            <div v-if="node.ConditionJson && Array.isArray(node.ConditionJson.rules)" class="rounded-border bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 p-2 text-xs flex flex-col gap-1">
                <div class="font-semibold">判斷順序</div>
                <div v-for="(rule, i) in node.ConditionJson.rules" :key="i">{{ i + 1 }}. {{ conditionRuleText(rule, fields) }} → {{ nodeLabel(rule.to) }}</div>
                <div>否則 → {{ nodeLabel(node.ConditionJson.default) }}</div>
            </div>
            <Message v-if="splitGroup" severity="secondary" size="small">
                擇一合流（{{ splitGroup.GatewayGroupCode }}）：各分支完成後於 {{ nodeLabel(splitGroup.GatewayNodeCode) }} 合流，再接續共同的後段關卡。
            </Message>
            <small v-else class="text-muted-color">未設定合流時，各分支須各自走到結案；需要分支後再共用後段關卡時，請在下方「分流／合流群組」建立擇一合流。</small>
            <details class="text-xs text-muted-color">
                <summary class="cursor-pointer">格式說明</summary>
                <div class="mt-1 flex flex-col gap-1">
                    <div><code>rules[].to</code>／<code>default</code>：本節點的下一關代碼（{{ childNodes.map((n) => n.NodeCode).join('、') || '尚無下一關' }}）</div>
                    <div><code>logic</code>：<code>AND</code> 全部成立、<code>OR</code> 任一成立</div>
                    <div><code>field</code>：表單欄位代碼（{{ fields.map((f) => f.FieldCode).join('、') || '尚無表單欄位' }}）</div>
                    <div><code>op</code>：{{ Object.entries(CONDITION_OPS).map(([k, v]) => `${k}(${v})`).join('、') }}；<code>in</code>／<code>notIn</code> 的 <code>value</code> 為陣列；多選欄位僅可用 <code>in</code>（包含任一選項）、<code>notIn</code>、<code>empty</code>、<code>notEmpty</code></div>
                </div>
            </details>
        </div>
        <div v-if="!isCondition" class="grid grid-cols-5 gap-2">
            <div class="col-span-2 flex flex-col gap-2">
                <label class="font-medium text-sm">逾時天數</label>
                <InputNumber v-model="node.TimeoutDays" :min="0" :max="365" suffix=" 天" :disabled="readonly" inputClass="w-full" />
            </div>
            <div class="col-span-3 flex flex-col gap-2">
                <label class="font-medium text-sm">逾時處理</label>
                <Select v-model="node.TimeoutAction" :options="timeoutOptions" optionLabel="label" optionValue="value" :disabled="readonly" />
            </div>
        </div>

        <div v-if="info.hasApprover">
            <Divider class="mt-0!" />
            <div class="flex items-center justify-between mb-1">
                <div class="font-semibold text-sm">{{ node.NodeType === 'Notify' ? '知會對象' : '簽核人' }}</div>
                <Button v-if="!readonly" label="新增" icon="pi pi-plus" size="small" text @click="addApprover" />
            </div>
            <div class="text-muted-color text-xs mb-2">
                每筆先選「對象類型」，再依類型指定人員、部門、職級或層級；關卡到達時才依當日人事資料解析。{{
                    node.NodeType === 'Notify' ? '系統僅發出通知，不等待回覆。' : '需要多個對象請新增多筆，由過關規則決定全員同意（會簽）或一人同意（或簽）。'
                }}
            </div>
            <div v-if="node.Approvers.length === 0" class="text-red-500 text-sm py-2"><i class="pi pi-exclamation-circle mr-1"></i>尚未設定</div>
            <div v-for="(a, i) in node.Approvers" :key="a.ApproverSeq" class="flex flex-col gap-2 p-2 mb-2 rounded-border border border-surface-200 dark:border-surface-700">
                <div class="flex items-center justify-between">
                    <span class="text-xs text-muted-color">#{{ a.ApproverSeq }}</span>
                    <Button v-if="!readonly" v-tooltip.left="'刪除此筆'" icon="pi pi-trash" severity="danger" text rounded size="small" @click="removeApprover(i)" />
                </div>
                <div class="flex flex-col gap-1">
                    <label class="text-xs font-medium"><i class="pi pi-tag mr-1 text-muted-color"></i>對象類型</label>
                    <Select v-model="a.ApproverType" :options="approverTypeOptions" optionLabel="label" optionValue="value" :disabled="readonly" @change="normalizeApprover(a)" />
                    <small class="text-muted-color">{{ APPROVER_TYPES[a.ApproverType].hint }}</small>
                </div>
                <!-- USER：指定人員 -->
                <div v-if="APPROVER_TYPES[a.ApproverType].needUser" class="flex flex-col gap-1">
                    <label class="text-xs font-medium"><i class="pi pi-user mr-1 text-muted-color"></i>人員 <span class="text-red-500">*</span></label>
                    <InputGroup>
                        <InputText
                            :modelValue="a.ApproveUser_No ? userLabel(a.ApproveUser_No) : ''"
                            readonly
                            placeholder="點選以選擇人員"
                            :disabled="readonly"
                            :invalid="!a.ApproveUser_No"
                            class="cursor-pointer"
                            @click="openPicker(a, 'USER')"
                        />
                        <Button icon="pi pi-search" :disabled="readonly" @click="openPicker(a, 'USER')" />
                    </InputGroup>
                </div>
                <!-- ORG_RANK／ORG_MGR／ORG_ALL：指定部門（不含下層單位） -->
                <div v-if="APPROVER_TYPES[a.ApproverType].needOrg" class="flex flex-col gap-1">
                    <label class="text-xs font-medium"><i class="pi pi-sitemap mr-1 text-muted-color"></i>部門 <span class="text-red-500">*</span></label>
                    <InputGroup>
                        <InputText
                            :modelValue="a.ApproveOrg_id !== null ? orgLabel(a.ApproveOrg_id) : ''"
                            readonly
                            placeholder="點選以選擇部門"
                            :disabled="readonly"
                            :invalid="a.ApproveOrg_id === null"
                            class="cursor-pointer"
                            @click="openPicker(a, 'ORG')"
                        />
                        <Button icon="pi pi-search" :disabled="readonly" @click="openPicker(a, 'ORG')" />
                    </InputGroup>
                </div>
                <!-- ORG_RANK：指定職級 -->
                <div v-if="APPROVER_TYPES[a.ApproverType].needRank" class="flex flex-col gap-1">
                    <label class="text-xs font-medium"><i class="pi pi-id-card mr-1 text-muted-color"></i>職級 <span class="text-red-500">*</span></label>
                    <Select v-model="a.ApproveRank_id" :options="RANK_OPTIONS" optionLabel="label" optionValue="value" placeholder="選擇職級" :disabled="readonly" :invalid="a.ApproveRank_id === null" />
                </div>
                <!-- INITIATOR_UPPER_MGR：目標單位層級 -->
                <div v-if="APPROVER_TYPES[a.ApproverType].needLevel" class="flex flex-col gap-1">
                    <label class="text-xs font-medium"><i class="pi pi-sort-amount-up mr-1 text-muted-color"></i>單位層級 <span class="text-red-500">*</span></label>
                    <Select v-model="a.ApproveOrgLevel" :options="ORG_LEVEL_OPTIONS" optionLabel="label" optionValue="value" placeholder="選擇往上尋找的單位層級" :disabled="readonly" :invalid="a.ApproveOrgLevel === null" />
                </div>
            </div>
        </div>
        <Message v-else-if="isGateway" severity="secondary" size="small">
            <div v-if="splitGroup">分流 Gateway（{{ splitGroup.GatewayGroupCode }}）：通過後同時啟動各分支。</div>
            <div v-else-if="joinGroup?.JoinMode === 'XOR'">
                擇一合流 Gateway（{{ joinGroup.GatewayGroupCode }}）：條件分歧 {{ nodeLabel(joinGroup.SplitNodeCode) }} 選取的分支完成即放行；未選取的分支已被跳過，不列入判斷（XOR）。等待節點：{{ joinWaitText || '（尚未設定）' }}
            </div>
            <div v-else-if="joinGroup">合流 Gateway（{{ joinGroup.GatewayGroupCode }}）：等待 {{ joinWaitText || '（尚未設定）' }} 全數完成後才放行（AND）。</div>
            <div v-else>尚未加入分流／合流群組。</div>
            <div class="mt-1">網關為純邏輯節點，不配置簽核人，也沒有退回關卡。</div>
        </Message>
        <Message v-else severity="secondary" size="small">「{{ info.label }}」節點由系統處理，不配置簽核人。</Message>

        <Button v-if="!readonly && !isStart" label="刪除此關卡" icon="pi pi-trash" severity="danger" outlined size="small" @click="emit('delete', node.NodeCode)" />

        <WfApproverPickerDialog
            v-model:visible="picker.visible"
            :kind="picker.kind"
            :value="pickerValue"
            @pick="onPick"
        />
    </div>
</template>

<script setup lang="ts">
// 關卡屬性面板：直接編輯選取中的 WF_tbDefineNode 與其 WF_tbDefineNodeApprover（即時套用，不另按儲存）。
// 依 NodeType 決定可填欄位：Start/Gateway/Condition/Initiator/End 不配置簽核人；Gateway/Condition/RejectNotify 沒有退回關卡；
// Notify／RejectNotify 以簽核對象設定被知會對象；RejectNotify（退回知會）只在被指為退回關卡時知會，逾時設定不適用；
// Condition（條件分歧）以規則設定浮窗產生 ConditionJson（不直接編輯 JSON，套用才寫回），依表單欄位條件擇一分支前進；
// 每筆簽核對象依 ApproverType 只填該類型所需欄位（人員／部門／職級／層級），其餘為 NULL；
// 僅 Approve 需指定 ApproveMode，其餘固定為 NULL。
// 審核關卡另可設定可編輯欄位（WF_tbDefineNodeField）：勾選的欄位開放本關卡簽核人修改，可另設本關卡必填。
// node 為版本資料中的 reactive 物件，面板刻意就地修改（屬性面板即時生效），因此關閉 no-mutating-props。
/* eslint-disable vue/no-mutating-props */
import WfConditionDialog from '@/components/wf/WfConditionDialog.vue';
import WfApproverPickerDialog, { type ApproverPickKind } from '@/components/wf/WfApproverPickerDialog.vue';
import {
    APPROVE_MODES,
    APPROVER_TYPES,
    NODE_TYPES,
    ORG_LEVEL_OPTIONS,
    RANK_OPTIONS,
    TIMEOUT_ACTIONS,
    TIMEOUT_ACTION_NONE_LABEL,
    conditionErrors,
    conditionRuleText,
    newApprover,
    dataFields,
    isNotifyType,
    normalizeApprover,
    timeoutApplies,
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
const isRejectNotify = computed(() => props.node.NodeType === 'RejectNotify');
/** 指向本退回知會的關卡 */
const rejecters = computed(() => props.nodes.filter((n) => n.RejectNodeCode === props.node.NodeCode));

//#region 條件分歧（ConditionJson）

/** 條件規則以浮窗（WfConditionDialog）設定，套用時才寫回 ConditionJson */
const conditionDialog = ref(false);

function applyCondition(value: WfNodeCondition) {
    props.node.ConditionJson = value;
}

const conditionIssues = computed(() => (isCondition.value ? conditionErrors(props.node, props.nodes, props.fields, props.gatewayGroups) : []));
const nodeLabel = (code: string | null | undefined) => {
    const n = props.nodes.find((x) => x.NodeCode === code);
    return n ? `${n.NodeCode}｜${n.NodeName}` : (code ?? '（未指定）');
};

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
    if (!NODE_TYPES[n.NodeType].hasApprover) n.Approvers = [];
    // 僅審核關卡可設定可編輯欄位
    if (n.NodeType !== 'Approve') n.EditableFields = [];
    // 退回知會沒有簽核人、不會退件，也不會停在 PENDING：沒有退回關卡與逾時處理
    if (n.NodeType === 'RejectNotify') n.RejectNodeCode = null;
    // Start／Initiator／RejectNotify 不適用逾時設定
    if (!timeoutApplies(n.NodeType)) n.TimeoutAction = null;
    // Gateway 沒有退回關卡，也不可作為其他關卡的退回目標
    if (n.NodeType === 'Gateway') {
        n.RejectNodeCode = null;
        props.nodes.filter((x) => x.RejectNodeCode === n.NodeCode).forEach((x) => (x.RejectNodeCode = null));
    }
}

//#region 可編輯欄位（WF_tbDefineNodeField）

// 分割線不收集資料，不列入可編輯欄位
const sortedFields = computed(() => dataFields(props.fields).sort((a, b) => a.SortSeq - b.SortSeq));

function editableOf(code: string) {
    return props.node.EditableFields.find((e) => e.FieldCode === code);
}

function toggleEditable(code: string, on: boolean) {
    const list = props.node.EditableFields;
    if (on && !editableOf(code)) list.push({ FieldCode: code, IsRequired: false });
    if (!on) props.node.EditableFields = list.filter((e) => e.FieldCode !== code);
}

//#endregion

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

//#region 頁籤：基本屬性／簽核人（知會對象）／可編輯欄位
// 元件以 NodeCode 為 key，切換關卡時頁籤自動回到「基本屬性」；變更節點類型使目前頁籤不適用時也回到基本屬性。

type PropTab = 'basic' | 'approver' | 'fields';
const tab = ref<PropTab>('basic');
const tabs = computed(() => [
    { value: 'basic' as PropTab, label: '基本屬性', icon: 'pi pi-cog' },
    ...(info.value.hasApprover ? [{ value: 'approver' as PropTab, label: isNotifyType(props.node.NodeType) ? '知會對象' : '簽核人', icon: 'pi pi-users' }] : []),
    ...(props.node.NodeType === 'Approve' ? [{ value: 'fields' as PropTab, label: '可編輯欄位', icon: 'pi pi-pencil' }] : [])
]);
const activeTab = computed<PropTab>({
    get: () => (tabs.value.some((t) => t.value === tab.value) ? tab.value : 'basic'),
    set: (v) => (tab.value = v)
});

//#endregion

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

        <Tabs v-model:value="activeTab" scrollable>
            <TabList>
                <Tab v-for="t in tabs" :key="t.value" :value="t.value" class="text-sm">
                    <i :class="t.icon" class="mr-1 text-xs!"></i>{{ t.label }}
                    <Badge v-if="t.value === 'approver' && node.Approvers.length" :value="node.Approvers.length" severity="secondary" size="small" class="ml-1" />
                    <i v-else-if="t.value === 'approver'" v-tooltip.top="'尚未設定'" class="pi pi-exclamation-circle text-red-500 ml-1 text-xs!"></i>
                    <Badge v-if="t.value === 'fields' && node.EditableFields.length" :value="node.EditableFields.length" severity="secondary" size="small" class="ml-1" />
                </Tab>
            </TabList>
            <TabPanels class="px-0! pb-0!">
                <!-- 基本屬性 -->
                <TabPanel value="basic">
                    <div class="flex flex-col gap-4">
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
        <div v-if="!isGateway && !isCondition && !isRejectNotify" class="flex flex-col gap-2">
            <label class="font-medium text-sm">退回關卡</label>
            <Select v-model="node.RejectNodeCode" :options="rejectOptions" optionLabel="label" optionValue="value" showClear placeholder="（由簽核引擎預設處理）" :disabled="readonly" />
            <small v-if="nodes.find((x) => x.NodeCode === node.RejectNodeCode)?.NodeType === 'RejectNotify'" class="text-muted-color">退回知會：退件時知會其對象，再從它的下一關重新往下走</small>
        </div>
        <!-- 退回知會：只在被指為退回關卡時作用 -->
        <Message v-if="isRejectNotify" severity="secondary" size="small">
            <div>正常流程經過時直接通過、不發通知；其他關卡的「退回關卡」指向本關卡時，該關卡退件會知會下方對象（不等待回覆），再從本關卡的下一關重新往下走。</div>
            <div class="mt-1">
                指向本關卡的退回：<b>{{ rejecters.length ? rejecters.map((x) => `${x.NodeCode}｜${x.NodeName}`).join('、') : '（尚無，永遠不會作用）' }}</b>
            </div>
            <div class="mt-1">逾時退回發起人、前加簽都不會觸發；本關卡不需設定退回關卡與逾時處理。</div>
        </Message>
        <!-- 條件分歧：ConditionJson（rules 依序判斷，第一個成立者決定走向；皆不成立走 default） -->
        <div v-if="isCondition" class="flex flex-col gap-2">
            <div class="flex items-center justify-between">
                <label class="font-medium text-sm">條件 <span class="text-red-500">*</span></label>
                <Button :label="readonly ? '檢視規則' : '設定規則'" :icon="readonly ? 'pi pi-eye' : 'pi pi-sliders-h'" size="small" text @click="conditionDialog = true" />
            </div>
            <div
                v-if="node.ConditionJson && Array.isArray(node.ConditionJson.rules)"
                class="rounded-border bg-surface-50 dark:bg-surface-900 border p-2 text-xs flex flex-col gap-1"
                :class="conditionIssues.length ? 'border-red-400' : 'border-surface-200 dark:border-surface-700'"
            >
                <div class="font-semibold">判斷順序</div>
                <div v-for="(rule, i) in node.ConditionJson.rules" :key="i">{{ i + 1 }}. {{ conditionRuleText(rule, fields) }} → {{ nodeLabel(rule.to) }}</div>
                <div>否則 → {{ nodeLabel(node.ConditionJson.default) }}</div>
            </div>
            <div v-else class="text-red-500 text-sm"><i class="pi pi-exclamation-circle mr-1"></i>尚未設定條件</div>
            <Message v-for="(msg, i) in conditionIssues" :key="i" severity="error" size="small" variant="simple">{{ msg }}</Message>
            <Message v-if="splitGroup" severity="secondary" size="small">
                擇一合流（{{ splitGroup.GatewayGroupCode }}）：各分支完成後於 {{ nodeLabel(splitGroup.GatewayNodeCode) }} 合流，再接續共同的後段關卡。
            </Message>
            <small v-else class="text-muted-color">未設定合流時，各分支須各自走到結案；需要分支後再共用後段關卡時，請在下方「分流／合流群組」建立擇一合流。</small>
        </div>
        <div v-if="!isCondition && timeoutApplies(node.NodeType)" class="grid grid-cols-5 gap-2">
            <div class="col-span-2 flex flex-col gap-2">
                <label class="font-medium text-sm">逾時天數</label>
                <InputNumber v-model="node.TimeoutDays" :min="0" :max="365" suffix=" 天" :disabled="readonly" inputClass="w-full" />
            </div>
            <div class="col-span-3 flex flex-col gap-2">
                <label class="font-medium text-sm">逾時處理</label>
                <Select v-model="node.TimeoutAction" :options="timeoutOptions" optionLabel="label" optionValue="value" :disabled="readonly" />
            </div>
        </div>

        <!-- 不配置簽核人的節點說明 -->
        <Message v-if="isGateway" severity="secondary" size="small">
            <div v-if="splitGroup">分流 Gateway（{{ splitGroup.GatewayGroupCode }}）：通過後同時啟動各分支。</div>
            <div v-else-if="joinGroup?.JoinMode === 'XOR'">
                擇一合流 Gateway（{{ joinGroup.GatewayGroupCode }}）：條件分歧 {{ nodeLabel(joinGroup.SplitNodeCode) }} 選取的分支完成即放行；未選取的分支已被跳過，不列入判斷（XOR）。等待節點：{{ joinWaitText || '（尚未設定）' }}
            </div>
            <div v-else-if="joinGroup">合流 Gateway（{{ joinGroup.GatewayGroupCode }}）：等待 {{ joinWaitText || '（尚未設定）' }} 全數完成後才放行（AND）。</div>
            <div v-else>尚未加入分流／合流群組。</div>
            <div class="mt-1">網關為純邏輯節點，不配置簽核人，也沒有退回關卡。</div>
        </Message>
        <Message v-else-if="node.NodeType === 'Initiator'" severity="secondary" size="small">
            流程到達時停在本關卡，由發起人修改表單內容後送出才往下一關，也可取消（撤回）流程；被退件至此時處理方式相同。簽核人固定為發起人，不需設定，逾時設定不適用。
        </Message>
        <Message v-else-if="isStart" severity="secondary" size="small">流程起點，發起人送出即通過；被退件至此時由發起人修改重送或取消。逾時設定不適用。</Message>
        <Message v-else-if="!info.hasApprover" severity="secondary" size="small">「{{ info.label }}」節點由系統處理，不配置簽核人。</Message>
                    </div>
                </TabPanel>

                <!-- 簽核人／知會對象 -->
                <TabPanel v-if="info.hasApprover" value="approver">
        <div>
            <div class="flex items-center justify-between mb-1">
                <div class="font-semibold text-sm">{{ isNotifyType(node.NodeType) ? '知會對象' : '簽核人' }}</div>
                <Button v-if="!readonly" label="新增" icon="pi pi-plus" size="small" text @click="addApprover" />
            </div>
            <div class="text-muted-color text-xs mb-2">
                每筆先選「對象類型」，再依類型指定人員、部門、職級或層級；關卡到達時才依當日人事資料解析。{{
                    isRejectNotify
                        ? '僅在退件退回本關卡時解析並發出通知，不等待回覆。'
                        : node.NodeType === 'Notify'
                          ? '系統僅發出通知，不等待回覆。'
                          : '需要多個對象請新增多筆，由過關規則決定全員同意（會簽）或一人同意（或簽）。'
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
                </TabPanel>

                <!-- 可編輯欄位（WF_tbDefineNodeField）：僅審核關卡 -->
                <TabPanel v-if="node.NodeType === 'Approve'" value="fields">
        <div>
            <div class="text-muted-color text-xs mb-2">勾選的表單欄位開放本關卡簽核人修改（隨同意或會辦送出），未勾選者唯讀；「本關必填」表示同意時該欄位須有值，與欄位本身的必填各自獨立。</div>
            <div v-if="sortedFields.length === 0" class="text-muted-color text-sm py-2">尚未設計表單欄位</div>
            <div v-for="f in sortedFields" :key="f.FieldCode" class="flex items-center gap-2 py-1">
                <Checkbox :modelValue="!!editableOf(f.FieldCode)" binary :inputId="`wf-nf-${f.FieldCode}`" :disabled="readonly" @update:modelValue="(v: boolean) => toggleEditable(f.FieldCode, v)" />
                <label :for="`wf-nf-${f.FieldCode}`" class="text-sm flex-1 min-w-0 truncate cursor-pointer">{{ f.FieldLabel }} <span class="text-xs text-muted-color font-mono">{{ f.FieldCode }}</span></label>
                <template v-if="editableOf(f.FieldCode)">
                    <Checkbox v-model="editableOf(f.FieldCode)!.IsRequired" binary :inputId="`wf-nf-req-${f.FieldCode}`" :disabled="readonly" />
                    <label :for="`wf-nf-req-${f.FieldCode}`" class="text-xs text-muted-color cursor-pointer">本關必填</label>
                </template>
            </div>
        </div>
                </TabPanel>
            </TabPanels>
        </Tabs>

        <Button v-if="!readonly && !isStart" label="刪除此關卡" icon="pi pi-trash" severity="danger" outlined size="small" @click="emit('delete', node.NodeCode)" />

        <!-- 條件分歧：規則設定浮窗（套用才寫回 ConditionJson） -->
        <WfConditionDialog
            v-if="isCondition"
            v-model:visible="conditionDialog"
            :node="node"
            :nodes="nodes"
            :fields="fields"
            :gatewayGroups="gatewayGroups"
            :readonly="readonly"
            @apply="applyCondition"
        />

        <WfApproverPickerDialog
            v-model:visible="picker.visible"
            :kind="picker.kind"
            :value="pickerValue"
            @pick="onPick"
        />
    </div>
</template>

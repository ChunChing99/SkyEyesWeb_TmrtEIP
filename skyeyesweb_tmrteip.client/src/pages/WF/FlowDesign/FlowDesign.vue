<script setup lang="ts">
// 簽核流程設計（DEMO）：由簽核流程版本清單（WF/FlowVersions）進入，網址帶 ?id={DefineId}&v={VersionNo}；未帶 v 時開啟草稿或使用中版本。
// 對應 docs/schemas/database_schema.md「電子簽核資料表」的樣板層：
//   WF_tbDefine（流程定義／目前版本） → WF_tbDefineProcess（版本） → WF_tbDefineNode（關卡）
//   → WF_tbDefineGatewayGroup（分流／合流群組與等待端點）、
//   WF_tbDefineNodeApprover（簽核人）、WF_tbDefineField（表單欄位）；
//   WF_tbDefineInitiatorPermission（發起權限）隸屬流程定義、不隨版本。
// 關卡以拖曳方式設計：左側元件盤拖入流程圖、拖曳既有關卡調整位置、紅色把手拖出退回路徑，右側屬性面板即時編輯。
// 版本規則：Published_dt 為 NULL 的草稿才可編輯；發行後鎖定，修改須建立下一個 VersionNo。
import WfFieldPalette from '@/components/wf/WfFieldPalette.vue';
import WfFieldProperties from '@/components/wf/WfFieldProperties.vue';
import WfFormCanvas from '@/components/wf/WfFormCanvas.vue';
import WfFlowDiagram from '@/components/wf/WfFlowDiagram.vue';
import WfFormPreview from '@/components/wf/WfFormPreview.vue';
import WfNodePalette from '@/components/wf/WfNodePalette.vue';
import WfNodeProperties from '@/components/wf/WfNodeProperties.vue';
import type { WfDragPayload } from '@/components/wf/wfDrag';
import type { WfFieldDragPayload } from '@/components/wf/wfFieldDrag';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
    FIELD_TYPES,
    FlowDesignDemoService,
    GROUP_OPTIONS,
    JOIN_MODES,
    NODE_TYPES,
    ORG_CODE_OPTIONS,
    ORG_OPTIONS,
    TARGET_TYPES,
    USER_OPTIONS,
    analyzeFlow,
    replaceConditionTarget,
    branchEndpoints,
    createNode,
    isDescendantOrSelf,
    nextFieldCode,
    permissionText,
    recalcNodeSeq,
    userLabel,
    type InitiatorTargetType,
    type WfDefineDetail,
    type WfDefineField,
    type WfDefineGatewayGroup,
    type WfDefineGatewayGroupNode,
    type WfVersion
} from '../wfDemoService';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const confirm = useConfirm();

//#region 載入流程定義

const define = ref<WfDefineDetail | null>(null);
const loaded = ref(false);

watch(
    () => [route.query.id, route.query.v] as const,
    async ([id, v]) => {
        loaded.value = false;
        define.value = typeof id === 'string' ? await FlowDesignDemoService.getDefine(id) : null;
        loaded.value = true;
        if (define.value) {
            const d = define.value;
            selectedVersionNo.value = typeof v === 'string' ? Number(v) : (d.Versions.find((x) => !x.Published_dt)?.VersionNo ?? d.VersionNo ?? d.Versions[d.Versions.length - 1]!.VersionNo);
        }
    },
    { immediate: true }
);

function orgLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? code;
}

function backToList() {
    router.push('/WF/FlowList');
}

function backToVersions() {
    router.push({ path: '/WF/FlowVersions', query: { id: define.value!.DefineId } });
}

function openVersion(versionNo: number) {
    router.push({ path: '/WF/FlowDesign', query: { id: define.value!.DefineId, v: versionNo } });
}

//#endregion

//#region 版本

const selectedVersionNo = ref<number | null>(null);

const version = computed<WfVersion | null>(() => define.value?.Versions.find((v) => v.VersionNo === selectedVersionNo.value) ?? null);
const isReadonly = computed(() => !version.value || !!version.value.Published_dt);
const hasDraft = computed(() => !!define.value?.Versions.some((v) => !v.Published_dt));

function versionStatus(v: WfVersion): { text: string; severity: string } {
    if (!v.Published_dt) return { text: '草稿', severity: 'warn' };
    if (define.value?.VersionNo === v.VersionNo) return { text: '使用中', severity: 'success' };
    return { text: '已發行', severity: 'secondary' };
}

/** 以目前檢視的版本為基礎複製出下一個版本草稿（關卡、簽核人、欄位一併複製） */
function doCreateVersion() {
    const src = version.value!;
    const copy = FlowDesignDemoService.createVersion(define.value!, src.VersionNo);
    toast.add({ severity: 'success', summary: '已建立新版本', detail: `由版本 ${src.VersionNo} 複製為版本 ${copy.VersionNo}（草稿）`, life: 3000 });
    openVersion(copy.VersionNo);
}

function doPublish() {
    const d = define.value!;
    const v = version.value!;
    const errorCount = issues.value.filter((i) => i.severity === 'error').length;
    const warnCount = issues.value.length - errorCount;
    const issueText = issues.value.length ? `檢查結果有 ${errorCount} 項錯誤、${warnCount} 項警示，` : '';
    confirm.require({
        header: '發行版本',
        message: `${issueText}確定要發行「${v.ProcessName}」版本 ${v.VersionNo}？發行後此版本的關卡、簽核人與表單欄位都不可再修改，並立即成為使用中版本。`,
        icon: errorCount ? 'pi pi-exclamation-triangle' : 'pi pi-send',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '發行', severity: errorCount ? 'danger' : 'primary' },
        accept: () => {
            v.Published_dt = FlowDesignDemoService.now();
            v.Published_user = FlowDesignDemoService.currentUser;
            d.VersionNo = v.VersionNo;
            selectedNodeCode.value = null;
            toast.add({ severity: 'success', summary: '已發行', detail: `${d.DefineId} 版本 ${v.VersionNo} 已成為使用中版本`, life: 3000 });
        }
    });
}

/** WF_tbDefine.VersionNo 只能指向已發行版本；切換後僅影響之後新發起的流程 */
function doSwitchVersion() {
    const d = define.value!;
    const v = version.value!;
    confirm.require({
        header: '切換使用中版本',
        message: `確定將使用中版本由 ${d.VersionNo ?? '（無）'} 切換為版本 ${v.VersionNo}？已發起的流程仍依原版本完成。`,
        icon: 'pi pi-sync',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '切換' },
        accept: () => {
            d.VersionNo = v.VersionNo;
            toast.add({ severity: 'success', summary: '已切換使用中版本', detail: `版本 ${v.VersionNo}`, life: 3000 });
        }
    });
}

function doDeleteDraft() {
    const d = define.value!;
    const v = version.value!;
    confirm.require({
        header: '刪除草稿',
        message: `確定刪除版本 ${v.VersionNo} 草稿？`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            FlowDesignDemoService.deleteDraft(d, v.VersionNo);
            toast.add({ severity: 'info', summary: '已刪除草稿', detail: `版本 ${v.VersionNo}`, life: 2500 });
            backToVersions();
        }
    });
}

//#endregion

//#region 關卡設計（拖曳）

const activeTab = ref('nodes');
const selectedNodeCode = ref<string | null>(null);
const showReject = ref(true);

const nodes = computed(() => version.value?.Nodes ?? []);
const gatewayGroups = computed(() => version.value?.GatewayGroups ?? []);
const gatewayNodes = computed(() => nodes.value.filter((node) => node.NodeType === 'Gateway'));
const conditionNodes = computed(() => nodes.value.filter((node) => node.NodeType === 'Condition'));
const issues = computed(() => analyzeFlow(nodes.value, gatewayGroups.value, version.value?.Fields ?? []));
const issueCodes = computed(() => new Set(issues.value.map((i) => i.nodeCode).filter((c): c is string => !!c)));
const selectedNode = computed(() => nodes.value.find((n) => n.NodeCode === selectedNodeCode.value) ?? null);
/** 選取的分流或合流 Gateway 所屬的群組；未選取網關群組時不顯示群組設定 */
const selectedGroups = computed(() => gatewayGroups.value.filter((g) => !!selectedNodeCode.value && (g.SplitNodeCode === selectedNodeCode.value || g.GatewayNodeCode === selectedNodeCode.value)));
/** 選取尚未建立擇一合流的條件分歧時，顯示建立擇一合流的入口 */
const canCreateXor = computed(() => selectedNode.value?.NodeType === 'Condition' && !selectedGroups.value.length);

watch(selectedVersionNo, () => (selectedNodeCode.value = null));

function findNode(code: string) {
    return version.value!.Nodes.find((n) => n.NodeCode === code)!;
}

function gatewayOptions(group: WfDefineGatewayGroup, side: 'split' | 'join') {
    const currentCode = side === 'split' ? group.SplitNodeCode : group.GatewayNodeCode;
    const otherCode = side === 'split' ? group.GatewayNodeCode : group.SplitNodeCode;
    // 擇一合流（XOR）的分流點為條件分歧；平行合流（AND）的分流點與兩種群組的合流點皆為 Gateway
    return (side === 'split' && group.JoinMode === 'XOR' ? conditionNodes.value : gatewayNodes.value)
        .filter((node) => {
            if (node.NodeCode === otherCode) return false;
            if (node.NodeCode === currentCode) return true;
            return !gatewayGroups.value.some((other) => other !== group && (side === 'split' ? other.SplitNodeCode : other.GatewayNodeCode) === node.NodeCode);
        })
        .map((node) => ({ label: `${node.NodeCode}｜${node.NodeName}`, value: node.NodeCode }));
}

function gatewayWaitNodeOptions(group: WfDefineGatewayGroup) {
    const splitCode = group.SplitNodeCode;
    if (!splitCode || !group.GatewayNodeCode || splitCode === group.GatewayNodeCode) return [];
    return nodes.value
        .filter((node) => {
            if (node.NodeCode === splitCode || node.NodeCode === group.GatewayNodeCode) return false;
            if (node.NodeType === 'Start' || node.NodeType === 'Notify' || node.NodeType === 'End') return false;
            if (!isDescendantOrSelf(nodes.value, node.NodeCode, splitCode)) return false;
            if (group.GatewayNodeCode && isDescendantOrSelf(nodes.value, node.NodeCode, group.GatewayNodeCode)) return false;
            const isLeaf = !nodes.value.some((child) => child.PrevNodeCode === node.NodeCode && child.NodeType !== 'Notify');
            const isNestedJoin = gatewayGroups.value.some((other) => other !== group && other.GatewayNodeCode === node.NodeCode);
            return isLeaf || isNestedJoin;
        })
        .map((node) => ({ label: `${node.NodeCode}｜${node.NodeName}`, value: node.NodeCode }));
}

/** 依流程圖帶入各分支末端作為合流等待端點（A→A2、B、C→C2 ⇒ A2、B、C2） */
function autoWaitNodes(group: WfDefineGatewayGroup) {
    setGatewayWaitNodes(group, branchEndpoints(nodes.value, gatewayGroups.value, group));
}

function setSplitGateway(group: WfDefineGatewayGroup, code: string | null) {
    group.SplitNodeCode = code;
    if (group.GatewayNodeCode && code) findNode(group.GatewayNodeCode).PrevNodeCode = code;
    recalcNodeSeq(nodes.value);
    autoWaitNodes(group);
}

function setJoinGateway(group: WfDefineGatewayGroup, code: string | null) {
    group.GatewayNodeCode = code;
    if (code && group.SplitNodeCode) findNode(code).PrevNodeCode = group.SplitNodeCode;
    recalcNodeSeq(nodes.value);
    autoWaitNodes(group);
}

// 關卡結構（上一關／類型）異動後，各分支末端可能改變（例如在 A 之後新增 A2），重新帶入等待端點；
// 切換版本時不觸發，避免載入就改寫既有設定；已發行版本不可修改
watch(
    () => [version.value, nodes.value.map((n) => `${n.NodeCode}:${n.PrevNodeCode}:${n.NodeType}`).join('|')] as const,
    ([v], [oldV]) => {
        if (v !== oldV || isReadonly.value) return;
        gatewayGroups.value.forEach(autoWaitNodes);
    }
);

function setGatewayWaitNodes(group: WfDefineGatewayGroup, codes: string[] | null) {
    const allowed = new Set(gatewayWaitNodeOptions(group).map((option) => option.value));
    const priorSeq = new Map(group.WaitNodes.map((waitNode) => [waitNode.NodeCode, waitNode.WaitNodeSeq]));
    group.WaitNodes = (codes ?? []).filter((code) => allowed.has(code)).map<WfDefineGatewayGroupNode>((code, index) => ({
        NodeCode: code,
        WaitNodeSeq: priorSeq.get(code) ?? index + 1
    }));
    group.WaitNodes.forEach((waitNode, index) => (waitNode.WaitNodeSeq = index + 1));
}

function nextGroupCode(): string {
    let number = 1;
    while (gatewayGroups.value.some((group) => group.GatewayGroupCode === `G${number}`)) number++;
    return `G${number}`;
}

/**
 * 審核拖入網關：成為該群組分流 Gateway 的平行分支（既有審核只移動自己，原下游改接回原上一關）。
 * 尚未配對的單一網關自動拆成分流＋合流：原網關作為分流、新增合流接在其後，原本接在網關之後的關卡改接到合流之後，並建立群組；
 * 合流等待端點由 autoWaitNodes 依分支帶入。
 */
function onDropIntoGateway(p: WfDragPayload, gatewayCode: string) {
    const v = version.value!;
    const list = v.Nodes;
    let group = v.GatewayGroups.find((g) => g.SplitNodeCode === gatewayCode || g.GatewayNodeCode === gatewayCode);
    if (!group) {
        const split = findNode(gatewayCode);
        const join = createNode(list, 'Gateway', split.NodeCode);
        join.NodeName = '合流';
        if (split.NodeName === NODE_TYPES.Gateway.label) split.NodeName = '分流';
        list.filter((n) => n.PrevNodeCode === split.NodeCode).forEach((n) => (n.PrevNodeCode = join.NodeCode));
        list.push(join);
        v.GatewayGroups.push({ GatewayGroupCode: nextGroupCode(), SplitNodeCode: split.NodeCode, GatewayNodeCode: join.NodeCode, JoinMode: 'AND', WaitNodes: [] });
        // 取回 reactive 版本再寫入等待端點，畫面才會更新
        group = v.GatewayGroups[v.GatewayGroups.length - 1]!;
        toast.add({ severity: 'info', summary: '已建立網關群組', detail: `${group.GatewayGroupCode}：${split.NodeCode} 分流 → ${join.NodeCode} 合流`, life: 2500 });
    }
    const splitCode = group.SplitNodeCode;
    if (!splitCode) {
        toast.add({ severity: 'warn', summary: '無法加入網關群組', detail: `群組 ${group.GatewayGroupCode} 尚未指定分流 Gateway`, life: 3000 });
        return;
    }
    let code: string;
    if (p.kind === 'new') {
        const node = createNode(list, 'Approve', splitCode);
        list.push(node);
        code = node.NodeCode;
    } else if (p.kind === 'node') {
        const moving = findNode(p.code);
        list.filter((n) => n.PrevNodeCode === moving.NodeCode).forEach((n) => (n.PrevNodeCode = moving.PrevNodeCode));
        moving.PrevNodeCode = splitCode;
        code = moving.NodeCode;
    } else {
        return;
    }
    recalcNodeSeq(list);
    autoWaitNodes(group);
    selectedNodeCode.value = code;
}

/**
 * 為條件分歧建立擇一合流（XOR）群組：新增合流 Gateway（上一關指向條件分歧，與 AND 群組相同結構），
 * 各分支末端由 autoWaitNodes 帶入為等待節點。分支原本接到的結案不會自動搬移，由流程檢查提示移到合流之後。
 */
function createXorGroup(conditionCode: string) {
    const v = version.value!;
    const join = createNode(v.Nodes, 'Gateway', conditionCode);
    join.NodeName = '合流';
    v.Nodes.push(join);
    v.GatewayGroups.push({ GatewayGroupCode: nextGroupCode(), SplitNodeCode: conditionCode, GatewayNodeCode: join.NodeCode, JoinMode: 'XOR', WaitNodes: [] });
    const group = v.GatewayGroups[v.GatewayGroups.length - 1]!;
    recalcNodeSeq(v.Nodes);
    autoWaitNodes(group);
    toast.add({ severity: 'info', summary: '已建立擇一合流', detail: `${group.GatewayGroupCode}：${conditionCode} 條件分歧 → ${join.NodeCode} 合流；請將共同的後段關卡接在 ${join.NodeCode} 之後`, life: 4000 });
}

function deleteGatewayGroup(groupCode: string) {
    const list = version.value!.GatewayGroups;
    version.value!.GatewayGroups = list.filter((group) => group.GatewayGroupCode !== groupCode);
}

function groupIssues(group: WfDefineGatewayGroup) {
    const groupCodes = new Set([group.SplitNodeCode, group.GatewayNodeCode, ...group.WaitNodes.map((node) => node.NodeCode)]);
    return issues.value.filter((issue) => issue.message.includes(group.GatewayGroupCode) || (!!issue.nodeCode && groupCodes.has(issue.nodeCode)));
}

/** 放到節點上：新節點／被拖曳節點（連同下游）接在目標之後；或設定退回關卡 */
function onDropOnNode(p: WfDragPayload, target: string) {
    const list = version.value!.Nodes;
    if (p.kind === 'new') {
        const node = createNode(list, p.type, target);
        list.push(node);
        selectedNodeCode.value = node.NodeCode;
    } else if (p.kind === 'node') {
        findNode(p.code).PrevNodeCode = target;
        selectedNodeCode.value = p.code;
    } else {
        findNode(p.code).RejectNodeCode = target;
        selectedNodeCode.value = p.code;
        toast.add({ severity: 'info', summary: '已設定退回關卡', detail: `${p.code} 退件時返回 ${target}｜${findNode(target).NodeName}`, life: 2500 });
    }
    recalcNodeSeq(list);
}

/**
 * 放到連線「＋」：插入 from 與 to 之間；既有節點只移動自己，原下游改接回原上一關。
 * 等待端點 → 合流 Gateway 的連線不是 PrevNodeCode 關係（合流的上一關固定為分流 Gateway），
 * 插入時只接在等待端點之後，該分支新的等待端點由結構異動的 watch 重新帶入。
 */
function onDropOnEdge(p: WfDragPayload, from: string, to: string) {
    const list = version.value!.Nodes;
    const isJoinEdge = gatewayGroups.value.some((group) => group.GatewayNodeCode === to && group.WaitNodes.some((waitNode) => waitNode.NodeCode === from));
    let code: string;
    if (p.kind === 'new') {
        const node = createNode(list, p.type, from);
        list.push(node);
        code = node.NodeCode;
    } else if (p.kind === 'node') {
        const moving = findNode(p.code);
        list.filter((n) => n.PrevNodeCode === moving.NodeCode).forEach((n) => (n.PrevNodeCode = moving.PrevNodeCode));
        moving.PrevNodeCode = from;
        code = moving.NodeCode;
    } else {
        return;
    }
    if (!isJoinEdge) {
        findNode(to).PrevNodeCode = code;
        // 插在條件分歧與分支起點之間：新節點成為該分支的起點，規則目標隨之改指
        if (findNode(from).NodeType === 'Condition') replaceConditionTarget(list, to, code);
    }
    selectedNodeCode.value = code;
    recalcNodeSeq(list);
}

/** 刪除關卡：其下一關改接到被刪關卡的上一關，指向它的退回設定清空 */
function doDeleteNode(code: string) {
    const node = findNode(code);
    if (node.NodeType === 'Start') {
        toast.add({ severity: 'warn', summary: '簽核發起節點不可刪除', life: 2500 });
        return;
    }
    confirm.require({
        header: '刪除關卡',
        message: `確定刪除「${node.NodeCode}｜${node.NodeName}」？其下一關將改接至上一關。`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            const v = version.value!;
            // 刪除條件分歧的分支起點且其下只有一關時，規則目標改指向該下一關（多個下一關無法判斷，由流程檢查提示）
            const children = v.Nodes.filter((n) => n.PrevNodeCode === code);
            if (children.length === 1) replaceConditionTarget(v.Nodes, code, children[0]!.NodeCode);
            v.Nodes = v.Nodes.filter((n) => n.NodeCode !== code);
            v.Nodes.forEach((n) => {
                if (n.PrevNodeCode === code) n.PrevNodeCode = node.PrevNodeCode;
                if (n.RejectNodeCode === code) n.RejectNodeCode = null;
            });
            v.GatewayGroups = v.GatewayGroups
                .filter((group) => group.SplitNodeCode !== code && group.GatewayNodeCode !== code)
                .map((group) => ({ ...group, WaitNodes: group.WaitNodes.filter((waitNode) => waitNode.NodeCode !== code) }));
            recalcNodeSeq(v.Nodes);
            selectedNodeCode.value = null;
        }
    });
}

//#endregion

//#region 表單欄位

const fields = computed(() => (version.value?.Fields ?? []).slice().sort((a, b) => a.SortSeq - b.SortSeq));
const selectedFieldCode = ref<string | null>(null);
const selectedField = computed(() => fields.value.find((f) => f.FieldCode === selectedFieldCode.value) ?? null);
const formMode = ref<'design' | 'preview'>('design');

watch(selectedVersionNo, () => (selectedFieldCode.value = null));

/** 欄位代碼在屬性面板改名後，選取跟著新代碼 */
watch(
    () => selectedField.value,
    (f, old) => {
        if (!f && old && fields.value.includes(old)) selectedFieldCode.value = old.FieldCode;
    }
);

/** 依新順序回填 SortSeq */
function renumberFields(list: WfDefineField[]) {
    list.forEach((f, i) => (f.SortSeq = i + 1));
}

/** 放到設計區：新欄位插入 index 位置；既有欄位移到 index 位置（index 以移動前的順序計算） */
function onFieldDrop(p: WfFieldDragPayload, index: number) {
    const v = version.value!;
    const list = fields.value.slice();
    if (p.kind === 'new') {
        const f = FlowDesignDemoService.newField(0, nextFieldCode(v.Fields), FIELD_TYPES[p.type], p.type);
        v.Fields.push(f);
        list.splice(index, 0, v.Fields[v.Fields.length - 1]!);
        selectedFieldCode.value = f.FieldCode;
    } else {
        const from = list.findIndex((f) => f.FieldCode === p.code);
        if (from < 0) return;
        const [moving] = list.splice(from, 1);
        list.splice(from < index ? index - 1 : index, 0, moving!);
        selectedFieldCode.value = p.code;
    }
    renumberFields(list);
}

/** 欄位面板目前分頁（欄位屬性／關卡設定），切換欄位時維持 */
const fieldTab = ref<'props' | 'nodes'>('props');

function deleteField(code: string) {
    const v = version.value!;
    v.Fields = v.Fields.filter((x) => x.FieldCode !== code);
    // WF_tbDefineNodeField 參照此欄位（FK）的關卡設定一併移除
    v.Nodes.forEach((n) => (n.EditableFields = n.EditableFields.filter((e) => e.FieldCode !== code)));
    renumberFields(v.Fields.sort((a, b) => a.SortSeq - b.SortSeq));
    if (selectedFieldCode.value === code) selectedFieldCode.value = null;
}

//#endregion

//#region 發起權限（隸屬流程定義，不隨版本；變更立即套用於之後的發起）

const permForm = ref<{ TargetType: InitiatorTargetType; target: string | number | null }>({ TargetType: 'USER', target: null });
const targetTypeOptions = (Object.keys(TARGET_TYPES) as InitiatorTargetType[]).map((k) => ({ label: TARGET_TYPES[k], value: k }));
const permTargetOptions = computed<{ label: string; value: string | number }[]>(() => {
    switch (permForm.value.TargetType) {
        case 'USER':
            return USER_OPTIONS;
        case 'GROUP':
            return GROUP_OPTIONS;
        case 'ORG':
            return ORG_OPTIONS;
        default:
            return [];
    }
});

function addPermission() {
    const d = define.value!;
    const { TargetType, target } = permForm.value;
    if (TargetType !== 'ALL' && target === null) {
        toast.add({ severity: 'warn', summary: '請選擇授權對象', life: 2000 });
        return;
    }
    const dup = d.Permissions.some((p) => p.TargetType === TargetType && (TargetType === 'ALL' || p.User_No === target || p.UserGroup_id === target || p.Org_id === target));
    if (dup) {
        toast.add({ severity: 'warn', summary: '已有相同授權', life: 2000 });
        return;
    }
    // DEMO：正式版 Id 由資料庫 identity 產生
    const id = Date.now();
    d.Permissions.push({
        Id: id,
        TargetType,
        User_No: TargetType === 'USER' ? (target as string) : null,
        UserGroup_id: TargetType === 'GROUP' ? (target as number) : null,
        Org_id: TargetType === 'ORG' ? (target as number) : null
    });
    permForm.value.target = null;
}

function deletePermission(id: number) {
    const d = define.value!;
    d.Permissions = d.Permissions.filter((p) => p.Id !== id);
}

//#endregion
</script>

<template>
    <div v-if="loaded && (!define || !version)" class="card text-center py-12">
        <i class="pi pi-exclamation-circle text-4xl! text-muted-color mb-4 block"></i>
        <div class="mb-4">找不到指定的簽核流程{{ define ? '版本' : '' }}</div>
        <Button v-if="define" label="回版本清單" icon="pi pi-arrow-left" @click="backToVersions" />
        <Button v-else label="回簽核流程清單" icon="pi pi-arrow-left" @click="backToList" />
    </div>

    <div v-else-if="define && version" class="card">
        <!-- 標題與版本操作 -->
        <div class="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div class="flex items-start gap-2 min-w-0">
                <Button v-tooltip.bottom="'回版本清單'" icon="pi pi-arrow-left" text rounded @click="backToVersions" />
                <div class="min-w-0">
                    <div class="font-semibold text-2xl">{{ version.ProcessName }}</div>
                    <div class="text-muted-color text-sm mt-1"><span class="font-mono">{{ define.DefineId }}</span>｜版本 {{ version.VersionNo }}</div>
                </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <Tag :value="versionStatus(version).text" :severity="versionStatus(version).severity" />
                <Button v-if="!version.Published_dt" label="發行" icon="pi pi-send" size="small" @click="doPublish" />
                <Button v-if="!version.Published_dt && define.Versions.length > 1" label="刪除草稿" icon="pi pi-trash" size="small" severity="danger" outlined @click="doDeleteDraft" />
                <Button v-if="version.Published_dt && define.VersionNo !== version.VersionNo" label="設為使用中" icon="pi pi-sync" size="small" outlined @click="doSwitchVersion" />
                <Button
                    v-if="version.Published_dt"
                    v-tooltip.bottom="hasDraft ? '已有草稿版本，請先發行或刪除' : '複製此版本為新的草稿版本'"
                    label="建立新版本"
                    icon="pi pi-copy"
                    size="small"
                    outlined
                    :disabled="hasDraft"
                    @click="doCreateVersion"
                />
            </div>
        </div>

        <Message v-if="isReadonly" severity="info" class="mb-4">
            <i class="pi pi-lock mr-2"></i>此版本已於 {{ version.Published_dt }} 由 {{ userLabel(version.Published_user) }} 發行，內容不可修改；如需調整請「建立新版本」。
        </Message>

        <Tabs v-model:value="activeTab">
            <TabList>
                <Tab value="nodes"><i class="pi pi-sitemap mr-2"></i>關卡設計 <Badge v-if="issues.length" :value="issues.length" :severity="issues.some((i) => i.severity === 'error') ? 'danger' : 'warn'" class="ml-1" /></Tab>
                <Tab value="fields"><i class="pi pi-list mr-2"></i>表單欄位</Tab>
                <Tab value="info"><i class="pi pi-info-circle mr-2"></i>基本資料</Tab>
                <Tab value="perm"><i class="pi pi-key mr-2"></i>發起權限</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <!-- 關卡設計：元件盤｜流程圖｜屬性面板 -->
                <TabPanel value="nodes">
                    <div class="grid grid-cols-12 gap-4">
                        <!-- 大螢幕時左右兩欄固定於視窗內（頂端讓出 4rem topbar），內容過長時欄內自行捲動 -->
                        <div class="col-span-12 lg:col-span-2 wf-side-sticky">
                            <WfNodePalette :readonly="isReadonly" @delete="doDeleteNode" />
                        </div>

                        <div class="col-span-12 lg:col-span-7 min-w-0">
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-color">
                                    <span><span class="inline-block w-6 border-t-2 border-surface-400 align-middle mr-1"></span>下一關</span>
                                    <span><span class="inline-block w-6 border-t-2 border-dashed border-surface-400 align-middle mr-1"></span>合流</span>
                                    <span><span class="inline-block w-6 border-t-2 border-dotted border-surface-400 align-middle mr-1"></span>知會（不等待）</span>
                                    <span><span class="inline-block w-6 border-t-2 border-dashed border-red-400 align-middle mr-1"></span>退回</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <ToggleSwitch v-model="showReject" inputId="wf-show-reject" />
                                    <label for="wf-show-reject" class="text-sm">顯示退回路徑</label>
                                </div>
                            </div>
                            <WfFlowDiagram
                                :nodes="nodes"
                                :gatewayGroups="gatewayGroups"
                                :fields="version.Fields"
                                :selectedCode="selectedNodeCode"
                                :showReject="showReject"
                                :issueCodes="issueCodes"
                                :readonly="isReadonly"
                                @select="(c) => (selectedNodeCode = c)"
                                @dropOnNode="onDropOnNode"
                                @dropOnEdge="onDropOnEdge"
                                @dropIntoGateway="onDropIntoGateway"
                            />

                            <!-- 可完成性與設定檢查 -->
                            <div class="mt-4">
                                <Message v-if="issues.length === 0" severity="success" size="small"><i class="pi pi-check-circle mr-2"></i>流程檢查通過：所有關卡皆可抵達結案，簽核人設定完整。</Message>
                                <Panel v-else :header="`流程檢查（${issues.length} 項，僅供設計參考，不阻擋發行）`" toggleable>
                                    <ul class="list-none p-0 m-0 flex flex-col gap-2">
                                        <li v-for="(i, idx) in issues" :key="idx" class="flex items-start gap-2">
                                            <i :class="i.severity === 'error' ? 'pi pi-times-circle text-red-500' : 'pi pi-exclamation-triangle text-orange-500'" class="mt-0.5"></i>
                                            <span>{{ i.message }}</span>
                                            <Button v-if="i.nodeCode" label="定位" link size="small" class="p-0! ml-auto" @click="selectedNodeCode = i.nodeCode" />
                                        </li>
                                    </ul>
                                </Panel>
                            </div>
                        </div>

                        <div class="col-span-12 lg:col-span-3 wf-side-sticky">
                            <WfNodeProperties v-if="selectedNode" :key="selectedNode.NodeCode" :node="selectedNode" :nodes="nodes" :gatewayGroups="gatewayGroups" :fields="version.Fields" :readonly="isReadonly" @relink="recalcNodeSeq(version.Nodes)" @delete="doDeleteNode" />
                            <div v-else class="text-muted-color text-sm flex flex-col gap-3">
                                <div class="font-semibold text-surface-900 dark:text-surface-0 text-base">操作說明</div>
                                <div><i class="pi pi-arrow-right mr-2 text-primary"></i>從左側拖曳節點到關卡上：接在該關卡之後（已有下一關則成為平行分支）</div>
                                <div><i class="pi pi-plus-circle mr-2 text-primary"></i>拖到連線上的「＋」：插入兩關之間</div>
                                <div><i class="pi pi-share-alt mr-2 text-primary"></i>將審核拖到網關或網關群組框內：加入群組成為平行分支；單一網關會自動拆成分流與合流</div>
                                <div><i class="pi pi-arrows-alt mr-2 text-primary"></i>拖曳流程圖上的關卡可調整位置；拖到左下刪除區即刪除</div>
                                <div><i class="pi pi-reply mr-2 text-red-500"></i>拖曳審核右側的紅色把手到另一關卡，設定退回路徑</div>
                                <div><i class="pi pi-pencil mr-2 text-primary"></i>點選關卡後在此編輯名稱、過關規則、簽核人與逾時設定</div>
                                <div><i class="pi pi-share-alt mr-2 text-primary"></i>點選分流／合流網關或網關群組框，設定合流等待節點</div>
                                <div><i class="pi pi-directions mr-2 text-purple-600"></i>點選條件分歧可建立擇一合流：各分支完成後收攏到同一個合流 Gateway，再共用後段關卡</div>
                            </div>

                            <!-- 條件分歧尚未建立擇一合流 -->
                            <section v-if="canCreateXor" class="mt-4 rounded-lg border border-purple-200 dark:border-purple-800 p-3">
                                <div class="font-semibold"><i class="pi pi-directions mr-2 text-purple-600"></i>擇一合流（XOR）</div>
                                <div class="text-xs text-muted-color mt-1 mb-3">建立後，條件分歧選取的分支完成即於合流 Gateway 收攏，未選取的分支已跳過、不列入判斷；共同的後段關卡接在合流之後，不必在每條分支重複設定。</div>
                                <Button v-if="!isReadonly" label="建立擇一合流" icon="pi pi-plus" size="small" outlined @click="createXorGroup(selectedNode!.NodeCode)" />
                            </section>

                            <!-- 分流／合流群組（選取分流或合流節點時才顯示） -->
                            <section v-if="selectedGroups.length" class="mt-4 rounded-lg border border-surface-200 dark:border-surface-700 p-3">
                                <div class="mb-3">
                                    <div class="font-semibold"><i class="pi pi-share-alt mr-2 text-primary"></i>分流／合流群組</div>
                                    <div class="text-xs text-muted-color mt-1">指定分流 X、合流 Gateway Y，以及 Y 必須等待完成的各分支末端（例如 A2、B、C2）。擇一合流（XOR）的 X 為條件分歧，等待節點須涵蓋每條條件分支。</div>
                                </div>

                                <div class="flex flex-col gap-3">
                                    <div v-for="group in selectedGroups" :key="group.GatewayGroupCode" class="rounded-lg bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 p-3">
                                        <div class="flex items-center justify-between gap-2 mb-3">
                                            <div class="flex items-center gap-2">
                                                <Tag :value="group.GatewayGroupCode" severity="info" />
                                                <span class="text-sm font-medium">{{ JOIN_MODES[group.JoinMode].label }}</span>
                                            </div>
                                            <Button v-if="!isReadonly" v-tooltip.bottom="'刪除 Gateway 群組'" icon="pi pi-trash" severity="danger" text rounded size="small" @click="deleteGatewayGroup(group.GatewayGroupCode)" />
                                        </div>

                                        <div class="flex flex-col gap-3">
                                            <div class="flex flex-col gap-1">
                                                <label class="text-xs font-medium">{{ JOIN_MODES[group.JoinMode].splitLabel }}</label>
                                                <Select
                                                    :modelValue="group.SplitNodeCode"
                                                    :options="gatewayOptions(group, 'split')"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    placeholder="選擇分流節點"
                                                    :disabled="isReadonly"
                                                    @update:modelValue="setSplitGateway(group, $event)"
                                                />
                                            </div>
                                            <div class="flex flex-col gap-1">
                                                <label class="text-xs font-medium">合流 Gateway（Y）</label>
                                                <Select
                                                    :modelValue="group.GatewayNodeCode"
                                                    :options="gatewayOptions(group, 'join')"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    placeholder="選擇合流節點"
                                                    :disabled="isReadonly"
                                                    @update:modelValue="setJoinGateway(group, $event)"
                                                />
                                            </div>
                                            <div class="flex flex-col gap-1">
                                                <div class="flex items-center justify-between">
                                                    <label class="text-xs font-medium">合流等待節點（各分支完成端點）</label>
                                                    <Button v-if="!isReadonly" label="依分支帶入" icon="pi pi-sync" size="small" text class="py-0!" @click="autoWaitNodes(group)" />
                                                </div>
                                                <MultiSelect
                                                    :modelValue="group.WaitNodes.map((waitNode) => waitNode.NodeCode)"
                                                    :options="gatewayWaitNodeOptions(group)"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    display="chip"
                                                    filter
                                                    placeholder="選擇所有需要完成的分支末端節點"
                                                    :disabled="isReadonly"
                                                    @update:modelValue="setGatewayWaitNodes(group, $event)"
                                                />
                                                <small class="text-muted-color">{{
                                                    group.JoinMode === 'XOR' ? '每條條件分支都須列出完成端點；執行時只等待被選取的分支，未選取分支的等待節點已跳過。' : '引擎只依此清單判斷是否放行 Y；不要選分支起點或 Y 之後的節點。'
                                                }}</small>
                                            </div>
                                        </div>

                                        <Message v-if="groupIssues(group).length" severity="error" size="small" :closable="false" class="mt-3">
                                            <ul class="m-0 pl-4">
                                                <li v-for="(issue, index) in groupIssues(group)" :key="`${group.GatewayGroupCode}-${index}`">{{ issue.message }}</li>
                                            </ul>
                                        </Message>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                </TabPanel>

                <!-- 表單欄位 -->
                <TabPanel value="fields">
                    <div class="grid grid-cols-12 gap-4">
                        <div class="col-span-12 lg:col-span-2">
                            <WfFieldPalette :readonly="isReadonly || formMode === 'preview'" @delete="deleteField" />
                        </div>

                        <div class="col-span-12 lg:col-span-7 min-w-0">
                            <div class="flex items-center justify-between gap-2 mb-2">
                                <span class="font-semibold">{{ formMode === 'design' ? '表單設計' : '表單預覽' }}<span class="text-muted-color text-sm font-normal ml-2">共 {{ fields.length }} 個欄位，隨流程版本保存</span></span>
                                <SelectButton
                                    v-model="formMode"
                                    :options="[
                                        { label: '設計', value: 'design' },
                                        { label: '預覽', value: 'preview' }
                                    ]"
                                    optionLabel="label"
                                    optionValue="value"
                                    :allowEmpty="false"
                                    size="small"
                                />
                            </div>
                            <WfFormCanvas
                                v-if="formMode === 'design'"
                                :fields="fields"
                                :selectedCode="selectedFieldCode"
                                :nodes="nodes"
                                :readonly="isReadonly"
                                @select="(c) => (selectedFieldCode = c)"
                                @drop="onFieldDrop"
                            />
                            <div v-else class="border border-surface-200 dark:border-surface-700 rounded-border p-4 min-h-[32rem]">
                                <WfFormPreview :fields="fields" />
                            </div>
                        </div>

                        <div class="col-span-12 lg:col-span-3">
                            <WfFieldProperties v-if="selectedField" :key="selectedField.FieldCode" :field="selectedField" :fields="version.Fields" :nodes="nodes" :gatewayGroups="gatewayGroups" :readonly="isReadonly" v-model:tab="fieldTab" @delete="deleteField" />
                            <div v-else class="text-muted-color text-sm flex flex-col gap-3">
                                <div class="font-semibold text-surface-900 dark:text-surface-0 text-base">操作說明</div>
                                <div><i class="pi pi-arrow-right mr-2 text-primary"></i>從左側拖曳欄位元件到設計區：放在欄位左／右半邊插入其前／後，放到最後的放置區加到表單最後</div>
                                <div><i class="pi pi-arrows-alt mr-2 text-primary"></i>拖曳設計區的欄位可調整順序；拖到左下刪除區即刪除</div>
                                <div><i class="pi pi-pencil mr-2 text-primary"></i>點選欄位後在此編輯名稱、代碼、元件類型、寬度與輸入設定</div>
                                <div><i class="pi pi-user-edit mr-2 text-primary"></i>「關卡設定」指定哪些審核關卡可修改該欄位、是否本關必填；設計區以 <i class="pi pi-user-edit text-xs!"></i> 標示有關卡可編輯的欄位</div>
                                <div><i class="pi pi-desktop mr-2 text-primary"></i>切換桌面／平板／手機檢視各裝置的欄位寬度；切換「預覽」實際填寫表單</div>
                            </div>
                        </div>
                    </div>
                </TabPanel>

                <!-- 基本資料 -->
                <TabPanel value="info">
                    <div class="grid grid-cols-12 gap-4">
                        <div class="col-span-12 md:col-span-6 flex flex-col gap-2">
                            <label class="font-medium">流程名稱 <span class="text-red-500">*</span></label>
                            <InputText v-model="version.ProcessName" maxlength="100" :disabled="isReadonly" :invalid="!version.ProcessName.trim()" />
                        </div>
                        <div class="col-span-12 md:col-span-6 flex flex-col gap-2">
                            <label class="font-medium">流程定義代碼</label>
                            <InputText :modelValue="define.DefineId" disabled />
                        </div>
                        <div class="col-span-12 flex flex-col gap-2">
                            <label class="font-medium">流程說明</label>
                            <Textarea v-model="version.ProcessDesc" maxlength="500" rows="3" autoResize :disabled="isReadonly" />
                        </div>
                    </div>
                    <Divider />
                    <div class="grid grid-cols-12 gap-4 text-sm">
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">樣板類型碼</div><div class="font-mono">{{ define.DocType }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">歸屬組織</div><div>{{ orgLabel(define.OrgCode) }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">日期序列碼</div><div class="font-mono">{{ define.PeriodKey }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">流水號</div><div class="font-mono">{{ define.Seq }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">使用中版本</div><div>{{ define.VersionNo ?? '尚未發行' }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">本版本建立</div><div>{{ version.insert_dt }}｜{{ userLabel(version.insert_user) }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">本版本發行</div><div>{{ version.Published_dt ? `${version.Published_dt}｜${userLabel(version.Published_user)}` : '-' }}</div></div>
                        <div class="col-span-6 md:col-span-3"><div class="text-muted-color">版本數</div><div>{{ define.Versions.length }}</div></div>
                    </div>
                </TabPanel>

                <!-- 發起權限 -->
                <TabPanel value="perm">
                    <Message severity="secondary" size="small" class="mb-4">
                        <i class="pi pi-info-circle mr-2"></i>發起權限即流程的使用範圍，與歸屬組織分開設定（歸屬組織不會自動取得發起權限）；隸屬流程定義、不隨版本，變更後立即套用於之後的發起。多筆規則符合任一即可發起；沒有任何規則時一律拒絕。組織授權包含其下層組織。
                    </Message>
                    <div class="flex flex-wrap items-end gap-2 mb-4">
                        <div class="flex flex-col gap-2">
                            <label class="font-medium text-sm">授權對象類型</label>
                            <Select v-model="permForm.TargetType" :options="targetTypeOptions" optionLabel="label" optionValue="value" class="w-48" @change="permForm.target = null" />
                        </div>
                        <div v-if="permForm.TargetType !== 'ALL'" class="flex flex-col gap-2">
                            <label class="font-medium text-sm">授權對象</label>
                            <Select v-model="permForm.target" :options="permTargetOptions" optionLabel="label" optionValue="value" filter placeholder="請選擇" class="w-64" />
                        </div>
                        <Button label="加入" icon="pi pi-plus" @click="addPermission" />
                    </div>
                    <DataTable :value="define.Permissions" dataKey="Id" size="small">
                        <template #empty>
                            <div class="text-center text-orange-500 py-4"><i class="pi pi-exclamation-triangle mr-2"></i>尚未設定發起權限，目前沒有任何人可以發起此流程</div>
                        </template>
                        <Column header="類型" style="width: 12rem">
                            <template #body="{ data }"><Tag :value="TARGET_TYPES[data.TargetType as InitiatorTargetType]" severity="secondary" /></template>
                        </Column>
                        <Column header="對象">
                            <template #body="{ data }">{{ permissionText(data) }}</template>
                        </Column>
                        <Column style="width: 4rem">
                            <template #body="{ data }">
                                <Button icon="pi pi-trash" severity="danger" text rounded size="small" @click="deletePermission(data.Id)" />
                            </template>
                        </Column>
                    </DataTable>
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <ConfirmDialog />
</template>

<style scoped>
/* 關卡設計左右兩欄：桌面寬度（lg）固定於視窗可視範圍，整頁捲動時不被捲出畫面 */
@media (min-width: 1024px) {
    .wf-side-sticky {
        position: sticky;
        top: 5rem; /* topbar 4rem + 1rem 間距 */
        align-self: start; /* grid 預設 stretch 會撐滿列高，sticky 便無作用 */
        max-height: calc(100vh - 6rem);
        overflow-y: auto;
        overscroll-behavior: contain;
        padding-right: 0.25rem;
    }
}
</style>

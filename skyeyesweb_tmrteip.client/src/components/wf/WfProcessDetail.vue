<script setup lang="ts">
// 流程實例詳細對話框（畫面中央 Dialog）：申請內容（WF_ttProcess＋WF_ttProcessFormValue）、簽核進度（WF_ttProcessNode＋最新一輪
// WF_ttProcessNodeAssignee）、簽核歷程（WF_ttProcessSign），以及依目前身分可執行的動作：
//   簽核人／代理人 ─ 同意、退件（退回目標依 RejectNodeCode 解析）；僅 Approve 關卡另可轉簽（僅單人關卡）、
//                    前加簽（條件分歧分支起點除外）、會辦（視同同意）、並行加簽；轉簽／前加簽／會辦節點只能同意或退件
//   發起人       ─ 編輯草稿、退件後修改重送（交由 WfApplyEditor）、撤回簽核中流程
//   表單內容     ─ 以設計的元件（WF_tbDefineField）呈現；簽核人僅能修改本關卡 WF_ttProcessNodeField 授權的欄位，
//                  修改隨「同意」或「會辦」一併送出（其他動作不送出修改），本關卡必填欄位須有值
//   知會         ─ 簽核人於同意／退件／轉簽／前加簽／會辦時可手動指定知會對象（WF_ttProcessSignNotify），隨簽核動作一併送出；
//                  並行加簽不可附帶知會。知會不影響簽核關卡；簽核歷程列出各知會對象的確認狀態，被知會人本人可於此確認並留言（不經代理）
//   知會關卡     ─ Notify 關卡到達時系統寫入 NOTIFY 事件並知會其對象（不擋流程）；被知會人開啟時於「待確認知會」區塊確認，
//                  簽核進度列出最近一次知會的確認狀態，簽核歷程一律顯示 NOTIFY 事件
import WfProcessForm from '@/components/wf/WfProcessForm.vue';
import { APPROVE_MODES, USER_OPTIONS, type ApproveMode } from '@/pages/WF/wfDemoService';
import {
    NODE_STATUS,
    PROCESS_STATUS,
    SIGN_STATUS,
    WfRuleError,
    WfRuntimeDemoService,
    demoUser,
    evaluateNodeEdits,
    isHumanNode,
    nodeTypeIcon,
    nodeTypeLabel,
    orgName,
    toEditValues,
    userName,
    type FormEditValues,
    type WfProcessNode,
    type WfProcessSign,
    type WfProcessSignNotify,
    type WfTodo
} from '@/pages/WF/wfRuntimeDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ processId: string | null }>();
const visible = defineModel<boolean>('visible', { default: false });
const emit = defineEmits<{ (e: 'changed', id: string): void; (e: 'edit', id: string): void }>();

const toast = useToast();
const confirm = useConfirm();

const p = computed(() => (props.processId ? WfRuntimeDemoService.getProcess(props.processId) : undefined));
const user = computed(() => WfRuntimeDemoService.currentUser);
const version = computed(() => (p.value ? WfRuntimeDemoService.versionOf(p.value) : undefined));
const fields = computed(() => (p.value ? WfRuntimeDemoService.fieldsOf(p.value) : []));
const isInitiator = computed(() => p.value?.InitiatorUser_No === user.value);

//#region 簽核動作

const todos = computed<WfTodo[]>(() => (p.value ? WfRuntimeDemoService.todosIn(p.value, user.value) : []));
const signTodos = computed(() => todos.value.filter((t) => !t.isReturned));
const returnedTodo = computed(() => todos.value.find((t) => t.isReturned));
const seatKey = ref('');
const todo = computed(() => signTodos.value.find((t) => key(t) === seatKey.value) ?? signTodos.value[0]);
const comment = ref('');
/** 延伸動作：轉簽／前加簽／會辦／並行加簽（none＝一般同意、退件） */
type ExtMode = 'none' | 'transfer' | 'preAdd' | 'coordinate' | 'parallel';
const extMode = ref<ExtMode>('none');
const transferTo = ref<string | null>(null);
const extTargets = ref<string[]>([]);
const extApproveMode = ref<ApproveMode>('AndSign');
const actionError = ref('');
/** 是否知會：預設不勾選、隱藏知會對象；取消勾選時清空已加入的對象 */
const notifyEnabled = ref(false);
/** 知會對象（WF_ttProcessSignNotify.NotifyUser_No）：隨本次簽核動作一併送出，不影響簽核關卡 */
const notifyUsers = ref<string[]>([]);
/** 待加入的知會對象（比照行事曆自訂群組「選擇人員＋加入」） */
const newNotify = ref<string | null>(null);
/** 知會確認中的列與留言；需宣告在下方 immediate watch 之前 */
const confirmKey = ref('');
const confirmComment = ref('');
const confirmError = ref('');
/** 「待確認知會」區塊各列的留言與錯誤 */
const panelComments = ref<Record<string, string>>({});
const panelError = ref('');
/** 簽核歷程是否顯示系統事件（PENDING／SKIP／系統 WITHDRAW）；需宣告在下方 immediate watch 之前 */
const showSystem = ref(false);
/** 表單編輯值（簽核人修改本關卡可編輯欄位）與欄位錯誤；需宣告在下方 immediate watch 之前 */
const formValues = ref<FormEditValues>({});
const formErrors = ref<Record<string, string>>({});

function resetForm() {
    formValues.value = p.value ? toEditValues(fields.value, p.value.FormValues) : {};
    formErrors.value = {};
}

function key(t: WfTodo) {
    return `${t.node.NodeCode}|${t.seat}`;
}

watch(
    () => [visible.value, props.processId, user.value],
    () => {
        seatKey.value = signTodos.value[0] ? key(signTodos.value[0]) : '';
        comment.value = '';
        resetNotify();
        resetExt();
        actionError.value = '';
        showSystem.value = false;
        confirmKey.value = '';
        panelComments.value = {};
        panelError.value = '';
        resetForm();
    },
    { immediate: true }
);

/** 本關卡可編輯欄位（WF_ttProcessNodeField）；非簽核人或無待簽時為空，表單全部停用 */
const editable = computed(() => (p.value && todo.value ? WfRuntimeDemoService.editableFields(p.value, todo.value.node.NodeCode) : []));
const editableCodes = computed(() => editable.value.map((e) => e.FieldCode));
const requiredCodes = computed(() => editable.value.filter((e) => e.IsRequired).map((e) => e.FieldCode));
/** 目前修改的欄位與錯誤（即時計算，供提示與送出前檢查） */
const formCheck = computed(() => (p.value && todo.value ? evaluateNodeEdits(fields.value, p.value.FormValues, editable.value, formValues.value) : null));
const formDirty = computed(() => !!formCheck.value?.changed.length);

// 切換席位（不同關卡的可編輯欄位不同）時還原表單
watch(seatKey, resetForm);

/** 同意／會辦前檢查表單；有錯誤時標示欄位並回傳 null，否則回傳要送出的修改 */
function collectEdits(): FormEditValues | null {
    const c = formCheck.value;
    if (!c) return {};
    formErrors.value = c.errors;
    if (Object.keys(c.errors).length) {
        actionError.value = `表單內容有誤：${Object.values(c.errors).join('、')}`;
        return null;
    }
    return Object.fromEntries(c.changed.map((code) => [code, formValues.value[code]]));
}


const rejectTarget = computed(() => (p.value && todo.value ? WfRuntimeDemoService.rejectTarget(p.value, todo.value.node.NodeCode) : undefined));
const canExtend = computed(() => !!p.value && !!todo.value && WfRuntimeDemoService.canExtend(p.value, todo.value.node.NodeCode));
const canTransfer = computed(() => !!p.value && !!todo.value && WfRuntimeDemoService.canTransfer(p.value, todo.value.node.NodeCode));
const canPreAdd = computed(() => !!p.value && !!todo.value && WfRuntimeDemoService.canPreAdd(p.value, todo.value.node.NodeCode));
const transferOptions = computed(() => USER_OPTIONS.filter((o) => o.value !== todo.value?.seat && o.value !== user.value));
/** 並行加簽排除本輪既有席位；前加簽／會辦排除本人與席位本身 */
const extOptions = computed(() => {
    if (!p.value || !todo.value) return [];
    const seats = new Set(WfRuntimeDemoService.nodeSeats(p.value, todo.value.node.NodeCode).map((x) => x.user));
    return USER_OPTIONS.filter((o) => (extMode.value === 'parallel' ? !seats.has(o.value) : o.value !== todo.value?.seat && o.value !== user.value));
});
/** 知會候選人：排除目前操作者本人與已加入者 */
const notifyCandidates = computed(() => USER_OPTIONS.filter((o) => o.value !== user.value && !notifyUsers.value.includes(o.value)));
/** 已加入的知會對象（表格顯示用） */
const notifyRows = computed(() => notifyUsers.value.map((no) => ({ User_No: no, Name: userName(no), Title: demoUser(no)?.Title ?? '' })));
/** 並行加簽不是簽核決定，不可附帶知會（可附帶：同意／退件／轉簽／前加簽／會辦） */
const canNotify = computed(() => extMode.value !== 'parallel');

function resetNotify() {
    notifyEnabled.value = false;
    notifyUsers.value = [];
    newNotify.value = null;
}

function addNotify() {
    if (newNotify.value && !notifyUsers.value.includes(newNotify.value)) notifyUsers.value.push(newNotify.value);
    newNotify.value = null;
}

function removeNotify(no: string) {
    notifyUsers.value = notifyUsers.value.filter((x) => x !== no);
}

watch(notifyEnabled, (v) => {
    if (!v) {
        notifyUsers.value = [];
        newNotify.value = null;
    }
});

/** 本次要送出的知會對象；已勾選知會卻未加入任何人時回傳 null 並提示 */
function collectNotify(): string[] | null {
    if (!notifyEnabled.value || !canNotify.value) return [];
    if (!notifyUsers.value.length) {
        actionError.value = '已勾選知會，請加入至少一位知會對象，或取消勾選知會';
        return null;
    }
    return [...notifyUsers.value];
}
const approveModeOptions = (['AndSign', 'OrSign'] as ApproveMode[]).map((m) => ({ label: APPROVE_MODES[m], value: m }));
/** 動態節點類型說明（限制只能同意或退件） */
const restrictedLabel = computed(() => ({ TRANSFER: '轉簽關卡', PRE_ADD: '前加簽關卡', COORDINATE: '會辦關卡' })[todo.value?.node.NodeType as string] ?? null);

const EXT_INFO: Record<Exclude<ExtMode, 'none'>, { label: string; icon: string; desc: string }> = {
    transfer: { label: '轉簽', icon: 'pi pi-arrow-right-arrow-left', desc: '本關卡改為知會，由轉簽對象簽核；轉簽對象只能同意或退件。' },
    preAdd: { label: '前加簽', icon: 'pi pi-user-plus', desc: '在本關卡前插入加簽關卡並退回該關卡；加簽完成後，本關卡全部簽核人以新一輪重新簽核。加簽對象只能同意或退件。' },
    coordinate: { label: '會辦', icon: 'pi pi-users', desc: '視同您同意本關卡，並在本關卡後插入會辦關卡（本關卡完成後才輪到會辦）。會辦對象只能同意或退件。' },
    parallel: { label: '並行加簽', icon: 'pi pi-plus-circle', desc: '在本關卡新增簽核人，本關卡改為會簽（全員同意）；您的待簽保留，仍須同意或退件。' }
};

/** 同意按鈕說明：依過關規則與本輪尚未回應的人數 */
const approveTip = computed(() => {
    const t = todo.value;
    if (!p.value || !t) return '';
    const rest = WfRuntimeDemoService.nodeSeats(p.value, t.node.NodeCode).filter((x) => x.last?.SignStatus === 'PENDING' && x.user !== t.seat).length;
    const mode = t.node.ApproveMode ?? 'Single';
    if (mode === 'AndSign') return rest ? `同意本關卡；會簽須全部簽核人同意才通過（另有 ${rest} 人未簽）` : '同意本關卡；您是最後一位，同意後流程推進至下一關';
    if (mode === 'OrSign') return '同意本關卡；或簽一人同意即通過，其他簽核人的待簽由系統結束';
    return '同意本關卡，流程推進至下一關';
});

const rejectTip = computed(() => `退件須填寫意見；流程退回「${rejectTarget.value?.NodeName ?? '簽核發起'}」重新處理，其間的關卡須重新簽核`);

function resetExt() {
    extMode.value = 'none';
    transferTo.value = null;
    extTargets.value = [];
    extApproveMode.value = 'AndSign';
}

function run(fn: () => void, summary: string, severity: 'success' | 'info' | 'warn' = 'success', notified = 0) {
    try {
        actionError.value = '';
        fn();
        toast.add({ severity, summary: notified ? `${summary}，已知會 ${notified} 人` : summary, detail: `${p.value?.Subject}（${p.value?.Id}）`, life: 3000 });
        emit('changed', props.processId!);
        if (!todos.value.length) visible.value = false;
        comment.value = '';
        resetNotify();
        resetExt();
        resetForm();
    } catch (e) {
        actionError.value = e instanceof WfRuleError ? e.message : String(e);
    }
}

function doApprove() {
    const t = todo.value!;
    const edits = collectEdits();
    if (!edits) return;
    const notify = collectNotify();
    if (!notify) return;
    run(() => WfRuntimeDemoService.approve(t.process.Id, t.node.NodeCode, t.seat, user.value, comment.value.trim() || null, notify, edits), '已同意', 'success', notify.length);
}

function doReject() {
    const t = todo.value!;
    if (!comment.value.trim()) {
        actionError.value = '退件請填寫意見，說明退件原因';
        return;
    }
    const notify = collectNotify();
    if (!notify) return;
    confirm.require({
        header: '確認退件',
        message: `退件後流程將退回「${rejectTarget.value?.NodeName}」重新處理，確定退件？`,
        icon: 'pi pi-replay',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '退件', severity: 'danger' },
        accept: () => {
            run(() => WfRuntimeDemoService.reject(t.process.Id, t.node.NodeCode, t.seat, user.value, comment.value.trim(), notify), '已退件', 'warn', notify.length);
        }
    });
}

function doExt() {
    const t = todo.value!;
    const note = comment.value.trim() || null;
    const notify = collectNotify();
    if (!notify) return;
    if (extMode.value === 'transfer') {
        if (!transferTo.value) return void (actionError.value = '請選擇轉簽對象');
        const to = transferTo.value;
        return run(() => WfRuntimeDemoService.transfer(t.process.Id, t.node.NodeCode, t.seat, user.value, to, note, notify), `已轉簽給 ${userName(to)}`, 'info', notify.length);
    }
    const targets = [...extTargets.value];
    if (!targets.length) return void (actionError.value = `請選擇${EXT_INFO[extMode.value as Exclude<ExtMode, 'none'>].label}對象`);
    const names = targets.map(userName).join('、');
    if (extMode.value === 'preAdd') return run(() => WfRuntimeDemoService.preAdd(t.process.Id, t.node.NodeCode, t.seat, user.value, targets, extApproveMode.value, note, notify), `已前加簽：${names}`, 'info', notify.length);
    if (extMode.value === 'coordinate') {
        const edits = collectEdits();
        if (!edits) return;
        return run(() => WfRuntimeDemoService.coordinate(t.process.Id, t.node.NodeCode, t.seat, user.value, targets, extApproveMode.value, note, notify, edits), `已送會辦：${names}`, 'info', notify.length);
    }
    run(() => WfRuntimeDemoService.parallelAdd(t.process.Id, t.node.NodeCode, t.seat, user.value, targets, note), `已並行加簽：${names}`, 'info');
}

function doWithdraw() {
    confirm.require({
        header: '撤回流程',
        message: `確定撤回「${p.value?.Subject}」？撤回後流程結束，所有待簽關卡一併終止。`,
        icon: 'pi pi-ban',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '撤回', severity: 'danger' },
        accept: () => run(() => WfRuntimeDemoService.withdraw(props.processId!, user.value, null), '已撤回流程', 'info')
    });
}

//#endregion

//#region 知會確認（被知會人本人，不經代理）

function notifyKey(n: WfProcessSignNotify) {
    return `${n.NodeCode}|${n.RoundId}|${n.SignSeq}|${n.NotifyUser_No}`;
}

function startConfirm(n: WfProcessSignNotify) {
    confirmKey.value = notifyKey(n);
    confirmComment.value = '';
    confirmError.value = '';
}

/** 知會內容摘要（NotifyContent 快照） */
function notifyText(n: WfProcessSignNotify): string {
    const c = n.NotifyContent;
    const head = c.SignStatus === 'NOTIFY' ? (c.SignComment ? `退回知會「${c.NodeName}」：${c.SignComment}` : `流程到達知會關卡「${c.NodeName}」`) : `${c.ActorName} 於「${c.NodeName}」${c.SignStatusText}${c.RejectToNodeName ? `，退回「${c.RejectToNodeName}」` : ''}`;
    return `${head}；處置後流程${c.ProcessStatusText}${c.CurrentNodeNames.length ? `，待處理：${c.CurrentNodeNames.join('、')}` : ''}`;
}

/** 目前使用者在本流程尚未確認的知會（本人，不含代理） */
const myNotifies = computed(() => (p.value ? WfRuntimeDemoService.pendingNotifies(user.value).filter((x) => x.process.Id === p.value!.Id) : []));

function confirmFromPanel(n: WfProcessSignNotify) {
    panelError.value = '';
    try {
        WfRuntimeDemoService.confirmNotify(props.processId!, n, user.value, panelComments.value[notifyKey(n)] ?? null);
        toast.add({ severity: 'success', summary: '已確認知會', detail: `${p.value?.Subject}（${p.value?.Id}）`, life: 3000 });
        emit('changed', props.processId!);
    } catch (e) {
        panelError.value = e instanceof WfRuleError ? e.message : String(e);
    }
}

function doConfirm(n: WfProcessSignNotify) {
    try {
        WfRuntimeDemoService.confirmNotify(props.processId!, n, user.value, confirmComment.value);
        toast.add({ severity: 'success', summary: '已確認知會', detail: `${p.value?.Subject}（${p.value?.Id}）`, life: 3000 });
        confirmKey.value = '';
    } catch (e) {
        confirmError.value = e instanceof WfRuleError ? e.message : String(e);
    }
}

//#endregion

//#region 簽核進度

interface ProgressRow {
    node: WfProcessNode;
    seats: { user: string; label: string; severity: string; actor: string | null }[];
    planned: string[];
    /** 知會關卡最近一次 NOTIFY 的知會列 */
    notified: WfProcessSignNotify[];
}

function seatState(s: WfProcessSign | undefined): { label: string; severity: string } {
    if (!s || s.SignStatus === 'PENDING') return { label: '待簽', severity: 'warn' };
    return { label: SIGN_STATUS[s.SignStatus].label, severity: { APPROVE: 'success', COORDINATE: 'success', SUBMIT: 'info', REJECT: 'danger', TRANSFER: 'contrast', ADD_SIGN: 'info', PARALLEL_ADD: 'info' }[s.SignStatus as string] ?? 'secondary' };
}

const progress = computed<ProgressRow[]>(() => {
    const proc = p.value;
    if (!proc) return [];
    return proc.Nodes.filter((n) => n.NodeType !== 'Gateway').map((n) => {
        const seats = isHumanNode(n.NodeType) || n.NodeType === 'Notify' ? WfRuntimeDemoService.nodeSeats(proc, n.NodeCode) : [];
        return {
            node: n,
            seats: seats.map((s) => ({ user: s.user, ...seatState(s.last), actor: s.last && s.last.ApproveUser_No && s.last.ApproveUser_No !== s.user ? s.last.ApproveUser_No : null })),
            planned: !seats.length && (n.NodeType === 'Approve' || n.NodeType === 'Notify' || n.NodeType === 'TRANSFER') && n.NodeStatus !== 'SKIPPED' ? WfRuntimeDemoService.plannedUsers(proc, n) : [],
            // 退回知會只有被退件退回時才有知會列
            notified: n.NodeType === 'Notify' || n.NodeType === 'RejectNotify' ? WfRuntimeDemoService.latestNodeNotifies(proc, n.NodeCode) : []
        };
    });
});

/** 草稿尚未複製關卡，以流程版本預覽 */
const draftPath = computed(() => (p.value?.ProcessStatus === 'DRAFT' ? (version.value?.Nodes ?? []).filter((n) => n.NodeType !== 'Gateway') : []));

//#endregion

//#region 簽核歷程

const timeline = computed(() => {
    const proc = p.value;
    if (!proc) return [];
    const nodeName = (code: string | null) => proc.Nodes.find((n) => n.NodeCode === code)?.NodeName ?? code ?? '';
    const submits = proc.Signs.filter((s) => s.SignStatus === 'SUBMIT');
    // 知會關卡的 NOTIFY 雖為系統事件，仍須列入簽核歷程（含各被知會人的確認紀錄）
    return proc.Signs.filter((s) => showSystem.value || s.ActorType !== 'SYSTEM' || s.SignStatus === 'NOTIFY')
        .map((s) => {
            let extra = '';
            if (s.SignStatus === 'REJECT') extra = `退回至「${nodeName(s.RejectToNodeCode)}」`;
            const targets = WfRuntimeDemoService.actionTargets(proc, s).map(userName).join('、');
            if (s.SignStatus === 'TRANSFER' && targets) extra = `轉簽給 ${targets}`;
            if (s.SignStatus === 'ADD_SIGN') extra = `前加簽：${targets}，退回「${nodeName(s.RejectToNodeCode)}」`;
            if (s.SignStatus === 'COORDINATE') extra = `會辦：${targets}（視同同意）`;
            if (s.SignStatus === 'APPROVE' || s.SignStatus === 'COORDINATE') {
                // 與前一筆事件的 FormSnapshot 比對，列出本次簽核修改的欄位（WF_ttProcessNodeField）
                const prev = proc.Signs[proc.Signs.indexOf(s) - 1];
                const edited = prev ? fields.value.filter((f) => (prev.FormSnapshot[f.FieldCode]?.value ?? null) !== (s.FormSnapshot[f.FieldCode]?.value ?? null)).map((f) => f.FieldLabel) : [];
                if (edited.length) extra = [extra, `修改欄位：${edited.join('、')}`].filter(Boolean).join('；');
            }
            if (s.SignStatus === 'PARALLEL_ADD') extra = `並行加簽：${targets}（本關卡改為會簽）`;
            if (s.SignStatus === 'SUBMIT') {
                const prev = submits[submits.indexOf(s) - 1];
                if (prev) {
                    const changed = fields.value.filter((f) => (prev.FormSnapshot[f.FieldCode]?.value ?? null) !== (s.FormSnapshot[f.FieldCode]?.value ?? null)).map((f) => f.FieldLabel);
                    extra = changed.length ? `重送，修改欄位：${changed.join('、')}` : '重送，表單內容未變更';
                } else extra = '首次送出';
            }
            if (s.SignStatus === 'PENDING') extra = `待簽：${userName(s.OriginalApproveUser_No)}`;
            if (s.SignStatus === 'NOTIFY') extra = `${proc.Nodes.find((n) => n.NodeCode === s.NodeCode)?.NodeType === 'RejectNotify' ? '退回知會' : '知會關卡'}，知會 ${WfRuntimeDemoService.notifiesOf(proc, s).length} 人（不擋流程）`;
            return {
                s,
                nodeName: nodeName(s.NodeCode),
                actor: s.ActorType === 'SYSTEM' ? '系統' : (s.ActorNameSnapshot ?? userName(s.ApproveUser_No)),
                onBehalf: s.ActorType === 'USER' && s.OriginalApproveUser_No && s.OriginalApproveUser_No !== s.ApproveUser_No ? userName(s.OriginalApproveUser_No) : null,
                extra,
                notifies: WfRuntimeDemoService.notifiesOf(proc, s)
            };
        });
});

//#endregion
</script>

<template>
    <Dialog v-model:visible="visible" modal maximizable dismissableMask :header="p ? p.Id : '流程'" :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }" :contentStyle="{ maxHeight: '75vh' }">
        <div v-if="p" class="flex flex-col gap-6">
            <!-- 標題 -->
            <div class="flex items-start gap-3">
                <span class="flex items-center justify-center w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-400/10 shrink-0">
                    <i class="pi pi-file-check text-primary text-xl!"></i>
                </span>
                <div class="flex-1 min-w-0">
                    <div class="text-lg font-semibold text-surface-900 dark:text-surface-0">{{ p.Subject }}</div>
                    <div class="text-sm text-muted-color">{{ version?.ProcessName }} v{{ p.DefineVersionNo }} · {{ userName(p.InitiatorUser_No) }}（{{ orgName(p.InitiatorOrg_id ?? demoUser(p.InitiatorUser_No)?.Org_id ?? null) }}）</div>
                </div>
                <Tag :value="PROCESS_STATUS[p.ProcessStatus].label" :severity="PROCESS_STATUS[p.ProcessStatus].severity" :icon="PROCESS_STATUS[p.ProcessStatus].icon" class="shrink-0" />
            </div>

            <!-- 發起人：發起人處理（正常到達）或退件待修改 -->
            <Message v-if="returnedTodo" :severity="returnedTodo.byReject ? 'warn' : 'info'" :icon="returnedTodo.byReject ? 'pi pi-replay' : 'pi pi-user-edit'">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <span v-if="returnedTodo.byReject">流程已退件至「{{ returnedTodo.node.NodeName }}」，請修改後重送或取消流程。</span>
                    <span v-else>流程已到達「{{ returnedTodo.node.NodeName }}」，請確認或修改表單內容後送出，流程才會進入下一關；也可取消流程。</span>
                    <Button
                        v-tooltip.top="returnedTodo.byReject ? '開啟申請單修改內容後重新送出，或取消流程' : '開啟申請單確認內容後送出，或取消流程'"
                        :label="returnedTodo.byReject ? '修改重送' : '處理送出'"
                        icon="pi pi-pencil"
                        size="small"
                        @click="emit('edit', p.Id)"
                    />
                </div>
            </Message>

            <!-- 基本資料 -->
            <div class="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-sm">
                <span class="text-muted-color">流程單號</span><span class="font-mono">{{ p.Id }}</span>
                <span class="text-muted-color">發起人</span><span>{{ userName(p.InitiatorUser_No) }}（{{ p.InitiatorUser_No }}）</span>
                <span class="text-muted-color">建立時間</span><span>{{ p.insert_dt }}</span>
                <template v-if="p.StartTime"><span class="text-muted-color">送出時間</span><span>{{ p.StartTime }}</span></template>
                <template v-if="p.EndTime"><span class="text-muted-color">結束時間</span><span>{{ p.EndTime }}</span></template>
                <template v-if="p.Content"><span class="text-muted-color">申請說明</span><span class="whitespace-pre-line">{{ p.Content }}</span></template>
            </div>

            <!-- 表單內容：以設計的元件呈現；本關卡可編輯欄位（WF_ttProcessNodeField）開放修改 -->
            <div>
                <div class="flex flex-wrap items-center gap-2 mb-3">
                    <div class="font-semibold"><i class="pi pi-list mr-2 text-muted-color"></i>表單內容</div>
                    <Tag v-if="editable.length" :value="`本關卡可編輯 ${editable.length} 個欄位`" severity="info" icon="pi pi-pencil" />
                    <template v-if="formDirty">
                        <Tag value="已修改" severity="warn" />
                        <Button v-tooltip.top="'放棄修改，還原為目前的表單內容'" label="還原" icon="pi pi-undo" size="small" text class="py-0!" @click="resetForm" />
                    </template>
                </div>
                <WfProcessForm v-model="formValues" :fields="fields" :editableCodes="editableCodes" :requiredCodes="requiredCodes" :errors="formErrors" />
                <div v-if="editable.length" class="text-xs text-muted-color mt-3">
                    <i class="pi pi-info-circle mr-1"></i>標示 <i class="pi pi-pencil text-primary text-xs!"></i> 的欄位可於本關卡修改，修改內容隨「同意」或「會辦」一併送出；退件、轉簽、前加簽、並行加簽不會送出修改。
                </div>
            </div>

            <!-- 簽核面板 -->
            <div v-if="todo" class="rounded-border border-2 border-primary p-4 flex flex-col gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <i class="pi pi-pen-to-square text-primary"></i>
                    <span class="font-semibold">簽核「{{ todo.node.NodeName }}」</span>
                    <Tag v-if="todo.node.ApproveMode" :value="APPROVE_MODES[todo.node.ApproveMode]" severity="secondary" />
                    <Tag v-if="restrictedLabel" :value="restrictedLabel" severity="contrast" />
                    <Tag v-if="todo.delegatedFrom" :value="`代理 ${userName(todo.delegatedFrom)}`" severity="info" icon="pi pi-user-edit" />
                </div>
                <Select
                    v-if="signTodos.length > 1"
                    v-model="seatKey"
                    :options="signTodos.map((t) => ({ label: `${t.node.NodeName}－${t.delegatedFrom ? `代理 ${userName(t.delegatedFrom)}` : '本人'}`, value: key(t) }))"
                    optionLabel="label"
                    optionValue="value"
                    class="w-full md:w-80"
                />
                <div v-if="todo.node.IsDigitalSignature" class="text-sm text-orange-500"><i class="pi pi-id-card mr-1"></i>此關卡需以自然人憑證數位簽章（DEMO 略過簽章步驟）</div>
                <Textarea v-model="comment" rows="3" maxlength="500" placeholder="簽核意見（退件時必填）" autoResize />
                <!-- 知會（WF_ttProcessSignNotify）：預設隱藏，勾選後比照行事曆自訂群組成員設定「選擇人員＋加入」 -->
                <div class="flex flex-col gap-2">
                    <div class="flex items-center gap-2">
                        <Checkbox v-model="notifyEnabled" inputId="wf-notify" binary :disabled="!canNotify" />
                        <label for="wf-notify" class="text-sm font-medium" :class="canNotify ? 'cursor-pointer' : 'text-muted-color'"><i class="pi pi-bell mr-1 text-muted-color"></i>知會</label>
                        <span v-if="!canNotify" class="text-xs text-muted-color">並行加簽不是簽核決定，不可附帶知會；請於之後同意或退件時再知會</span>
                        <span v-else-if="!notifyEnabled" class="text-xs text-muted-color">勾選後可指定知會對象，隨本次簽核一併送出</span>
                    </div>
                    <div v-if="notifyEnabled && canNotify" class="rounded-border border border-surface p-3">
                        <div class="flex items-center justify-between mb-3">
                            <div class="font-semibold text-sm"><i class="pi pi-users mr-2 text-muted-color"></i>知會對象（{{ notifyRows.length }}）</div>
                            <span class="text-xs text-muted-color">僅供告知，不影響本關卡簽核</span>
                        </div>
                        <div class="flex flex-wrap gap-2 mb-3">
                            <Select v-model="newNotify" :options="notifyCandidates" optionLabel="label" optionValue="value" placeholder="選擇人員" filter class="grow min-w-48" />
                            <Button label="加入" icon="pi pi-user-plus" :disabled="!newNotify" @click="addNotify" />
                        </div>
                        <DataTable :value="notifyRows" dataKey="User_No" size="small" stripedRows>
                            <template #empty><div class="text-center text-muted-color py-4">尚未加入知會對象</div></template>
                            <Column header="知會對象">
                                <template #body="{ data }">{{ data.User_No }} {{ data.Name }}</template>
                            </Column>
                            <Column header="單位／職稱">
                                <template #body="{ data }"><span class="text-xs text-muted-color">{{ data.Title }}</span></template>
                            </Column>
                            <Column style="width: 4rem">
                                <template #body="{ data }">
                                    <Button icon="pi pi-times" text rounded severity="danger" size="small" aria-label="移除" title="移除此知會對象" @click="removeNotify(data.User_No)" />
                                </template>
                            </Column>
                        </DataTable>
                        <div class="text-xs text-muted-color mt-2">知會隨本次簽核動作一併送出。被知會人會收到本次處置、意見與處置後流程狀態的快照，並可確認與留言；確認只能由本人進行，不經代理。</div>
                    </div>
                </div>
                <div v-if="extMode !== 'none'" class="flex flex-col gap-2 rounded-border bg-surface-50 dark:bg-surface-800 p-3">
                    <label class="text-sm font-medium"><i :class="EXT_INFO[extMode].icon" class="mr-1"></i>{{ EXT_INFO[extMode].label }}對象</label>
                    <Select v-if="extMode === 'transfer'" v-model="transferTo" :options="transferOptions" optionLabel="label" optionValue="value" filter placeholder="請選擇轉簽對象" class="w-full md:w-96" />
                    <template v-else>
                        <MultiSelect v-model="extTargets" :options="extOptions" optionLabel="label" optionValue="value" filter display="chip" :placeholder="`請選擇${EXT_INFO[extMode].label}對象（可複選）`" class="w-full md:w-[28rem]" />
                        <div v-if="extMode !== 'parallel' && extTargets.length > 1" class="flex flex-wrap items-center gap-2 text-sm">
                            <span class="text-muted-color">多人過關規則</span>
                            <SelectButton v-model="extApproveMode" :options="approveModeOptions" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
                        </div>
                    </template>
                    <small class="text-muted-color">{{ EXT_INFO[extMode].desc }}</small>
                </div>
                <div v-else-if="!canExtend" class="text-xs text-muted-color"><i class="pi pi-info-circle mr-1"></i>{{ restrictedLabel ?? '此關卡' }}只能同意或退件，不可轉簽、前加簽、會辦或並行加簽。</div>
                <Message v-if="actionError" severity="error" size="small" variant="simple">{{ actionError }}</Message>
                <div class="flex flex-wrap items-center gap-2">
                    <template v-if="extMode === 'none'">
                        <Button v-tooltip.top="approveTip" label="同意" icon="pi pi-check" severity="success" @click="doApprove" />
                        <Button v-tooltip.top="rejectTip" label="退件" icon="pi pi-replay" severity="danger" outlined @click="doReject" />
                        <template v-if="canExtend">
                            <Button v-if="canTransfer" v-tooltip.top="EXT_INFO.transfer.desc" :label="EXT_INFO.transfer.label" :icon="EXT_INFO.transfer.icon" severity="secondary" outlined @click="extMode = 'transfer'" />
                            <!-- 停用的按鈕不會觸發滑鼠事件，說明掛在外層 span -->
                            <span v-tooltip.top="canPreAdd ? EXT_INFO.preAdd.desc : '條件分歧的分支起點不可前加簽，請改用會辦'" class="inline-flex">
                                <Button :label="EXT_INFO.preAdd.label" :icon="EXT_INFO.preAdd.icon" severity="secondary" outlined :disabled="!canPreAdd" @click="extMode = 'preAdd'" />
                            </span>
                            <Button v-tooltip.top="EXT_INFO.coordinate.desc" :label="EXT_INFO.coordinate.label" :icon="EXT_INFO.coordinate.icon" severity="secondary" outlined @click="extMode = 'coordinate'" />
                            <Button v-tooltip.top="EXT_INFO.parallel.desc" :label="EXT_INFO.parallel.label" :icon="EXT_INFO.parallel.icon" severity="secondary" outlined @click="extMode = 'parallel'" />
                        </template>
                        <span v-if="rejectTarget" class="text-xs text-muted-color ml-auto">退件將退回「{{ rejectTarget.NodeName }}」</span>
                    </template>
                    <template v-else>
                        <Button v-tooltip.top="`以上方選擇的對象與意見執行${EXT_INFO[extMode].label}`" :label="`確認${EXT_INFO[extMode].label}`" :icon="EXT_INFO[extMode].icon" @click="doExt" />
                        <Button v-tooltip.top="'取消此動作，回到同意／退件'" label="返回" severity="secondary" text @click="resetExt" />
                    </template>
                </div>
            </div>

            <!-- 待確認知會：知會關卡或簽核人手動知會本人的紀錄；只能本人確認（不經代理），確認不影響流程 -->
            <div v-if="myNotifies.length" class="rounded-border border-2 border-yellow-400 p-4 flex flex-col gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <i class="pi pi-bell text-yellow-500"></i>
                    <span class="font-semibold">待確認知會（{{ myNotifies.length }}）</span>
                    <span class="text-xs text-muted-color">確認後記錄於簽核歷程，不影響流程進行；只能由本人確認，代理人不可代為確認</span>
                </div>
                <div v-for="x in myNotifies" :key="notifyKey(x.notify)" class="flex flex-col gap-2 rounded-border bg-surface-50 dark:bg-surface-800 p-3">
                    <div class="flex flex-wrap items-center gap-2 text-sm">
                        <Tag :value="x.sign.SignStatus === 'NOTIFY' ? '知會關卡' : `隨${SIGN_STATUS[x.sign.SignStatus].label}知會`" :severity="x.sign.SignStatus === 'NOTIFY' ? 'warn' : 'info'" />
                        <span>{{ notifyText(x.notify) }}</span>
                    </div>
                    <div class="text-xs text-muted-color">知會時間 {{ x.notify.insert_dt }}</div>
                    <Textarea v-model="panelComments[notifyKey(x.notify)]" rows="2" maxlength="500" placeholder="確認留言（選填）" autoResize />
                    <div>
                        <Button v-tooltip.top="'確認已知悉，可附留言；確認後不可修改'" label="確認知會" icon="pi pi-check" size="small" @click="confirmFromPanel(x.notify)" />
                    </div>
                </div>
                <Message v-if="panelError" severity="error" size="small" variant="simple">{{ panelError }}</Message>
            </div>

            <!-- 簽核進度 -->
            <div>
                <div class="font-semibold mb-3"><i class="pi pi-sitemap mr-2 text-muted-color"></i>簽核進度</div>
                <div v-if="draftPath.length" class="flex flex-col gap-2">
                    <div class="text-sm text-muted-color mb-1">草稿尚未送出，以下為目前流程設計的關卡：</div>
                    <div v-for="n in draftPath" :key="n.NodeCode" class="flex items-center gap-2 text-sm">
                        <i :class="nodeTypeIcon(n.NodeType)" class="text-muted-color"></i>{{ n.NodeName }}
                    </div>
                </div>
                <div v-else class="flex flex-col">
                    <div v-for="r in progress" :key="r.node.NodeCode" class="flex items-start gap-3 py-2 border-b border-surface-200 dark:border-surface-700 last:border-0" :class="{ 'opacity-50': r.node.NodeStatus === 'SKIPPED' || r.node.NodeStatus === 'WITHDRAWN' }">
                        <span
                            class="flex items-center justify-center w-8 h-8 rounded-full shrink-0 text-sm"
                            :class="{
                                'bg-green-100 text-green-600 dark:bg-green-400/10': r.node.NodeStatus === 'APPROVED',
                                'bg-orange-100 text-orange-600 dark:bg-orange-400/10': r.node.NodeStatus === 'PENDING',
                                'bg-surface-100 text-surface-500 dark:bg-surface-800': r.node.NodeStatus === 'WAITING' || r.node.NodeStatus === 'SKIPPED' || r.node.NodeStatus === 'WITHDRAWN'
                            }"
                        >
                            <i :class="nodeTypeIcon(r.node.NodeType)" class="text-sm!"></i>
                        </span>
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="font-medium">{{ r.node.NodeName }}</span>
                                <span class="text-xs text-muted-color">{{ nodeTypeLabel(r.node.NodeType) }}<template v-if="r.node.ApproveMode">・{{ APPROVE_MODES[r.node.ApproveMode] }}</template></span>
                                <Tag v-if="r.node.IsDynamicNode" value="動態" severity="contrast" class="text-xs!" />
                            </div>
                            <div v-if="r.seats.length" class="flex flex-wrap gap-2 mt-1">
                                <span v-for="s in r.seats" :key="s.user" class="text-xs inline-flex items-center gap-1">
                                    {{ userName(s.user) }}
                                    <template v-if="r.node.NodeType !== 'Notify' && r.node.NodeType !== 'Start' && r.node.NodeType !== 'Initiator'">
                                        <Tag :value="s.label" :severity="s.severity" class="text-xs! py-0!" />
                                        <span v-if="s.actor" class="text-muted-color">（{{ userName(s.actor) }} 代理）</span>
                                    </template>
                                </span>
                            </div>
                            <div v-else-if="r.notified.length" class="flex flex-wrap gap-2 mt-1">
                                <span v-for="n in r.notified" :key="n.NotifyUser_No" class="text-xs inline-flex items-center gap-1">
                                    {{ n.NotifyNameSnapshot ?? userName(n.NotifyUser_No) }}
                                    <Tag :value="n.ConfirmTime ? '已確認' : '未確認'" :severity="n.ConfirmTime ? 'success' : 'warn'" class="text-xs! py-0!" />
                                </span>
                            </div>
                            <div v-else-if="r.planned.length" class="text-xs text-muted-color mt-1">{{ r.node.NodeType === 'Notify' ? '知會' : '預定簽核' }}：{{ r.planned.map(userName).join('、') }}</div>
                        </div>
                        <div class="text-right shrink-0">
                            <Tag :value="NODE_STATUS[r.node.NodeStatus].label" :severity="NODE_STATUS[r.node.NodeStatus].severity" />
                            <div v-if="r.node.CompleteTime" class="text-xs text-muted-color mt-1">{{ r.node.CompleteTime }}</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 簽核歷程 -->
            <div v-if="p.Signs.length">
                <div class="flex items-center justify-between mb-3">
                    <div class="font-semibold"><i class="pi pi-history mr-2 text-muted-color"></i>簽核歷程</div>
                    <label class="flex items-center gap-2 text-sm text-muted-color cursor-pointer">
                        <ToggleSwitch v-model="showSystem" />
                        顯示系統事件
                    </label>
                </div>
                <Timeline :value="timeline" class="wf-timeline">
                    <template #marker="{ item }">
                        <span class="flex w-7 h-7 items-center justify-center text-white rounded-full" :style="{ backgroundColor: SIGN_STATUS[item.s.SignStatus as keyof typeof SIGN_STATUS].color }">
                            <i :class="SIGN_STATUS[item.s.SignStatus as keyof typeof SIGN_STATUS].icon" class="text-xs!"></i>
                        </span>
                    </template>
                    <template #content="{ item }">
                        <div class="mb-4" :class="{ 'text-muted-color': item.s.ActorType === 'SYSTEM' && item.s.SignStatus !== 'NOTIFY' }">
                            <div class="font-medium">
                                {{ SIGN_STATUS[item.s.SignStatus as keyof typeof SIGN_STATUS].label }}
                                <span class="text-muted-color font-normal text-sm">· {{ item.nodeName }} · {{ item.actor }}<template v-if="item.onBehalf">（代理 {{ item.onBehalf }}）</template></span>
                            </div>
                            <div class="text-xs text-muted-color">{{ item.s.SignTime }}<template v-if="item.extra"> · {{ item.extra }}</template></div>
                            <div v-if="item.s.SignComment" class="text-sm mt-1 rounded-border bg-surface-50 dark:bg-surface-800 px-3 py-2 whitespace-pre-line">{{ item.s.SignComment }}</div>
                            <div v-if="item.notifies.length" class="mt-2 flex flex-col gap-1">
                                <div v-for="n in item.notifies" :key="notifyKey(n)" class="text-xs">
                                    <div class="flex flex-wrap items-center gap-2">
                                        <i class="pi pi-bell text-muted-color text-xs!"></i>
                                        <span>知會 {{ n.NotifyNameSnapshot ?? userName(n.NotifyUser_No) }}</span>
                                        <Tag v-if="n.ConfirmTime" :value="`已確認 ${n.ConfirmTime.slice(0, 16)}`" severity="success" class="text-xs! py-0!" />
                                        <Tag v-else value="未確認" severity="warn" class="text-xs! py-0!" />
                                        <Button v-if="!n.ConfirmTime && n.NotifyUser_No === user && confirmKey !== notifyKey(n)" v-tooltip.top="'確認已知悉此次處置，可附留言；確認後不可修改'" label="確認知會" icon="pi pi-check" size="small" text class="py-0!" @click="startConfirm(n)" />
                                    </div>
                                    <div v-if="n.ConfirmComment" class="ml-5 mt-1 text-muted-color whitespace-pre-line">留言：{{ n.ConfirmComment }}</div>
                                    <div v-if="confirmKey === notifyKey(n)" class="ml-5 mt-2 flex flex-col gap-2 rounded-border border border-surface-200 dark:border-surface-700 p-3">
                                        <div class="text-muted-color">知會內容（{{ n.NotifyContent.SignTime }}）：{{ notifyText(n) }}</div>
                                        <Textarea v-model="confirmComment" rows="2" maxlength="500" placeholder="確認留言（選填）" autoResize />
                                        <Message v-if="confirmError" severity="error" size="small" variant="simple">{{ confirmError }}</Message>
                                        <div class="flex gap-2">
                                            <Button label="確認" icon="pi pi-check" size="small" @click="doConfirm(n)" />
                                            <Button label="取消" size="small" severity="secondary" text @click="confirmKey = ''" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </template>
                </Timeline>
            </div>
        </div>

        <template v-if="p" #footer>
            <div class="flex flex-wrap justify-end gap-2 w-full">
                <Button v-if="p.ProcessStatus === 'DRAFT' && isInitiator" v-tooltip.top="'開啟草稿繼續填寫，可儲存或送出簽核'" label="編輯草稿" icon="pi pi-pencil" @click="emit('edit', p.Id)" />
                <Button v-if="p.ProcessStatus === 'IN_PROGRESS' && isInitiator && !returnedTodo" v-tooltip.top="'撤回簽核中的流程，所有待簽關卡一併終止，撤回後無法恢復'" label="撤回流程" icon="pi pi-ban" severity="danger" outlined @click="doWithdraw" />
                <Button label="關閉" severity="secondary" text @click="visible = false" />
            </div>
        </template>
    </Dialog>
</template>

<style scoped>
.wf-timeline :deep(.p-timeline-event-opposite) {
    display: none;
}
</style>

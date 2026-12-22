// 電子簽核執行期（WF/MyTodo、WF/MyApply、WF/SignHistory、WF/Delegate）DEMO 假資料與簡化版簽核引擎。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md：
//   WF_ttProcess / WF_ttProcessFormValue / WF_ttProcessNode / WF_ttProcessGatewayGroup(Node) /
//   WF_ttProcessNodeApprover / WF_ttProcessNodeField / WF_ttProcessNodeAssignee / WF_ttProcessSign，以及代理人設定 SYS_tbDelegate。
// 關卡可編輯欄位（WF_ttProcessNodeField）：送出時複製樣板 WF_tbDefineNodeField，轉簽時複製原關卡設定；簽核人只能在同意／會辦的同一動作中
// 修改本關卡授權的欄位（其他欄位有變動即拒絕），並檢查本關卡必填；事件的 FormSnapshot 保存修改後內容，之後退件不還原。
// 引擎規則依該文件實作：送出時複製樣板快照、關卡到達以 RoundId 寫入指派與 PENDING、或簽／會簽完成判斷、
// 分流／合流、條件分歧、退件重設範圍（子節點邊＋合流邊）、轉簽（原關卡改知會、插入 TRANSFER 節點）、撤回，
// 以及依 SYS_tbDelegate 判斷代理簽核（ApproveUser_No＝代理人、OriginalApproveUser_No＝被代理人）。
// 動態動作：轉簽（TRANSFER）、前加簽（PRE_ADD／ADD_SIGN 事件）、會辦（COORDINATE，取代原後加簽）、並行加簽（PARALLEL_ADD），
// 僅 Approve 關卡可發動；轉簽／前加簽／會辦節點的簽核人只能同意或退件。
// 知會（WF_ttProcessSignNotify）：簽核人於同意／退件／轉簽／前加簽／會辦時手動指定知會對象，隨簽核動作一併寫入，
// NotifyContent 保存處置後的快照；被知會人不是簽核席位，不影響關卡，只有本人可確認（不經代理）。
// 知會關卡（Notify，含轉簽後的原關卡）每次到達（含退件重走）寫入系統 NOTIFY 事件與被知會人的知會列，不擋流程；
// 退回知會（RejectNotify）尚未納入 DEMO 的節點類型。
// 簡化處：簽核對象沿用樣板 DEMO 的「角色／人員」二擇一（正式版為 ApproverType 六種類型），動態動作的對象僅能指定人員、
// 角色成員以 DEMO 對照表解析、僅支援單層代理、未實作逾時排程、數位簽章略過。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { reactive } from 'vue';
import {
    FlowDesignDemoService,
    GROUP_OPTIONS,
    NODE_TYPES,
    ORG_OPTIONS,
    dataFields,
    evaluateCondition,
    fieldOptions,
    formatIssuedCode,
    newApprover,
    parseMultiValue,
    type ApproveMode,
    type JoinMode,
    type NodeType,
    type TimeoutAction,
    type WfDefineDetail,
    type WfDefineField,
    type WfDefineNodeApprover,
    type WfNodeCondition,
    type WfVersion
} from './wfDemoService';

//#region 列舉（對應資料表 CHECK 約束）

export type ProcessStatus = 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'WITHDRAWN';
/** 設計期 7 種＋執行期動態插入 4 種 */
export type RunNodeType = NodeType | 'PRE_ADD' | 'COORDINATE' | 'TRANSFER';
export type NodeStatus = 'WAITING' | 'PENDING' | 'APPROVED' | 'SKIPPED' | 'WITHDRAWN';
export type SignStatus = 'PENDING' | 'SUBMIT' | 'APPROVE' | 'REJECT' | 'TRANSFER' | 'ADD_SIGN' | 'COORDINATE' | 'PARALLEL_ADD' | 'WITHDRAW' | 'SKIP' | 'TIMEOUT' | 'NOTIFY';
export type ActorType = 'USER' | 'SYSTEM' | 'ADMIN';
export type ApproverSource = 'TEMPLATE' | 'PRE_ADD' | 'COORDINATE' | 'TRANSFER' | 'PARALLEL_ADD';

type Severity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast';

export const PROCESS_STATUS: Record<ProcessStatus, { label: string; severity: Severity; icon: string }> = {
    DRAFT: { label: '草稿', severity: 'secondary', icon: 'pi pi-file-edit' },
    IN_PROGRESS: { label: '簽核中', severity: 'info', icon: 'pi pi-spinner' },
    APPROVED: { label: '已核准', severity: 'success', icon: 'pi pi-check-circle' },
    WITHDRAWN: { label: '已撤回', severity: 'contrast', icon: 'pi pi-ban' }
};

export const NODE_STATUS: Record<NodeStatus, { label: string; severity: Severity }> = {
    WAITING: { label: '尚未抵達', severity: 'secondary' },
    PENDING: { label: '待處理', severity: 'warn' },
    APPROVED: { label: '已完成', severity: 'success' },
    SKIPPED: { label: '已跳過', severity: 'secondary' },
    WITHDRAWN: { label: '已終止', severity: 'contrast' }
};

export const SIGN_STATUS: Record<SignStatus, { label: string; icon: string; color: string }> = {
    PENDING: { label: '待簽', icon: 'pi pi-clock', color: '#94a3b8' },
    SUBMIT: { label: '送出', icon: 'pi pi-send', color: '#3b82f6' },
    APPROVE: { label: '同意', icon: 'pi pi-check', color: '#22c55e' },
    REJECT: { label: '退件', icon: 'pi pi-replay', color: '#ef4444' },
    TRANSFER: { label: '轉簽', icon: 'pi pi-arrow-right-arrow-left', color: '#a855f7' },
    ADD_SIGN: { label: '前加簽', icon: 'pi pi-user-plus', color: '#0ea5e9' },
    COORDINATE: { label: '會辦', icon: 'pi pi-users', color: '#14b8a6' },
    PARALLEL_ADD: { label: '並行加簽', icon: 'pi pi-plus-circle', color: '#6366f1' },
    WITHDRAW: { label: '撤回／取消', icon: 'pi pi-ban', color: '#64748b' },
    SKIP: { label: '跳過', icon: 'pi pi-forward', color: '#94a3b8' },
    TIMEOUT: { label: '逾時', icon: 'pi pi-hourglass', color: '#f97316' },
    NOTIFY: { label: '知會', icon: 'pi pi-bell', color: '#eab308' }
};

const DYNAMIC_NODE_TYPES: Record<'PRE_ADD' | 'COORDINATE' | 'TRANSFER', { label: string; icon: string }> = {
    PRE_ADD: { label: '前加簽', icon: 'pi pi-user-plus' },
    COORDINATE: { label: '會辦', icon: 'pi pi-users' },
    TRANSFER: { label: '轉簽', icon: 'pi pi-arrow-right-arrow-left' }
};

export function nodeTypeLabel(t: RunNodeType): string {
    return t in NODE_TYPES ? NODE_TYPES[t as NodeType].label : DYNAMIC_NODE_TYPES[t as keyof typeof DYNAMIC_NODE_TYPES].label;
}

export function nodeTypeIcon(t: RunNodeType): string {
    return t in NODE_TYPES ? NODE_TYPES[t as NodeType].icon : DYNAMIC_NODE_TYPES[t as keyof typeof DYNAMIC_NODE_TYPES].icon;
}

/** 有人簽的關卡（可寫入指派人員與 PENDING） */
const HUMAN_NODE_TYPES: RunNodeType[] = ['Start', 'Initiator', 'Approve', 'PRE_ADD', 'COORDINATE', 'TRANSFER'];
export function isHumanNode(t: RunNodeType): boolean {
    return HUMAN_NODE_TYPES.includes(t);
}

/** SYS_tbDelegate.ModuleCode：由程式碼定義的模組清單；null＝全模組 */
export const MODULE_OPTIONS: { label: string; value: string | null }[] = [
    { label: '全部模組', value: null },
    { label: '電子簽核（WF）', value: 'WF' },
    { label: '行事曆（CAL）', value: 'CAL' },
    { label: '資源管理（RES）', value: 'RES' },
    { label: '知識管理（KM）', value: 'KM' }
];

export function moduleLabel(code: string | null): string {
    return MODULE_OPTIONS.find((m) => m.value === code)?.label ?? code ?? '';
}

export const DELEGATE_REASONS = ['請假', '出差', '公出', '其他'];

//#endregion

//#region 資料表型別

/** WF_ttProcess：流程實例（前端組合子表陣列） */
export interface WfProcess {
    DocType: 'WF';
    OrgCode: string;
    PeriodKey: string;
    Seq: number;
    /** 計算欄位：WF-{OrgCode}-{YYYYMMDD}-{Seq} */
    Id: string;
    DefineId: string;
    DefineVersionNo: number;
    BizTableName: string | null;
    BizDataId: string | null;
    BizDocNo: string | null;
    Subject: string;
    Content: string | null;
    InitiatorUser_No: string;
    /** DRAFT 時可為 NULL，送出時必填 */
    InitiatorOrg_id: number | null;
    CurrentNodeCode: string | null;
    ProcessStatus: ProcessStatus;
    StartTime: string | null;
    EndTime: string | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string;
    FormValues: WfProcessFormValue[];
    Nodes: WfProcessNode[];
    GatewayGroups: WfProcessGatewayGroup[];
    Approvers: WfProcessNodeApprover[];
    NodeFields: WfProcessNodeField[];
    Assignees: WfProcessNodeAssignee[];
    Signs: WfProcessSign[];
    Notifies: WfProcessSignNotify[];
}

/** WF_ttProcessFormValue */
export interface WfProcessFormValue {
    FieldCode: string;
    FieldValue: string | null;
    /** 僅 Select／MultiSelect：送出當下的顯示文字 */
    FieldText: string | null;
}

/** WF_ttProcessNode：送出時由樣板複製的快照，加簽／轉簽時另行插入（IsDynamicNode） */
export interface WfProcessNode {
    NodeCode: string;
    NodeName: string;
    PrevNodeCode: string | null;
    RejectNodeCode: string | null;
    NodeSeq: number;
    NodeType: RunNodeType;
    ApproveMode: ApproveMode | null;
    TimeoutDays: number;
    TimeoutAction: TimeoutAction | null;
    IsDigitalSignature: boolean;
    ConditionJson: WfNodeCondition | null;
    IsDynamicNode: boolean;
    NodeStatus: NodeStatus;
    GeneratedTime: string;
    CompleteTime: string | null;
}

/** WF_ttProcessGatewayGroup＋WF_ttProcessGatewayGroupNode */
export interface WfProcessGatewayGroup {
    GatewayGroupCode: string;
    SplitNodeCode: string;
    GatewayNodeCode: string;
    JoinMode: JoinMode;
    WaitNodes: { NodeCode: string; WaitNodeSeq: number }[];
}

/** WF_ttProcessNodeApprover：對象類型與欄位同 WF_tbDefineNodeApprover */
export interface WfProcessNodeApprover extends WfDefineNodeApprover {
    NodeCode: string;
    Source: ApproverSource;
    IsActive: boolean;
    insert_dt: string;
    insert_user: string;
}

/** WF_ttProcessNodeField：執行期關卡可編輯欄位（送出時複製樣板，轉簽時複製原關卡；寫入後不更新、不刪除） */
export interface WfProcessNodeField {
    NodeCode: string;
    FieldCode: string;
    IsRequired: boolean;
    Source: 'TEMPLATE' | 'TRANSFER';
    insert_dt: string;
    insert_user: string;
}

/** WF_ttProcessNodeAssignee：某關卡某一輪實際指派的帳號 */
export interface WfProcessNodeAssignee {
    NodeCode: string;
    RoundId: string;
    ApproveUser_No: string;
    insert_dt: string;
}

/** WF_ttProcessSign：append-only 簽核事件 */
export interface WfProcessSign {
    Id: string;
    NodeCode: string;
    RoundId: string;
    SignSeq: number;
    ApproveUser_No: string | null;
    OriginalApproveUser_No: string | null;
    PendingSignSeq: number | null;
    ActorType: ActorType;
    ActorNameSnapshot: string | null;
    SignStatus: SignStatus;
    SignComment: string | null;
    FormSnapshot: Record<string, { value: string | null; text: string | null }>;
    SignTime: string;
    TimeoutAction: TimeoutAction | null;
    RejectToNodeCode: string | null;
}

/** 可附帶知會的簽核動作（ActorType = USER，回應 PENDING 的人工簽核動作） */
export const NOTIFY_SIGN_STATUSES: SignStatus[] = ['APPROVE', 'REJECT', 'TRANSFER', 'ADD_SIGN', 'COORDINATE'];

/** WF_ttProcessSignNotify.NotifyContent：知會當下案件如何被處置的快照（寫入後不可修改；表單內容以 WF_ttProcessSign.FormSnapshot 取得） */
export interface WfNotifyContent {
    Subject: string;
    NodeName: string;
    SignStatus: SignStatus;
    SignStatusText: string;
    SignComment: string | null;
    ActorName: string;
    OriginalApproverName: string;
    SignTime: string;
    /** 退件／前加簽時的目標關卡 */
    RejectToNodeName: string | null;
    /** 處置後的流程狀態 */
    ProcessStatus: ProcessStatus;
    ProcessStatusText: string;
    /** 處置後目前待處理的關卡 */
    CurrentNodeNames: string[];
}

/** WF_ttProcessSignNotify：簽核人隨簽核動作手動指定的知會對象，或知會關卡到達時系統 NOTIFY 事件的被知會人；不影響簽核關卡 */
export interface WfProcessSignNotify {
    Id: string;
    NodeCode: string;
    RoundId: string;
    SignSeq: number;
    NotifyUser_No: string;
    NotifyNameSnapshot: string | null;
    NotifyContent: WfNotifyContent;
    /** NULL＝尚未確認；只能由 NULL 改為有值一次 */
    ConfirmTime: string | null;
    /** 僅能於確認時一併寫入 */
    ConfirmComment: string | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string;
}

/** SYS_tbDelegate：代理人設定 */
export interface WfDelegate {
    Id: number;
    Delegator_User_No: string;
    Delegate_User_No: string;
    /** null＝全模組代理 */
    ModuleCode: string | null;
    StartDate: string;
    EndDate: string;
    Reason: string | null;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string;
}

export type DelegateState = 'ACTIVE' | 'UPCOMING' | 'ENDED' | 'DISABLED';

export const DELEGATE_STATE: Record<DelegateState, { label: string; severity: Severity }> = {
    ACTIVE: { label: '代理中', severity: 'success' },
    UPCOMING: { label: '未生效', severity: 'info' },
    ENDED: { label: '已結束', severity: 'secondary' },
    DISABLED: { label: '已停用', severity: 'contrast' }
};

//#endregion

//#region DEMO 人員（正式版由 SYS_tbUser／SYS_tbUserPosition／SYS_tbOrg 提供）

export interface DemoUser {
    User_No: string;
    Name: string;
    Org_id: number;
    /** 職級（SYS_tcRank.Id，ORG_RANK 解析用） */
    Rank_id: number;
    Title: string;
    /** 所屬使用者群組（發起權限 GROUP 判斷用） */
    Groups: number[];
}

/** DEMO 組織樹（正式版由 SYS_tbOrg 的 ParentId／OrgLevel 與 SYS_tbUserPosition.IsManager 提供） */
export interface DemoOrg {
    Id: number;
    ParentId: number | null;
    OrgLevel: number;
    /** 該單位主管（IsManager） */
    Manager: string | null;
}

export const DEMO_USERS: DemoUser[] = [
    { User_No: 'E10021', Rank_id: 6, Name: '王小明', Org_id: 10, Title: '資訊處 工程師', Groups: [1] },
    { User_No: 'E10035', Rank_id: 7, Name: '陳怡君', Org_id: 10, Title: '資訊處 資訊承辦', Groups: [1, 4] },
    { User_No: 'E20012', Rank_id: 7, Name: '林志豪', Org_id: 20, Title: '人資處 人資承辦', Groups: [1, 4] },
    { User_No: 'E30008', Rank_id: 4, Name: '張家瑋', Org_id: 30, Title: '工務處 課長', Groups: [1, 2] },
    { User_No: 'E40017', Rank_id: 3, Name: '黃佩琪', Org_id: 40, Title: '營運處 經理', Groups: [1, 2, 4] },
    { User_No: 'E50003', Rank_id: 7, Name: '李雅婷', Org_id: 50, Title: '財務處 財務承辦', Groups: [1] },
    { User_No: 'E60011', Rank_id: 2, Name: '吳建宏', Org_id: 60, Title: '維修處 處長／總務', Groups: [1, 2] }
];

/**
 * 組織樹（INITIATOR_MGR 沿 ParentId 往上找到頂層）：
 * 1(E60011) ─┬ 60(E60011)
 *            └ 40(E40017) ─┬ 20、50（未設主管）
 *                          └ 30(E30008) ─ 10（未設主管）
 * 解析結果：王小明／陳怡君 → 張家瑋；林志豪／李雅婷／張家瑋 → 黃佩琪；黃佩琪 → 吳建宏；吳建宏 → 無（到頂層仍只有本人）
 */
export const DEMO_ORGS: DemoOrg[] = [
    { Id: 1, ParentId: null, OrgLevel: 2, Manager: 'E60011' },
    { Id: 10, ParentId: 30, OrgLevel: 5, Manager: null },
    { Id: 20, ParentId: 40, OrgLevel: 4, Manager: null },
    { Id: 30, ParentId: 40, OrgLevel: 4, Manager: 'E30008' },
    { Id: 40, ParentId: 1, OrgLevel: 3, Manager: 'E40017' },
    { Id: 50, ParentId: 40, OrgLevel: 4, Manager: null },
    { Id: 60, ParentId: 1, OrgLevel: 4, Manager: 'E60011' }
];

const ORG_CODE_BY_ID: Record<number, string> = { 1: 'HQ', 10: 'IT', 20: 'HR', 30: 'EN', 40: 'OP', 50: 'FN', 60: 'MT' };

export function demoUser(no: string | null): DemoUser | undefined {
    return DEMO_USERS.find((u) => u.User_No === no);
}

export function userName(no: string | null): string {
    return demoUser(no)?.Name ?? no ?? '';
}

export function orgName(id: number | null): string {
    return ORG_OPTIONS.find((o) => o.value === id)?.label ?? (id === null ? '' : String(id));
}

//#endregion

//#region 時間工具

/** 種子資料以假時鐘模擬過去時間點的操作；一般操作為 null（使用目前時間） */
let clock: Date | null = null;

function nowDate(): Date {
    return clock ? new Date(clock) : new Date();
}

function pad(n: number, len = 2): string {
    return String(n).padStart(len, '0');
}

/** yyyy-MM-dd HH:mm */
export function fmtDateTime(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtSeconds(d: Date): string {
    return `${fmtDateTime(d)}:${pad(d.getSeconds())}`;
}

/** RoundId：yyyyMMddHHmmssffff（18 碼數字） */
function fmtRound(d: Date): string {
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${pad(d.getMilliseconds(), 3)}0`;
}

/** 解析 yyyy-MM-dd[ HH:mm[:ss]] */
export function parseDateTime(s: string | null | undefined): Date | null {
    if (!s) return null;
    const [date = '', time = '00:00'] = s.split(' ');
    const [y, m, d] = date.split('-').map(Number);
    const [h = 0, mi = 0, se = 0] = time.split(':').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d, h, mi, se);
}

function now(): string {
    return fmtDateTime(nowDate());
}

//#endregion

//#region 表單值轉換

/** 編輯畫面使用的值（各元件型別不同） */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 各欄位元件的值型別不同
export type FormEditValues = Record<string, any>;

function parseFieldValue(f: WfDefineField, v: string | null) {
    if (v === null || v === '') return f.FieldType === 'MultiSelect' ? [] : null;
    switch (f.FieldType) {
        case 'InputNumber':
            return Number(v);
        case 'MultiSelect':
            return parseMultiValue(v) ?? [];
        case 'DatePicker':
            if (f.DateMode === 'Time') return parseDateTime(`2000-01-01 ${v}`);
            return parseDateTime(v);
        default:
            return v;
    }
}

/** 樣板預設值 → 編輯值 */
export function defaultEditValues(fields: WfDefineField[]): FormEditValues {
    return Object.fromEntries(dataFields(fields).map((f) => [f.FieldCode, parseFieldValue(f, f.DefaultValue)]));
}

/** WF_ttProcessFormValue → 編輯值 */
export function toEditValues(fields: WfDefineField[], values: WfProcessFormValue[]): FormEditValues {
    return Object.fromEntries(dataFields(fields).map((f) => [f.FieldCode, parseFieldValue(f, values.find((v) => v.FieldCode === f.FieldCode)?.FieldValue ?? null)]));
}

function formatFieldValue(f: WfDefineField, v: unknown): string | null {
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) return null;
    if (f.FieldType === 'MultiSelect') {
        const order = fieldOptions(f).map((o) => o.value);
        return JSON.stringify([...(v as string[])].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    }
    if (f.FieldType === 'DatePicker' && v instanceof Date) {
        const s = fmtDateTime(v);
        return f.DateMode === 'Date' ? s.slice(0, 10) : f.DateMode === 'Time' ? s.slice(11) : s;
    }
    return String(v);
}

/** 編輯值 → WF_ttProcessFormValue（未填寫的非必填欄位不建立資料列） */
export function fromEditValues(fields: WfDefineField[], ev: FormEditValues): WfProcessFormValue[] {
    const rows: WfProcessFormValue[] = [];
    // 分割線不收集資料，不寫入 WF_ttProcessFormValue
    for (const f of dataFields(fields)) {
        const value = formatFieldValue(f, ev[f.FieldCode]);
        if (value === null) continue;
        let text: string | null = null;
        if (f.FieldType === 'Select') text = fieldOptions(f).find((o) => o.value === value)?.label ?? value;
        if (f.FieldType === 'MultiSelect') text = (parseMultiValue(value) ?? []).map((x) => fieldOptions(f).find((o) => o.value === x)?.label ?? x).join('、');
        rows.push({ FieldCode: f.FieldCode, FieldValue: value, FieldText: text });
    }
    return rows;
}

/** 依 WF_tbDefineField 驗證必填、長度、數值範圍；回傳 { FieldCode: 錯誤訊息 } */
export function validateForm(fields: WfDefineField[], ev: FormEditValues): Record<string, string> {
    const e: Record<string, string> = {};
    for (const f of dataFields(fields)) {
        const value = formatFieldValue(f, ev[f.FieldCode]);
        if (value === null) {
            if (f.IsRequired) e[f.FieldCode] = `請填寫${f.FieldLabel}`;
            continue;
        }
        if (value.length > Math.min(f.MaxLength, 200)) e[f.FieldCode] = `${f.FieldLabel}超過長度上限 ${Math.min(f.MaxLength, 200)}`;
        if (f.FieldType === 'InputNumber') {
            const n = Number(value);
            if (f.MinValue !== null && n < f.MinValue) e[f.FieldCode] = `${f.FieldLabel}不可小於 ${f.MinValue}`;
            if (f.MaxValue !== null && n > f.MaxValue) e[f.FieldCode] = `${f.FieldLabel}不可大於 ${f.MaxValue}`;
        }
    }
    return e;
}

/**
 * 簽核關卡的表單修改（WF_ttProcessNodeField）：以目前表單值為底套用 edits（只需給有變動的欄位，給完整表單亦可），
 * 回傳 { values: 套用後的編輯值, changed: 有變動的欄位代碼, errors: { FieldCode: 錯誤訊息 } }。
 * 變動到本關卡未授權的欄位、可編輯欄位驗證失敗（依 WF_tbDefineField），或本關卡必填欄位沒有值，皆列入 errors。
 */
export function evaluateNodeEdits(fields: WfDefineField[], current: WfProcessFormValue[], editable: WfProcessNodeField[], edits: FormEditValues = {}) {
    const base = toEditValues(fields, current);
    const values: FormEditValues = { ...base };
    const changed: string[] = [];
    const errors: Record<string, string> = {};
    for (const f of dataFields(fields)) {
        if (!(f.FieldCode in edits) || formatFieldValue(f, edits[f.FieldCode]) === formatFieldValue(f, base[f.FieldCode])) continue;
        if (!editable.some((e) => e.FieldCode === f.FieldCode)) {
            errors[f.FieldCode] = `「${f.FieldLabel}」不可於本關卡修改`;
            continue;
        }
        values[f.FieldCode] = edits[f.FieldCode];
        changed.push(f.FieldCode);
    }
    const editableFields = fields.filter((f) => editable.some((e) => e.FieldCode === f.FieldCode));
    Object.assign(errors, validateForm(editableFields, values));
    for (const e of editable) {
        const f = fields.find((x) => x.FieldCode === e.FieldCode);
        if (f && e.IsRequired && formatFieldValue(f, values[f.FieldCode]) === null) errors[f.FieldCode] = `本關卡須填寫${f.FieldLabel}`;
    }
    return { values, changed, errors };
}

/** 唯讀顯示文字 */
export function displayFieldValue(f: WfDefineField, v: WfProcessFormValue | undefined): string {
    if (!v?.FieldValue) return '';
    if (v.FieldText) return v.FieldText;
    if (f.FieldType === 'InputNumber') return Number(v.FieldValue).toLocaleString();
    return v.FieldValue;
}

//#endregion

//#region 簽核引擎

export class WfRuleError extends Error {}

function nodeOf(p: WfProcess, code: string | null): WfProcessNode | undefined {
    return p.Nodes.find((n) => n.NodeCode === code);
}

function mustNode(p: WfProcess, code: string): WfProcessNode {
    const n = nodeOf(p, code);
    if (!n) throw new WfRuleError(`關卡 ${code} 不存在`);
    return n;
}

function childrenOf(p: WfProcess, code: string): WfProcessNode[] {
    return p.Nodes.filter((n) => n.PrevNodeCode === code).sort((a, b) => a.NodeSeq - b.NodeSeq);
}

function startNode(p: WfProcess): WfProcessNode {
    return p.Nodes.find((n) => n.NodeType === 'Start')!;
}

function setNodeStatus(n: WfProcessNode, s: NodeStatus) {
    n.NodeStatus = s;
    n.CompleteTime = s === 'APPROVED' || s === 'SKIPPED' || s === 'WITHDRAWN' ? now() : null;
}

function snapshot(p: WfProcess): WfProcessSign['FormSnapshot'] {
    return Object.fromEntries(p.FormValues.map((v) => [v.FieldCode, { value: v.FieldValue, text: v.FieldText }]));
}

/** 該關卡最新一輪 RoundId（字串大小即時間先後） */
function maxRound(p: WfProcess, code: string): string | null {
    let max: string | null = null;
    for (const a of p.Assignees) if (a.NodeCode === code && (max === null || a.RoundId > max)) max = a.RoundId;
    return max;
}

/** 新一輪 RoundId 必須大於該關卡所有既有輪次 */
function newRoundId(p: WfProcess, code: string): string {
    let prev = '';
    for (const x of [...p.Assignees, ...p.Signs]) if (x.NodeCode === code && x.RoundId > prev) prev = x.RoundId;
    let t = nowDate().getTime();
    let r = fmtRound(new Date(t));
    while (r <= prev) r = fmtRound(new Date(++t));
    return r;
}

function addSign(
    p: WfProcess,
    s: Pick<WfProcessSign, 'NodeCode' | 'RoundId' | 'SignStatus' | 'ActorType'> & Partial<Pick<WfProcessSign, 'ApproveUser_No' | 'OriginalApproveUser_No' | 'PendingSignSeq' | 'SignComment' | 'RejectToNodeCode' | 'TimeoutAction' | 'SignTime'>>
): WfProcessSign {
    const row: WfProcessSign = {
        Id: p.Id,
        SignSeq: p.Signs.filter((x) => x.NodeCode === s.NodeCode && x.RoundId === s.RoundId).length + 1,
        ApproveUser_No: null,
        OriginalApproveUser_No: null,
        PendingSignSeq: null,
        ActorNameSnapshot: s.ActorType === 'SYSTEM' ? null : userName(s.ApproveUser_No ?? null),
        SignComment: null,
        FormSnapshot: snapshot(p),
        SignTime: fmtSeconds(nowDate()),
        TimeoutAction: null,
        RejectToNodeCode: null,
        ...s
    };
    p.Signs.push(row);
    return row;
}

/**
 * 知會（WF_ttProcessSignNotify）：與簽核動作同一交易，在簽核動作寫入並完成流程推進之後寫入，
 * 讓 NotifyContent 記錄處置後的流程狀態。被知會人不寫入 WF_ttProcessNodeAssignee／PENDING，不影響簽核關卡。
 */
function attachNotifies(p: WfProcess, sign: WfProcessSign, users: string[]) {
    const list = [...new Set(users)];
    if (!list.length) return;
    // 可附帶知會：USER 的人工簽核動作，或知會關卡的系統 NOTIFY 事件
    const nodeNotify = sign.ActorType === 'SYSTEM' && sign.SignStatus === 'NOTIFY';
    if (!nodeNotify && (sign.ActorType !== 'USER' || !NOTIFY_SIGN_STATUSES.includes(sign.SignStatus))) throw new WfRuleError('此簽核動作不可附帶知會');
    const invalid = list.filter((u) => !demoUser(u));
    if (invalid.length) throw new WfRuleError(`知會對象不存在：${invalid.join('、')}`);
    const nodeName = (code: string | null) => (code ? (nodeOf(p, code)?.NodeName ?? code) : null);
    const content: WfNotifyContent = {
        Subject: p.Subject,
        NodeName: nodeName(sign.NodeCode)!,
        SignStatus: sign.SignStatus,
        SignStatusText: SIGN_STATUS[sign.SignStatus].label,
        SignComment: sign.SignComment,
        ActorName: nodeNotify ? '系統' : (sign.ActorNameSnapshot ?? userName(sign.ApproveUser_No)),
        OriginalApproverName: userName(sign.OriginalApproveUser_No),
        SignTime: sign.SignTime,
        RejectToNodeName: nodeName(sign.RejectToNodeCode),
        ProcessStatus: p.ProcessStatus,
        ProcessStatusText: PROCESS_STATUS[p.ProcessStatus].label,
        CurrentNodeNames: p.Nodes.filter((n) => n.NodeStatus === 'PENDING' && isHumanNode(n.NodeType)).map((n) => n.NodeName)
    };
    const t = now();
    list.forEach((u) =>
        p.Notifies.push({
            Id: p.Id,
            NodeCode: sign.NodeCode,
            RoundId: sign.RoundId,
            SignSeq: sign.SignSeq,
            NotifyUser_No: u,
            NotifyNameSnapshot: userName(u),
            NotifyContent: { ...content, CurrentNodeNames: [...content.CurrentNodeNames] },
            ConfirmTime: null,
            ConfirmComment: null,
            update_dt: null,
            update_user: null,
            insert_dt: t,
            insert_user: sign.ApproveUser_No ?? 'SYSTEM'
        })
    );
}

/** 最新一輪中尚未被回應的 PENDING（較早輪次的 PENDING 一律失效） */
function openPendings(p: WfProcess, code: string): WfProcessSign[] {
    const n = nodeOf(p, code);
    const round = maxRound(p, code);
    if (!n || n.NodeStatus !== 'PENDING' || !round) return [];
    const signs = p.Signs.filter((s) => s.NodeCode === code && s.RoundId === round);
    return signs.filter((s) => s.SignStatus === 'PENDING' && !signs.some((r) => r.PendingSignSeq === s.SignSeq));
}

const demoOrg = (id: number | null) => DEMO_ORGS.find((o) => o.Id === id);

/** 依 ApproverType 解析單一規則的人員（「簽核對象類型與解析規則」的 DEMO 版；發起部門為 InitiatorOrg_id） */
function resolveApprover(p: WfProcess, a: WfDefineNodeApprover): string[] {
    const initiatorOrg = p.InitiatorOrg_id ?? demoUser(p.InitiatorUser_No)?.Org_id ?? null;
    switch (a.ApproverType) {
        case 'USER':
            return a.ApproveUser_No ? [a.ApproveUser_No] : [];
        case 'INITIATOR_MGR': {
            // 取發起部門主管；部門未設主管或主管即發起人時，沿 ParentId 往上找到頂層，不限層數
            let org = demoOrg(initiatorOrg);
            while (org && (!org.Manager || org.Manager === p.InitiatorUser_No)) org = demoOrg(org.ParentId);
            return org?.Manager ? [org.Manager] : [];
        }
        case 'INITIATOR_UPPER_MGR': {
            // 從發起部門本身往上找第一個符合層級的單位；該單位未設主管時續往上找第一個設有主管的單位
            let org = demoOrg(initiatorOrg);
            while (org && org.OrgLevel !== a.ApproveOrgLevel) org = demoOrg(org.ParentId);
            while (org && !org.Manager) org = demoOrg(org.ParentId);
            return org?.Manager ? [org.Manager] : [];
        }
        case 'ORG_RANK':
            return DEMO_USERS.filter((u) => u.Org_id === a.ApproveOrg_id && u.Rank_id === a.ApproveRank_id).map((u) => u.User_No);
        case 'ORG_MGR': {
            const mgr = demoOrg(a.ApproveOrg_id)?.Manager;
            return mgr ? [mgr] : [];
        }
        case 'ORG_ALL':
            return DEMO_USERS.filter((u) => u.Org_id === a.ApproveOrg_id).map((u) => u.User_No);
    }
}

/** 依有效規則解析本輪簽核人員（合併去重）；Start／Initiator 固定為發起人 */
function resolveAssignees(p: WfProcess, n: WfProcessNode): string[] {
    if (n.NodeType === 'Start' || n.NodeType === 'Initiator') return [p.InitiatorUser_No];
    const users = new Set<string>();
    p.Approvers.filter((a) => a.NodeCode === n.NodeCode && a.IsActive).forEach((a) => {
        resolveApprover(p, a).forEach((u) => users.add(u));
    });
    return [...users].filter((u) => !!demoUser(u));
}

/** 關卡到達：以同一 RoundId 寫入指派人員與每人一筆系統 PENDING */
function openRound(p: WfProcess, n: WfProcessNode, users: string[]) {
    const round = newRoundId(p, n.NodeCode);
    const t = now();
    users.forEach((u) => p.Assignees.push({ NodeCode: n.NodeCode, RoundId: round, ApproveUser_No: u, insert_dt: t }));
    setNodeStatus(n, 'PENDING');
    users.forEach((u) => addSign(p, { NodeCode: n.NodeCode, RoundId: round, SignStatus: 'PENDING', ActorType: 'SYSTEM', OriginalApproveUser_No: u }));
}

function groupBySplit(p: WfProcess, code: string) {
    return p.GatewayGroups.find((g) => g.SplitNodeCode === code);
}

/** 分流期間 CurrentNodeCode 指向最外層尚未合流（PENDING）的合流 Gateway；否則為指定節點 */
function updateCurrent(p: WfProcess, code: string) {
    const pendingJoins = p.GatewayGroups.filter((g) => nodeOf(p, g.GatewayNodeCode)?.NodeStatus === 'PENDING').sort((a, b) => (nodeOf(p, a.SplitNodeCode)?.NodeSeq ?? 0) - (nodeOf(p, b.SplitNodeCode)?.NodeSeq ?? 0));
    p.CurrentNodeCode = pendingJoins[0]?.GatewayNodeCode ?? code;
}

function finishProcess(p: WfProcess, status: 'APPROVED' | 'WITHDRAWN') {
    p.ProcessStatus = status;
    p.EndTime = now();
    if (status === 'WITHDRAWN') p.Nodes.filter((n) => n.NodeStatus === 'PENDING' || n.NodeStatus === 'WAITING').forEach((n) => setNodeStatus(n, 'WITHDRAWN'));
}

/** 條件分歧未選取的分支：整段子樹由 WAITING 設為 SKIPPED，並寫入系統 SKIP（無指派名單，以判定時間為輪次） */
function skipSubtree(p: WfProcess, n: WfProcessNode) {
    if (n.NodeStatus !== 'WAITING') return;
    addSign(p, { NodeCode: n.NodeCode, RoundId: newRoundId(p, n.NodeCode), SignStatus: 'SKIP', ActorType: 'SYSTEM', SignComment: '條件分歧未選取此分支' });
    setNodeStatus(n, 'SKIPPED');
    childrenOf(p, n.NodeCode).forEach((c) => skipSubtree(p, c));
}

/**
 * 知會關卡的知會列須記錄「整個推進完成後」的流程狀態（同一關卡的兄弟分支可能稍後才開啟），
 * 因此 NOTIFY 事件先寫入，知會列排入佇列，於最外層的 arrive／proceed 結束時才寫入。
 */
let advanceDepth = 0;
const queuedNodeNotifies: [WfProcess, WfProcessSign, string[]][] = [];

function advance(fn: () => void) {
    advanceDepth++;
    let ok = false;
    try {
        fn();
        ok = true;
    } finally {
        advanceDepth--;
        // 失敗時一併丟棄佇列，避免殘留到下一個交易
        const queued = advanceDepth === 0 ? queuedNodeNotifies.splice(0) : [];
        if (ok) queued.forEach(([p, sign, users]) => attachNotifies(p, sign, users));
    }
}

/** 流程抵達節點 */
function arrive(p: WfProcess, n: WfProcessNode) {
    advance(() => arriveImpl(p, n));
}

function arriveImpl(p: WfProcess, n: WfProcessNode) {
    if (p.ProcessStatus !== 'IN_PROGRESS' || n.NodeStatus !== 'WAITING') return;
    const fields = fieldsOf(p);
    switch (n.NodeType) {
        case 'Start':
            // 簽核發起只在首次送出時通過（submit），前進不會再到達；被退件時由 rollback 改為 PENDING
            setNodeStatus(n, 'APPROVED');
            return proceed(p, n);
        case 'Initiator':
            // 發起人處理：正常到達也不自動通過，以新輪次指派發起人並寫入 PENDING，等待發起人修改後送出（SUBMIT）或撤回；
            // 指派人員固定為發起人，不適用「找不到人時跳過」
            openRound(p, n, [p.InitiatorUser_No]);
            updateCurrent(p, n.NodeCode);
            return;
        case 'Notify': {
            // 知會關卡（含轉簽後改為知會的原關卡）：解析被知會對象，不寫入 PENDING、不等待回覆（知會不擋流程）；
            // 每次到達（含退件重走）以新的 RoundId 寫入系統 NOTIFY 事件，推進後再為每位被知會人寫入 WF_ttProcessSignNotify
            const users = resolveAssignees(p, n);
            const round = newRoundId(p, n.NodeCode);
            if (users.length === 0) {
                addSign(p, { NodeCode: n.NodeCode, RoundId: round, SignStatus: 'SKIP', ActorType: 'SYSTEM', SignComment: '知會對象解析為零人，系統跳過' });
                setNodeStatus(n, 'SKIPPED');
                return proceed(p, n);
            }
            const sign = addSign(p, { NodeCode: n.NodeCode, RoundId: round, SignStatus: 'NOTIFY', ActorType: 'SYSTEM' });
            setNodeStatus(n, 'APPROVED');
            queuedNodeNotifies.push([p, sign, users]);
            return proceed(p, n);
        }
        case 'RejectNotify':
            // 退回知會：前進經過時不解析規則、不發通知、不寫 SKIP，直接通過（只有作為退件的最終退回目標時才知會，見 rollback）
            setNodeStatus(n, 'APPROVED');
            return proceed(p, n);
        case 'End':
            setNodeStatus(n, 'APPROVED');
            p.CurrentNodeCode = n.NodeCode;
            return finishProcess(p, 'APPROVED');
        case 'Condition': {
            const values = Object.fromEntries(p.FormValues.map((v) => [v.FieldCode, v.FieldValue]));
            const chosen = evaluateCondition(n.ConditionJson, values, fields);
            setNodeStatus(n, 'APPROVED');
            // 擇一合流（XOR）：合流 Gateway 的上一關也指向本節點，不是候選分支；同分流放行一樣設為 PENDING 等待選取的分支完成
            const group = groupBySplit(p, n.NodeCode);
            const join = group ? mustNode(p, group.GatewayNodeCode) : null;
            if (join) {
                setNodeStatus(join, 'PENDING');
                updateCurrent(p, join.NodeCode);
            }
            const children = childrenOf(p, n.NodeCode).filter((c) => c !== join);
            // 先跳過未選取的分支再前進，選取的分支完成時合流判斷才會看到其他等待節點已是 SKIPPED
            children.filter((c) => c.NodeCode !== chosen).forEach((c) => skipSubtree(p, c));
            const next = children.find((c) => c.NodeCode === chosen);
            if (next) arrive(p, next);
            if (group) tryJoin(p, group);
            return;
        }
        case 'Gateway': {
            const group = groupBySplit(p, n.NodeCode);
            setNodeStatus(n, 'APPROVED');
            if (!group) return proceed(p, n);
            // 分流放行：各分支第一個節點與合流 Gateway 設為 PENDING，CurrentNodeCode 指向合流 Gateway
            const join = mustNode(p, group.GatewayNodeCode);
            setNodeStatus(join, 'PENDING');
            updateCurrent(p, join.NodeCode);
            childrenOf(p, n.NodeCode)
                .filter((c) => c !== join)
                .forEach((c) => arrive(p, c));
            // 分支皆為知會等立即完成的節點時，合流可立即放行
            tryJoin(p, group);
            return;
        }
        default: {
            const users = resolveAssignees(p, n);
            if (users.length === 0) {
                // 簽核對象解析為零人：以系統 SKIP 跳過，不寫入空名單
                addSign(p, { NodeCode: n.NodeCode, RoundId: newRoundId(p, n.NodeCode), SignStatus: 'SKIP', ActorType: 'SYSTEM', SignComment: '簽核對象解析為零人，系統跳過' });
                setNodeStatus(n, 'SKIPPED');
                return proceed(p, n);
            }
            openRound(p, n, users);
            updateCurrent(p, n.NodeCode);
        }
    }
}

/** 節點完成後推進：子節點邊（結案排最後，避免先結案導致其他分支未處理）＋合流邊 */
function proceed(p: WfProcess, n: WfProcessNode) {
    advance(() => proceedImpl(p, n));
}

function proceedImpl(p: WfProcess, n: WfProcessNode) {
    if (p.ProcessStatus !== 'IN_PROGRESS') return;
    childrenOf(p, n.NodeCode)
        .filter((c) => !p.GatewayGroups.some((g) => g.GatewayNodeCode === c.NodeCode && g.SplitNodeCode === n.NodeCode))
        .sort((a, b) => Number(a.NodeType === 'End') - Number(b.NodeType === 'End'))
        .forEach((c) => arrive(p, c));
    p.GatewayGroups.filter((g) => g.WaitNodes.some((w) => w.NodeCode === n.NodeCode)).forEach((g) => tryJoin(p, g));
}

/**
 * 合流判斷：等待節點全部 APPROVED／SKIPPED 才放行。
 * - AND：SKIPPED 只會來自簽核對象解析為零人的系統跳過，視為成功。
 * - XOR：未選取分支的等待節點由條件分歧設為 SKIPPED（不列入判斷），因此等同「選取分支的等待節點皆完成」。
 */
function tryJoin(p: WfProcess, g: WfProcessGatewayGroup) {
    const join = nodeOf(p, g.GatewayNodeCode);
    if (!join || join.NodeStatus !== 'PENDING' || p.ProcessStatus !== 'IN_PROGRESS') return;
    if (!g.WaitNodes.every((w) => ['APPROVED', 'SKIPPED'].includes(nodeOf(p, w.NodeCode)?.NodeStatus ?? ''))) return;
    setNodeStatus(join, 'APPROVED');
    updateCurrent(p, join.NodeCode);
    proceed(p, join);
}

/** 重設範圍：自退回目標沿子節點邊與合流邊找出的所有下游節點（不含退回目標本身） */
function downstream(p: WfProcess, code: string): Set<string> {
    const result = new Set<string>();
    const stack = [code];
    while (stack.length) {
        const c = stack.pop()!;
        const next = [...childrenOf(p, c).map((n) => n.NodeCode), ...p.GatewayGroups.filter((g) => g.WaitNodes.some((w) => w.NodeCode === c)).map((g) => g.GatewayNodeCode)];
        next.forEach((x) => {
            if (x !== code && !result.has(x)) {
                result.add(x);
                stack.push(x);
            }
        });
    }
    return result;
}

/**
 * 發起人關卡目前的 PENDING 是否由退件造成：Start 只會因退件而 PENDING；
 * Initiator 則看最近一次以它為退回目標的 REJECT／TIMEOUT 是否晚於它最近一次 SUBMIT（正常到達時不會有較新的退件）。
 */
export function isRejectReturn(p: WfProcess, n: WfProcessNode): boolean {
    if (n.NodeType === 'Start') return true;
    // SignSeq 依關卡各自編號，跨關卡先後以寫入順序（p.Signs 為 append-only）判斷
    let lastSubmit = -1;
    let lastReject = -1;
    p.Signs.forEach((s, i) => {
        if (s.NodeCode === n.NodeCode && s.SignStatus === 'SUBMIT') lastSubmit = i;
        if ((s.SignStatus === 'REJECT' || s.SignStatus === 'TIMEOUT') && s.RejectToNodeCode === n.NodeCode) lastReject = i;
    });
    return lastReject > lastSubmit;
}

/** 發起人目前待處理的發起人關卡（Start／Initiator 為 PENDING） */
export function initiatorTask(p: WfProcess): { node: WfProcessNode; byReject: boolean } | null {
    if (p.ProcessStatus !== 'IN_PROGRESS') return null;
    const node = p.Nodes.find((n) => (n.NodeType === 'Start' || n.NodeType === 'Initiator') && n.NodeStatus === 'PENDING');
    return node ? { node, byReject: isRejectReturn(p, node) } : null;
}

/** 最終退回目標：RejectNodeCode（NULL 時為 Start）；非簽核關卡或解析為零人時改退回 Start；RejectNotify 例外（零人時只是不通知） */
function resolveRejectTarget(p: WfProcess, n: WfProcessNode): WfProcessNode {
    const start = startNode(p);
    const t = nodeOf(p, n.RejectNodeCode) ?? start;
    if (t.NodeType === 'RejectNotify') return t;
    if (!isHumanNode(t.NodeType)) return start;
    if (t.NodeType !== 'Start' && t.NodeType !== 'Initiator' && resolveAssignees(p, t).length === 0) return start;
    return t;
}

/** 退件交易步驟 1～7（見 WF_ttProcessNode「退件」）；第 7 步僅退回 RejectNotify 時執行 */
function rollback(p: WfProcess, target: WfProcessNode, from: WfProcessNode, closeComment = '流程退件，系統關閉未回應的待簽') {
    advance(() => rollbackImpl(p, target, from, closeComment));
}

function rollbackImpl(p: WfProcess, target: WfProcessNode, from: WfProcessNode, closeComment: string) {
    const range = downstream(p, target.NodeCode);
    const affected = [...p.Nodes.filter((n) => range.has(n.NodeCode)), from];
    // 2. 關閉未回應的待簽
    affected
        .filter((n) => n.NodeStatus === 'PENDING')
        .forEach((n) =>
            openPendings(p, n.NodeCode).forEach((s) =>
                addSign(p, { NodeCode: n.NodeCode, RoundId: s.RoundId, SignStatus: 'WITHDRAW', ActorType: 'SYSTEM', OriginalApproveUser_No: s.OriginalApproveUser_No, PendingSignSeq: s.SignSeq, SignComment: closeComment })
            )
        );
    // 3. 重設節點狀態
    affected.forEach((n) => {
        if (n.NodeStatus !== 'WAITING') setNodeStatus(n, 'WAITING');
    });
    // 4. 啟動退回目標；退回知會改為：解析被知會對象、以新 RoundId 寫入系統 NOTIFY（零人時不通知、不寫事件），不寫指派名單與 PENDING，直接 APPROVED
    const rejectNotify = target.NodeType === 'RejectNotify';
    target.NodeStatus = 'WAITING';
    if (rejectNotify) {
        const users = resolveAssignees(p, target);
        if (users.length) queuedNodeNotifies.push([p, addSign(p, { NodeCode: target.NodeCode, RoundId: newRoundId(p, target.NodeCode), SignStatus: 'NOTIFY', ActorType: 'SYSTEM', SignComment: `${from.NodeName}退件，知會後由下一關重新簽核` }), users]);
        setNodeStatus(target, 'APPROVED');
    } else openRound(p, target, resolveAssignees(p, target));
    // 5. 退回目標位於仍在進行中的分流區段內：合流 Gateway 改回 PENDING 重新等待
    p.GatewayGroups.forEach((g) => {
        if (!range.has(g.SplitNodeCode) && g.SplitNodeCode !== target.NodeCode && range.has(g.GatewayNodeCode) && nodeOf(p, g.SplitNodeCode)?.NodeStatus === 'APPROVED') {
            setNodeStatus(mustNode(p, g.GatewayNodeCode), 'PENDING');
        }
    });
    // 6. 更新 CurrentNodeCode
    updateCurrent(p, target.NodeCode);
    // 7. 自退回知會依一般前進規則推進（須在第 5 步之後，避免合流放行後又被改回 PENDING）
    if (rejectNotify) proceed(p, target);
}

/** 依 PrevNodeCode 由起點廣度優先回填 NodeSeq */
function recalcSeq(p: WfProcess) {
    const order: WfProcessNode[] = [];
    const seen = new Set<string>();
    const queue = p.Nodes.filter((n) => !n.PrevNodeCode);
    while (queue.length) {
        const n = queue.shift()!;
        if (seen.has(n.NodeCode)) continue;
        seen.add(n.NodeCode);
        order.push(n);
        queue.push(...p.Nodes.filter((c) => c.PrevNodeCode === n.NodeCode));
    }
    p.Nodes.filter((n) => !seen.has(n.NodeCode)).forEach((n) => order.push(n));
    order.forEach((n, i) => (n.NodeSeq = i + 1));
    p.Nodes.sort((a, b) => a.NodeSeq - b.NodeSeq);
}

function nextNodeCode(p: WfProcess): string {
    const used = new Set(p.Nodes.map((n) => n.NodeCode));
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const c of letters) if (!used.has(c)) return c;
    for (const a of letters) for (const b of letters) if (!used.has(a + b)) return a + b;
    throw new WfRuleError('關卡數量已達上限（ZZ）');
}

//#endregion

/** 同意／會辦（視同同意）後依 ApproveMode 判斷關卡是否完成：Single／OrSign 一人即完成（其餘席位系統 SKIP），AndSign 需全員 */
function completeIfDone(p: WfProcess, n: WfProcessNode, skipComment: string) {
    const rest = openPendings(p, n.NodeCode);
    if ((n.ApproveMode ?? 'Single') === 'AndSign' && rest.length) return;
    rest.forEach((s) => addSign(p, { NodeCode: n.NodeCode, RoundId: s.RoundId, SignStatus: 'SKIP', ActorType: 'SYSTEM', OriginalApproveUser_No: s.OriginalApproveUser_No, PendingSignSeq: s.SignSeq, SignComment: skipComment }));
    setNodeStatus(n, 'APPROVED');
    proceed(p, n);
}

/** 動態動作對象（DEMO 僅能指定人員）：去重、排除不存在的帳號 */
function dynamicTargets(users: string[]): string[] {
    return [...new Set(users)].filter((u) => !!demoUser(u));
}

/** 建立動態插入節點；RejectNodeCode／逾時設定沿用原關卡 */
function dynamicNode(code: string, name: string, type: 'PRE_ADD' | 'COORDINATE', prev: string | null, from: WfProcessNode, mode: ApproveMode): WfProcessNode {
    return {
        NodeCode: code,
        NodeName: name,
        PrevNodeCode: prev,
        RejectNodeCode: from.RejectNodeCode,
        NodeSeq: 0,
        NodeType: type,
        ApproveMode: mode,
        TimeoutDays: from.TimeoutDays,
        TimeoutAction: from.TimeoutAction,
        IsDigitalSignature: false,
        ConditionJson: null,
        IsDynamicNode: true,
        NodeStatus: 'WAITING',
        GeneratedTime: now(),
        CompleteTime: null
    };
}

//#region 狀態（模擬後端資料庫）

interface RuntimeState {
    /** DEMO 目前登入者 */
    currentUser: string;
    processes: WfProcess[];
    delegates: WfDelegate[];
}

let state: RuntimeState | null = null;
function getState(): RuntimeState {
    if (!state) {
        state = reactive<RuntimeState>({ currentUser: FlowDesignDemoService.currentUser, processes: [], delegates: [] }) as RuntimeState;
        seed(state);
    }
    return state;
}

function defineOf(p: Pick<WfProcess, 'DefineId'>): WfDefineDetail | undefined {
    return FlowDesignDemoService.listDefines().find((d) => d.DefineId === p.DefineId);
}

function versionOf(p: Pick<WfProcess, 'DefineId' | 'DefineVersionNo'>): WfVersion | undefined {
    return defineOf(p)?.Versions.find((v) => v.VersionNo === p.DefineVersionNo);
}

function fieldsOf(p: Pick<WfProcess, 'DefineId' | 'DefineVersionNo'>): WfDefineField[] {
    return [...(versionOf(p)?.Fields ?? [])].sort((a, b) => a.SortSeq - b.SortSeq);
}

function getProcess(id: string): WfProcess | undefined {
    return getState().processes.find((p) => p.Id === id);
}

function mustProcess(id: string): WfProcess {
    const p = getProcess(id);
    if (!p) throw new WfRuleError(`找不到流程 ${id}`);
    return p;
}

//#endregion

//#region 代理人

function delegateState(d: WfDelegate, at = now()): DelegateState {
    if (!d.Enabled) return 'DISABLED';
    if (at < d.StartDate) return 'UPCOMING';
    if (at > d.EndDate) return 'ENDED';
    return 'ACTIVE';
}

/** 目前是否代理中：Enabled 且 now() BETWEEN StartDate AND EndDate，ModuleCode 為 NULL 或指定模組（單層代理） */
function activeDelegation(delegator: string, delegate: string, module = 'WF'): WfDelegate | undefined {
    return getState().delegates.find((d) => d.Delegator_User_No === delegator && d.Delegate_User_No === delegate && (d.ModuleCode === null || d.ModuleCode === module) && delegateState(d) === 'ACTIVE');
}

//#endregion

//#region 對外查詢型別

/** 一筆待處理的席位（本人或代理） */
export interface WfTodo {
    process: WfProcess;
    node: WfProcessNode;
    /** 指派席位（OriginalApproveUser_No） */
    seat: string;
    pending: WfProcessSign;
    /** 代理簽核時為被代理人帳號 */
    delegatedFrom: string | null;
    /** 是否為發起人關卡（Start／Initiator，需修改後送出或取消）；以 byReject 區分正常到達與退件 */
    isReturned: boolean;
    /** 發起人關卡是因退件（或逾時退回）而停在 PENDING；false 表示 Initiator 正常到達 */
    byReject: boolean;
    /** 到達時間＋逾時天數 */
    dueTime: string;
}

/** 待確認知會：被知會人本人尚未確認的 WF_ttProcessSignNotify（不經代理） */
export interface WfPendingNotify {
    process: WfProcess;
    notify: WfProcessSignNotify;
    sign: WfProcessSign;
}

export interface WfHistoryItem {
    process: WfProcess;
    node: WfProcessNode | undefined;
    sign: WfProcessSign;
    isDelegate: boolean;
}

export interface WfNodeSeat {
    user: string;
    /** 該席位本輪最新事件 */
    last: WfProcessSign | undefined;
}

//#endregion

//#region 種子資料

function at(daysBack: number, time: string) {
    const d = new Date();
    d.addDays(-daysBack);
    const [h = 0, m = 0] = time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    clock = d;
}

function seed(s: RuntimeState) {
    const svc = WfRuntimeDemoService;
    const leave = FlowDesignDemoService.listDefines().find((d) => d.OrgCode === 'HR')!.DefineId;
    const purchase = FlowDesignDemoService.listDefines().find((d) => d.OrgCode === 'FN')!.DefineId;
    const day = (n: number) => fmtDateTime(new Date().addDays(n)).slice(0, 10);

    const purchaseValues = (subject: string, amount: number, urgency: string, category: string[], reason: string, attachment = '報價單.pdf') => ({
        Subject: subject,
        Urgency: urgency,
        Amount: amount,
        NeedDate: parseDateTime(day(14)),
        CostOrg: '10',
        Reason: reason,
        Category: category,
        Attachment: attachment
    });
    const leaveValues = (type: string, startDays: number, hours: number, agent: string, reason: string) => ({
        LeaveType: type,
        StartTime: parseDateTime(`${day(startDays)} 09:00`),
        EndTime: parseDateTime(`${day(startDays + Math.max(0, Math.ceil(hours / 8) - 1))} ${hours >= 8 ? '18:00' : `${pad(9 + hours)}:00`}`),
        Hours: hours,
        Agent: agent,
        Reason: reason
    });

    const create = (defineId: string, user: string, subject: string, values: FormEditValues, content: string | null = null) => {
        const p = svc.createDraft(defineId, user);
        svc.saveDraft(p.Id, user, { Subject: subject, Content: content, InitiatorOrg_id: demoUser(user)!.Org_id, values });
        return p;
    };
    const sign = (p: WfProcess, code: string, seat: string, comment: string | null = null, actor = seat, notify: string[] = [], edits?: FormEditValues) => svc.approve(p.Id, code, seat, actor, comment, notify, edits);
    /** 正式送出後，流程停在「發起人處理」（Initiator 正常到達也須發起人送出）；種子資料多數情境由發起人直接確認送出 */
    const send = (p: WfProcess, user: string, comment: string | null = null) => {
        svc.submit(p.Id, user);
        if (initiatorTask(p)) svc.resubmit(p.Id, user, toEditValues(fieldsOf(p), p.FormValues), comment);
    };

    // S1 王小明 請假：已核准（核准後知會人資）
    at(20, '09:10');
    let p = create(leave, 'E10021', '特休假 2 天（家庭旅遊）', leaveValues('ANNUAL', -17, 16, '陳怡君', '家庭旅遊'));
    send(p, 'E10021');
    at(19, '10:25');
    // 核准時知會職務代理人陳怡君（尚未確認）
    sign(p, 'C', 'E30008', '准假，請做好工作交接。', 'E30008', ['E10035']);

    // S7 王小明 請假：送出後撤回
    at(10, '14:00');
    p = create(leave, 'E10021', '事假半天（辦理證件）', leaveValues('PERSONAL', -8, 4, '陳怡君', '至戶政事務所辦理證件'));
    send(p, 'E10021');
    at(10, '16:40');
    svc.withdraw(p.Id, 'E10021', '已改為午休時間辦理，取消請假。');

    // S8 林志豪 採購（8 萬）：已核准，王小明曾於資訊處審核同意
    at(15, '09:30');
    p = create(purchase, 'E20012', '採購申請－人資系統擴充模組', purchaseValues('人資系統擴充模組授權', 80000, 'N', ['SW'], '擴充人資系統線上考核模組授權 1 年。'));
    send(p, 'E20012');
    at(14, '10:05');
    sign(p, 'C', 'E30008', '同意。');
    at(14, '15:20');
    svc.coordinate(p.Id, 'E', 'E50003', 'E50003', ['E60011'], 'Single', '預算科目確認；請總務確認是否已有同類授權可共用。');
    at(14, '17:05');
    sign(p, p.Nodes.find((n) => n.NodeType === 'COORDINATE')!.NodeCode, 'E60011', '無可共用授權，同意採購。');
    at(13, '09:45');
    sign(p, 'F', 'E10021', '授權版本與現行系統相容，同意。', 'E10021', [], { ItSpecCheck: 'STD', ItSpecNote: '授權版本與現行人資系統相容' });
    at(13, '11:10');
    sign(p, 'F', 'E10035');
    at(12, '16:00');
    sign(p, 'I', 'E40017', '核准。', 'E40017', [], { ApprovedAmount: 80000 });

    // S9 林志豪 採購：王小明於資訊處審核退件 → 發起人修改重送 → 目前待經理核決
    at(9, '10:00');
    p = create(purchase, 'E20012', '採購申請－教育訓練筆電', purchaseValues('教育訓練用筆電 2 台', 56000, 'N', ['HW'], '新人教育訓練教室使用。', '報價單_v1.pdf'));
    send(p, 'E20012');
    at(8, '09:20');
    sign(p, 'C', 'E30008');
    at(8, '13:40');
    sign(p, 'E', 'E50003');
    at(7, '10:15');
    // 退件時知會已同意的課長張家瑋，張家瑋隔天確認並留言
    svc.reject(p.Id, 'F', 'E10021', 'E10021', '規格與資訊處標準機型不符，請改選標準機型並更新報價單。', ['E30008']);
    at(7, '14:30');
    {
        const r = p.Signs.filter((x) => x.SignStatus === 'REJECT').at(-1)!;
        svc.confirmNotify(p.Id, r, 'E30008', '了解，重送後我會再確認一次。');
    }
    at(6, '11:00');
    svc.resubmit(p.Id, 'E20012', purchaseValues('教育訓練用筆電 2 台（標準機型）', 62000, 'N', ['HW'], '新人教育訓練教室使用；已改選資訊處標準機型。', '報價單_v2.pdf'), '已改為標準機型並更新報價單。');
    at(5, '09:30');
    svc.preAdd(p.Id, 'C', 'E30008', 'E30008', ['E60011'], 'Single', '請維修處先確認筆電保固與維修方案。');
    at(5, '11:00');
    sign(p, p.Nodes.find((n) => n.NodeType === 'PRE_ADD')!.NodeCode, 'E60011', '保固 3 年含到府維修，可接受。');
    at(5, '13:20');
    sign(p, 'C', 'E30008');
    at(5, '14:00');
    sign(p, 'E', 'E50003');
    at(4, '10:20');
    sign(p, 'F', 'E10021', '規格確認無誤。', 'E10021', [], { ItSpecCheck: 'STD', ItSpecNote: '已改為資訊處標準機型' });
    at(4, '11:05');
    sign(p, 'F', 'E10035');

    // S10 林志豪 請假：直屬主管轉簽給張家瑋後核准
    at(4, '08:50');
    p = create(leave, 'E20012', '病假 1 天', leaveValues('SICK', -3, 8, '黃佩琪', '身體不適就醫'));
    send(p, 'E20012');
    at(3, '09:30');
    svc.transfer(p.Id, 'C', 'E40017', 'E40017', 'E30008', '本人出國期間，請張課長代為核准。');
    at(3, '13:15');
    sign(p, p.Nodes.find((n) => n.NodeType === 'TRANSFER')!.NodeCode, 'E30008', '准假，請好好休息。');

    // S5 王小明 採購：課長退件至發起人處理（待王小明修改重送）
    at(6, '15:30');
    p = create(purchase, 'E10021', '採購申請－機房 UPS 電池更換', purchaseValues('機房 UPS 電池更換', 120000, 'U', ['HW', 'SVC'], '機房 UPS 電池已屆 3 年更換週期，含安裝服務。', '報價單_A廠商.pdf'));
    send(p, 'E10021');
    at(5, '10:10');
    svc.reject(p.Id, 'C', 'E30008', 'E30008', '請補附至少兩家廠商報價單。');

    // S2 黃佩琪 採購：平行審核中，財務處待簽、資訊處會簽陳怡君已同意（待王小明）
    at(3, '11:00');
    p = create(purchase, 'E40017', '採購申請－營運處會議室視訊設備', purchaseValues('會議室視訊設備', 185000, 'N', ['HW', 'SVC'], '營運處 3 樓會議室視訊鏡頭、麥克風與安裝。'));
    send(p, 'E40017');
    at(2, '14:00');
    sign(p, 'C', 'E30008', '同意。');
    at(1, '10:00');
    sign(p, 'F', 'E10035', '設備規格符合資訊處標準。', 'E10035', [], { ItSpecCheck: 'STD' });

    // S3 陳怡君 採購（150 萬、特急）：待課長審核（張家瑋出差，代理人王小明）
    at(1, '16:30');
    p = create(purchase, 'E10035', '採購申請－核心交換器汰換', purchaseValues('核心交換器汰換', 1500000, 'X', ['HW', 'SVC'], '機房核心交換器已停止原廠支援，需於年底前完成汰換。'), '詳細規格請見附件。');
    send(p, 'E10035');

    // S4 林志豪 請假：待直屬主管黃佩琪核准
    at(0, '08:40');
    p = create(leave, 'E20012', '特休假 1 天', leaveValues('ANNUAL', 5, 8, '李雅婷', '私人事務'));
    send(p, 'E20012');

    // S11 王小明 請假：已送出，停在「發起人處理」等待王小明確認內容後送出
    at(0, '09:05');
    p = create(leave, 'E10021', '補休半天（家中水電維修）', leaveValues('PERSONAL', 2, 4, '陳怡君', '家中水電維修需在家'));
    svc.submit(p.Id, 'E10021');

    // S6 王小明 請假：草稿
    at(0, '08:55');
    create(leave, 'E10021', '特休假（草稿）', leaveValues('ANNUAL', 10, 8, '', ''));

    clock = null;

    // 代理人設定
    const t = (n: number, time: string) => `${day(n)} ${time}`;
    s.delegates.push(
        { Id: 1, Delegator_User_No: 'E30008', Delegate_User_No: 'E10021', ModuleCode: 'WF', StartDate: t(-1, '08:00'), EndDate: t(3, '18:00'), Reason: '出差', Enabled: true, update_dt: null, update_user: null, insert_dt: t(-2, '17:20'), insert_user: 'E30008' },
        { Id: 2, Delegator_User_No: 'E10021', Delegate_User_No: 'E10035', ModuleCode: null, StartDate: t(7, '08:00'), EndDate: t(9, '18:00'), Reason: '請假', Enabled: true, update_dt: null, update_user: null, insert_dt: t(-1, '09:00'), insert_user: 'E10021' },
        { Id: 3, Delegator_User_No: 'E10021', Delegate_User_No: 'E10035', ModuleCode: 'WF', StartDate: t(-30, '08:00'), EndDate: t(-28, '18:00'), Reason: '請假', Enabled: true, update_dt: null, update_user: null, insert_dt: t(-32, '10:00'), insert_user: 'E10021' },
        { Id: 4, Delegator_User_No: 'E40017', Delegate_User_No: 'E30008', ModuleCode: 'WF', StartDate: t(-2, '08:00'), EndDate: t(5, '18:00'), Reason: '出差', Enabled: false, update_dt: t(-2, '09:00'), update_user: 'E40017', insert_dt: t(-3, '16:00'), insert_user: 'E40017' }
    );
}

//#endregion

export const WfRuntimeDemoService = {
    get currentUser(): string {
        return getState().currentUser;
    },
    set currentUser(v: string) {
        getState().currentUser = v;
    },

    processes(): WfProcess[] {
        return getState().processes;
    },
    getProcess,
    defineOf,
    versionOf,
    fieldsOf,

    //#region 查詢

    /** 待我簽核：最新一輪尚未回應的 PENDING 席位（本人，或依 SYS_tbDelegate 代理中的被代理人） */
    todos(user: string): WfTodo[] {
        const list: WfTodo[] = [];
        for (const p of getState().processes) {
            if (p.ProcessStatus !== 'IN_PROGRESS') continue;
            for (const n of p.Nodes) {
                if (n.NodeStatus !== 'PENDING' || !isHumanNode(n.NodeType)) continue;
                for (const s of openPendings(p, n.NodeCode)) {
                    const seat = s.OriginalApproveUser_No!;
                    const delegated = seat !== user && !!activeDelegation(seat, user);
                    if (seat !== user && !delegated) continue;
                    const due = parseDateTime(s.SignTime)!;
                    due.addDays(n.TimeoutDays);
                    const isReturned = n.NodeType === 'Start' || n.NodeType === 'Initiator';
                    list.push({ process: p, node: n, seat, pending: s, delegatedFrom: delegated ? seat : null, isReturned, byReject: isReturned && isRejectReturn(p, n), dueTime: fmtDateTime(due) });
                }
            }
        }
        return list.sort((a, b) => a.pending.SignTime.localeCompare(b.pending.SignTime));
    },

    /** 待確認知會：NotifyUser_No = 本人 AND ConfirmTime IS NULL；不列代理（被代理人的知會不由代理人確認）；流程結案或撤回後仍可確認 */
    pendingNotifies(user: string): WfPendingNotify[] {
        const list: WfPendingNotify[] = [];
        for (const p of getState().processes) {
            for (const n of p.Notifies) {
                if (n.NotifyUser_No !== user || n.ConfirmTime) continue;
                const sign = p.Signs.find((s) => s.NodeCode === n.NodeCode && s.RoundId === n.RoundId && s.SignSeq === n.SignSeq);
                if (sign) list.push({ process: p, notify: n, sign });
            }
        }
        return list.sort((a, b) => b.notify.insert_dt.localeCompare(a.notify.insert_dt));
    },

    /** 我的申請：我發起的流程（含草稿） */
    myProcesses(user: string): WfProcess[] {
        return getState()
            .processes.filter((p) => p.InitiatorUser_No === user)
            .sort((a, b) => (b.update_dt ?? b.insert_dt).localeCompare(a.update_dt ?? a.insert_dt));
    },

    /** 簽核歷程：我（本人或代理）執行過的人工事件 */
    history(user: string): WfHistoryItem[] {
        const list: WfHistoryItem[] = [];
        for (const p of getState().processes) {
            for (const s of p.Signs) {
                if (s.ActorType !== 'USER' || s.ApproveUser_No !== user) continue;
                list.push({ process: p, node: nodeOf(p, s.NodeCode), sign: s, isDelegate: s.OriginalApproveUser_No !== s.ApproveUser_No });
            }
        }
        return list.sort((a, b) => b.sign.SignTime.localeCompare(a.sign.SignTime));
    },

    /** 關卡最新一輪的席位與各自最新事件 */
    nodeSeats(p: WfProcess, code: string): WfNodeSeat[] {
        const round = maxRound(p, code);
        if (!round) return [];
        const signs = p.Signs.filter((s) => s.NodeCode === code && s.RoundId === round);
        return p.Assignees.filter((a) => a.NodeCode === code && a.RoundId === round).map((a) => ({
            user: a.ApproveUser_No,
            last: [...signs].reverse().find((s) => s.OriginalApproveUser_No === a.ApproveUser_No)
        }));
    },

    /** 知會／尚未到達關卡的預定對象（依規則解析，顯示用） */
    plannedUsers(p: WfProcess, n: WfProcessNode): string[] {
        return resolveAssignees(p, n);
    },

    /** 目前待處理的關卡與人員（我的申請清單顯示用） */
    currentHandlers(p: WfProcess): { node: WfProcessNode; users: string[] }[] {
        if (p.ProcessStatus !== 'IN_PROGRESS') return [];
        return p.Nodes.filter((n) => n.NodeStatus === 'PENDING' && isHumanNode(n.NodeType)).map((n) => ({ node: n, users: openPendings(p, n.NodeCode).map((s) => s.OriginalApproveUser_No!) }));
    },

    /** 指定使用者在此流程可執行的席位 */
    todosIn(p: WfProcess, user: string): WfTodo[] {
        return WfRuntimeDemoService.todos(user).filter((t) => t.process.Id === p.Id);
    },

    /** 僅 Approve 關卡可發動轉簽／前加簽／會辦／並行加簽（轉簽／前加簽／會辦節點的簽核人只能同意或退件） */
    canExtend(p: WfProcess, code: string): boolean {
        return nodeOf(p, code)?.NodeType === 'Approve';
    },

    /** 轉簽：僅 Approve 關卡，且本輪僅一人（多人關卡禁用轉簽） */
    canTransfer(p: WfProcess, code: string): boolean {
        return WfRuntimeDemoService.canExtend(p, code) && WfRuntimeDemoService.nodeSeats(p, code).length === 1;
    },

    /** 前加簽：僅 Approve 關卡，且不得為條件分歧的分支起點（上一關為 Condition） */
    canPreAdd(p: WfProcess, code: string): boolean {
        const n = nodeOf(p, code);
        return WfRuntimeDemoService.canExtend(p, code) && nodeOf(p, n?.PrevNodeCode ?? null)?.NodeType !== 'Condition';
    },

    /** 本關卡可編輯的表單欄位（WF_ttProcessNodeField）；轉簽／前加簽／會辦節點以外的動態節點不會有資料 */
    editableFields(p: WfProcess, code: string): WfProcessNodeField[] {
        return p.NodeFields.filter((f) => f.NodeCode === code);
    },

    rejectTarget(p: WfProcess, code: string): WfProcessNode | undefined {
        const n = nodeOf(p, code);
        return n ? resolveRejectTarget(p, n) : undefined;
    },

    /** 可發起的流程：已發行版本，且符合 WF_tbDefineInitiatorPermission（零筆＝預設拒絕） */
    launchable(user: string): { define: WfDefineDetail; version: WfVersion }[] {
        const u = demoUser(user);
        return FlowDesignDemoService.listDefines()
            .filter((d) => d.VersionNo !== null)
            .filter((d) =>
                d.Permissions.some(
                    (perm) =>
                        perm.TargetType === 'ALL' || (perm.TargetType === 'USER' && perm.User_No === user) || (perm.TargetType === 'GROUP' && !!u?.Groups.includes(perm.UserGroup_id ?? -1)) || (perm.TargetType === 'ORG' && (perm.Org_id === u?.Org_id || perm.Org_id === 1))
                )
            )
            .map((d) => ({ define: d, version: d.Versions.find((v) => v.VersionNo === d.VersionNo)! }));
    },

    groupLabel(id: number): string {
        return GROUP_OPTIONS.find((g) => g.value === id)?.label ?? String(id);
    },

    //#endregion

    //#region 發起人操作

    /** 建立草稿：比照 SYS_ttIssuedSerialNumber 發號（DocType='WF'，OrgCode 取發起人所屬組織） */
    createDraft(defineId: string, user: string): WfProcess {
        const s = getState();
        const define = FlowDesignDemoService.listDefines().find((d) => d.DefineId === defineId);
        if (!define || define.VersionNo === null) throw new WfRuleError('此流程尚未發行，無法發起');
        const version = define.Versions.find((v) => v.VersionNo === define.VersionNo)!;
        const orgCode = ORG_CODE_BY_ID[demoUser(user)?.Org_id ?? 1] ?? '';
        const d = nowDate();
        const periodKey = fmtRound(d).slice(0, 8);
        const seq = Math.max(0, ...s.processes.filter((p) => p.OrgCode === orgCode && p.PeriodKey === periodKey).map((p) => p.Seq)) + 1;
        const id = formatIssuedCode('WF', orgCode, periodKey, seq);
        s.processes.push({
            DocType: 'WF',
            OrgCode: orgCode,
            PeriodKey: periodKey,
            Seq: seq,
            Id: id,
            DefineId: defineId,
            DefineVersionNo: version.VersionNo,
            BizTableName: null,
            BizDataId: null,
            BizDocNo: null,
            Subject: version.ProcessName,
            Content: null,
            InitiatorUser_No: user,
            InitiatorOrg_id: null,
            CurrentNodeCode: null,
            ProcessStatus: 'DRAFT',
            StartTime: null,
            EndTime: null,
            update_dt: null,
            update_user: null,
            insert_dt: now(),
            insert_user: user,
            FormValues: fromEditValues(version.Fields, defaultEditValues(version.Fields)),
            Nodes: [],
            GatewayGroups: [],
            Approvers: [],
            NodeFields: [],
            Assignees: [],
            Signs: [],
            Notifies: []
        });
        return s.processes[s.processes.length - 1]!;
    },

    /** 儲存草稿（僅 DRAFT 可任意修改） */
    saveDraft(id: string, user: string, data: { Subject: string; Content: string | null; InitiatorOrg_id: number | null; values: FormEditValues }) {
        const p = mustProcess(id);
        if (p.ProcessStatus !== 'DRAFT' || p.InitiatorUser_No !== user) throw new WfRuleError('只有發起人可修改草稿');
        p.Subject = data.Subject;
        p.Content = data.Content;
        p.InitiatorOrg_id = data.InitiatorOrg_id;
        p.FormValues = fromEditValues(fieldsOf(p), data.values);
        p.update_dt = now();
        p.update_user = user;
    },

    deleteDraft(id: string, user: string) {
        const s = getState();
        const i = s.processes.findIndex((p) => p.Id === id && p.ProcessStatus === 'DRAFT' && p.InitiatorUser_No === user);
        if (i >= 0) s.processes.splice(i, 1);
    },

    /** 正式送出：驗證表單、採用目前發行版本，複製關卡／Gateway／簽核規則快照，寫入 Start 指派與 SUBMIT 後推進 */
    submit(id: string, user: string) {
        const p = mustProcess(id);
        if (p.ProcessStatus !== 'DRAFT') throw new WfRuleError('流程已送出');
        if (p.InitiatorUser_No !== user) throw new WfRuleError('只有發起人可送出');
        if (!p.Subject.trim()) throw new WfRuleError('請輸入簽核主旨');
        if (p.InitiatorOrg_id === null) throw new WfRuleError('請選擇發起部門');
        const define = defineOf(p);
        if (!define || define.VersionNo === null) throw new WfRuleError('此流程目前沒有發行中的版本');
        // 送出時 DefineVersionNo 必須等於目前發行版本
        p.DefineVersionNo = define.VersionNo;
        const version = versionOf(p)!;
        const errors = validateForm(fieldsOf(p), toEditValues(fieldsOf(p), p.FormValues));
        if (Object.keys(errors).length) throw new WfRuleError(Object.values(errors).join('、'));

        const t = now();
        p.Nodes = version.Nodes.map((n) => ({
            NodeCode: n.NodeCode,
            NodeName: n.NodeName,
            PrevNodeCode: n.PrevNodeCode,
            RejectNodeCode: n.RejectNodeCode,
            NodeSeq: n.NodeSeq,
            NodeType: n.NodeType,
            ApproveMode: n.ApproveMode,
            TimeoutDays: n.TimeoutDays,
            TimeoutAction: n.TimeoutAction,
            IsDigitalSignature: n.IsDigitalSignature,
            ConditionJson: n.ConditionJson ? JSON.parse(JSON.stringify(n.ConditionJson)) : null,
            IsDynamicNode: false,
            NodeStatus: 'WAITING',
            GeneratedTime: t,
            CompleteTime: null
        }));
        p.GatewayGroups = version.GatewayGroups.filter((g) => g.SplitNodeCode && g.GatewayNodeCode).map((g) => ({
            GatewayGroupCode: g.GatewayGroupCode,
            SplitNodeCode: g.SplitNodeCode!,
            GatewayNodeCode: g.GatewayNodeCode!,
            JoinMode: g.JoinMode,
            WaitNodes: g.WaitNodes.map((w) => ({ ...w }))
        }));
        p.Approvers = version.Nodes.flatMap((n) => n.Approvers.map((a) => ({ ...a, NodeCode: n.NodeCode, Source: 'TEMPLATE' as const, IsActive: true, insert_dt: t, insert_user: user })));
        p.NodeFields = version.Nodes.filter((n) => n.NodeType === 'Approve').flatMap((n) =>
            (n.EditableFields ?? []).map((e) => ({ NodeCode: n.NodeCode, FieldCode: e.FieldCode, IsRequired: e.IsRequired, Source: 'TEMPLATE' as const, insert_dt: t, insert_user: user }))
        );
        p.ProcessStatus = 'IN_PROGRESS';
        p.StartTime = t;
        p.update_dt = t;
        p.update_user = user;

        const start = startNode(p);
        const round = newRoundId(p, start.NodeCode);
        p.Assignees.push({ NodeCode: start.NodeCode, RoundId: round, ApproveUser_No: user, insert_dt: t });
        addSign(p, { NodeCode: start.NodeCode, RoundId: round, SignStatus: 'SUBMIT', ActorType: 'USER', ApproveUser_No: user, OriginalApproveUser_No: user });
        setNodeStatus(start, 'APPROVED');
        p.CurrentNodeCode = start.NodeCode;
        proceed(p, start);
    },

    /** 發起人關卡送出（Initiator 正常到達，或退件至 Start／Initiator 後修改重送）：同一交易覆寫表單、寫入 SUBMIT（指向發起人該輪 PENDING）後推進 */
    resubmit(id: string, user: string, values: FormEditValues, comment: string | null, subject?: string, content?: string | null) {
        const p = mustProcess(id);
        if (p.InitiatorUser_No !== user) throw new WfRuleError('只有發起人可重送');
        const node = p.Nodes.find((n) => (n.NodeType === 'Start' || n.NodeType === 'Initiator') && n.NodeStatus === 'PENDING');
        const pending = node ? openPendings(p, node.NodeCode).find((s) => s.OriginalApproveUser_No === user) : undefined;
        if (p.ProcessStatus !== 'IN_PROGRESS' || !node || !pending) throw new WfRuleError('流程目前不在發起人處理關卡，無法送出');
        const fields = fieldsOf(p);
        const errors = validateForm(fields, values);
        if (Object.keys(errors).length) throw new WfRuleError(Object.values(errors).join('、'));
        if (subject !== undefined) p.Subject = subject;
        if (content !== undefined) p.Content = content;
        p.FormValues = fromEditValues(fields, values);
        p.update_dt = now();
        p.update_user = user;
        addSign(p, { NodeCode: node.NodeCode, RoundId: pending.RoundId, SignStatus: 'SUBMIT', ActorType: 'USER', ApproveUser_No: user, OriginalApproveUser_No: user, PendingSignSeq: pending.SignSeq, SignComment: comment || null });
        setNodeStatus(node, 'APPROVED');
        updateCurrent(p, node.NodeCode);
        proceed(p, node);
    },

    /**
     * 撤回／取消：流程停在發起人關卡（退件）時以發起人的 PENDING 寫入 WITHDRAW；
     * 簽核中撤回時，由系統關閉各關卡未回應的待簽（DEMO 作法，正式版事件寫法待確認）。
     */
    withdraw(id: string, user: string, comment: string | null) {
        const p = mustProcess(id);
        if (p.ProcessStatus !== 'IN_PROGRESS' || p.InitiatorUser_No !== user) throw new WfRuleError('只有發起人可撤回簽核中的流程');
        const own = p.Nodes.filter((n) => n.NodeStatus === 'PENDING')
            .flatMap((n) => openPendings(p, n.NodeCode))
            .find((s) => s.OriginalApproveUser_No === user && ['Start', 'Initiator'].includes(nodeOf(p, s.NodeCode)!.NodeType));
        if (own) {
            addSign(p, { NodeCode: own.NodeCode, RoundId: own.RoundId, SignStatus: 'WITHDRAW', ActorType: 'USER', ApproveUser_No: user, OriginalApproveUser_No: user, PendingSignSeq: own.SignSeq, SignComment: comment || null });
        } else {
            p.Nodes.filter((n) => n.NodeStatus === 'PENDING').forEach((n) =>
                openPendings(p, n.NodeCode).forEach((s) =>
                    addSign(p, { NodeCode: n.NodeCode, RoundId: s.RoundId, SignStatus: 'WITHDRAW', ActorType: 'SYSTEM', OriginalApproveUser_No: s.OriginalApproveUser_No, PendingSignSeq: s.SignSeq, SignComment: `發起人 ${userName(user)} 撤回流程${comment ? `：${comment}` : ''}` })
                )
            );
        }
        finishProcess(p, 'WITHDRAWN');
    },

    //#endregion

    //#region 簽核人操作

    _checkSeat(p: WfProcess, code: string, seat: string, actor: string): WfProcessSign {
        if (p.ProcessStatus !== 'IN_PROGRESS') throw new WfRuleError('流程不在簽核中');
        const pending = openPendings(p, code).find((s) => s.OriginalApproveUser_No === seat);
        if (!pending) throw new WfRuleError('此待簽已被處理或已失效，請重新整理');
        if (actor !== seat && !activeDelegation(seat, actor)) throw new WfRuleError(`您目前不是 ${userName(seat)} 的有效代理人`);
        return pending;
    },

    /**
     * 套用本關卡的表單修改（與同意／會辦同一交易，須在寫入事件之前，讓 FormSnapshot 保存修改後內容）；
     * 未授權欄位有變動、驗證失敗或本關卡必填未填時整筆拒絕。
     */
    _applyNodeEdits(p: WfProcess, code: string, actor: string, edits?: FormEditValues) {
        const fields = fieldsOf(p);
        const r = evaluateNodeEdits(fields, p.FormValues, WfRuntimeDemoService.editableFields(p, code), edits);
        if (Object.keys(r.errors).length) throw new WfRuleError(Object.values(r.errors).join('、'));
        if (!r.changed.length) return;
        p.FormValues = fromEditValues(fields, r.values);
        p.update_dt = now();
        p.update_user = actor;
    },

    /** 同意：Single／OrSign 一人同意即完成（其餘席位系統 SKIP），AndSign 需全員同意；edits 為本關卡可編輯欄位的修改 */
    approve(id: string, code: string, seat: string, actor: string, comment: string | null, notifyUsers: string[] = [], edits?: FormEditValues) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        WfRuntimeDemoService._applyNodeEdits(p, code, actor, edits);
        const sign = addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'APPROVE', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, PendingSignSeq: pending.SignSeq, SignComment: comment || null });
        completeIfDone(p, n, `或簽已由 ${userName(seat)} 同意，系統跳過`);
        attachNotifies(p, sign, notifyUsers);
    },

    /** 退件：退回最終目標並依重設範圍重走 */
    reject(id: string, code: string, seat: string, actor: string, comment: string | null, notifyUsers: string[] = []) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        if (!comment?.trim()) throw new WfRuleError('退件請填寫意見');
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        const target = resolveRejectTarget(p, n);
        const sign = addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'REJECT', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, PendingSignSeq: pending.SignSeq, SignComment: comment, RejectToNodeCode: target.NodeCode });
        rollback(p, target, n);
        attachNotifies(p, sign, notifyUsers);
    },

    /** 轉簽：原關卡改為知會並完成，於其下游插入 TRANSFER 節點由轉簽對象簽核 */
    transfer(id: string, code: string, seat: string, actor: string, toUser: string, comment: string | null, notifyUsers: string[] = []) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        if (!WfRuntimeDemoService.canTransfer(p, code)) throw new WfRuleError('僅原始審核關卡、且本輪只有一位簽核人時可轉簽（轉簽／前加簽／會辦關卡只能同意或退件）');
        if (!toUser || toUser === seat || toUser === actor) throw new WfRuleError('請選擇其他轉簽對象');
        if (!demoUser(toUser)) throw new WfRuleError('轉簽對象不存在');
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        const ts = fmtSeconds(nowDate());
        const sign = addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'TRANSFER', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, PendingSignSeq: pending.SignSeq, SignComment: comment || null, SignTime: ts });

        const newCode = nextNodeCode(p);
        const t = now();
        childrenOf(p, code).forEach((c) => (c.PrevNodeCode = newCode));
        p.GatewayGroups.forEach((g) => g.WaitNodes.forEach((w) => w.NodeCode === code && (w.NodeCode = newCode)));
        p.Nodes.push({
            NodeCode: newCode,
            NodeName: `轉簽－${n.NodeName}`,
            PrevNodeCode: code,
            RejectNodeCode: n.RejectNodeCode,
            NodeSeq: 0,
            NodeType: 'TRANSFER',
            ApproveMode: 'Single',
            TimeoutDays: n.TimeoutDays,
            TimeoutAction: n.TimeoutAction,
            IsDigitalSignature: n.IsDigitalSignature,
            ConditionJson: null,
            IsDynamicNode: true,
            NodeStatus: 'WAITING',
            GeneratedTime: t,
            CompleteTime: null
        });
        p.Approvers.push({ ...newApprover(1), ApproveUser_No: toUser, NodeCode: newCode, Source: 'TRANSFER', IsActive: true, insert_dt: ts, insert_user: actor });
        // 轉簽代替原簽核人處理：複製原關卡的可編輯欄位；原關卡改為知會後其資料列保留但不再使用
        p.NodeFields.push(...p.NodeFields.filter((f) => f.NodeCode === code).map((f) => ({ ...f, NodeCode: newCode, Source: 'TRANSFER' as const, insert_dt: ts, insert_user: actor })));
        n.NodeType = 'Notify';
        n.ApproveMode = null;
        n.IsDigitalSignature = false;
        setNodeStatus(n, 'APPROVED');
        recalcSeq(p);
        const node = mustNode(p, newCode);
        openRound(p, node, [toUser]);
        updateCurrent(p, newCode);
        attachNotifies(p, sign, notifyUsers);
    },

    /**
     * 前加簽：A-B → (加簽)-A-B。同一交易先插入加簽節點（取 A 原 PrevNodeCode，A 改指向加簽節點），
     * 再由 A 寫入 ADD_SIGN（RejectToNodeCode＝加簽節點），並依退件規則退回加簽節點；加簽完成後 A 以新一輪重新簽核。
     */
    preAdd(id: string, code: string, seat: string, actor: string, targets: string[], mode: ApproveMode, comment: string | null, notifyUsers: string[] = []) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        if (!WfRuntimeDemoService.canExtend(p, code)) throw new WfRuleError('轉簽、前加簽、會辦關卡只能同意或退件');
        if (!WfRuntimeDemoService.canPreAdd(p, code)) throw new WfRuleError('條件分歧的分支起點不可前加簽，請改用會辦');
        const users = dynamicTargets(targets);
        if (!users.length) throw new WfRuleError('請選擇至少一位加簽對象');
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        const ts = fmtSeconds(nowDate());
        const newCode = nextNodeCode(p);
        // 1. 先插入加簽節點（RejectToNodeCode 的 FK 非延遲檢查）
        p.Nodes.push(dynamicNode(newCode, `前加簽－${n.NodeName}`, 'PRE_ADD', n.PrevNodeCode, n, users.length > 1 ? mode : 'Single'));
        n.PrevNodeCode = newCode;
        users.forEach((u, i) => p.Approvers.push({ ...newApprover(i + 1), ApproveUser_No: u, NodeCode: newCode, Source: 'PRE_ADD', IsActive: true, insert_dt: ts, insert_user: actor }));
        recalcSeq(p);
        // 2. 再寫 ADD_SIGN 事件
        const sign = addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'ADD_SIGN', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, PendingSignSeq: pending.SignSeq, SignComment: comment || null, RejectToNodeCode: newCode, SignTime: ts });
        // 3. 依退件第 1～6 步退回加簽節點（A 本輪其他未回應的 PENDING 由系統 WITHDRAW 關閉）
        rollback(p, mustNode(p, newCode), n, `${userName(seat)} 前加簽，系統結束本輪其他待簽`);
        attachNotifies(p, sign, notifyUsers);
    },

    /**
     * 會辦（取代原後加簽）：A-B → A-(會辦)-B。COORDINATE 視同該席位同意；新會辦節點一律為 A 的直接下一關，
     * 先前的會辦節點往後推；A 為合流等待節點時等待清單改為會辦節點。
     */
    coordinate(id: string, code: string, seat: string, actor: string, targets: string[], mode: ApproveMode, comment: string | null, notifyUsers: string[] = [], edits?: FormEditValues) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        if (!WfRuntimeDemoService.canExtend(p, code)) throw new WfRuleError('轉簽、前加簽、會辦關卡只能同意或退件');
        const users = dynamicTargets(targets);
        if (!users.length) throw new WfRuleError('請選擇至少一位會辦對象');
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        // 會辦視同同意：可一併修改本關卡授權的欄位
        WfRuntimeDemoService._applyNodeEdits(p, code, actor, edits);
        const ts = fmtSeconds(nowDate());
        const newCode = nextNodeCode(p);
        childrenOf(p, code).forEach((c) => (c.PrevNodeCode = newCode));
        p.GatewayGroups.forEach((g) => g.WaitNodes.forEach((w) => w.NodeCode === code && (w.NodeCode = newCode)));
        p.Nodes.push(dynamicNode(newCode, `會辦－${n.NodeName}`, 'COORDINATE', code, n, users.length > 1 ? mode : 'Single'));
        users.forEach((u, i) => p.Approvers.push({ ...newApprover(i + 1), ApproveUser_No: u, NodeCode: newCode, Source: 'COORDINATE', IsActive: true, insert_dt: ts, insert_user: actor }));
        recalcSeq(p);
        const sign = addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'COORDINATE', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, PendingSignSeq: pending.SignSeq, SignComment: comment || null, SignTime: ts });
        // 視同同意：A 依 ApproveMode 判斷是否完成；未完成（AndSign 尚有他人未簽）時會辦節點維持 WAITING
        completeIfDone(p, n, `或簽已由 ${userName(seat)} 會辦（視同同意），系統跳過`);
        attachNotifies(p, sign, notifyUsers);
    },

    /**
     * 並行加簽：不插入關卡，於本關卡新增規則（PARALLEL_ADD）並以本輪 RoundId 加入簽核人員與 PENDING，ApproveMode 改為 AndSign；
     * 提出者寫入 PARALLEL_ADD 事件（不回應自己的 PENDING，仍須同意或退件）。對象排除本輪既有席位後須至少一人。
     */
    parallelAdd(id: string, code: string, seat: string, actor: string, targets: string[], comment: string | null) {
        const p = mustProcess(id);
        const n = mustNode(p, code);
        if (!WfRuntimeDemoService.canExtend(p, code)) throw new WfRuleError('轉簽、前加簽、會辦關卡只能同意或退件');
        const pending = WfRuntimeDemoService._checkSeat(p, code, seat, actor);
        const current = new Set(WfRuntimeDemoService.nodeSeats(p, code).map((s) => s.user));
        const users = dynamicTargets(targets).filter((u) => !current.has(u));
        if (!users.length) throw new WfRuleError('並行加簽對象皆已是本關卡簽核人，請選擇其他人員');
        const ts = fmtSeconds(nowDate());
        let seq = Math.max(0, ...p.Approvers.filter((a) => a.NodeCode === code).map((a) => a.ApproverSeq));
        users.forEach((u) => p.Approvers.push({ ...newApprover(++seq), ApproveUser_No: u, NodeCode: code, Source: 'PARALLEL_ADD', IsActive: true, insert_dt: ts, insert_user: actor }));
        n.ApproveMode = 'AndSign';
        addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'PARALLEL_ADD', ActorType: 'USER', ApproveUser_No: actor, OriginalApproveUser_No: seat, SignComment: comment || null, SignTime: ts });
        const t = now();
        users.forEach((u) => p.Assignees.push({ NodeCode: code, RoundId: pending.RoundId, ApproveUser_No: u, insert_dt: t }));
        users.forEach((u) => addSign(p, { NodeCode: code, RoundId: pending.RoundId, SignStatus: 'PENDING', ActorType: 'SYSTEM', OriginalApproveUser_No: u }));
    },

    /** 知會關卡最新一次 NOTIFY 事件的知會列（簽核進度顯示用） */
    latestNodeNotifies(p: WfProcess, code: string): WfProcessSignNotify[] {
        const last = [...p.Signs].reverse().find((s) => s.NodeCode === code && s.SignStatus === 'NOTIFY');
        return last ? WfRuntimeDemoService.notifiesOf(p, last) : [];
    },

    /** 某筆簽核動作附帶的知會列 */
    notifiesOf(p: WfProcess, sign: WfProcessSign): WfProcessSignNotify[] {
        return p.Notifies.filter((x) => x.NodeCode === sign.NodeCode && x.RoundId === sign.RoundId && x.SignSeq === sign.SignSeq);
    },

    /** 被知會人確認：只有本人可確認（不經 SYS_tbDelegate），每列只能確認一次，留言僅能於確認時寫入 */
    confirmNotify(id: string, key: Pick<WfProcessSignNotify, 'NodeCode' | 'RoundId' | 'SignSeq'>, user: string, comment: string | null) {
        const p = mustProcess(id);
        const row = p.Notifies.find((x) => x.NodeCode === key.NodeCode && x.RoundId === key.RoundId && x.SignSeq === key.SignSeq && x.NotifyUser_No === user);
        if (!row) throw new WfRuleError('只有被知會人本人可以確認');
        if (row.ConfirmTime) throw new WfRuleError('此知會已確認，不可再變更');
        const t = fmtSeconds(nowDate());
        row.ConfirmTime = t;
        row.ConfirmComment = comment?.trim() || null;
        row.update_dt = t;
        row.update_user = user;
    },

    /** 轉簽／前加簽／會辦／並行加簽事件所指定的對象（顯示用） */
    actionTargets(p: WfProcess, sign: WfProcessSign): string[] {
        if (sign.SignStatus === 'ADD_SIGN') return p.Approvers.filter((a) => a.NodeCode === sign.RejectToNodeCode).map((a) => a.ApproveUser_No ?? '');
        if (!['TRANSFER', 'COORDINATE', 'PARALLEL_ADD'].includes(sign.SignStatus)) return [];
        return p.Approvers.filter((a) => a.Source === sign.SignStatus && a.insert_dt === sign.SignTime && a.insert_user === sign.ApproveUser_No).map((a) => a.ApproveUser_No ?? '');
    },

    //#endregion

    //#region 代理人設定（SYS_tbDelegate）

    delegates(): WfDelegate[] {
        return getState().delegates;
    },

    delegateState,

    /** 新增／修改：不能代理自己、EndDate >= StartDate；重疊時段的合理性由應用層提示 */
    saveDelegate(d: Omit<WfDelegate, 'Id' | 'insert_dt' | 'insert_user' | 'update_dt' | 'update_user'> & { Id: number | null }, user: string): WfDelegate {
        if (d.Delegate_User_No === d.Delegator_User_No) throw new WfRuleError('不能指定自己為代理人');
        if (d.EndDate < d.StartDate) throw new WfRuleError('結束時間不可早於生效時間');
        const list = getState().delegates;
        const t = now();
        const existing = d.Id === null ? undefined : list.find((x) => x.Id === d.Id);
        if (existing) {
            Object.assign(existing, { ...d, Id: existing.Id, update_dt: t, update_user: user });
            return existing;
        }
        const row: WfDelegate = { ...d, Id: Math.max(0, ...list.map((x) => x.Id)) + 1, update_dt: null, update_user: null, insert_dt: t, insert_user: user };
        list.push(row);
        return list[list.length - 1]!;
    },

    /** 提前結束：直接將 EndDate 更新為現在，不另設狀態機 */
    endDelegateNow(id: number, user: string) {
        const d = getState().delegates.find((x) => x.Id === id);
        if (!d) return;
        const t = now();
        d.EndDate = t < d.StartDate ? d.StartDate : t;
        d.update_dt = t;
        d.update_user = user;
    },

    setDelegateEnabled(id: number, enabled: boolean, user: string) {
        const d = getState().delegates.find((x) => x.Id === id);
        if (!d) return;
        d.Enabled = enabled;
        d.update_dt = now();
        d.update_user = user;
    },

    deleteDelegate(id: number) {
        const list = getState().delegates;
        const i = list.findIndex((x) => x.Id === id);
        if (i >= 0) list.splice(i, 1);
    },

    /** 與同一被代理人其他設定的時段重疊提示（同模組或任一方為全模組） */
    overlaps(d: Pick<WfDelegate, 'Delegator_User_No' | 'ModuleCode' | 'StartDate' | 'EndDate'> & { Id: number | null }): WfDelegate[] {
        return getState().delegates.filter(
            (x) => x.Id !== d.Id && x.Enabled && x.Delegator_User_No === d.Delegator_User_No && (x.ModuleCode === null || d.ModuleCode === null || x.ModuleCode === d.ModuleCode) && x.StartDate <= d.EndDate && d.StartDate <= x.EndDate
        );
    },

    /** 代理人本身在該期間也設定了代理（多層代理鏈），DEMO 僅提示、不轉派 */
    chained(d: Pick<WfDelegate, 'Delegate_User_No' | 'StartDate' | 'EndDate'>): WfDelegate[] {
        return getState().delegates.filter((x) => x.Enabled && x.Delegator_User_No === d.Delegate_User_No && x.StartDate <= d.EndDate && d.StartDate <= x.EndDate);
    },

    //#endregion

    now
};

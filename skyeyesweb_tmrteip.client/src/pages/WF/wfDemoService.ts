// 電子簽核樣板（WF/FlowList、WF/FlowDesign）DEMO 假資料與流程圖工具函式。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「電子簽核資料表」中的
// WF_tbDefine / WF_tbDefineProcess / WF_tbDefineNode / WF_tbDefineNodeApprover /
// WF_tbDefineField / WF_tbDefineNodeField / WF_tbDefineInitiatorPermission，之後接上 API 時回傳型別維持不變即可。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { reactive } from 'vue';

//#region 列舉（對應資料表 CHECK 約束）

export type NodeType = 'Start' | 'Approve' | 'Notify' | 'Gateway' | 'Condition' | 'Initiator' | 'RejectNotify' | 'End';
export type ApproveMode = 'Single' | 'AndSign' | 'OrSign';
/** 逾時處理類型；資料表欄位允許 NULL，NULL 代表「不動作」（見 TIMEOUT_ACTION_NONE_LABEL） */
export type TimeoutAction = 'RETURN_TO_INITIATOR' | 'FORWARD_TO_SUPERIOR' | 'AUTO_APPROVE_NEXT';
export type FieldType = 'InputText' | 'InputNumber' | 'Select' | 'MultiSelect' | 'Textarea' | 'DatePicker' | 'FileUpload' | 'Divider';
export type DateMode = 'Date' | 'DateTime' | 'Time';
export type InitiatorTargetType = 'ALL' | 'USER' | 'GROUP' | 'ORG';
/** WF_tbDefineGatewayGroup.JoinMode：AND＝平行分流全數完成後合流；XOR＝條件分歧擇一分支，選取的分支完成即合流 */
export type JoinMode = 'AND' | 'XOR';
/** WF_tbDefineNodeApprover.ApproverType：簽核（Notify／RejectNotify 時為被知會）對象類型 */
export type ApproverType = 'USER' | 'INITIATOR_MGR' | 'INITIATOR_UPPER_MGR' | 'ORG_RANK' | 'ORG_MGR' | 'ORG_ALL';

export interface NodeTypeInfo {
    label: string;
    icon: string;
    /** 流程圖節點色系（Tailwind class，需寫完整字串才會被 Tailwind 掃描產生） */
    boxClass: string;
    iconClass: string;
    /** 是否可配置簽核人／知會對象（WF_tbDefineNodeApprover） */
    hasApprover: boolean;
    /** 是否需指定 ApproveMode */
    hasApproveMode: boolean;
}

export const NODE_TYPES: Record<NodeType, NodeTypeInfo> = {
    Start: { label: '簽核發起', icon: 'pi pi-play-circle', boxClass: 'border-green-500 bg-green-50 dark:bg-green-400/10', iconClass: 'text-green-600', hasApprover: false, hasApproveMode: false },
    Initiator: { label: '發起人處理', icon: 'pi pi-user', boxClass: 'border-sky-500 bg-sky-50 dark:bg-sky-400/10', iconClass: 'text-sky-600', hasApprover: false, hasApproveMode: false },
    Approve: { label: '審核', icon: 'pi pi-check-square', boxClass: 'border-blue-500 bg-blue-50 dark:bg-blue-400/10', iconClass: 'text-blue-600', hasApprover: true, hasApproveMode: true },
    Notify: { label: '知會', icon: 'pi pi-bell', boxClass: 'border-amber-500 bg-amber-50 dark:bg-amber-400/10', iconClass: 'text-amber-600', hasApprover: true, hasApproveMode: false },
    Gateway: { label: '網關', icon: 'pi pi-share-alt', boxClass: 'border-surface-400 bg-surface-100 dark:bg-surface-800', iconClass: 'text-surface-500', hasApprover: false, hasApproveMode: false },
    Condition: { label: '條件分歧', icon: 'pi pi-directions', boxClass: 'border-purple-500 bg-purple-50 dark:bg-purple-400/10', iconClass: 'text-purple-600', hasApprover: false, hasApproveMode: false },
    RejectNotify: { label: '退回知會', icon: 'pi pi-replay', boxClass: 'border-orange-500 bg-orange-50 dark:bg-orange-400/10', iconClass: 'text-orange-600', hasApprover: true, hasApproveMode: false },
    End: { label: '結案', icon: 'pi pi-flag-fill', boxClass: 'border-red-500 bg-red-50 dark:bg-red-400/10', iconClass: 'text-red-600', hasApprover: false, hasApproveMode: false }
};

export const APPROVE_MODES: Record<ApproveMode, string> = {
    Single: '單人',
    AndSign: '會簽（全員同意）',
    OrSign: '或簽（一人同意）'
};

/** TimeoutAction 為 NULL 時的顯示文字：逾時不動作（不自動處理、不寫入 TIMEOUT 事件） */
export const JOIN_MODES: Record<JoinMode, { label: string; short: string; splitLabel: string }> = {
    AND: { label: '全數完成後合流（AND）', short: '合流', splitLabel: '分流開始 Gateway（X）' },
    XOR: { label: '擇一合流（XOR）', short: '擇一合流', splitLabel: '分流條件分歧（X）' }
};

export const TIMEOUT_ACTION_NONE_LABEL = '不動作';

/** 逾時設定是否適用：Start／Initiator 由發起人處理、RejectNotify 不會停在 PENDING，TimeoutAction 必須為 NULL（CHECK ck_wf_tbdefinenode_initiator_timeout） */
export function timeoutApplies(t: NodeType): boolean {
    return t !== 'Start' && t !== 'Initiator' && t !== 'RejectNotify';
}

export interface ApproverTypeInfo {
    label: string;
    /** 解析方式說明（屬性面板提示） */
    hint: string;
    needUser: boolean;
    needOrg: boolean;
    needRank: boolean;
    needLevel: boolean;
}

/** 對象類型與必填欄位（對應 CHECK 約束：只填該類型所需欄位，其餘必須為 NULL） */
export const APPROVER_TYPES: Record<ApproverType, ApproverTypeInfo> = {
    USER: { label: '指定人員', hint: '固定由該帳號簽核；帳號已停用則不產生人員', needUser: true, needOrg: false, needRank: false, needLevel: false },
    INITIATOR_MGR: { label: '發起人主管', hint: '取發起部門的主管；發起人即為主管或該部門未設主管時，往上層單位尋找', needUser: false, needOrg: false, needRank: false, needLevel: false },
    INITIATOR_UPPER_MGR: { label: '發起部門往上某級主管', hint: '從發起部門本身往上，找到第一個指定層級的單位並取其主管；找不到該層級則跳過', needUser: false, needOrg: false, needRank: false, needLevel: true },
    ORG_RANK: { label: '某部門某職級', hint: '該部門（不含下層單位）具該職級有效任職的所有人員；職級須完全相符', needUser: false, needOrg: true, needRank: true, needLevel: false },
    ORG_MGR: { label: '某部門主管', hint: '該部門（不含下層單位）的主管；未設主管則不產生人員', needUser: false, needOrg: true, needRank: false, needLevel: false },
    ORG_ALL: { label: '某部門全體', hint: '該部門（不含下層單位）所有有效任職人員（含兼任）；搭配或簽一人同意即可、會簽須全體同意', needUser: false, needOrg: true, needRank: false, needLevel: false }
};

export const TIMEOUT_ACTIONS: Record<TimeoutAction, string> = {
    RETURN_TO_INITIATOR: '退回發起人',
    FORWARD_TO_SUPERIOR: '轉呈上級主管',
    AUTO_APPROVE_NEXT: '自動通過至下一關'
};

/** 條件分歧（WF_tbDefineNode.ConditionJson）比較運算子 */
export type ConditionOp = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'notIn' | 'contains' | 'empty' | 'notEmpty';

export const CONDITION_OPS: Record<ConditionOp, string> = {
    eq: '等於',
    ne: '不等於',
    gt: '大於',
    gte: '大於等於',
    lt: '小於',
    lte: '小於等於',
    in: '屬於其中之一',
    notIn: '不屬於其中任一',
    contains: '包含文字',
    empty: '為空',
    notEmpty: '不為空'
};

export const FIELD_TYPES: Record<FieldType, string> = {
    InputText: '單行文字',
    InputNumber: '數值',
    Select: '下拉單選',
    MultiSelect: '下拉多選',
    Textarea: '多行文字',
    DatePicker: '日期／時間',
    FileUpload: '檔案上傳',
    Divider: '分割線'
};

export const FIELD_TYPE_ICONS: Record<FieldType, string> = {
    InputText: 'pi pi-pencil',
    InputNumber: 'pi pi-calculator',
    Select: 'pi pi-list',
    MultiSelect: 'pi pi-list-check',
    Textarea: 'pi pi-align-left',
    DatePicker: 'pi pi-calendar',
    FileUpload: 'pi pi-upload',
    Divider: 'pi pi-minus'
};

export const DATE_MODES: Record<DateMode, string> = {
    Date: '日期',
    DateTime: '日期時間',
    Time: '時間'
};

export const TARGET_TYPES: Record<InitiatorTargetType, string> = {
    ALL: '所有啟用使用者',
    USER: '指定人員',
    GROUP: '使用者群組',
    ORG: '組織（含下層）'
};

//#endregion

//#region 資料表型別

/** WF_tbDefine：流程定義主檔／版本索引 */
export interface WfDefine {
    DocType: string;
    /** 歸屬組織代碼（必填，不可為空字串；不代表使用範圍） */
    OrgCode: string;
    PeriodKey: string;
    Seq: number;
    DefineId: string;
    /** 目前正式使用且已發行的版本號；NULL 表示尚未發行 */
    VersionNo: number | null;
    insert_dt: string;
    insert_user: string;
}

/** WF_tbDefineProcess：流程版本 */
export interface WfDefineProcess {
    DefineId: string;
    VersionNo: number;
    ProcessName: string;
    ProcessDesc: string | null;
    Published_dt: string | null;
    Published_user: string | null;
    insert_dt: string;
    insert_user: string;
}

/** WF_tbDefineNode：關卡節點 */
export interface WfDefineNode {
    NodeCode: string;
    NodeName: string;
    PrevNodeCode: string | null;
    RejectNodeCode: string | null;
    NodeSeq: number;
    NodeType: NodeType;
    ApproveMode: ApproveMode | null;
    TimeoutDays: number;
    /** NULL 表示逾時不動作 */
    TimeoutAction: TimeoutAction | null;
    /** 是否數位簽章；true 時同意/退件須以自然人憑證簽章，僅 Approve 節點可為 true */
    IsDigitalSignature: boolean;
    /** 條件分歧規則（jsonb）；僅 Condition 節點必填，其他節點為 NULL */
    ConditionJson: WfNodeCondition | null;
    /** WF_tbDefineNodeApprover（前端以子陣列呈現，ApproverSeq 由 1 起算） */
    Approvers: WfDefineNodeApprover[];
    /** WF_tbDefineNodeField：本關卡簽核人可修改的表單欄位（僅 Approve 可設定；未列出的欄位唯讀） */
    EditableFields: WfDefineNodeField[];
}

/** WF_tbDefineNodeField：關卡 × 欄位對照；IsRequired 為本關卡同意（APPROVE／COORDINATE）時須有值，與欄位本身的 IsRequired 各自獨立 */
export interface WfDefineNodeField {
    FieldCode: string;
    IsRequired: boolean;
}

/** ConditionJson 單一比較條件：以表單欄位 FieldCode 的值（WF_ttProcessFormValue）比較 value */
export interface WfConditionClause {
    field: string;
    op: ConditionOp;
    /** in/notIn 為陣列；empty/notEmpty 不需要；其餘為單一值 */
    value?: string | number | (string | number)[];
}

/** ConditionJson 單一規則：conditions 依 logic（AND 全部成立／OR 任一成立）判斷，成立時走向 to 分支 */
export interface WfConditionRule {
    /** 規則名稱，顯示於流程圖連線 */
    name?: string;
    /** 目標分支：本條件分歧節點的直接下一關 NodeCode */
    to: string;
    logic: 'AND' | 'OR';
    conditions: WfConditionClause[];
}

/** WF_tbDefineNode.ConditionJson：rules 依序判斷，第一個成立的規則決定走向；皆不成立時走 default */
export interface WfNodeCondition {
    rules: WfConditionRule[];
    default: string | null;
}

/** WF_tbDefineNodeApprover：關卡簽核人／知會對象；依 ApproverType 只填該類型所需欄位，其餘為 NULL */
export interface WfDefineNodeApprover {
    ApproverSeq: number;
    ApproverType: ApproverType;
    /** USER：指定人員 */
    ApproveUser_No: string | null;
    /** ORG_RANK／ORG_MGR／ORG_ALL：指定部門（SYS_tbOrg.Id，不含下層單位） */
    ApproveOrg_id: number | null;
    /** ORG_RANK：指定職級（SYS_tcRank.Id） */
    ApproveRank_id: number | null;
    /** INITIATOR_UPPER_MGR：目標單位層級（SYS_tbOrg.OrgLevel 1～7） */
    ApproveOrgLevel: number | null;
}

/** WF_tbDefineGatewayGroupNode：合流 Gateway 前需完成的分支末端節點 */
export interface WfDefineGatewayGroupNode {
    NodeCode: string;
    WaitNodeSeq: number;
}

/** 前端組合：Gateway 群組及其等待端點；AND 的分流點為 Gateway，XOR 的分流點為條件分歧 */
export interface WfDefineGatewayGroup {
    GatewayGroupCode: string;
    SplitNodeCode: string | null;
    GatewayNodeCode: string | null;
    JoinMode: JoinMode;
    WaitNodes: WfDefineGatewayGroupNode[];
}

/** WF_tbDefineField：動態表單欄位 */
export interface WfDefineField {
    FieldCode: string;
    FieldLabel: string;
    FieldType: FieldType;
    DateMode: DateMode | null;
    ColSpan: number;
    ColSpanMd: number | null;
    ColSpanSm: number | null;
    MaxLength: number;
    IsRequired: boolean;
    Placeholder: string | null;
    DefaultValue: string | null;
    MinValue: number | null;
    MaxValue: number | null;
    /** 僅 Select／MultiSelect：選項來源白名單資料表；與 OptionItems 擇一 */
    OptionTable: string | null;
    /** 僅 Select／MultiSelect：自訂選項（jsonb 陣列 [{ value, label }]）；與 OptionTable 擇一 */
    OptionItems: Option[] | null;
    SortSeq: number;
}

/** WF_tbDefineInitiatorPermission：發起權限 */
export interface WfInitiatorPermission {
    Id: number;
    TargetType: InitiatorTargetType;
    User_No: string | null;
    UserGroup_id: number | null;
    Org_id: number | null;
}

/** 流程圖節點外觀覆寫（執行期顯示簽核進度用，見 WfFlowDiagram 的 nodeOverlay） */
export interface WfNodeOverlay {
    boxClass: string;
    iconClass: string;
    /** 取代節點第二行文字 */
    text: string;
    /** 右上角狀態圖示 */
    badgeIcon: string;
    badgeClass: string;
    badgeTitle: string;
}

/** 前端組合：一個流程版本與其關卡、欄位 */
export interface WfVersion extends WfDefineProcess {
    Nodes: WfDefineNode[];
    GatewayGroups: WfDefineGatewayGroup[];
    Fields: WfDefineField[];
}

/** 前端組合：一個流程定義與其所有版本、發起權限 */
export interface WfDefineDetail extends WfDefine {
    Versions: WfVersion[];
    Permissions: WfInitiatorPermission[];
}

//#endregion

//#region 參考資料（正式版由 SYS_tbUser / SYS_tbGroup / SYS_tbOrg / SYS_tcRank 提供）

export interface Option<T = string> {
    label: string;
    value: T;
}

/** 職級（SYS_tcRank）；ORG_RANK 以 Id 完全相符判斷，Level 不作為簽核層級 */
export const RANK_OPTIONS: Option<number>[] = [
    { label: '總經理', value: 1 },
    { label: '處長', value: 2 },
    { label: '經理', value: 3 },
    { label: '課長', value: 4 },
    { label: '代理課長', value: 5 },
    { label: '工程師', value: 6 },
    { label: '承辦', value: 7 }
];

/** 單位層級（SYS_tbOrg.OrgLevel，CHECK 1～7）；INITIATOR_UPPER_MGR 使用 */
export const ORG_LEVEL_OPTIONS: Option<number>[] = [
    { label: '1 董事長級', value: 1 },
    { label: '2 總經理級', value: 2 },
    { label: '3 副總經理級', value: 3 },
    { label: '4 處級（處／稽核室）', value: 4 },
    { label: '5 課級（課／廠／中心）', value: 5 },
    { label: '6 組級（組／段）', value: 6 },
    { label: '7 股級', value: 7 }
];

export const USER_OPTIONS: Option[] = [
    { label: 'E10021 王小明（資訊處）', value: 'E10021' },
    { label: 'E10035 陳怡君（資訊處）', value: 'E10035' },
    { label: 'E20012 林志豪（人資處）', value: 'E20012' },
    { label: 'E30008 張家瑋（工務處）', value: 'E30008' },
    { label: 'E40017 黃佩琪（營運處）', value: 'E40017' },
    { label: 'E50003 李雅婷（財務處）', value: 'E50003' },
    { label: 'E60011 吳建宏（維修處）', value: 'E60011' }
];

export const GROUP_OPTIONS: Option<number>[] = [
    { label: '一般員工', value: 1 },
    { label: '主管', value: 2 },
    { label: '系統管理員', value: 3 },
    { label: '採購人員', value: 4 }
];

export const ORG_OPTIONS: Option<number>[] = [
    { label: '總公司', value: 1 },
    { label: '資訊處', value: 10 },
    { label: '人資處', value: 20 },
    { label: '工務處', value: 30 },
    { label: '營運處', value: 40 },
    { label: '財務處', value: 50 },
    { label: '維修處', value: 60 }
];

/** 歸屬組織 OrgCode（DefineId 第二段，必填）選項；正式版對應 SYS_tbOrg.Code。
 *  歸屬組織只代表流程的負責單位，可發起範圍另由 WF_tbDefineInitiatorPermission 設定 */
export const ORG_CODE_OPTIONS: Option[] = [
    { label: 'IT 資訊處', value: 'IT' },
    { label: 'HR 人資處', value: 'HR' },
    { label: 'EN 工務處', value: 'EN' },
    { label: 'OP 營運處', value: 'OP' },
    { label: 'FN 財務處', value: 'FN' },
    { label: 'MT 維修處', value: 'MT' }
];

/** Select／MultiSelect 欄位 OptionTable 白名單，以及 DEMO 用的選項內容 */
export const OPTION_TABLES: Record<string, Option[]> = {
    SYS_tbCode_LeaveType: [
        { label: '特休', value: 'ANNUAL' },
        { label: '事假', value: 'PERSONAL' },
        { label: '病假', value: 'SICK' },
        { label: '公假', value: 'OFFICIAL' }
    ],
    SYS_tbCode_Urgency: [
        { label: '一般', value: 'N' },
        { label: '急件', value: 'U' },
        { label: '特急', value: 'X' }
    ],
    SYS_tbOrg: ORG_OPTIONS.map((x) => ({ label: x.label, value: String(x.value) }))
};

export function orgLabel(id: number | null): string {
    return ORG_OPTIONS.find((x) => x.value === id)?.label ?? (id === null ? '' : String(id));
}

export function rankLabel(id: number | null): string {
    return RANK_OPTIONS.find((x) => x.value === id)?.label ?? (id === null ? '' : String(id));
}

/** 層級名稱（不含數字前綴，例如「處級（處／稽核室）」） */
export function orgLevelLabel(level: number | null): string {
    return ORG_LEVEL_OPTIONS.find((x) => x.value === level)?.label.replace(/^\d+\s*/, '') ?? (level === null ? '' : `第 ${level} 級`);
}

export function userLabel(no: string | null): string {
    return USER_OPTIONS.find((x) => x.value === no)?.label ?? no ?? '';
}

/** 建立指定類型的空白設定（只保留該類型所需欄位） */
export function newApprover(seq: number, type: ApproverType = 'USER'): WfDefineNodeApprover {
    return { ApproverSeq: seq, ApproverType: type, ApproveUser_No: null, ApproveOrg_id: null, ApproveRank_id: null, ApproveOrgLevel: null };
}

/** 切換對象類型時，清除新類型用不到的欄位（對應 CHECK 約束） */
export function normalizeApprover(a: WfDefineNodeApprover) {
    const info = APPROVER_TYPES[a.ApproverType];
    if (!info.needUser) a.ApproveUser_No = null;
    if (!info.needOrg) a.ApproveOrg_id = null;
    if (!info.needRank) a.ApproveRank_id = null;
    if (!info.needLevel) a.ApproveOrgLevel = null;
}

/** 該類型所需欄位是否都已填寫 */
export function approverComplete(a: WfDefineNodeApprover): boolean {
    const info = APPROVER_TYPES[a.ApproverType];
    return (!info.needUser || !!a.ApproveUser_No) && (!info.needOrg || a.ApproveOrg_id !== null) && (!info.needRank || a.ApproveRank_id !== null) && (!info.needLevel || a.ApproveOrgLevel !== null);
}

/** 用於檢查重複設定的鍵值 */
export function approverKey(a: WfDefineNodeApprover): string {
    return [a.ApproverType, a.ApproveUser_No, a.ApproveOrg_id, a.ApproveRank_id, a.ApproveOrgLevel].join('|');
}

export function approverText(a: WfDefineNodeApprover): string {
    const unset = '（未指定）';
    const org = a.ApproveOrg_id !== null ? orgLabel(a.ApproveOrg_id) : unset;
    switch (a.ApproverType) {
        case 'USER':
            return `人員：${a.ApproveUser_No ? userLabel(a.ApproveUser_No) : unset}`;
        case 'INITIATOR_MGR':
            return '發起人主管';
        case 'INITIATOR_UPPER_MGR':
            return `發起部門往上：${a.ApproveOrgLevel !== null ? orgLevelLabel(a.ApproveOrgLevel) : unset}主管`;
        case 'ORG_RANK':
            return `部門職級：${org}・${a.ApproveRank_id !== null ? rankLabel(a.ApproveRank_id) : unset}`;
        case 'ORG_MGR':
            return `部門主管：${org}`;
        case 'ORG_ALL':
            return `部門全體：${org}`;
    }
}

export function permissionText(p: WfInitiatorPermission): string {
    switch (p.TargetType) {
        case 'ALL':
            return '所有啟用使用者';
        case 'USER':
            return userLabel(p.User_No);
        case 'GROUP':
            return GROUP_OPTIONS.find((x) => x.value === p.UserGroup_id)?.label ?? String(p.UserGroup_id);
        case 'ORG':
            return ORG_OPTIONS.find((x) => x.value === p.Org_id)?.label ?? String(p.Org_id);
    }
}

//#endregion

//#region 表單欄位工具

/** 是否為有選項清單的元件（Select／MultiSelect），選項來源 OptionTable 與 OptionItems 擇一 */
export function isOptionField(type: FieldType): boolean {
    return type === 'Select' || type === 'MultiSelect';
}

/** 欄位的選項清單：自訂 OptionItems 優先，否則取白名單資料表 OptionTable 的內容 */
export function fieldOptions(f: WfDefineField): Option[] {
    return f.OptionItems ?? OPTION_TABLES[f.OptionTable ?? ''] ?? [];
}

/** MultiSelect 值（JSON 陣列字串，如 ["A","B"]）轉陣列；格式不符回傳 null */
export function parseMultiValue(v: string | null): string[] | null {
    if (!v) return [];
    try {
        const arr = JSON.parse(v);
        return Array.isArray(arr) && arr.every((x) => typeof x === 'string') ? arr : null;
    } catch {
        return null;
    }
}

/** MultiSelect 陣列值轉 JSON 陣列字串；空陣列存 NULL */
export function formatMultiValue(arr: string[] | null | undefined): string | null {
    return arr && arr.length ? JSON.stringify(arr) : null;
}

/** 分割線（Divider）：僅供版面分段，以 FieldLabel 為標題；不收集資料、不入快照與條件判斷、不可設為關卡可編輯欄位 */
export function isDivider(f: Pick<WfDefineField, 'FieldType'>): boolean {
    return f.FieldType === 'Divider';
}

/** 會收集資料的欄位（排除分割線） */
export function dataFields<T extends Pick<WfDefineField, 'FieldType'>>(fields: T[]): T[] {
    return fields.filter((f) => !isDivider(f));
}

/** 分割線固定整列寬、非必填、無提示文字與預設值（對應 CHECK ck_wf_tbdefinefield_divider） */
function applyDividerRules(f: WfDefineField) {
    if (!isDivider(f)) return;
    f.ColSpan = 12;
    f.ColSpanMd = f.ColSpanSm = null;
    f.IsRequired = false;
    f.Placeholder = null;
    f.DefaultValue = null;
}

/** 變更元件類型時清除不適用的屬性（對應資料表 CHECK：DateMode／Min/Max／選項來源僅限特定類型，分割線固定版面） */
export function applyFieldTypeChange(f: WfDefineField) {
    f.DateMode = f.FieldType === 'DatePicker' ? (f.DateMode ?? 'Date') : null;
    if (f.FieldType !== 'InputNumber') f.MinValue = f.MaxValue = null;
    if (!isOptionField(f.FieldType)) f.OptionTable = f.OptionItems = null;
    f.DefaultValue = null;
    applyDividerRules(f);
}

/** OptionItems 檢查：至少一筆、value／label 不可空白、value 不可重複 */
function optionItemsError(items: Option[]): string | null {
    if (items.length === 0) return '請至少新增一個選項';
    if (items.some((o) => !o.value?.trim() || !o.label?.trim())) return '選項值與顯示文字皆不可空白';
    const seen = new Set<string>();
    for (const o of items) {
        if (seen.has(o.value)) return `選項值「${o.value}」重複`;
        seen.add(o.value);
    }
    return null;
}

/**
 * 表單欄位檢查，規則同資料表 CHECK 約束：FieldCode 僅限英數底線且同版本唯一、DateMode 僅限 DatePicker、
 * Select／MultiSelect 的 OptionTable 與 OptionItems 恰好擇一、MinValue <= MaxValue；回傳 { 欄位名: 錯誤訊息 }。
 */
export function fieldErrors(f: WfDefineField, fields: WfDefineField[]): Record<string, string> {
    const e: Record<string, string> = {};
    if (!f.FieldCode) e.FieldCode = '請輸入欄位代碼';
    else if (!/^[A-Za-z0-9_]+$/.test(f.FieldCode)) e.FieldCode = '僅限英數與底線';
    else if (fields.some((x) => x !== f && x.FieldCode === f.FieldCode)) e.FieldCode = '欄位代碼已存在';
    if (!f.FieldLabel.trim()) e.FieldLabel = isDivider(f) ? '請輸入分割線標題' : '請輸入顯示名稱';
    if (f.FieldType === 'DatePicker' && !f.DateMode) e.DateMode = '請選擇日期模式';
    if (isOptionField(f.FieldType)) {
        if (f.OptionTable && f.OptionItems) e.OptionTable = '資料表與自訂選項只能擇一';
        else if (f.OptionItems) {
            const msg = optionItemsError(f.OptionItems);
            if (msg) e.OptionItems = msg;
        } else if (!f.OptionTable) e.OptionTable = '請選擇選項來源';
    }
    if (f.FieldType === 'InputNumber' && f.MinValue !== null && f.MaxValue !== null && f.MinValue > f.MaxValue) e.MaxValue = '最大值不可小於最小值';
    if (f.DefaultValue && f.DefaultValue.length > f.MaxLength) e.DefaultValue = `預設值超過長度上限 ${f.MaxLength}`;
    else if (f.DefaultValue && isOptionField(f.FieldType) && !e.OptionTable && !e.OptionItems) {
        const values = new Set(fieldOptions(f).map((o) => o.value));
        const defaults = f.FieldType === 'MultiSelect' ? parseMultiValue(f.DefaultValue) : [f.DefaultValue];
        if (!defaults) e.DefaultValue = '多選預設值須為 JSON 字串陣列，如 ["A","B"]';
        else if (defaults.some((v) => !values.has(v))) e.DefaultValue = '預設值不在選項清單中';
    }
    return e;
}

/** 產生同版本內不重複的欄位代碼：Field1、Field2… */
export function nextFieldCode(fields: WfDefineField[]): string {
    let n = fields.length + 1;
    while (fields.some((f) => f.FieldCode === `Field${n}`)) n++;
    return `Field${n}`;
}

//#endregion

//#region 流程圖工具

/** 依現有代碼產生下一個 NodeCode：A~Z，再 AA~ZZ */
export function nextNodeCode(nodes: WfDefineNode[]): string {
    const used = new Set(nodes.map((n) => n.NodeCode));
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const c of letters) if (!used.has(c)) return c;
    for (const a of letters) for (const b of letters) if (!used.has(a + b)) return a + b;
    throw new Error('關卡數量已達上限（ZZ）');
}

/** 拖曳元件盤的說明文字（Start 每個流程只有一個，不提供拖曳新增） */
export const NODE_TYPE_DESC: Record<NodeType, string> = {
    Start: '流程起點，發起人送出即通過；被退件至此時由發起人修改重送或取消',
    Initiator: '到達時由發起人修改表單後送出才往下走，也可取消；被退件時處理方式相同',
    Approve: '阻塞式關卡，需完成才可推進',
    Notify: '發出通知後直接通過，不等待回覆',
    Gateway: '純邏輯分流／合流點，無簽核人；拖入審核即自動拆成分流＋合流',
    Condition: '依表單欄位條件（JSON）擇一分支前進，其餘分支跳過',
    RejectNotify: '平時直接通過；被指為退回關卡時，退件會知會其對象，再從下一關重走',
    End: '流程終點，系統自動結案'
};

/** 依節點類型建立預設值的新節點（尚未加入清單） */
export function createNode(nodes: WfDefineNode[], type: NodeType, prevNodeCode: string | null): WfDefineNode {
    const info = NODE_TYPES[type];
    return {
        NodeCode: nextNodeCode(nodes),
        NodeName: info.label,
        PrevNodeCode: prevNodeCode,
        // 審核預設退回發起人處理節點；沒有時退回簽核發起（兩者皆由發起人處理退件）
        RejectNodeCode: info.hasApproveMode ? (nodes.find((n) => n.NodeType === 'Initiator')?.NodeCode ?? nodes.find((n) => n.NodeType === 'Start')?.NodeCode ?? null) : null,
        NodeSeq: 0,
        NodeType: type,
        ApproveMode: info.hasApproveMode ? 'Single' : null,
        TimeoutDays: 7,
        // 發起人關卡與退回知會不適用逾時設定
        TimeoutAction: timeoutApplies(type) ? 'RETURN_TO_INITIATOR' : null,
        IsDigitalSignature: false,
        ConditionJson: type === 'Condition' ? { rules: [], default: null } : null,
        Approvers: [],
        EditableFields: []
    };
}

//#region 條件分歧

/** 表單值一律以字串保存（WF_ttProcessFormValue）；兩邊皆可轉為數值時以數值比較，否則以字串比較（日期 YYYY-MM-DD 字串可直接比大小） */
function compareValues(a: string, b: string | number): number {
    const na = Number(a);
    const nb = Number(b);
    if (a.trim() !== '' && String(b).trim() !== '' && !Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return a.localeCompare(String(b));
}

/** MultiSelect 欄位可用的運算子：in（包含任一選項）、notIn（皆不包含）、empty、notEmpty */
export const MULTI_SELECT_OPS: ConditionOp[] = ['in', 'notIn', 'empty', 'notEmpty'];

/** 各欄位類型可用的條件運算子（條件設定畫面依此提供選項，conditionErrors 依此檢查） */
export function conditionOpsFor(type: FieldType): ConditionOp[] {
    switch (type) {
        case 'MultiSelect':
            return MULTI_SELECT_OPS;
        case 'Select':
            return ['eq', 'ne', 'in', 'notIn', 'empty', 'notEmpty'];
        case 'InputNumber':
            return ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'notIn', 'empty', 'notEmpty'];
        case 'DatePicker':
            return ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'empty', 'notEmpty'];
        case 'FileUpload':
            return ['empty', 'notEmpty'];
        case 'Divider':
            return [];
        default:
            return ['eq', 'ne', 'contains', 'in', 'notIn', 'empty', 'notEmpty'];
    }
}

function evalClause(c: WfConditionClause, values: Record<string, string | null | undefined>, fields: WfDefineField[]): boolean {
    const raw = values[c.field];
    const v = raw ?? '';
    const list = Array.isArray(c.value) ? c.value : c.value === undefined ? [] : [c.value];
    // MultiSelect 值為 JSON 陣列字串：in＝已選項目與 value 有交集（包含任一選項），notIn＝完全沒有交集
    if (fields.find((f) => f.FieldCode === c.field)?.FieldType === 'MultiSelect') {
        const selected = parseMultiValue(raw ?? null) ?? [];
        const hit = selected.some((s) => list.some((x) => compareValues(s, x) === 0));
        switch (c.op) {
            case 'empty':
                return selected.length === 0;
            case 'notEmpty':
                return selected.length > 0;
            case 'in':
                return hit;
            case 'notIn':
                return !hit;
            default:
                return false; // 其他運算子不適用於多選，設計時由 conditionErrors 擋下
        }
    }
    switch (c.op) {
        case 'empty':
            return v === '';
        case 'notEmpty':
            return v !== '';
        case 'in':
            return list.some((x) => compareValues(v, x) === 0);
        case 'notIn':
            return !list.some((x) => compareValues(v, x) === 0);
        case 'contains':
            return v.includes(String(c.value ?? ''));
    }
    // 其餘為單值比較；欄位空值不參與大小比較（視為不成立），ne 例外
    if (c.value === undefined || Array.isArray(c.value)) return false;
    if (v === '') return c.op === 'ne';
    const r = compareValues(v, c.value);
    switch (c.op) {
        case 'eq':
            return r === 0;
        case 'ne':
            return r !== 0;
        case 'gt':
            return r > 0;
        case 'gte':
            return r >= 0;
        case 'lt':
            return r < 0;
        case 'lte':
            return r <= 0;
    }
}

/** 依表單值判斷規則是否成立（AND：全部成立；OR：任一成立；沒有條件的規則視為成立）；fields 用於辨識 MultiSelect 欄位 */
export function evaluateRule(rule: WfConditionRule, values: Record<string, string | null | undefined>, fields: WfDefineField[] = []): boolean {
    if (!rule.conditions.length) return true;
    return rule.logic === 'OR' ? rule.conditions.some((c) => evalClause(c, values, fields)) : rule.conditions.every((c) => evalClause(c, values, fields));
}

/**
 * 條件分歧走向判斷（後端簽核引擎須以相同規則實作）：rules 依序判斷，第一個成立的規則決定走向；
 * 皆不成立時走 default；回傳目標分支 NodeCode，無法決定時回傳 null（引擎應視為流程設定錯誤）。
 */
export function evaluateCondition(cond: WfNodeCondition | null, values: Record<string, string | null | undefined>, fields: WfDefineField[] = []): string | null {
    if (!cond) return null;
    return cond.rules.find((r) => evaluateRule(r, values, fields))?.to ?? cond.default ?? null;
}

/**
 * 條件分歧的分支起點被替換時（在「條件分歧 → 分支」連線插入關卡、刪除分支起點等），
 * 將所有規則 to／default 由 oldCode 改指向 newCode，避免規則指到已不是直接下一關的節點。
 */
export function replaceConditionTarget(nodes: WfDefineNode[], oldCode: string, newCode: string): void {
    for (const n of nodes) {
        const c = n.ConditionJson;
        if (n.NodeType !== 'Condition' || !c || !Array.isArray(c.rules)) continue;
        c.rules.forEach((r) => {
            if (r.to === oldCode) r.to = newCode;
        });
        if (c.default === oldCode) c.default = newCode;
    }
}

/** 規則摘要文字（流程圖連線標籤、屬性面板顯示用） */
export function conditionRuleText(rule: WfConditionRule, fields: WfDefineField[] = []): string {
    if (rule.name) return rule.name;
    const label = (code: string) => fields.find((f) => f.FieldCode === code)?.FieldLabel ?? code;
    const valueText = (v: WfConditionClause['value']) => (Array.isArray(v) ? v.join('/') : String(v ?? ''));
    return rule.conditions.map((c) => `${label(c.field)} ${CONDITION_OPS[c.op] ?? c.op}${c.op === 'empty' || c.op === 'notEmpty' ? '' : ` ${valueText(c.value)}`}`).join(rule.logic === 'OR' ? ' 或 ' : ' 且 ') || '（無條件）';
}

/**
 * ConditionJson 結構與內容檢查（設計畫面產生，但資料可能來自舊版或匯入，型別不可信任）：
 * rules／default 結構、運算子、目標必須是本節點的直接下一關、欄位必須存在於表單（fields 有提供時），
 * 以及每個直接下一關都必須被某規則或 default 指到（否則該分支永遠不會被選取）。
 */
/** 條件分歧的候選分支：直接下一關，但不含其擇一合流群組的合流 Gateway（合流 Gateway 的上一關也指向條件分歧） */
export function conditionBranches(node: WfDefineNode, nodes: WfDefineNode[], gatewayGroups: WfDefineGatewayGroup[] = []): WfDefineNode[] {
    const join = gatewayGroups.find((g) => g.SplitNodeCode === node.NodeCode)?.GatewayNodeCode;
    return nodes.filter((n) => n.PrevNodeCode === node.NodeCode && n.NodeCode !== join);
}

export function conditionErrors(node: WfDefineNode, nodes: WfDefineNode[], fields: WfDefineField[] | null = null, gatewayGroups: WfDefineGatewayGroup[] = []): string[] {
    const e: string[] = [];
    const cond = node.ConditionJson as unknown;
    if (!cond || typeof cond !== 'object' || Array.isArray(cond)) return ['條件必須是 JSON 物件 { "rules": [...], "default": "NodeCode" }'];
    const { rules, default: def } = cond as { rules?: unknown; default?: unknown };
    if (!Array.isArray(rules)) return ['條件缺少 rules 陣列'];
    const children = new Set(conditionBranches(node, nodes, gatewayGroups).map((n) => n.NodeCode));
    const targets = new Set<string>();
    const fieldCodes = fields ? new Set(dataFields(fields).map((f) => f.FieldCode)) : null;
    rules.forEach((r: unknown, i) => {
        const no = `規則 ${i + 1}`;
        if (!r || typeof r !== 'object') return e.push(`${no} 格式錯誤`);
        const rule = r as Partial<WfConditionRule>;
        if (typeof rule.to !== 'string' || !rule.to) e.push(`${no} 未指定目標分支 to`);
        else if (!children.has(rule.to)) e.push(`${no} 的目標 ${rule.to} 不是本節點的直接下一關`);
        else targets.add(rule.to);
        if (rule.logic !== 'AND' && rule.logic !== 'OR') e.push(`${no} 的 logic 必須為 AND 或 OR`);
        if (!Array.isArray(rule.conditions)) return e.push(`${no} 缺少 conditions 陣列`);
        rule.conditions.forEach((c: unknown, j) => {
            const at = `${no} 條件 ${j + 1}`;
            const clause = (c ?? {}) as Partial<WfConditionClause>;
            if (typeof clause.field !== 'string' || !clause.field) e.push(`${at} 未指定欄位 field`);
            else if (fieldCodes && !fieldCodes.has(clause.field)) e.push(fields!.some((f) => f.FieldCode === clause.field) ? `${at} 的欄位 ${clause.field} 是分割線，不能作為條件` : `${at} 的欄位 ${clause.field} 不存在於表單`);
            const fieldType = fields?.find((f) => f.FieldCode === clause.field)?.FieldType;
            const isMulti = fieldType === 'MultiSelect';
            if (!clause.op || !(clause.op in CONDITION_OPS)) e.push(`${at} 的運算子 op 無效`);
            else if (isMulti && !MULTI_SELECT_OPS.includes(clause.op)) e.push(`${at} 的欄位 ${clause.field} 為多選，僅可使用 in（包含任一選項）、notIn、empty、notEmpty`);
            else if (fieldType && !conditionOpsFor(fieldType).includes(clause.op)) e.push(`${at} 的欄位 ${clause.field}（${FIELD_TYPES[fieldType]}）不可使用「${CONDITION_OPS[clause.op]}」`);
            else if ((clause.op === 'in' || clause.op === 'notIn') && !Array.isArray(clause.value)) e.push(`${at} 的 ${clause.op} 需以陣列提供 value`);
            else if (!['in', 'notIn', 'empty', 'notEmpty'].includes(clause.op) && (clause.value === undefined || clause.value === null || Array.isArray(clause.value))) e.push(`${at} 需提供單一 value`);
        });
    });
    if (def === undefined || def === null || def === '') e.push('未指定預設分支 default（所有規則皆不成立時的走向）');
    else if (typeof def !== 'string' || !children.has(def)) e.push(`預設分支 ${String(def)} 不是本節點的直接下一關`);
    else targets.add(def);
    if (children.size < 2) e.push('條件分歧至少需要兩個下一關分支');
    children.forEach((c) => {
        if (!targets.has(c)) e.push(`分支 ${c} 沒有被任何規則或預設分支指到，永遠不會被選取`);
    });
    return e;
}

//#endregion

/** code 是否為 ancestor 的下游節點（含自己），用於避免拖曳時把節點接到自己的子樹底下 */
export function isDescendantOrSelf(nodes: WfDefineNode[], code: string, ancestor: string): boolean {
    const byCode = new Map(nodes.map((n) => [n.NodeCode, n]));
    const seen = new Set<string>();
    let cur: string | null = code;
    while (cur && !seen.has(cur)) {
        if (cur === ancestor) return true;
        seen.add(cur);
        cur = byCode.get(cur)?.PrevNodeCode ?? null;
    }
    return false;
}

//#region 關卡可編輯欄位（WF_tbDefineNodeField）

/**
 * 兩個關卡是否可能同時待簽：彼此不是上下游，且最近的共同上游為分流 Gateway，
 * 並且沒有任何一個位於該分流群組的合流之後（合流之後的關卡與分支內關卡為先後關係）。
 * 條件分歧的分支只會走一條，不算同時待簽。
 */
export function mayRunInParallel(nodes: WfDefineNode[], gatewayGroups: WfDefineGatewayGroup[], a: string, b: string): boolean {
    if (a === b || isDescendantOrSelf(nodes, a, b) || isDescendantOrSelf(nodes, b, a)) return false;
    const byCode = new Map(nodes.map((n) => [n.NodeCode, n]));
    const seen = new Set<string>();
    let cur: string | null = byCode.get(a)?.PrevNodeCode ?? null;
    while (cur && !seen.has(cur)) {
        seen.add(cur);
        if (isDescendantOrSelf(nodes, b, cur)) break;
        cur = byCode.get(cur)?.PrevNodeCode ?? null;
    }
    const lca = cur ? byCode.get(cur) : undefined;
    if (!lca || lca.NodeType !== 'Gateway') return false;
    const join = gatewayGroups.find((g) => g.SplitNodeCode === lca.NodeCode)?.GatewayNodeCode;
    return !join || (!isDescendantOrSelf(nodes, a, join) && !isDescendantOrSelf(nodes, b, join));
}

/** 同一欄位在可能同時待簽的兩個關卡都可編輯（後同意者會覆蓋前者）：發行前警示 */
export function nodeFieldParallelConflicts(nodes: WfDefineNode[], gatewayGroups: WfDefineGatewayGroup[], fieldCode: string): [WfDefineNode, WfDefineNode][] {
    const list = nodes.filter((n) => n.NodeType === 'Approve' && n.EditableFields.some((e) => e.FieldCode === fieldCode));
    const pairs: [WfDefineNode, WfDefineNode][] = [];
    list.forEach((x, i) => list.slice(i + 1).forEach((y) => mayRunInParallel(nodes, gatewayGroups, x.NodeCode, y.NodeCode) && pairs.push([x, y])));
    return pairs;
}

/** 設定／取消某關卡的可編輯欄位 */
export function setNodeFieldEditable(node: WfDefineNode, fieldCode: string, on: boolean) {
    const exists = node.EditableFields.some((e) => e.FieldCode === fieldCode);
    if (on && !exists) node.EditableFields.push({ FieldCode: fieldCode, IsRequired: false });
    if (!on && exists) node.EditableFields = node.EditableFields.filter((e) => e.FieldCode !== fieldCode);
}

//#endregion

/**
 * 依流程圖推算分流群組的合流等待端點：由分流 Gateway 的每條分支往下走到分支末端（例如 A→A2、B、C→C2 得 A2、B、C2）。
 * 遇到其他群組的分流 Gateway 時直接跳到其合流 Gateway（巢狀群組以內層合流作為端點）；
 * 知會不阻塞、結案不可作為等待端點，皆不列入。等待端點仍以 WaitNodes 明確保存，此函式只供設計時帶入。
 */
export function branchEndpoints(nodes: WfDefineNode[], gatewayGroups: WfDefineGatewayGroup[], group: WfDefineGatewayGroup): string[] {
    const split = group.SplitNodeCode;
    if (!split) return [];
    const result: string[] = [];
    const seen = new Set<string>([split]);
    const isLeaf = (code: string) => !nodes.some((n) => n.PrevNodeCode === code);
    // 下一關：不含本群組的合流 Gateway，以及沒有後續的知會（不阻塞，不影響分支末端判斷）
    const nextNodes = (code: string) =>
        nodes
            .filter((n) => n.PrevNodeCode === code && n.NodeCode !== group.GatewayNodeCode && !(n.NodeType === 'Notify' && isLeaf(n.NodeCode)))
            .sort((a, b) => a.NodeSeq - b.NodeSeq);

    function walk(node: WfDefineNode) {
        if (seen.has(node.NodeCode)) return;
        seen.add(node.NodeCode);
        const inner = gatewayGroups.find((g) => g !== group && g.SplitNodeCode === node.NodeCode && g.GatewayNodeCode);
        const innerJoin = inner ? nodes.find((n) => n.NodeCode === inner.GatewayNodeCode) : undefined;
        if (innerJoin) return walk(innerJoin);
        const next = nextNodes(node.NodeCode);
        if (next.length) next.forEach(walk);
        else if (node.NodeType !== 'Notify' && node.NodeType !== 'End') result.push(node.NodeCode);
    }

    nextNodes(split).forEach(walk);
    return result;
}

/** 依 PrevNodeCode 由起點做廣度優先排序，回填 NodeSeq（拓撲排序快取）；無法由起點抵達的節點排在最後 */
export function recalcNodeSeq(nodes: WfDefineNode[]): void {
    const order: WfDefineNode[] = [];
    const visited = new Set<string>();
    const queue = nodes.filter((n) => !n.PrevNodeCode);
    while (queue.length) {
        const n = queue.shift()!;
        if (visited.has(n.NodeCode)) continue;
        visited.add(n.NodeCode);
        order.push(n);
        queue.push(...nodes.filter((c) => c.PrevNodeCode === n.NodeCode));
    }
    nodes.filter((n) => !visited.has(n.NodeCode)).forEach((n) => order.push(n));
    order.forEach((n, i) => (n.NodeSeq = i + 1));
    nodes.sort((a, b) => a.NodeSeq - b.NodeSeq);
}

/** 知會類節點（Notify／RejectNotify）：WF_tbDefineNodeApprover 表示被知會對象 */
export function isNotifyType(t: NodeType): boolean {
    return t === 'Notify' || t === 'RejectNotify';
}

/** 由 from 沿 PrevNodeCode 往下到 to 的路徑上（不含兩端）是否有簽核關卡；from 須為 to 的上游 */
function hasSignerBetween(nodes: WfDefineNode[], from: string, to: string): boolean {
    const byCode = new Map(nodes.map((n) => [n.NodeCode, n]));
    let cur = byCode.get(to)?.PrevNodeCode ?? null;
    const seen = new Set<string>();
    while (cur && cur !== from && !seen.has(cur)) {
        seen.add(cur);
        const n = byCode.get(cur);
        if (!n) return false;
        if (n.NodeType === 'Approve' || n.NodeType === 'Initiator') return true;
        // 合流 Gateway 的上一關指向分流點，分支上的關卡不在這條路徑上：有簽核關卡的分支即視為有
        const g = n.NodeType === 'Gateway' ? nodes.filter((x) => x.PrevNodeCode === n.PrevNodeCode && x.NodeCode !== n.NodeCode) : [];
        if (g.some((b) => nodes.some((x) => (x.NodeType === 'Approve' || x.NodeType === 'Initiator') && isDescendantOrSelf(nodes, x.NodeCode, b.NodeCode) && !isDescendantOrSelf(nodes, x.NodeCode, n.NodeCode)))) return true;
        cur = n.PrevNodeCode;
    }
    return false;
}

export interface FlowIssue {
    severity: 'error' | 'warn';
    nodeCode: string | null;
    message: string;
}

/**
 * 流程可完成性與設定檢查。資料庫允許循環，是否修正與發行由流程設計師決定，
 * 因此這裡只產生提示，不阻擋發行（error 級別會在發行前再次確認）。
 */
export function analyzeFlow(nodes: WfDefineNode[], gatewayGroups: WfDefineGatewayGroup[] = [], fields: WfDefineField[] | null = null): FlowIssue[] {
    const issues: FlowIssue[] = [];
    const byCode = new Map(nodes.map((n) => [n.NodeCode, n]));
    const starts = nodes.filter((n) => n.NodeType === 'Start');
    const roots = nodes.filter((n) => !n.PrevNodeCode);
    /** 節點是否位於群組的分流與合流之間（不含分流、合流本身） */
    const insideGroup = (code: string, g: WfDefineGatewayGroup) =>
        !!g.SplitNodeCode && !!g.GatewayNodeCode && code !== g.SplitNodeCode && isDescendantOrSelf(nodes, code, g.SplitNodeCode) && !isDescendantOrSelf(nodes, code, g.GatewayNodeCode);

    if (starts.length !== 1) issues.push({ severity: 'error', nodeCode: null, message: `流程必須有且只有一個「簽核發起」節點（目前 ${starts.length} 個）` });
    if (!nodes.some((n) => n.NodeType === 'End')) issues.push({ severity: 'error', nodeCode: null, message: '流程沒有「結案」節點' });
    roots.filter((n) => n.NodeType !== 'Start').forEach((n) => issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」沒有上一關卡，且不是簽核發起節點` }));

    for (const n of nodes) {
        const info = NODE_TYPES[n.NodeType];
        if (!n.NodeName.trim()) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `關卡 ${n.NodeCode} 未輸入名稱` });
        if (info.hasApprover && n.Approvers.some((a) => !approverComplete(a))) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」有未填完整的簽核對象設定（依對象類型需指定人員、部門、職級或層級）` });
        const targets = n.Approvers.filter(approverComplete).map(approverKey);
        if (new Set(targets).size !== targets.length) issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `「${n.NodeName}」有重複的簽核對象設定` });
        if (n.PrevNodeCode && !byCode.has(n.PrevNodeCode)) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的上一關卡 ${n.PrevNodeCode} 不存在` });
        if (n.RejectNodeCode && !byCode.has(n.RejectNodeCode)) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的退回關卡 ${n.RejectNodeCode} 不存在` });
        if (n.NodeType === 'Gateway' && n.RejectNodeCode) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `網關「${n.NodeName}」不可設定退回關卡` });
        if (n.RejectNodeCode && byCode.get(n.RejectNodeCode)?.NodeType === 'Gateway') issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的退回關卡不可為網關` });
        if (n.NodeType === 'Condition') {
            if (n.RejectNodeCode) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `條件分歧「${n.NodeName}」不可設定退回關卡` });
            conditionErrors(n, nodes, fields, gatewayGroups).forEach((message) => issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `條件分歧「${n.NodeName}」：${message}` }));
            // 群組內的條件分歧須自成擇一合流群組：未選取的分支不可作為外層群組的等待節點，分支也不可在群組內結案
            const outer = gatewayGroups.find((g) => insideGroup(n.NodeCode, g));
            if (outer && !gatewayGroups.some((g) => g.SplitNodeCode === n.NodeCode && g.JoinMode === 'XOR')) {
                issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `條件分歧「${n.NodeName}」位於群組 ${outer.GatewayGroupCode} 內，須建立擇一合流（XOR）群組，讓各分支先合流再回到 ${outer.GatewayGroupCode}` });
            }
        } else if (n.ConditionJson) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」不是條件分歧節點，不可設定條件` });
        if (n.NodeType === 'RejectNotify') {
            // 退回知會本身沒有簽核人，不會退件；只在被其他關卡指為退回關卡時作用
            if (n.RejectNodeCode) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `退回知會「${n.NodeName}」不可設定退回關卡` });
            const rejecters = nodes.filter((x) => x.RejectNodeCode === n.NodeCode);
            if (!rejecters.length) issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `退回知會「${n.NodeName}」沒有被任何關卡指為退回關卡，永遠不會作用` });
            rejecters
                .filter((x) => isDescendantOrSelf(nodes, x.NodeCode, n.NodeCode) && !hasSignerBetween(nodes, n.NodeCode, x.NodeCode))
                .forEach((x) => issues.push({ severity: 'warn', nodeCode: x.NodeCode, message: `「${x.NodeName}」退回「${n.NodeName}」時，兩者之間沒有其他簽核關卡，退件後由「${x.NodeName}」自己重新簽核` }));
        }
        if (n.RejectNodeCode && byCode.get(n.RejectNodeCode)?.NodeType === 'RejectNotify' && !isDescendantOrSelf(nodes, n.NodeCode, n.RejectNodeCode)) {
            issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的退回關卡「${byCode.get(n.RejectNodeCode)!.NodeName}」是退回知會，必須位於本關卡的上游` });
        }
        if (n.RejectNodeCode && byCode.get(n.RejectNodeCode)?.NodeType === 'Condition') issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的退回關卡不可為條件分歧` });
        if (!timeoutApplies(n.NodeType) && n.TimeoutAction) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」（${info.label}）不適用逾時處理，請設為「${TIMEOUT_ACTION_NONE_LABEL}」` });
        if (n.NodeType === 'Start' && n.PrevNodeCode) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: '簽核發起節點不可設定上一關卡' });
        if (info.hasApproveMode && !n.ApproveMode) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」未指定過關規則` });
        if (info.hasApprover && n.Approvers.length === 0) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」尚未設定${isNotifyType(n.NodeType) ? '知會對象' : '簽核人'}` });
        if (n.ApproveMode === 'Single' && n.Approvers.length > 1) issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `「${n.NodeName}」為單人關卡，但設定了 ${n.Approvers.length} 筆簽核人` });
        if (n.NodeType === 'End') {
            const g = gatewayGroups.find((group) => insideGroup(n.NodeCode, group));
            if (g) issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `結案「${n.NodeName}」位於群組 ${g.GatewayGroupCode} 的分支內；分支須於合流後才可結案` });
        }
        if (n.NodeType === 'End' && nodes.some((c) => c.PrevNodeCode === n.NodeCode)) issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `結案節點「${n.NodeName}」之後還有關卡` });

        // 葉節點（沒有下一關）除了結案與知會（非阻塞分支）外，都會讓流程停在該處
        const isLeaf = !nodes.some((c) => c.PrevNodeCode === n.NodeCode);
        const isGatewayWaitEndpoint = gatewayGroups.some((group) => group.WaitNodes.some((waitNode) => waitNode.NodeCode === n.NodeCode));
        if (isLeaf && !isGatewayWaitEndpoint && n.NodeType !== 'End' && n.NodeType !== 'Notify') issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `「${n.NodeName}」之後沒有下一關，流程可能無法抵達結案` });
    }

    // 由起點沿 PrevNodeCode 反向展開，找出無法抵達的節點（例如自成循環）
    const reachable = new Set<string>();
    const stack = starts.map((n) => n.NodeCode);
    while (stack.length) {
        const code = stack.pop()!;
        if (reachable.has(code)) continue;
        reachable.add(code);
        nodes.filter((c) => c.PrevNodeCode === code).forEach((c) => stack.push(c.NodeCode));
    }
    nodes.filter((n) => !reachable.has(n.NodeCode) && n.PrevNodeCode).forEach((n) => issues.push({ severity: 'warn', nodeCode: n.NodeCode, message: `「${n.NodeName}」無法從簽核發起節點抵達（可能形成循環）` }));

    const groupsBySplit = new Set<string>();
    const groupsByJoin = new Set<string>();
    for (const split of nodes.filter((node) => node.NodeType === 'Gateway')) {
        const branches = nodes.filter((node) => node.PrevNodeCode === split.NodeCode && node.NodeType !== 'Notify');
        if (branches.length > 1 && !gatewayGroups.some((group) => group.SplitNodeCode === split.NodeCode)) {
            issues.push({ severity: 'error', nodeCode: split.NodeCode, message: `分流 Gateway「${split.NodeName}」有多個平行分支，尚未建立 Gateway 群組` });
        }
    }

    for (const group of gatewayGroups) {
        const split = group.SplitNodeCode ? byCode.get(group.SplitNodeCode) : undefined;
        const join = group.GatewayNodeCode ? byCode.get(group.GatewayNodeCode) : undefined;
        const splitType: NodeType = group.JoinMode === 'XOR' ? 'Condition' : 'Gateway';
        if (!split || split.NodeType !== splitType) {
            issues.push({ severity: 'error', nodeCode: group.SplitNodeCode, message: `Gateway 群組 ${group.GatewayGroupCode}（${JOIN_MODES[group.JoinMode].label}）未指定有效的${group.JoinMode === 'XOR' ? '分流條件分歧' : '分流 Gateway'}` });
        }
        if (!join || join.NodeType !== 'Gateway') issues.push({ severity: 'error', nodeCode: group.GatewayNodeCode, message: `Gateway 群組 ${group.GatewayGroupCode} 未指定有效的合流 Gateway` });
        if (group.SplitNodeCode && group.GatewayNodeCode && group.SplitNodeCode === group.GatewayNodeCode) {
            issues.push({ severity: 'error', nodeCode: group.SplitNodeCode, message: `Gateway 群組 ${group.GatewayGroupCode} 的分流與合流節點不可相同` });
        }
        if (split) {
            if (groupsBySplit.has(split.NodeCode)) issues.push({ severity: 'error', nodeCode: split.NodeCode, message: `分流 Gateway「${split.NodeName}」已屬於其他群組` });
            groupsBySplit.add(split.NodeCode);
        }
        if (join) {
            if (groupsByJoin.has(join.NodeCode)) issues.push({ severity: 'error', nodeCode: join.NodeCode, message: `合流 Gateway「${join.NodeName}」已屬於其他群組` });
            groupsByJoin.add(join.NodeCode);
            if (group.SplitNodeCode && join.PrevNodeCode !== group.SplitNodeCode) {
                issues.push({ severity: 'error', nodeCode: join.NodeCode, message: `合流 Gateway「${join.NodeName}」的上一關必須指向此群組的分流 Gateway` });
            }
        }
        if (group.WaitNodes.length === 0) {
            issues.push({ severity: 'error', nodeCode: join?.NodeCode ?? null, message: `Gateway 群組 ${group.GatewayGroupCode} 尚未設定任何等待節點` });
        }

        const branchCodes = new Set<string>();
        const endpointCodes = new Set<string>();
        for (const waitNode of group.WaitNodes) {
            const endpoint = byCode.get(waitNode.NodeCode);
            if (!endpoint) {
                issues.push({ severity: 'error', nodeCode: null, message: `Gateway 群組 ${group.GatewayGroupCode} 的等待節點 ${waitNode.NodeCode} 不存在` });
                continue;
            }
            if (endpointCodes.has(endpoint.NodeCode)) issues.push({ severity: 'error', nodeCode: endpoint.NodeCode, message: `Gateway 群組 ${group.GatewayGroupCode} 重複設定等待節點` });
            endpointCodes.add(endpoint.NodeCode);
            if (endpoint.NodeCode === group.SplitNodeCode || endpoint.NodeCode === group.GatewayNodeCode) {
                issues.push({ severity: 'error', nodeCode: endpoint.NodeCode, message: `Gateway 群組 ${group.GatewayGroupCode} 的等待節點不可是分流或合流 Gateway` });
                continue;
            }
            if (!split || !isDescendantOrSelf(nodes, endpoint.NodeCode, split.NodeCode)) {
                issues.push({ severity: 'error', nodeCode: endpoint.NodeCode, message: `等待節點「${endpoint.NodeName}」不屬於分流 Gateway「${split?.NodeName ?? group.SplitNodeCode}」的下游分支` });
                continue;
            }
            if (join && isDescendantOrSelf(nodes, endpoint.NodeCode, join.NodeCode)) {
                issues.push({ severity: 'error', nodeCode: endpoint.NodeCode, message: `等待節點「${endpoint.NodeName}」位於合流 Gateway 之後` });
                continue;
            }
            const hasBlockingChildren = nodes.some((child) => child.PrevNodeCode === endpoint.NodeCode && child.NodeType !== 'Notify');
            const isNestedJoin = gatewayGroups.some((candidate) => candidate !== group && candidate.GatewayNodeCode === endpoint.NodeCode);
            if (hasBlockingChildren && !isNestedJoin) {
                issues.push({ severity: 'error', nodeCode: endpoint.NodeCode, message: `等待節點「${endpoint.NodeName}」不是分支末端；請選擇該分支完成端點` });
                continue;
            }

            let current: WfDefineNode | undefined = endpoint;
            const seen = new Set<string>();
            while (current && current.PrevNodeCode && !seen.has(current.NodeCode)) {
                seen.add(current.NodeCode);
                if (current.PrevNodeCode === group.SplitNodeCode) {
                    branchCodes.add(current.NodeCode);
                    break;
                }
                current = byCode.get(current.PrevNodeCode);
            }
        }

        if (split && join && split.NodeCode !== join.NodeCode) {
            const expectedBranches = nodes.filter((node) => node.PrevNodeCode === split.NodeCode && node.NodeCode !== join.NodeCode && node.NodeType !== 'Notify');
            for (const branch of expectedBranches) {
                if (!branchCodes.has(branch.NodeCode)) {
                    issues.push({ severity: 'error', nodeCode: branch.NodeCode, message: `分支「${branch.NodeName}」尚未設定對應的合流等待端點` });
                }
            }
        }
    }

    // 關卡可編輯欄位：僅審核關卡可設定、須指向本版本欄位；平行分支同時可編輯同一欄位時警示
    for (const n of nodes) {
        if (n.EditableFields.length && n.NodeType !== 'Approve') issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」不是審核關卡，不可設定可編輯欄位` });
        if (fields) n.EditableFields.filter((e) => fields.some((f) => f.FieldCode === e.FieldCode && isDivider(f))).forEach((e) => issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的可編輯欄位 ${e.FieldCode} 是分割線，不可編輯` }));
        if (fields) n.EditableFields.filter((e) => !fields.some((f) => f.FieldCode === e.FieldCode)).forEach((e) => issues.push({ severity: 'error', nodeCode: n.NodeCode, message: `「${n.NodeName}」的可編輯欄位 ${e.FieldCode} 不存在於表單` }));
    }
    for (const f of fields ?? []) {
        for (const [x, y] of nodeFieldParallelConflicts(nodes, gatewayGroups, f.FieldCode)) {
            issues.push({ severity: 'warn', nodeCode: y.NodeCode, message: `欄位「${f.FieldLabel}」在平行分支「${x.NodeName}」與「${y.NodeName}」都可編輯，兩邊同意時會互相覆蓋（以後同意者為準）` });
        }
    }

    return issues;
}

//#endregion

//#region DEMO 資料

function daysAgo(n: number, time = '09:00'): string {
    return `${new Date().addDays(-n).format('yyyy-MM-dd')} ${time}`;
}

function periodKey(n: number): string {
    return new Date().addDays(-n).format('yyyyMMdd');
}

/**
 * 依 database_schema.md「編號字串格式」組出編號（與 DefineId 等資料庫計算欄位一致）：
 * {DocType}-{OrgCode}-{YYYYMMDD}-{Seq}；Seq 左補零 4 碼（超過 9999 不截斷），OrgCode 為空字串時省略該段。
 * 例：WFD-20260702-0001、PA-RD-20260911-0042
 */
export function formatIssuedCode(docType: string, orgCode: string, periodKey: string, seq: number | string): string {
    const seqText = typeof seq === 'number' ? String(seq).padStart(4, '0') : seq;
    return [docType, orgCode, periodKey, seqText].filter((part) => part !== '').join('-');
}

type NodeSeed = [code: string, name: string, type: NodeType, prev: string | null, reject: string | null, mode: ApproveMode | null, approvers: Partial<WfDefineNodeApprover>[], condition?: WfNodeCondition];

function buildNodes(seeds: NodeSeed[]): WfDefineNode[] {
    const nodes = seeds.map<WfDefineNode>(([code, name, type, prev, reject, mode, approvers, condition]) => ({
        NodeCode: code,
        NodeName: name,
        PrevNodeCode: prev,
        RejectNodeCode: reject,
        NodeSeq: 0,
        NodeType: type,
        ApproveMode: mode,
        TimeoutDays: 7,
        TimeoutAction: timeoutApplies(type) ? 'RETURN_TO_INITIATOR' : null,
        IsDigitalSignature: false,
        ConditionJson: condition ?? null,
        Approvers: approvers.map((a, i) => ({ ...newApprover(i + 1), ...a })),
        EditableFields: []
    }));
    recalcNodeSeq(nodes);
    return nodes;
}

function field(seq: number, code: string, label: string, type: FieldType, extra: Partial<WfDefineField> = {}): WfDefineField {
    const f: WfDefineField = {
        FieldCode: code,
        FieldLabel: label,
        FieldType: type,
        DateMode: type === 'DatePicker' ? 'Date' : null,
        ColSpan: 6,
        ColSpanMd: null,
        ColSpanSm: null,
        MaxLength: 200,
        IsRequired: false,
        Placeholder: null,
        DefaultValue: null,
        MinValue: null,
        MaxValue: null,
        OptionTable: null,
        OptionItems: null,
        SortSeq: seq,
        ...extra
    };
    applyDividerRules(f);
    return f;
}

/** DEMO 分割線欄位（SortSeq 由 renumber 重新編號） */
function divider(code: string, title: string): WfDefineField {
    return field(0, code, title, 'Divider');
}

/** 依陣列順序重新編號 SortSeq（由 1 起算） */
function renumber(fields: WfDefineField[]): WfDefineField[] {
    fields.forEach((f, i) => (f.SortSeq = i + 1));
    return fields;
}

/** 設定關卡可編輯欄位（WF_tbDefineNodeField） */
function setEditable(nodes: WfDefineNode[], code: string, items: [fieldCode: string, required: boolean][]): WfDefineNode[] {
    nodes.find((n) => n.NodeCode === code)!.EditableFields = items.map(([FieldCode, IsRequired]) => ({ FieldCode, IsRequired }));
    return nodes;
}

function purchaseNodes(): WfDefineNode[] {
    const nodes = buildNodes([
        ['A', '簽核發起', 'Start', null, null, null, []],
        ['B', '發起人處理', 'Initiator', 'A', null, null, []],
        ['C', '課長審核', 'Approve', 'B', 'B', 'Single', [{ ApproverType: 'ORG_RANK', ApproveOrg_id: 30, ApproveRank_id: 4 }]],
        ['D', '分流', 'Gateway', 'C', null, null, []],
        ['E', '財務處審核', 'Approve', 'D', 'B', 'OrSign', [{ ApproverType: 'ORG_ALL', ApproveOrg_id: 50 }]],
        ['F', '資訊處審核', 'Approve', 'D', 'B', 'AndSign', [{ ApproverType: 'USER', ApproveUser_No: 'E10021' }, { ApproverType: 'USER', ApproveUser_No: 'E10035' }]],
        ['G', '知會總務處', 'Notify', 'D', null, null, [{ ApproverType: 'ORG_MGR', ApproveOrg_id: 60 }]],
        ['H', '合流', 'Gateway', 'D', null, null, []],
        ['I', '經理核決', 'Approve', 'H', 'C', 'Single', [{ ApproverType: 'ORG_MGR', ApproveOrg_id: 40 }]],
        // 條件分歧：預估金額 ≥ 100 萬或特急件，加簽總經理核決；其餘直接結案
        [
            'J',
            '金額判斷',
            'Condition',
            'I',
            null,
            null,
            [],
            {
                rules: [
                    {
                        name: '金額≥100萬或特急',
                        to: 'K',
                        logic: 'OR',
                        conditions: [
                            { field: 'Amount', op: 'gte', value: 1000000 },
                            { field: 'Urgency', op: 'eq', value: 'X' }
                        ]
                    }
                ],
                default: 'M'
            }
        ],
        ['K', '總經理核決', 'Approve', 'J', 'C', 'Single', [{ ApproverType: 'INITIATOR_UPPER_MGR', ApproveOrgLevel: 2 }]],
        ['L', '結案', 'End', 'K', null, null, []],
        ['M', '結案', 'End', 'J', null, null, []]
    ]);
    // 關卡可編輯欄位：課長可修正金額與需求日期；資訊處須填規格審查結果；經理須填核定金額
    setEditable(nodes, 'C', [
        ['Amount', false],
        ['NeedDate', false]
    ]);
    setEditable(nodes, 'F', [
        ['ItSpecCheck', true],
        ['ItSpecNote', false]
    ]);
    setEditable(nodes, 'I', [['ApprovedAmount', true]]);
    return nodes;
}

/** 採購申請單 v2 草稿：金額判斷改為擇一合流（XOR），兩條分支完成後於合流 Gateway 收攏，共用後段關卡 */
function purchaseNodesV2(): WfDefineNode[] {
    const nodes = purchaseNodes().filter((n) => !['L', 'M'].includes(n.NodeCode));
    nodes.find((n) => n.NodeCode === 'J')!.ConditionJson!.default = 'N';
    // 退回知會：經理核決退件時知會課長，再從分流重新會簽財務處／資訊處（正常前進經過 R 不發通知）
    nodes.find((n) => n.NodeCode === 'D')!.PrevNodeCode = 'R';
    nodes.find((n) => n.NodeCode === 'I')!.RejectNodeCode = 'R';
    nodes.push(
        ...buildNodes([
            ['R', '退件知會課長', 'RejectNotify', 'C', null, null, [{ ApproverType: 'ORG_RANK', ApproveOrg_id: 30, ApproveRank_id: 4 }]],
            ['N', '財務處覆核', 'Approve', 'J', 'C', 'OrSign', [{ ApproverType: 'ORG_ALL', ApproveOrg_id: 50 }]],
            ['O', '合流', 'Gateway', 'J', null, null, []],
            ['P', '知會申請單位主管', 'Notify', 'O', null, null, [{ ApproverType: 'INITIATOR_MGR' }]],
            ['Q', '結案', 'End', 'O', null, null, []]
        ])
    );
    recalcNodeSeq(nodes);
    return nodes;
}

function purchaseFields(): WfDefineField[] {
    return renumber([
        divider('SecApply', '申請內容'),
        field(1, 'Subject', '採購主旨', 'InputText', { ColSpan: 8, IsRequired: true, Placeholder: '請輸入採購主旨', MaxLength: 100 }),
        field(2, 'Urgency', '緩急', 'Select', { ColSpan: 4, IsRequired: true, OptionTable: 'SYS_tbCode_Urgency', DefaultValue: 'N' }),
        field(3, 'Amount', '預估金額', 'InputNumber', { ColSpan: 4, IsRequired: true, MinValue: 1, MaxValue: 10000000 }),
        field(4, 'NeedDate', '需求日期', 'DatePicker', { ColSpan: 4, IsRequired: true }),
        field(5, 'CostOrg', '費用歸屬單位', 'Select', { ColSpan: 4, OptionTable: 'SYS_tbOrg' }),
        field(6, 'Reason', '採購說明', 'Textarea', { ColSpan: 12, Placeholder: '請說明採購用途與規格' }),
        field(7, 'Category', '採購類別', 'MultiSelect', {
            ColSpan: 12,
            OptionItems: [
                { value: 'HW', label: '硬體設備' },
                { value: 'SW', label: '軟體授權' },
                { value: 'SVC', label: '委外服務' },
                { value: 'OFF', label: '辦公用品' }
            ],
            DefaultValue: '["HW"]'
        }),
        field(8, 'Attachment', '採購附件', 'FileUpload', { ColSpan: 12, IsRequired: true, Placeholder: '上傳採購相關文件（規格書、報價單等）' }),
        // 以下由簽核關卡填寫（WF_tbDefineNodeField），發起時非必填
        divider('SecReview', '審核填寫（由簽核關卡填寫）'),
        field(9, 'ItSpecCheck', '資訊規格審查', 'Select', {
            ColSpan: 4,
            Placeholder: '由資訊處審核時填寫',
            OptionItems: [
                { value: 'STD', label: '符合標準機型' },
                { value: 'ADJ', label: '需調整規格' },
                { value: 'NA', label: '非資訊類採購' }
            ]
        }),
        field(10, 'ItSpecNote', '資訊處審查說明', 'InputText', { ColSpan: 8, MaxLength: 100, Placeholder: '由資訊處審核時填寫' }),
        field(11, 'ApprovedAmount', '核定金額', 'InputNumber', { ColSpan: 4, MinValue: 0, MaxValue: 10000000, Placeholder: '由經理核決時填寫' })
    ]);
}

function leaveNodes(withNotify: boolean): WfDefineNode[] {
    const seeds: NodeSeed[] = [
        ['A', '簽核發起', 'Start', null, null, null, []],
        ['B', '發起人處理', 'Initiator', 'A', null, null, []],
        ['C', '直屬主管核准', 'Approve', 'B', 'B', 'Single', [{ ApproverType: 'INITIATOR_MGR' }]],
        ['D', '結案', 'End', 'C', null, null, []]
    ];
    if (withNotify) seeds.push(['E', '知會人資', 'Notify', 'C', null, null, [{ ApproverType: 'ORG_ALL', ApproveOrg_id: 20 }]]);
    // 直屬主管可修正請假時數與職務代理人
    return setEditable(buildNodes(seeds), 'C', [
        ['Hours', false],
        ['Agent', false]
    ]);
}

function leaveFields(): WfDefineField[] {
    return [
        field(1, 'LeaveType', '假別', 'Select', { ColSpan: 4, IsRequired: true, OptionTable: 'SYS_tbCode_LeaveType' }),
        field(2, 'StartTime', '開始時間', 'DatePicker', { ColSpan: 4, IsRequired: true, DateMode: 'DateTime' }),
        field(3, 'EndTime', '結束時間', 'DatePicker', { ColSpan: 4, IsRequired: true, DateMode: 'DateTime' }),
        field(4, 'Hours', '請假時數', 'InputNumber', { ColSpan: 4, IsRequired: true, MinValue: 0.5, MaxValue: 240 }),
        field(5, 'Agent', '職務代理人', 'InputText', { ColSpan: 8, MaxLength: 20 }),
        field(6, 'Reason', '請假事由', 'Textarea', { ColSpan: 12 })
    ];
}

function drawingNodes(): WfDefineNode[] {
    return buildNodes([
        ['A', '簽核發起', 'Start', null, null, null, []],
        ['B', '發起人處理', 'Initiator', 'A', null, null, []],
        ['C', '技術審查', 'Approve', 'B', 'B', 'AndSign', [{ ApproverType: 'USER', ApproveUser_No: 'E30008' }, { ApproverType: 'ORG_MGR', ApproveOrg_id: 40 }]],
        ['D', '處長核定', 'Approve', 'C', null, 'Single', []]
    ]);
}

function makeDefine(orgCode: string, daysBack: number, seq: number, versionNo: number | null, versions: WfVersion[], permissions: WfInitiatorPermission[]): WfDefineDetail {
    const pk = periodKey(daysBack);
    const defineId = formatIssuedCode('WFD', orgCode, pk, seq);
    versions.forEach((v) => (v.DefineId = defineId));
    return {
        DocType: 'WFD',
        OrgCode: orgCode,
        PeriodKey: pk,
        Seq: seq,
        DefineId: defineId,
        VersionNo: versionNo,
        insert_dt: daysAgo(daysBack),
        insert_user: 'E10021',
        Versions: versions,
        Permissions: permissions
    };
}

function version(no: number, name: string, desc: string, publishedDaysAgo: number | null, nodes: WfDefineNode[], fields: WfDefineField[], gatewayGroups: WfDefineGatewayGroup[] = []): WfVersion {
    return {
        DefineId: '',
        VersionNo: no,
        ProcessName: name,
        ProcessDesc: desc,
        Published_dt: publishedDaysAgo === null ? null : daysAgo(publishedDaysAgo, '17:30'),
        Published_user: publishedDaysAgo === null ? null : 'E10021',
        insert_dt: daysAgo((publishedDaysAgo ?? 0) + 3),
        insert_user: 'E10021',
        Nodes: nodes,
        GatewayGroups: gatewayGroups,
        Fields: fields
    };
}

function seedDefines(): WfDefineDetail[] {
    return [
        // 歸屬人資處，但發起權限開放所有啟用使用者：歸屬組織與使用範圍互不推導
        makeDefine(
            'HR',
            120,
            1,
            2,
            [
                version(1, '請假單', '一般員工請假申請，由直屬主管核准。', 110, leaveNodes(false), leaveFields()),
                version(2, '請假單', '一般員工請假申請，由直屬主管核准；核准後知會人資。', 30, leaveNodes(true), leaveFields()),
                version(3, '請假單', '草稿：調整知會對象。', null, leaveNodes(true), leaveFields())
            ],
            [{ Id: 1, TargetType: 'ALL', User_No: null, UserGroup_id: null, Org_id: null }]
        ),
        makeDefine(
            'FN',
            60,
            1,
            1,
            [
                version(1, '採購申請單', '一般採購申請；經課長審核後，財務處與資訊處平行審核並知會總務處，合流後由經理核決；金額 ≥ 100 萬或特急件再由總經理核決。', 45, purchaseNodes(), purchaseFields(), [
                    { GatewayGroupCode: 'G1', SplitNodeCode: 'D', GatewayNodeCode: 'H', JoinMode: 'AND', WaitNodes: [{ NodeCode: 'E', WaitNodeSeq: 1 }, { NodeCode: 'F', WaitNodeSeq: 2 }] }
                ]),
                version(2, '採購申請單', '草稿：金額判斷改為擇一合流（XOR）；≥ 100 萬或特急由總經理核決，其餘由財務處覆核，兩條分支合流後知會申請單位主管並結案；課長審核後加入退回知會，經理核決退件時知會課長，再從分流重新審核。', null, purchaseNodesV2(), purchaseFields(), [
                    { GatewayGroupCode: 'G1', SplitNodeCode: 'D', GatewayNodeCode: 'H', JoinMode: 'AND', WaitNodes: [{ NodeCode: 'E', WaitNodeSeq: 1 }, { NodeCode: 'F', WaitNodeSeq: 2 }] },
                    { GatewayGroupCode: 'G2', SplitNodeCode: 'J', GatewayNodeCode: 'O', JoinMode: 'XOR', WaitNodes: [{ NodeCode: 'K', WaitNodeSeq: 1 }, { NodeCode: 'N', WaitNodeSeq: 2 }] }
                ])
            ],
            [
                { Id: 2, TargetType: 'GROUP', User_No: null, UserGroup_id: 4, Org_id: null },
                { Id: 3, TargetType: 'ORG', User_No: null, UserGroup_id: null, Org_id: 10 }
            ]
        ),
        makeDefine(
            'EN',
            5,
            1,
            null,
            [version(1, '工程圖紙審查', '工程圖紙送審流程（設計中）。', null, drawingNodes(), [field(1, 'DrawingNo', '圖號', 'InputText', { IsRequired: true, MaxLength: 30 }), field(2, 'Revision', '版次', 'InputText', { MaxLength: 5 })])],
            [{ Id: 4, TargetType: 'ORG', User_No: null, UserGroup_id: null, Org_id: 30 }]
        )
    ];
}

function now(): string {
    return new Date().format('yyyy-MM-dd hh:mm');
}

const CURRENT_USER = 'E10021';

/** 清單頁與設計頁共用同一份記憶體資料（模擬後端），切換頁面時異動不會遺失 */
let store: WfDefineDetail[] | null = null;
function getStore(): WfDefineDetail[] {
    store ??= reactive(seedDefines()) as WfDefineDetail[];
    return store;
}

//#endregion

export const FlowDesignDemoService = {
    getDefines(): Promise<WfDefineDetail[]> {
        return Promise.resolve(getStore());
    },

    /** 同步取得流程定義清單（供執行期 DEMO wfRuntimeDemoService 查詢發起時採用的版本） */
    listDefines(): WfDefineDetail[] {
        return getStore();
    },

    getDefine(defineId: string): Promise<WfDefineDetail | null> {
        return Promise.resolve(getStore().find((d) => d.DefineId === defineId) ?? null);
    },

    /** 建立流程定義：比照 SYS_ttIssuedSerialNumber 發號，同 DocType/OrgCode/PeriodKey 下流水號遞增；
     *  並建立版本 1 草稿（簽核發起 → 發起人處理 → 結案）。orgCode 為歸屬組織（必填）；發起權限零筆＝預設拒絕。 */
    createDefine(orgCode: string, processName: string, processDesc: string | null): Promise<WfDefineDetail> {
        // 對應 ck_wf_tbdefine_orgcode：歸屬組織為必要欄位
        if (!orgCode) return Promise.reject(new Error('歸屬組織為必填'));
        const list = getStore();
        const pk = periodKey(0);
        const seq = Math.max(0, ...list.filter((d) => d.OrgCode === orgCode && d.PeriodKey === pk).map((d) => d.Seq)) + 1;
        const defineId = formatIssuedCode('WFD', orgCode, pk, seq);
        const v1: WfVersion = {
            DefineId: defineId,
            VersionNo: 1,
            ProcessName: processName,
            ProcessDesc: processDesc,
            Published_dt: null,
            Published_user: null,
            insert_dt: now(),
            insert_user: CURRENT_USER,
            Nodes: buildNodes([
                ['A', '簽核發起', 'Start', null, null, null, []],
                ['B', '發起人處理', 'Initiator', 'A', null, null, []],
                ['C', '結案', 'End', 'B', null, null, []]
            ]),
            GatewayGroups: [],
            Fields: []
        };
        list.unshift({ DocType: 'WFD', OrgCode: orgCode, PeriodKey: pk, Seq: seq, DefineId: defineId, VersionNo: null, insert_dt: now(), insert_user: CURRENT_USER, Versions: [v1], Permissions: [] });
        return Promise.resolve(list[0]!);
    },

    /** 僅允許刪除從未發行的流程定義（已發行版本可能已被流程實例參照） */
    deleteDefine(defineId: string): Promise<void> {
        const list = getStore();
        const i = list.findIndex((d) => d.DefineId === defineId && d.Versions.every((v) => !v.Published_dt));
        if (i >= 0) list.splice(i, 1);
        return Promise.resolve();
    },

    /** 以指定版本為基礎複製出下一個版本草稿（關卡、簽核人、欄位一併複製）；同一流程同時只能有一個草稿 */
    createVersion(define: WfDefineDetail, fromVersionNo: number): WfVersion {
        const src = define.Versions.find((v) => v.VersionNo === fromVersionNo)!;
        const no = Math.max(...define.Versions.map((v) => v.VersionNo)) + 1;
        const copy: WfVersion = JSON.parse(JSON.stringify(src));
        Object.assign(copy, { VersionNo: no, Published_dt: null, Published_user: null, insert_dt: now(), insert_user: CURRENT_USER });
        define.Versions.push(copy);
        return define.Versions[define.Versions.length - 1]!;
    },

    /** 刪除草稿版本（已發行版本不可刪除，且至少保留一個版本） */
    deleteDraft(define: WfDefineDetail, versionNo: number): void {
        if (define.Versions.length <= 1) return;
        define.Versions = define.Versions.filter((v) => v.VersionNo !== versionNo || !!v.Published_dt);
    },

    newField: field,
    now,
    periodKey: () => periodKey(0),
    currentUser: CURRENT_USER
};

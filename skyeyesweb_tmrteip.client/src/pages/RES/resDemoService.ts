// 資源申請（RES/ResourceRequest）DEMO 假資料與業務規則。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「資源管理資料表」：
//   RES_tbResource（資源主檔）／RES_tbResourceUnavailable（暫停借用時段）／
//   RES_ttResourceRequest（申請單）／RES_ttResourceRequestItem（領用明細）／RES_ttResourceRequestReview（審核紀錄），
// 以及審核人推導用到的 SYS_tbUser／SYS_tbOrg／SYS_tbUserPosition（只取 DEMO 需要的欄位）。
// 流程為資源管理模組自己的「主管審核 → 總務辦理」，不走電子簽核（不使用 WF_*）。
// 資料庫 CHECK／EXCLUDE 約束與應用層驗證（時段重疊、狀態流轉、執行人…）在此以前端程式模擬，
// 違反時丟出 ResRuleError，頁面顯示錯誤訊息。之後接上 API 時回傳型別維持不變即可。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { reactive } from 'vue';

export class ResRuleError extends Error {}

//#region 列舉（對應資料表 CHECK 約束；類別清單由程式碼定義）

export type ResourceType = 'ROOM' | 'VENUE' | 'VEHICLE' | 'EQUIPMENT' | 'SUPPLY';
export type UsageMode = 'BOOKING' | 'REQUISITION';
export type RequestStatus = 'MGR_REVIEW' | 'GA_PROCESS' | 'APPROVED' | 'ISSUED' | 'REJECTED' | 'CANCELLED';
export type ReviewStage = 'APPLICANT' | 'MANAGER' | 'GA';
export type ReviewAction = 'SUBMIT' | 'APPROVE' | 'REJECT' | 'COMPLETE' | 'CANCEL';
export type ReasonType = 'MAINTENANCE' | 'REPAIR' | 'INSPECTION' | 'RESERVED' | 'OTHER';
export type Severity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast';

export const RESOURCE_TYPES: Record<ResourceType, { label: string; icon: string; usageMode: UsageMode }> = {
    ROOM: { label: '會議室', icon: 'pi pi-users', usageMode: 'BOOKING' },
    VENUE: { label: '場地', icon: 'pi pi-building', usageMode: 'BOOKING' },
    VEHICLE: { label: '公務車', icon: 'pi pi-car', usageMode: 'BOOKING' },
    EQUIPMENT: { label: '設備', icon: 'pi pi-desktop', usageMode: 'BOOKING' },
    SUPPLY: { label: '辦公用品', icon: 'pi pi-box', usageMode: 'REQUISITION' }
};

export const BOOKING_TYPES: ResourceType[] = ['ROOM', 'VENUE', 'VEHICLE', 'EQUIPMENT'];

export const USAGE_MODES: Record<UsageMode, string> = {
    BOOKING: '時段預約',
    REQUISITION: '領用'
};

export const REQUEST_STATUS: Record<RequestStatus, { label: string; severity: Severity }> = {
    MGR_REVIEW: { label: '主管審核中', severity: 'warn' },
    GA_PROCESS: { label: '總務辦理中', severity: 'info' },
    APPROVED: { label: '已核准', severity: 'success' },
    ISSUED: { label: '已領取', severity: 'success' },
    REJECTED: { label: '不同意', severity: 'danger' },
    CANCELLED: { label: '已取消', severity: 'secondary' }
};

/** 占用時段的狀態（EXCLUDE 約束的 WHERE 條件） */
export const OCCUPYING_STATUSES: RequestStatus[] = ['MGR_REVIEW', 'GA_PROCESS', 'APPROVED'];
/** 終止狀態 */
export const FINAL_STATUSES: RequestStatus[] = ['ISSUED', 'REJECTED', 'CANCELLED'];

export const REVIEW_STAGES: Record<ReviewStage, string> = {
    APPLICANT: '申請人',
    MANAGER: '部門主管',
    GA: '總務'
};

export const REVIEW_ACTIONS: Record<ReviewAction, string> = {
    SUBMIT: '送出申請',
    APPROVE: '同意',
    REJECT: '不同意',
    COMPLETE: '辦理完成',
    CANCEL: '取消申請'
};

export const REASON_TYPES: Record<ReasonType, string> = {
    MAINTENANCE: '保養',
    REPAIR: '維修',
    INSPECTION: '檢驗',
    RESERVED: '保留',
    OTHER: '其他'
};

//#endregion

//#region 資料表型別

/** RES_tbResource */
export interface ResResource {
    Id: number;
    ResourceCode: string;
    Name: string;
    ResourceType: ResourceType;
    UsageMode: UsageMode;
    Description: string | null;
    Location: string | null;
    Capacity: number | null;
    Unit: string | null;
    Ord: number;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** RES_tbResourceUnavailable */
export interface ResUnavailable {
    Id: number;
    Resource_id: number;
    ReasonType: ReasonType;
    Reason: string | null;
    StartTime: string;
    EndTime: string;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** RES_ttResourceRequest */
export interface ResRequest {
    Id: number;
    ResourceType: ResourceType;
    UsageMode: UsageMode;
    Resource_id: number | null;
    ResourceName: string | null;
    Applicant_User_No: string;
    Applicant_Org_id: number;
    Reviewer_User_No: string;
    Purpose: string;
    StartTime: string | null;
    EndTime: string | null;
    Headcount: number | null;
    Status: RequestStatus;
    Remark: string | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** RES_ttResourceRequestItem */
export interface ResRequestItem {
    Id: number;
    Request_id: number;
    ResourceType: ResourceType;
    UsageMode: 'REQUISITION';
    Resource_id: number;
    ResourceName: string;
    Unit: string;
    Quantity: number;
    IssuedQuantity: number | null;
    Ord: number;
}

/** RES_ttResourceRequestReview */
export interface ResRequestReview {
    Id: number;
    Request_id: number;
    Stage: ReviewStage;
    Action: ReviewAction;
    FromStatus: RequestStatus | null;
    ToStatus: RequestStatus;
    Actor_User_No: string;
    OnBehalfOf_User_No: string | null;
    Comment: string | null;
    Action_dt: string;
}

//#endregion

//#region 人員／組織（SYS_tbUser／SYS_tbOrg／SYS_tbUserPosition 的 DEMO 子集）

export interface DemoOrg {
    Id: number;
    Name: string;
    ParentId: number;
}

export interface DemoUser {
    User_No: string;
    Name: string;
}

export interface DemoPosition {
    User_No: string;
    Org_id: number;
    IsPrimary: boolean;
    IsManager: boolean;
}

// 行事曆 DEMO（calDemoService.ts）共用同一份組織／任職資料
export const ORGS: DemoOrg[] = [
    { Id: 1, Name: '總公司', ParentId: 0 },
    { Id: 10, Name: '資訊處', ParentId: 1 },
    { Id: 20, Name: '人資處', ParentId: 1 },
    { Id: 30, Name: '工務處', ParentId: 1 },
    { Id: 70, Name: '總務處', ParentId: 1 }
];

const USERS: DemoUser[] = [
    { User_No: 'E00001', Name: '林國華' },
    { User_No: 'E10021', Name: '王小明' },
    { User_No: 'E10035', Name: '陳怡君' },
    { User_No: 'E10040', Name: '李志明' },
    { User_No: 'E20012', Name: '林志豪' },
    { User_No: 'E30008', Name: '張家瑋' },
    { User_No: 'E70005', Name: '周美玲' }
];

// 人資處、總務處刻意未設主管，示範「單位未設主管 → 改取上層組織主管」
export const POSITIONS: DemoPosition[] = [
    { User_No: 'E00001', Org_id: 1, IsPrimary: true, IsManager: true },
    { User_No: 'E10021', Org_id: 10, IsPrimary: true, IsManager: false },
    { User_No: 'E10021', Org_id: 30, IsPrimary: false, IsManager: false }, // 兼任工務處
    { User_No: 'E10035', Org_id: 10, IsPrimary: true, IsManager: true },
    { User_No: 'E10040', Org_id: 10, IsPrimary: true, IsManager: false },
    { User_No: 'E20012', Org_id: 20, IsPrimary: true, IsManager: false },
    { User_No: 'E30008', Org_id: 30, IsPrimary: true, IsManager: true },
    { User_No: 'E70005', Org_id: 70, IsPrimary: true, IsManager: false }
];

/** 具總務承辦權限者（正式版的認定方式待需求確認，例如權限群組） */
const GA_USERS = new Set(['E70005']);

/** DEMO 身分切換清單 */
export const PERSONAS: { User_No: string; role: string; icon: string }[] = [
    { User_No: 'E10021', role: '一般同仁（資訊處，兼任工務處）', icon: 'pi pi-user' },
    { User_No: 'E10035', role: '資訊處主管', icon: 'pi pi-id-card' },
    { User_No: 'E30008', role: '工務處主管', icon: 'pi pi-id-card' },
    { User_No: 'E00001', role: '總經理（總公司主管）', icon: 'pi pi-crown' },
    { User_No: 'E70005', role: '總務承辦', icon: 'pi pi-briefcase' }
];

/** 首頁版塊固定以 DEMO 登入者（王小明）呈現 */
export const HOME_USER = 'E10021';

export function userName(no: string | null): string {
    return USERS.find((u) => u.User_No === no)?.Name ?? no ?? '';
}

export function userLabel(no: string | null): string {
    const u = USERS.find((x) => x.User_No === no);
    return u ? `${u.User_No} ${u.Name}` : (no ?? '');
}

export function orgName(id: number | null): string {
    return ORGS.find((o) => o.Id === id)?.Name ?? String(id ?? '');
}

//#endregion

//#region 辦公用品客戶 API（模擬；本系統不保存庫存）

export interface SupplyCatalogItem {
    ResourceCode: string;
    Name: string;
    Unit: string;
    Category: string;
    /** 客戶系統即時庫存，僅供顯示參考 */
    Stock: number;
}

const SUPPLY_CATALOG: SupplyCatalogItem[] = [
    { ResourceCode: 'OS-1001', Name: 'A4 影印紙（500 張）', Unit: '包', Category: '紙類', Stock: 120 },
    { ResourceCode: 'OS-1002', Name: 'A3 影印紙（500 張）', Unit: '包', Category: '紙類', Stock: 18 },
    { ResourceCode: 'OS-2001', Name: '原子筆（藍）', Unit: '支', Category: '書寫用具', Stock: 300 },
    { ResourceCode: 'OS-2002', Name: '原子筆（紅）', Unit: '支', Category: '書寫用具', Stock: 150 },
    { ResourceCode: 'OS-2003', Name: '白板筆（黑）', Unit: '支', Category: '書寫用具', Stock: 40 },
    { ResourceCode: 'OS-3001', Name: '釘書針 10 號', Unit: '盒', Category: '文具', Stock: 60 },
    { ResourceCode: 'OS-3002', Name: '便利貼 76×76mm', Unit: '本', Category: '文具', Stock: 0 },
    { ResourceCode: 'OS-3003', Name: 'L 型資料夾（12 入）', Unit: '包', Category: '文具', Stock: 35 },
    { ResourceCode: 'OS-4001', Name: '碳粉匣 206A（黑）', Unit: '支', Category: '耗材', Stock: 4 },
    { ResourceCode: 'OS-4002', Name: '3 號電池（4 入）', Unit: '組', Category: '耗材', Stock: 96 }
];

//#endregion

//#region 時間工具（字串格式 yyyy-MM-dd hh:mm，24 小時制，可直接字串比較）

export function nowText(): string {
    return new Date().format('yyyy-MM-dd hh:mm');
}

export function dayText(offset = 0): string {
    return new Date().addDays(offset).format('yyyy-MM-dd');
}

function at(offset: number, time: string): string {
    return `${dayText(offset)} ${time}`;
}

/** 左閉右開區間是否重疊：前一筆 10:00 結束、下一筆 10:00 開始不算重疊 */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
    return aStart < bEnd && bStart < aEnd;
}

/** 07:00～21:00 每 30 分鐘的時間選項 */
export const TIME_SLOTS: string[] = Array.from({ length: 29 }, (_, i) => {
    const m = 7 * 60 + i * 30;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

//#endregion

//#region 假資料

const db = reactive({
    currentUser: 'E10021',
    resources: [] as ResResource[],
    unavailable: [] as ResUnavailable[],
    requests: [] as ResRequest[],
    items: [] as ResRequestItem[],
    reviews: [] as ResRequestReview[]
});

const seq = { resource: 0, unavailable: 0, request: 1000, item: 0, review: 0 };

function addResource(r: Pick<ResResource, 'ResourceCode' | 'Name' | 'ResourceType'> & Partial<ResResource>): ResResource {
    const row: ResResource = {
        Id: ++seq.resource,
        UsageMode: RESOURCE_TYPES[r.ResourceType].usageMode,
        Description: null,
        Location: null,
        Capacity: null,
        Unit: null,
        Ord: seq.resource,
        Enabled: true,
        update_dt: null,
        update_user: null,
        insert_dt: at(-90, '09:00'),
        insert_user: 'E70005',
        ...r
    };
    db.resources.push(row);
    return row;
}

function seedResources() {
    addResource({ ResourceCode: 'R-12F-A', Name: '12F 大會議室', ResourceType: 'ROOM', Location: '行政大樓 12F', Capacity: 20, Description: '投影機、視訊設備、白板' });
    addResource({ ResourceCode: 'R-12F-B', Name: '12F 小會議室', ResourceType: 'ROOM', Location: '行政大樓 12F', Capacity: 8, Description: '電視螢幕、白板' });
    addResource({ ResourceCode: 'R-3F-2', Name: '3F 第二會議室', ResourceType: 'ROOM', Location: '行政大樓 3F', Capacity: 12, Description: '投影機' });
    addResource({ ResourceCode: 'R-VC-1', Name: '視訊會議室', ResourceType: 'ROOM', Location: '行政大樓 5F', Capacity: 6, Description: 'Teams Room 視訊設備' });
    addResource({ ResourceCode: 'V-HALL', Name: '多功能活動廳', ResourceType: 'VENUE', Location: '北屯機廠 1F', Capacity: 120, Description: '音響、舞台、可移動座椅' });
    addResource({ ResourceCode: 'V-TRN-B', Name: '訓練教室 B', ResourceType: 'VENUE', Location: '北屯機廠 2F', Capacity: 40, Description: '電腦教室，40 台桌機' });
    addResource({ ResourceCode: 'ABC-1234', Name: '公務車 ABC-1234（轎車）', ResourceType: 'VEHICLE', Location: 'B2 公務車位 01', Capacity: 5 });
    addResource({ ResourceCode: 'RCD-5678', Name: '公務車 RCD-5678（九人座）', ResourceType: 'VEHICLE', Location: 'B2 公務車位 02', Capacity: 9 });
    addResource({ ResourceCode: 'EAA-0001', Name: '電動貨車 EAA-0001', ResourceType: 'VEHICLE', Location: '北屯機廠停車場', Capacity: 2, Enabled: false, Description: '已移撥維修處（停用示範）' });
    addResource({ ResourceCode: 'P-2023-0158', Name: '可攜式投影機 #1', ResourceType: 'EQUIPMENT', Location: '總務處 設備櫃', Description: 'Epson 4000 流明，附 HDMI 線' });
    addResource({ ResourceCode: 'P-2024-0032', Name: '筆記型電腦（借用機）#3', ResourceType: 'EQUIPMENT', Location: '總務處 設備櫃', Description: 'Windows 11，已安裝 Office' });
    addResource({ ResourceCode: 'P-2022-0410', Name: '數位相機', ResourceType: 'EQUIPMENT', Location: '總務處 設備櫃' });
    // SUPPLY 不主動建檔：以下為過去申請時由客戶 API 帶入建立的品項
    for (const code of ['OS-1001', 'OS-2001', 'OS-3001']) {
        const c = SUPPLY_CATALOG.find((x) => x.ResourceCode === code)!;
        addResource({ ResourceCode: c.ResourceCode, Name: c.Name, ResourceType: 'SUPPLY', Unit: c.Unit, insert_user: 'E10021', insert_dt: at(-10, '09:30') });
    }
}

function resByCode(code: string): ResResource {
    return db.resources.find((r) => r.ResourceCode === code)!;
}

function seedUnavailable() {
    const add = (code: string, ReasonType: ReasonType, Reason: string, StartTime: string, EndTime: string, Enabled = true) =>
        db.unavailable.push({
            Id: ++seq.unavailable,
            Resource_id: resByCode(code).Id,
            ReasonType,
            Reason,
            StartTime,
            EndTime,
            Enabled,
            update_dt: Enabled ? null : at(-4, '10:00'),
            update_user: Enabled ? null : 'E70005',
            insert_dt: at(-7, '11:00'),
            insert_user: 'E70005'
        });
    add('ABC-1234', 'MAINTENANCE', '4 萬公里定期保養', at(1, '08:00'), at(1, '18:00'));
    add('R-12F-B', 'RESERVED', '投影設備更新施工', at(2, '08:00'), at(2, '18:00'));
    add('RCD-5678', 'REPAIR', '冷氣維修（已提前修復，取消示範）', at(-3, '08:00'), at(-2, '18:00'), false);
}

interface SeedStep {
    action: ReviewAction;
    by: string;
    at: string;
    comment?: string;
}

function seedRequest(r: Omit<ResRequest, 'Id' | 'UsageMode' | 'Status' | 'Reviewer_User_No' | 'update_dt' | 'update_user' | 'insert_dt' | 'insert_user'>, items: [string, number, number?][], steps: SeedStep[]) {
    const req: ResRequest = {
        ...r,
        Id: ++seq.request,
        UsageMode: RESOURCE_TYPES[r.ResourceType].usageMode,
        Reviewer_User_No: findReviewer(r.Applicant_User_No, r.Applicant_Org_id),
        Status: 'MGR_REVIEW',
        update_dt: null,
        update_user: null,
        insert_dt: steps[0]!.at,
        insert_user: r.Applicant_User_No
    };
    db.requests.push(req);
    items.forEach(([code, qty, issued], i) => {
        const res = resByCode(code);
        db.items.push({ Id: ++seq.item, Request_id: req.Id, ResourceType: 'SUPPLY', UsageMode: 'REQUISITION', Resource_id: res.Id, ResourceName: res.Name, Unit: res.Unit!, Quantity: qty, IssuedQuantity: issued ?? null, Ord: i + 1 });
    });
    for (const s of steps) {
        const stage: ReviewStage = s.action === 'SUBMIT' ? 'APPLICANT' : s.action === 'APPROVE' || (s.action === 'REJECT' && req.Status === 'MGR_REVIEW') ? 'MANAGER' : s.action === 'CANCEL' && s.by === req.Applicant_User_No ? 'APPLICANT' : 'GA';
        const to: RequestStatus =
            s.action === 'SUBMIT' ? 'MGR_REVIEW' : s.action === 'APPROVE' ? 'GA_PROCESS' : s.action === 'COMPLETE' ? (req.UsageMode === 'BOOKING' ? 'APPROVED' : 'ISSUED') : s.action === 'REJECT' ? 'REJECTED' : 'CANCELLED';
        writeReview(req, stage, s.action, s.action === 'SUBMIT' ? null : req.Status, to, s.by, s.comment ?? null, s.at);
    }
}

function seedRequests() {
    const room = (code: string) => ({ Resource_id: resByCode(code).Id, ResourceName: resByCode(code).Name });
    const none = { Resource_id: null, ResourceName: null, StartTime: null, EndTime: null, Headcount: null };

    seedRequest({ ResourceType: 'ROOM', ...room('R-12F-A'), Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: 'EIP 專案週會', StartTime: at(0, '10:00'), EndTime: at(0, '11:00'), Headcount: 10, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10021', at: at(-3, '09:12') },
        { action: 'APPROVE', by: 'E10035', at: at(-3, '10:05'), comment: '同意' },
        { action: 'COMPLETE', by: 'E70005', at: at(-2, '14:20'), comment: '已安排，會後請將桌椅復原' }
    ]);
    seedRequest({ ResourceType: 'VEHICLE', ...room('RCD-5678'), Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: '北屯機廠號誌系統現勘', StartTime: at(1, '09:00'), EndTime: at(1, '17:00'), Headcount: 6, Remark: '需駕駛支援' }, [], [
        { action: 'SUBMIT', by: 'E10021', at: at(-1, '16:40') },
        { action: 'APPROVE', by: 'E10035', at: at(0, '08:30') }
    ]);
    seedRequest({ ResourceType: 'SUPPLY', ...none, Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: '系統開發課文具補充', Remark: null }, [
        ['OS-1001', 5],
        ['OS-2001', 10]
    ], [{ action: 'SUBMIT', by: 'E10021', at: at(0, '08:50') }]);
    seedRequest({ ResourceType: 'ROOM', ...room('R-12F-B'), Applicant_User_No: 'E10040', Applicant_Org_id: 10, Purpose: '電子簽核需求訪談', StartTime: at(0, '15:00'), EndTime: at(0, '16:00'), Headcount: 5, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10040', at: at(0, '09:20') }
    ]);
    seedRequest({ ResourceType: 'EQUIPMENT', ...room('P-2023-0158'), Applicant_User_No: 'E10040', Applicant_Org_id: 10, Purpose: '資安教育訓練使用', StartTime: at(1, '13:00'), EndTime: at(1, '17:00'), Headcount: null, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10040', at: at(-1, '10:10') },
        { action: 'APPROVE', by: 'E10035', at: at(-1, '11:30') }
    ]);
    seedRequest({ ResourceType: 'SUPPLY', ...none, Applicant_User_No: 'E20012', Applicant_Org_id: 20, Purpose: '人資處新進人員文具', Remark: '本月新進 3 人' }, [
        ['OS-3001', 3],
        ['OS-1001', 10],
        ['OS-2001', 20]
    ], [
        { action: 'SUBMIT', by: 'E20012', at: at(-2, '13:45') },
        { action: 'APPROVE', by: 'E00001', at: at(-1, '09:05') }
    ]);
    seedRequest({ ResourceType: 'VENUE', ...room('V-HALL'), Applicant_User_No: 'E10021', Applicant_Org_id: 30, Purpose: '工務處季度工安宣導', StartTime: at(3, '13:30'), EndTime: at(3, '16:30'), Headcount: 80, Remark: '以兼任工務處身分申請' }, [], [
        { action: 'SUBMIT', by: 'E10021', at: at(0, '09:40') }
    ]);
    seedRequest({ ResourceType: 'ROOM', ...room('R-VC-1'), Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: '廠商視訊會議', StartTime: at(-5, '14:00'), EndTime: at(-5, '15:00'), Headcount: 4, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10021', at: at(-7, '10:00') },
        { action: 'APPROVE', by: 'E10035', at: at(-7, '11:20') },
        { action: 'REJECT', by: 'E70005', at: at(-6, '09:30'), comment: '該時段視訊設備維修，請改借 12F 小會議室' }
    ]);
    seedRequest({ ResourceType: 'SUPPLY', ...none, Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: '專案文件裝訂', Remark: null }, [['OS-3001', 2, 2]], [
        { action: 'SUBMIT', by: 'E10021', at: at(-10, '09:30') },
        { action: 'APPROVE', by: 'E10035', at: at(-10, '10:00') },
        { action: 'COMPLETE', by: 'E70005', at: at(-9, '15:10'), comment: '已發放，請至總務處領取' }
    ]);
    seedRequest({ ResourceType: 'VEHICLE', ...room('ABC-1234'), Applicant_User_No: 'E10021', Applicant_Org_id: 10, Purpose: '拜訪廠商', StartTime: at(2, '09:00'), EndTime: at(2, '12:00'), Headcount: 2, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10021', at: at(-1, '11:00') },
        { action: 'CANCEL', by: 'E10021', at: at(0, '08:10'), comment: '會議改為線上進行' }
    ]);
    seedRequest({ ResourceType: 'ROOM', ...room('R-12F-A'), Applicant_User_No: 'E10035', Applicant_Org_id: 10, Purpose: '資訊處處務會議', StartTime: at(1, '14:00'), EndTime: at(1, '16:00'), Headcount: 15, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E10035', at: at(-1, '09:00') },
        { action: 'APPROVE', by: 'E00001', at: at(-1, '10:30') },
        { action: 'COMPLETE', by: 'E70005', at: at(-1, '13:15') }
    ]);
    seedRequest({ ResourceType: 'ROOM', ...room('R-3F-2'), Applicant_User_No: 'E30008', Applicant_Org_id: 30, Purpose: '工程進度協調會', StartTime: at(0, '13:00'), EndTime: at(0, '14:30'), Headcount: 9, Remark: null }, [], [
        { action: 'SUBMIT', by: 'E30008', at: at(0, '08:05') }
    ]);
}

//#endregion

//#region 內部規則

function requireText(v: string | null | undefined, msg: string): string {
    const t = (v ?? '').trim();
    if (!t) throw new ResRuleError(msg);
    return t;
}

/**
 * 審核人：選定任職單位的主管（IsManager 的有效任職）；
 * 申請人本身就是該單位主管、或單位未設主管時，改取上層組織（ParentId）的主管。
 */
function findReviewer(applicant: string, orgId: number): string {
    let org = ORGS.find((o) => o.Id === orgId);
    while (org) {
        const mgr = POSITIONS.find((p) => p.Org_id === org!.Id && p.IsManager && p.User_No !== applicant);
        if (mgr) return mgr.User_No;
        const parentId = org.ParentId;
        org = ORGS.find((o) => o.Id === parentId);
    }
    throw new ResRuleError('找不到可審核的主管（單位及上層組織皆未設主管）');
}

function writeReview(req: ResRequest, Stage: ReviewStage, Action: ReviewAction, FromStatus: RequestStatus | null, ToStatus: RequestStatus, actor: string, Comment: string | null, when = nowText()) {
    // 對應審核紀錄表的動作與狀態組合 CHECK
    if (Action === 'REJECT' && !Comment?.trim()) throw new ResRuleError('不同意時須填寫意見');
    db.reviews.push({ Id: ++seq.review, Request_id: req.Id, Stage, Action, FromStatus, ToStatus, Actor_User_No: actor, OnBehalfOf_User_No: null, Comment: Comment?.trim() || null, Action_dt: when });
    req.Status = ToStatus;
    if (Action !== 'SUBMIT') {
        req.update_dt = when;
        req.update_user = actor;
    }
}

function getRequestOrThrow(id: number): ResRequest {
    const req = db.requests.find((r) => r.Id === id);
    if (!req) throw new ResRuleError(`找不到申請單 #${id}`);
    return req;
}

//#endregion

//#region 公開 API

export interface BookingInput {
    Resource_id: number;
    Applicant_Org_id: number;
    Purpose: string;
    StartTime: string;
    EndTime: string;
    Headcount: number | null;
    Remark: string | null;
}

export interface RequisitionInput {
    Applicant_Org_id: number;
    Purpose: string;
    Remark: string | null;
    items: { ResourceCode: string; Quantity: number }[];
}

export interface OccupancySegment {
    kind: 'REVIEWING' | 'APPROVED' | 'UNAVAILABLE';
    start: string;
    end: string;
    title: string;
    requestId: number | null;
}

export interface ConflictInfo {
    kind: 'REQUEST' | 'UNAVAILABLE';
    text: string;
}

export interface AvailableActions {
    approve: boolean;
    reject: ReviewStage | null;
    complete: boolean;
    cancel: ReviewStage | null;
}

export const ResDemoService = {
    get currentUser(): string {
        return db.currentUser;
    },
    set currentUser(v: string) {
        db.currentUser = v;
    },

    isGA(user = db.currentUser): boolean {
        return GA_USERS.has(user);
    },

    isManager(user = db.currentUser): boolean {
        return POSITIONS.some((p) => p.User_No === user && p.IsManager);
    },

    /** 申請人可選的任職單位（主要任職在前） */
    positionsOf(user = db.currentUser): { Org_id: number; label: string; IsPrimary: boolean }[] {
        return POSITIONS.filter((p) => p.User_No === user)
            .sort((a, b) => Number(b.IsPrimary) - Number(a.IsPrimary))
            .map((p) => ({ Org_id: p.Org_id, IsPrimary: p.IsPrimary, label: `${orgName(p.Org_id)}${p.IsPrimary ? '（主要任職）' : '（兼任）'}` }));
    },

    /** 預覽審核主管；找不到時回傳 null */
    previewReviewer(orgId: number | null, user = db.currentUser): string | null {
        if (!orgId) return null;
        try {
            return findReviewer(user, orgId);
        } catch {
            return null;
        }
    },

    //#region 查詢

    getResources(type?: ResourceType, includeDisabled = false): ResResource[] {
        return db.resources.filter((r) => (!type || r.ResourceType === type) && (includeDisabled || r.Enabled)).sort((a, b) => a.Ord - b.Ord);
    },

    getResource(id: number | null): ResResource | undefined {
        return db.resources.find((r) => r.Id === id);
    },

    getUnavailable(): ResUnavailable[] {
        return [...db.unavailable].sort((a, b) => Number(b.Enabled) - Number(a.Enabled) || a.StartTime.localeCompare(b.StartTime));
    },

    getRequests(): ResRequest[] {
        return [...db.requests].sort((a, b) => b.insert_dt.localeCompare(a.insert_dt));
    },

    getRequest(id: number | null): ResRequest | undefined {
        return db.requests.find((r) => r.Id === id);
    },

    getItems(requestId: number): ResRequestItem[] {
        return db.items.filter((i) => i.Request_id === requestId).sort((a, b) => a.Ord - b.Ord);
    },

    getReviews(requestId: number): ResRequestReview[] {
        return db.reviews.filter((r) => r.Request_id === requestId).sort((a, b) => a.Action_dt.localeCompare(b.Action_dt) || a.Id - b.Id);
    },

    myRequests(user = db.currentUser): ResRequest[] {
        return this.getRequests().filter((r) => r.Applicant_User_No === user);
    },

    /** 主管待審（索引：Reviewer_User_No, Status） */
    pendingReview(user = db.currentUser): ResRequest[] {
        return this.getRequests().filter((r) => r.Reviewer_User_No === user && r.Status === 'MGR_REVIEW');
    },

    /** 我審核過的申請（索引：Actor_User_No, Action_dt） */
    reviewedBy(user = db.currentUser): ResRequest[] {
        const ids = new Set(db.reviews.filter((v) => v.Actor_User_No === user && v.Stage !== 'APPLICANT').map((v) => v.Request_id));
        return this.getRequests().filter((r) => ids.has(r.Id));
    },

    /** 總務待辦（索引：Status, UsageMode） */
    gaQueue(): ResRequest[] {
        return this.getRequests()
            .filter((r) => r.Status === 'GA_PROCESS')
            .sort((a, b) => (a.StartTime ?? a.insert_dt).localeCompare(b.StartTime ?? b.insert_dt));
    },

    /** 已核准、尚未開始使用的預約（總務可取消） */
    upcomingApproved(): ResRequest[] {
        const now = nowText();
        return db.requests.filter((r) => r.Status === 'APPROVED' && (r.EndTime ?? '') > now).sort((a, b) => a.StartTime!.localeCompare(b.StartTime!));
    },

    /** 申請單摘要（預約：資源名稱；領用：品項） */
    subject(req: ResRequest): string {
        if (req.UsageMode === 'BOOKING') return req.ResourceName ?? '';
        const items = this.getItems(req.Id);
        return items.length === 0 ? '（無明細）' : items.length === 1 ? `${items[0]!.ResourceName} × ${items[0]!.Quantity}` : `${items[0]!.ResourceName} 等 ${items.length} 項`;
    },

    /** 某資源某日的占用（審核中＋已核准的預約、有效的暫停借用），供時段軸顯示 */
    dayOccupancy(resourceId: number, date: string): OccupancySegment[] {
        const dayStart = `${date} 00:00`;
        const dayEnd = `${date} 24:00`;
        const segs: OccupancySegment[] = [];
        db.requests
            .filter((r) => r.Resource_id === resourceId && OCCUPYING_STATUSES.includes(r.Status) && overlaps(r.StartTime!, r.EndTime!, dayStart, dayEnd))
            .forEach((r) =>
                segs.push({
                    kind: r.Status === 'APPROVED' ? 'APPROVED' : 'REVIEWING',
                    start: r.StartTime!,
                    end: r.EndTime!,
                    title: `#${r.Id} ${r.Purpose}（${userName(r.Applicant_User_No)}，${REQUEST_STATUS[r.Status].label}）`,
                    requestId: r.Id
                })
            );
        db.unavailable
            .filter((u) => u.Resource_id === resourceId && u.Enabled && overlaps(u.StartTime, u.EndTime, dayStart, dayEnd))
            .forEach((u) => segs.push({ kind: 'UNAVAILABLE', start: u.StartTime, end: u.EndTime, title: `暫停借用：${REASON_TYPES[u.ReasonType]}${u.Reason ? `－${u.Reason}` : ''}`, requestId: null }));
        return segs.sort((a, b) => a.start.localeCompare(b.start));
    },

    /** 時段衝突檢查：審核中＋已核准的預約（EXCLUDE 約束）與有效的暫停借用（應用層跨表檢查） */
    bookingConflicts(resourceId: number, start: string, end: string): ConflictInfo[] {
        const list: ConflictInfo[] = [];
        db.requests
            .filter((r) => r.Resource_id === resourceId && OCCUPYING_STATUSES.includes(r.Status) && overlaps(r.StartTime!, r.EndTime!, start, end))
            .forEach((r) => list.push({ kind: 'REQUEST', text: `#${r.Id} ${r.StartTime}～${r.EndTime!.slice(11)} ${r.Purpose}（${userName(r.Applicant_User_No)}，${REQUEST_STATUS[r.Status].label}）` }));
        db.unavailable
            .filter((u) => u.Resource_id === resourceId && u.Enabled && overlaps(u.StartTime, u.EndTime, start, end))
            .forEach((u) => list.push({ kind: 'UNAVAILABLE', text: `暫停借用 ${u.StartTime}～${u.EndTime}：${REASON_TYPES[u.ReasonType]}${u.Reason ? `－${u.Reason}` : ''}` }));
        return list;
    },

    /** 模擬客戶 API 查詢辦公用品 */
    searchSupplyCatalog(keyword: string): SupplyCatalogItem[] {
        const k = keyword.trim().toLowerCase();
        return SUPPLY_CATALOG.filter((c) => !k || [c.ResourceCode, c.Name, c.Category].some((x) => x.toLowerCase().includes(k))).map((c) => ({ ...c }));
    },

    /** 目前使用者對此申請可執行的動作 */
    actionsFor(req: ResRequest, user = db.currentUser): AvailableActions {
        const isApplicant = req.Applicant_User_No === user;
        const isGA = GA_USERS.has(user);
        const isReviewer = req.Reviewer_User_No === user;
        const beforeStart = !req.StartTime || req.StartTime > nowText();
        const cancellable = req.Status === 'MGR_REVIEW' || req.Status === 'GA_PROCESS' || (req.Status === 'APPROVED' && beforeStart);
        return {
            approve: req.Status === 'MGR_REVIEW' && isReviewer,
            reject: req.Status === 'MGR_REVIEW' && isReviewer ? 'MANAGER' : req.Status === 'GA_PROCESS' && isGA ? 'GA' : null,
            complete: req.Status === 'GA_PROCESS' && isGA,
            cancel: cancellable ? (isApplicant ? 'APPLICANT' : isGA ? 'GA' : null) : null
        };
    },

    //#endregion

    //#region 異動

    /** 送出預約申請（送出即建立並鎖定時段，不保存草稿） */
    submitBooking(input: BookingInput): ResRequest {
        const user = db.currentUser;
        const res = this.getResource(input.Resource_id);
        if (!res || res.UsageMode !== 'BOOKING') throw new ResRuleError('請選擇可預約的資源');
        if (!res.Enabled) throw new ResRuleError(`${res.Name} 已停用，不可預約`);
        const purpose = requireText(input.Purpose, '請填寫申請事由');
        if (!input.StartTime || !input.EndTime) throw new ResRuleError('請選擇使用時段');
        if (input.EndTime <= input.StartTime) throw new ResRuleError('結束時間須晚於開始時間');
        if (input.StartTime < nowText()) throw new ResRuleError('不可預約已經過去的時段');
        if (input.Headcount != null) {
            if (input.Headcount <= 0) throw new ResRuleError('使用人數須大於 0');
            if (res.Capacity != null && input.Headcount > res.Capacity) throw new ResRuleError(`使用人數 ${input.Headcount} 人超過 ${res.Name} 的容量 ${res.Capacity} 人`);
        }
        if (!this.positionsOf(user).some((p) => p.Org_id === input.Applicant_Org_id)) throw new ResRuleError('請選擇您的任職單位');
        // 正式版：同一交易內 SELECT ... FROM RES_tbResource WHERE Id = @Id FOR UPDATE 後再檢查與寫入
        const conflicts = this.bookingConflicts(res.Id, input.StartTime, input.EndTime);
        if (conflicts.length) throw new ResRuleError(`該時段已被占用：${conflicts.map((c) => c.text).join('；')}`);

        const req: ResRequest = {
            Id: ++seq.request,
            ResourceType: res.ResourceType,
            UsageMode: 'BOOKING',
            Resource_id: res.Id,
            ResourceName: res.Name,
            Applicant_User_No: user,
            Applicant_Org_id: input.Applicant_Org_id,
            Reviewer_User_No: findReviewer(user, input.Applicant_Org_id),
            Purpose: purpose,
            StartTime: input.StartTime,
            EndTime: input.EndTime,
            Headcount: input.Headcount,
            Status: 'MGR_REVIEW',
            Remark: input.Remark?.trim() || null,
            update_dt: null,
            update_user: null,
            insert_dt: nowText(),
            insert_user: user
        };
        db.requests.push(req);
        writeReview(req, 'APPLICANT', 'SUBMIT', null, 'MGR_REVIEW', user, null);
        return req;
    },

    /** 送出領用申請：品項由客戶 API 取得，本表無該料號才新增，已存在則沿用並更新品名／單位 */
    submitRequisition(input: RequisitionInput): ResRequest {
        const user = db.currentUser;
        const purpose = requireText(input.Purpose, '請填寫申請事由');
        if (!this.positionsOf(user).some((p) => p.Org_id === input.Applicant_Org_id)) throw new ResRuleError('請選擇您的任職單位');
        if (input.items.length === 0) throw new ResRuleError('請至少加入一項用品');
        const codes = new Set<string>();
        for (const it of input.items) {
            if (codes.has(it.ResourceCode)) throw new ResRuleError(`品項 ${it.ResourceCode} 重複，請合併數量`);
            codes.add(it.ResourceCode);
            if (!Number.isInteger(it.Quantity) || it.Quantity <= 0) throw new ResRuleError('申請數量須為大於 0 的整數');
            if (!SUPPLY_CATALOG.some((c) => c.ResourceCode === it.ResourceCode)) throw new ResRuleError(`客戶系統查無料號 ${it.ResourceCode}`);
        }
        const reviewer = findReviewer(user, input.Applicant_Org_id);

        const req: ResRequest = {
            Id: ++seq.request,
            ResourceType: 'SUPPLY',
            UsageMode: 'REQUISITION',
            Resource_id: null,
            ResourceName: null,
            Applicant_User_No: user,
            Applicant_Org_id: input.Applicant_Org_id,
            Reviewer_User_No: reviewer,
            Purpose: purpose,
            StartTime: null,
            EndTime: null,
            Headcount: null,
            Status: 'MGR_REVIEW',
            Remark: input.Remark?.trim() || null,
            update_dt: null,
            update_user: null,
            insert_dt: nowText(),
            insert_user: user
        };
        db.requests.push(req);
        input.items.forEach((it, i) => {
            const api = SUPPLY_CATALOG.find((c) => c.ResourceCode === it.ResourceCode)!;
            let res = db.resources.find((r) => r.ResourceType === 'SUPPLY' && r.ResourceCode === api.ResourceCode);
            if (!res) {
                res = addResource({ ResourceCode: api.ResourceCode, Name: api.Name, ResourceType: 'SUPPLY', Unit: api.Unit, insert_dt: nowText(), insert_user: user });
            } else if (res.Name !== api.Name || res.Unit !== api.Unit) {
                Object.assign(res, { Name: api.Name, Unit: api.Unit, update_dt: nowText(), update_user: user });
            }
            db.items.push({ Id: ++seq.item, Request_id: req.Id, ResourceType: 'SUPPLY', UsageMode: 'REQUISITION', Resource_id: res.Id, ResourceName: api.Name, Unit: api.Unit, Quantity: it.Quantity, IssuedQuantity: null, Ord: i + 1 });
        });
        writeReview(req, 'APPLICANT', 'SUBMIT', null, 'MGR_REVIEW', user, null);
        return req;
    },

    /** 主管同意 → 總務辦理 */
    approve(id: number, comment: string | null) {
        const req = getRequestOrThrow(id);
        if (!this.actionsFor(req).approve) throw new ResRuleError('只有指派的審核主管可以在「主管審核中」時同意');
        writeReview(req, 'MANAGER', 'APPROVE', 'MGR_REVIEW', 'GA_PROCESS', db.currentUser, comment);
    },

    /** 主管或總務不同意 → 結案 */
    reject(id: number, comment: string) {
        const req = getRequestOrThrow(id);
        const stage = this.actionsFor(req).reject;
        if (!stage) throw new ResRuleError('目前身分無法對此申請表示不同意');
        writeReview(req, stage, 'REJECT', req.Status, 'REJECTED', db.currentUser, comment);
    },

    /** 總務辦理完成：預約 → APPROVED；領用 → 填實發數量後 ISSUED */
    complete(id: number, comment: string | null, issued?: Record<number, number>) {
        const req = getRequestOrThrow(id);
        if (!this.actionsFor(req).complete) throw new ResRuleError('只有總務承辦可以在「總務辦理中」時辦理完成');
        if (req.UsageMode === 'REQUISITION') {
            const items = this.getItems(req.Id);
            for (const it of items) {
                const q = issued?.[it.Id];
                if (q == null || !Number.isInteger(q) || q < 0 || q > it.Quantity) throw new ResRuleError(`「${it.ResourceName}」的實發數量須介於 0 與 ${it.Quantity} 之間`);
            }
            if (items.every((it) => issued![it.Id] === 0)) throw new ResRuleError('所有品項實發皆為 0，整張單無法發放時請改用「不同意」');
            if (items.some((it) => issued![it.Id]! < it.Quantity) && !comment?.trim()) throw new ResRuleError('有品項少發時，請於意見說明原因');
            items.forEach((it) => (it.IssuedQuantity = issued![it.Id]!));
        }
        writeReview(req, 'GA', 'COMPLETE', 'GA_PROCESS', req.UsageMode === 'BOOKING' ? 'APPROVED' : 'ISSUED', db.currentUser, comment);
    },

    /** 申請人或總務取消（APPROVED 限使用開始前） */
    cancel(id: number, comment: string | null) {
        const req = getRequestOrThrow(id);
        const stage = this.actionsFor(req).cancel;
        if (!stage) throw new ResRuleError(req.Status === 'APPROVED' ? '已開始使用的預約不可取消' : '目前身分無法取消此申請');
        writeReview(req, stage, 'CANCEL', req.Status, 'CANCELLED', db.currentUser, comment);
    },

    /** 總務新增暫停借用；與審核中／已核准預約衝突時不可儲存，須先聯繫申請人取消或改期 */
    addUnavailable(input: Pick<ResUnavailable, 'Resource_id' | 'ReasonType' | 'Reason' | 'StartTime' | 'EndTime'>): ResUnavailable {
        if (!this.isGA()) throw new ResRuleError('只有總務承辦可以設定暫停借用');
        const res = this.getResource(input.Resource_id);
        if (!res || res.UsageMode !== 'BOOKING') throw new ResRuleError('暫停借用僅適用於預約類資源');
        if (!input.StartTime || !input.EndTime || input.EndTime <= input.StartTime) throw new ResRuleError('結束時間須晚於開始時間');
        const conflicts = db.requests.filter((r) => r.Resource_id === res.Id && OCCUPYING_STATUSES.includes(r.Status) && overlaps(r.StartTime!, r.EndTime!, input.StartTime, input.EndTime));
        if (conflicts.length)
            throw new ResRuleError(
                `與既有預約衝突，請先聯繫申請人取消或改期：${conflicts.map((r) => `#${r.Id} ${r.StartTime}～${r.EndTime!.slice(11)}（${userName(r.Applicant_User_No)}，${REQUEST_STATUS[r.Status].label}）`).join('；')}`
            );
        const row: ResUnavailable = {
            Id: ++seq.unavailable,
            Resource_id: res.Id,
            ReasonType: input.ReasonType,
            Reason: input.Reason?.trim() || null,
            StartTime: input.StartTime,
            EndTime: input.EndTime,
            Enabled: true,
            update_dt: null,
            update_user: null,
            insert_dt: nowText(),
            insert_user: db.currentUser
        };
        db.unavailable.push(row);
        return row;
    },

    /** 取消暫停借用（Enabled = false，立即釋放時段，紀錄保留） */
    cancelUnavailable(id: number) {
        if (!this.isGA()) throw new ResRuleError('只有總務承辦可以取消暫停借用');
        const row = db.unavailable.find((u) => u.Id === id);
        if (!row || !row.Enabled) return;
        Object.assign(row, { Enabled: false, update_dt: nowText(), update_user: db.currentUser });
    }

    //#endregion
};

//#endregion

seedResources();
seedUnavailable();
seedRequests();

// 行事曆（CAL/Calendar）DEMO 假資料與業務規則。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「行事曆資料表」：
//   CAL_tbCustomGroup（使用者自訂群組）／CAL_tbCustomGroupMember（自訂群組成員）／
//   CAL_tbCalendar（行事曆主檔）／CAL_tbCalendarUserSetting（使用者顯示設定）。
// 一個自訂群組可有多本 CUSTOM 行事曆，成員名單與權限以群組為單位、群組內各本共用。
// 規格中「事件、與會者、分享權限、重複事件例外與提醒」資料表尚未定案，事件以 CalEventDraft 暫定欄位模擬，
// 資料表定案後再對齊欄位。RESOURCE 行事曆的事件不另存，直接由資源管理 DEMO（resDemoService.ts）的
// 預約申請（審核中＋已核准）與暫停借用設定推導，與規格「事件由資源管理模組自動寫入」的結果一致。
// 資料庫 CHECK／部分唯一索引／複合 FK 與應用層規則（存取權、擁有者不可為成員…）在此以前端程式模擬，
// 違反時丟出 CalRuleError。目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { dayText, nowText, OCCUPYING_STATUSES, ORGS, POSITIONS, REASON_TYPES, REQUEST_STATUS, RESOURCE_TYPES, ResDemoService, BOOKING_TYPES, orgName, userName } from '@/pages/RES/resDemoService';
import { reactive } from 'vue';

export class CalRuleError extends Error {}

//#region 列舉

export type CalendarType = 'PERSONAL' | 'ORG' | 'GROUP' | 'CUSTOM' | 'PUBLIC' | 'RESOURCE';
export type MemberPermission = 'READ' | 'EDIT';
/** 使用者對某本行事曆的有效權限（應用層判斷結果） */
export type AccessLevel = 'NONE' | 'READ' | 'EDIT' | 'OWNER';

/** color 為「前端依 CalendarType 給的預設色」，即顏色決定順序的最後一層 */
export const CALENDAR_TYPES: Record<CalendarType, { label: string; icon: string; color: string; hint: string }> = {
    PERSONAL: { label: '個人', icon: 'pi pi-user', color: '#3B82F6', hint: '僅擁有者可讀寫' },
    CUSTOM: { label: '自訂群組', icon: 'pi pi-users', color: '#8B5CF6', hint: '群組擁有者管理成員與行事曆；成員依 READ／EDIT 瀏覽或編輯群組內所有行事曆' },
    ORG: { label: '組織', icon: 'pi pi-sitemap', color: '#10B981', hint: '該組織及下層組織成員可讀' },
    GROUP: { label: '權限群組', icon: 'pi pi-lock', color: '#F59E0B', hint: '所屬啟用權限群組的成員可讀' },
    PUBLIC: { label: '全公司', icon: 'pi pi-globe', color: '#EF4444', hint: '所有已登入使用者可讀' },
    RESOURCE: { label: '資源', icon: 'pi pi-building', color: '#64748B', hint: '所有已登入使用者可讀；行程由資源管理模組寫入，唯讀' }
};

/** 側欄分組顯示順序 */
export const TYPE_ORDER: CalendarType[] = ['PERSONAL', 'CUSTOM', 'ORG', 'GROUP', 'PUBLIC', 'RESOURCE'];

export const MEMBER_PERMISSIONS: Record<MemberPermission, string> = {
    READ: '僅瀏覽',
    EDIT: '可新增、修改行程'
};

export const ACCESS_LABELS: Record<AccessLevel, string> = {
    NONE: '無權限',
    READ: '唯讀',
    EDIT: '可編輯',
    OWNER: '擁有者'
};

export const COLOR_SWATCHES = ['#3B82F6', '#0EA5E9', '#14B8A6', '#10B981', '#84CC16', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#8B5CF6', '#6366F1', '#64748B'];

const COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

//#endregion

//#region 資料表型別

/** CAL_tbCalendar */
export interface CalCalendar {
    Id: number;
    Name: string;
    Description: string | null;
    CalendarType: CalendarType;
    User_No: string | null;
    Org_id: number | null;
    UserGroup_id: number | null;
    CustomGroup_id: number | null;
    Resource_id: number | null;
    Color: string | null;
    IsDefault: boolean;
    Ord: number;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** CAL_tbCustomGroup */
export interface CalCustomGroup {
    Id: number;
    Name: string;
    Description: string | null;
    Owner_User_No: string;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** CAL_tbCustomGroupMember */
export interface CalMember {
    CustomGroup_id: number;
    User_No: string;
    Permission: MemberPermission;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** CAL_tbCalendarUserSetting */
export interface CalUserSetting {
    User_No: string;
    Calendar_id: number;
    IsVisible: boolean;
    Color: string | null;
    Ord: number | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/**
 * DEMO 暫定事件（事件資料表尚未定案，欄位僅供畫面示範）。
 * StartTime／EndTime 格式 yyyy-MM-dd hh:mm；全天事件為 起日 00:00 ～ 迄日 23:59。
 */
export interface CalEventDraft {
    Id: number;
    Calendar_id: number;
    Title: string;
    StartTime: string;
    EndTime: string;
    AllDay: boolean;
    Location: string | null;
    Description: string | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** 畫面顯示用事件：一般事件，或由資源管理模組推導的資源占用 */
export interface CalViewEvent {
    key: string;
    Calendar_id: number;
    title: string;
    start: string;
    end: string;
    allDay: boolean;
    location: string | null;
    description: string | null;
    color: string;
    source: 'EVENT' | 'RES_REVIEWING' | 'RES_APPROVED' | 'RES_UNAVAILABLE';
    /** 目前使用者是否可修改（RESOURCE 一律 false） */
    editable: boolean;
    eventId: number | null;
    requestId: number | null;
}

//#endregion

//#region 人員／權限群組（SYS_tbGroup／SYS_tbUserGroup 的 DEMO 子集；組織與任職沿用 resDemoService）

export interface DemoGroup {
    Id: number;
    Name: string;
    Enabled: boolean;
}

export const GROUPS: DemoGroup[] = [
    { Id: 1, Name: '系統管理員', Enabled: true },
    { Id: 2, Name: '資安推動小組', Enabled: true },
    { Id: 3, Name: '職工福利委員會', Enabled: true },
    { Id: 4, Name: '舊版 ERP 專案組', Enabled: false } // 停用群組：成員不再看得到該群組行事曆
];

/** SYS_tbUserGroup */
export const USER_GROUPS: { User_No: string; UserGroup_id: number }[] = [
    { User_No: 'E00001', UserGroup_id: 1 },
    { User_No: 'E10035', UserGroup_id: 1 },
    { User_No: 'E10035', UserGroup_id: 2 },
    { User_No: 'E10021', UserGroup_id: 2 },
    { User_No: 'E10021', UserGroup_id: 3 },
    { User_No: 'E10021', UserGroup_id: 4 },
    { User_No: 'E30008', UserGroup_id: 3 },
    { User_No: 'E70005', UserGroup_id: 3 }
];

/** 可加入自訂群組的人員（SYS_tbUser 的 DEMO 子集，IsActive = true） */
export const MEMBER_CANDIDATES = ['E00001', 'E10021', 'E10035', 'E10040', 'E20012', 'E30008', 'E70005'];

/** DEMO 身分切換清單 */
export const CAL_PERSONAS: { User_No: string; role: string; icon: string }[] = [
    { User_No: 'E10021', role: '一般同仁（資訊處，兼任工務處）', icon: 'pi pi-user' },
    { User_No: 'E10035', role: '資訊處主管', icon: 'pi pi-id-card' },
    { User_No: 'E30008', role: '工務處主管', icon: 'pi pi-id-card' },
    { User_No: 'E00001', role: '總經理（總公司主管）', icon: 'pi pi-crown' },
    { User_No: 'E70005', role: '總務承辦（全公司行事曆維護者）', icon: 'pi pi-briefcase' },
    { User_No: 'E20012', role: '人資處同仁（首次進入行事曆）', icon: 'pi pi-user-plus' }
];

export function groupName(id: number | null): string {
    return GROUPS.find((g) => g.Id === id)?.Name ?? String(id ?? '');
}

/** 組織本身及所有上層組織 id */
function orgWithAncestors(orgId: number): number[] {
    const ids: number[] = [];
    let org = ORGS.find((o) => o.Id === orgId);
    while (org && !ids.includes(org.Id)) {
        ids.push(org.Id);
        const parentId = org.ParentId;
        org = ORGS.find((o) => o.Id === parentId);
    }
    return ids;
}

//#endregion

//#region 日期工具（字串 yyyy-MM-dd／yyyy-MM-dd hh:mm，可直接字串比較）

export function parseDay(day: string): Date {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y!, m! - 1, d!);
}

export function shiftDay(day: string, offset: number): string {
    return parseDay(day).addDays(offset).format('yyyy-MM-dd');
}

export { dayText, nowText, userName, orgName };

function at(offset: number, time: string): string {
    return `${dayText(offset)} ${time}`;
}

//#endregion

//#region 假資料

const db = reactive({
    currentUser: 'E10021',
    customGroups: [] as CalCustomGroup[],
    members: [] as CalMember[],
    calendars: [] as CalCalendar[],
    settings: [] as CalUserSetting[],
    events: [] as CalEventDraft[]
});

const seq = { group: 0, calendar: 0, event: 0 };

function addGroup(g: Pick<CalCustomGroup, 'Name' | 'Owner_User_No'> & Partial<CalCustomGroup>): CalCustomGroup {
    const row: CalCustomGroup = { Id: ++seq.group, Description: null, Enabled: true, update_dt: null, update_user: null, insert_dt: at(-30, '10:00'), insert_user: g.Owner_User_No, ...g };
    checkGroupText(row.Name, row.Description);
    db.customGroups.push(row);
    return db.customGroups[db.customGroups.length - 1]!;
}

function addCalendar(c: Pick<CalCalendar, 'Name' | 'CalendarType'> & Partial<CalCalendar>): CalCalendar {
    const row: CalCalendar = {
        Id: ++seq.calendar,
        Description: null,
        User_No: null,
        Org_id: null,
        UserGroup_id: null,
        CustomGroup_id: null,
        Resource_id: null,
        Color: null,
        IsDefault: false,
        Ord: 0,
        Enabled: true,
        update_dt: null,
        update_user: null,
        insert_dt: at(-60, '09:00'),
        insert_user: 'E70005',
        ...c
    };
    checkCalendar(row);
    db.calendars.push(row);
    return db.calendars[db.calendars.length - 1]!;
}

function addEvent(calendarId: number, Title: string, StartTime: string, EndTime: string, extra: Partial<CalEventDraft> = {}) {
    const cal = db.calendars.find((c) => c.Id === calendarId)!;
    const owner = cal.User_No ?? db.customGroups.find((g) => g.Id === cal.CustomGroup_id)?.Owner_User_No ?? null;
    db.events.push({
        Id: ++seq.event,
        Calendar_id: calendarId,
        Title,
        StartTime,
        EndTime,
        AllDay: false,
        Location: null,
        Description: null,
        update_dt: null,
        update_user: null,
        insert_dt: at(-14, '09:00'),
        insert_user: owner ?? cal.insert_user,
        ...extra
    });
}

function allDay(calendarId: number, Title: string, fromOffset: number, toOffset: number, extra: Partial<CalEventDraft> = {}) {
    addEvent(calendarId, Title, at(fromOffset, '00:00'), at(toOffset, '23:59'), { AllDay: true, ...extra });
}

function seed() {
    // PERSONAL：E10021、E10035 已使用過行事曆；其他人首次進入時由 ensureDefaultCalendar 自動建立
    const p21 = addCalendar({ Name: '我的行事曆', CalendarType: 'PERSONAL', User_No: 'E10021', IsDefault: true, insert_user: 'E10021', insert_dt: at(-120, '08:40') });
    const p21b = addCalendar({ Name: '進修課程', Description: '個人第二本行事曆（非預設）', CalendarType: 'PERSONAL', User_No: 'E10021', Color: '#14B8A6', Ord: 1, insert_user: 'E10021', insert_dt: at(-40, '12:10') });
    const p35 = addCalendar({ Name: '我的行事曆', CalendarType: 'PERSONAL', User_No: 'E10035', IsDefault: true, insert_user: 'E10035', insert_dt: at(-200, '08:30') });

    // CAL_tbCustomGroup：使用者自訂群組；群組底下可有多本 CUSTOM 行事曆
    const gEip = addGroup({ Name: 'EIP 專案小組', Description: 'EIP 建置專案成員', Owner_User_No: 'E10021', insert_dt: at(-30, '10:00') });
    const gBadminton = addGroup({ Name: '週三羽球社', Description: '下班後羽球練球', Owner_User_No: 'E30008', insert_dt: at(-50, '17:30') });
    const gOld = addGroup({ Name: '107 年度教育訓練籌備', Owner_User_No: 'E10021', Enabled: false, update_dt: at(-20, '09:00'), update_user: 'E10021', insert_dt: at(-300, '10:00') }); // 停用群組示範

    // CUSTOM 行事曆（CustomGroup_id）
    const eip = addCalendar({ Name: 'EIP 專案會議', Description: '例行會議與訪談', CalendarType: 'CUSTOM', CustomGroup_id: gEip.Id, Color: '#8B5CF6', insert_user: 'E10021', insert_dt: at(-30, '10:00') });
    const eipMilestone = addCalendar({ Name: 'EIP 專案里程碑', Description: '上線、測試、交付時程', CalendarType: 'CUSTOM', CustomGroup_id: gEip.Id, Color: '#6366F1', Ord: 1, insert_user: 'E10021', insert_dt: at(-25, '14:00') });
    addCalendar({ Name: 'EIP 舊版需求追蹤', CalendarType: 'CUSTOM', CustomGroup_id: gEip.Id, Ord: 2, Enabled: false, update_dt: at(-5, '09:00'), update_user: 'E10021', insert_user: 'E10021', insert_dt: at(-28, '09:00') }); // 群組內個別停用示範
    const badminton = addCalendar({ Name: '週三羽球社', CalendarType: 'CUSTOM', CustomGroup_id: gBadminton.Id, Color: '#EC4899', insert_user: 'E30008', insert_dt: at(-50, '17:30') });
    const oldTeam = addCalendar({ Name: '107 年度教育訓練籌備', CalendarType: 'CUSTOM', CustomGroup_id: gOld.Id, insert_user: 'E10021', insert_dt: at(-300, '10:00') });

    // ORG
    const it = addCalendar({ Name: '資訊處行事曆', CalendarType: 'ORG', Org_id: 10, Ord: 1, insert_user: 'E10035' });
    addCalendar({ Name: '人資處行事曆', CalendarType: 'ORG', Org_id: 20, Ord: 2, insert_user: 'E00001' });
    const eng = addCalendar({ Name: '工務處行事曆', CalendarType: 'ORG', Org_id: 30, Ord: 3, insert_user: 'E30008' });
    const hq = addCalendar({ Name: '總公司行事曆', Description: '主管會報等總公司層級行程；所有下層組織成員可讀', CalendarType: 'ORG', Org_id: 1, Ord: 0, Color: '#059669', insert_user: 'E00001' });

    // GROUP
    const sec = addCalendar({ Name: '資安推動小組行事曆', CalendarType: 'GROUP', UserGroup_id: 2, insert_user: 'E10035' });
    const welfare = addCalendar({ Name: '福委會活動', CalendarType: 'GROUP', UserGroup_id: 3, Color: '#F97316', insert_user: 'E70005' });
    const erp = addCalendar({ Name: '舊版 ERP 專案組行事曆', CalendarType: 'GROUP', UserGroup_id: 4, insert_user: 'E10035' });

    // PUBLIC
    const pub = addCalendar({ Name: '全公司行事曆', Description: '全公司活動、演練與宣導', CalendarType: 'PUBLIC', insert_user: 'E70005' });

    // RESOURCE：每項 BOOKING 類資源一本（Name 預設為資源名稱；資源停用時一併停用）
    for (const t of BOOKING_TYPES) {
        for (const r of ResDemoService.getResources(t, true)) {
            addCalendar({ Name: r.Name, CalendarType: 'RESOURCE', Resource_id: r.Id, Ord: r.Ord, Enabled: r.Enabled, insert_user: r.insert_user, insert_dt: r.insert_dt });
        }
    }

    // CAL_tbCustomGroupMember（擁有者不列入；權限套用於群組內所有行事曆）
    const member = (CustomGroup_id: number, User_No: string, Permission: MemberPermission, by: string, when: string) =>
        db.members.push({ CustomGroup_id, User_No, Permission, update_dt: null, update_user: null, insert_dt: when, insert_user: by });
    member(gEip.Id, 'E10035', 'READ', 'E10021', at(-30, '10:05'));
    member(gEip.Id, 'E10040', 'EDIT', 'E10021', at(-30, '10:05'));
    member(gEip.Id, 'E30008', 'READ', 'E10021', at(-12, '14:00'));
    member(gBadminton.Id, 'E10021', 'READ', 'E30008', at(-50, '17:35'));
    member(gBadminton.Id, 'E70005', 'EDIT', 'E30008', at(-50, '17:35'));
    member(gOld.Id, 'E10040', 'EDIT', 'E10021', at(-300, '10:05'));

    // CAL_tbCalendarUserSetting：只在使用者變更顯示設定時建立；E10021 隱藏大部分資源行事曆、自訂資訊處顏色
    const setting = (User_No: string, Calendar_id: number, s: Partial<CalUserSetting>) =>
        db.settings.push({ User_No, Calendar_id, IsVisible: true, Color: null, Ord: null, update_dt: null, update_user: null, insert_dt: at(-10, '09:00'), insert_user: User_No, ...s });
    setting('E10021', it.Id, { Color: '#0EA5E9' });
    setting('E10021', hq.Id, { IsVisible: false });
    for (const c of db.calendars.filter((x) => x.CalendarType === 'RESOURCE')) {
        const code = ResDemoService.getResource(c.Resource_id)?.ResourceCode;
        if (code !== 'R-12F-A' && code !== 'RCD-5678') setting('E10021', c.Id, { IsVisible: false });
    }

    // 事件（DEMO 暫定）
    addEvent(p21.Id, '牙醫回診', at(-2, '18:30'), at(-2, '19:30'), { Location: '北屯區某牙醫診所' });
    addEvent(p21.Id, 'EIP 前端行事曆開發', at(0, '09:00'), at(0, '12:00'));
    addEvent(p21.Id, '健康檢查', at(6, '08:00'), at(6, '11:00'), { Location: '員工健檢中心', Description: '前一晚 22:00 後禁食' });
    allDay(p21.Id, '特休', 9, 10, { Description: '已送假單' });
    addEvent(p21b.Id, 'PostgreSQL 進階課程', at(2, '19:00'), at(2, '21:30'), { Location: '線上' });
    addEvent(p21b.Id, 'PostgreSQL 進階課程', at(9, '19:00'), at(9, '21:30'), { Location: '線上' });
    addEvent(p35.Id, '與總經理一對一', at(1, '10:00'), at(1, '10:30'), { Location: '總經理室' });
    addEvent(p35.Id, '廠商簡報（資安監控）', at(3, '14:00'), at(3, '15:30'), { Location: '12F 小會議室' });

    addEvent(eip.Id, 'Sprint Review', at(-4, '15:00'), at(-4, '16:30'), { Location: '12F 大會議室', insert_user: 'E10040' });
    addEvent(eip.Id, '電子簽核需求訪談', at(0, '15:00'), at(0, '16:00'), { Location: '12F 小會議室', insert_user: 'E10040' });
    addEvent(eip.Id, 'Sprint Planning', at(3, '09:30'), at(3, '11:00'), { Location: '12F 大會議室' });
    allDay(eipMilestone.Id, '上線前壓力測試', 12, 13, { Description: '測試環境凍結，請勿部署' });
    allDay(eipMilestone.Id, '電子簽核模組驗收', 5, 5, { insert_user: 'E10040' });
    allDay(eipMilestone.Id, '行事曆模組規格凍結', -1, -1);
    addEvent(badminton.Id, '羽球練球', at(-5, '18:30'), at(-5, '20:30'), { Location: '北屯運動中心' });
    addEvent(badminton.Id, '羽球練球', at(2, '18:30'), at(2, '20:30'), { Location: '北屯運動中心' });
    addEvent(badminton.Id, '羽球練球', at(9, '18:30'), at(9, '20:30'), { Location: '北屯運動中心' });
    addEvent(oldTeam.Id, '教育訓練場地勘查', at(4, '10:00'), at(4, '11:00'));

    addEvent(it.Id, '資訊處處務會議', at(1, '14:00'), at(1, '16:00'), { Location: '12F 大會議室' });
    addEvent(it.Id, '機房年度停機維護', at(5, '20:00'), at(6, '06:00'), { Location: '北屯機廠機房', Description: '跨日行程示範' });
    addEvent(eng.Id, '工程進度協調會', at(0, '13:00'), at(0, '14:30'), { Location: '3F 第二會議室' });
    allDay(eng.Id, '工務處季度工安宣導', 3, 3, { Location: '多功能活動廳' });
    addEvent(hq.Id, '主管會報', at(-1, '09:00'), at(-1, '11:00'), { Location: '行政大樓 15F' });
    addEvent(hq.Id, '主管會報', at(6, '09:00'), at(6, '11:00'), { Location: '行政大樓 15F' });

    addEvent(sec.Id, '資安內部稽核', at(4, '09:00'), at(4, '17:00'), { Location: '資訊處' });
    allDay(sec.Id, '社交工程演練期間', -3, 2);
    allDay(welfare.Id, '員工旅遊報名截止', 7, 7);
    addEvent(welfare.Id, '福委會例會', at(-6, '12:10'), at(-6, '13:00'), { Location: '員工餐廳包廂' });
    addEvent(erp.Id, 'ERP 資料移轉檢討', at(1, '09:00'), at(1, '10:00'));

    allDay(pub.Id, '全公司消防演練', 8, 8, { Location: '各站區', Description: '依各站區排定時段進行' });
    addEvent(pub.Id, '年終尾牙', at(16, '18:00'), at(16, '21:00'), { Location: '台中國際會展中心' });
    allDay(pub.Id, '個資保護宣導週', -1, 3);
}

//#endregion

//#region 內部規則

/** 對應 CAL_tbCalendar 的 CHECK 約束與部分唯一索引 */
function checkCalendar(c: CalCalendar) {
    if (!c.Name.trim()) throw new CalRuleError('請填寫行事曆名稱');
    if (c.Name.length > 50) throw new CalRuleError('行事曆名稱最多 50 字');
    if ((c.Description?.length ?? 0) > 200) throw new CalRuleError('行事曆說明最多 200 字');
    if (c.Color != null && !COLOR_RE.test(c.Color)) throw new CalRuleError('顏色格式須為 #RRGGBB');
    const owner = { PERSONAL: 'User_No', CUSTOM: 'CustomGroup_id', ORG: 'Org_id', GROUP: 'UserGroup_id', RESOURCE: 'Resource_id', PUBLIC: null }[c.CalendarType];
    for (const f of ['User_No', 'CustomGroup_id', 'Org_id', 'UserGroup_id', 'Resource_id'] as const) {
        if ((f === owner) !== (c[f] != null)) throw new CalRuleError(`CalendarType=${c.CalendarType} 時歸屬欄位不符（${f}）`);
    }
    if (c.IsDefault && c.CalendarType !== 'PERSONAL') throw new CalRuleError('只有個人行事曆可設為預設行事曆');
    if (c.IsDefault && db.calendars.some((x) => x.Id !== c.Id && x.IsDefault && x.User_No === c.User_No)) throw new CalRuleError('每位使用者最多一本預設行事曆');
    if (c.CalendarType === 'RESOURCE' && db.calendars.some((x) => x.Id !== c.Id && x.CalendarType === 'RESOURCE' && x.Resource_id === c.Resource_id)) throw new CalRuleError('每項資源最多一本資源行事曆');
}

function getCalendarOrThrow(id: number): CalCalendar {
    const c = db.calendars.find((x) => x.Id === id);
    if (!c) throw new CalRuleError(`找不到行事曆 #${id}`);
    return c;
}

function getGroupOrThrow(id: number): CalCustomGroup {
    const g = db.customGroups.find((x) => x.Id === id);
    if (!g) throw new CalRuleError(`找不到自訂群組 #${id}`);
    return g;
}

function requireGroupOwner(g: CalCustomGroup, user: string) {
    if (g.Owner_User_No !== user) throw new CalRuleError('只有自訂群組的擁有者可以執行此操作');
}

/** 自訂群組行事曆所屬群組（非 CUSTOM 時丟錯） */
function groupOfCalendar(c: CalCalendar): CalCustomGroup {
    if (c.CalendarType !== 'CUSTOM' || c.CustomGroup_id == null) throw new CalRuleError('此操作僅適用於自訂群組行事曆');
    return getGroupOrThrow(c.CustomGroup_id);
}

function checkGroupText(Name: string, Description: string | null) {
    if (!Name.trim()) throw new CalRuleError('請填寫群組名稱');
    if (Name.length > 50) throw new CalRuleError('群組名稱最多 50 字');
    if ((Description?.length ?? 0) > 200) throw new CalRuleError('群組說明最多 200 字');
}

function getEventOrThrow(id: number): CalEventDraft {
    const e = db.events.find((x) => x.Id === id);
    if (!e) throw new CalRuleError(`找不到行程 #${id}`);
    return e;
}

//#endregion

//#region 公開 API

export interface EventInput {
    Calendar_id: number;
    Title: string;
    StartTime: string;
    EndTime: string;
    AllDay: boolean;
    Location: string | null;
    Description: string | null;
}

export interface CalendarListItem {
    calendar: CalCalendar;
    access: AccessLevel;
    visible: boolean;
    color: string;
    ord: number;
    /** 側欄附註，如「擁有者：王小明」「3 位成員」 */
    note: string;
}

export const CalDemoService = {
    get currentUser(): string {
        return db.currentUser;
    },
    set currentUser(v: string) {
        db.currentUser = v;
    },

    //#region 存取規則（應用層，分享權限表建立前的暫行規則）

    /**
     * PERSONAL：擁有者讀寫；CUSTOM：所屬群組擁有者讀寫並管理、群組成員依 Permission（群組停用時皆不可見）；
     * ORG：該組織及下層組織成員讀取，該組織主管可編輯（暫行角色規則）；
     * GROUP：所屬啟用群組成員讀取，行事曆建立者可編輯（暫行）；
     * PUBLIC：已登入者讀取，總務承辦可編輯（暫行）；RESOURCE：已登入者唯讀。
     * 停用的行事曆不顯示（自訂群組擁有者仍可在「管理群組」中看到並重新啟用）。
     */
    accessOf(c: CalCalendar, user = db.currentUser): AccessLevel {
        switch (c.CalendarType) {
            case 'PERSONAL':
                return c.User_No === user ? 'OWNER' : 'NONE';
            case 'CUSTOM': {
                const g = db.customGroups.find((x) => x.Id === c.CustomGroup_id);
                if (!g?.Enabled) return 'NONE';
                if (g.Owner_User_No === user) return 'OWNER';
                const m = db.members.find((x) => x.CustomGroup_id === g.Id && x.User_No === user);
                return m ? m.Permission : 'NONE';
            }
            case 'ORG': {
                const mine = POSITIONS.filter((p) => p.User_No === user);
                if (mine.some((p) => p.Org_id === c.Org_id && p.IsManager)) return 'EDIT';
                return mine.some((p) => orgWithAncestors(p.Org_id).includes(c.Org_id!)) ? 'READ' : 'NONE';
            }
            case 'GROUP': {
                const group = GROUPS.find((g) => g.Id === c.UserGroup_id);
                if (!group?.Enabled || !USER_GROUPS.some((ug) => ug.User_No === user && ug.UserGroup_id === group.Id)) return 'NONE';
                return c.insert_user === user ? 'EDIT' : 'READ';
            }
            case 'PUBLIC':
                return ResDemoService.isGA(user) ? 'EDIT' : 'READ';
            case 'RESOURCE':
                return 'READ';
        }
    },

    canWrite(c: CalCalendar, user = db.currentUser): boolean {
        const a = this.accessOf(c, user);
        return c.Enabled && c.CalendarType !== 'RESOURCE' && (a === 'OWNER' || a === 'EDIT');
    },

    //#endregion

    //#region 生命週期

    /** 使用者首次進入行事曆時自動建立一本預設個人行事曆；回傳新建的行事曆（已有則 null） */
    ensureDefaultCalendar(user = db.currentUser): CalCalendar | null {
        if (db.calendars.some((c) => c.CalendarType === 'PERSONAL' && c.User_No === user && c.IsDefault)) return null;
        return addCalendar({ Name: '我的行事曆', CalendarType: 'PERSONAL', User_No: user, IsDefault: true, insert_dt: nowText(), insert_user: user });
    },

    defaultCalendar(user = db.currentUser): CalCalendar | undefined {
        return db.calendars.find((c) => c.CalendarType === 'PERSONAL' && c.User_No === user && c.IsDefault);
    },

    //#endregion

    //#region 查詢

    getCalendar(id: number | null): CalCalendar | undefined {
        return db.calendars.find((c) => c.Id === id);
    },

    getSetting(calendarId: number, user = db.currentUser): CalUserSetting | undefined {
        return db.settings.find((s) => s.User_No === user && s.Calendar_id === calendarId);
    },

    /** 顏色決定順序：CAL_tbCalendarUserSetting.Color → CAL_tbCalendar.Color → 依 CalendarType 的預設色 */
    colorOf(c: CalCalendar, user = db.currentUser): string {
        return this.getSetting(c.Id, user)?.Color ?? c.Color ?? CALENDAR_TYPES[c.CalendarType].color;
    },

    /** 使用者可見的行事曆（啟用且有讀取權），依類型分組後以 設定 Ord → 行事曆 Ord 排序 */
    visibleCalendars(user = db.currentUser): CalendarListItem[] {
        return db.calendars
            .filter((c) => c.Enabled && this.accessOf(c, user) !== 'NONE')
            .map((c) => {
                const s = this.getSetting(c.Id, user);
                return { calendar: c, access: this.accessOf(c, user), visible: s?.IsVisible ?? true, color: this.colorOf(c, user), ord: s?.Ord ?? c.Ord, note: this.noteOf(c, user) };
            })
            .sort((a, b) => TYPE_ORDER.indexOf(a.calendar.CalendarType) - TYPE_ORDER.indexOf(b.calendar.CalendarType) || a.ord - b.ord || a.calendar.Id - b.calendar.Id);
    },

    noteOf(c: CalCalendar, user = db.currentUser): string {
        switch (c.CalendarType) {
            case 'PERSONAL':
                return c.IsDefault ? '預設行事曆' : '';
            case 'CUSTOM': {
                const g = this.getGroup(c.CustomGroup_id);
                if (!g) return '';
                return g.Owner_User_No === user ? `群組：${g.Name}・${this.getMembers(g.Id).length} 位成員` : `群組：${g.Name}・擁有者 ${userName(g.Owner_User_No)}`;
            }
            case 'ORG':
                return orgName(c.Org_id);
            case 'GROUP':
                return `群組：${groupName(c.UserGroup_id)}`;
            case 'RESOURCE': {
                const r = ResDemoService.getResource(c.Resource_id);
                return r ? `${RESOURCE_TYPES[r.ResourceType].label}・${r.Location ?? ''}` : '';
            }
            default:
                return '';
        }
    },

    getGroup(id: number | null): CalCustomGroup | undefined {
        return db.customGroups.find((g) => g.Id === id);
    },

    /** 我擁有的自訂群組（含已停用，供管理） */
    ownedGroups(user = db.currentUser): CalCustomGroup[] {
        return db.customGroups.filter((g) => g.Owner_User_No === user);
    },

    /** 群組內的行事曆（含已停用） */
    calendarsOfGroup(groupId: number): CalCalendar[] {
        return db.calendars.filter((c) => c.CalendarType === 'CUSTOM' && c.CustomGroup_id === groupId).sort((a, b) => a.Ord - b.Ord || a.Id - b.Id);
    },

    getMembers(groupId: number): CalMember[] {
        return db.members.filter((m) => m.CustomGroup_id === groupId);
    },

    writableCalendars(user = db.currentUser): CalCalendar[] {
        return this.visibleCalendars(user)
            .map((x) => x.calendar)
            .filter((c) => this.canWrite(c, user));
    },

    /** 期間內（含頭尾日）顯示中的行事曆事件；RESOURCE 事件由資源管理資料推導 */
    getEvents(fromDay: string, toDay: string, user = db.currentUser): CalViewEvent[] {
        const from = `${fromDay} 00:00`;
        const to = `${toDay} 23:59`;
        const inRange = (s: string, e: string) => s <= to && e >= from;
        const list: CalViewEvent[] = [];
        for (const item of this.visibleCalendars(user).filter((x) => x.visible)) {
            const c = item.calendar;
            if (c.CalendarType === 'RESOURCE') {
                for (const r of ResDemoService.getRequests()) {
                    if (r.Resource_id !== c.Resource_id || !OCCUPYING_STATUSES.includes(r.Status) || !inRange(r.StartTime!, r.EndTime!)) continue;
                    const approved = r.Status === 'APPROVED';
                    list.push({
                        key: `REQ-${r.Id}`,
                        Calendar_id: c.Id,
                        title: `${approved ? '' : '【審核中】'}${r.Purpose}`,
                        start: r.StartTime!,
                        end: r.EndTime!,
                        allDay: false,
                        location: ResDemoService.getResource(r.Resource_id)?.Location ?? null,
                        description: `申請人：${userName(r.Applicant_User_No)}（${orgName(r.Applicant_Org_id)}）・${REQUEST_STATUS[r.Status].label}`,
                        color: item.color,
                        source: approved ? 'RES_APPROVED' : 'RES_REVIEWING',
                        editable: false,
                        eventId: null,
                        requestId: r.Id
                    });
                }
                for (const u of ResDemoService.getUnavailable()) {
                    if (u.Resource_id !== c.Resource_id || !u.Enabled || !inRange(u.StartTime, u.EndTime)) continue;
                    list.push({
                        key: `UNA-${u.Id}`,
                        Calendar_id: c.Id,
                        title: `暫停借用：${REASON_TYPES[u.ReasonType]}`,
                        start: u.StartTime,
                        end: u.EndTime,
                        allDay: false,
                        location: null,
                        description: u.Reason,
                        color: '#94A3B8',
                        source: 'RES_UNAVAILABLE',
                        editable: false,
                        eventId: null,
                        requestId: null
                    });
                }
                continue;
            }
            const editable = this.canWrite(c, user);
            for (const e of db.events) {
                if (e.Calendar_id !== c.Id || !inRange(e.StartTime, e.EndTime)) continue;
                list.push({ key: `EVT-${e.Id}`, Calendar_id: c.Id, title: e.Title, start: e.StartTime, end: e.EndTime, allDay: e.AllDay, location: e.Location, description: e.Description, color: item.color, source: 'EVENT', editable, eventId: e.Id, requestId: null });
            }
        }
        return list.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
    },

    getEvent(id: number | null): CalEventDraft | undefined {
        return db.events.find((e) => e.Id === id);
    },

    /** 資料表檢視用：原始資料列 */
    rawTables() {
        return { customGroups: db.customGroups, members: db.members, calendars: db.calendars, settings: db.settings, events: db.events };
    },

    //#endregion

    //#region 顯示設定（CAL_tbCalendarUserSetting，變更時才 upsert）

    upsertSetting(calendarId: number, patch: Partial<Pick<CalUserSetting, 'IsVisible' | 'Color' | 'Ord'>>, user = db.currentUser): CalUserSetting {
        const c = getCalendarOrThrow(calendarId);
        if (this.accessOf(c, user) === 'NONE') throw new CalRuleError('沒有此行事曆的讀取權，無法建立顯示設定');
        if (patch.Color != null && !COLOR_RE.test(patch.Color)) throw new CalRuleError('顏色格式須為 #RRGGBB');
        let s = this.getSetting(calendarId, user);
        if (!s) {
            s = { User_No: user, Calendar_id: calendarId, IsVisible: true, Color: null, Ord: null, update_dt: null, update_user: null, insert_dt: nowText(), insert_user: user };
            db.settings.push(s);
            s = db.settings[db.settings.length - 1]!; // 取回 reactive proxy
        } else {
            s.update_dt = nowText();
            s.update_user = user;
        }
        Object.assign(s, patch);
        return s;
    },

    /** 同類型內上下移動：為該類型所有可見行事曆寫入使用者排序 */
    move(calendarId: number, dir: -1 | 1, user = db.currentUser) {
        const c = getCalendarOrThrow(calendarId);
        const group = this.visibleCalendars(user).filter((x) => x.calendar.CalendarType === c.CalendarType);
        const i = group.findIndex((x) => x.calendar.Id === calendarId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= group.length) return;
        const ids = group.map((x) => x.calendar.Id);
        [ids[i], ids[j]] = [ids[j]!, ids[i]!];
        ids.forEach((id, k) => {
            const cur = this.getSetting(id, user);
            if (cur?.Ord !== k) this.upsertSetting(id, { Ord: k }, user);
        });
    },

    /** 還原：顏色、排序改回 NULL（沿用行事曆設定） */
    resetSetting(calendarId: number, user = db.currentUser) {
        if (this.getSetting(calendarId, user)) this.upsertSetting(calendarId, { Color: null, Ord: null }, user);
    },

    //#endregion

    //#region 使用者自訂群組（CAL_tbCustomGroup／CAL_tbCustomGroupMember）與其 CUSTOM 行事曆

    /** 建立群組，同時建立第一本 CUSTOM 行事曆（Name 預設為群組名稱） */
    createGroup(input: { Name: string; Description: string | null; Color: string | null }, user = db.currentUser): CalCustomGroup {
        const Name = input.Name.trim();
        // 先驗證行事曆欄位，避免群組建立後第一本行事曆才失敗
        if (input.Color != null && !COLOR_RE.test(input.Color)) throw new CalRuleError('顏色格式須為 #RRGGBB');
        const g = addGroup({ Name, Description: input.Description?.trim() || null, Owner_User_No: user, insert_dt: nowText(), insert_user: user });
        addCalendar({ Name, CalendarType: 'CUSTOM', CustomGroup_id: g.Id, Color: input.Color, insert_dt: nowText(), insert_user: user });
        return g;
    },

    updateGroup(groupId: number, input: { Name: string; Description: string | null }, user = db.currentUser) {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        const Name = input.Name.trim();
        checkGroupText(Name, input.Description);
        Object.assign(g, { Name, Description: input.Description?.trim() || null, update_dt: nowText(), update_user: user });
    },

    /** 停用群組：群組內所有行事曆對擁有者與成員皆不顯示，行事曆列不連動修改 */
    setGroupEnabled(groupId: number, enabled: boolean, user = db.currentUser) {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        Object.assign(g, { Enabled: enabled, update_dt: nowText(), update_user: user });
    },

    /** 在群組下新增行事曆（僅群組擁有者；EDIT 成員不可） */
    addGroupCalendar(groupId: number, input: { Name: string; Description: string | null; Color: string | null }, user = db.currentUser): CalCalendar {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        const ord = Math.max(-1, ...this.calendarsOfGroup(g.Id).map((c) => c.Ord)) + 1;
        return addCalendar({ Name: input.Name.trim(), Description: input.Description?.trim() || null, Color: input.Color, Ord: ord, CalendarType: 'CUSTOM', CustomGroup_id: g.Id, insert_dt: nowText(), insert_user: user });
    },

    updateCalendar(calendarId: number, input: { Name: string; Description: string | null; Color: string | null }, user = db.currentUser) {
        const c = getCalendarOrThrow(calendarId);
        requireGroupOwner(groupOfCalendar(c), user);
        const next = { ...c, Name: input.Name.trim(), Description: input.Description?.trim() || null, Color: input.Color };
        checkCalendar(next);
        Object.assign(c, next, { update_dt: nowText(), update_user: user });
    },

    /** 個別停用群組內的行事曆；停用代替刪除，事件保留 */
    setCalendarEnabled(calendarId: number, enabled: boolean, user = db.currentUser) {
        const c = getCalendarOrThrow(calendarId);
        requireGroupOwner(groupOfCalendar(c), user);
        Object.assign(c, { Enabled: enabled, update_dt: nowText(), update_user: user });
    },

    addMember(groupId: number, memberNo: string, permission: MemberPermission, user = db.currentUser) {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        if (memberNo === g.Owner_User_No) throw new CalRuleError('擁有者不需加入成員');
        if (db.members.some((m) => m.CustomGroup_id === g.Id && m.User_No === memberNo)) throw new CalRuleError(`${userName(memberNo)} 已是成員`);
        db.members.push({ CustomGroup_id: g.Id, User_No: memberNo, Permission: permission, update_dt: null, update_user: null, insert_dt: nowText(), insert_user: user });
    },

    setMemberPermission(groupId: number, memberNo: string, permission: MemberPermission, user = db.currentUser) {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        const m = db.members.find((x) => x.CustomGroup_id === g.Id && x.User_No === memberNo);
        if (!m || m.Permission === permission) return;
        Object.assign(m, { Permission: permission, update_dt: nowText(), update_user: user });
    },

    /** 移出成員直接刪除該列 */
    removeMember(groupId: number, memberNo: string, user = db.currentUser) {
        const g = getGroupOrThrow(groupId);
        requireGroupOwner(g, user);
        const i = db.members.findIndex((x) => x.CustomGroup_id === g.Id && x.User_No === memberNo);
        if (i >= 0) db.members.splice(i, 1);
    },

    //#endregion

    //#region 事件（DEMO 暫定）

    saveEvent(id: number | null, input: EventInput, user = db.currentUser): CalEventDraft {
        const cal = getCalendarOrThrow(input.Calendar_id);
        if (cal.CalendarType === 'RESOURCE') throw new CalRuleError('資源行事曆的行程由資源管理模組寫入，請至「資源申請」預約');
        if (!this.canWrite(cal, user)) throw new CalRuleError(`您對「${cal.Name}」沒有編輯權限`);
        const title = input.Title.trim();
        if (!title) throw new CalRuleError('請填寫行程標題');
        if (input.EndTime < input.StartTime || (!input.AllDay && input.EndTime === input.StartTime)) throw new CalRuleError('結束時間須晚於開始時間');
        const fields = { Calendar_id: cal.Id, Title: title, StartTime: input.StartTime, EndTime: input.EndTime, AllDay: input.AllDay, Location: input.Location?.trim() || null, Description: input.Description?.trim() || null };
        if (id == null) {
            db.events.push({ Id: ++seq.event, ...fields, update_dt: null, update_user: null, insert_dt: nowText(), insert_user: user });
            return db.events[db.events.length - 1]!;
        }
        const e = getEventOrThrow(id);
        const from = getCalendarOrThrow(e.Calendar_id);
        if (!this.canWrite(from, user)) throw new CalRuleError(`您對「${from.Name}」沒有編輯權限`);
        Object.assign(e, fields, { update_dt: nowText(), update_user: user });
        return e;
    },

    deleteEvent(id: number, user = db.currentUser) {
        const e = getEventOrThrow(id);
        if (!this.canWrite(getCalendarOrThrow(e.Calendar_id), user)) throw new CalRuleError('沒有刪除此行程的權限');
        db.events.splice(db.events.indexOf(e), 1);
    }

    //#endregion
};

//#endregion

seed();

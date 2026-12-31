// 公告管理（ANN/AnnouncementAdmin）DEMO 假資料與業務規則。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「公告資料表」：
//   ANN_tcCategory（公告分類）／ANN_tbAnnouncement（公告主檔）／ANN_tbAnnouncementTarget（公告對象）／
//   ANN_ttAnnouncementReview（審核紀錄）／ANN_ttAnnouncementRead（點閱紀錄）。
// 流程為公告模組自己的「直屬主管審核」，不走電子簽核（不使用 WF_*）；不提供草稿，送出審核才取號。
// 資料庫 CHECK／trigger 與應用層驗證（狀態轉換、內容鎖定、執行人…）在此以前端程式模擬，
// 違反時丟出 AnnRuleError，頁面顯示錯誤訊息。之後接上 API 時回傳型別維持不變即可。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { GROUPS, USER_GROUPS, groupName } from '@/pages/CAL/calDemoService';
import { dayText, nowText, ORGS, orgName, POSITIONS, userName, type Severity } from '@/pages/RES/resDemoService';
import { formatIssuedCode } from '@/pages/WF/wfDemoService';
import { reactive } from 'vue';

export class AnnRuleError extends Error {}

//#region 列舉（對應資料表 CHECK 約束）

export type AnnStatus = 'REVIEWING' | 'RETURNED' | 'PUBLISHED' | 'REVOKED' | 'VOIDED';
/** 畫面顯示狀態：PUBLISHED 依當下時間推算為排程中／上架／下架，不另存欄位 */
export type DisplayStatus = 'REVIEWING' | 'RETURNED' | 'SCHEDULED' | 'ONLINE' | 'OFFLINE' | 'VOIDED';
export type ContentType = 'EDITOR' | 'PDF';
export type TargetType = 'ALL' | 'ORG' | 'GROUP' | 'USER';
export type ReviewAction = 'SUBMIT' | 'APPROVE' | 'RETURN' | 'REASSIGN' | 'REVOKE' | 'VOID';

export const DISPLAY_STATUS: Record<DisplayStatus, { label: string; severity: Severity }> = {
    REVIEWING: { label: '審核中', severity: 'warn' },
    RETURNED: { label: '退回', severity: 'danger' },
    SCHEDULED: { label: '排程中', severity: 'info' },
    ONLINE: { label: '上架', severity: 'success' },
    OFFLINE: { label: '下架', severity: 'secondary' },
    VOIDED: { label: '作廢', severity: 'contrast' }
};

/** 名稱與順序同知識管理的 KM_TARGET_TYPES */
export const TARGET_TYPES: Record<TargetType, { label: string; icon: string }> = {
    ALL: { label: '所有登入使用者', icon: 'pi pi-globe' },
    USER: { label: '指定人員', icon: 'pi pi-user' },
    GROUP: { label: '使用者群組', icon: 'pi pi-users' },
    ORG: { label: '組織（含下層）', icon: 'pi pi-sitemap' }
};

export const REVIEW_ACTIONS: Record<ReviewAction, { label: string; icon: string; color: string }> = {
    SUBMIT: { label: '送出審核', icon: 'pi pi-send', color: '#3b82f6' },
    APPROVE: { label: '核准', icon: 'pi pi-check', color: '#22c55e' },
    RETURN: { label: '退回', icon: 'pi pi-undo', color: '#ef4444' },
    REASSIGN: { label: '改派審核人', icon: 'pi pi-user-edit', color: '#8b5cf6' },
    REVOKE: { label: '手動下架', icon: 'pi pi-eye-slash', color: '#64748b' },
    VOID: { label: '刪除作廢', icon: 'pi pi-trash', color: '#334155' }
};

/** 允許的動作與狀態組合（ANN_ttAnnouncementReview 的 CHECK；null 為首次送審） */
const TRANSITIONS: Record<ReviewAction, { from: (AnnStatus | null)[]; to: AnnStatus }> = {
    SUBMIT: { from: [null, 'RETURNED'], to: 'REVIEWING' },
    APPROVE: { from: ['REVIEWING'], to: 'PUBLISHED' },
    RETURN: { from: ['REVIEWING'], to: 'RETURNED' },
    REASSIGN: { from: ['REVIEWING'], to: 'REVIEWING' },
    REVOKE: { from: ['PUBLISHED'], to: 'REVOKED' },
    VOID: { from: ['RETURNED'], to: 'VOIDED' }
};

/** 附件允許的副檔名 */
export const ATTACHMENT_EXTENSIONS = ['pdf', 'xlsx', 'docx', 'jpg', 'jpeg', 'png', 'odf'];
/** 單檔大小上限（MB）；正式版取自系統參數 */
export const ATTACHMENT_MAX_MB = 20;
/** 內文上限（ANN_tbAnnouncement.ContentHtml 的 CHECK）：以 UTF-8 位元組數計算，內嵌圖片一併計入 */
export const CONTENT_MAX_MB = 15;
export const CONTENT_MAX_BYTES = CONTENT_MAX_MB * 1024 * 1024;
/** 內文 PDF 原檔上限；轉成的圖片由後端壓縮，轉換後的內文另受 CONTENT_MAX_MB 限制 */
export const PDF_MAX_MB = 15;

//#endregion

//#region 資料表型別

/** ANN_tcCategory */
export interface AnnCategory {
    Id: number;
    Name: string;
    Purpose: string | null;
    Ord: number;
    Enabled: boolean;
}

/** ANN_tbAnnouncement */
export interface Announcement {
    DocType: 'ANN';
    OrgCode: string;
    PeriodKey: string;
    Seq: number;
    AnnouncementId: string;
    Category_id: number;
    Subject: string;
    ContentType: ContentType;
    ContentHtml: string;
    Publisher_User_No: string;
    PublishOrg_id: number;
    StartTime: string;
    EndTime: string | null;
    IsNotify: boolean;
    Notified_dt: string | null;
    IsTop: boolean;
    TopOrd: number | null;
    Status: AnnStatus;
    Submitted_dt: string;
    Reviewer_User_No: string;
    Reviewed_dt: string | null;
    ReviewedBy_User_No: string | null;
    ReviewComment: string | null;
    Revoked_dt: string | null;
    Revoked_user: string | null;
    RevokeReason: string | null;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** ANN_tbAnnouncementTarget */
export interface AnnTarget {
    Id: number;
    AnnouncementId: string;
    TargetType: TargetType;
    User_No: string | null;
    UserGroup_id: number | null;
    Org_id: number | null;
}

/** ANN_ttAnnouncementReview */
export interface AnnReview {
    Id: number;
    AnnouncementId: string;
    Action: ReviewAction;
    FromStatus: AnnStatus | null;
    ToStatus: AnnStatus;
    Actor_User_No: string;
    Reviewer_User_No: string;
    OnBehalfOf_User_No: string | null;
    Comment: string | null;
    Action_dt: string;
}

/** ANN_ttAnnouncementRead */
export interface AnnRead {
    AnnouncementId: string;
    User_No: string;
    ReadCount: number;
    FirstRead_dt: string;
    LastRead_dt: string;
}

/** 附件（正式版為 DOC_ttDocumentAttachment 關聯的文件版本；DEMO 只保留檔名與大小，不上傳） */
export interface AnnAttachment {
    AnnouncementId: string;
    FileName: string;
    Size: number;
}

export type TargetInput = Pick<AnnTarget, 'TargetType' | 'User_No' | 'UserGroup_id' | 'Org_id'>;

/** 新增／退回修改表單 */
export interface AnnForm {
    Category_id: number | null;
    PublishOrg_id: number | null;
    Subject: string;
    ContentType: ContentType;
    ContentHtml: string;
    StartTime: string | null;
    EndTime: string | null;
    IsNotify: boolean;
    targets: TargetInput[];
    attachments: { FileName: string; Size: number }[];
}

//#endregion

//#region 人員／角色（組織與任職沿用 resDemoService、使用者群組沿用 calDemoService）

/** SYS_tbOrg.SysCode */
const ORG_SYS_CODE: Record<number, string> = { 1: 'HQ', 10: 'IT', 20: 'HR', 30: 'EN', 70: 'GA' };

const ALL_USERS = [...new Set(POSITIONS.map((p) => p.User_No))];

/** 公告管理者角色及其任職單位（正式版由權限群組認定） */
const ANN_ADMINS: { User_No: string; Org_id: number }[] = [
    { User_No: 'E10021', Org_id: 10 },
    { User_No: 'E10021', Org_id: 30 },
    { User_No: 'E10040', Org_id: 10 },
    { User_No: 'E20012', Org_id: 20 },
    { User_No: 'E70005', Org_id: 70 },
    { User_No: 'E00001', Org_id: 1 }
];

/** 系統管理員（資訊處管理者）：檢視全部公告、手動下架、維護分類、設定置頂、改派審核人 */
const SYSTEM_ADMINS = new Set(['E10040']);

/** SYS_tbDelegate（ModuleCode = 'ANN' 且目前有效） */
const DELEGATES: { Delegator_User_No: string; Delegate_User_No: string }[] = [{ Delegator_User_No: 'E00001', Delegate_User_No: 'E10035' }];

/** DEMO 身分切換清單 */
export const ANN_PERSONAS: { User_No: string; role: string; icon: string }[] = [
    { User_No: 'E10021', role: '公告管理者（資訊處、工務處）', icon: 'pi pi-megaphone' },
    { User_No: 'E10035', role: '資訊處主管（代理總經理）', icon: 'pi pi-id-card' },
    { User_No: 'E10040', role: '系統管理員（資訊處管理者）', icon: 'pi pi-cog' },
    { User_No: 'E20012', role: '公告管理者（人資處）', icon: 'pi pi-megaphone' },
    { User_No: 'E30008', role: '工務處主管', icon: 'pi pi-id-card' },
    { User_No: 'E70005', role: '公告管理者（總務處）', icon: 'pi pi-megaphone' },
    { User_No: 'E00001', role: '總經理（最高主管）', icon: 'pi pi-crown' }
];

export const ORG_TARGET_OPTIONS = ORGS.map((o) => ({ label: o.ParentId === 0 ? `${o.Name}（含所有單位）` : o.Name, value: o.Id }));
export const USER_TARGET_OPTIONS = ALL_USERS.map((u) => ({ label: `${u} ${userName(u)}`, value: u }));

/** 啟用中的使用者群組；修改退回公告時，原本已選、之後停用的群組仍列出但標示停用 */
export function groupTargetOptions(selected: number[]): { label: string; value: number; disabled: boolean }[] {
    return GROUPS.filter((g) => g.Enabled || selected.includes(g.Id)).map((g) => ({ label: g.Enabled ? g.Name : `${g.Name}（已停用）`, value: g.Id, disabled: !g.Enabled && !selected.includes(g.Id) }));
}

/** 指定單位或其任一上層是否等於 target */
function isUnderOrg(orgId: number, target: number): boolean {
    let org = ORGS.find((o) => o.Id === orgId);
    while (org) {
        if (org.Id === target) return true;
        const parentId = org.ParentId;
        org = ORGS.find((o) => o.Id === parentId);
    }
    return false;
}

/** 直屬主管：由發布單位沿 ParentId 往上，略過發布者本人；到頂層仍無則為 null */
function findReviewer(publisher: string, orgId: number): string | null {
    let org = ORGS.find((o) => o.Id === orgId);
    while (org) {
        const id = org.Id;
        const manager = POSITIONS.find((p) => p.Org_id === id && p.IsManager && p.User_No !== publisher);
        if (manager) return manager.User_No;
        const parentId = org.ParentId;
        org = ORGS.find((o) => o.Id === parentId);
    }
    return null;
}

//#endregion

//#region HTML 清理與 PDF 轉圖（模擬後端處理）

const BLOCKED_TAGS = 'script,style,iframe,object,embed,link,meta,base,form,input,button,textarea,select,svg,math,template';

/** 移除可執行內容；正式版由後端以白名單清理 */
export function sanitizeHtml(html: string): string {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.body.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove());
    doc.body.querySelectorAll('*').forEach((el) => {
        for (const attr of el.getAttributeNames()) {
            const name = attr.toLowerCase();
            const isUrl = name === 'href' || name === 'src';
            const safeUrl = /^(https?:|mailto:|data:image\/|\/|#)/i.test(el.getAttribute(attr)!.trim());
            if (name.startsWith('on') || name === 'srcdoc' || name === 'srcset' || (isUrl && !safeUrl)) el.removeAttribute(attr);
        }
    });
    return doc.body.innerHTML;
}

/** UTF-8 位元組數，對應資料庫的 octet_length */
export function contentBytes(html: string): number {
    return new TextEncoder().encode(html).length;
}

function isBlankHtml(html: string): boolean {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return !doc.body.textContent?.trim() && !doc.body.querySelector('img,table');
}

/** 模擬「PDF 逐頁轉圖」：DEMO 不解析 PDF，只產生示意圖片 */
export function simulatePdfToHtml(fileName: string, pages = 2): string {
    const safeName = fileName.replace(/[<>&"']/g, '');
    return Array.from({ length: pages }, (_, i) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1100"><rect width="800" height="1100" fill="#fff" stroke="#cbd5e1" stroke-width="4"/><text x="400" y="500" font-size="34" text-anchor="middle" fill="#334155">${safeName}</text><text x="400" y="560" font-size="26" text-anchor="middle" fill="#64748b">第 ${i + 1} 頁（DEMO 示意圖）</text></svg>`;
        return `<p><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" alt="第 ${i + 1} 頁" style="width:100%"></p>`;
    }).join('');
}

//#endregion

//#region 資料

const db = reactive({
    currentUser: 'E10021',
    /** 畫面目前時間；由頁面定時呼叫 tick() 更新，讓排程中／上架／下架自動變化 */
    now: nowText(),
    categories: [] as AnnCategory[],
    announcements: [] as Announcement[],
    targets: [] as AnnTarget[],
    reviews: [] as AnnReview[],
    reads: [] as AnnRead[],
    attachments: [] as AnnAttachment[]
});

const seq = { category: 0, target: 0, review: 0 };

function at(offset: number, time: string): string {
    return `${dayText(offset)} ${time}`;
}

/** 模擬 SYS_ttIssuedSerialNumber：依單位＋日期遞增 */
function issueSeq(orgCode: string, periodKey: string): number {
    return Math.max(0, ...db.announcements.filter((a) => a.OrgCode === orgCode && a.PeriodKey === periodKey).map((a) => a.Seq)) + 1;
}

function getOrThrow(id: string): Announcement {
    const row = db.announcements.find((a) => a.AnnouncementId === id);
    if (!row) throw new AnnRuleError(`找不到公告 ${id}`);
    return row;
}

function assertTransition(a: Announcement, action: ReviewAction) {
    if (!TRANSITIONS[action].from.includes(a.Status)) throw new AnnRuleError(`公告目前狀態為「${DISPLAY_STATUS[displayStatus(a)].label}」，不可執行「${REVIEW_ACTIONS[action].label}」`);
}

/** 推進狀態並寫入審核紀錄（正式版在同一交易內完成） */
function writeReview(a: Announcement, action: ReviewAction, from: AnnStatus | null, actor: string, comment: string | null, onBehalfOf: string | null, when: string) {
    a.Status = TRANSITIONS[action].to;
    db.reviews.push({
        Id: ++seq.review,
        AnnouncementId: a.AnnouncementId,
        Action: action,
        FromStatus: from,
        ToStatus: a.Status,
        Actor_User_No: actor,
        Reviewer_User_No: a.Reviewer_User_No,
        OnBehalfOf_User_No: onBehalfOf,
        Comment: comment?.trim() || null,
        Action_dt: when
    });
    if (from !== null) {
        a.update_dt = when;
        a.update_user = actor;
    }
}

function setReviewResult(a: Announcement, actor: string, comment: string | null, when: string) {
    a.Reviewed_dt = when;
    a.ReviewedBy_User_No = actor;
    a.ReviewComment = comment?.trim() || null;
}

function replaceTargets(id: string, targets: TargetInput[]) {
    db.targets = db.targets.filter((t) => t.AnnouncementId !== id);
    for (const t of targets) db.targets.push({ Id: ++seq.target, AnnouncementId: id, ...t });
}

function replaceAttachments(id: string, files: AnnForm['attachments']) {
    db.attachments = db.attachments.filter((f) => f.AnnouncementId !== id);
    for (const f of files) db.attachments.push({ AnnouncementId: id, ...f });
}

/** 新增主檔（送出審核時才取號） */
function insertAnnouncement(form: AnnForm, publisher: string, reviewer: string, when: string): Announcement {
    const orgId = form.PublishOrg_id!;
    const orgCode = ORG_SYS_CODE[orgId]!;
    const periodKey = when.slice(0, 10).replaceAll('-', '');
    const no = issueSeq(orgCode, periodKey);
    db.announcements.push({
        DocType: 'ANN',
        OrgCode: orgCode,
        PeriodKey: periodKey,
        Seq: no,
        AnnouncementId: formatIssuedCode('ANN', orgCode, periodKey, no),
        Category_id: form.Category_id!,
        Subject: form.Subject.trim(),
        ContentType: form.ContentType,
        ContentHtml: sanitizeHtml(form.ContentHtml),
        Publisher_User_No: publisher,
        PublishOrg_id: orgId,
        StartTime: form.StartTime!,
        EndTime: form.EndTime,
        IsNotify: form.IsNotify,
        Notified_dt: null,
        IsTop: false,
        TopOrd: null,
        Status: 'REVIEWING',
        Submitted_dt: when,
        Reviewer_User_No: reviewer,
        Reviewed_dt: null,
        ReviewedBy_User_No: null,
        ReviewComment: null,
        Revoked_dt: null,
        Revoked_user: null,
        RevokeReason: null,
        update_dt: null,
        update_user: null,
        insert_dt: when,
        insert_user: publisher
    });
    const row = db.announcements[db.announcements.length - 1]!;
    replaceTargets(row.AnnouncementId, form.targets);
    replaceAttachments(row.AnnouncementId, form.attachments);
    writeReview(row, 'SUBMIT', null, publisher, null, null, when);
    return row;
}

export function displayStatus(a: Announcement): DisplayStatus {
    if (a.Status === 'REVOKED') return 'OFFLINE';
    if (a.Status !== 'PUBLISHED') return a.Status;
    if (db.now < a.StartTime) return 'SCHEDULED';
    return a.EndTime && db.now >= a.EndTime ? 'OFFLINE' : 'ONLINE';
}

function isActive(a: Announcement): boolean {
    return ['SCHEDULED', 'ONLINE'].includes(displayStatus(a));
}

/** 置頂優先（僅排程中、上架），TopOrd 小的在前、未設定排後，再依上架時間新到舊 */
function compareForList(a: Announcement, b: Announcement): number {
    const top = Number(b.IsTop && isActive(b)) - Number(a.IsTop && isActive(a));
    if (top) return top;
    if (a.IsTop && b.IsTop && isActive(a)) {
        const ord = (a.TopOrd ?? Number.MAX_SAFE_INTEGER) - (b.TopOrd ?? Number.MAX_SAFE_INTEGER);
        if (ord) return ord;
    }
    return b.StartTime.localeCompare(a.StartTime);
}

//#endregion

//#region 假資料

interface SeedStep {
    action: ReviewAction;
    by: string;
    at: string;
    comment?: string;
}

const target = {
    all: (): TargetInput => ({ TargetType: 'ALL', User_No: null, UserGroup_id: null, Org_id: null }),
    org: (id: number): TargetInput => ({ TargetType: 'ORG', User_No: null, UserGroup_id: null, Org_id: id }),
    group: (id: number): TargetInput => ({ TargetType: 'GROUP', User_No: null, UserGroup_id: id, Org_id: null }),
    user: (no: string): TargetInput => ({ TargetType: 'USER', User_No: no, UserGroup_id: null, Org_id: null })
};

function seedCategories() {
    const add = (Name: string, Purpose: string, Ord: number, Enabled = true) => db.categories.push({ Id: ++seq.category, Name, Purpose, Ord, Enabled });
    add('公告', '公司層級一般公告', 10);
    add('營運', '列車營運、班次調整', 20);
    add('行政', '行政規章、作業要點', 30);
    add('資訊', '系統維護、資訊安全', 40);
    add('人事', '人事、福利、教育訓練', 50);
    add('防疫', '防疫期間使用，已停用', 60, false);
}

function seedAnnouncement(
    publisher: string,
    orgId: number,
    category: string,
    subject: string,
    body: string,
    period: [string, string | null],
    targets: TargetInput[],
    steps: SeedStep[],
    extra: { top?: number | null; notify?: boolean; files?: AnnForm['attachments']; pdf?: string; reads?: [string, number, string][] } = {}
) {
    const form: AnnForm = {
        Category_id: db.categories.find((c) => c.Name === category)!.Id,
        PublishOrg_id: orgId,
        Subject: subject,
        ContentType: extra.pdf ? 'PDF' : 'EDITOR',
        ContentHtml: extra.pdf ? simulatePdfToHtml(extra.pdf) : body,
        StartTime: period[0],
        EndTime: period[1],
        IsNotify: extra.notify ?? false,
        targets,
        attachments: extra.files ?? []
    };
    const a = insertAnnouncement(form, publisher, findReviewer(publisher, orgId)!, steps[0]!.at);
    for (const s of steps.slice(1)) {
        const from = a.Status;
        const comment = s.comment ?? null;
        const isDecision = s.action === 'APPROVE' || s.action === 'RETURN';
        if (isDecision) setReviewResult(a, s.by, comment, s.at);
        if (s.action === 'SUBMIT') {
            Object.assign(a, { Submitted_dt: s.at, Reviewed_dt: null, ReviewedBy_User_No: null, ReviewComment: null });
        }
        if (s.action === 'REVOKE') Object.assign(a, { Revoked_dt: s.at, Revoked_user: s.by, RevokeReason: comment });
        writeReview(a, s.action, from, s.by, comment, isDecision && s.by !== a.Reviewer_User_No ? a.Reviewer_User_No : null, s.at);
    }
    if (extra.top !== undefined) Object.assign(a, { IsTop: true, TopOrd: extra.top });
    if (a.IsNotify && a.Status === 'PUBLISHED' && a.StartTime <= db.now) a.Notified_dt = a.StartTime;
    for (const [user, count, last] of extra.reads ?? []) db.reads.push({ AnnouncementId: a.AnnouncementId, User_No: user, ReadCount: count, FirstRead_dt: a.StartTime, LastRead_dt: last });
}

function seedAnnouncements() {
    const p = (...lines: string[]) => lines.map((l) => `<p>${l}</p>`).join('');

    seedAnnouncement('E70005', 70, '公告', '本公司年度消防演練辦理通知，請各單位配合', p('各位同仁好：', '本公司年度消防演練訂於<strong>下週三上午 10:00</strong> 辦理，請各單位指派人員引導疏散。', '演練期間電梯暫停使用，請由安全梯疏散至集合點。'), [at(-2, '09:00'), at(12, '18:00')], [target.all()], [
        { action: 'SUBMIT', by: 'E70005', at: at(-4, '10:20') },
        { action: 'APPROVE', by: 'E00001', at: at(-3, '09:15'), comment: '同意發布' }
    ], { top: 1, notify: true, files: [{ FileName: '疏散路線圖.pdf', Size: 1_258_000 }], reads: [['E10021', 3, at(-1, '13:20')], ['E10035', 1, at(-2, '09:00')], ['E30008', 2, at(-1, '08:40')], ['E20012', 1, at(-2, '09:00')]] });

    seedAnnouncement('E10021', 10, '資訊', 'EIP 系統例行維護通知', '<p>EIP 系統將進行例行維護，期間暫停服務：</p><ul><li>開始：週六 22:00</li><li>結束：週日 00:00</li></ul><p>請提前儲存作業中的資料。</p>', [at(-1, '08:30'), at(6, '23:59')], [target.all()], [
        { action: 'SUBMIT', by: 'E10021', at: at(-3, '14:05') },
        { action: 'RETURN', by: 'E10035', at: at(-3, '15:30'), comment: '請補充維護的起訖時間' },
        { action: 'SUBMIT', by: 'E10021', at: at(-2, '09:10') },
        { action: 'APPROVE', by: 'E10035', at: at(-2, '10:00') }
    ], { top: null, notify: true, reads: [['E10040', 2, at(0, '08:10')], ['E70005', 1, at(-1, '08:30')]] });

    seedAnnouncement('E10040', 10, '資訊', '資訊安全教育訓練（線上課程）開放選課', p('本年度資訊安全教育訓練開放選課，請資訊處同仁及資安推動小組成員於期限內完成。'), [at(-6, '09:00'), null], [target.org(10), target.group(2)], [
        { action: 'SUBMIT', by: 'E10040', at: at(-8, '11:00') },
        { action: 'APPROVE', by: 'E10035', at: at(-7, '16:45') }
    ], { files: [{ FileName: '課程說明.docx', Size: 86_000 }], reads: [['E10021', 1, at(-6, '09:00')], ['E10035', 4, at(-2, '11:00')]] });

    seedAnnouncement('E10021', 10, '資訊', '新版差勤 APP 上線公告', p('新版差勤 APP 將於近期上線，請同仁屆時更新至最新版本。'), [at(3, '09:00'), at(33, '18:00')], [target.all()], [
        { action: 'SUBMIT', by: 'E10021', at: at(-1, '10:40') },
        { action: 'APPROVE', by: 'E10035', at: at(-1, '14:20'), comment: '同意' }
    ], { notify: true });

    seedAnnouncement('E10021', 10, '資訊', '個人電腦汰換作業時程', p('本年度個人電腦汰換作業即將展開，請各單位窗口回報需求數量。'), [at(1, '09:00'), at(20, '18:00')], [target.org(10), target.org(30)], [
        { action: 'SUBMIT', by: 'E10021', at: at(-1, '15:10') },
        { action: 'RETURN', by: 'E10035', at: at(-1, '16:50'), comment: '請附上汰換清單，並說明資料備份方式' }
    ]);

    seedAnnouncement('E10021', 10, '資訊', 'VPN 連線設定調整說明', p('配合資安政策，VPN 連線須改用多因子驗證，設定步驟請見附件。'), [at(1, '08:00'), null], [target.org(1)], [
        { action: 'SUBMIT', by: 'E10021', at: at(0, '08:50') }
    ], { files: [{ FileName: 'VPN 設定手冊.pdf', Size: 2_340_000 }] });

    seedAnnouncement('E10021', 30, '營運', '工務處夜間施工作業注意事項', p('夜間施工人員進入軌道區前，請確認已完成斷電與防護措施。'), [at(0, '18:00'), at(30, '18:00')], [target.org(30)], [
        { action: 'SUBMIT', by: 'E10021', at: at(0, '09:05') }
    ]);

    seedAnnouncement('E20012', 20, '人事', '年度員工健康檢查報名開始', p('年度員工健康檢查開始報名，請於月底前完成登記。'), [at(1, '09:00'), at(25, '18:00')], [target.all()], [
        { action: 'SUBMIT', by: 'E20012', at: at(0, '08:35') }
    ], { notify: true, pdf: '健康檢查說明.pdf' });

    seedAnnouncement('E20012', 20, '人事', '職工福利委員會委員改選結果', p('職工福利委員會委員改選結果如附件，特此公告。'), [at(-40, '09:00'), at(-10, '18:00')], [target.group(3), target.user('E20012')], [
        { action: 'SUBMIT', by: 'E20012', at: at(-42, '09:30') },
        { action: 'APPROVE', by: 'E00001', at: at(-41, '10:10') }
    ], { reads: [['E10021', 1, at(-39, '10:00')], ['E30008', 1, at(-38, '10:00')]] });

    seedAnnouncement('E10021', 30, '營運', '綠線尖峰時段加開班次調整說明', p('配合通勤需求，綠線平日上午尖峰時段加開班次，請相關同仁配合調整勤務。'), [at(-1, '14:00'), at(29, '18:00')], [target.all()], [
        { action: 'SUBMIT', by: 'E10021', at: at(-2, '13:30') },
        { action: 'APPROVE', by: 'E30008', at: at(-2, '17:10') }
    ], { reads: [['E30008', 1, at(-1, '14:30')]] });

    seedAnnouncement('E70005', 70, '行政', '會議室借用要點修正公告', p('會議室借用要點修正，自公告日起實施，修正內容請見附件。'), [at(-3, '09:00'), null], [target.org(1)], [
        { action: 'SUBMIT', by: 'E70005', at: at(-5, '10:00') },
        { action: 'APPROVE', by: 'E00001', at: at(-4, '11:20') }
    ], { files: [{ FileName: '會議室借用要點.pdf', Size: 412_000 }], reads: [['E10040', 1, at(-3, '10:15')]] });

    seedAnnouncement('E10040', 10, '資訊', '印表機驅動程式更新（內容有誤，已下架）', p('印表機驅動程式更新說明。'), [at(-5, '09:00'), null], [target.org(10)], [
        { action: 'SUBMIT', by: 'E10040', at: at(-6, '09:00') },
        { action: 'APPROVE', by: 'E10035', at: at(-6, '11:00') },
        { action: 'REVOKE', by: 'E10040', at: at(-4, '15:00'), comment: '下載連結錯誤，將另行公告' }
    ], { reads: [['E10021', 1, at(-5, '09:00')]] });
}

seedCategories();
seedAnnouncements();

//#endregion

//#region 驗證

function normalizeForm(form: AnnForm, publisher: string, existing?: Announcement): string {
    const category = db.categories.find((c) => c.Id === form.Category_id);
    if (!category) throw new AnnRuleError('請選擇公告分類');
    if (!category.Enabled) throw new AnnRuleError(`分類「${category.Name}」已停用，請改選其他分類`);
    if (!form.PublishOrg_id) throw new AnnRuleError('請選擇發布單位');
    if (!ANN_ADMINS.some((x) => x.User_No === publisher && x.Org_id === form.PublishOrg_id)) throw new AnnRuleError('只有該單位的公告管理者可以發布公告');
    if (existing && existing.PublishOrg_id !== form.PublishOrg_id) throw new AnnRuleError('公告編號已含發布單位，不可變更發布單位');
    if (!form.Subject.trim()) throw new AnnRuleError('請輸入主旨');
    if (isBlankHtml(form.ContentHtml)) throw new AnnRuleError(form.ContentType === 'PDF' ? '請上傳 PDF 檔' : '請輸入公告內容');
    if (contentBytes(sanitizeHtml(form.ContentHtml)) > CONTENT_MAX_BYTES) throw new AnnRuleError(`公告內容超過上限 ${CONTENT_MAX_MB} MB，請縮小或移除內文中的圖片`);
    if (!form.StartTime) throw new AnnRuleError('請選擇上架時間');
    if (form.EndTime && form.EndTime <= form.StartTime) throw new AnnRuleError('下架時間必須晚於上架時間');
    if (!form.targets.length) throw new AnnRuleError('請至少設定一個公告對象');
    if (form.targets.some((t) => t.TargetType !== 'ALL' && !t.User_No && !t.UserGroup_id && !t.Org_id)) throw new AnnRuleError('公告對象尚未選擇完整，請選擇或刪除該列');
    const keys = form.targets.map((t) => `${t.TargetType}|${t.User_No ?? t.UserGroup_id ?? t.Org_id ?? ''}`);
    const repeated = form.targets.find((_, i) => keys.indexOf(keys[i]!) !== i);
    if (repeated) throw new AnnRuleError(`公告對象「${AnnDemoService.targetLabel(repeated)}」重複設定`);
    const disabledGroup = form.targets.map((t) => GROUPS.find((g) => g.Id === t.UserGroup_id)).find((g) => g && !g.Enabled);
    if (disabledGroup) throw new AnnRuleError(`使用者群組「${disabledGroup.Name}」已停用，請移除後再送審`);
    for (const f of form.attachments) {
        const problem = AnnDemoService.checkAttachment(f);
        if (problem) throw new AnnRuleError(problem);
    }
    const reviewer = findReviewer(publisher, form.PublishOrg_id);
    if (!reviewer) throw new AnnRuleError('找不到可審核的直屬主管（發布單位及所有上級單位皆無其他主管），不可送審');
    return reviewer;
}

//#endregion

export interface AnnActions {
    edit: boolean;
    void: boolean;
    review: boolean;
    reassign: boolean;
    revoke: boolean;
    top: boolean;
}

const CATEGORY_SEVERITY: Record<string, Severity> = { 公告: 'danger', 營運: 'info', 行政: 'secondary', 資訊: 'contrast', 人事: 'success' };

/** 分類標籤顏色；管理者自行新增的分類使用預設色 */
export const categorySeverity = (name: string): Severity => CATEGORY_SEVERITY[name] ?? 'secondary';

export const AnnDemoService = {
    get currentUser(): string {
        return db.currentUser;
    },
    set currentUser(v: string) {
        db.currentUser = v;
    },
    get now(): string {
        return db.now;
    },

    /** 更新目前時間，並模擬排程：到達上架時間且需通知者，寫入通知送出時間 */
    tick() {
        db.now = nowText();
        for (const a of db.announcements) {
            if (a.IsNotify && !a.Notified_dt && displayStatus(a) === 'ONLINE') a.Notified_dt = db.now;
        }
    },

    //#region 角色

    /** 是否為公告管理者（指定單位時，須為該單位的公告管理者） */
    isAnnAdmin(orgId?: number, user = db.currentUser): boolean {
        return ANN_ADMINS.some((x) => x.User_No === user && (orgId === undefined || x.Org_id === orgId));
    },

    isSystemAdmin(user = db.currentUser): boolean {
        return SYSTEM_ADMINS.has(user);
    },

    /** 可選的發布單位（主要任職在前） */
    publishOrgs(user = db.currentUser): { value: number; label: string }[] {
        return POSITIONS.filter((p) => p.User_No === user && AnnDemoService.isAnnAdmin(p.Org_id, user))
            .sort((a, b) => Number(b.IsPrimary) - Number(a.IsPrimary))
            .map((p) => ({ value: p.Org_id, label: `${orgName(p.Org_id)}${p.IsPrimary ? '（主要任職）' : '（兼任）'}` }));
    },

    previewReviewer(orgId: number | null, user = db.currentUser): string | null {
        return orgId ? findReviewer(user, orgId) : null;
    },

    /** 目前身分是否可審核；回傳代理的原審核人（本人審核為 null），不可審核為 undefined */
    reviewIdentity(a: Announcement, user = db.currentUser): string | null | undefined {
        if (a.Status !== 'REVIEWING' || a.Publisher_User_No === user) return undefined;
        if (a.Reviewer_User_No === user) return null;
        return DELEGATES.some((d) => d.Delegator_User_No === a.Reviewer_User_No && d.Delegate_User_No === user) ? a.Reviewer_User_No : undefined;
    },

    actionsFor(a: Announcement, user = db.currentUser): AnnActions {
        const mineReturned = a.Status === 'RETURNED' && a.Publisher_User_No === user;
        return {
            edit: mineReturned,
            void: mineReturned,
            review: AnnDemoService.reviewIdentity(a, user) !== undefined,
            reassign: a.Status === 'REVIEWING' && AnnDemoService.isSystemAdmin(user),
            revoke: isActive(a) && (a.Publisher_User_No === user || AnnDemoService.isSystemAdmin(user)),
            top: isActive(a) && AnnDemoService.isSystemAdmin(user)
        };
    },

    /** 可改派的審核人：其他單位主管，排除發布者與目前審核人 */
    reviewerCandidates(a: Announcement): { label: string; value: string }[] {
        return POSITIONS.filter((p) => p.IsManager && p.User_No !== a.Publisher_User_No && p.User_No !== a.Reviewer_User_No).map((p) => ({ label: `${userName(p.User_No)}（${orgName(p.Org_id)}主管）`, value: p.User_No }));
    },

    //#endregion

    //#region 查詢

    get(id: string | null): Announcement | undefined {
        return db.announcements.find((a) => a.AnnouncementId === id);
    },

    /** 管理清單：只列出本人發布的公告；系統管理員可看全部。固定排除作廢 */
    managed(user = db.currentUser): Announcement[] {
        return db.announcements.filter((a) => a.Status !== 'VOIDED' && (AnnDemoService.isSystemAdmin(user) || a.Publisher_User_No === user)).sort(compareForList);
    },

    /** 目前身分是否可在管理或審核畫面檢視 */
    canView(a: Announcement, user = db.currentUser): boolean {
        return AnnDemoService.managed(user).includes(a) || AnnDemoService.reviewIdentity(a, user) !== undefined || AnnDemoService.reviewedBy(user).includes(a);
    },

    pendingReview(user = db.currentUser): Announcement[] {
        return db.announcements.filter((a) => AnnDemoService.reviewIdentity(a, user) !== undefined).sort((a, b) => a.Submitted_dt.localeCompare(b.Submitted_dt));
    },

    reviewedBy(user = db.currentUser): Announcement[] {
        const ids = new Set(db.reviews.filter((r) => r.Actor_User_No === user && (r.Action === 'APPROVE' || r.Action === 'RETURN')).map((r) => r.AnnouncementId));
        return db.announcements.filter((a) => ids.has(a.AnnouncementId)).sort((a, b) => b.Submitted_dt.localeCompare(a.Submitted_dt));
    },

    /** 可置頂的公告（排程中、上架），依前台順序 */
    toppable(): Announcement[] {
        return db.announcements.filter(isActive).sort(compareForList);
    },

    getTargets(id: string): AnnTarget[] {
        return db.targets.filter((t) => t.AnnouncementId === id);
    },

    targetLabel(t: TargetInput): string {
        if (t.TargetType === 'ORG') return orgName(t.Org_id);
        if (t.TargetType === 'GROUP') return groupName(t.UserGroup_id);
        if (t.TargetType === 'USER') return userName(t.User_No);
        return TARGET_TYPES.ALL.label;
    },

    /** 依目前的任職與群組展開對象（不檢查群組是否啟用；多筆符合只算一次） */
    audience(targets: TargetInput[]): string[] {
        return ALL_USERS.filter((u) =>
            targets.some(
                (t) =>
                    t.TargetType === 'ALL' ||
                    (t.TargetType === 'USER' && t.User_No === u) ||
                    (t.TargetType === 'GROUP' && USER_GROUPS.some((g) => g.User_No === u && g.UserGroup_id === t.UserGroup_id)) ||
                    (t.TargetType === 'ORG' && POSITIONS.some((p) => p.User_No === u && isUnderOrg(p.Org_id, t.Org_id!)))
            )
        );
    },

    getAttachments(id: string): AnnAttachment[] {
        return db.attachments.filter((f) => f.AnnouncementId === id);
    },

    getReviews(id: string): AnnReview[] {
        return db.reviews.filter((r) => r.AnnouncementId === id).sort((a, b) => a.Action_dt.localeCompare(b.Action_dt) || a.Id - b.Id);
    },

    getReads(id: string): AnnRead[] {
        return db.reads.filter((r) => r.AnnouncementId === id).sort((a, b) => b.LastRead_dt.localeCompare(a.LastRead_dt));
    },

    //#endregion

    //#region 閱讀（首頁最新公告、右上角通知）

    /** 讀者可見的公告：上架中且對象包含本人 */
    board(user: string): Announcement[] {
        return db.announcements.filter((a) => displayStatus(a) === 'ONLINE' && AnnDemoService.audience(AnnDemoService.getTargets(a.AnnouncementId)).includes(user)).sort(compareForList);
    },

    /** 本人收到的上架通知：發起人有勾選通知且已發送，新的在前；公告下架後不再列出 */
    notices(user: string): Announcement[] {
        return AnnDemoService.board(user)
            .filter((a) => a.IsNotify && a.Notified_dt)
            .sort((a, b) => b.Notified_dt!.localeCompare(a.Notified_dt!));
    },

    isRead(id: string, user: string): boolean {
        return db.reads.some((r) => r.AnnouncementId === id && r.User_No === user);
    },

    /** 開啟明細：每人每則一列，首次開啟即為已讀，之後每開一次點閱次數加 1 */
    read(id: string, user: string) {
        AnnDemoService.tick();
        if (!AnnDemoService.board(user).some((a) => a.AnnouncementId === id)) throw new AnnRuleError('公告已下架，或您不在公告對象內');
        const row = db.reads.find((r) => r.AnnouncementId === id && r.User_No === user);
        if (row) {
            row.ReadCount++;
            row.LastRead_dt = db.now;
        } else {
            db.reads.push({ AnnouncementId: id, User_No: user, ReadCount: 1, FirstRead_dt: db.now, LastRead_dt: db.now });
        }
    },

    //#endregion

    //#region 公告異動

    /** 附件檢查：回傳問題說明，符合則為 null */
    checkAttachment(f: { FileName: string; Size: number }): string | null {
        const ext = f.FileName.split('.').pop()?.toLowerCase() ?? '';
        if (!f.FileName.includes('.') || !ATTACHMENT_EXTENSIONS.includes(ext)) return `「${f.FileName}」格式不支援，只接受 ${ATTACHMENT_EXTENSIONS.join('、')}`;
        if (f.Size > ATTACHMENT_MAX_MB * 1024 * 1024) return `「${f.FileName}」超過單檔上限 ${ATTACHMENT_MAX_MB} MB`;
        return null;
    },

    /** 送出審核；帶 id 時為退回後修改重送，沿用原編號並重新認定直屬主管 */
    submit(form: AnnForm, id: string | null = null): Announcement {
        const user = db.currentUser;
        const existing = id ? getOrThrow(id) : undefined;
        if (existing) {
            assertTransition(existing, 'SUBMIT');
            if (existing.Publisher_User_No !== user) throw new AnnRuleError('只有發起人可以修改被退回的公告');
        }
        const reviewer = normalizeForm(form, user, existing);
        const when = nowText();
        if (!existing) return insertAnnouncement(form, user, reviewer, when);

        replaceTargets(existing.AnnouncementId, form.targets);
        replaceAttachments(existing.AnnouncementId, form.attachments);
        Object.assign(existing, {
            Category_id: form.Category_id,
            Subject: form.Subject.trim(),
            ContentType: form.ContentType,
            ContentHtml: sanitizeHtml(form.ContentHtml),
            StartTime: form.StartTime,
            EndTime: form.EndTime,
            IsNotify: form.IsNotify,
            Submitted_dt: when,
            Reviewer_User_No: reviewer,
            Reviewed_dt: null,
            ReviewedBy_User_No: null,
            ReviewComment: null
        });
        writeReview(existing, 'SUBMIT', 'RETURNED', user, null, null, when);
        return existing;
    },

    review(id: string, approve: boolean, comment: string): Announcement {
        const a = getOrThrow(id);
        const action = approve ? 'APPROVE' : 'RETURN';
        assertTransition(a, action);
        const onBehalfOf = AnnDemoService.reviewIdentity(a);
        if (onBehalfOf === undefined) throw new AnnRuleError('只有直屬主管或其代理人可以審核');
        if (!approve && !comment.trim()) throw new AnnRuleError('退回時須填寫原因');
        const when = nowText();
        setReviewResult(a, db.currentUser, comment, when);
        writeReview(a, action, 'REVIEWING', db.currentUser, comment, onBehalfOf, when);
        AnnDemoService.tick();
        return a;
    },

    reassign(id: string, reviewer: string | null, comment: string): Announcement {
        const a = getOrThrow(id);
        assertTransition(a, 'REASSIGN');
        if (!AnnDemoService.isSystemAdmin()) throw new AnnRuleError('只有資訊處管理者可以改派審核人');
        if (!reviewer) throw new AnnRuleError('請選擇新的審核人');
        if (reviewer === a.Publisher_User_No) throw new AnnRuleError('發布者不可審核自己的公告');
        a.Reviewer_User_No = reviewer;
        writeReview(a, 'REASSIGN', 'REVIEWING', db.currentUser, comment, null, nowText());
        return a;
    },

    revoke(id: string, reason: string): Announcement {
        const a = getOrThrow(id);
        assertTransition(a, 'REVOKE');
        if (!isActive(a)) throw new AnnRuleError('公告已過下架時間，不需再手動下架');
        if (a.Publisher_User_No !== db.currentUser && !AnnDemoService.isSystemAdmin()) throw new AnnRuleError('只有發布者本人或系統管理員可以下架');
        const when = nowText();
        Object.assign(a, { Revoked_dt: when, Revoked_user: db.currentUser, RevokeReason: reason.trim() || null });
        writeReview(a, 'REVOKE', 'PUBLISHED', db.currentUser, reason, null, when);
        return a;
    },

    /** 刪除作廢：只改狀態，資料保留 */
    voidAnnouncement(id: string, reason: string): Announcement {
        const a = getOrThrow(id);
        assertTransition(a, 'VOID');
        if (a.Publisher_User_No !== db.currentUser) throw new AnnRuleError('只有發起人可以作廢被退回的公告');
        writeReview(a, 'VOID', 'RETURNED', db.currentUser, reason, null, nowText());
        return a;
    },

    setTop(id: string, isTop: boolean, ord: number | null = null) {
        const a = getOrThrow(id);
        if (!AnnDemoService.isSystemAdmin()) throw new AnnRuleError('只有資訊處管理者可以設定置頂');
        if (!isActive(a)) throw new AnnRuleError('只能對排程中、上架的公告設定置頂');
        Object.assign(a, { IsTop: isTop, TopOrd: isTop ? ord : null, update_dt: nowText(), update_user: db.currentUser });
    },

    /** 拖曳後依新順序重編排序數字 */
    reorderTop(ids: string[]) {
        ids.forEach((id, i) => AnnDemoService.setTop(id, true, i + 1));
    },

    //#endregion

    //#region 分類

    getCategories(): AnnCategory[] {
        return [...db.categories].sort((a, b) => a.Ord - b.Ord || a.Id - b.Id);
    },

    categoryName(id: number | null): string {
        return db.categories.find((c) => c.Id === id)?.Name ?? '';
    },

    categoryUsage(id: number): number {
        return db.announcements.filter((a) => a.Category_id === id).length;
    },

    saveCategory(form: { Id: number | null; Name: string; Purpose: string; Ord: number }): AnnCategory {
        if (!AnnDemoService.isSystemAdmin()) throw new AnnRuleError('只有資訊處管理者可以維護分類');
        const Name = form.Name.trim();
        if (!Name) throw new AnnRuleError('請輸入分類名稱');
        if (db.categories.some((c) => c.Name === Name && c.Id !== form.Id)) throw new AnnRuleError(`分類名稱「${Name}」已存在`);
        const values = { Name, Purpose: form.Purpose.trim() || null, Ord: form.Ord };
        const existing = db.categories.find((c) => c.Id === form.Id);
        if (existing) return Object.assign(existing, values);
        const row: AnnCategory = { Id: ++seq.category, ...values, Enabled: true };
        db.categories.push(row);
        return row;
    },

    setCategoryEnabled(id: number, enabled: boolean) {
        if (!AnnDemoService.isSystemAdmin()) throw new AnnRuleError('只有資訊處管理者可以維護分類');
        const c = db.categories.find((x) => x.Id === id);
        if (c) c.Enabled = enabled;
    }

    //#endregion
};

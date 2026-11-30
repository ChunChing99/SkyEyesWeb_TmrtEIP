// 知識管理後台（KM/KnowledgeAdmin）DEMO 假資料與業務規則。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「知識管理資料表」：
//   KM_tbCategory / KM_tbKnowledge / KM_ttKnowledgeVersion / KM_ttKnowledgeVersionTag /
//   KM_ttKnowledgeVersionPermission / KM_ttKnowledgeLog，
// 以及知識附檔沿用的 DOC_tbDocument / DOC_ttDocumentAttachment、送審用的 WF_ttProcess（只取 DEMO 需要的欄位）。
// 資料庫 CHECK／trigger／唯一索引的規則（狀態轉換、內容鎖定、專案編碼不得重複…）在此以前端程式模擬，
// 違反時丟出 KmRuleError，頁面顯示錯誤訊息。之後接上 API 時回傳型別維持不變即可。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { formatIssuedCode, GROUP_OPTIONS, ORG_CODE_OPTIONS, ORG_OPTIONS, USER_OPTIONS, userLabel, type Option } from '@/pages/WF/wfDemoService';
import { reactive } from 'vue';

export { ORG_CODE_OPTIONS, GROUP_OPTIONS, ORG_OPTIONS, USER_OPTIONS, userLabel, type Option };

//#region 列舉（對應資料表 CHECK 約束）

export type VersionStatus = 'DRAFT' | 'REVIEWING' | 'PUBLISHED' | 'ARCHIVED' | 'CANCELLED';
export type KmTargetType = 'ALL' | 'USER' | 'GROUP' | 'ORG';
export type PermissionLevel = 'READ' | 'DOWNLOAD' | 'EDIT';
export type KmAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'ATTACH' | 'DETACH' | 'SUBMIT' | 'WITHDRAW' | 'CANCEL' | 'PUBLISH' | 'ENABLE' | 'DISABLE' | 'VIEW' | 'DOWNLOAD';
export type KmResult = 'SUCCESS' | 'DENIED' | 'ERROR';
export type ProcessStatus = 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'WITHDRAWN';

export const VERSION_STATUS: Record<VersionStatus, { label: string; severity: 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast' }> = {
    DRAFT: { label: '草稿', severity: 'warn' },
    REVIEWING: { label: '簽核中', severity: 'info' },
    PUBLISHED: { label: '已發行', severity: 'success' },
    ARCHIVED: { label: '已封存', severity: 'secondary' },
    CANCELLED: { label: '已放棄', severity: 'contrast' }
};

export const KM_TARGET_TYPES: Record<KmTargetType, string> = {
    ALL: '所有登入使用者',
    USER: '指定人員',
    GROUP: '使用者群組',
    ORG: '組織（含下層）'
};

export const PERMISSION_LEVELS: Record<PermissionLevel, string> = {
    READ: '線上瀏覽',
    DOWNLOAD: '瀏覽＋下載',
    EDIT: '瀏覽＋下載＋改版'
};

export const KM_ACTIONS: Record<KmAction, string> = {
    CREATE: '建立',
    UPDATE: '修改草稿',
    DELETE: '刪除草稿',
    ATTACH: '加入附檔',
    DETACH: '移除附檔',
    SUBMIT: '送審',
    WITHDRAW: '簽核撤回',
    CANCEL: '放棄草稿',
    PUBLISH: '發行',
    ENABLE: '啟用',
    DISABLE: '停用（下架）',
    VIEW: '線上瀏覽',
    DOWNLOAD: '下載'
};

export const KM_RESULTS: Record<KmResult, { label: string; severity: 'success' | 'warn' | 'danger' }> = {
    SUCCESS: { label: '成功', severity: 'success' },
    DENIED: { label: '拒絕', severity: 'warn' },
    ERROR: { label: '失敗', severity: 'danger' }
};

/** 知識版本內容欄位（非 DRAFT 時由 trigger km_guard_knowledgeversion 鎖定） */
export const CONTENT_FIELDS = ['Category_id', 'TmrtProjectCode', 'Subject', 'Summary', 'VersionNote', 'StartDate', 'EndDate', 'DocumentId'] as const;

//#endregion

//#region 資料表型別

/** KM_tbCategory：知識分類（樹狀，ParentId=0 為頂層） */
export interface KmCategory {
    Id: number;
    Code: string | null;
    Name: string;
    ParentId: number;
    Description: string | null;
    Ord: number;
    Enabled: boolean;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** KM_tbKnowledge：知識主檔（只存身分，內容在版本表） */
export interface KmKnowledge {
    DocType: 'KM';
    OrgCode: string;
    PeriodKey: string;
    Seq: number;
    KnowledgeId: string;
    PublishedVersionNo: number | null;
    Enabled: boolean;
    insert_dt: string;
    insert_user: string | null;
    update_dt: string | null;
    update_user: string | null;
}

/** KM_ttKnowledgeVersion：知識版本 */
export interface KmKnowledgeVersion {
    KnowledgeId: string;
    VersionNo: number;
    Category_id: number;
    TmrtProjectCode: string | null;
    Subject: string;
    Summary: string | null;
    VersionNote: string | null;
    /** yyyy-MM-dd；含當日起上架，NULL 表示簽核通過即上架 */
    StartDate: string | null;
    /** yyyy-MM-dd；NULL 表示不限期 */
    EndDate: string | null;
    DocumentId: string | null;
    VersionStatus: VersionStatus;
    Process_Id: string | null;
    Submitted_dt: string | null;
    Submitted_user: string | null;
    Published_dt: string | null;
    Archived_dt: string | null;
    insert_dt: string;
    insert_user: string | null;
    update_dt: string | null;
    update_user: string | null;
}

/** KM_ttKnowledgeVersionTag */
export interface KmVersionTag {
    KnowledgeId: string;
    VersionNo: number;
    TagName: string;
    insert_dt: string;
    insert_user: string | null;
}

/** KM_ttKnowledgeVersionPermission */
export interface KmVersionPermission {
    Id: number;
    KnowledgeId: string;
    VersionNo: number;
    TargetType: KmTargetType;
    User_No: string | null;
    UserGroup_id: number | null;
    Org_id: number | null;
    PermissionLevel: PermissionLevel;
    insert_dt: string;
    insert_user: string | null;
    update_dt: string | null;
    update_user: string | null;
}

/** KM_ttKnowledgeLog（append-only） */
export interface KmKnowledgeLog {
    Id: number;
    KnowledgeId: string | null;
    VersionNo: number | null;
    DocumentId: string | null;
    Action: KmAction;
    Result: KmResult;
    ActorType: 'USER' | 'SYSTEM';
    ActorUser_No: string | null;
    EffectiveUser_No: string | null;
    ImpersonationId: number | null;
    EventTime: string;
    RequestId: string | null;
    ClientIp: string | null;
    UserAgent: string | null;
    Detail: Record<string, unknown> | null;
}

/** DOC_tbDocument + DOC_ttDocumentVersion（KM 附檔只有 VersionNo = 1，合併為一筆顯示） */
export interface DocDocument {
    DocumentId: string;
    DocumentName: string;
    FileName: string;
    FileSize: number;
    ContentType: string;
    /** DOC_ttDocumentVersion.Published_dt；送審時須已發行 */
    Published_dt: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** DOC_ttDocumentAttachment（BizTableName = 'KM_ttKnowledgeVersion'） */
export interface DocAttachment {
    DocumentId: string;
    VersionNo: 1;
    BizTableName: 'KM_ttKnowledgeVersion';
    /** KnowledgeId || '#' || VersionNo */
    BizDataId: string;
    BizDocNo: string | null;
    Attached_dt: string;
    Attached_user: string | null;
}

/** WF_ttProcess（只取 DEMO 需要的欄位） */
export interface WfProcess {
    Id: string;
    BizTableName: string;
    BizDataId: string;
    Subject: string;
    ProcessStatus: ProcessStatus;
    InitiatorUser_No: string;
    StartTime: string | null;
    EndTime: string | null;
}

/** 知識清單用的彙整資料（主檔 + 上架版本 + 進行中版本） */
export interface KmKnowledgeRow {
    knowledge: KmKnowledge;
    /** 上架版本 */
    published: KmKnowledgeVersion | null;
    /** 進行中版本（DRAFT／REVIEWING，每則知識最多一個） */
    working: KmKnowledgeVersion | null;
    /** 清單顯示用的版本：進行中版本優先，否則上架版本，否則最新版本 */
    shown: KmKnowledgeVersion;
    versionCount: number;
    /** 上架版本尚未到開始日期（仍為 PUBLISHED，前台不顯示） */
    notStarted: boolean;
    /** 上架版本已過結束日期（仍為 PUBLISHED，前台不顯示） */
    expired: boolean;
}

/** 草稿內容編輯表單（版本內容欄位 + 標籤 + 權限） */
export interface KmDraftForm {
    Category_id: number | null;
    TmrtProjectCode: string;
    Subject: string;
    Summary: string;
    VersionNote: string;
    StartDate: string | null;
    EndDate: string | null;
    Tags: string[];
    Permissions: Pick<KmVersionPermission, 'TargetType' | 'User_No' | 'UserGroup_id' | 'Org_id' | 'PermissionLevel'>[];
}

//#endregion

//#region 共用工具

export class KmRuleError extends Error {}

export const CURRENT_USER = 'E10021';
export const BIZ_TABLE = 'KM_ttKnowledgeVersion';

function now(): string {
    return new Date().format('yyyy-MM-dd hh:mm');
}

function daysAgo(n: number, time = '09:30'): string {
    return `${new Date().addDays(-n).format('yyyy-MM-dd')} ${time}`;
}

function periodKeyOf(n: number): string {
    return new Date().addDays(-n).format('yyyyMMdd');
}

export function today(): string {
    return new Date().format('yyyy-MM-dd');
}

export function bizDataId(knowledgeId: string, versionNo: number): string {
    return `${knowledgeId}#${versionNo}`;
}

export function permissionTargetText(p: Pick<KmVersionPermission, 'TargetType' | 'User_No' | 'UserGroup_id' | 'Org_id'>): string {
    switch (p.TargetType) {
        case 'ALL':
            return KM_TARGET_TYPES.ALL;
        case 'USER':
            return userLabel(p.User_No);
        case 'GROUP':
            return GROUP_OPTIONS.find((x) => x.value === p.UserGroup_id)?.label ?? String(p.UserGroup_id ?? '');
        case 'ORG':
            return (ORG_OPTIONS.find((x) => x.value === p.Org_id)?.label ?? String(p.Org_id ?? '')) + '（含下層）';
    }
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** 專案編碼正規化：upper(trim())，空字串視為 NULL */
export function normalizeProjectCode(code: string | null | undefined): string | null {
    const v = (code ?? '').trim().toUpperCase();
    return v === '' ? null : v;
}

/** 專案編碼格式（DEMO 暫定：英數字段以「-」分隔，如 TMRT-HRD-GEN-0-2045；正式格式待需求確認） */
export const PROJECT_CODE_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)+$/;

//#endregion

//#region 假資料

interface Store {
    categories: KmCategory[];
    knowledge: KmKnowledge[];
    versions: KmKnowledgeVersion[];
    tags: KmVersionTag[];
    permissions: KmVersionPermission[];
    logs: KmKnowledgeLog[];
    documents: DocDocument[];
    attachments: DocAttachment[];
    processes: WfProcess[];
    seq: { category: number; permission: number; log: number; doc: number; process: number };
}

function seedStore(): Store {
    const cat = (Id: number, Code: string | null, Name: string, ParentId: number, Ord: number, Description: string | null = null, Enabled = true): KmCategory => ({
        Id,
        Code,
        Name,
        ParentId,
        Description,
        Ord,
        Enabled,
        update_dt: null,
        update_user: null,
        insert_dt: daysAgo(120),
        insert_user: 'E10021'
    });
    const categories: KmCategory[] = [
        cat(1, 'OPS', '營運管理', 0, 1, '行車、站務與旅運服務相關知識'),
        cat(11, 'OPS-DSP', '行車調度', 1, 1),
        cat(12, 'OPS-STN', '站務作業', 1, 2),
        cat(2, 'MNT', '維修工程', 0, 2, '車輛、軌道與機電系統維修'),
        cat(21, 'MNT-VEH', '車輛維修', 2, 1),
        cat(211, null, '轉向架', 21, 1),
        cat(22, 'MNT-E&M', '軌道機電', 2, 2),
        cat(3, 'ADM', '行政管理', 0, 3),
        cat(31, 'ADM-HR', '人資規章', 3, 1),
        cat(32, 'ADM-SEC', '資訊安全', 3, 2),
        cat(4, 'OLD', '舊制文件', 0, 9, '2025 年以前的舊制文件，已停用', false)
    ];

    const documents: DocDocument[] = [];
    const attachments: DocAttachment[] = [];
    const versions: KmKnowledgeVersion[] = [];
    const tags: KmVersionTag[] = [];
    const permissions: KmVersionPermission[] = [];
    const processes: WfProcess[] = [];
    const logs: KmKnowledgeLog[] = [];
    let docSeq = 0;
    let permSeq = 0;
    let procSeq = 0;
    let logSeq = 0;

    const doc = (name: string, fileName: string, size: number, day: number, user: string): string => {
        const id = formatIssuedCode('DOC', '', periodKeyOf(day), ++docSeq);
        documents.push({
            DocumentId: id,
            DocumentName: name,
            FileName: fileName,
            FileSize: size,
            ContentType: fileName.endsWith('.pdf') ? 'application/pdf' : fileName.endsWith('.png') ? 'image/png' : 'application/octet-stream',
            Published_dt: daysAgo(day, '10:00'),
            insert_dt: daysAgo(day, '10:00'),
            insert_user: user
        });
        return id;
    };
    const proc = (kid: string, vno: number, subject: string, status: ProcessStatus, day: number, user: string): string => {
        const id = formatIssuedCode('WF', 'IT', periodKeyOf(day), ++procSeq);
        processes.push({
            Id: id,
            BizTableName: BIZ_TABLE,
            BizDataId: bizDataId(kid, vno),
            Subject: `知識發行：${subject}`,
            ProcessStatus: status,
            InitiatorUser_No: user,
            StartTime: daysAgo(day, '11:00'),
            EndTime: status === 'APPROVED' || status === 'WITHDRAWN' ? daysAgo(Math.max(day - 2, 0), '16:00') : null
        });
        return id;
    };
    const log = (kid: string, vno: number | null, action: KmAction, day: number, user: string | null, detail: Record<string, unknown> | null = null, documentId: string | null = null, result: KmResult = 'SUCCESS') => {
        logs.push({
            Id: ++logSeq,
            KnowledgeId: kid,
            VersionNo: vno,
            DocumentId: documentId,
            Action: action,
            Result: result,
            ActorType: user ? 'USER' : 'SYSTEM',
            ActorUser_No: user,
            EffectiveUser_No: user,
            ImpersonationId: null,
            EventTime: daysAgo(day, user ? '14:2' + (logSeq % 10) : '16:00'),
            RequestId: user ? `req-${(1000 + logSeq).toString(16)}` : null,
            ClientIp: user ? `10.20.${30 + (logSeq % 5)}.${100 + logSeq}` : null,
            UserAgent: user ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131' : null,
            Detail: detail
        });
    };

    interface VersionSeed {
        no: number;
        status: VersionStatus;
        cat: number;
        code: string | null;
        subject: string;
        summary: string;
        note: string | null;
        start?: string | null;
        end?: string | null;
        doc?: [name: string, file: string, size: number] | null;
        extraDocs?: [name: string, file: string, size: number][];
        tags: string[];
        perms: [KmTargetType, string | number | null, PermissionLevel][];
        /** 建立於幾天前 */
        day: number;
        /** 曾送審但被撤回（DRAFT 且 Process_Id 有值） */
        withdrawn?: boolean;
    }

    const knowledge: KmKnowledge[] = [];
    const makeKnowledge = (orgCode: string, day: number, author: string, seeds: VersionSeed[], enabled = true) => {
        const pk = periodKeyOf(day);
        const seq = knowledge.filter((k) => k.OrgCode === orgCode && k.PeriodKey === pk).length + 1;
        const kid = formatIssuedCode('KM', orgCode, pk, seq);
        let publishedNo: number | null = null;
        for (const s of seeds) {
            const bid = bizDataId(kid, s.no);
            const docId = s.doc ? doc(s.doc[0], s.doc[1], s.doc[2], s.day, author) : null;
            const attachIds = [...(docId ? [docId] : []), ...(s.extraDocs ?? []).map(([n, f, z]) => doc(n, f, z, s.day, author))];
            attachIds.forEach((d) => attachments.push({ DocumentId: d, VersionNo: 1, BizTableName: BIZ_TABLE, BizDataId: bid, BizDocNo: kid, Attached_dt: daysAgo(s.day), Attached_user: author }));
            const submitted = s.status !== 'DRAFT' || s.withdrawn;
            const procStatus: ProcessStatus = s.status === 'REVIEWING' ? 'IN_PROGRESS' : s.status === 'DRAFT' ? 'WITHDRAWN' : 'APPROVED';
            const processId = submitted ? proc(kid, s.no, s.subject, procStatus, Math.max(s.day - 1, 0), author) : null;
            const publishedDt = s.status === 'PUBLISHED' || s.status === 'ARCHIVED' ? daysAgo(Math.max(s.day - 3, 0), '16:00') : null;
            versions.push({
                KnowledgeId: kid,
                VersionNo: s.no,
                Category_id: s.cat,
                TmrtProjectCode: s.code,
                Subject: s.subject,
                Summary: s.summary,
                VersionNote: s.note,
                StartDate: s.start ?? null,
                EndDate: s.end ?? null,
                DocumentId: docId,
                VersionStatus: s.status,
                Process_Id: processId,
                Submitted_dt: submitted ? daysAgo(Math.max(s.day - 1, 0), '11:00') : null,
                Submitted_user: submitted ? author : null,
                Published_dt: publishedDt,
                Archived_dt: s.status === 'ARCHIVED' ? daysAgo(Math.max(s.day - 10, 0), '16:00') : null,
                insert_dt: daysAgo(s.day),
                insert_user: author,
                update_dt: daysAgo(s.day, '15:00'),
                update_user: author
            });
            s.tags.forEach((t) => tags.push({ KnowledgeId: kid, VersionNo: s.no, TagName: t, insert_dt: daysAgo(s.day), insert_user: author }));
            s.perms.forEach(([type, target, level]) =>
                permissions.push({
                    Id: ++permSeq,
                    KnowledgeId: kid,
                    VersionNo: s.no,
                    TargetType: type,
                    User_No: type === 'USER' ? (target as string) : null,
                    UserGroup_id: type === 'GROUP' ? (target as number) : null,
                    Org_id: type === 'ORG' ? (target as number) : null,
                    PermissionLevel: level,
                    insert_dt: daysAgo(s.day),
                    insert_user: author,
                    update_dt: null,
                    update_user: null
                })
            );
            // 操作紀錄
            log(kid, s.no, 'CREATE', s.day, author, s.no === 1 ? null : { fromVersionNo: s.no - 1 });
            if (docId) log(kid, s.no, 'ATTACH', s.day, author, { main: true }, docId);
            if (submitted) log(kid, s.no, 'SUBMIT', Math.max(s.day - 1, 0), author, { processId });
            if (s.withdrawn) log(kid, s.no, 'WITHDRAW', Math.max(s.day - 2, 0), author, { processId });
            if (publishedDt) log(kid, s.no, 'PUBLISH', Math.max(s.day - 3, 0), null, { processId });
            if (s.status === 'PUBLISHED') {
                publishedNo = s.no;
                if (docId) {
                    log(kid, s.no, 'VIEW', 1, 'E40017', null, docId);
                    log(kid, s.no, 'DOWNLOAD', 1, 'E10035', null, docId);
                    log(kid, s.no, 'DOWNLOAD', 0, 'E60011', { reason: 'PERMISSION_LEVEL_READ' }, docId, 'DENIED');
                }
            }
        }
        knowledge.push({
            DocType: 'KM',
            OrgCode: orgCode,
            PeriodKey: pk,
            Seq: seq,
            KnowledgeId: kid,
            PublishedVersionNo: publishedNo,
            Enabled: enabled,
            insert_dt: daysAgo(day),
            insert_user: author,
            update_dt: null,
            update_user: null
        });
        if (!enabled) log(kid, null, 'DISABLE', 2, 'E10021', { reason: '內容待全面修訂' });
    };

    makeKnowledge('OP', 60, 'E40017', [
        {
            no: 1,
            status: 'ARCHIVED',
            cat: 11,
            code: 'TMRT-OPS-DSP-0-2041',
            subject: '行車調度標準作業程序',
            summary: '說明行控中心行車調度員之日常作業、交接班與異常處置程序。',
            note: '初版',
            doc: ['行車調度SOP_v1', '行車調度SOP_v1.pdf', 2_480_000],
            tags: ['行控中心', 'SOP'],
            perms: [
                ['USER', 'E40017', 'EDIT'],
                ['ORG', 40, 'DOWNLOAD']
            ],
            day: 60
        },
        {
            no: 2,
            status: 'PUBLISHED',
            cat: 11,
            code: 'TMRT-OPS-DSP-0-2041',
            subject: '行車調度標準作業程序',
            summary: '說明行控中心行車調度員之日常作業、交接班與異常處置程序；新增號誌故障時之人工調度步驟。',
            note: '新增第 5 章「號誌故障人工調度」，並更新附錄聯絡窗口。',
            doc: ['行車調度SOP_v2', '行車調度SOP_v2.pdf', 2_910_000],
            extraDocs: [['調度聯絡窗口一覽', '調度聯絡窗口一覽.png', 380_000]],
            tags: ['行控中心', 'SOP', '號誌'],
            perms: [
                ['USER', 'E40017', 'EDIT'],
                ['ORG', 40, 'DOWNLOAD'],
                ['ALL', null, 'READ']
            ],
            day: 25
        }
    ]);
    makeKnowledge('MT', 45, 'E60011', [
        {
            no: 1,
            status: 'PUBLISHED',
            cat: 211,
            code: 'TMRT-MNT-VEH-1-0107',
            subject: '轉向架定期檢修手冊',
            summary: '電聯車轉向架之月檢、季檢與年檢項目、檢修基準與紀錄表。',
            note: null,
            doc: ['轉向架定期檢修手冊', '轉向架定期檢修手冊.pdf', 8_350_000],
            tags: ['轉向架', '定期檢修', '電聯車'],
            perms: [
                ['USER', 'E60011', 'EDIT'],
                ['ORG', 60, 'DOWNLOAD']
            ],
            day: 45
        },
        {
            no: 2,
            status: 'REVIEWING',
            cat: 211,
            code: 'TMRT-MNT-VEH-1-0107',
            subject: '轉向架定期檢修手冊',
            summary: '電聯車轉向架之月檢、季檢與年檢項目、檢修基準與紀錄表；調整輪對量測基準。',
            note: '依原廠技術通報更新輪對量測基準值（第 3.2 節），自下週起適用。',
            start: new Date().addDays(7).format('yyyy-MM-dd'),
            doc: ['轉向架定期檢修手冊_2', '轉向架定期檢修手冊_2.pdf', 8_420_000],
            tags: ['轉向架', '定期檢修', '電聯車', '輪對'],
            perms: [
                ['USER', 'E60011', 'EDIT'],
                ['ORG', 60, 'DOWNLOAD'],
                ['ORG', 30, 'READ']
            ],
            day: 3
        }
    ]);
    makeKnowledge('IT', 30, 'E10035', [
        {
            no: 1,
            status: 'PUBLISHED',
            cat: 32,
            code: 'TMRT-ADM-SEC-0-0012',
            subject: '資訊安全事件通報流程',
            summary: '發現資安事件時之通報窗口、分級原則與處理時限。',
            note: null,
            end: new Date().addDays(180).format('yyyy-MM-dd'),
            doc: ['資安事件通報流程', '資安事件通報流程.pdf', 1_120_000],
            tags: ['資安', '通報'],
            perms: [
                ['USER', 'E10035', 'EDIT'],
                ['ALL', null, 'READ'],
                ['GROUP', 3, 'DOWNLOAD']
            ],
            day: 30
        },
        {
            no: 2,
            status: 'DRAFT',
            cat: 32,
            code: 'TMRT-ADM-SEC-0-0012',
            subject: '資訊安全事件通報流程',
            summary: '發現資安事件時之通報窗口、分級原則與處理時限；納入委外廠商通報義務。',
            note: '新增委外廠商通報義務；簽核時被要求補充通報表單，已撤回修改中。',
            end: new Date().addDays(365).format('yyyy-MM-dd'),
            doc: ['資安事件通報流程_2', '資安事件通報流程_2.pdf', 1_260_000],
            tags: ['資安', '通報', '委外'],
            perms: [
                ['USER', 'E10035', 'EDIT'],
                ['ALL', null, 'READ'],
                ['GROUP', 3, 'DOWNLOAD']
            ],
            day: 6,
            withdrawn: true
        }
    ]);
    makeKnowledge('HR', 4, 'E20012', [
        {
            no: 1,
            status: 'DRAFT',
            cat: 31,
            code: null,
            subject: '新進人員教育訓練指引',
            summary: '新進人員到職第一個月的訓練課程安排與注意事項。',
            note: null,
            doc: null,
            tags: ['新進人員', '教育訓練'],
            perms: [['USER', 'E20012', 'EDIT']],
            day: 4
        }
    ]);
    makeKnowledge(
        'OP',
        90,
        'E40017',
        [
            {
                no: 1,
                status: 'PUBLISHED',
                cat: 12,
                code: 'TMRT-OPS-STN-0-0033',
                subject: '車站緊急應變處置要點',
                summary: '車站發生火災、停電、旅客受傷等狀況時的應變流程。',
                note: null,
                end: new Date().addDays(-5).format('yyyy-MM-dd'),
                doc: ['車站緊急應變處置要點', '車站緊急應變處置要點.pdf', 3_050_000],
                tags: ['緊急應變', '站務'],
                perms: [
                    ['USER', 'E40017', 'EDIT'],
                    ['ALL', null, 'READ']
                ],
                day: 90
            }
        ],
        false
    );

    logs.sort((a, b) => a.EventTime.localeCompare(b.EventTime));
    logs.forEach((l, i) => (l.Id = i + 1));

    return {
        categories,
        knowledge,
        versions,
        tags,
        permissions,
        logs,
        documents,
        attachments,
        processes,
        seq: { category: 1000, permission: permSeq, log: logs.length, doc: docSeq, process: procSeq }
    };
}

let store: Store | null = null;
function db(): Store {
    store ??= reactive(seedStore()) as Store;
    return store;
}

//#endregion

//#region 內部寫入工具

function writeLog(entry: Partial<KmKnowledgeLog> & Pick<KmKnowledgeLog, 'Action'>, actor: string | null = CURRENT_USER) {
    const s = db();
    s.logs.push({
        Id: ++s.seq.log,
        KnowledgeId: null,
        VersionNo: null,
        DocumentId: null,
        Result: 'SUCCESS',
        ActorType: actor ? 'USER' : 'SYSTEM',
        ActorUser_No: actor,
        EffectiveUser_No: actor,
        ImpersonationId: null,
        EventTime: new Date().format('yyyy-MM-dd hh:mm:ss'),
        RequestId: actor ? `req-${Math.random().toString(16).slice(2, 10)}` : null,
        ClientIp: actor ? '10.20.31.88' : null,
        UserAgent: actor ? navigator.userAgent : null,
        Detail: null,
        ...entry
    });
}

/** 業務規則失敗時另行寫入失敗紀錄（比照「失敗或拒絕事件須在業務交易回滾後另行寫入」），再丟出錯誤 */
function fail(message: string, entry: Partial<KmKnowledgeLog> & Pick<KmKnowledgeLog, 'Action'>, code = 'RULE_VIOLATION'): never {
    writeLog({ ...entry, Result: 'ERROR', Detail: { errorCode: code, message } });
    throw new KmRuleError(message);
}

function getVersion(knowledgeId: string, versionNo: number): KmKnowledgeVersion {
    const v = db().versions.find((x) => x.KnowledgeId === knowledgeId && x.VersionNo === versionNo);
    if (!v) throw new KmRuleError(`找不到知識版本 ${bizDataId(knowledgeId, versionNo)}`);
    return v;
}

function getKnowledge(knowledgeId: string): KmKnowledge {
    const k = db().knowledge.find((x) => x.KnowledgeId === knowledgeId);
    if (!k) throw new KmRuleError(`找不到知識 ${knowledgeId}`);
    return k;
}

/** trigger km_guard_knowledgeversion_child：所屬版本非 DRAFT 時拒絕異動子表 */
function assertDraft(v: KmKnowledgeVersion, action: KmAction) {
    if (v.VersionStatus !== 'DRAFT') {
        fail(`版本 v${v.VersionNo} 狀態為「${VERSION_STATUS[v.VersionStatus].label}」，內容已鎖定不可修改`, { Action: action, KnowledgeId: v.KnowledgeId, VersionNo: v.VersionNo }, 'VERSION_LOCKED');
    }
}

/** EXCLUDE (TmrtProjectCode WITH =, KnowledgeId WITH <>)：同一編碼只能屬於一則知識（涵蓋所有狀態的版本） */
function projectCodeOwner(code: string, exceptKnowledgeId: string): string | null {
    return db().versions.find((v) => v.TmrtProjectCode === code && v.KnowledgeId !== exceptKnowledgeId)?.KnowledgeId ?? null;
}

function copyChildren(kid: string, fromNo: number, toNo: number) {
    const s = db();
    const t = now();
    s.tags.filter((x) => x.KnowledgeId === kid && x.VersionNo === fromNo).forEach((x) => s.tags.push({ ...x, VersionNo: toNo, insert_dt: t, insert_user: CURRENT_USER }));
    s.permissions
        .filter((x) => x.KnowledgeId === kid && x.VersionNo === fromNo)
        .forEach((x) => s.permissions.push({ ...x, Id: ++s.seq.permission, VersionNo: toNo, insert_dt: t, insert_user: CURRENT_USER, update_dt: null, update_user: null }));
    s.attachments
        .filter((x) => x.BizDataId === bizDataId(kid, fromNo))
        .forEach((x) => s.attachments.push({ ...x, BizDataId: bizDataId(kid, toNo), Attached_dt: t, Attached_user: CURRENT_USER }));
}

//#endregion

export const KmDemoService = {
    //#region 查詢

    getCategories(): KmCategory[] {
        return db().categories;
    },

    getLogs(): KmKnowledgeLog[] {
        return db().logs;
    },

    getDocument(documentId: string | null): DocDocument | null {
        return documentId ? (db().documents.find((d) => d.DocumentId === documentId) ?? null) : null;
    },

    getProcess(processId: string | null): WfProcess | null {
        return processId ? (db().processes.find((p) => p.Id === processId) ?? null) : null;
    },

    /** 歷次送審流程：依 (BizTableName, BizDataId) 從 WF_ttProcess 查得 */
    getProcessesOf(knowledgeId: string, versionNo: number): WfProcess[] {
        const bid = bizDataId(knowledgeId, versionNo);
        return db().processes.filter((p) => p.BizTableName === BIZ_TABLE && p.BizDataId === bid);
    },

    getVersions(knowledgeId: string): KmKnowledgeVersion[] {
        return db()
            .versions.filter((v) => v.KnowledgeId === knowledgeId)
            .sort((a, b) => b.VersionNo - a.VersionNo);
    },

    getTags(knowledgeId: string, versionNo: number): string[] {
        return db()
            .tags.filter((t) => t.KnowledgeId === knowledgeId && t.VersionNo === versionNo)
            .map((t) => t.TagName);
    },

    getPermissions(knowledgeId: string, versionNo: number): KmVersionPermission[] {
        return db().permissions.filter((p) => p.KnowledgeId === knowledgeId && p.VersionNo === versionNo);
    },

    getAttachments(knowledgeId: string, versionNo: number): (DocAttachment & { document: DocDocument | null })[] {
        const s = db();
        const bid = bizDataId(knowledgeId, versionNo);
        return s.attachments.filter((a) => a.BizDataId === bid).map((a) => ({ ...a, document: s.documents.find((d) => d.DocumentId === a.DocumentId) ?? null }));
    },

    getRows(): KmKnowledgeRow[] {
        const s = db();
        const t = today();
        return s.knowledge.map((k) => {
            const vs = s.versions.filter((v) => v.KnowledgeId === k.KnowledgeId);
            const published = vs.find((v) => v.VersionStatus === 'PUBLISHED') ?? null;
            const working = vs.find((v) => v.VersionStatus === 'DRAFT' || v.VersionStatus === 'REVIEWING') ?? null;
            const latest = vs.reduce((a, b) => (b.VersionNo > a.VersionNo ? b : a));
            return {
                knowledge: k,
                published,
                working,
                shown: working ?? published ?? latest,
                versionCount: vs.length,
                notStarted: !!published?.StartDate && published.StartDate > t,
                expired: !!published?.EndDate && published.EndDate < t
            };
        });
    },

    /** 分類路徑（麵包屑），如「維修工程 / 車輛維修 / 轉向架」 */
    categoryPath(id: number | null): string {
        const list = db().categories;
        const names: string[] = [];
        let cur = list.find((c) => c.Id === id);
        let guard = 0;
        while (cur && guard++ < 20) {
            names.unshift(cur.Name);
            cur = cur.ParentId ? list.find((c) => c.Id === cur!.ParentId) : undefined;
        }
        return names.join(' / ') || (id ? `#${id}` : '');
    },

    /** 分類是否可用：本身與所有上層皆啟用（上層停用時子分類一併視為不可見，不回寫子節點 Enabled） */
    isCategoryUsable(id: number | null): boolean {
        const list = db().categories;
        let cur = list.find((c) => c.Id === id);
        if (!cur) return false;
        let guard = 0;
        while (cur && guard++ < 20) {
            if (!cur.Enabled) return false;
            if (!cur.ParentId) return true;
            cur = list.find((c) => c.Id === cur!.ParentId);
        }
        return false;
    },

    /** 分類被多少知識版本參照（依各知識目前顯示的版本計算） */
    categoryUsage(): Map<number, number> {
        const map = new Map<number, number>();
        this.getRows().forEach((r) => map.set(r.shown.Category_id, (map.get(r.shown.Category_id) ?? 0) + 1));
        return map;
    },

    //#endregion

    //#region 分類維護（後台功能，由選單／功能權限控管）

    /** 儲存分類：新增（Id = null）或修改。檢查 Code 唯一、同層 Name 唯一、不可形成循環 */
    saveCategory(input: Pick<KmCategory, 'Code' | 'Name' | 'ParentId' | 'Description' | 'Ord'> & { Id: number | null }): KmCategory {
        const s = db();
        const name = input.Name.trim();
        const code = (input.Code ?? '').trim() || null;
        if (!name) throw new KmRuleError('請輸入分類名稱');
        if (code && s.categories.some((c) => c.Code === code && c.Id !== input.Id)) throw new KmRuleError(`分類代碼「${code}」已被使用`);
        if (s.categories.some((c) => c.ParentId === input.ParentId && c.Name === name && c.Id !== input.Id)) throw new KmRuleError(`同一層已有名稱為「${name}」的分類`);
        if (input.ParentId) {
            const parent = s.categories.find((c) => c.Id === input.ParentId);
            if (!parent) throw new KmRuleError('上層分類不存在');
            if (!parent.Enabled) throw new KmRuleError('上層分類已停用，不可在其下新增或搬入子分類');
            if (input.Id !== null) {
                // CHECK (ParentId <> Id) 與多層循環檢查：新父節點不可是自己或自己的子孫
                let cur: KmCategory | undefined = parent;
                let guard = 0;
                while (cur && guard++ < 50) {
                    if (cur.Id === input.Id) throw new KmRuleError('不可將分類移到自己或自己的子分類底下');
                    cur = cur.ParentId ? s.categories.find((c) => c.Id === cur!.ParentId) : undefined;
                }
            }
        }
        if (input.Id === null) {
            const c: KmCategory = {
                Id: ++s.seq.category,
                Code: code,
                Name: name,
                ParentId: input.ParentId,
                Description: input.Description?.trim() || null,
                Ord: input.Ord,
                Enabled: true,
                update_dt: null,
                update_user: null,
                insert_dt: now(),
                insert_user: CURRENT_USER
            };
            s.categories.push(c);
            return s.categories[s.categories.length - 1]!;
        }
        const c = s.categories.find((x) => x.Id === input.Id)!;
        Object.assign(c, { Code: code, Name: name, ParentId: input.ParentId, Description: input.Description?.trim() || null, Ord: input.Ord, update_dt: now(), update_user: CURRENT_USER });
        return c;
    },

    /** 停用代替刪除 */
    setCategoryEnabled(id: number, enabled: boolean) {
        const c = db().categories.find((x) => x.Id === id);
        if (c) Object.assign(c, { Enabled: enabled, update_dt: now(), update_user: CURRENT_USER });
    },

    //#endregion

    //#region 知識與版本

    /** 建立知識：發號（SYS_ttIssuedSerialNumber，DocType='KM'）＋ 版本 1 草稿 ＋ 預設建立人 USER／EDIT 權限 */
    createKnowledge(orgCode: string, categoryId: number, subject: string): KmKnowledge {
        const s = db();
        if (!subject.trim()) throw new KmRuleError('請輸入主題');
        if (!this.isCategoryUsable(categoryId)) throw new KmRuleError('分類已停用，請選擇其他分類');
        const pk = periodKeyOf(0);
        const seq = Math.max(0, ...s.knowledge.filter((k) => k.OrgCode === orgCode && k.PeriodKey === pk).map((k) => k.Seq)) + 1;
        const kid = formatIssuedCode('KM', orgCode, pk, seq);
        const t = now();
        s.knowledge.unshift({ DocType: 'KM', OrgCode: orgCode, PeriodKey: pk, Seq: seq, KnowledgeId: kid, PublishedVersionNo: null, Enabled: true, insert_dt: t, insert_user: CURRENT_USER, update_dt: null, update_user: null });
        s.versions.push({
            KnowledgeId: kid,
            VersionNo: 1,
            Category_id: categoryId,
            TmrtProjectCode: null,
            Subject: subject.trim(),
            Summary: null,
            VersionNote: null,
            StartDate: null,
            EndDate: null,
            DocumentId: null,
            VersionStatus: 'DRAFT',
            Process_Id: null,
            Submitted_dt: null,
            Submitted_user: null,
            Published_dt: null,
            Archived_dt: null,
            insert_dt: t,
            insert_user: CURRENT_USER,
            update_dt: null,
            update_user: null
        });
        s.permissions.push({ Id: ++s.seq.permission, KnowledgeId: kid, VersionNo: 1, TargetType: 'USER', User_No: CURRENT_USER, UserGroup_id: null, Org_id: null, PermissionLevel: 'EDIT', insert_dt: t, insert_user: CURRENT_USER, update_dt: null, update_user: null });
        writeLog({ Action: 'CREATE', KnowledgeId: kid, VersionNo: 1 });
        return s.knowledge[0]!;
    },

    /** 改版：複製目前 PUBLISHED 版本（含標籤、權限、附件關聯）為新的 DRAFT；同一知識同時最多一個進行中版本 */
    createVersion(knowledgeId: string): KmKnowledgeVersion {
        const s = db();
        const vs = s.versions.filter((v) => v.KnowledgeId === knowledgeId);
        if (vs.some((v) => v.VersionStatus === 'DRAFT' || v.VersionStatus === 'REVIEWING')) {
            fail('此知識已有進行中的版本（草稿或簽核中），請先完成或放棄', { Action: 'CREATE', KnowledgeId: knowledgeId }, 'WORKING_VERSION_EXISTS');
        }
        const src = vs.find((v) => v.VersionStatus === 'PUBLISHED');
        if (!src) fail('此知識沒有已發行版本可供改版', { Action: 'CREATE', KnowledgeId: knowledgeId }, 'NO_PUBLISHED_VERSION');
        const no = Math.max(...vs.map((v) => v.VersionNo)) + 1;
        const t = now();
        s.versions.push({
            ...src,
            VersionNo: no,
            VersionNote: null,
            VersionStatus: 'DRAFT',
            Process_Id: null,
            Submitted_dt: null,
            Submitted_user: null,
            Published_dt: null,
            Archived_dt: null,
            insert_dt: t,
            insert_user: CURRENT_USER,
            update_dt: null,
            update_user: null
        });
        copyChildren(knowledgeId, src.VersionNo, no);
        writeLog({ Action: 'CREATE', KnowledgeId: knowledgeId, VersionNo: no, Detail: { fromVersionNo: src.VersionNo } });
        return s.versions[s.versions.length - 1]!;
    },

    /** 修改草稿內容、標籤、權限設定 */
    updateDraft(knowledgeId: string, versionNo: number, form: KmDraftForm) {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        const entry = { Action: 'UPDATE' as const, KnowledgeId: knowledgeId, VersionNo: versionNo };
        assertDraft(v, 'UPDATE');
        if (!form.Subject.trim()) throw new KmRuleError('請輸入主題');
        if (form.Category_id === null) throw new KmRuleError('請選擇分類');
        if (form.Category_id !== v.Category_id && !this.isCategoryUsable(form.Category_id)) throw new KmRuleError('分類已停用，請選擇其他分類');

        const code = normalizeProjectCode(form.TmrtProjectCode);
        if (code && !PROJECT_CODE_PATTERN.test(code)) throw new KmRuleError('專案編碼格式不正確（英數字段以「-」分隔，如 TMRT-HRD-GEN-0-2045）');
        if (code) {
            const owner = projectCodeOwner(code, knowledgeId);
            if (owner) fail(`專案編碼 ${code} 已屬於知識 ${owner}，編碼一經使用即不再釋出`, entry, 'PROJECT_CODE_TAKEN');
        }

        if (form.StartDate && form.EndDate && form.EndDate < form.StartDate) throw new KmRuleError('結束日期不可早於開始日期');

        const tags = [...new Set(form.Tags.map((t) => t.trim()).filter((t) => t))];
        if (tags.some((t) => t.length > 50)) throw new KmRuleError('標籤長度不可超過 50 字');

        const perms = form.Permissions;
        if (perms.some((p) => p.TargetType === 'ALL' && p.PermissionLevel !== 'READ')) throw new KmRuleError('「所有登入使用者」只能授予線上瀏覽（READ）');
        if (perms.some((p) => (p.TargetType === 'USER' && !p.User_No) || (p.TargetType === 'GROUP' && !p.UserGroup_id) || (p.TargetType === 'ORG' && !p.Org_id))) throw new KmRuleError('權限設定有未選擇授權對象的項目');
        const keys = perms.map((p) => `${p.TargetType}|${p.User_No ?? ''}|${p.UserGroup_id ?? ''}|${p.Org_id ?? ''}|${p.PermissionLevel}`);
        if (new Set(keys).size !== keys.length) throw new KmRuleError('權限設定有重複的項目（同一對象及權限層級）');

        const changed = CONTENT_FIELDS.filter((f) => f !== 'DocumentId').filter((f) => {
            const next = { Category_id: form.Category_id, TmrtProjectCode: code, Subject: form.Subject.trim(), Summary: form.Summary.trim() || null, VersionNote: form.VersionNote.trim() || null, StartDate: form.StartDate, EndDate: form.EndDate }[f];
            return next !== v[f];
        });
        const t = now();
        Object.assign(v, {
            Category_id: form.Category_id,
            TmrtProjectCode: code,
            Subject: form.Subject.trim(),
            Summary: form.Summary.trim() || null,
            VersionNote: form.VersionNote.trim() || null,
            StartDate: form.StartDate,
            EndDate: form.EndDate,
            update_dt: t,
            update_user: CURRENT_USER
        });

        const oldTags = this.getTags(knowledgeId, versionNo);
        s.tags = s.tags.filter((x) => !(x.KnowledgeId === knowledgeId && x.VersionNo === versionNo));
        tags.forEach((TagName) => s.tags.push({ KnowledgeId: knowledgeId, VersionNo: versionNo, TagName, insert_dt: t, insert_user: CURRENT_USER }));

        const oldPermKeys = this.getPermissions(knowledgeId, versionNo).map((p) => `${p.TargetType}|${p.User_No ?? ''}|${p.UserGroup_id ?? ''}|${p.Org_id ?? ''}|${p.PermissionLevel}`);
        s.permissions = s.permissions.filter((x) => !(x.KnowledgeId === knowledgeId && x.VersionNo === versionNo));
        perms.forEach((p) =>
            s.permissions.push({
                Id: ++s.seq.permission,
                KnowledgeId: knowledgeId,
                VersionNo: versionNo,
                TargetType: p.TargetType,
                User_No: p.TargetType === 'USER' ? p.User_No : null,
                UserGroup_id: p.TargetType === 'GROUP' ? p.UserGroup_id : null,
                Org_id: p.TargetType === 'ORG' ? p.Org_id : null,
                PermissionLevel: p.PermissionLevel,
                insert_dt: t,
                insert_user: CURRENT_USER,
                update_dt: null,
                update_user: null
            })
        );

        const fields: string[] = [...changed];
        if (JSON.stringify([...oldTags].sort()) !== JSON.stringify([...tags].sort())) fields.push('Tags');
        if (JSON.stringify([...oldPermKeys].sort()) !== JSON.stringify([...keys].sort())) fields.push('Permissions');
        writeLog({ ...entry, Detail: { changedFields: fields } });
    },

    /** 上傳附檔：建立一份 DOC_tbDocument（只有 VersionNo = 1 且已發行）並關聯到草稿；asMain 時設為主要文件 */
    attachFile(knowledgeId: string, versionNo: number, file: { name: string; size: number; type: string }, asMain: boolean): DocDocument {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        assertDraft(v, 'ATTACH');
        const t = now();
        const docId = formatIssuedCode('DOC', '', periodKeyOf(0), ++s.seq.doc);
        const name = file.name.replace(/\.[^.]+$/, '');
        s.documents.push({ DocumentId: docId, DocumentName: name.slice(0, 100), FileName: file.name, FileSize: file.size, ContentType: file.type || 'application/octet-stream', Published_dt: t, insert_dt: t, insert_user: CURRENT_USER });
        s.attachments.push({ DocumentId: docId, VersionNo: 1, BizTableName: BIZ_TABLE, BizDataId: bizDataId(knowledgeId, versionNo), BizDocNo: knowledgeId, Attached_dt: t, Attached_user: CURRENT_USER });
        if (asMain) Object.assign(v, { DocumentId: docId, update_dt: t, update_user: CURRENT_USER });
        writeLog({ Action: 'ATTACH', KnowledgeId: knowledgeId, VersionNo: versionNo, DocumentId: docId, Detail: { main: asMain, fileName: file.name } });
        return s.documents[s.documents.length - 1]!;
    },

    /** 將既有附檔設為主要文件 */
    setMainDocument(knowledgeId: string, versionNo: number, documentId: string) {
        const v = getVersion(knowledgeId, versionNo);
        assertDraft(v, 'UPDATE');
        Object.assign(v, { DocumentId: documentId, update_dt: now(), update_user: CURRENT_USER });
        writeLog({ Action: 'UPDATE', KnowledgeId: knowledgeId, VersionNo: versionNo, Detail: { changedFields: ['DocumentId'] } });
    },

    /** 移除附檔關聯（不刪除文件本身，舊版本仍可指向該文件） */
    detachFile(knowledgeId: string, versionNo: number, documentId: string) {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        assertDraft(v, 'DETACH');
        const bid = bizDataId(knowledgeId, versionNo);
        s.attachments = s.attachments.filter((a) => !(a.BizDataId === bid && a.DocumentId === documentId));
        if (v.DocumentId === documentId) Object.assign(v, { DocumentId: null });
        Object.assign(v, { update_dt: now(), update_user: CURRENT_USER });
        writeLog({ Action: 'DETACH', KnowledgeId: knowledgeId, VersionNo: versionNo, DocumentId: documentId });
    },

    /** 送審前檢查清單（回傳未通過的項目） */
    submitIssues(knowledgeId: string, versionNo: number): string[] {
        const v = getVersion(knowledgeId, versionNo);
        const issues: string[] = [];
        if (v.VersionStatus !== 'DRAFT') issues.push('只有草稿可以送審');
        if (!this.isCategoryUsable(v.Category_id)) issues.push('分類已停用（含上層分類停用）');
        if (!v.DocumentId) issues.push('尚未指定主要文件');
        else {
            const att = this.getAttachments(knowledgeId, versionNo);
            if (!att.some((a) => a.DocumentId === v.DocumentId)) issues.push('主要文件須登記為附件');
            if (att.some((a) => !a.document?.Published_dt)) issues.push('附檔文件須已發行');
        }
        if (v.EndDate && v.EndDate < today()) issues.push('結束日期不可早於今天');
        if (v.StartDate && v.EndDate && v.EndDate < v.StartDate) issues.push('結束日期不可早於開始日期');
        if (this.getPermissions(knowledgeId, versionNo).length === 0) issues.push('至少需設定一筆權限（沒有符合的規則時預設拒絕）');
        return issues;
    },

    /** 送審：建立 WF_ttProcess 並綁定本版本，DRAFT → REVIEWING */
    submit(knowledgeId: string, versionNo: number): WfProcess {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        const issues = this.submitIssues(knowledgeId, versionNo);
        if (issues.length) fail(issues.join('；'), { Action: 'SUBMIT', KnowledgeId: knowledgeId, VersionNo: versionNo }, 'SUBMIT_CHECK_FAILED');
        const t = now();
        const pid = formatIssuedCode('WF', 'IT', periodKeyOf(0), ++s.seq.process);
        s.processes.push({ Id: pid, BizTableName: BIZ_TABLE, BizDataId: bizDataId(knowledgeId, versionNo), Subject: `知識發行：${v.Subject}`, ProcessStatus: 'IN_PROGRESS', InitiatorUser_No: CURRENT_USER, StartTime: t, EndTime: null });
        Object.assign(v, { VersionStatus: 'REVIEWING', Process_Id: pid, Submitted_dt: t, Submitted_user: CURRENT_USER });
        writeLog({ Action: 'SUBMIT', KnowledgeId: knowledgeId, VersionNo: versionNo, Detail: { processId: pid } });
        return s.processes[s.processes.length - 1]!;
    },

    /** （模擬電子簽核回寫）簽核通過：舊版 PUBLISHED → ARCHIVED、本版 REVIEWING → PUBLISHED、主檔指標更新，同一交易 */
    simulateApprove(knowledgeId: string, versionNo: number) {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        const p = this.getProcess(v.Process_Id);
        if (v.VersionStatus !== 'REVIEWING' || !p) throw new KmRuleError('只有簽核中的版本可以發行');
        const t = now();
        p.ProcessStatus = 'APPROVED';
        p.EndTime = t;
        s.versions.filter((x) => x.KnowledgeId === knowledgeId && x.VersionStatus === 'PUBLISHED').forEach((x) => Object.assign(x, { VersionStatus: 'ARCHIVED', Archived_dt: t }));
        Object.assign(v, { VersionStatus: 'PUBLISHED', Published_dt: t });
        Object.assign(getKnowledge(knowledgeId), { PublishedVersionNo: versionNo, update_dt: t, update_user: null });
        writeLog({ Action: 'PUBLISH', KnowledgeId: knowledgeId, VersionNo: versionNo, Detail: { processId: p.Id } }, null);
    },

    /** （模擬電子簽核回寫）簽核撤回：WF_ttProcess → WITHDRAWN，版本 REVIEWING → DRAFT（Process_Id 保留供追溯） */
    simulateWithdraw(knowledgeId: string, versionNo: number) {
        const v = getVersion(knowledgeId, versionNo);
        const p = this.getProcess(v.Process_Id);
        if (v.VersionStatus !== 'REVIEWING' || !p) throw new KmRuleError('只有簽核中的版本可以撤回');
        p.ProcessStatus = 'WITHDRAWN';
        p.EndTime = now();
        Object.assign(v, { VersionStatus: 'DRAFT' });
        writeLog({ Action: 'WITHDRAW', KnowledgeId: knowledgeId, VersionNo: versionNo, Detail: { processId: p.Id } });
    },

    /** 刪除從未送審的草稿（Process_Id 為 NULL）；先刪標籤、權限與附件關聯。若知識只有這一個版本，主檔一併移除（DEMO 簡化） */
    deleteDraft(knowledgeId: string, versionNo: number) {
        const s = db();
        const v = getVersion(knowledgeId, versionNo);
        if (v.VersionStatus !== 'DRAFT' || v.Process_Id) fail('只有從未送審的草稿可以刪除；曾送審的草稿請改用「放棄」', { Action: 'DELETE', KnowledgeId: knowledgeId, VersionNo: versionNo }, 'DELETE_NOT_ALLOWED');
        const bid = bizDataId(knowledgeId, versionNo);
        s.tags = s.tags.filter((x) => !(x.KnowledgeId === knowledgeId && x.VersionNo === versionNo));
        s.permissions = s.permissions.filter((x) => !(x.KnowledgeId === knowledgeId && x.VersionNo === versionNo));
        s.attachments = s.attachments.filter((x) => x.BizDataId !== bid);
        s.versions = s.versions.filter((x) => x !== v);
        if (!s.versions.some((x) => x.KnowledgeId === knowledgeId)) s.knowledge = s.knowledge.filter((k) => k.KnowledgeId !== knowledgeId);
        writeLog({ Action: 'DELETE', KnowledgeId: knowledgeId, VersionNo: versionNo });
    },

    /** 放棄曾送審的草稿：DRAFT → CANCELLED（終態） */
    cancelDraft(knowledgeId: string, versionNo: number) {
        const v = getVersion(knowledgeId, versionNo);
        if (v.VersionStatus !== 'DRAFT' || !v.Process_Id) fail('只有曾送審的草稿可以放棄', { Action: 'CANCEL', KnowledgeId: knowledgeId, VersionNo: versionNo }, 'CANCEL_NOT_ALLOWED');
        Object.assign(v, { VersionStatus: 'CANCELLED', update_dt: now(), update_user: CURRENT_USER });
        writeLog({ Action: 'CANCEL', KnowledgeId: knowledgeId, VersionNo: versionNo });
    },

    /** 知識啟用／停用（下架）；目前視為管理功能直接修改 */
    setKnowledgeEnabled(knowledgeId: string, enabled: boolean, reason: string | null) {
        Object.assign(getKnowledge(knowledgeId), { Enabled: enabled, update_dt: now(), update_user: CURRENT_USER });
        writeLog({ Action: enabled ? 'ENABLE' : 'DISABLE', KnowledgeId: knowledgeId, Detail: reason ? { reason } : null });
    },

    /** DEMO：模擬線上瀏覽／下載附檔，寫入 KM_ttKnowledgeLog（不寫 DOC_ttDocumentLog） */
    simulateAccess(knowledgeId: string, versionNo: number, documentId: string, action: 'VIEW' | 'DOWNLOAD') {
        writeLog({ Action: action, KnowledgeId: knowledgeId, VersionNo: versionNo, DocumentId: documentId });
    }

    //#endregion
};

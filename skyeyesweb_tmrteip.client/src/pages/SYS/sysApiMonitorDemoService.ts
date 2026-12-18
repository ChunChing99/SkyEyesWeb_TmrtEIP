// WEB API 監控（SYS/ApiMonitor）DEMO 假資料與模擬外部呼叫。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「WEB API 監控資料表」：
//   SYS_tbApiMonitor（監控主檔，Last* 為最後一次呼叫的快照）／SYS_ttApiMonitorLog（執行歷程，只存摘要）／
//   SYS_tbApiMonitorNotify（失敗通知對象，一對多的單一人員）。
// 只監控「本系統對外提供」的 API，被動記錄實際呼叫結果，不做主動健康檢查。
// Request／Response 等詳細內容只寫實體 LOG 檔（log/yyyyMMdd/{Api}/yyyyMMddHHmmssffff.log），
// 由 TaskDeleteLog 保留 7 天；DEMO 以 logFileContent 依歷程摘要產生假的 LOG 內容，超過保留天數視為已清除。
// 載入時以內部模擬產生 10 天的呼叫歷程（呼叫頻率、失敗率等模擬參數不屬於資料表，含一段故障與停止呼叫）；
// 頁面不提供模擬呼叫或快轉，時間固定在種子資料的「現在」。
// 平台狀態只依最後一次呼叫結果顯示正常／失敗；監控啟用（Enabled）為設定，與狀態分開顯示。
// 通知發送結果不存資料庫（只寫實體 LOG），DEMO 保留在記憶體供畫面查看。
// 固定亂數種子，每次重新整理結果相同；不串接後端，異動只存在前端記憶體中。

import { evaluateFailNotify, validateFailNotifies, type FailNotifyRule } from '@/pages/SYS/sysFailNotifyDemo';
import { ref } from 'vue';

//#region 列舉與常數（對應資料表 CHECK 約束）

export type YN = 'Y' | 'N';
export type CallStatus = 'SUCCESS' | 'FAIL';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Severity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast';

export const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const CALL_STATUS: Record<CallStatus, { label: string; severity: Severity; icon: string }> = {
    SUCCESS: { label: '成功', severity: 'success', icon: 'pi pi-check-circle' },
    FAIL: { label: '失敗', severity: 'danger', icon: 'pi pi-times-circle' }
};

/** 平台顯示狀態：只依 LastStatus 推導，不存欄位；從未被呼叫時為 null（不顯示狀態） */
export type MonitorState = 'OK' | 'FAIL';

export const MONITOR_STATES: Record<MonitorState, { label: string; severity: Severity; icon: string }> = {
    OK: { label: '正常', severity: 'success', icon: 'pi pi-check-circle' },
    FAIL: { label: '失敗', severity: 'danger', icon: 'pi pi-times-circle' }
};

/** SYS_tcModule 初始資料（ModuleCode 僅邏輯參照，不建 FK） */
export const MODULE_OPTIONS = [
    { label: 'DOC 文件', value: 'DOC' },
    { label: 'WF 電子簽核', value: 'WF' },
    { label: 'CAL 行事曆', value: 'CAL' },
    { label: 'RES 資源管理', value: 'RES' },
    { label: 'KM 知識管理', value: 'KM' },
    { label: 'RPT 書表報表', value: 'RPT' }
];

/** 實體 LOG 檔保留天數（同 TaskDeleteLog） */
export const LOG_KEEP_DAYS = 7;
/** Message／LastMessage 欄位長度 */
export const MESSAGE_MAX = 500;
/** 業務狀態代碼：成功 */
const RETURN_OK = 'N000';

export { INACTIVE_USERS, USERS, userLabel } from '@/pages/SYS/sysFailNotifyDemo';

//#endregion

//#region 資料表型別

/** SYS_tbApiMonitor：WEB API 監控主檔 */
export interface SysApiMonitor {
    Api: string;
    ApiName: string;
    Description: string | null;
    ModuleCode: string | null;
    HttpMethod: HttpMethod | null;
    Route: string | null;
    Enabled: YN;
    Ord: number;
    LastCallTime: string | null;
    LastStatus: CallStatus | null;
    LastHttpStatus: number | null;
    LastReturnNumber: string | null;
    LastDurationMs: number | null;
    LastMessage: string | null;
    LastSuccessTime: string | null;
    ConsecutiveFailCount: number;
    CreateDate: string;
    UpdateDate: string;
}

/** SYS_ttApiMonitorLog：WEB API 執行歷程（append-only） */
export interface SysApiMonitorLog {
    Id: number;
    Api: string;
    RequestTime: string;
    DurationMs: number | null;
    Status: CallStatus;
    HttpStatus: number | null;
    ReturnNumber: string | null;
    Message: string | null;
    ClientIp: string | null;
    CallerId: string | null;
    HostName: string | null;
    TraceId: string | null;
    LogFile: string | null;
}

/** SYS_tbApiMonitorNotify：失敗通知對象，PK (Api, User_No) */
export interface SysApiMonitorNotify {
    Api: string;
    User_No: string;
    FailThreshold: number;
    NotifyRecovery: YN;
    Enabled: YN;
    CreateDate: string;
    UpdateDate: string;
}

/** 新增／修改監控 API 時畫面送出的資料（Last* 由呼叫結果維護，不可由畫面修改） */
export type ApiMonitorDraft = Pick<SysApiMonitor, 'Api' | 'ApiName' | 'Description' | 'ModuleCode' | 'HttpMethod' | 'Route' | 'Enabled' | 'Ord'>;

export type NotifyDraft = FailNotifyRule;

/** 通知發送結果（不存資料庫，只寫實體 LOG；DEMO 保留在記憶體） */
export interface NotifySent {
    Id: number;
    Time: string;
    Api: string;
    User_No: string;
    Kind: 'FAIL' | 'RECOVERY';
    /** 觸發當下的連續失敗次數（恢復通知為歸零前的次數） */
    FailCount: number;
    FailThreshold: number;
    Result: 'SENT' | 'SKIPPED';
    Reason: string | null;
}

export class ApiMonitorRuleError extends Error {}

//#endregion

//#region 時間格式

function pad(n: number, len = 2): string {
    return String(n).padStart(len, '0');
}

export function fmtDateTime(d: Date | number): string {
    const x = typeof d === 'number' ? new Date(d) : d;
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())} ${pad(x.getHours())}:${pad(x.getMinutes())}:${pad(x.getSeconds())}`;
}

function ms(s: string): number {
    return new Date(s.replace(' ', 'T')).getTime();
}

/** 距今多久，如「3 分鐘前」 */
export function fmtAgo(s: string | null, nowMs: number): string {
    if (!s) return '';
    const min = Math.floor((nowMs - ms(s)) / 60_000);
    if (min < 1) return '剛剛';
    if (min < 60) return `${min} 分鐘前`;
    if (min < 1440) return `${Math.floor(min / 60)} 小時前`;
    return `${Math.floor(min / 1440)} 天前`;
}

export function fmtMs(v: number | null): string {
    if (v === null) return '-';
    return v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${v} ms`;
}

//#endregion

//#region 驗證（模擬資料表 CHECK 約束與應用層規則）

export function validateMonitor(d: ApiMonitorDraft, isNew: boolean, existing: string[]): Record<string, string> {
    const e: Record<string, string> = {};
    if (!d.Api.trim()) e.Api = '必填';
    else if (!/^[A-Za-z0-9_]{1,100}$/.test(d.Api)) e.Api = '僅限英數與底線（同實體 LOG 目錄名稱），最長 100 字';
    else if (isNew && existing.some((x) => x.toLowerCase() === d.Api.toLowerCase())) e.Api = '已存在相同 API 識別名稱';
    if (!d.ApiName.trim()) e.ApiName = '必填';
    else if (d.ApiName.length > 100) e.ApiName = '最長 100 字';
    if ((d.Description ?? '').length > 200) e.Description = '最長 200 字';
    if (d.Route && !d.Route.startsWith('/')) e.Route = '以 / 開頭，如 /api/Hr/SyncEmployee';
    else if ((d.Route ?? '').length > 200) e.Route = '最長 200 字';
    return e;
}

export const validateNotifies = validateFailNotifies;

//#endregion

//#region 狀態

/** DEMO 模擬參數（不屬於資料表）：外部系統呼叫此 API 的頻率與失敗率 */
export interface SimProfile {
    /** 每分鐘被呼叫的機率 */
    ratePerMin: number;
    /** 每天固定呼叫的時間（當日第幾分鐘），與 ratePerMin 擇一 */
    dailyAt: number | null;
    failRate: number;
    minMs: number;
    maxMs: number;
    callerId: string | null;
    clientIp: string;
    /** 模擬故障：每次呼叫都失敗 */
    outage: boolean;
    /** 模擬外部系統停止呼叫 */
    paused: boolean;
}

interface FailReason {
    http: number;
    code: string;
    message: string;
}

const FAIL_REASONS: FailReason[] = [
    { http: 400, code: 'E001', message: '欄位驗證失敗：必填欄位不可為空白' },
    { http: 401, code: 'E401', message: 'API Key 驗證失敗' },
    { http: 409, code: 'E409', message: '資料重複：同一批次已處理' },
    { http: 500, code: 'E500', message: 'Npgsql.NpgsqlException: Exception while reading from stream ---> System.TimeoutException: Timeout during reading attempt' },
    { http: 500, code: 'E999', message: 'System.NullReferenceException: Object reference not set to an instance of an object.' }
];

interface State {
    clock: number;
    hostName: string;
    monitors: SysApiMonitor[];
    logs: SysApiMonitorLog[];
    notifies: SysApiMonitorNotify[];
    sent: NotifySent[];
    sims: Record<string, SimProfile>;
    traceSeq: number;
    rngSeed: number;
}

const state: State = {
    clock: new Date(2026, 11, 18, 9, 30, 0).getTime(),
    hostName: 'EIP-WEB01',
    monitors: [],
    logs: [],
    notifies: [],
    sent: [],
    sims: {},
    traceSeq: 0,
    rngSeed: 20261218
};

/** 固定種子亂數（mulberry32） */
function rnd(): number {
    let t = (state.rngSeed = (state.rngSeed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function int(min: number, max: number): number {
    return min + Math.floor(rnd() * (max - min + 1));
}

/** 狀態以一般物件存放（產生種子資料時一次寫入大量呼叫），異動後遞增版本號通知畫面 */
const version = ref(0);
function bump() {
    version.value++;
}

let seeded = false;
function ensureSeed() {
    if (seeded) return;
    seeded = true;
    seed();
}

function track(): number {
    ensureSeed();
    return version.value;
}

function find(api: string): SysApiMonitor | undefined {
    return state.monitors.find((m) => m.Api === api);
}

/** DEMO 模擬參數；新增的 API 尚未設定時給預設值（不被呼叫） */
function simOf(api: string): SimProfile {
    return (state.sims[api] ??= sim({ callerId: 'DEMO', clientIp: '10.10.99.1' }));
}

function must(api: string): SysApiMonitor {
    const m = find(api);
    if (!m) throw new ApiMonitorRuleError(`找不到監控 API ${api}`);
    return m;
}

//#endregion

//#region 記錄一次呼叫（寫入歷程＋更新快照＋失敗通知，同一交易）

function logFileName(api: string, at: Date): string {
    const day = `${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}`;
    const stamp = `${day}${pad(at.getHours())}${pad(at.getMinutes())}${pad(at.getSeconds())}${pad(at.getMilliseconds() * 10, 4)}`;
    return `log/${day}/${api}/${stamp}.log`;
}

function nextTraceId(): string {
    state.traceSeq++;
    return `0HN8${((state.traceSeq * 2654435761) >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 8)}:${pad(state.traceSeq, 8)}`;
}

/** 外部系統呼叫一次 API。forceOk 未指定時依模擬參數決定成敗；監控停用時不寫入任何資料 */
function recordCall(m: SysApiMonitor, atMs: number, forceOk?: boolean): SysApiMonitorLog | null {
    if (m.Enabled !== 'Y') return null;
    const p = simOf(m.Api);
    const ok = forceOk ?? !(p.outage || rnd() < p.failRate);
    const reason = ok ? null : FAIL_REASONS[int(0, FAIL_REASONS.length - 1)];
    const duration = ok ? int(p.minMs, p.maxMs) : reason!.code === 'E500' ? int(15000, 30000) : int(5, 120);
    const at = new Date(atMs);
    const row: SysApiMonitorLog = {
        Id: (state.logs.at(-1)?.Id ?? 0) + 1,
        Api: m.Api,
        RequestTime: fmtDateTime(at),
        DurationMs: duration,
        Status: ok ? 'SUCCESS' : 'FAIL',
        HttpStatus: ok ? 200 : reason!.http,
        ReturnNumber: ok ? RETURN_OK : reason!.code,
        Message: ok ? null : reason!.message.slice(0, MESSAGE_MAX),
        ClientIp: p.clientIp,
        CallerId: p.callerId,
        HostName: state.hostName,
        TraceId: nextTraceId(),
        LogFile: logFileName(m.Api, at)
    };
    state.logs.push(row);

    const prevFail = m.ConsecutiveFailCount;
    m.LastCallTime = row.RequestTime;
    m.LastStatus = row.Status;
    m.LastHttpStatus = row.HttpStatus;
    m.LastReturnNumber = row.ReturnNumber;
    m.LastDurationMs = row.DurationMs;
    m.LastMessage = row.Message;
    m.UpdateDate = row.RequestTime;
    if (ok) {
        m.LastSuccessTime = row.RequestTime;
        m.ConsecutiveFailCount = 0;
        if (prevFail > 0) notifyAll(m, 'RECOVERY', prevFail, row.RequestTime);
    } else {
        m.ConsecutiveFailCount++;
        notifyAll(m, 'FAIL', m.ConsecutiveFailCount, row.RequestTime);
    }
    return row;
}

/**
 * 失敗：連續失敗次數「剛好等於」門檻才通知（同一段連續失敗只通知一次）。
 * 恢復：NotifyRecovery='Y' 且歸零前次數已達門檻（曾收到失敗通知）者才通知。
 */
function notifyAll(m: SysApiMonitor, kind: 'FAIL' | 'RECOVERY', count: number, time: string) {
    for (const d of evaluateFailNotify(state.notifies.filter((n) => n.Api === m.Api), kind, count)) {
        state.sent.push({ Id: (state.sent.at(-1)?.Id ?? 0) + 1, Time: time, Api: m.Api, Kind: kind, FailCount: count, ...d });
    }
}

/** 推進模擬時鐘：每分鐘依模擬參數產生外部呼叫 */
function runSim(toMs: number) {
    while (state.clock < toMs) {
        state.clock += 60_000;
        const d = new Date(state.clock);
        const minuteOfDay = d.getHours() * 60 + d.getMinutes();
        for (const m of state.monitors) {
            const p = simOf(m.Api);
            if (p.paused || m.Enabled !== 'Y') continue;
            const hit = p.dailyAt !== null ? minuteOfDay === p.dailyAt : rnd() < p.ratePerMin;
            if (hit) recordCall(m, state.clock - int(1, 59_999));
        }
    }
}

//#endregion

//#region 假資料

function monitor(p: Partial<SysApiMonitor> & Pick<SysApiMonitor, 'Api' | 'ApiName'>, createMs: number): SysApiMonitor {
    const t = fmtDateTime(createMs);
    return {
        Description: null,
        ModuleCode: null,
        HttpMethod: 'POST',
        Route: null,
        Enabled: 'Y',
        Ord: 0,
        LastCallTime: null,
        LastStatus: null,
        LastHttpStatus: null,
        LastReturnNumber: null,
        LastDurationMs: null,
        LastMessage: null,
        LastSuccessTime: null,
        ConsecutiveFailCount: 0,
        CreateDate: t,
        UpdateDate: t,
        ...p
    };
}

function sim(p: Partial<SimProfile>): SimProfile {
    return { ratePerMin: 0, dailyAt: null, failRate: 0, minMs: 30, maxMs: 400, callerId: null, clientIp: '10.10.1.1', outage: false, paused: false, ...p };
}

function notify(api: string, user: string, threshold: number, recovery: YN, t: string): SysApiMonitorNotify {
    return { Api: api, User_No: user, FailThreshold: threshold, NotifyRecovery: recovery, Enabled: 'Y', CreateDate: t, UpdateDate: t };
}

function seed() {
    const now = state.clock;
    const start = now - 10 * 1440 * 60_000;
    state.clock = start;
    const t = fmtDateTime(start);

    state.monitors = [
        monitor({ Api: 'HrSyncEmployee', ApiName: '人事系統同步員工異動', Description: '人事系統（HRIS）每小時推送員工到離職、調動資料', HttpMethod: 'POST', Route: '/api/Hr/SyncEmployee', Ord: 10 }, start),
        monitor({ Api: 'HrSyncOrg', ApiName: '人事系統同步組織', Description: '人事系統（HRIS）每日 01:30 推送組織架構', HttpMethod: 'POST', Route: '/api/Hr/SyncOrg', Ord: 20 }, start),
        monitor({ Api: 'WfCreateProcess', ApiName: '外部系統送簽', Description: 'ERP／維修系統建立電子簽核流程', ModuleCode: 'WF', HttpMethod: 'POST', Route: '/api/Wf/CreateProcess', Ord: 30 }, start),
        monitor({ Api: 'WfProcessStatus', ApiName: '查詢簽核狀態', Description: 'ERP 輪詢送簽單據的簽核結果', ModuleCode: 'WF', HttpMethod: 'GET', Route: '/api/Wf/ProcessStatus', Ord: 40 }, start),
        monitor({ Api: 'CalPushEvent', ApiName: '外部系統寫入行事曆', Description: '維修系統（MMS）推送維修排班到組織行事曆', ModuleCode: 'CAL', HttpMethod: 'POST', Route: '/api/Cal/PushEvent', Ord: 50 }, start),
        monitor({ Api: 'RptHrMonthly', ApiName: '人力資源月報原始資料', Description: '人事系統每日 02:00 推送 RPT_tt001_HR 當月資料', ModuleCode: 'RPT', HttpMethod: 'POST', Route: '/api/Rpt/HrMonthly', Ord: 60 }, start),
        monitor({ Api: 'KmSearch', ApiName: '知識全文檢索', Description: '入口網站跨系統搜尋（尚未上線）', ModuleCode: 'KM', HttpMethod: 'GET', Route: '/api/Km/Search', Ord: 70 }, start),
        monitor({ Api: 'DocLegacyFile', ApiName: '舊系統文件下載', Description: '舊版公文系統調閱附件，已規劃下線', ModuleCode: 'DOC', HttpMethod: 'GET', Route: '/api/Doc/LegacyFile', Ord: 80 }, start)
    ];

    state.sims = {
        HrSyncEmployee: sim({ ratePerMin: 1 / 60, failRate: 0.04, minMs: 300, maxMs: 2500, callerId: 'HRIS', clientIp: '10.10.20.15' }),
        HrSyncOrg: sim({ dailyAt: 90, failRate: 0.05, minMs: 800, maxMs: 4000, callerId: 'HRIS', clientIp: '10.10.20.15' }),
        WfCreateProcess: sim({ ratePerMin: 1 / 15, failRate: 0.03, minMs: 120, maxMs: 900, callerId: 'ERP', clientIp: '10.10.30.21' }),
        WfProcessStatus: sim({ ratePerMin: 0.2, failRate: 0.01, minMs: 15, maxMs: 120, callerId: 'ERP', clientIp: '10.10.30.21' }),
        CalPushEvent: sim({ ratePerMin: 1 / 20, failRate: 0.02, minMs: 60, maxMs: 500, callerId: 'MMS', clientIp: '10.10.40.8' }),
        RptHrMonthly: sim({ dailyAt: 120, failRate: 0, minMs: 1500, maxMs: 6000, callerId: 'HRIS', clientIp: '10.10.20.15' }),
        KmSearch: sim({ callerId: 'PORTAL', clientIp: '10.10.50.3' }),
        DocLegacyFile: sim({ ratePerMin: 1 / 90, failRate: 0.1, minMs: 200, maxMs: 1500, callerId: 'ODS', clientIp: '10.10.60.12' })
    };

    state.notifies = [
        notify('HrSyncEmployee', 'E10021', 3, 'Y', t),
        notify('HrSyncEmployee', 'E50003', 3, 'N', t),
        notify('HrSyncEmployee', 'E20012', 10, 'Y', t),
        notify('CalPushEvent', 'E10021', 3, 'Y', t),
        notify('CalPushEvent', 'E60011', 6, 'N', t),
        notify('WfCreateProcess', 'E10035', 2, 'Y', t),
        notify('RptHrMonthly', 'E20012', 1, 'Y', t)
    ];

    // 前 7 天一般運作
    runSim(now - 3 * 1440 * 60_000);
    // 3 天前：人事系統停送月報資料（最後呼叫停在 3 天前）、舊系統文件下載停用監控
    simOf('RptHrMonthly').paused = true;
    must('DocLegacyFile').Enabled = 'N';
    must('DocLegacyFile').UpdateDate = fmtDateTime(state.clock);
    runSim(now - 150 * 60_000);
    // 2.5 小時前：維修系統推送行事曆開始失敗（連續失敗達門檻時通知）
    simOf('CalPushEvent').outage = true;
    runSim(now);
}

//#endregion

//#region 對外服務

export interface ApiMonitorRow extends SysApiMonitor {
    /** 最後一次呼叫結果；從未被呼叫時為 null */
    state: MonitorState | null;
    notifyCount: number;
    logCount: number;
}

export function monitorState(m: SysApiMonitor): MonitorState | null {
    if (!m.LastStatus) return null;
    return m.LastStatus === 'FAIL' ? 'FAIL' : 'OK';
}

function listRows(): ApiMonitorRow[] {
    track();
    return [...state.monitors]
        .sort((a, b) => a.Ord - b.Ord || a.Api.localeCompare(b.Api))
        .map((m) => ({
            ...m,
            state: monitorState(m),
            notifyCount: state.notifies.filter((n) => n.Api === m.Api && n.Enabled === 'Y').length,
            logCount: state.logs.filter((l) => l.Api === m.Api).length
        }));
}

export const ApiMonitorDemoService = {
    track,

    clock(): number {
        track();
        return state.clock;
    },

    hostName(): string {
        return state.hostName;
    },

    list: listRows,

    get(api: string): ApiMonitorRow | undefined {
        return listRows().find((m) => m.Api === api);
    },

    /** 歷程（新到舊） */
    logs(): SysApiMonitorLog[] {
        track();
        return state.logs.map((l) => ({ ...l })).reverse();
    },

    notifies(api: string): SysApiMonitorNotify[] {
        track();
        return state.notifies.filter((n) => n.Api === api).map((n) => ({ ...n }));
    },

    /** 通知發送結果（新到舊；實際系統只寫實體 LOG） */
    sent(): NotifySent[] {
        track();
        return state.sent.map((s) => ({ ...s })).reverse();
    },

    /** 新增／修改監控 API 與其通知對象（同一交易） */
    save(d: ApiMonitorDraft, isNew: boolean, notifies: NotifyDraft[]) {
        ensureSeed();
        const errors = validateMonitor(d, isNew, state.monitors.map((m) => m.Api));
        const first = Object.values(errors)[0];
        if (first) throw new ApiMonitorRuleError(first);
        const nErr = validateNotifies(notifies);
        if (nErr) throw new ApiMonitorRuleError(nErr);
        const now = fmtDateTime(state.clock);
        const clean: ApiMonitorDraft = { ...d, Description: d.Description?.trim() || null, Route: d.Route?.trim() || null };
        if (isNew) {
            state.monitors.push(monitor({ ...clean }, state.clock));
            simOf(d.Api);
        } else {
            Object.assign(must(d.Api), clean, { UpdateDate: now });
        }
        const old = state.notifies.filter((n) => n.Api === d.Api);
        state.notifies = state.notifies.filter((n) => n.Api !== d.Api);
        for (const n of notifies) {
            const prev = old.find((o) => o.User_No === n.User_No);
            const same = prev && prev.FailThreshold === n.FailThreshold && prev.NotifyRecovery === n.NotifyRecovery && prev.Enabled === n.Enabled;
            state.notifies.push({ Api: d.Api, ...n, CreateDate: prev?.CreateDate ?? now, UpdateDate: prev && same ? prev.UpdateDate : now });
        }
        bump();
    },

    setEnabled(api: string, enabled: boolean) {
        const m = must(api);
        m.Enabled = enabled ? 'Y' : 'N';
        m.UpdateDate = fmtDateTime(state.clock);
        bump();
    },

    /** 刪除：通知對象 ON DELETE CASCADE；歷程 FK 無 CASCADE，有歷程的 API 不可刪除 */
    remove(api: string) {
        must(api);
        const n = state.logs.filter((l) => l.Api === api).length;
        if (n > 0) throw new ApiMonitorRuleError(`${api} 已有 ${n} 筆執行歷程（FK 參照），不可刪除；如不再監控請改為停用`);
        state.monitors = state.monitors.filter((m) => m.Api !== api);
        state.notifies = state.notifies.filter((x) => x.Api !== api);
        delete state.sims[api];
        bump();
    },

    /** 實體 LOG 檔是否仍存在（TaskDeleteLog 只保留 LOG_KEEP_DAYS 天） */
    logFileExists(l: SysApiMonitorLog): boolean {
        if (!l.LogFile) return false;
        const day = l.RequestTime.slice(0, 10);
        const keepFrom = new Date(state.clock - LOG_KEEP_DAYS * 1440 * 60_000);
        return day >= fmtDateTime(keepFrom).slice(0, 10);
    },

    /** 依歷程摘要產生假的實體 LOG 內容（實際系統由 clsApiBase 寫入 Request／Response 全文） */
    logFileContent(l: SysApiMonitorLog): string {
        const m = find(l.Api);
        const reqBody: Record<string, unknown> =
            m?.HttpMethod === 'GET' ? {} : { BatchNo: l.RequestTime.replace(/\D/g, '').slice(0, 12), Items: [{ EmpNo: 'E10021', Action: 'UPDATE' }, { EmpNo: 'E30008', Action: 'UPDATE' }] };
        const res = l.Status === 'SUCCESS' ? { ReturnNumber: l.ReturnNumber, ReturnMsg: '成功', Data: { Affected: 2 } } : { ReturnNumber: l.ReturnNumber, ReturnMsg: l.Message };
        const lines = [
            `[TraceId]   ${l.TraceId}`,
            `[Time]      ${l.RequestTime}`,
            `[Request]   ${m?.HttpMethod ?? ''} ${m?.Route ?? ''}${m?.HttpMethod === 'GET' ? '?id=WF-IT-20261218-0007' : ''}`,
            `[Client]    ${l.ClientIp} (${l.CallerId ?? '-'})`,
            `[Header]    Content-Type: application/json; X-Api-Key: ********`,
            `[PostData]  ${JSON.stringify(reqBody)}`,
            `[Result]    HTTP ${l.HttpStatus} ${JSON.stringify(res)}`,
            `[Duration]  ${l.DurationMs} ms`
        ];
        if (l.Status === 'FAIL' && l.HttpStatus === 500) {
            lines.push(`[Exception] ${l.Message}`, '   at SkyEyesWeb_TmrtEIP.Server.Application.Common.Infrastructure.Data.clsPostgreDB.QueryAsync[T](String sql, Object param)', `   at SkyEyesWeb_TmrtEIP.Server.Controllers.${l.Api}Controller.Post(JObject body)`);
        }
        return lines.join('\n');
    }
};

//#endregion

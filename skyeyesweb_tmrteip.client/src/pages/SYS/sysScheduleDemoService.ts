// 排程管理（SYS/Schedule）DEMO 假資料、觸發時間計算與模擬 BackgroundWorker。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「排程資料表」：
//   SYS_tbSchedule（工作）／SYS_tbScheduleTrigger（觸發程序，一對多）／SYS_ttScheduleLog（執行紀錄）。
// 資料表 CHECK 約束在 validateSchedule／validateTrigger 以前端程式模擬，違反時丟出 ScheduleRuleError。
// 載入時以內部模擬的 BackgroundWorker 產生 4 天的執行歷程（每分鐘輪詢一次，含一次部署重啟與一段郵件伺服器故障）；
// 頁面不提供快轉或模擬故障，時間固定在種子資料的「現在」。內部模擬的輪詢流程：
//   領取 NextRunTime 已到的觸發程序（樂觀更新）→ 依 MultipleInstancePolicy 搶鎖 → 執行 Handler → 回填紀錄與 LastRunResult；
//   失敗時依 RestartCount／RestartIntervalMinutes 重試（RETRY）；Worker 啟動時處理 STARTUP 觸發與錯過的排程（MISSED）；
//   ForceRun='Y' 不受 NextRunTime 限制，下一次輪詢即以 MANUAL 執行。
// Handler 的執行時間與成功率為假資料（固定亂數種子，每次重新整理結果相同）。
// 失敗通知（SYS_tbScheduleNotify）：一次執行的最終結果（重試用盡後）為 FAIL／TIMEOUT 時 ConsecutiveFailCount 加一、SUCCESS 歸零，
//   SKIPPED 與重試中的失敗不計；連續失敗次數剛好等於門檻時通知（規則見 sysFailNotifyDemo.ts）。
//   通知發送結果不存資料庫（只寫實體 LOG），DEMO 保留在記憶體供畫面查看。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { evaluateFailNotify, validateFailNotifies, type FailNotifyDecision, type FailNotifyKind, type FailNotifyRule } from '@/pages/SYS/sysFailNotifyDemo';
import { ref } from 'vue';

//#region 列舉（對應資料表 CHECK 約束）

export type YN = 'Y' | 'N';
export type TriggerType = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'STARTUP';
export type InstancePolicy = 'IGNORE_NEW' | 'PARALLEL';
export type RunResult = 'RUNNING' | 'SUCCESS' | 'FAIL' | 'TIMEOUT';
export type LogStatus = RunResult | 'SKIPPED';
export type LogTriggerType = 'SCHEDULE' | 'STARTUP' | 'MISSED' | 'MANUAL' | 'RETRY';
type Severity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast';

export const TRIGGER_TYPES: Record<TriggerType, { label: string; icon: string }> = {
    ONCE: { label: '一次', icon: 'pi pi-bolt' },
    DAILY: { label: '每天', icon: 'pi pi-sun' },
    WEEKLY: { label: '每週', icon: 'pi pi-calendar' },
    MONTHLY: { label: '每月', icon: 'pi pi-calendar-plus' },
    STARTUP: { label: '服務啟動時', icon: 'pi pi-power-off' }
};

export const INSTANCE_POLICIES: Record<InstancePolicy, { label: string; hint: string }> = {
    IGNORE_NEW: { label: '不要啟動新執行個體', hint: '已在執行時再次觸發，略過並記錄 SKIPPED（多台主機部署時以 LockedBy／LockedUntil 搶鎖）' },
    PARALLEL: { label: '平行執行新執行個體', hint: '不搶鎖，新的執行個體與前一次同時執行' }
};

export const RUN_RESULTS: Record<LogStatus, { label: string; severity: Severity; icon: string }> = {
    RUNNING: { label: '執行中', severity: 'info', icon: 'pi pi-spin pi-spinner' },
    SUCCESS: { label: '成功', severity: 'success', icon: 'pi pi-check-circle' },
    FAIL: { label: '失敗', severity: 'danger', icon: 'pi pi-times-circle' },
    TIMEOUT: { label: '逾時', severity: 'warn', icon: 'pi pi-clock' },
    SKIPPED: { label: '略過', severity: 'secondary', icon: 'pi pi-forward' }
};

/** 執行紀錄 EndTime 為 NULL、但 Worker 已無此執行個體（應用程式停止／重啟時中斷）時的顯示 */
export const ABORTED_RESULT = { label: '異常中斷', severity: 'contrast' as Severity, icon: 'pi pi-exclamation-triangle' };

export const LOG_TRIGGER_TYPES: Record<LogTriggerType, { label: string; severity: Severity }> = {
    SCHEDULE: { label: '排程', severity: 'secondary' },
    STARTUP: { label: '服務啟動', severity: 'info' },
    MISSED: { label: '補執行', severity: 'warn' },
    MANUAL: { label: '立即執行', severity: 'contrast' },
    RETRY: { label: '失敗重試', severity: 'danger' }
};

/** DaysOfWeek 位元遮罩：週日=1 … 週六=64（index 即 Date.getDay()） */
export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
export const ALL_MONTHS = 4095;

/** BackgroundWorker 輪詢週期（分鐘） */
export const POLL_MINUTES = 1;
/** ExecutionTimeLimitMinutes 為 NULL（不限制）時，鎖以心跳延長，逾此分鐘未更新視為異常中斷 */
export const HEARTBEAT_MINUTES = 5;

//#endregion

//#region 資料表型別

/** SYS_tbSchedule：排程工作 */
export interface SysSchedule {
    TaskName: string;
    Description: string | null;
    Enabled: YN;
    HandlerName: string;
    Parameters: string | null;
    MultipleInstancePolicy: InstancePolicy;
    ExecutionTimeLimitMinutes: number | null;
    RestartCount: number;
    RestartIntervalMinutes: number | null;
    RunMissed: YN;
    ForceRun: YN;
    LastRunTime: string | null;
    LastRunResult: RunResult | null;
    LastRunMessage: string | null;
    /** 連續失敗次數：最終結果 FAIL／TIMEOUT 加一、SUCCESS 歸零 */
    ConsecutiveFailCount: number;
    LockedBy: string | null;
    LockedUntil: string | null;
    CreateDate: string;
    UpdateDate: string;
}

/** SYS_tbScheduleTrigger：觸發程序，PK (TaskName, TriggerSeq) */
export interface SysScheduleTrigger {
    TaskName: string;
    TriggerSeq: number;
    Enabled: YN;
    TriggerType: TriggerType;
    StartBoundary: string;
    EndBoundary: string | null;
    RecurEvery: number;
    DaysOfWeek: number | null;
    MonthsOfYear: number | null;
    DaysOfMonth: string | null;
    RepeatIntervalMinutes: number | null;
    RepeatDurationMinutes: number | null;
    RandomDelayMinutes: number;
    NextRunTime: string | null;
    LastRunTime: string | null;
}

/** SYS_ttScheduleLog：執行紀錄 */
export interface SysScheduleLog {
    Id: number;
    TaskName: string;
    TriggerSeq: number | null;
    TriggerType: LogTriggerType;
    Attempt: number;
    HostName: string | null;
    StartTime: string;
    EndTime: string | null;
    Status: LogStatus;
    Message: string | null;
}

/** SYS_tbScheduleNotify：排程失敗通知對象，PK (TaskName, User_No) */
export interface SysScheduleNotify extends FailNotifyRule {
    TaskName: string;
    CreateDate: string;
    UpdateDate: string;
}

/** 通知發送結果（不存資料庫，只寫實體 LOG；DEMO 保留在記憶體） */
export interface ScheduleNotifySent extends FailNotifyDecision {
    Id: number;
    Time: string;
    TaskName: string;
    Kind: FailNotifyKind;
    /** 觸發當下的連續失敗次數（恢復通知為歸零前的次數） */
    FailCount: number;
}

/** 新增／修改工作時頁面送出的資料（執行狀態欄位由 Worker 維護，不可由畫面修改） */
export type ScheduleDraft = Pick<SysSchedule, 'TaskName' | 'Description' | 'Enabled' | 'HandlerName' | 'Parameters' | 'MultipleInstancePolicy' | 'ExecutionTimeLimitMinutes' | 'RestartCount' | 'RestartIntervalMinutes' | 'RunMissed'>;

/** 新增／修改觸發程序時頁面送出的資料（TriggerSeq 為 null 代表新增） */
export type TriggerDraft = Omit<SysScheduleTrigger, 'TaskName' | 'TriggerSeq' | 'NextRunTime' | 'LastRunTime'> & { TriggerSeq: number | null };

export class ScheduleRuleError extends Error {}

//#endregion

//#region Handler（BackgroundWorker 以反射呼叫的方法；DEMO 以假資料模擬執行時間與結果）

export interface HandlerInfo {
    name: string;
    label: string;
    defaultParameters: string | null;
    /** 模擬執行秒數範圍 */
    durationSec: [number, number];
    /** 模擬失敗機率 */
    failRate: number;
    failMessages: string[];
    successMessage: (rnd: () => number, params: Record<string, unknown>) => string;
}

function int(rnd: () => number, min: number, max: number): number {
    return min + Math.floor(rnd() * (max - min + 1));
}

export const HANDLERS: HandlerInfo[] = [
    {
        name: 'TaskDeleteLog',
        label: '清理過期操作日誌（SYS_ttLog、SYS_ttScheduleLog）',
        defaultParameters: '{ "KeepDays": 180 }',
        durationSec: [5, 40],
        failRate: 0,
        failMessages: [],
        successMessage: (r, p) => `已刪除 ${int(r, 0, 4000)} 筆超過 ${p.KeepDays ?? 180} 天的操作日誌`
    },
    {
        name: 'TaskWfTimeoutCheck',
        label: '電子簽核逾時檢查與催簽通知',
        defaultParameters: '{ "NotifyBeforeHours": 4 }',
        durationSec: [3, 20],
        failRate: 0.03,
        failMessages: ['Npgsql.NpgsqlException: Exception while reading from stream'],
        successMessage: (r) => `檢查 ${int(r, 20, 80)} 筆簽核中流程，逾時 ${int(r, 0, 3)} 筆、催簽通知 ${int(r, 0, 6)} 封`
    },
    {
        name: 'TaskCalReminder',
        label: '行事曆提醒寄送',
        defaultParameters: null,
        durationSec: [1, 8],
        failRate: 0.02,
        failMessages: ['System.Net.Mail.SmtpException: 無法連線到郵件伺服器'],
        successMessage: (r) => `寄出 ${int(r, 0, 12)} 封行事曆提醒`
    },
    {
        name: 'TaskSyncHrOrg',
        label: '人事組織資料同步（HR 系統 → SYS_tbOrg／SYS_tbUser）',
        defaultParameters: '{ "Source": "HR", "FullSync": false }',
        durationSec: [60, 420],
        failRate: 0.25,
        failMessages: ['System.Net.Http.HttpRequestException: 連線 HR 系統逾時（100 秒）', 'HR 系統回傳 503 Service Unavailable'],
        successMessage: (r) => `同步組織 ${int(r, 0, 5)} 筆異動、人員 ${int(r, 0, 30)} 筆異動`
    },
    {
        name: 'TaskKmExpireNotice',
        label: '知識上架到期通知',
        defaultParameters: '{ "NoticeDays": 14 }',
        durationSec: [5, 30],
        failRate: 0,
        failMessages: [],
        successMessage: (r, p) => `${p.NoticeDays ?? 14} 天內到期知識 ${int(r, 0, 9)} 筆，已通知負責人`
    },
    {
        name: 'TaskDocIndexRebuild',
        label: '文件全文索引重建',
        defaultParameters: '{ "Incremental": true }',
        durationSec: [40 * 60, 150 * 60],
        failRate: 0.05,
        failMessages: ['System.IO.IOException: 索引檔被其他程序鎖定'],
        successMessage: (r) => `已重建 ${int(r, 100, 2500)} 份文件索引`
    },
    {
        name: 'TaskRptMonthlyClose',
        label: '書表季末月結',
        defaultParameters: '{ "ReportType": "HR" }',
        durationSec: [10 * 60, 30 * 60],
        failRate: 0.1,
        failMessages: ['RPT_tt001_HR 尚有未簽核書表，無法月結'],
        successMessage: () => '月結完成'
    },
    {
        name: 'TaskDataMigration',
        label: '舊系統資料轉換（一次性）',
        defaultParameters: '{ "Batch": 1000 }',
        durationSec: [30 * 60, 60 * 60],
        failRate: 0,
        failMessages: [],
        successMessage: (r) => `已轉換 ${int(r, 10000, 50000)} 筆資料`
    }
];

export function handlerOf(name: string): HandlerInfo | undefined {
    return HANDLERS.find((h) => h.name === name);
}

//#endregion

//#region 日期工具（資料庫 timestamp 以 'YYYY-MM-DD HH:mm[:ss]' 字串表示）

const MIN = 60_000;

function pad(n: number, len = 2): string {
    return String(n).padStart(len, '0');
}

export function fmtDateTime(d: Date | number): string {
    const x = typeof d === 'number' ? new Date(d) : d;
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())} ${pad(x.getHours())}:${pad(x.getMinutes())}`;
}

export function fmtSeconds(d: Date | number): string {
    const x = typeof d === 'number' ? new Date(d) : d;
    return `${fmtDateTime(x)}:${pad(x.getSeconds())}`;
}

export function parseDateTime(s: string | null | undefined): Date | null {
    if (!s) return null;
    const [date = '', time = '00:00'] = s.split(' ');
    const [y, m, d] = date.split('-').map(Number);
    const [h = 0, mi = 0, se = 0] = time.split(':').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d, h, mi, se);
}

function ms(s: string): number {
    return parseDateTime(s)?.getTime() ?? NaN;
}

/** 執行時間長度顯示，如 1 分 23 秒 */
export function fmtDuration(startStr: string, endStr: string | null, nowMs: number): string {
    const sec = Math.max(0, Math.round(((endStr ? ms(endStr) : nowMs) - ms(startStr)) / 1000));
    if (sec < 60) return `${sec} 秒`;
    const m = Math.floor(sec / 60);
    if (m < 60) return `${m} 分 ${sec % 60} 秒`;
    return `${Math.floor(m / 60)} 時 ${m % 60} 分`;
}

/** 分鐘數顯示，如 90 → 1 小時 30 分 */
export function fmtMinutes(min: number): string {
    if (min % 1440 === 0) return `${min / 1440} 天`;
    if (min % 60 === 0) return `${min / 60} 小時`;
    if (min > 60) return `${Math.floor(min / 60)} 小時 ${min % 60} 分`;
    return `${min} 分鐘`;
}

//#endregion

//#region 觸發時間計算

/** 解析 DaysOfMonth：'1,15,L' → { days: [1, 15], last: true } */
export function parseDaysOfMonth(s: string | null): { days: number[]; last: boolean } {
    const parts = (s ?? '')
        .split(',')
        .map((x) => x.trim().toUpperCase())
        .filter(Boolean);
    return { days: parts.filter((x) => x !== 'L').map(Number), last: parts.includes('L') };
}

function sameDayAt(day: Date, timeOf: Date): number {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), timeOf.getHours(), timeOf.getMinutes(), 0).getTime();
}

function dayDiff(a: Date, b: Date): number {
    // 以日期（不含時間）計算天數差，避開日光節約時間誤差
    return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86_400_000);
}

/** 該日是否為觸發日（ONCE／DAILY／WEEKLY／MONTHLY 的「基準觸發」） */
function isTriggerDay(t: Pick<SysScheduleTrigger, 'TriggerType' | 'RecurEvery' | 'DaysOfWeek' | 'MonthsOfYear' | 'DaysOfMonth'>, day: Date, start: Date): boolean {
    const diff = dayDiff(day, start);
    if (diff < 0) return false;
    switch (t.TriggerType) {
        case 'ONCE':
            return diff === 0;
        case 'DAILY':
            return diff % Math.max(1, t.RecurEvery) === 0;
        case 'WEEKLY': {
            // 週次以 StartBoundary 所在的那一週（週日起算）為第 0 週
            const weekIdx = Math.floor((diff + start.getDay()) / 7);
            return weekIdx % Math.max(1, t.RecurEvery) === 0 && ((t.DaysOfWeek ?? 0) & (1 << day.getDay())) !== 0;
        }
        case 'MONTHLY': {
            if (((t.MonthsOfYear ?? 0) & (1 << day.getMonth())) === 0) return false;
            const { days, last } = parseDaysOfMonth(t.DaysOfMonth);
            const lastDay = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
            return days.includes(day.getDate()) || (last && day.getDate() === lastDay);
        }
        default:
            return false;
    }
}

type TriggerRule = Pick<SysScheduleTrigger, 'TriggerType' | 'StartBoundary' | 'EndBoundary' | 'RecurEvery' | 'DaysOfWeek' | 'MonthsOfYear' | 'DaysOfMonth' | 'RepeatIntervalMinutes' | 'RepeatDurationMinutes'>;

/**
 * 計算觸發程序在 afterMs 之後（不含）的下一次執行時間；已無下次（ONCE 已過、超過 EndBoundary、STARTUP）回傳 null。
 * 每個「基準觸發」時間點 b（觸發日 + StartBoundary 的時分）之後，若有 RepeatIntervalMinutes，
 * 再於 b + k×間隔 執行，直到 RepeatDurationMinutes（NULL＝無限期，直到 EndBoundary）。
 */
export function computeNextRun(t: TriggerRule, afterMs: number): number | null {
    if (t.TriggerType === 'STARTUP') return null;
    const start = parseDateTime(t.StartBoundary);
    if (!start) return null;
    const end = t.EndBoundary ? ms(t.EndBoundary) : Infinity;
    const interval = t.RepeatIntervalMinutes ? t.RepeatIntervalMinutes * MIN : 0;
    const infinite = interval > 0 && !t.RepeatDurationMinutes;
    const duration = interval ? (t.RepeatDurationMinutes ?? 0) * MIN : 0;

    let best: number | null = null;
    const consider = (x: number) => {
        if (x > afterMs && x >= start.getTime() && x <= end && (best === null || x < best)) best = x;
    };
    /** 從基準 b 開始的重複序列中，第一個 > afterMs 的時間 */
    const fromBase = (b: number) => {
        if (b > afterMs || !interval) return consider(b);
        const k = Math.floor((afterMs - b) / interval) + 1;
        const x = b + k * interval;
        if (infinite || x - b < duration) consider(x);
    };

    // 往回看：有限重複看持續時間涵蓋的天數；無限重複只需最近一次基準觸發（之後的基準由往前看處理）
    const after = new Date(Math.max(afterMs, start.getTime() - 1));
    const lookbackDays = infinite ? 400 : Math.ceil(duration / 86_400_000) + 1;
    const day = new Date(after.getFullYear(), after.getMonth(), after.getDate());
    let lastBaseBefore: number | null = null;
    for (let i = lookbackDays; i >= 1; i--) {
        const d = new Date(day.getFullYear(), day.getMonth(), day.getDate() - i);
        if (!isTriggerDay(t, d, start)) continue;
        const b = sameDayAt(d, start);
        if (infinite) lastBaseBefore = b;
        else fromBase(b);
    }
    // 往前看（最多 5 年），找到第一個基準觸發即可停止
    for (let i = 0; i <= 366 * 5; i++) {
        const d = new Date(day.getFullYear(), day.getMonth(), day.getDate() + i);
        if (d.getTime() > end) break;
        if (!isTriggerDay(t, d, start)) continue;
        const b = sameDayAt(d, start);
        if (b <= afterMs) {
            if (infinite) lastBaseBefore = b;
            else fromBase(b);
            continue;
        }
        consider(b);
        break;
    }
    if (lastBaseBefore !== null) fromBase(lastBaseBefore);
    return best;
}

/** 預覽接下來 n 次執行時間 */
export function previewRuns(t: TriggerRule, fromMs: number, n = 5): number[] {
    const list: number[] = [];
    let cur = fromMs;
    for (let i = 0; i < n; i++) {
        const next = computeNextRun(t, cur);
        if (next === null) break;
        list.push(next);
        cur = next;
    }
    return list;
}

/** 觸發程序的文字說明（仿 Windows 工作排程器「詳細資料」欄） */
export function describeTrigger(t: TriggerRule): string {
    const start = parseDateTime(t.StartBoundary);
    const hm = start ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : '';
    const date = t.StartBoundary.slice(0, 10).replaceAll('-', '/');
    let s = '';
    switch (t.TriggerType) {
        case 'ONCE':
            s = `於 ${date} ${hm} 執行一次`;
            break;
        case 'DAILY':
            s = `${t.RecurEvery > 1 ? `每 ${t.RecurEvery} 天` : '每天'} ${hm}`;
            break;
        case 'WEEKLY': {
            const days = WEEKDAYS.filter((_, i) => ((t.DaysOfWeek ?? 0) & (1 << i)) !== 0).map((x) => `週${x}`);
            s = `${t.RecurEvery > 1 ? `每 ${t.RecurEvery} 週的` : '每週'} ${days.join('、')} ${hm}`;
            break;
        }
        case 'MONTHLY': {
            const months = t.MonthsOfYear === ALL_MONTHS ? '每月' : Array.from({ length: 12 }, (_, i) => i).filter((i) => ((t.MonthsOfYear ?? 0) & (1 << i)) !== 0).map((i) => `${i + 1}月`).join('、');
            const { days, last } = parseDaysOfMonth(t.DaysOfMonth);
            const dayText = [...days.map((d) => `${d} 日`), ...(last ? ['最後一天'] : [])].join('、');
            s = `${months}的 ${dayText} ${hm}`;
            break;
        }
        case 'STARTUP':
            return 'BackgroundWorker 服務啟動時';
    }
    if (t.TriggerType !== 'ONCE') s += `，自 ${date} 起`;
    if (t.RepeatIntervalMinutes) s += `；之後每 ${fmtMinutes(t.RepeatIntervalMinutes)}重複，${t.RepeatDurationMinutes ? `持續 ${fmtMinutes(t.RepeatDurationMinutes)}` : '無限期'}`;
    return s;
}

//#endregion

//#region 驗證（對應資料表 CHECK 約束與應用層規則）

/** 工作設定驗證，回傳 { 欄位: 訊息 } */
export function validateSchedule(d: ScheduleDraft, isNew: boolean, existing: string[]): Record<string, string> {
    const e: Record<string, string> = {};
    if (!d.TaskName) e.TaskName = '請輸入工作名稱';
    else if (!/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(d.TaskName)) e.TaskName = '以英文字母開頭，只能使用英數字與底線，最多 50 字';
    else if (isNew && existing.includes(d.TaskName)) e.TaskName = '工作名稱已存在（PK）';
    if ((d.Description ?? '').length > 200) e.Description = '工作說明最多 200 字';
    if (!d.HandlerName) e.HandlerName = '請輸入動作（Handler 方法名稱）';
    else if (!/^[A-Za-z_][A-Za-z0-9_]{0,99}$/.test(d.HandlerName)) e.HandlerName = '須為方法名稱：英文字母或底線開頭，只能使用英數字與底線，最多 100 字';
    // 實際系統由後端以反射確認方法存在；DEMO 以已知 Handler 清單模擬
    else if (!handlerOf(d.HandlerName)) e.HandlerName = `找不到 Handler「${d.HandlerName}」，BackgroundWorker 沒有此方法`;
    if (d.Parameters) {
        try {
            const v: unknown = JSON.parse(d.Parameters);
            if (typeof v !== 'object' || v === null || Array.isArray(v)) e.Parameters = '參數須為 JSON 物件，例如 { "KeepDays": 180 }';
        } catch {
            e.Parameters = '參數不是合法的 JSON';
        }
    }
    if (d.ExecutionTimeLimitMinutes !== null && !(d.ExecutionTimeLimitMinutes > 0)) e.ExecutionTimeLimitMinutes = '執行逾時須大於 0，或選擇不限制';
    if (d.RestartCount < 0) e.RestartCount = '重試次數不可小於 0';
    if (d.RestartCount > 0 && !(d.RestartIntervalMinutes && d.RestartIntervalMinutes > 0)) e.RestartIntervalMinutes = '設定重試次數時，重試間隔必填且須大於 0';
    return e;
}

/** 觸發程序驗證，回傳 { 欄位: 訊息 } */
export function validateTrigger(t: TriggerDraft): Record<string, string> {
    const e: Record<string, string> = {};
    if (t.TriggerType !== 'STARTUP') {
        if (!parseDateTime(t.StartBoundary)) e.StartBoundary = '請選擇開始時間';
        if (t.EndBoundary && t.StartBoundary && t.EndBoundary < t.StartBoundary) e.EndBoundary = '到期時間不可早於開始時間';
    }
    if ((t.TriggerType === 'DAILY' || t.TriggerType === 'WEEKLY') && !(t.RecurEvery >= 1)) e.RecurEvery = '間隔須大於 0';
    if (t.TriggerType === 'WEEKLY' && !(t.DaysOfWeek && t.DaysOfWeek >= 1 && t.DaysOfWeek <= 127)) e.DaysOfWeek = '請至少選擇一個星期';
    if (t.TriggerType === 'MONTHLY') {
        if (!(t.MonthsOfYear && t.MonthsOfYear >= 1 && t.MonthsOfYear <= ALL_MONTHS)) e.MonthsOfYear = '請至少選擇一個月份';
        const { days, last } = parseDaysOfMonth(t.DaysOfMonth);
        if (!days.length && !last) e.DaysOfMonth = '請至少選擇一個日期';
        else if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 31)) e.DaysOfMonth = '日期須為 1～31 或 L';
    }
    if (t.TriggerType !== 'STARTUP' && t.RepeatIntervalMinutes !== null) {
        if (!(t.RepeatIntervalMinutes > 0)) e.Repeat = '重複間隔須大於 0';
        else if (t.RepeatDurationMinutes !== null && t.RepeatDurationMinutes <= t.RepeatIntervalMinutes) e.Repeat = '持續時間須大於重複間隔';
    }
    if (t.RandomDelayMinutes < 0) e.RandomDelayMinutes = '隨機延遲不可小於 0';
    return e;
}

/** 依觸發類型清空不適用的欄位（存檔前正規化，對應 CHECK 規則） */
function normalizeTrigger(t: TriggerDraft): TriggerDraft {
    const n = { ...t };
    if (n.TriggerType !== 'DAILY' && n.TriggerType !== 'WEEKLY') n.RecurEvery = 1;
    if (n.TriggerType !== 'WEEKLY') n.DaysOfWeek = null;
    if (n.TriggerType !== 'MONTHLY') {
        n.MonthsOfYear = null;
        n.DaysOfMonth = null;
    } else {
        const { days, last } = parseDaysOfMonth(n.DaysOfMonth);
        n.DaysOfMonth = [...[...new Set(days)].sort((a, b) => a - b).map(String), ...(last ? ['L'] : [])].join(',');
    }
    if (n.TriggerType === 'ONCE') n.EndBoundary = null;
    if (n.TriggerType === 'STARTUP') {
        // StartBoundary 為 NOT NULL；STARTUP 只作為生效起始時間
        if (!parseDateTime(n.StartBoundary)) n.StartBoundary = nowStr();
        n.RepeatIntervalMinutes = null;
    }
    if (!n.RepeatIntervalMinutes) n.RepeatDurationMinutes = null;
    return n;
}

//#endregion

//#region 狀態（模擬後端資料庫與 BackgroundWorker）

/** 執行中的 Handler（只存在 Worker 記憶體，應用程式停止即消失） */
interface ActiveRun {
    logId: number;
    taskName: string;
    attempt: number;
    startMs: number;
    endMs: number;
    /** 逾時時間點（ExecutionTimeLimitMinutes）；null＝不限制 */
    timeoutMs: number | null;
    outcome: 'SUCCESS' | 'FAIL';
    message: string;
}

/** 已排定、尚未開始的執行（隨機延遲、失敗重試） */
interface PendingStart {
    taskName: string;
    triggerSeq: number | null;
    type: LogTriggerType;
    attempt: number;
    atMs: number;
}

interface ScheduleState {
    clock: number;
    workerRunning: boolean;
    hostName: string;
    schedules: SysSchedule[];
    triggers: SysScheduleTrigger[];
    logs: SysScheduleLog[];
    notifies: SysScheduleNotify[];
    sent: ScheduleNotifySent[];
    /** DEMO：模擬故障中的工作（每次執行都失敗） */
    outage: string[];
    active: ActiveRun[];
    pending: PendingStart[];
    rngSeed: number;
}

/** 固定種子亂數（mulberry32），讓 DEMO 每次重新整理的歷程相同 */
function rnd(): number {
    let t = (state.rngSeed = (state.rngSeed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const state: ScheduleState = {
    clock: 0,
    workerRunning: false,
    hostName: 'EIP-WEB01#4120',
    schedules: [],
    triggers: [],
    logs: [],
    notifies: [],
    sent: [],
    outage: [],
    active: [],
    pending: [],
    rngSeed: 20261216
};

/** 狀態以一般物件存放（模擬時一次推進上千次輪詢，避免逐一觸發響應式）；每次異動後遞增版本號通知畫面 */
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

function findSchedule(name: string): SysSchedule | undefined {
    return state.schedules.find((s) => s.TaskName === name);
}

function mustSchedule(name: string): SysSchedule {
    const s = findSchedule(name);
    if (!s) throw new ScheduleRuleError(`找不到工作 ${name}`);
    return s;
}

function nowStr(): string {
    return fmtDateTime(state.clock);
}

function addLog(l: Omit<SysScheduleLog, 'Id'>): SysScheduleLog {
    const row: SysScheduleLog = { Id: (state.logs.at(-1)?.Id ?? 0) + 1, ...l };
    state.logs.push(row);
    return row;
}

//#endregion

//#region BackgroundWorker 模擬

/** 開始一次執行：IGNORE_NEW 先搶鎖（失敗記錄 SKIPPED），再寫入 RUNNING 紀錄並更新 LastRun* */
function startRun(p: PendingStart, atMs: number) {
    const s = findSchedule(p.taskName);
    if (!s) return;
    const at = atMs + int(rnd, 1, 9) * 1000; // 輪詢到實際開始的秒數差
    if (s.MultipleInstancePolicy === 'IGNORE_NEW') {
        // UPDATE SYS_tbSchedule SET LockedBy=@host, LockedUntil=@until ... WHERE TaskName=@name AND (LockedUntil IS NULL OR LockedUntil < now())
        const lockedUntil = s.LockedUntil ? ms(s.LockedUntil) : null;
        if (lockedUntil !== null && lockedUntil >= atMs) {
            addLog({ TaskName: s.TaskName, TriggerSeq: p.triggerSeq, TriggerType: p.type, Attempt: p.attempt, HostName: state.hostName, StartTime: fmtSeconds(at), EndTime: fmtSeconds(at), Status: 'SKIPPED', Message: `工作已在執行中（LockedBy=${s.LockedBy}，至 ${s.LockedUntil}），依 IGNORE_NEW 略過` });
            return;
        }
        s.LockedBy = state.hostName;
        s.LockedUntil = fmtDateTime(atMs + (s.ExecutionTimeLimitMinutes ?? HEARTBEAT_MINUTES) * MIN);
    }
    const h = handlerOf(s.HandlerName);
    let params: Record<string, unknown> = {};
    try {
        params = s.Parameters ? (JSON.parse(s.Parameters) as Record<string, unknown>) : {};
    } catch {
        params = {};
    }
    const [dMin, dMax] = h?.durationSec ?? [1, 5];
    const outage = state.outage.includes(s.TaskName);
    const fail = !h || outage || rnd() < h.failRate;
    const message = !h ? `System.MissingMethodException: 找不到 Handler「${s.HandlerName}」` : outage ? 'System.Net.Sockets.SocketException (10061): 無法連線，因為目標電腦拒絕連線。（模擬故障）' : fail ? (h.failMessages[int(rnd, 0, h.failMessages.length - 1)] ?? '執行失敗') : h.successMessage(rnd, params);
    const log = addLog({ TaskName: s.TaskName, TriggerSeq: p.triggerSeq, TriggerType: p.type, Attempt: p.attempt, HostName: state.hostName, StartTime: fmtSeconds(at), EndTime: null, Status: 'RUNNING', Message: null });
    s.LastRunTime = fmtDateTime(at);
    s.LastRunResult = 'RUNNING';
    s.LastRunMessage = null;
    state.active.push({
        logId: log.Id,
        taskName: s.TaskName,
        attempt: p.attempt,
        startMs: at,
        endMs: at + (h ? int(rnd, dMin, dMax) : 1) * 1000,
        timeoutMs: s.ExecutionTimeLimitMinutes ? at + s.ExecutionTimeLimitMinutes * MIN : null,
        outcome: fail ? 'FAIL' : 'SUCCESS',
        message
    });
}

/** 結束一次執行：回填紀錄、LastRunResult，清除鎖；失敗時排定重試 */
function finishRun(r: ActiveRun, endMs: number, status: RunResult, message: string) {
    const log = state.logs.find((l) => l.Id === r.logId);
    if (log) {
        log.EndTime = fmtSeconds(endMs);
        log.Status = status;
        log.Message = message;
    }
    state.active = state.active.filter((a) => a !== r);
    const s = findSchedule(r.taskName);
    if (!s) return;
    // 平行執行時，以最後結束的那一次為準；仍有其他執行個體時維持 RUNNING
    const stillRunning = state.active.some((a) => a.taskName === r.taskName);
    s.LastRunResult = stillRunning ? 'RUNNING' : status;
    s.LastRunMessage = message;
    if (s.MultipleInstancePolicy === 'IGNORE_NEW' && s.LockedBy === state.hostName && !stillRunning) {
        s.LockedBy = null;
        s.LockedUntil = null;
    }
    if (status === 'FAIL' && r.attempt <= s.RestartCount && s.RestartIntervalMinutes) {
        // 重試中的失敗不計入連續失敗次數，以重試用盡後的最終結果為準
        state.pending.push({ taskName: s.TaskName, triggerSeq: null, type: 'RETRY', attempt: r.attempt + 1, atMs: endMs + s.RestartIntervalMinutes * MIN });
        return;
    }
    const time = fmtSeconds(endMs);
    if (status === 'SUCCESS') {
        const prev = s.ConsecutiveFailCount;
        s.ConsecutiveFailCount = 0;
        if (prev > 0) notifyAll(s.TaskName, 'RECOVERY', prev, time);
    } else {
        s.ConsecutiveFailCount++;
        notifyAll(s.TaskName, 'FAIL', s.ConsecutiveFailCount, time);
    }
}

/** 依 SYS_tbScheduleNotify 發送失敗／恢復通知（通知失敗不影響排程結果） */
function notifyAll(taskName: string, kind: FailNotifyKind, count: number, time: string) {
    for (const d of evaluateFailNotify(state.notifies.filter((n) => n.TaskName === taskName), kind, count)) {
        state.sent.push({ Id: (state.sent.at(-1)?.Id ?? 0) + 1, Time: time, TaskName: taskName, Kind: kind, FailCount: count, ...d });
    }
}

/** 領取觸發程序：樂觀更新 NextRunTime 為下一次、LastRunTime 為現在，並依 RandomDelayMinutes 排定開始時間 */
function claimTrigger(t: SysScheduleTrigger, atMs: number, type: LogTriggerType) {
    t.LastRunTime = fmtDateTime(atMs);
    t.NextRunTime = t.TriggerType === 'STARTUP' ? null : nullableFmt(computeNextRun(t, atMs));
    const delay = t.RandomDelayMinutes > 0 ? int(rnd, 0, t.RandomDelayMinutes) * MIN : 0;
    state.pending.push({ taskName: t.TaskName, triggerSeq: t.TriggerSeq, type, attempt: 1, atMs: atMs + delay });
}

function nullableFmt(x: number | null): string | null {
    return x === null ? null : fmtDateTime(x);
}

/** 一個輪詢週期 */
function poll(atMs: number) {
    // 1. 執行中的 Handler：完成或逾時
    // finishRun 以 filter 產生新陣列，迭代原陣列安全
    for (const r of state.active) {
        if (r.timeoutMs !== null && r.timeoutMs <= atMs && r.timeoutMs < r.endMs) {
            const s = findSchedule(r.taskName);
            finishRun(r, r.timeoutMs, 'TIMEOUT', `執行超過 ${s?.ExecutionTimeLimitMinutes ?? '?'} 分鐘（ExecutionTimeLimitMinutes），已放棄`);
        } else if (r.endMs <= atMs) {
            finishRun(r, r.endMs, r.outcome, r.message);
        }
    }
    // 不限制執行時間的工作以心跳延長鎖
    for (const s of state.schedules) {
        if (s.ExecutionTimeLimitMinutes === null && s.LockedBy === state.hostName && state.active.some((a) => a.taskName === s.TaskName)) {
            s.LockedUntil = fmtDateTime(atMs + HEARTBEAT_MINUTES * MIN);
        }
    }
    // 2. 立即執行（ForceRun='Y'）：不受 NextRunTime 限制，領取後重設為 N
    for (const s of state.schedules) {
        if (s.ForceRun === 'Y') {
            s.ForceRun = 'N';
            state.pending.push({ taskName: s.TaskName, triggerSeq: null, type: 'MANUAL', attempt: 1, atMs });
        }
    }
    // 3. 到期的觸發程序（工作與觸發程序皆啟用、NextRunTime <= now）
    for (const t of state.triggers) {
        if (t.Enabled !== 'Y' || !t.NextRunTime || ms(t.NextRunTime) > atMs) continue;
        if (findSchedule(t.TaskName)?.Enabled !== 'Y') continue;
        claimTrigger(t, atMs, 'SCHEDULE');
    }
    // 4. 已到開始時間的排定執行（隨機延遲、重試、立即執行）
    const due = state.pending.filter((p) => p.atMs <= atMs).sort((a, b) => a.atMs - b.atMs);
    state.pending = state.pending.filter((p) => p.atMs > atMs);
    for (const p of due) {
        // 重試與排程觸發在停用工作後不再執行；立即執行不受 Enabled 限制
        if (p.type !== 'MANUAL' && findSchedule(p.taskName)?.Enabled !== 'Y') continue;
        startRun(p, atMs);
    }
}

/** Worker 啟動：STARTUP 觸發程序執行一次；錯過的排程依 RunMissed 補執行一次（不逐次補跑），並重算 NextRunTime */
function workerStartup(atMs: number) {
    state.workerRunning = true;
    for (const t of state.triggers) {
        const s = findSchedule(t.TaskName);
        if (t.Enabled !== 'Y' || s?.Enabled !== 'Y') continue;
        if (t.TriggerType === 'STARTUP') {
            if (ms(t.StartBoundary) <= atMs && (!t.EndBoundary || ms(t.EndBoundary) >= atMs)) claimTrigger(t, atMs, 'STARTUP');
        } else if (t.NextRunTime && ms(t.NextRunTime) < atMs) {
            if (s.RunMissed === 'Y') claimTrigger(t, atMs, 'MISSED');
            else t.NextRunTime = nullableFmt(computeNextRun(t, atMs));
        }
    }
    poll(atMs);
}

/** Worker 隨應用程式停止（部署、IIS 回收、伺服器重開）：執行中的 Handler 被中斷（紀錄 EndTime 維持 NULL、鎖留到 LockedUntil 逾時才可被接手），排定的重試／延遲一併遺失 */
function workerShutdown() {
    state.workerRunning = false;
    state.active = [];
    state.pending = [];
}

/** 推進模擬時鐘；Worker 執行中時每分鐘輪詢一次 */
function advance(minutes: number) {
    const target = state.clock + minutes * MIN;
    if (!state.workerRunning) {
        state.clock = target;
        return;
    }
    while (state.clock + POLL_MINUTES * MIN <= target) {
        state.clock += POLL_MINUTES * MIN;
        poll(state.clock);
    }
    state.clock = target;
}

//#endregion

//#region 假資料

function trig(p: Partial<SysScheduleTrigger> & Pick<SysScheduleTrigger, 'TaskName' | 'TriggerSeq' | 'TriggerType' | 'StartBoundary'>): SysScheduleTrigger {
    return { Enabled: 'Y', EndBoundary: null, RecurEvery: 1, DaysOfWeek: null, MonthsOfYear: null, DaysOfMonth: null, RepeatIntervalMinutes: null, RepeatDurationMinutes: null, RandomDelayMinutes: 0, NextRunTime: null, LastRunTime: null, ...p };
}

function sched(p: Partial<SysSchedule> & Pick<SysSchedule, 'TaskName' | 'Description' | 'HandlerName'>): SysSchedule {
    const h = handlerOf(p.HandlerName);
    return {
        Enabled: 'Y',
        Parameters: h?.defaultParameters ?? null,
        MultipleInstancePolicy: 'IGNORE_NEW',
        ExecutionTimeLimitMinutes: 4320,
        RestartCount: 0,
        RestartIntervalMinutes: null,
        RunMissed: 'Y',
        ForceRun: 'N',
        LastRunTime: null,
        LastRunResult: null,
        LastRunMessage: null,
        ConsecutiveFailCount: 0,
        LockedBy: null,
        LockedUntil: null,
        CreateDate: '2026-11-02 10:00',
        UpdateDate: '2026-11-02 10:00',
        ...p
    };
}

/** 建立工作與觸發程序後，從 4 天前啟動 Worker 模擬到現在，產生執行紀錄與 NextRunTime */
function seed() {
    const now = new Date();
    now.setSeconds(0, 0);
    const nowMs = now.getTime();
    const begin = nowMs - 4 * 1440 * MIN;
    state.clock = begin;
    const d = (offsetDays: number, hm: string) => {
        const x = new Date(nowMs + offsetDays * 1440 * MIN);
        return `${fmtDateTime(x).slice(0, 10)} ${hm}`;
    };

    state.schedules = [
        sched({ TaskName: 'TaskDeleteLog', Description: '清理過期 log 檔（由 BackGroundSettings.json 遷移）', HandlerName: 'TaskDeleteLog', ExecutionTimeLimitMinutes: 60 }),
        sched({ TaskName: 'WfTimeoutCheck', Description: '簽核逾時檢查：上班時間每小時檢查一次並催簽', HandlerName: 'TaskWfTimeoutCheck', ExecutionTimeLimitMinutes: 30 }),
        sched({ TaskName: 'CalReminder', Description: '行事曆事件提醒寄送（每 10 分鐘）', HandlerName: 'TaskCalReminder', ExecutionTimeLimitMinutes: 10, RunMissed: 'N', RestartCount: 1, RestartIntervalMinutes: 2 }),
        sched({ TaskName: 'SyncHrOrg', Description: '人事組織同步：平日凌晨，以及服務啟動時', HandlerName: 'TaskSyncHrOrg', ExecutionTimeLimitMinutes: 60, RestartCount: 3, RestartIntervalMinutes: 10 }),
        sched({ TaskName: 'KmExpireNotice', Description: '知識上架到期通知（每月 1、15 日與月底）', HandlerName: 'TaskKmExpireNotice', ExecutionTimeLimitMinutes: 30 }),
        sched({ TaskName: 'DocIndexRebuild', Description: '文件全文索引重建：每小時一次，執行時間可能超過間隔（示範略過與逾時）', HandlerName: 'TaskDocIndexRebuild', ExecutionTimeLimitMinutes: 120, RunMissed: 'N' }),
        sched({ TaskName: 'RptQuarterClose', Description: '書表季末月結（1、4、7、10 月最後一天；暫停中）', HandlerName: 'TaskRptMonthlyClose', Enabled: 'N', ExecutionTimeLimitMinutes: 180, RestartCount: 2, RestartIntervalMinutes: 30 }),
        sched({ TaskName: 'DataMigration', Description: '舊系統資料轉換（一次性，已完成）', HandlerName: 'TaskDataMigration', ExecutionTimeLimitMinutes: null, RunMissed: 'N' })
    ];
    state.triggers = [
        trig({ TaskName: 'TaskDeleteLog', TriggerSeq: 1, TriggerType: 'DAILY', StartBoundary: '2026-01-01 00:15', EndBoundary: '2050-10-01 18:00' }),
        trig({ TaskName: 'WfTimeoutCheck', TriggerSeq: 1, TriggerType: 'WEEKLY', StartBoundary: '2026-11-02 08:00', DaysOfWeek: 2 + 4 + 8 + 16 + 32, RepeatIntervalMinutes: 60, RepeatDurationMinutes: 600 }),
        trig({ TaskName: 'CalReminder', TriggerSeq: 1, TriggerType: 'DAILY', StartBoundary: '2026-11-02 00:00', RepeatIntervalMinutes: 10 }),
        trig({ TaskName: 'SyncHrOrg', TriggerSeq: 1, TriggerType: 'WEEKLY', StartBoundary: '2026-11-02 02:00', DaysOfWeek: 2 + 4 + 8 + 16 + 32, RandomDelayMinutes: 15 }),
        trig({ TaskName: 'SyncHrOrg', TriggerSeq: 2, TriggerType: 'STARTUP', StartBoundary: '2026-11-02 00:00', RandomDelayMinutes: 2 }),
        trig({ TaskName: 'KmExpireNotice', TriggerSeq: 1, TriggerType: 'MONTHLY', StartBoundary: '2026-11-01 09:00', MonthsOfYear: ALL_MONTHS, DaysOfMonth: '1,15,L' }),
        trig({ TaskName: 'DocIndexRebuild', TriggerSeq: 1, TriggerType: 'DAILY', StartBoundary: '2026-11-02 00:30', RepeatIntervalMinutes: 60 }),
        trig({ TaskName: 'RptQuarterClose', TriggerSeq: 1, TriggerType: 'MONTHLY', StartBoundary: '2026-11-02 23:30', MonthsOfYear: 1 + 8 + 64 + 512, DaysOfMonth: 'L' }),
        trig({ TaskName: 'DataMigration', TriggerSeq: 1, TriggerType: 'ONCE', StartBoundary: d(-3, '22:00') })
    ];
    for (const t of state.triggers) t.NextRunTime = nullableFmt(computeNextRun(t, begin - 1));
    const nt = (TaskName: string, User_No: string, FailThreshold: number, NotifyRecovery: 'Y' | 'N'): SysScheduleNotify => ({ TaskName, User_No, FailThreshold, NotifyRecovery, Enabled: 'Y', CreateDate: '2026-11-02 10:00', UpdateDate: '2026-11-02 10:00' });
    state.notifies = [
        nt('TaskDeleteLog', 'E10021', 1, 'Y'),
        nt('CalReminder', 'E10021', 3, 'Y'),
        nt('CalReminder', 'E10035', 6, 'N'),
        nt('SyncHrOrg', 'E10021', 1, 'Y'),
        nt('SyncHrOrg', 'E50003', 1, 'N'),
        nt('DocIndexRebuild', 'E10035', 2, 'Y'),
        nt('RptQuarterClose', 'E20012', 1, 'Y')
    ];

    // 4 天前啟動服務 → 跑到 2 天前 08:30 停機（模擬部署更新），停機 1 小時後重新啟動 → 跑到現在
    workerStartup(begin);
    const stopMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2, 8, 30).getTime();
    advance((stopMs - state.clock) / MIN);
    workerShutdown();
    advance(60);
    workerStartup(state.clock);
    // 45 分鐘前起，行事曆提醒寄送的郵件伺服器連不上（模擬故障）：每次重試用盡後連續失敗，達門檻時通知
    const outageMs = nowMs - 45 * MIN;
    advance((outageMs - state.clock) / MIN);
    state.outage = ['CalReminder'];
    advance((nowMs - state.clock) / MIN);
    state.clock = nowMs;
}

//#endregion

//#region 對外服務

export interface ScheduleRow extends SysSchedule {
    triggers: SysScheduleTrigger[];
    /** 各觸發程序 NextRunTime 的最小值 */
    nextRunTime: string | null;
    /** 目前執行中的個體數（Worker 記憶體） */
    runningCount: number;
    /** ForceRun='Y' 尚未被 Worker 領取 */
    forcePending: boolean;
    logCount: number;
    /** 啟用中的通知對象人數 */
    notifyCount: number;
}

/** 讀取版本號：在 computed 中呼叫以便資料異動時重新計算 */
function track(): number {
    ensureSeed();
    return version.value;
}

function listRows(): ScheduleRow[] {
    track();
    return state.schedules.map((s) => {
        const triggers = state.triggers.filter((t) => t.TaskName === s.TaskName).sort((a, b) => a.TriggerSeq - b.TriggerSeq);
        const next = s.Enabled === 'Y' ? (triggers.filter((t) => t.Enabled === 'Y' && t.NextRunTime).map((t) => t.NextRunTime as string).sort()[0] ?? null) : null;
        return {
            ...s,
            triggers: triggers.map((t) => ({ ...t })),
            nextRunTime: next,
            runningCount: state.active.filter((a) => a.taskName === s.TaskName).length,
            forcePending: s.ForceRun === 'Y',
            logCount: state.logs.filter((l) => l.TaskName === s.TaskName).length,
            notifyCount: state.notifies.filter((n) => n.TaskName === s.TaskName && n.Enabled === 'Y').length
        };
    });
}

export const ScheduleDemoService = {
    track,

    clock(): number {
        track();
        return state.clock;
    },

    worker(): { running: boolean; hostName: string; activeRuns: number; pending: number } {
        track();
        return { running: state.workerRunning, hostName: state.hostName, activeRuns: state.active.length, pending: state.pending.length };
    },

    list: listRows,

    get(name: string): ScheduleRow | undefined {
        return listRows().find((s) => s.TaskName === name);
    },

    logs(): SysScheduleLog[] {
        track();
        return state.logs.map((l) => ({ ...l })).reverse();
    },

    /** 紀錄是否為已中斷的 RUNNING（EndTime 為 NULL 但 Worker 已無此執行個體） */
    isAborted(l: SysScheduleLog): boolean {
        return l.Status === 'RUNNING' && !state.active.some((a) => a.logId === l.Id);
    },

    //#region 工作維護

    saveSchedule(d: ScheduleDraft, isNew: boolean) {
        ensureSeed();
        const errors = validateSchedule(d, isNew, state.schedules.map((s) => s.TaskName));
        const first = Object.values(errors)[0];
        if (first) throw new ScheduleRuleError(first);
        const t = nowStr();
        const clean: ScheduleDraft = { ...d, Description: d.Description?.trim() || null, Parameters: d.Parameters?.trim() || null, RestartIntervalMinutes: d.RestartIntervalMinutes || null };
        if (isNew) {
            state.schedules.push(sched({ ...clean, CreateDate: t, UpdateDate: t }));
        } else {
            Object.assign(mustSchedule(d.TaskName), clean, { UpdateDate: t });
        }
        bump();
    },

    setEnabled(name: string, enabled: boolean) {
        const s = mustSchedule(name);
        s.Enabled = enabled ? 'Y' : 'N';
        s.UpdateDate = nowStr();
        // 重新啟用時，已過期的 NextRunTime 重算到現在之後（停用期間不視為錯過）
        if (enabled) {
            for (const t of state.triggers.filter((x) => x.TaskName === name && x.NextRunTime && ms(x.NextRunTime) < state.clock)) {
                t.NextRunTime = nullableFmt(computeNextRun(t, state.clock));
            }
        }
        bump();
    },

    /** 立即執行：只設定 ForceRun='Y'，由 Worker 下一次輪詢領取 */
    forceRun(name: string) {
        const s = mustSchedule(name);
        s.ForceRun = 'Y';
        s.UpdateDate = nowStr();
        bump();
    },

    /** 刪除工作：觸發程序 ON DELETE CASCADE；執行紀錄為一般 FK，已有紀錄時無法刪除 */
    deleteSchedule(name: string) {
        mustSchedule(name);
        const logCount = state.logs.filter((l) => l.TaskName === name).length;
        if (logCount) throw new ScheduleRuleError(`已有 ${logCount} 筆執行紀錄（SYS_ttScheduleLog.TaskName 為 FK），無法刪除；請改為停用，或待紀錄清理後再刪除`);
        if (state.active.some((a) => a.taskName === name)) throw new ScheduleRuleError('工作執行中，無法刪除');
        state.schedules = state.schedules.filter((s) => s.TaskName !== name);
        state.triggers = state.triggers.filter((t) => t.TaskName !== name);
        state.notifies = state.notifies.filter((n) => n.TaskName !== name);
        state.outage = state.outage.filter((x) => x !== name);
        bump();
    },

    //#endregion

    //#region 失敗通知對象（SYS_tbScheduleNotify，ON DELETE CASCADE）

    notifies(name: string): SysScheduleNotify[] {
        track();
        return state.notifies.filter((n) => n.TaskName === name).map((n) => ({ ...n }));
    },

    /** 以畫面上的清單整批取代該工作的通知對象（與工作存檔同一交易） */
    saveNotifies(name: string, rules: FailNotifyRule[]) {
        mustSchedule(name);
        const err = validateFailNotifies(rules);
        if (err) throw new ScheduleRuleError(err);
        const t = nowStr();
        const old = state.notifies.filter((n) => n.TaskName === name);
        state.notifies = state.notifies.filter((n) => n.TaskName !== name);
        for (const r of rules) {
            const prev = old.find((o) => o.User_No === r.User_No);
            const same = prev && prev.FailThreshold === r.FailThreshold && prev.NotifyRecovery === r.NotifyRecovery && prev.Enabled === r.Enabled;
            state.notifies.push({ TaskName: name, ...r, CreateDate: prev?.CreateDate ?? t, UpdateDate: prev && same ? prev.UpdateDate : t });
        }
        bump();
    },

    /** 通知發送結果（新到舊；實際系統只寫實體 LOG） */
    sent(): ScheduleNotifySent[] {
        track();
        return state.sent.map((x) => ({ ...x })).reverse();
    },

    //#endregion

    //#region 觸發程序維護（存檔時依規則計算 NextRunTime）

    saveTrigger(taskName: string, draft: TriggerDraft): SysScheduleTrigger {
        mustSchedule(taskName);
        const errors = validateTrigger(draft);
        const first = Object.values(errors)[0];
        if (first) throw new ScheduleRuleError(first);
        const n = normalizeTrigger(draft);
        const list = state.triggers.filter((t) => t.TaskName === taskName);
        let row = n.TriggerSeq !== null ? list.find((t) => t.TriggerSeq === n.TriggerSeq) : undefined;
        if (!row) {
            row = trig({ ...n, TaskName: taskName, TriggerSeq: Math.max(0, ...list.map((t) => t.TriggerSeq)) + 1 });
            state.triggers.push(row);
        } else {
            Object.assign(row, n, { TriggerSeq: row.TriggerSeq });
        }
        row.NextRunTime = nullableFmt(computeNextRun(row, state.clock));
        mustSchedule(taskName).UpdateDate = nowStr();
        bump();
        return { ...row };
    },

    setTriggerEnabled(taskName: string, seq: number, enabled: boolean) {
        const t = state.triggers.find((x) => x.TaskName === taskName && x.TriggerSeq === seq);
        if (!t) throw new ScheduleRuleError('找不到觸發程序');
        t.Enabled = enabled ? 'Y' : 'N';
        if (enabled) t.NextRunTime = nullableFmt(computeNextRun(t, state.clock));
        bump();
    },

    /** 刪除觸發程序：執行紀錄的 TriggerSeq 為邏輯參照，歷程保留 */
    deleteTrigger(taskName: string, seq: number) {
        state.triggers = state.triggers.filter((t) => !(t.TaskName === taskName && t.TriggerSeq === seq));
        mustSchedule(taskName).UpdateDate = nowStr();
        bump();
    },

    //#endregion

    //#endregion
};

//#endregion

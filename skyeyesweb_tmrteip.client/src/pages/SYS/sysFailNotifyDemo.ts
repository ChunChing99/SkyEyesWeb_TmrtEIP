// 失敗通知對象（DEMO 共用）：SYS_tbScheduleNotify 與 SYS_tbApiMonitorNotify 結構相同，
// 通知對象為 SYS_tbUser 的單一人員（一對多），連續失敗次數「剛好等於」FailThreshold 時通知，
// 同一段連續失敗只通知一次；NotifyRecovery='Y' 且歸零前次數已達門檻者，恢復成功時再通知一次。
// 帳號已停用（SYS_tbUser.IsActive = false）者發送時略過。通知管道由應用層決定，發送結果只寫實體 LOG。
// 設計見 docs/schemas/database_schema.md「SYS_tbScheduleNotify」「SYS_tbApiMonitorNotify」。

import { USER_OPTIONS } from '@/pages/WF/wfDemoService';

export type YN = 'Y' | 'N';

/** 已停用帳號（SYS_tbUser.IsActive = false），發送時略過 */
export const INACTIVE_USERS = ['E50003'];

export function userLabel(no: string): string {
    const label = USER_OPTIONS.find((u) => u.value === no)?.label ?? no;
    return INACTIVE_USERS.includes(no) ? `${label}（已停用）` : label;
}

export const USERS = USER_OPTIONS.map((u) => ({ label: userLabel(u.value), value: u.value }));

/** 通知設定（兩張通知對象表共同的欄位） */
export interface FailNotifyRule {
    User_No: string;
    FailThreshold: number;
    NotifyRecovery: YN;
    Enabled: YN;
}

export type FailNotifyKind = 'FAIL' | 'RECOVERY';

export interface FailNotifyDecision {
    User_No: string;
    FailThreshold: number;
    Result: 'SENT' | 'SKIPPED';
    Reason: string | null;
}

/**
 * 依連續失敗次數決定要通知誰。
 * FAIL：count 為更新後的連續失敗次數，等於門檻者通知。
 * RECOVERY：count 為歸零前的連續失敗次數，NotifyRecovery='Y' 且已達門檻者通知。
 */
export function evaluateFailNotify(rules: FailNotifyRule[], kind: FailNotifyKind, count: number): FailNotifyDecision[] {
    return rules
        .filter((n) => n.Enabled === 'Y' && (kind === 'FAIL' ? count === n.FailThreshold : n.NotifyRecovery === 'Y' && count >= n.FailThreshold))
        .map((n) => {
            const inactive = INACTIVE_USERS.includes(n.User_No);
            return { User_No: n.User_No, FailThreshold: n.FailThreshold, Result: inactive ? 'SKIPPED' : 'SENT', Reason: inactive ? '帳號已停用（SYS_tbUser.IsActive = false）' : null };
        });
}

export function validateFailNotifies(list: FailNotifyRule[]): string | null {
    const seen = new Set<string>();
    for (const n of list) {
        if (!n.User_No) return '請選擇通知對象';
        if (seen.has(n.User_No)) return `通知對象重複：${userLabel(n.User_No)}（每人一列）`;
        seen.add(n.User_No);
        if (!(n.FailThreshold >= 1)) return '連續失敗門檻須 ≥ 1';
    }
    return null;
}

//#region 對話框編輯用

/** 對話框內編輯中的通知對象（_key 供列表識別） */
export interface FailNotifyFormRow {
    _key: number;
    User_No: string;
    FailThreshold: number;
    NotifyRecovery: boolean;
    Enabled: boolean;
}

let keySeq = 0;

export function toFormRows(rules: FailNotifyRule[]): FailNotifyFormRow[] {
    return rules.map((n) => ({ _key: ++keySeq, User_No: n.User_No, FailThreshold: n.FailThreshold, NotifyRecovery: n.NotifyRecovery === 'Y', Enabled: n.Enabled === 'Y' }));
}

export function newFormRow(user: string): FailNotifyFormRow {
    return { _key: ++keySeq, User_No: user, FailThreshold: 3, NotifyRecovery: true, Enabled: true };
}

export function toRules(rows: FailNotifyFormRow[]): FailNotifyRule[] {
    return rows.map((n) => ({ User_No: n.User_No, FailThreshold: n.FailThreshold, NotifyRecovery: n.NotifyRecovery ? 'Y' : 'N', Enabled: n.Enabled ? 'Y' : 'N' }));
}

//#endregion

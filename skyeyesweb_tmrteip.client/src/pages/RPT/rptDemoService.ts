// 書表管理（RPT）DEMO 假資料與業務規則。
// 型別欄位名稱直接對應 docs/schemas/database_schema.md「書表報表資料表」：
//   RPT_tbReportType（書表類型設定表） / RPT_tbReport（書表主檔） / RPT_tt001_HR（001 書表 raw data：人力資源月報），
// 以及書表編號沿用的 SYS_ttIssuedSerialNumber、送簽用的 WF_ttProcess（只取 DEMO 需要的欄位）。
// 資料庫 CHECK／trigger／部分唯一索引的規則（同一書表類型＋年月只能有一份簽核中、送簽後內容鎖定、
// OrgCode 帶入專責單位代碼…）在此以前端程式模擬，違反時丟出 RptRuleError。
// 目前不串接後端，所有異動只存在前端記憶體中，重新整理頁面即還原。

import { ORG_CODE_OPTIONS, ORG_OPTIONS, formatIssuedCode, userLabel } from '@/pages/WF/wfDemoService';
import { reactive } from 'vue';

export { userLabel };

//#region 列舉與型別

export type SignStatus = 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'WITHDRAWN';

export const SIGN_STATUS: Record<SignStatus, { label: string; severity: 'warn' | 'info' | 'success' | 'secondary' }> = {
    DRAFT: { label: '草稿', severity: 'warn' },
    IN_PROGRESS: { label: '簽核中', severity: 'info' },
    APPROVED: { label: '簽核完成', severity: 'success' },
    WITHDRAWN: { label: '已撤回', severity: 'secondary' }
};

/** RPT_tt001_HR 資料欄位 A~U */
export const HR_FIELDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U'] as const;
export type HrField = (typeof HR_FIELDS)[number];

export const HR_FIELD_LABELS: Record<HrField, string> = {
    A: '在職人員預算員額',
    B: '在職人員現有人力',
    C: '用人率',
    D: '身障法定應進用人數',
    E: '身障實際進用人數',
    F: '身障加權人數',
    G: '身障比例(加權)',
    H: '原住民法定應進用人數',
    I: '原住民實際進用人數',
    J: '原住民比例',
    K: '期初人數',
    L: '進用人數',
    M: '離職人數',
    N: '離職率',
    O: '加班人數',
    P: '每人每月平均加班時數',
    Q: '經管加班總時數',
    R: '運務加班總時數',
    S: '維修加班總時數',
    T: '加班總時數合計',
    U: '總經歷工時'
};

/** RPT_tbReportType */
export interface RptReportType {
    ReportType: string;
    Name: string;
    ResponsibleOrg_id: number;
    Ord: number;
    Enabled: boolean;
}

/** RPT_tt001_HR：PK (DataYear, DataMonth)，A~U 為 varchar */
export type RptHrRow = { DataYear: number; DataMonth: number; update_dt: string | null; update_user: string | null; insert_dt: string | null; insert_user: string | null } & Record<HrField, string | null>;

/** RPT_tbReport */
export interface RptReport {
    DocType: 'RPT';
    OrgCode: string;
    PeriodKey: string;
    Seq: number;
    ReportId: string;
    DataYear: number;
    DataMonth: number;
    ReportType: string;
    SignStatus: SignStatus;
    Process_Id: string | null;
    GenerateUser_No: string;
    Generate_dt: string;
    ContentHtml: string;
    update_dt: string | null;
    update_user: string | null;
    insert_dt: string;
    insert_user: string | null;
}

/** WF_ttProcess（DEMO 只取需要的欄位） */
export interface RptProcess {
    Id: string;
    BizTableName: 'RPT_tbReport';
    BizDataId: string;
    Subject: string;
    ProcessStatus: SignStatus;
    StartTime: string;
    EndTime: string | null;
}

export class RptRuleError extends Error {}

/** DEMO 目前登入者：人資處 林志豪（3-1 專責單位成員） */
export const CURRENT_USER = 'E20012';
export const REPORT_TYPE_31 = '3-1';

//#endregion

//#region 工具

const GLOBAL_ORG_CODE = 'GLOBAL';

/** 種子資料建立期間以指定時間模擬歷史紀錄；其餘時間為現在 */
let clock: string | null = null;

function now(): string {
    return clock ?? new Date().format('yyyy-MM-dd hh:mm');
}

function periodKeyNow(): string {
    return now().slice(0, 10).replace(/-/g, '');
}

export function ymKey(y: number, m: number): string {
    return `${y}-${String(m).padStart(2, '0')}`;
}

/** 民國年月顯示，如 115年11月 */
export function rocYm(y: number, m: number): string {
    return `${y - 1911}年${m}月`;
}

function pct(n: number, d: number): string {
    return d ? `${((n / d) * 100).toFixed(2)}%` : '';
}

/** 固定種子的亂數，讓每次載入的假資料一致 */
function seeded(seed: number): () => number {
    let s = seed;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

function emptyHrRow(y: number, m: number): RptHrRow {
    const row = { DataYear: y, DataMonth: m, update_dt: null, update_user: null, insert_dt: null, insert_user: null } as RptHrRow;
    HR_FIELDS.forEach((f) => (row[f] = null));
    return row;
}

function num(v: string | null | undefined): number | null {
    if (v === null || v === undefined || v.trim() === '') return null;
    const n = Number(v.replace(/[,%]/g, ''));
    return Number.isFinite(n) ? n : null;
}

function escapeHtml(v: string | null): string {
    return (v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

//#endregion

//#region 假資料

interface Db {
    reportTypes: RptReportType[];
    hrRows: RptHrRow[];
    reports: RptReport[];
    processes: RptProcess[];
    /** SYS_ttIssuedSerialNumber：key = DocType|OrgCode|PeriodKey → 已發出的最大 Seq */
    issued: Record<string, number>;
}

/**
 * 假資料：2021/01（110 年）～2026/11（115 年 11 月）。
 * 各年 12 月的人數與比例對齊範例書表（110～114 年），2026/06、07 分別為 728、724 人，
 * 讓 115 年 7 月產生的書表與範例圖相同。其他月份以固定種子亂數補足。
 */
function seedHrRows(): RptHrRow[] {
    const rnd = seeded(31);
    const rows: RptHrRow[] = [];
    // 年底在職人數、身障加權比例、原住民比例、預算員額
    const yearly: Record<number, { dec: number; dR: number; iR: number; budget: number }> = {
        2021: { dec: 854, dR: 0.0351, iR: 0.0258, budget: 983 },
        2022: { dec: 841, dR: 0.0369, iR: 0.0262, budget: 983 },
        2023: { dec: 810, dR: 0.0346, iR: 0.0247, budget: 983 },
        2024: { dec: 739, dR: 0.0379, iR: 0.023, budget: 983 },
        2025: { dec: 748, dR: 0.0374, iR: 0.0227, budget: 805 },
        2026: { dec: 0, dR: 0.0373, iR: 0.0207, budget: 805 }
    };
    const staff2026 = [745, 741, 737, 733, 731, 728, 724, 727, 730, 729, 733];
    let staff = 870;
    for (let y = 2021; y <= 2026; y++) {
        const cfg = yearly[y]!;
        const startOfYear = staff;
        for (let m = 1; m <= 12; m++) {
            if (y === 2026 && m > staff2026.length) break;
            const begin = staff;
            if (y === 2026) staff = staff2026[m - 1]!;
            else if (m === 12) staff = cfg.dec;
            else staff = Math.round(startOfYear + ((cfg.dec - startOfYear) * m) / 12 + (rnd() - 0.5) * 6);
            const diff = staff - begin;
            let left = 3 + Math.floor(rnd() * 6);
            const hired = Math.max(0, diff + left);
            left = hired - diff;
            const dWeighted = Math.round(staff * cfg.dR);
            const iActual = Math.round(staff * cfg.iR);
            const otPeople = 380 + Math.floor(rnd() * 80);
            const q = 450 + Math.floor(rnd() * 200);
            const r = 3200 + Math.floor(rnd() * 800);
            const sv = 2100 + Math.floor(rnd() * 700);
            const total = q + r + sv;
            const row = emptyHrRow(y, m);
            Object.assign(row, {
                A: String(cfg.budget),
                B: String(staff),
                C: pct(staff, cfg.budget),
                D: String(Math.floor(staff * 0.03)),
                E: String(dWeighted - 4),
                F: String(dWeighted),
                G: pct(dWeighted, staff),
                H: String(Math.floor(staff * 0.01)),
                I: String(iActual),
                J: pct(iActual, staff),
                K: String(begin),
                L: String(hired),
                M: String(left),
                N: pct(left, begin),
                O: String(otPeople),
                P: (total / otPeople).toFixed(1),
                Q: String(q),
                R: String(r),
                S: String(sv),
                T: String(total),
                U: String(staff * 168 + total),
                insert_dt: `${y}-${String(m).padStart(2, '0')}-05 09:00`,
                insert_user: CURRENT_USER
            });
            rows.push(row);
        }
    }
    return rows;
}

function createDb(): Db {
    const db: Db = {
        reportTypes: [{ ReportType: REPORT_TYPE_31, Name: '人力統計', ResponsibleOrg_id: 20, Ord: 1, Enabled: true }],
        hrRows: seedHrRows(),
        reports: [],
        processes: [],
        issued: {}
    };
    return db;
}

const state = reactive<{ db: Db }>({ db: createDb() });
const db = () => state.db;

//#endregion

//#region 發號／專責單位

/** 依 RPT_tbReportType.ResponsibleOrg_id 取得專責單位代碼；無法參照時為 GLOBAL（同 trigger rpt_validate_report_orgcode） */
export function responsibleOrgCode(reportType: string): string {
    const t = db().reportTypes.find((x) => x.ReportType === reportType);
    if (!t) throw new RptRuleError(`書表類型 ${reportType} 不存在`);
    const orgName = ORG_OPTIONS.find((o) => o.value === t.ResponsibleOrg_id)?.label ?? '';
    const code = ORG_CODE_OPTIONS.find((o) => o.label.endsWith(orgName))?.value ?? null;
    return !code || !code.trim() || code.length > 10 ? GLOBAL_ORG_CODE : code;
}

export function responsibleOrgName(reportType: string): string {
    const t = db().reportTypes.find((x) => x.ReportType === reportType);
    return ORG_OPTIONS.find((o) => o.value === t?.ResponsibleOrg_id)?.label ?? '-';
}

function issue(docType: string, orgCode: string, periodKey: string): number {
    const key = `${docType}|${orgCode}|${periodKey}`;
    const seq = (db().issued[key] ?? 0) + 1;
    db().issued[key] = seq;
    return seq;
}

//#endregion

//#region HTML 書表產生

/** 1 位小數百分比，如 75.2% */
function pct1(v: string | null | undefined): string {
    const n = num(v);
    // 加極小值避免 85.55 因浮點誤差四捨五入成 85.5
    return n === null ? '' : `${(n + 1e-9).toFixed(1)}%`;
}

interface TrendPoint {
    label: string;
    budget: number;
    rate: number;
    dRatio: number;
    iRatio: number;
}

const SVG_FONT = "font-family=\"'Microsoft JhengHei','PMingLiU',sans-serif\"";

function svgText(x: number, y: number, text: string, opt: { size?: number; anchor?: 'start' | 'middle' | 'end'; color?: string; bold?: boolean } = {}): string {
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${opt.size ?? 12}" text-anchor="${opt.anchor ?? 'middle'}" fill="${opt.color ?? '#404040'}"${opt.bold ? ' font-weight="bold"' : ''}>${text}</text>`;
}

/** 圖框共用：寬 520、高 320，繪圖區 x 55~465、y 72~278 */
const CH = { w: 520, h: 320, left: 55, right: 465, top: 72, bottom: 278 };

function slotX(i: number, n: number): number {
    return CH.left + ((CH.right - CH.left) / n) * (i + 0.5);
}

/** 歷年用人率趨勢圖：預算員額長條（左軸，人）＋用人率折線（右軸，%） */
function rateChartSvg(title: string, pts: TrendPoint[]): string {
    const plotH = CH.bottom - CH.top;
    const green = '#548235';
    const slot = (CH.right - CH.left) / pts.length;
    const yL = (v: number) => CH.bottom - (v / 1000) * plotH;
    const yR = (v: number) => CH.bottom - (v / 100) * plotH;
    const diamond = (x: number, y: number) => `<polygon points="${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}" fill="#fff" stroke="${green}" stroke-width="2"/>`;
    const parts: string[] = [
        svgText(CH.w / 2, 26, title, { size: 17, color: '#404040' }),
        `<rect x="190" y="43" width="16" height="9" fill="#d0cece"/>`,
        svgText(210, 52, '預算員額', { size: 12, anchor: 'start', bold: true }),
        `<line x1="272" y1="48" x2="296" y2="48" stroke="${green}" stroke-width="2"/>`,
        diamond(284, 48),
        svgText(300, 52, '用人率', { size: 12, anchor: 'start', bold: true })
    ];
    for (let v = 0; v <= 1000; v += 200) {
        parts.push(svgText(CH.left - 8, yL(v) + 4, v.toLocaleString('en-US'), { anchor: 'end' }));
        parts.push(svgText(CH.right + 8, yR(v / 10) + 4, `${(v / 10).toFixed(1)}%`, { anchor: 'start' }));
    }
    pts.forEach((p, i) => {
        const x = slotX(i, pts.length);
        const bw = slot * 0.66;
        parts.push(`<rect x="${(x - bw / 2).toFixed(1)}" y="${yL(p.budget).toFixed(1)}" width="${bw.toFixed(1)}" height="${(CH.bottom - yL(p.budget)).toFixed(1)}" fill="#d0cece"/>`);
        parts.push(svgText(x, CH.bottom - 10, String(p.budget), { size: 14, bold: true }));
        parts.push(svgText(x, CH.bottom + 20, p.label, { size: 12 }));
    });
    parts.push(`<line x1="${CH.left}" y1="${CH.bottom}" x2="${CH.right}" y2="${CH.bottom}" stroke="#bfbfbf"/>`);
    parts.push(`<polyline points="${pts.map((p, i) => `${slotX(i, pts.length).toFixed(1)},${yR(p.rate).toFixed(1)}`).join(' ')}" fill="none" stroke="${green}" stroke-width="2.5"/>`);
    pts.forEach((p, i) => {
        const x = slotX(i, pts.length);
        parts.push(diamond(x, yR(p.rate)));
        parts.push(svgText(x, yR(p.rate) - 14, `${p.rate.toFixed(1)}%`, { size: 14, color: green, bold: true }));
    });
    return `<svg viewBox="0 0 ${CH.w} ${CH.h}" width="100%" xmlns="http://www.w3.org/2000/svg" ${SVG_FONT}>${parts.join('')}</svg>`;
}

/** 歷年身心障礙及原住民進用比率趨勢圖：兩條折線（0~5%） */
function ratioChartSvg(title: string, pts: TrendPoint[]): string {
    const plotH = CH.bottom - CH.top;
    const y = (v: number) => CH.bottom - (v / 5) * plotH;
    const series = [
        { name: '身心障礙', color: '#4472c4', get: (p: TrendPoint) => p.dRatio },
        { name: '原住民', color: '#ed7d31', get: (p: TrendPoint) => p.iRatio }
    ];
    const parts: string[] = [svgText(CH.w / 2, 26, title, { size: 17 })];
    series.forEach((s, k) => {
        const lx = 200 + k * 85;
        parts.push(`<line x1="${lx}" y1="48" x2="${lx + 24}" y2="48" stroke="${s.color}" stroke-width="2"/><circle cx="${lx + 12}" cy="48" r="4.5" fill="#fff" stroke="${s.color}" stroke-width="2"/>`);
        parts.push(svgText(lx + 28, 52, s.name, { size: 12, anchor: 'start', bold: true }));
    });
    for (let v = 0; v <= 5; v++) {
        parts.push(`<line x1="${CH.left}" y1="${y(v).toFixed(1)}" x2="${CH.right}" y2="${y(v).toFixed(1)}" stroke="${v === 0 ? '#bfbfbf' : '#e7e6e6'}"/>`);
        parts.push(svgText(CH.left - 8, y(v) + 4, `${v.toFixed(1)}%`, { anchor: 'end' }));
    }
    pts.forEach((p, i) => parts.push(svgText(slotX(i, pts.length), CH.bottom + 20, p.label, { size: 12 })));
    series.forEach((s) => {
        parts.push(`<polyline points="${pts.map((p, i) => `${slotX(i, pts.length).toFixed(1)},${y(s.get(p)).toFixed(1)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`);
        pts.forEach((p, i) => {
            const x = slotX(i, pts.length);
            parts.push(`<circle cx="${x.toFixed(1)}" cy="${y(s.get(p)).toFixed(1)}" r="5.5" fill="#fff" stroke="${s.color}" stroke-width="2"/>`);
            parts.push(svgText(x, y(s.get(p)) - 13, `${s.get(p).toFixed(1)}%`, { size: 14, color: s.color, bold: true }));
        });
    });
    return `<svg viewBox="0 0 ${CH.w} ${CH.h}" width="100%" xmlns="http://www.w3.org/2000/svg" ${SVG_FONT}>${parts.join('')}</svg>`;
}

/**
 * 由 RPT_tt001_HR 客製產生 3-1 人力統計 HTML（版面比照範例書表）：
 *   摘要（在職人數、較上月增減、身障／原住民進用是否符合法定人數）、
 *   前兩年年底＋當月的在職人員／身心障礙／原住民統計表、
 *   近五年年底＋當月的用人率趨勢圖與身障／原住民進用比率趨勢圖（inline SVG，內容可獨立保存）。
 */
export function generateHr31Html(y: number, m: number): string {
    const rows = db().hrRows;
    const row = rows.find((r) => r.DataYear === y && r.DataMonth === m);
    if (!row || HR_FIELDS.every((f) => !row[f])) throw new RptRuleError(`${rocYm(y, m)} 尚無人力統計資料，請先於「資料維護」輸入`);
    const prev = rows.find((r) => (m === 1 ? r.DataYear === y - 1 && r.DataMonth === 12 : r.DataYear === y && r.DataMonth === m - 1));

    // 各年度取該年最後一個有資料的月份（通常為 12 月）
    const yearEnd = (yy: number) =>
        rows
            .filter((r) => r.DataYear === yy && HR_FIELDS.some((f) => !!r[f]))
            .sort((a, b) => b.DataMonth - a.DataMonth)[0];
    const history = [5, 4, 3, 2, 1].map((k) => ({ label: `${y - k - 1911}年`, row: yearEnd(y - k) })).filter((x): x is { label: string; row: RptHrRow } => !!x.row);
    const current = { label: rocYm(y, m), row };

    // 摘要
    const b = num(row.B);
    const pb = num(prev?.B);
    const diffText = b === null || pb === null ? '' : b === pb ? '，與上月持平' : `，較上月${b > pb ? '增加' : '減少'}${Math.abs(b - pb)}人`;
    const dOk = (num(row.E) ?? 0) >= (num(row.D) ?? 0);
    const iOk = (num(row.I) ?? 0) >= (num(row.H) ?? 0);
    const complyText = dOk && iOk ? '身心障礙者及原住民進用人數皆符合規定' : [dOk ? '' : '身心障礙者進用人數未達法定標準', iOk ? '' : '原住民進用人數未達法定標準'].filter(Boolean).join('，');
    const orgName = responsibleOrgName(REPORT_TYPE_31);
    const ownerName = userLabel(CURRENT_USER).split(' ')[1]?.split('（')[0] ?? '';

    // 統計表
    const bd = 'border:1px solid #000;padding:4px 6px;';
    const th = `${bd}font-weight:normal;`;
    const thick = 'border-left:2px solid #000;';
    const tableRow = (label: string, r: RptHrRow, isCurrent: boolean) => {
        const style = isCurrent ? 'background:#ffe699;font-weight:bold;' : 'background:#d9d9d9;';
        const cells = [r.A, r.B, pct1(r.C), r.D, r.E, r.F, pct1(r.G), r.H, r.I, pct1(r.J)];
        const groupStart = new Set([0, 3, 7]);
        return `<tr style="${style}"><td style="${bd}${thick}">${escapeHtml(label)}</td>${cells.map((c, i) => `<td style="${bd}${groupStart.has(i) ? thick : ''}">${escapeHtml(c)}</td>`).join('')}</tr>`;
    };
    const statTable = `<table style="border-collapse:collapse;width:100%;text-align:center;font-size:15px;border:2px solid #000;">
<thead>
<tr><th rowspan="3" style="${th}font-weight:bold;width:14%;">年度</th><th colspan="3" style="${th}${thick}font-weight:bold;">在職人員</th><th colspan="4" style="${th}${thick}font-weight:bold;">身心障礙</th><th colspan="3" style="${th}${thick}font-weight:bold;">原住民</th></tr>
<tr><th rowspan="2" style="${th}${thick}">預算員額</th><th rowspan="2" style="${th}">現有人力</th><th rowspan="2" style="${th}">用人率</th><th rowspan="2" style="${th}${thick}">法定應進<br>用人數</th><th colspan="2" style="${th}">實際進用人數</th><th rowspan="2" style="${th}">比例<br>（加權）</th><th rowspan="2" style="${th}${thick}">法定應進<br>用人數</th><th rowspan="2" style="${th}">實際進用<br>人數</th><th rowspan="2" style="${th}">比例</th></tr>
<tr><th style="${th}">進用人數</th><th style="${th}">加權人數</th></tr>
</thead>
<tbody style="border-top:2px solid #000;">
${[...history.slice(-2).map((h) => tableRow(h.label, h.row, false)), tableRow(current.label, current.row, true)].join('\n')}
</tbody>
</table>`;

    // 趨勢圖
    const pts: TrendPoint[] = [...history, current].map((h) => ({
        label: h.label,
        budget: num(h.row.A) ?? 0,
        rate: num(pct1(h.row.C)) ?? 0,
        dRatio: num(pct1(h.row.G)) ?? 0,
        iRatio: num(pct1(h.row.J)) ?? 0
    }));
    const span = `${pts[0]!.label}至${y - 1911}年`;
    const unit = (t: string) => `<div style="text-align:right;font-size:12px;margin-bottom:2px;">單位：${t}</div>`;
    const box = (svg: string) => `<div style="border:1px solid #d9d9d9;padding:4px;">${svg}</div>`;
    const charts = `<table style="width:100%;border-collapse:separate;border-spacing:0;margin-top:12px;"><tbody><tr>
<td style="width:50%;vertical-align:top;padding-right:8px;">${unit('人')}${box(rateChartSvg(`${span}歷年用人率趨勢圖`, pts))}</td>
<td style="width:50%;vertical-align:top;padding-left:8px;">${unit('%')}${box(ratioChartSvg(`${span}歷年身心障礙及原住民進用比率趨勢圖`, pts))}</td>
</tr></tbody></table>`;

    return [
        `<h2 style="font-size:26px;margin:0 0 8px;">3-1 人力統計</h2>`,
        `<p style="font-size:19px;margin:0 0 2px 2em;">摘要：${escapeHtml(current.label)}在職人數${escapeHtml(row.B)}人${diffText}，${complyText}。</p>`,
        `<div style="text-align:right;font-size:13px;">單位：人</div>`,
        statTable,
        `<p style="font-size:13px;margin:4px 0 0;">註1：身心障礙者進用人數依法不得低於員工總人數3%；原住民進用人數依法不得低於員工總人數1%。</p>`,
        charts,
        `<p style="font-size:15px;margin:12px 0 0;">權責單位：${escapeHtml(orgName)}${escapeHtml(ownerName)}</p>`
    ].join('\n');
}

//#endregion

//#region 種子書表（歷史送簽）

function seedReports() {
    const make = (y: number, m: number, status: SignStatus, genDate: string) => {
        clock = genDate;
        const r = RptDemoService.saveDraft(null, y, m, generateHr31Html(y, m));
        if (status !== 'DRAFT') {
            RptDemoService.submit(r.ReportId);
            // 簽核結果約於送簽 3 天後回寫
            clock = new Date(new Date(genDate.replace(' ', 'T')).getTime() + 3 * 86400000).format('yyyy-MM-dd hh:mm');
            if (status === 'APPROVED') RptDemoService.simulateApprove(r.ReportId);
            if (status === 'WITHDRAWN') RptDemoService.simulateWithdraw(r.ReportId);
        }
        clock = null;
    };
    for (let m = 1; m <= 8; m++) make(2026, m, 'APPROVED', `2026-${String(m + 1).padStart(2, '0')}-08 10:30`);
    make(2026, 9, 'WITHDRAWN', '2026-10-08 10:30');
    make(2026, 9, 'APPROVED', '2026-10-13 15:10');
    make(2026, 10, 'IN_PROGRESS', '2026-11-07 09:40');
    make(2026, 11, 'DRAFT', '2026-12-05 16:20');
}

//#endregion

export const RptDemoService = {
    getReportType(reportType = REPORT_TYPE_31): RptReportType | undefined {
        return db().reportTypes.find((x) => x.ReportType === reportType);
    },

    //#region RPT_tt001_HR

    /** 依起迄年月列出每個月份；尚無資料的月份回傳空白列（儲存時新增） */
    getHrRows(fromY: number, fromM: number, toY: number, toM: number): RptHrRow[] {
        const result: RptHrRow[] = [];
        let y = fromY;
        let m = fromM;
        while (y < toY || (y === toY && m <= toM)) {
            const row = db().hrRows.find((r) => r.DataYear === y && r.DataMonth === m);
            result.push(row ? { ...row } : emptyHrRow(y, m));
            m++;
            if (m > 12) {
                m = 1;
                y++;
            }
        }
        return result;
    },

    hasHrData(y: number, m: number): boolean {
        const row = db().hrRows.find((r) => r.DataYear === y && r.DataMonth === m);
        return !!row && HR_FIELDS.some((f) => !!row[f]);
    },

    /** 儲存單一列（UPSERT by PK DataYear, DataMonth） */
    saveHrRow(input: RptHrRow): RptHrRow {
        if (!Number.isInteger(input.DataYear) || input.DataMonth < 1 || input.DataMonth > 12) throw new RptRuleError('年月不正確（月份須為 1~12）');
        const t = now();
        const clean = Object.fromEntries(HR_FIELDS.map((f) => [f, input[f]?.trim() ? input[f]!.trim().slice(0, 20) : null])) as Record<HrField, string | null>;
        const existing = db().hrRows.find((r) => r.DataYear === input.DataYear && r.DataMonth === input.DataMonth);
        if (existing) {
            Object.assign(existing, clean, { update_dt: t, update_user: CURRENT_USER });
            return { ...existing };
        }
        const row: RptHrRow = { ...emptyHrRow(input.DataYear, input.DataMonth), ...clean, insert_dt: t, insert_user: CURRENT_USER };
        db().hrRows.push(row);
        return { ...row };
    },

    //#endregion

    //#region RPT_tbReport

    getReports(): RptReport[] {
        return [...db().reports].sort((a, b) => b.DataYear - a.DataYear || b.DataMonth - a.DataMonth || b.insert_dt.localeCompare(a.insert_dt) || b.Seq - a.Seq);
    },

    getReport(reportId: string): RptReport | undefined {
        return db().reports.find((r) => r.ReportId === reportId);
    },

    getProcess(id: string | null): RptProcess | undefined {
        return id ? db().processes.find((p) => p.Id === id) : undefined;
    },

    /** 同一書表類型＋年月目前簽核中的書表（部分唯一索引 uq_rpt_tbreport_inprogress） */
    inProgressOf(y: number, m: number, reportType = REPORT_TYPE_31): RptReport | undefined {
        return db().reports.find((r) => r.ReportType === reportType && r.DataYear === y && r.DataMonth === m && r.SignStatus === 'IN_PROGRESS');
    },

    /** 該年月最新一份書表（供資料維護頁顯示狀態） */
    latestOf(y: number, m: number, reportType = REPORT_TYPE_31): RptReport | undefined {
        return this.getReports().find((r) => r.ReportType === reportType && r.DataYear === y && r.DataMonth === m);
    },

    /**
     * 儲存草稿：reportId 為 null 時取號新增（OrgCode = 專責單位代碼），否則更新既有草稿。
     * 草稿重新儲存時覆寫 ContentHtml／GenerateUser_No／Generate_dt；書表類型與年月不可變更。
     */
    saveDraft(reportId: string | null, y: number, m: number, html: string, reportType = REPORT_TYPE_31): RptReport {
        if (!html.trim()) throw new RptRuleError('書表內容不可為空白');
        const t = now();
        if (reportId) {
            const r = this.getReport(reportId);
            if (!r) throw new RptRuleError(`書表 ${reportId} 不存在`);
            if (r.SignStatus !== 'DRAFT') throw new RptRuleError(`書表已${SIGN_STATUS[r.SignStatus].label}，內容不得修改`);
            if (r.DataYear !== y || r.DataMonth !== m) throw new RptRuleError('既有書表不可變更年月，請另建新書表');
            Object.assign(r, { ContentHtml: html, GenerateUser_No: CURRENT_USER, Generate_dt: t, update_dt: t, update_user: CURRENT_USER });
            return r;
        }
        const type = this.getReportType(reportType);
        if (!type?.Enabled) throw new RptRuleError(`書表類型 ${reportType} 未啟用，無法產生書表`);
        const orgCode = responsibleOrgCode(reportType);
        const periodKey = periodKeyNow();
        const seq = issue('RPT', orgCode, periodKey);
        const r: RptReport = {
            DocType: 'RPT',
            OrgCode: orgCode,
            PeriodKey: periodKey,
            Seq: seq,
            ReportId: formatIssuedCode('RPT', orgCode, periodKey, seq),
            DataYear: y,
            DataMonth: m,
            ReportType: reportType,
            SignStatus: 'DRAFT',
            Process_Id: null,
            GenerateUser_No: CURRENT_USER,
            Generate_dt: t,
            ContentHtml: html,
            update_dt: null,
            update_user: null,
            insert_dt: t,
            insert_user: CURRENT_USER
        };
        db().reports.push(r);
        return r;
    },

    /** 送簽前檢查：同一書表類型＋年月已有簽核中者則拒絕 */
    assertCanSubmit(y: number, m: number, exceptReportId: string | null = null, reportType = REPORT_TYPE_31) {
        const busy = this.inProgressOf(y, m, reportType);
        if (busy && busy.ReportId !== exceptReportId) throw new RptRuleError(`${rocYm(y, m)} 的 ${reportType} 書表已有一份簽核中（${busy.ReportId}），需待簽核完成後才能再送簽`);
    },

    /** 草稿送簽：同一交易建立 WF_ttProcess（BizTableName='RPT_tbReport'、BizDataId=ReportId）並轉為 IN_PROGRESS */
    submit(reportId: string): RptReport {
        const r = this.getReport(reportId);
        if (!r) throw new RptRuleError(`書表 ${reportId} 不存在`);
        if (r.SignStatus !== 'DRAFT') throw new RptRuleError('只有草稿可以送出簽核');
        this.assertCanSubmit(r.DataYear, r.DataMonth, null, r.ReportType);
        const t = now();
        const pk = periodKeyNow();
        const wfOrg = r.OrgCode === GLOBAL_ORG_CODE ? '' : r.OrgCode;
        const pid = formatIssuedCode('WF', wfOrg, pk, issue('WF', wfOrg, pk));
        db().processes.push({ Id: pid, BizTableName: 'RPT_tbReport', BizDataId: r.ReportId, Subject: `${r.ReportType} ${this.getReportType(r.ReportType)?.Name ?? ''}（${rocYm(r.DataYear, r.DataMonth)}）`, ProcessStatus: 'IN_PROGRESS', StartTime: t, EndTime: null });
        Object.assign(r, { SignStatus: 'IN_PROGRESS', Process_Id: pid, update_dt: t, update_user: CURRENT_USER });
        return r;
    },

    /** 儲存並送簽：先檢查簽核中限制，再存草稿、送簽（模擬同一交易，檢查失敗不會留下草稿） */
    saveAndSubmit(reportId: string | null, y: number, m: number, html: string): RptReport {
        this.assertCanSubmit(y, m);
        const r = this.saveDraft(reportId, y, m, html);
        return this.submit(r.ReportId);
    },

    /** （模擬電子簽核回寫）簽核完成 */
    simulateApprove(reportId: string) {
        const r = this.getReport(reportId);
        const p = this.getProcess(r?.Process_Id ?? null);
        if (!r || !p || r.SignStatus !== 'IN_PROGRESS') throw new RptRuleError('只有簽核中的書表可以模擬簽核完成');
        const t = now();
        Object.assign(p, { ProcessStatus: 'APPROVED', EndTime: t });
        Object.assign(r, { SignStatus: 'APPROVED', update_dt: t, update_user: null });
    },

    /** （模擬電子簽核回寫）撤回；需重送時另產生新書表 */
    simulateWithdraw(reportId: string) {
        const r = this.getReport(reportId);
        const p = this.getProcess(r?.Process_Id ?? null);
        if (!r || !p || r.SignStatus !== 'IN_PROGRESS') throw new RptRuleError('只有簽核中的書表可以撤回');
        const t = now();
        Object.assign(p, { ProcessStatus: 'WITHDRAWN', EndTime: t });
        Object.assign(r, { SignStatus: 'WITHDRAWN', update_dt: t, update_user: CURRENT_USER });
    }

    //#endregion
};

seedReports();

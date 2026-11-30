// 自訂首頁（DEMO）假資料與存取。
// 對應 docs/schemas/database_schema.md「自訂首頁資料表」三層架構：
//   SYS_tbCustomHomepageBlock        版塊清單（系統定義）
//   SYS_tbCustomHomepageLayout       使用者版型（頂部滿版區下方的欄數 / 寬度配比；User_No = 'SYSTEM' 為系統預設）
//   SYS_tbCustomHomepageLayoutBlock  版型版塊對應（版塊放在第幾欄、欄內排序）
// 目前不串接後端：系統預設資料寫死在本檔，使用者自訂的資料存在 localStorage。
// 之後接上 API 時，只要把 getXxx() / saveUserLayout() / resetUserLayout() 改成呼叫 API client，
// 回傳型別維持不變，Home.vue 不需修改。

/** SYS_tbCustomHomepageBlock */
export interface HomepageBlock {
    BlockCode: string;
    BlockName: string;
    Description: string | null;
    /** NULL 表示所有使用者可見 */
    RequiredPermission: string | null;
    /** 12 欄柵欄；欄位式版型下由「欄寬」決定實際寬度，此值僅供參考 */
    DefaultWidth: number;
    /** 像素；DEMO 中版塊高度由內容決定，此值僅供參考 */
    DefaultHeight: number;
    Enabled: boolean;
    Ord: number;
}

/** SYS_tbCustomHomepageLayout.LayoutStructure */
export interface LayoutStructure {
    columnCount: number;
    /** 頂部滿版區下方的各欄寬度（12 欄柵欄），總和須為 12；不含頂部滿版區 */
    columnWidths: number[];
    description: string;
}

/** SYS_tbCustomHomepageLayout */
export interface HomepageLayout {
    User_No: string;
    LayoutCode: string;
    LayoutName: string;
    LayoutStructure: LayoutStructure;
    Enabled: boolean;
    /** 該使用者的版型排序；DEMO 約定 Ord 最小的啟用版型即為目前套用的版型 */
    Ord: number;
}

/** SYS_tbCustomHomepageLayoutBlock */
export interface HomepageLayoutBlock {
    User_No: string;
    LayoutCode: string;
    BlockCode: string;
    /** 0 = 頂部滿版區（寬 12，所有版型固定）；1～columnCount = 下方欄位 */
    ColumnIndex: number;
    Ord: number;
}

export interface UserHomepage {
    /** 實際資料來源：使用者本人或 'SYSTEM'（尚未自訂時） */
    source: string;
    layouts: HomepageLayout[];
    layoutBlocks: HomepageLayoutBlock[];
}

export const SYSTEM_USER = 'SYSTEM';
/** DEMO 登入者帳號 */
export const DEMO_USER = 'DEMO01';
/** DEMO 登入者擁有的權限（用來示範 RequiredPermission 過濾） */
const DEMO_PERMISSIONS = new Set(['WF_SIGN', 'WF_REPORT']);

const STORAGE_KEY = 'demo.customHomepage';

const blocks: HomepageBlock[] = [
    { BlockCode: 'welcome', BlockName: '歡迎訊息', Description: '問候語、今日日期與常用操作', RequiredPermission: null, DefaultWidth: 12, DefaultHeight: 140, Enabled: true, Ord: 1 },
    { BlockCode: 'stats', BlockName: '統計摘要', Description: '待我簽核、我的申請、未讀公告、今日行程', RequiredPermission: null, DefaultWidth: 12, DefaultHeight: 160, Enabled: true, Ord: 2 },
    { BlockCode: 'workflow-pending', BlockName: '待我簽核', Description: '目前待我簽核的流程清單', RequiredPermission: 'WF_SIGN', DefaultWidth: 8, DefaultHeight: 400, Enabled: true, Ord: 3 },
    { BlockCode: 'announcement', BlockName: '最新公告', Description: '公司公告與各處室訊息', RequiredPermission: null, DefaultWidth: 8, DefaultHeight: 400, Enabled: true, Ord: 4 },
    { BlockCode: 'quick-links', BlockName: '快速連結', Description: '常用申請與功能捷徑', RequiredPermission: null, DefaultWidth: 4, DefaultHeight: 260, Enabled: true, Ord: 5 },
    { BlockCode: 'schedule', BlockName: '今日行程', Description: '今天的會議與活動', RequiredPermission: null, DefaultWidth: 4, DefaultHeight: 260, Enabled: true, Ord: 6 },
    { BlockCode: 'sign-trend', BlockName: '簽核趨勢', Description: '近 7 日送簽與核准件數', RequiredPermission: 'WF_REPORT', DefaultWidth: 4, DefaultHeight: 320, Enabled: true, Ord: 7 },
    { BlockCode: 'resource-request', BlockName: '資源申請', Description: '會議室／公務車／設備預約、用品領用入口與我進行中的申請', RequiredPermission: null, DefaultWidth: 4, DefaultHeight: 320, Enabled: true, Ord: 9 },
    // 示範「無權限的版塊不會出現」：DEMO 使用者沒有 SYS_ADMIN
    { BlockCode: 'system-monitor', BlockName: '系統監控', Description: '伺服器狀態（管理者專用）', RequiredPermission: 'SYS_ADMIN', DefaultWidth: 4, DefaultHeight: 260, Enabled: true, Ord: 8 }
];

// 系統提供的版型範本（使用者可選用；選用後即複製一份成為自己的版型）
const layoutTemplates: Omit<HomepageLayout, 'User_No' | 'Enabled' | 'Ord'>[] = [
    { LayoutCode: '84', LayoutName: '二欄（大-小）', LayoutStructure: { columnCount: 2, columnWidths: [8, 4], description: '二欄布局：大欄（8）-小欄（4）' } },
    { LayoutCode: '48', LayoutName: '二欄（小-大）', LayoutStructure: { columnCount: 2, columnWidths: [4, 8], description: '二欄布局：小欄（4）-大欄（8）' } },
    { LayoutCode: '66', LayoutName: '二欄（均分）', LayoutStructure: { columnCount: 2, columnWidths: [6, 6], description: '二欄布局：均分（6）-（6）' } },
    { LayoutCode: '363', LayoutName: '三欄（小-大-小）', LayoutStructure: { columnCount: 3, columnWidths: [3, 6, 3], description: '三欄布局：小欄（3）-大欄（6）-小欄（3）' } },
    { LayoutCode: '444', LayoutName: '三欄（均分）', LayoutStructure: { columnCount: 3, columnWidths: [4, 4, 4], description: '三欄布局：均分（4）-（4）-（4）' } },
    { LayoutCode: '237', LayoutName: '三欄（小-小-大）', LayoutStructure: { columnCount: 3, columnWidths: [2, 3, 7], description: '三欄布局：小欄（2）-小欄（3）-大欄（7）' } }
];

// 系統預設版型（User_No = 'SYSTEM'），排列比照原本的首頁：歡迎訊息、統計摘要放在頂部滿版區
const systemLayouts: HomepageLayout[] = [{ User_No: SYSTEM_USER, ...layoutTemplates[0]!, Enabled: true, Ord: 1 }];

const systemLayoutBlocks: HomepageLayoutBlock[] = [
    // ColumnIndex = 0：頂部滿版區（寬 12，所有版型固定）
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'welcome', ColumnIndex: 0, Ord: 1 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'stats', ColumnIndex: 0, Ord: 2 },
    // ColumnIndex = 1～2：下方欄位
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'workflow-pending', ColumnIndex: 1, Ord: 1 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'announcement', ColumnIndex: 1, Ord: 2 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'quick-links', ColumnIndex: 2, Ord: 1 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'resource-request', ColumnIndex: 2, Ord: 2 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'schedule', ColumnIndex: 2, Ord: 3 },
    { User_No: SYSTEM_USER, LayoutCode: '84', BlockCode: 'sign-trend', ColumnIndex: 2, Ord: 4 }
];

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function readStorage(): Omit<UserHomepage, 'source'> | null {
    try {
        const raw = localStorage.getItem(`${STORAGE_KEY}.${DEMO_USER}`);
        return raw ? (JSON.parse(raw) as Omit<UserHomepage, 'source'>) : null;
    } catch {
        return null;
    }
}

export const CustomHomepageDemoService = {
    /** 目前使用者可見的版塊：Enabled 且通過 RequiredPermission 檢查，依 Ord 排序 */
    getBlocks(): Promise<HomepageBlock[]> {
        return Promise.resolve(
            blocks
                .filter((b) => b.Enabled && (!b.RequiredPermission || DEMO_PERMISSIONS.has(b.RequiredPermission)))
                .sort((a, b) => a.Ord - b.Ord)
                .map(clone)
        );
    },

    /** 系統提供的版型範本 */
    getLayoutTemplates(): Promise<typeof layoutTemplates> {
        return Promise.resolve(clone(layoutTemplates));
    },

    /** 先查使用者自己的版型；沒有就回退到 SYSTEM（比照 schema 說明的查詢順序） */
    getUserHomepage(): Promise<UserHomepage> {
        const saved = readStorage();
        if (saved && saved.layouts.length > 0) {
            return Promise.resolve({ source: DEMO_USER, ...clone(saved) });
        }
        return Promise.resolve({ source: SYSTEM_USER, layouts: clone(systemLayouts), layoutBlocks: clone(systemLayoutBlocks) });
    },

    /** 儲存使用者的版型與版塊位置（實際 API 應在同一交易內覆寫該使用者的資料列） */
    saveUserHomepage(layouts: HomepageLayout[], layoutBlocks: HomepageLayoutBlock[]): Promise<void> {
        try {
            localStorage.setItem(`${STORAGE_KEY}.${DEMO_USER}`, JSON.stringify({ layouts, layoutBlocks }));
        } catch {
            // DEMO：無法寫入（如私密瀏覽）時僅保留於畫面
        }
        return Promise.resolve();
    },

    /** 刪除使用者自訂資料，回到 SYSTEM 預設 */
    resetUserHomepage(): Promise<void> {
        try {
            localStorage.removeItem(`${STORAGE_KEY}.${DEMO_USER}`);
        } catch {
            // ignore
        }
        return Promise.resolve();
    }
};

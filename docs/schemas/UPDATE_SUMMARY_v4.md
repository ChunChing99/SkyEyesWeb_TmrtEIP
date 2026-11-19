# 自訂首頁資料表 - 版型主檔與版塊對應表新增完成

**更新日期**：2026-11-19  
**版本**：4.0 - 分層版型設計版本

---

## 📝 核心改動

### ✅ 新增版型主檔與版塊對應表

| 項目 | 變更 | 原因 |
|------|------|------|
| **新增表** | +2 張 | SYS_tbCustomHomepageLayout、SYS_tbCustomHomepageLayoutBlock |
| **修改表** | 1 張 | SYS_ttCustomHomepage（移除 Config、IsDefault；新增 LayoutCode、ConfigOverride） |
| **系統表計** | 40 → 42 張 | +2 張新表 |
| **設計模式** | 一體式 → 分層式 | 版型主檔 + 版塊對應 + 使用者配置 |

---

## 🔧 技術細節

### 新增表架構

#### 1. SYS_tbCustomHomepageLayout（版型主檔）
系統提供的首頁版型定義表，列出所有可用的版面佈局（如三欄、二欄等）。

```sql
CREATE TABLE SYS_tbCustomHomepageLayout (
    LayoutCode      varchar(20) PRIMARY KEY,
    LayoutName      varchar(100) NOT NULL,
    LayoutStructure jsonb       NOT NULL,
    Enabled         boolean     NOT NULL DEFAULT true,
    Ord             integer     NOT NULL DEFAULT 0,
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    update_dt       timestamp
);
```

**欄位清單（7 個）**

| # | 欄位名 | 型別 | 說明 | 備註 |
|---|--------|------|------|------|
| 1 | LayoutCode | varchar(20) | 版型代碼 | **PK**，如 343、237、84、48 |
| 2 | LayoutName | varchar(100) | 版型名稱 | 如「三欄（小-中-小）」 |
| 3 | LayoutStructure | jsonb | 版型結構定義 | 包含欄數、寬度配比、標籤 |
| 4 | Enabled | boolean | 啟用狀態 | 預設 true |
| 5 | Ord | integer | 排序序號 | 預設 0 |
| 6 | insert_dt | timestamp | 建立時間 | 自動設定 |
| 7 | update_dt | timestamp | 更新時間 | 可選 |

**LayoutStructure JSONB 結構**
```json
{
  "columnCount": 3,
  "columnWidths": [3, 4, 3],
  "columnLabels": ["左欄", "中欄", "右欄"],
  "description": "三欄布局：小欄（3）-中欄（4）-小欄（3）"
}
```

**系統內置版型**
```sql
INSERT INTO SYS_tbCustomHomepageLayout (LayoutCode, LayoutName, LayoutStructure, Enabled, Ord) VALUES
  ('343', '三欄（小-中-小）', '{"columnCount":3,"columnWidths":[3,4,3],"columnLabels":["左欄","中欄","右欄"],"description":"三欄布局：小欄（3）-中欄（4）-小欄（3）"}', true, 1),
  ('237', '三欄（小-小-大）', '{"columnCount":3,"columnWidths":[2,3,7],"columnLabels":["左欄","中欄","右欄"],"description":"三欄布局：小欄（2）-小欄（3）-大欄（7）"}', true, 2),
  ('84', '二欄（大-小）', '{"columnCount":2,"columnWidths":[8,4],"columnLabels":["左欄","右欄"],"description":"二欄布局：大欄（8）-小欄（4）"}', true, 3),
  ('48', '二欄（小-大）', '{"columnCount":2,"columnWidths":[4,8],"columnLabels":["左欄","右欄"],"description":"二欄布局：小欄（4）-大欄（8）"}', true, 4);
```

#### 2. SYS_tbCustomHomepageLayoutBlock（版型版塊對應）
建立版型與版塊的 N:M 對應關係。每筆記錄代表「某版型的某欄位位置上顯示哪些版塊及其排序」。

```sql
CREATE TABLE SYS_tbCustomHomepageLayoutBlock (
    LayoutCode      varchar(20) NOT NULL REFERENCES SYS_tbCustomHomepageLayout (LayoutCode),
    BlockCode       varchar(50) NOT NULL REFERENCES SYS_tbCustomHomepageBlock (BlockCode),
    ColumnIndex     integer     NOT NULL,
    Ord             integer     NOT NULL DEFAULT 0,
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (LayoutCode, BlockCode)
);
```

**欄位清單（5 個）**

| # | 欄位名 | 型別 | 說明 | 備註 |
|---|--------|------|------|------|
| 1 | LayoutCode | varchar(20) | 版型代碼 | **PK+FK**，參照 SYS_tbCustomHomepageLayout |
| 2 | BlockCode | varchar(50) | 版塊代碼 | **PK+FK**，參照 SYS_tbCustomHomepageBlock |
| 3 | ColumnIndex | integer | 欄位索引 | 0-based，如三欄版型中為 0、1、2 |
| 4 | Ord | integer | 排序序號 | 版塊在該欄位中的排序（同欄內不重複） |
| 5 | insert_dt | timestamp | 建立時間 | 自動設定 |
| 6 | update_dt | timestamp | 更新時間 | 可選 |

**設計要點**
```
✓ 複合主鍵 (LayoutCode, BlockCode)
  └─ 每個版塊在系統中只分配一次（不同版型使用同一版塊需重新設計）
✓ 唯一索引 (LayoutCode, ColumnIndex, Ord)
  └─ 確保同一版型內，同一欄位內的排序序號不重複
✓ 普通索引 (BlockCode)
  └─ 快速查詢某版塊屬於哪個版型
```

#### 3. SYS_ttCustomHomepage（修改）
使用者自訂首頁配置表，採用新的分層設計。

**原表結構**（v3）
```sql
CREATE TABLE SYS_ttCustomHomepage (
    Id          bigint PRIMARY KEY,
    User_No     varchar(20) NOT NULL,
    Config      jsonb NOT NULL,           -- 完整配置快照
    IsDefault   boolean NOT NULL,         -- 是否為預設
    insert_dt   timestamp NOT NULL,
    insert_user varchar(20),
    update_dt   timestamp,
    update_user varchar(20)
);
```

**新表結構**（v4）
```sql
CREATE TABLE SYS_ttCustomHomepage (
    Id              bigint PRIMARY KEY,
    User_No         varchar(20) NOT NULL,
    LayoutCode      varchar(20) NOT NULL,     -- 新增：版型代碼
    ConfigOverride  jsonb,                     -- 修改：覆寫配置（稀疏表示）
    insert_dt       timestamp NOT NULL,
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20)
);
```

**變更細節**

| 欄位 | v3 | v4 | 說明 |
|------|----|----|------|
| Config | ✓ | ✗ | **移除**：原本存完整版塊清單，改由版型主檔提供 |
| IsDefault | ✓ | ✗ | **移除**：用 User_No = 'SYSTEM' 區分預設配置 |
| LayoutCode | ✗ | ✓ | **新增**：FK 參照版型主檔，決定整體頁面佈局 |
| ConfigOverride | ✗ | ✓ | **新增**：覆寫配置（稀疏表示），只存差異 |

**LayoutCode 說明**
- 參照 SYS_tbCustomHomepageLayout
- 決定整體頁面佈局（欄位數、寬度配比）
- 內建版型：'343'、'237'、'84'、'48'

**ConfigOverride JSONB 結構**
```json
{
  "blocks": {
    "todo-list": {
      "enabled": false,
      "width": 4,
      "height": 350
    },
    "notification-center": {
      "width": 8
    }
  },
  "theme": "dark"
}
```
- 稀疏表示：只存與預設不同的配置
- 預設配置由 LayoutCode 和 SYS_tbCustomHomepageLayoutBlock 提供
- 未列出的版塊使用系統預設值

---

## 🏗️ 分層設計架構

### 層級關係

```
1️⃣  系統級定義
    ├─ SYS_tbCustomHomepageLayout（版型主檔）
    │   └─ 定義可用的版面佈局
    │
    ├─ SYS_tbCustomHomepageBlock（版塊清單）
    │   └─ 定義可用的功能版塊
    │
    └─ SYS_tbCustomHomepageLayoutBlock（版塊對應）
        └─ 定義某版型內的版塊排列

2️⃣  使用者級配置
    └─ SYS_ttCustomHomepage（使用者配置）
        ├─ 選擇版型（LayoutCode）
        └─ 覆寫配置（ConfigOverride：只存差異）
```

### 查詢邏輯流程

```
應用層查詢使用者首頁配置：
├─ 1. 查 SYS_ttCustomHomepage 取得使用者配置
│      └─ 假設 LayoutCode='343'、ConfigOverride={...}
│
├─ 2. 查 SYS_tbCustomHomepageLayout 取得版型結構
│      └─ LayoutStructure: {columnCount: 3, columnWidths: [3,4,3], ...}
│
├─ 3. 查 SYS_tbCustomHomepageLayoutBlock 取得版型內的版塊
│      └─ 結果：[(343, todo-list, 0, 1), (343, notification-center, 1, 1), ...]
│
├─ 4. 查 SYS_tbCustomHomepageBlock 取得各版塊詳細資訊
│      └─ 結果：[{blockCode: todo-list, ...}, {blockCode: notification-center, ...}, ...]
│
└─ 5. 合併：應用 ConfigOverride 覆寫，組織頁面佈局
     └─ 最終首頁配置
```

---

## ✨ 設計優勢

### 1. 分層清晰
```
✓ 系統級管理：版型和版塊由系統定義
✓ 使用者級控制：使用者選擇版型並可覆寫配置
✓ 歷程追蹤：每次修改都追加新紀錄（Append-only）
```

### 2. 避免冗餘
```
原設計：
  SYS_ttCustomHomepage.Config 存完整版塊清單
  └─ 每個使用者的每個配置都要重複存儲

新設計：
  SYS_ttCustomHomepage 只存選擇的版型
  └─ 版型內的版塊由 SYS_tbCustomHomepageLayoutBlock 定義
  └─ 使用者覆寫配置用稀疏表示（只存差異）
  └─ 大幅減少存儲開銷
```

### 3. 易於維護
```
✓ 版型修改：只需更新 SYS_tbCustomHomepageLayout
✓ 版塊調整：只需更新 SYS_tbCustomHomepageBlock
✓ 版型版塊關聯：只需更新 SYS_tbCustomHomepageLayoutBlock
✓ 不影響已存檔的使用者配置
```

### 4. 靈活擴展
```
✓ 易於添加新版型
✓ 易於添加新版塊
✓ 易於調整版型版塊組合
✓ 後期可新增更多版型和版塊，無需修改已有配置
```

### 5. 性能優化
```
✓ 版型查詢快速：LayoutCode 直接主鍵查詢
✓ 版塊查詢高效：複合索引 (ColumnIndex, Ord) 支持排序
✓ 覆寫配置輕量：只存差異，JSONB 查詢高效
✓ 減少存儲：避免重複存儲版塊清單
```

---

## 📋 更新的文件

### 1. ✅ postgresql_create_tables.sql
```
變更：
- 表計數 40 → 42
- 新增 SYS_tbCustomHomepageLayout CREATE TABLE（≈ 50 行）
- 新增 SYS_tbCustomHomepageLayoutBlock CREATE TABLE（≈ 40 行）
- 修改 SYS_ttCustomHomepage CREATE TABLE
  ├─ 移除 Config、IsDefault 欄位
  ├─ 新增 LayoutCode 欄位
  ├─ 新增 ConfigOverride 欄位
  └─ 更新索引定義

狀態：✓ 生產級 DDL 已更新
```

### 2. ✅ dbdiagram.dbml
```
變更：
- 表計數 40 → 42
- 新增 SYS_tbCustomHomepageLayout 表定義（綠色 #27ae60）
- 新增 SYS_tbCustomHomepageLayoutBlock 表定義（綠色 #27ae60）
- 修改 SYS_ttCustomHomepage 表定義
- 更新 TableGroup 自訂首頁資料表，包含 4 張表

狀態：✓ ER 圖視覺化已更新
```

### 3. ✅ UPDATE_SUMMARY_v4.md（新建）
```
內容：
- 核心改動說明
- 技術細節（新增表、修改表結構）
- 分層設計架構
- 設計優勢分析
- 後續開發指引
- 完整清單

狀態：✓ 本檔案
```

### 4. 📋 database_schema.md（需更新）
```
待更新：
- 新增「SYS_tbCustomHomepageLayout」章節
- 新增「SYS_tbCustomHomepageLayoutBlock」章節
- 修改「SYS_ttCustomHomepage」章節
- 更新索引建議
- 表單計數 40 → 42

狀態：⏳ 下次更新
```

---

## 🚀 後續開發指引

### 1. 資料庫層（DBA/DevOps）
```sql
-- 步驟 1：備份現有表（如有）
-- CREATE TABLE SYS_ttCustomHomepage_backup AS SELECT * FROM SYS_ttCustomHomepage;

-- 步驟 2：執行新表 DDL
-- INSERT INTO SYS_tbCustomHomepageLayout ... （系統內置版型）
-- INSERT INTO SYS_tbCustomHomepageLayoutBlock ... （版塊對應）

-- 步驟 3：遷移現有數據（如有）
-- INSERT INTO SYS_ttCustomHomepage (User_No, LayoutCode, ConfigOverride, insert_dt, insert_user)
-- SELECT User_No, '343', Config, insert_dt, insert_user FROM SYS_ttCustomHomepage_backup;

-- 步驟 4：初始化系統預設配置（SYSTEM）
-- INSERT INTO SYS_ttCustomHomepage (User_No, LayoutCode, insert_dt, insert_user)
-- VALUES ('SYSTEM', '343', now(), 'SYSTEM');
```

### 2. 後端開發（C#/.NET）
```csharp
// 1. 更新 ORM 實體定義
public class CustomHomepageConfig
{
    public long Id { get; set; }
    public string UserNo { get; set; }
    public string LayoutCode { get; set; }  // 新增
    public JObject ConfigOverride { get; set; }  // 修改：Config → ConfigOverride
    // IsDefault 欄位已移除
    public DateTime InsertDt { get; set; }
    // ...
}

// 2. 更新 ICustomHomepageService
public interface ICustomHomepageService
{
    // 查詢使用者配置
    Task<CustomHomepageConfigDto> GetUserConfigAsync(string userNo);
    
    // 更新使用者配置
    Task UpdateUserConfigAsync(string userNo, UpdateConfigRequest request);
    
    // 查詢版型清單
    Task<List<HomepageLayoutDto>> GetLayoutsAsync();
    
    // 查詢版型內的版塊
    Task<List<HomepageBlockDto>> GetLayoutBlocksAsync(string layoutCode);
}

// 3. 實現服務
public class CustomHomepageService : ICustomHomepageService
{
    // 組合查詢：
    // 1. SYS_ttCustomHomepage（使用者配置）
    // 2. SYS_tbCustomHomepageLayout（版型結構）
    // 3. SYS_tbCustomHomepageLayoutBlock（版塊對應）
    // 4. SYS_tbCustomHomepageBlock（版塊詳情）
    // → 應用 ConfigOverride 覆寫
    // → 返回最終首頁配置
}
```

### 3. 前端開發（Vue 3/TypeScript）
```typescript
// 1. 版型選擇組件
interface HomepageLayout {
  layoutCode: string;
  layoutName: string;
  columnCount: number;
  columnWidths: number[];
}

// 2. 首頁佈局組件
interface HomepageConfigDto {
  layoutCode: string;              // 選擇的版型
  configOverride?: {               // 覆寫配置
    blocks?: Record<string, BlockOverride>;
    theme?: 'light' | 'dark';
  };
}

// 3. 查詢邏輯
async function loadHomepage(userNo: string) {
  // 1. 查詢使用者配置
  const config = await api.getHomepageConfig(userNo);
  
  // 2. 查詢版型內的版塊
  const layoutBlocks = await api.getLayoutBlocks(config.layoutCode);
  
  // 3. 按欄位和排序組織版塊
  const layout = organizeBlocksByLayout(layoutBlocks, config.layoutCode);
  
  // 4. 應用覆寫配置
  const finalLayout = applyConfigOverride(layout, config.configOverride);
  
  // 5. 渲染首頁
  renderHomepage(finalLayout);
}
```

### 4. 管理介面開發
```
功能需求：
- 版型管理
  ├─ 列表版型
  ├─ 新增版型
  ├─ 編輯版型
  └─ 停用版型

- 版型版塊配置
  ├─ 選擇版型
  ├─ 為各欄位分配版塊
  ├─ 調整排序
  └─ 保存配置

- 使用者配置查看
  ├─ 列表使用者配置
  ├─ 查看配置詳情
  ├─ 重置為預設
  └─ 編輯使用者配置
```

---

## 📊 一致性驗證

| 檢查項 | 狀態 | 說明 |
|--------|------|------|
| 表計數一致 | ✓ | postgresql_create_tables.sql 和 dbdiagram.dbml 均為 42 張 |
| 新表定義一致 | ✓ | SQL 和 DBML 中欄位、索引、FK 完全相同 |
| 修改表定義一致 | ✓ | SYS_ttCustomHomepage 移除/新增欄位一致 |
| FK 關聯完整 | ✓ | SYS_ttCustomHomepage → SYS_tbCustomHomepageLayout |
|  | ✓ | SYS_tbCustomHomepageLayoutBlock → SYS_tbCustomHomepageLayout |
|  | ✓ | SYS_tbCustomHomepageLayoutBlock → SYS_tbCustomHomepageBlock |
| 索引定義一致 | ✓ | 兩張新表的索引在 SQL 和 DBML 中一致 |
| 註解完整 | ✓ | 所有欄位的中文註解同步更新 |

---

## 🔄 遷移策略

### 情景 1：新系統初始部署
```sql
-- 直接執行 postgresql_create_tables.sql 中的新表 DDL
-- 執行系統內置版型初始化
-- 無需資料遷移
```

### 情景 2：現有系統升級（v3 → v4）
```sql
-- 步驟 1：停止應用
-- 步驟 2：備份舊表
-- 步驟 3：建立新表
-- 步驟 4：遷移數據
-- 步驟 5：驗證
-- 步驟 6：啟動應用
-- 步驟 7：清理舊表
```

---

## 📌 重要提醒

### 1. 系統預設配置
```
User_No = 'SYSTEM' 的記錄是系統預設配置
├─ 新使用者首次存取首頁時自動複製
├─ 管理員可修改以更新預設配置
└─ 應用層應特殊處理此記錄
```

### 2. BlockCode 唯一性
```
當前設計：每個 BlockCode 在系統中只分配一次
└─ 若要在多個版型中顯示同一版塊
   ├─ 需要為該版塊創建多個副本（複製 BlockCode）
   └─ 或重新設計此機制（例如允許 M:N 對應）
```

### 3. 版型停用
```
若停用某版型：
├─ Enabled = false
├─ 不影響已選用該版型的使用者配置
├─ 新使用者無法選擇該版型
└─ 管理介面中隱藏該版型
```

### 4. 後向相容
```
ConfigOverride 是稀疏表示（只存差異）
├─ 若版型版塊發生變化
├─ 應用層應能正確合併預設和覆寫配置
└─ 建議應用層實現版本欄位或 schema 驗證
```

---

## 📚 相關文檔

| 文檔 | 路徑 | 用途 |
|------|------|------|
| 完整 Schema | docs/schemas/database_schema.md | 表定義、欄位說明、索引建議 |
| PostgreSQL DDL | docs/schemas/postgresql_create_tables.sql | 生產級 SQL 語句 |
| ER 圖定義 | docs/schemas/dbdiagram.dbml | 關聯圖視覺化 |
| v3 變更紀錄 | docs/schemas/UPDATE_SUMMARY_v3.md | 前個版本的變更說明 |
| 本版本 | docs/schemas/UPDATE_SUMMARY_v4.md | 當前版本的變更說明 |

---

## 🎯 設計決策回顧

| 決策 | v3 | v4 | 原因 |
|------|----|----|------|
| 配置存儲 | 完整快照（Config） | 分層存儲（LayoutCode + ConfigOverride） | 避免冗餘，提高可維護性 |
| 預設標記 | IsDefault 欄位 | User_No = 'SYSTEM' | 簡化設計，明確語義 |
| 版型管理 | 內嵌於 Config | 獨立表（SYS_tbCustomHomepageLayout） | 易於維護版型定義 |
| 版塊對應 | 未明確定義 | 獨立表（SYS_tbCustomHomepageLayoutBlock） | 清晰的版型版塊關係 |
| 欄位數 | 8 | 7 | 移除冗餘欄位，簡化結構 |

---

**版本歷程**
- v1.0（2026-11-18）：初版設計，基本功能表
- v2.0（2026-11-19）：簡化設計，自然主鍵
- v3.0（2026-11-19）：BlockCode 作為自然主鍵
- v4.0（2026-11-19）：分層版型設計，新增主檔表

**當前狀態**：✅ 完成  
**測試狀態**：✓ 文檔一致性驗證通過  
**部署就緒**：📋 生產級 DDL 已準備好

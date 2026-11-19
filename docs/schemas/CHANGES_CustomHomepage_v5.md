# 自訂首頁資料表設計變更紀錄 - v5 版本（2026-11-19）

## 概述
本次重大架構調整移除了 Append-only 歷程表 `SYS_ttCustomHomepage`，改採直接配置模式，將系統從「四層架構」簡化為「三層架構」。

## 版本演進歷史
- **v1 (2026-11-18)**：初版設計，引入 SYS_tbCustomHomepageBlock（版塊清單）
- **v2 (2026-11-18)**：簡化 SYS_tbCustomHomepageBlock（刪除冗餘欄位，BlockCode 作為 PK）
- **v3 (2026-11-18)**：新增 SYS_tbCustomHomepageLayout 和 SYS_tbCustomHomepageLayoutBlock，支援版型管理
- **v4 (2026-11-18)** → **v5 (2026-11-19)**：重大調整，刪除舊 SYS_ttCustomHomepage，改用直接配置模式

---

## v4 → v5 重大調整

### 架構變化：「四層」→「三層」

#### 舊架構（v4）：四層架構 + Append-only 歷程
```
1. SYS_tbCustomHomepageBlock
   └─ 系統版塊清單（全局）

2. SYS_tbCustomHomepageLayout
   └─ 系統定義的版型主檔（LayoutCode 為 PK）

3. SYS_tbCustomHomepageLayoutBlock
   └─ 系統版型內的版塊對應關係（LayoutCode, BlockCode 為 PK）

4. SYS_ttCustomHomepage（Append-only 歷程表）
   └─ 使用者配置快照：(User_No, LayoutCode) + ConfigOverride JSON
   └─ 保留完整歷程，應用層查詢最新記錄
```

#### 新架構（v5）：三層架構 + 直接配置
```
1. SYS_tbCustomHomepageBlock
   └─ 系統版塊清單（全局，不變）

2. SYS_tbCustomHomepageLayout
   └─ 使用者版型主檔：(User_No, LayoutCode) 為複合 PK
   └─ 每個使用者擁有自己的版型配置集合
   └─ User_No = 'SYSTEM' 的記錄代表系統預設版型

3. SYS_tbCustomHomepageLayoutBlock
   └─ 使用者版型版塊對應：(User_No, LayoutCode, BlockCode) 為複合 PK
   └─ 每個使用者的每個版型內的版塊對應關係
```

---

## 表結構變更

### 刪除的表

#### `SYS_ttCustomHomepage`
- **原設計目標**：Append-only 歷程表，記錄使用者配置的完整變更歷程
- **刪除原因**：
  1. **簡化設計**：直接配置模式比歷程表更易實現和維護
  2. **性能優化**：無需維護大量歷史記錄和複雜查詢邏輯
  3. **需求清晰**：應用層需求已確認，不需要完整的歷程追蹤
  4. **擴展靈活**：若將來需要審計，可單獨設計審計表，與配置表解耦

### 修改的表

#### 1. `SYS_tbCustomHomepageLayout`

**v4 設計（舊）**
```sql
CREATE TABLE SYS_tbCustomHomepageLayout (
    LayoutCode      varchar(20) PRIMARY KEY,  -- 系統定義的常量
    LayoutName      varchar(100) NOT NULL,
    LayoutStructure jsonb NOT NULL,
    Enabled         boolean NOT NULL DEFAULT true,
    Ord             integer NOT NULL DEFAULT 0,
    insert_dt       timestamp NOT NULL DEFAULT now(),
    update_dt       timestamp
);
```

**v5 設計（新）**
```sql
CREATE TABLE SYS_tbCustomHomepageLayout (
    User_No         varchar(20) NOT NULL,     -- 新增：使用者帳號或 'SYSTEM'
    LayoutCode      varchar(20) NOT NULL,
    LayoutName      varchar(100) NOT NULL,
    LayoutStructure jsonb NOT NULL,
    Enabled         boolean NOT NULL DEFAULT true,
    Ord             integer NOT NULL DEFAULT 0,
    insert_dt       timestamp NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (User_No, LayoutCode),         -- 複合 PK
    FOREIGN KEY (User_No) REFERENCES SYS_tbUser(User_No)
);
```

**主要變更**
| 項目 | v4 | v5 | 說明 |
|------|----|----|------|
| PK | LayoutCode | (User_No, LayoutCode) | 由系統級改為使用者級 |
| 新增欄位 | — | User_No | 多租戶支援 |
| 新增索引 | — | idx_User_No | 快速查詢使用者配置 |
| 語義 | 系統版型清單 | 使用者版型主檔 | 設計理念轉變 |

**使用者案例**
- 系統初始化時創建 `User_No = 'SYSTEM'` 的預設版型
- 新使用者登入時查詢 `SYSTEM` 的預設版型
- 使用者自訂版型時在 `User_No = {自己的帳號}` 下新增記錄

#### 2. `SYS_tbCustomHomepageLayoutBlock`

**v4 設計（舊）**
```sql
CREATE TABLE SYS_tbCustomHomepageLayoutBlock (
    LayoutCode      varchar(20) NOT NULL,
    BlockCode       varchar(50) NOT NULL,
    ColumnIndex     integer NOT NULL,
    Ord             integer NOT NULL DEFAULT 0,
    insert_dt       timestamp NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (LayoutCode, BlockCode),
    FOREIGN KEY (LayoutCode) REFERENCES SYS_tbCustomHomepageLayout(LayoutCode),
    FOREIGN KEY (BlockCode) REFERENCES SYS_tbCustomHomepageBlock(BlockCode)
);

CREATE UNIQUE INDEX uix_sys_tbcustomhomepageblock_layout_col_ord 
    ON SYS_tbCustomHomepageLayoutBlock (LayoutCode, ColumnIndex, Ord);
```

**v5 設計（新）**
```sql
CREATE TABLE SYS_tbCustomHomepageLayoutBlock (
    User_No         varchar(20) NOT NULL,
    LayoutCode      varchar(20) NOT NULL,
    BlockCode       varchar(50) NOT NULL,
    ColumnIndex     integer NOT NULL,
    Ord             integer NOT NULL DEFAULT 0,
    insert_dt       timestamp NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (User_No, LayoutCode, BlockCode),
    FOREIGN KEY (User_No, LayoutCode) REFERENCES SYS_tbCustomHomepageLayout(User_No, LayoutCode),
    FOREIGN KEY (BlockCode) REFERENCES SYS_tbCustomHomepageBlock(BlockCode)
);

CREATE UNIQUE INDEX uix_sys_tbcustomhomepageblock_user_layout_col_ord 
    ON SYS_tbCustomHomepageLayoutBlock (User_No, LayoutCode, ColumnIndex, Ord);
```

**主要變更**
| 項目 | v4 | v5 | 說明 |
|------|----|----|------|
| PK | (LayoutCode, BlockCode) | (User_No, LayoutCode, BlockCode) | 包含使用者維度 |
| 新增欄位 | — | User_No | 使用者帳號 |
| FK 關鍵變更 | FK → Layout(LayoutCode) | FK → Layout(User_No, LayoutCode) | 複合 FK，確保參照一致性 |
| 唯一索引 | (LayoutCode, ColumnIndex, Ord) | (User_No, LayoutCode, ColumnIndex, Ord) | 確保同一使用者版型內無重複排序 |

#### 3. `SYS_tbCustomHomepageBlock`

**無變更**（系統級定義，保持不變）
```sql
CREATE TABLE SYS_tbCustomHomepageBlock (
    BlockCode           varchar(50) PRIMARY KEY,
    BlockName           varchar(100) NOT NULL,
    Description         varchar(500),
    RequiredPermission  varchar(100),
    DefaultWidth        integer NOT NULL DEFAULT 12,
    DefaultHeight       integer NOT NULL DEFAULT 400,
    Enabled             boolean NOT NULL DEFAULT true,
    Ord                 integer NOT NULL DEFAULT 0,
    insert_dt           timestamp NOT NULL DEFAULT now(),
    update_dt           timestamp
);
```

---

## 設計理念變更

### 配置存儲方式

**v4：Append-only 歷程模式**
- 每次修改都產生新紀錄
- 保留完整變更歷史
- 應用層需要「查詢最新紀錄」邏輯
- 資料量隨時間線性增長

**v5：直接配置模式**
- 直接修改配置，無歷程記錄
- 資料表相對精簡
- 應用層無需複雜查詢邏輯
- 若需審計，可單獨設計審計機制

### 預設版型加載流程

**新應用層邏輯**
```
使用者登入首次存取首頁：
  1. 查詢 SYS_tbCustomHomepageLayout WHERE User_No = {使用者帳號}
  2. 若無記錄 → 查詢 User_No = 'SYSTEM' 的預設版型
  3. 根據 LayoutCode 查詢 SYS_tbCustomHomepageLayoutBlock 中的版塊清單
  4. 按 ColumnIndex、Ord 排序，組织前端佈局
```

### 權限檢查邏輯（無變化）
- 應用層在掛載版塊時檢查 `SYS_tbCustomHomepageBlock.RequiredPermission`
- 若使用者無相應權限，隱藏該版塊

---

## 遷移指引

### 資料遷移（若存在舊資料）

若系統已運行 v4 並積累了 SYS_ttCustomHomepage 歷史記錄，遷移策略：

**方案 A：簡單遷移（推薦）**
```sql
-- 1. 從舊 Append-only 表中提取每個使用者的最新配置
INSERT INTO SYS_tbCustomHomepageLayout (User_No, LayoutCode, LayoutName, LayoutStructure, Enabled, Ord, insert_dt)
SELECT DISTINCT ON (User_No) 
       User_No, 
       LayoutCode, 
       '使用者自訂版型' as LayoutName,
       '{"columnCount":3,"columnWidths":[3,4,3]}'::jsonb as LayoutStructure,
       true,
       0,
       insert_dt
FROM SYS_ttCustomHomepage
ORDER BY User_No, insert_dt DESC;

-- 2. 刪除舊表
DROP TABLE SYS_ttCustomHomepage CASCADE;
```

**方案 B：保留審計（若需要完整歷史）**
```sql
-- 創建專用審計表存儲歷史
CREATE TABLE SYS_ttCustomHomepageHistory (
    Id              bigint      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    User_No         varchar(20) NOT NULL,
    LayoutCode      varchar(20) NOT NULL,
    ConfigOverride  jsonb,
    insert_dt       timestamp   NOT NULL,
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20),
    FOREIGN KEY (User_No) REFERENCES SYS_tbUser(User_No)
);

-- 備份舊資料
INSERT INTO SYS_ttCustomHomepageHistory 
SELECT * FROM SYS_ttCustomHomepage;

-- 刪除舊表
DROP TABLE SYS_ttCustomHomepage CASCADE;
```

### 應用層代碼調整

**v4 查詢邏輯（舊）**
```csharp
// 查詢使用者最新的首頁配置
var config = await db.SYS_ttCustomHomepage
    .Where(x => x.User_No == userId)
    .OrderByDescending(x => x.insert_dt)
    .FirstOrDefaultAsync();

if (config == null) {
    // 使用系統預設配置
    config = await db.SYS_ttCustomHomepage
        .Where(x => x.User_No == "SYSTEM")
        .OrderByDescending(x => x.insert_dt)
        .FirstOrDefaultAsync();
}
```

**v5 查詢邏輯（新）**
```csharp
// 查詢使用者的版型配置
var layout = await db.SYS_tbCustomHomepageLayout
    .FirstOrDefaultAsync(x => x.User_No == userId);

if (layout == null) {
    // 使用系統預設版型
    layout = await db.SYS_tbCustomHomepageLayout
        .FirstOrDefaultAsync(x => x.User_No == "SYSTEM");
}

// 查詢版型內的版塊
var blocks = await db.SYS_tbCustomHomepageLayoutBlock
    .Where(x => x.User_No == layout.User_No && x.LayoutCode == layout.LayoutCode)
    .OrderBy(x => x.ColumnIndex)
    .ThenBy(x => x.Ord)
    .ToListAsync();
```

---

## 後續開發影響

### 後端服務

1. **ICustomHomepageService 介面調整**
   - `GetUserLayout(userId)` - 取得使用者版型
   - `SaveUserLayout(userId, layoutCode, blocks)` - 儲存使用者版型
   - `GetDefaultLayout()` - 取得系統預設版型
   - 移除 `GetLatestUserConfig(userId)` - Append-only 表已刪除

2. **驗證邏輯**
   - 驗證使用者有權建立該版型（若需要）
   - 驗證引用的版塊確實存在
   - 驗證使用者有權存取引用的版塊

### 前端應用

1. **首頁加載流程**
   - 調用 `GET /api/homepage/layout` 獲取使用者版型配置
   - 若無自訂版型，自動使用系統預設版型
   - 解析版塊清單，動態載入組件

2. **配置保存流程**
   - 調用 `PUT /api/homepage/layout` 更新版型配置
   - 無需保存歷程，直接覆寫資料

### 資料庫遷移腳本

建議在應用程式啟動或安裝步驟中執行遷移腳本 `migration-v4-to-v5.sql`

---

## 效能影響分析

| 指標 | v4 | v5 | 備註 |
|------|----|----|------|
| 表數量 | 4 | 3 | 減少 1 個表（Append-only 表） |
| 查詢複雜度 | 高 | 低 | 無需「取最新紀錄」邏輯 |
| 寫入頻率 | 中等 | 低 | 無完整歷程記錄 |
| 資料量增長 | 線性 | 相對穩定 | 無累積歷史 |
| 備份空間 | 大 | 小 | 減少歷程資料存儲 |

---

## 相關檔案更新清單

- ✅ `docs/schemas/postgresql_create_tables.sql` - DDL 更新完成
- ✅ `docs/schemas/dbdiagram.dbml` - DBML ER 圖更新完成
- ✅ `docs/schemas/CHANGES_CustomHomepage_v5.md` - 本文件（新建）
- 待完成：`docs/schemas/database_schema.md` - 文檔說明
- 待完成：應用層代碼遷移
- 待完成：資料遷移腳本（若需要）

---

## 附錄：常見問題

### Q1：為什麼刪除 Append-only 表？
**A**：該設計原本用於完整歷程追蹤，但應用需求已確認無需此功能。保持簡化設計，若將來需要審計，可單獨設計，與配置解耦。

### Q2：如何區分系統預設版型和使用者自訂版型？
**A**：通過 `User_No` 欄位區分：
- `User_No = 'SYSTEM'` → 系統預設版型
- `User_No = {使用者帳號}` → 使用者自訂版型

### Q3：新使用者如何獲得首頁配置？
**A**：應用層邏輯：
1. 首次查詢時找不到使用者記錄
2. 自動加載 `SYSTEM` 的預設版型
3. 無需手動初始化

### Q4：如何修改系統預設版型？
**A**：
```sql
UPDATE SYS_tbCustomHomepageLayout
SET LayoutStructure = ..., update_dt = now()
WHERE User_No = 'SYSTEM' AND LayoutCode = '343';
```

### Q5：能否在多個使用者間共享版型？
**A**：當前設計不支援直接共享。若需要，可考慮：
1. 在 `SYSTEM` 下定義多個預設版型
2. 新使用者在初始化時可選擇預設版型
3. 或應用層實現「模板」機制

---

**文檔版本**：v5.0  
**最後更新**：2026-11-19  
**作者**：System Design Team  
**審核狀態**：待審核

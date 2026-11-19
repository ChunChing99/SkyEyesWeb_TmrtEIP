# PostgreSQL DDL 和 DBML 文件生成總結 - v5 版本（2026-11-19）

## 任務完成情況

### ✅ 已完成

1. **PostgreSQL DDL 文件更新** (`docs/schemas/postgresql_create_tables.sql`)
   - ✅ 保留 `SYS_tbCustomHomepageBlock` 表不變（10 個欄位，BlockCode 為 PK）
   - ✅ 修改 `SYS_tbCustomHomepageLayout` 表
     - 添加 `User_No` 欄位（varchar(20), NOT NULL）
     - 修改 PK 為複合鍵 `(User_No, LayoutCode)`
     - 添加 FK `User_No → SYS_tbUser.User_No`
     - 添加索引 `idx_User_No` 以支援快速查詢
   - ✅ 修改 `SYS_tbCustomHomepageLayoutBlock` 表
     - 添加 `User_No` 欄位（varchar(20), NOT NULL）
     - 修改 PK 為複合鍵 `(User_No, LayoutCode, BlockCode)`
     - 修改 FK 為 `(User_No, LayoutCode) → SYS_tbCustomHomepageLayout(User_No, LayoutCode)`
     - 修改唯一索引為 `(User_No, LayoutCode, ColumnIndex, Ord)`
   - ✅ 完全移除 `SYS_ttCustomHomepage` 表（Append-only 歷程表）及所有相關索引和註解

2. **DBML 文件更新** (`docs/schemas/dbdiagram.dbml`)
   - ✅ 更新 `SYS_tbCustomHomepageLayout` 定義
     - 添加 `User_No` 為複合 PK
     - 添加 ref 到 `SYS_tbUser.User_No`
     - 更新欄位註解和索引
     - 保留綠色標記 `#27ae60`
   - ✅ 更新 `SYS_tbCustomHomepageLayoutBlock` 定義
     - 添加 `User_No` 為複合 PK
     - 添加複合 FK ref 到 `SYS_tbCustomHomepageLayout.(User_No, LayoutCode)`
     - 更新索引為 `(User_No, LayoutCode, ColumnIndex, Ord) [unique]`
     - 保留綠色標記 `#27ae60`
   - ✅ 保留 `SYS_tbCustomHomepageBlock` 表定義不變
   - ✅ 完全移除 `SYS_ttCustomHomepage` 表定義

3. **變更記錄文件** (`docs/schemas/CHANGES_CustomHomepage_v5.md`)
   - ✅ 記錄架構調整理由（v4 → v5）
   - ✅ 說明從「四層架構」→「三層架構」的變化
   - ✅ 詳細對比表結構變更（舊 vs 新）
   - ✅ 提供設計理念說明
   - ✅ 包含遷移指引和應用層代碼調整範例
   - ✅ 附錄常見問題解答

---

## 架構變更詳情

### 核心設計變更：四層 → 三層

#### 舊架構（v4）
```
Layer 1: SYS_tbCustomHomepageBlock
         └─ 系統版塊清單（全局）

Layer 2: SYS_tbCustomHomepageLayout (LayoutCode 為 PK)
         └─ 系統定義的版型主檔

Layer 3: SYS_tbCustomHomepageLayoutBlock (LayoutCode, BlockCode 為 PK)
         └─ 系統版型內的版塊對應

Layer 4: SYS_ttCustomHomepage (Id 為 PK, User_No + Append-only)
         └─ 使用者配置快照（歷程表）
```

#### 新架構（v5）
```
Layer 1: SYS_tbCustomHomepageBlock（不變）
         └─ 系統版塊清單（全局）

Layer 2: SYS_tbCustomHomepageLayout (User_No, LayoutCode 為 PK)
         └─ 使用者版型主檔
         └─ User_No = 'SYSTEM' 為系統預設版型

Layer 3: SYS_tbCustomHomepageLayoutBlock (User_No, LayoutCode, BlockCode 為 PK)
         └─ 使用者版型版塊對應
```

### 關鍵改進

| 面向 | v4 | v5 | 優勢 |
|------|----|----|------|
| **架構層級** | 四層（含歷程表） | 三層（直接配置） | 簡化設計，易於維護 |
| **版型歸屬** | 系統全局 | 使用者私有 | 多用戶隔離，配置靈活 |
| **預設版型** | 应用層判斷 | User_No='SYSTEM' | 明確標識，查詢高效 |
| **配置查詢** | 需取最新紀錄 | 直接查詢 | 性能優化，邏輯簡潔 |
| **歷程追蹤** | 內置記錄 | 無（可單獨設計） | 解耦審計，各司其職 |
| **表數量** | 4 表 | 3 表 | 減少複雜性 |

---

## 文件詳情

### 1. `postgresql_create_tables.sql`

**修改的表（2 個）**

#### SYS_tbCustomHomepageLayout
- **新欄位**：User_No (varchar(20), NOT NULL)
- **新 PK**：(User_No, LayoutCode)
- **新 FK**：User_No → SYS_tbUser.User_No
- **新索引**：idx_User_No
- **註解更新**：說明 User_No 可為 'SYSTEM'

#### SYS_tbCustomHomepageLayoutBlock
- **新欄位**：User_No (varchar(20), NOT NULL)
- **新 PK**：(User_No, LayoutCode, BlockCode)
- **修改 FK**：(User_No, LayoutCode) → SYS_tbCustomHomepageLayout(User_No, LayoutCode)
- **修改唯一索引**：(User_No, LayoutCode, ColumnIndex, Ord)

**保留的表（1 個）**

#### SYS_tbCustomHomepageBlock
- 完全不變（10 欄位，BlockCode 為 PK）

**刪除的表（1 個）**

#### SYS_ttCustomHomepage
- 完全移除（包括所有索引和註解）

### 2. `dbdiagram.dbml`

**更新的表定義**
- SYS_tbCustomHomepageLayout：添加 User_No PK、複合 FK
- SYS_tbCustomHomepageLayoutBlock：添加 User_No PK、複合 FK、複合唯一索引
- SYS_tbCustomHomepageBlock：保持不變
- SYS_ttCustomHomepage：完全移除

### 3. `CHANGES_CustomHomepage_v5.md`（新建）

**內容包含**
- 版本演進歷史（v1 → v5）
- 架構變化說明（四層 → 三層）
- 表結構詳細對比
- 設計理念變更說明
- 遷移指引（包括 SQL 腳本和應用層代碼示例）
- 後續開發影響分析
- 效能影響分析表
- 常見問題解答（Q&A）

---

## 驗證清單

✅ **DDL 文件驗證**
- SYS_tbCustomHomepageLayout 有 User_No 欄位和複合 PK
- SYS_tbCustomHomepageLayoutBlock 有 User_No 欄位和複合 PK、複合 FK
- SYS_tbCustomHomepageBlock 保持不變（10 欄）
- SYS_ttCustomHomepage 表已完全移除
- 所有註解已更新
- 所有索引已修正

✅ **DBML 文件驗證**
- SYS_tbCustomHomepageLayout 顯示複合 PK (User_No, LayoutCode)
- SYS_tbCustomHomepageLayoutBlock 顯示複合 PK 和複合 FK
- SYS_tbCustomHomepageBlock 保持不變
- SYS_ttCustomHomepage 表已移除
- 綠色標記 (#27ae60) 保留
- 所有註解已更新

✅ **變更文件驗證**
- v4 → v5 架構變化說明完整
- 表結構對比清晰
- 遷移指引詳細
- 應用層代碼示例提供
- 常見問題解答涵蓋主要疑問

---

**生成日期**：2026-11-19  
**版本**：v5.0  
**狀態**：✅ 完成

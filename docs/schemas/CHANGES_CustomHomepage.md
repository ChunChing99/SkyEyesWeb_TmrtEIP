# 自訂首頁資料表設計變更紀錄

## 概述
為支援「自訂首頁」功能，本次在資料庫 schema 中新增了三個相關資料表：
1. **SYS_tbCustomHomepageBlock** - 自訂首頁功能版塊清單（系統定義，簡化設計）
2. **SYS_ttCustomHomepage** - 使用者自訂首頁配置（使用者配置快照）
3. **SYS_ttCustomHomepageBlockChange** - 使用者首頁版塊操作紀錄表（規劃中）

## 修改日期
- 初版：2026-11-18
- 簡化設計：2026-11-19（刪除冗餘欄位）
- 自然主鍵調整：2026-11-19（BlockCode 作為 PK）

## 修改內容

### 修訂內容（2026-11-19）：BlockCode 作為自然主鍵

#### 主要變更
將 SYS_tbCustomHomepageBlock 表改用 **BlockCode 作為主鍵（自然主鍵設計）**

#### 設計原因
1. **語義清晰**：BlockCode 本身就是唯一的業務標識
2. **簡化設計**：無需維護 Id + UNIQUE(BlockCode) 的冗餘設計
3. **性能最優**：表記錄少（10-20 條），字符串 PK 開銷可忽略
4. **業務穩定**：BlockCode 為系統定義的枚舉值，不可修改

#### 刪除的欄位
- `Id`：流水號（已被 BlockCode PK 取代）
- `Icon`：版塊圖示（可在組件內部定義）
- `Component`：前端組件名稱（冗餘，BlockCode 已對應）
- `ComponentPath`：組件檔案路徑（冗餘，約定固定路徑）
- `RefreshInterval`：自動刷新間隔（應在組件內部定義）
- `ApiEndpoint`：資料來源 API 端點（應在組件內部定義）
- `CacheExpiry`：前端快取有效期（應在組件內部定義）
- `insert_user`：建立人員（系統級別表，無需記錄操作人）
- `update_user`：更新人員（系統級別表，無需記錄操作人）

#### 核心設計原則
- **BlockCode 直接作為 PK**：自然主鍵，業務標識 = 技術主鍵
- **BlockCode 對應 Vue 組件**：約定路徑為 `components/homepage/{BlockCode}.vue`
- **前端自主配置**：組件內部定義圖示、API 端點、刷新策略、快取策略等
- **資料庫簡化**：僅存儲系統層面必須的配置（版塊名稱、尺寸、權限、啟用狀態、排序）

#### 保留的欄位（共 10 欄）
- `BlockCode`：版塊代碼 (PK)
- `BlockName`：版塊名稱
- `Description`：版塊說明
- `RequiredPermission`：存取所需權限
- `DefaultWidth`/`DefaultHeight`：預設尺寸
- `Enabled`：是否啟用
- `Ord`：預設排序
- `insert_dt`/`update_dt`：時間戳

#### 後續影響
- SYS_ttCustomHomepage 中的 Config JSON 存儲 BlockCode（無需變更）
- 應用層引用版塊時直接使用 BlockCode（無需通過 Id）
- 資料表計數調整：11 欄 → 10 欄

---

## 初版修改內容（2026-11-18）

### 1. 文檔修改 (`docs/schemas/database_schema.md`)
      "enabled": true,
      "width": 6,
      "height": 400,
      "order": 1
    },
    {
      "blockId": 2,
      "blockCode": "notification-center",
      "enabled": true,
      "width": 6,
      "height": 400,
      "order": 2
    }
  ],
  "layoutMode": "grid",
  "theme": "light"
}
```

### 核心特性
1. **系統定義 vs 使用者自訂**：
   - `SYS_tbCustomHomepageBlock` 存儲系統內建版塊定義
   - 使用者通過 `SYS_ttCustomHomepage` 選擇版塊及調整配置

2. **歷程管理**：
   - `SYS_ttCustomHomepage` 採 append-only 設計
   - 每次修改都產生新的快照紀錄，保留完整變更歷程
   - 應用層總是查詢該使用者最新紀錄

3. **權限控制**：
   - 版塊級別權限檢查（`RequiredPermission`）
   - 應用層負責在前端組件掛載時驗證

4. **效能優化**：
   - 部分索引支援快速查詢自訂配置
   - JSONB 格式支援高效查詢與更新

## 後續開發指引

### 後端實現
1. 建立 `ICustomHomepageService` 介面，提供以下功能：
   - 查詢使用者的首頁配置（取最新紀錄）
   - 更新首頁配置（驗證版塊存在性與權限後新增紀錄）
   - 查詢系統可用版塊清單

2. 在系統初始化或升級時維護 `SYS_tbCustomHomepageBlock` 中的預設版塊定義

3. 實現「首次存取首頁」時自動生成預設配置的邏輯

### 前端實現
1. 開發前端組件收集首頁配置修改
2. 解析 `Config` JSON，組織版塊顯示
3. 按版塊 `order` 排序，根據 `enabled` 決定顯示/隱藏
4. 優先使用使用者覆寫的尺寸，次之使用版塊預設值

### 版本控制
- 建議在應用層維護 Config JSON schema 版本
- 若結構升級，應提供版本欄位或在應用層做向前相容的解析

## 相關檔案
- 文件定義：[docs/schemas/database_schema.md](./database_schema.md) 第 302-430 行
- DDL 語句：[docs/schemas/postgresql_create_tables.sql](./postgresql_create_tables.sql) 第 425-554 行
- ER 圖（DBML）：[docs/schemas/dbdiagram.dbml](./dbdiagram.dbml)（待更新）

# 資料庫 Schema 說明

> ⚠️ **資料庫引擎：PostgreSQL**：本專案資料庫引擎已由 SQL Server 改為 **PostgreSQL**，下列型別以 PostgreSQL 型別描述。後端查詢執行層已改用 `Application/Common/Infrastructure/Data/clsPostgreDB.cs`（`Npgsql`），程式碼中既有 SQL 已改寫為 PostgreSQL 語法，詳見 `docs/server/README.md` 的「資料庫引擎（PostgreSQL）」章節與 `docs/server/clsPostgreDB.md`。⚠️ 尚未在真正的 PostgreSQL 伺服器上驗證過（本機開發環境無可用的 PostgreSQL 執行個體），僅完成程式碼層級的語法轉換與編譯驗證；已停用的 SQL Server 實作（`clsDapper.cs`）仍保留在專案中供參考，詳見 `docs/server/clsDapper.md`。

## 系統資料表

### SYS_tbMenu (選單資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Type | varchar | 10 | NO | 'app' | 型態 |
| Name | varchar | 20 | YES | - | 節點名稱 |
| Path | varchar | 50 | YES | - | 節點路徑 |
| Ord | integer | - | NO | 0 | 排序 |
| ParentId | integer | - | NO | 0 | 父節點id (FK: SYS_tbMenu.Id) |
| Icon | varchar | 50 | YES | - | Icon路徑 |
| NewWindow | varchar | 1 | NO | 'N' | 是否開新分頁 |
| Enabled | varchar | 1 | NO | 'Y' | 是否啟用 |
| Visible | varchar | 1 | NO | 'Y' | 是否顯示 |
| Global | varchar | 1 | NO | 'N' | 是否為全域 |
| Auth | varchar | 1 | NO | 'Y' | 是否驗證登入的狀態 |
| CreateDate | timestamp | - | NO | now() | 新增時間 |

### SYS_tbPasswordValidationRules (密碼驗證規則表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| RuleName | varchar | 100 | NO | - | 名稱 |
| MinLength | integer | - | NO | 8 | 密碼最小長度 |
| PasswordChangeFrequencyDays | integer | - | NO | 90 | 密碼更新頻率 |
| MinUppercaseLength | integer | - | NO | 1 | 大寫英文最小長度 |
| MinLowercaseLength | integer | - | NO | 1 | 小寫英文最小長度 |
| MinSpecialCharLength | integer | - | NO | 1 | 特殊符號最小長度 |
| MinNumericLength | integer | - | NO | 1 | 數字最小長度 |
| TokenLimit | integer | - | NO | 480 | Token期限(分鐘) |
| MaxFailedLogin | integer | - | NO | 3 | 登入失敗次數上限 |
| AccountLockoutTime | integer | - | NO | 30 | 帳號鎖定時間(分鐘) |
| IsActive | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | YES | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

### SYS_tcModule (模組代碼表)

系統各模組／單據類型的英文代碼清單，供畫面下拉選單與顯示中文名稱使用。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Code | varchar | 10 | NO | - | 模組／單據類型英文代碼（UNIQUE），2~10 碼大寫英數字（如：`DOC`、`WF`、`WFD`） |
| Name | varchar | 50 | NO | - | 中文名稱（如：文件、電子簽核、電子簽核設計） |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **初始資料**：
>
> | Code | Name | Ord |
> |------|------|-----|
> | `DOC` | 文件 | 10 |
> | `WF` | 電子簽核 | 20 |
> | `WFD` | 電子簽核設計 | 30 |
> | `CAL` | 行事曆 | 40 |
> | `RES` | 資源管理 | 50 |
> | `KM` | 知識管理 | 60 |
> | `RPT` | 書表報表 | 70 |
> | `ANN` | 公告 | 80 |
>
> 模組代碼（如 `SYS_tbDelegate.ModuleCode` 的 `WF`）與單據類型碼（如 `SYS_ttIssuedSerialNumber.DocType` 的 `WFD`）共用同一份清單，不另分類。本表**只作為清單**，其他資料表的 `DocType`、`ModuleCode` 欄位**不建立實體 FK** 參照本表，值的合法性仍由應用層驗證；新增模組或單據類型時，除程式碼外也應同步新增本表資料。`Code` 以 `CHECK` 約束限制為 2~10 碼大寫英數字。

### SYS_tcStation (車站代碼表)

捷運車站的名稱、代碼與編號清單，供系統各模組參考（如畫面下拉選單、顯示車站名稱）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Code | varchar | 10 | NO | - | 車站代碼 (PK)，如 `103a` |
| EngineeringCode | varchar | 10 | NO | - | 工程代碼（UNIQUE），如 `G0` |
| Name | varchar | 50 | NO | - | 車站名稱，如 `北屯總站` |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 本表**只作為參考清單**；除 `SYS_tcStationDistance`（站間距離）、`RPT_tt012_PD`（販賣店契約車站）以實體 FK 參照外，日後其他資料表需記錄車站時，以 `Code` 邏輯參照，由應用層驗證。車站不實體刪除，停用改設 `Enabled = false`。PK 為 `Code`（車站代碼）；`EngineeringCode`（工程代碼）以 `UNIQUE` 約束確保不重複。

### SYS_tcStationDistance (車站站間距離表)

每列記錄一組車站之間的距離（公里），供系統各模組參考（如計算延人公里、行駛里程）。距離不分方向，每組車站只存一筆。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| FromStationCode | varchar | 10 | NO | - | 起站代碼 (PK part 1，FK: `SYS_tcStation.Code`)；兩站中代碼較小者 |
| ToStationCode | varchar | 10 | NO | - | 迄站代碼 (PK part 2，FK: `SYS_tcStation.Code`)；兩站中代碼較大者 |
| DistanceKm | numeric | 8,3 | NO | - | 站間距離（公里），須大於 0（`CHECK`），保留 3 位小數（精確到公尺） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(FromStationCode, ToStationCode)`；`CHECK (FromStationCode < ToStationCode)` 規定起站代碼必須小於迄站代碼，因此起迄站不能相同，`A → B` 與 `B → A` 也只能存成同一筆。兩個站碼皆以實體 FK 參照 `SYS_tcStation.Code`，車站有距離資料時不可刪除（車站本來就以 `Enabled = false` 停用、不實體刪除）。
>
> **不分方向**：寫入與查詢時，應用層一律先把兩個站碼排序（較小者為起站），例如查詢 `WHERE FromStationCode = LEAST(@A, @B) AND ToStationCode = GREATEST(@A, @B)`。代碼大小依資料庫字串排序比較，與實際行駛方向無關。

### SYS_ttMenuAccessLog (選單頁面進入紀錄表)

每列記錄一次帳號進入某個選單頁面（`SYS_tbMenu`），供統計各功能使用狀況。由前端路由守衛每次切換頁面時呼叫的 `CmpAuth`（`clsApiBase.MenuAuth.cs`）寫入：Token 驗證與頁面權限檢查皆通過後，以傳入的 `path` 比對 `SYS_tbMenu.Path`（僅 `Type = 'app'`），找到對應選單才寫入一列；比對不到的路徑（如 `/login`、首頁）不記錄。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | - | 流水號 (PK) |
| MenuId | integer | - | NO | - | 選單id（邏輯上參照 `SYS_tbMenu.Id`，不建立強制 FK，詳見下方「關聯說明」） |
| Path | varchar | 50 | NO | - | 進入時的頁面路徑快照（長度同 `SYS_tbMenu.Path`）；選單日後改路徑或刪除時，歷史紀錄仍可辨識 |
| User_No | varchar | 20 | NO | - | 帳號（邏輯上參照 `SYS_tbUser.User_No`，不建立強制 FK） |
| AccessTime | timestamptz | - | NO | now() | 進入時間 |

> **寫入原則**：append-only，只新增不修改；不去重，每進入一次即一列（同一帳號重新整理或再次切回同一頁也會記錄）。進入次數、使用人數、最近使用時間等統計於查詢時以 `GROUP BY MenuId`／`User_No` 計算。寫入失敗不影響頁面權限驗證結果。
>
> **現況**：`CmpAuth` 的「頁面權限」區塊尚未實作，目前只要 Token 有效即視為通過並寫入；頁面權限實作後，應維持「權限檢查通過後才寫入」的順序。管理員切換帳號期間（Token 帶有 `ActorUser_No`）不寫入本表，見 `SYS_ttImpersonation` 的「切換期間唯讀」。資料量隨使用次數成長，可依 `AccessTime` 由排程（比照 `TaskDeleteLog`）定期清理舊資料。

## 編碼/序號管理資料表

各模組（表單、電子簽核、知識管理…）產生單據編號、圖檔編號時，統一透過此紀錄表發號，而非各模組自行 `DateTime.Now.ToString()` 拼字串；對應的發號服務規劃放在 `Application/Common` 底下（介面命名 `ICodeGeneratorService`，尚未實作）。

編碼格式樣板（如 `{DocType}-{OrgCode}-{Date}-{Seq}`）、補零位數等「規則」**不做成資料庫可配置項目，改由程式碼（常數/小型 enum 或 dictionary）定義**，理由：新增一個模組/單據類型本來就得改程式碼，格式規則沒有理由脫離程式碼獨立存在；目前也沒有規劃對應的後台設定畫面，做成 DB 配置只是多一張沒人會用的表，還多一處「DB 配置 vs 程式碼常數」的真相來源風險。（`DocType` 的代碼與中文名稱清單另見 `SYS_tcModule`，僅供畫面顯示，不含格式規則、也不以 FK 約束本表。）`PeriodKey` 的歸零週期統一固定為「日」，格式固定為 `YYYYMMDD`，不再依模組彈性調整為 `YYYY`/`YYYYMM`，避免同一欄位長度隨模組不同而變動。

> **編號字串格式**：`{DocType}-{OrgCode}-{YYYYMMDD}-{Seq}`，各模組共用以下規則：
> - `Seq` 左補零至 **4 碼**（`1` → `0001`）；超過 `9999` 時依實際位數顯示（`10000`），不截斷。
> - 允許不分部門的模組（如 `DOC`）`OrgCode` 為空字串時，**省略該段及其連字號**，不產生 `--`；`OrgCode` 為必要欄位的模組（如 `WFD` 流程定義的歸屬組織）則一律有此段。
> - `OrgCode` 一律取自 `SYS_tbOrg.SysCode`（本系統自訂單位代號，最長 10 碼），不使用人事系統代碼 `SYS_tbOrg.Code`；下層單位的 `SysCode` 可為 `NULL`，此時沿 `ParentId` **往上找最近一個有設定 `SysCode` 的上層單位**，以其值作為 `OrgCode`（例：某組未設定、其所屬課為 `RD`，則該組發出的編號為 `RD`）；直到頂層（`ParentId = 0`）都找不到時，需要組織段的模組由發號服務**拒絕發號**並提示管理者先設定，不退回空字串。
>
> | DocType | OrgCode | PeriodKey | Seq | 編號 |
> |---------|---------|-----------|-----|------|
> | `PA` | `RD` | `20260911` | 42 | `PA-RD-20260911-0042` |
> | `DOC` | `''` | `20260702` | 1 | `DOC-20260702-0001` |
> | `WFD` | `IT` | `20260702` | 1 | `WFD-IT-20260702-0001` |
> | `WFD` | `HR` | `20260702` | 12345 | `WFD-HR-20260702-12345` |
>
> 因 `PeriodKey` 固定 8 碼數字，省略 `OrgCode` 段後仍可明確拆解，且段數不同的編號不會互相重複。`SYS_ttIssuedSerialNumber.IssuedCode` 由應用層依此規則組字串；`DOC_tbDocument.DocumentId`、`WF_tbDefine.DefineId`、`WF_ttProcess.Id` 等由 PK 四欄計算的衍生欄位，資料庫計算式也採用同一規則，確保與 `IssuedCode` 一致。

### SYS_ttIssuedSerialNumber (已發行序號紀錄表)

不是計數器，而是**每發行一個號碼就是一列**：

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 10 | NO | - | 業務/單據類型碼 (PK)，2~10 碼，如 `PA`（採購單）、`DRAW`（工程圖紙）、`LEAVE`（請假單）；代碼清單見 `SYS_tcModule`（不建立 FK） |
| OrgCode | varchar | 10 | NO | '' | 發起組織/部門代碼 (PK)，取自 `SYS_tbOrg.SysCode`，選填，如 `HQ`、`RD`、`TC`；不分部門的模組留空字串（哨兵值，比照 `SYS_tbMenu.ParentId=0` 慣例，非 NULL 以維持複合主鍵可用） |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，固定 8 碼，格式統一為 `YYYYMMDD`（每日歸零重新編號） |
| Seq | integer | - | NO | - | 動態流水號 (PK)，本次實際發出的號碼 |
| IssuedCode | varchar | 50 | NO | - | 完整編號字串，如 `PA-RD-20260911-0042`；保留當時實際發出的樣子，即使日後格式樣板改變也不影響已發行的歷史紀錄 |
| IssuedUser_No | varchar | 20 | YES | - | 開立帳號；邏輯參照 `SYS_tbUser.User_No`（比照 `SYS_ttLog.User_No` 慣例，背景排程觸發時可為空，不建立強制 FK） |
| IssuedTime | timestamp | - | NO | now() | 發行時間 |

PK 為 `(DocType, OrgCode, PeriodKey, Seq)` 四欄複合鍵——直接對應編碼規則的四段組成，同一個號碼不可能被插入兩列，**由資料庫本身的主鍵約束物理上保證不會重複發放**，不再依賴應用層正確執行原子遞增。這張表本身就是完整的發行歷程，`IssuedUser_No`/`IssuedTime` 逐筆記錄「誰在何時拿到哪個號碼」，不需要再另外查 `SYS_ttLog` 拼湊。

> **取號方式**：沒有另外維護的計數器，取下一個號碼時查詢目前週期已發過的最大 `Seq`、加 1、嘗試插入；若與其他並發請求衝突（`ON CONFLICT DO NOTHING` 沒有插入任何列）就重試一次：
> ```sql
> INSERT INTO SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq, IssuedCode, IssuedUser_No, IssuedTime)
> SELECT @DocType, @OrgCode, @PeriodKey,
>        COALESCE(MAX(Seq), 0) + 1,
>        @IssuedCodeTemplate, -- 應用層依補零規則組出的完整編號字串
>        @User_No,
>        now()
> FROM SYS_ttIssuedSerialNumber
> WHERE DocType = @DocType AND OrgCode = @OrgCode AND PeriodKey = @PeriodKey
> ON CONFLICT (DocType, OrgCode, PeriodKey, Seq) DO NOTHING
> RETURNING Seq;
> ```
> 若 `RETURNING` 沒有回傳任何列，代表跟別的並發請求撞號，應用層重新執行同一句語句即可（此時會看到剛剛那筆已提交的資料，重新算出下一個號碼）。`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK 索引的前綴，`MAX(Seq)` 是有索引支援的範圍掃描，不是全表掃描，效能無虞；目前規模也不需要 Redis 等額外元件。
>
> **斷號/補號原則**（設計指引，非資料庫強制）：正式簽核/會計類單據採「不可跳號、不可補號」——即使單據作廢，已發出的編號依然佔用，只在對應業務單據上把狀態改為「已作廢」，藉此維持稽核軌跡完整；草稿階段不應呼叫發號服務取得正式編號，應先用暫時識別碼，待正式送出時才呼叫 `ICodeGeneratorService` 取得正式編號。

## 文件檔案管理資料表

### DOC_tbDocument (表單／文件主檔)

每筆代表一份表單或文件；檔案本體存放於檔案儲存服務，資料庫保存文件資訊及各版本的儲存位置。文件編號沿用 `SYS_ttIssuedSerialNumber`，`DocType` 固定為 `'DOC'`；`DocumentId` 為四欄複合 PK 串接而成的衍生唯一鍵。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'DOC' | 文件類型碼 (PK)，固定為 `'DOC'` |
| OrgCode | varchar | 10 | NO | '' | 組織／部門代碼 (PK)，取自 `SYS_tbOrg.SysCode`；不分部門時為空字串 |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，格式 `YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| DocumentId | varchar | 40 | NO | (計算欄位) | 由前四欄依「編號字串格式」自動計算產生（如 `DOC-RD-20260702-0001`；Seq 補零 4 碼、空 OrgCode 省略該段），並建立 `UNIQUE` 約束 |
| DocumentName | varchar | 100 | NO | - | 表單／文件名稱 |
| Description | varchar | 500 | YES | - | 文件說明 |
| LatestVersionNo | integer | - | YES | - | 目前主要發行版本號 (與 `DocumentId` 組成 FK: `DOC_ttDocumentVersion.(DocumentId, VersionNo)`)；尚未發行時為 `NULL` |
| Enabled | boolean | - | NO | true | 是否啟用 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)`，並以相同四欄參照 `SYS_ttIssuedSerialNumber`；`DocumentId` 是供版本表使用的衍生唯一鍵。`LatestVersionNo` 指向目前主要發行版本，尚無已發行版本時為 `NULL`。發布版本與更新主檔指標應在同一交易內完成；應用層須確認指標指向的版本已發行，且為該文件最新的已發行版本。

### DOC_ttDocumentTag (文件關鍵字標籤表)

每列記錄一份文件的一個關鍵字標籤；同一份文件可有多筆標籤。標籤名稱只在同一份文件內保持唯一，不另建共用標籤主檔。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocumentId | varchar | 40 | NO | - | 所屬文件代碼 (PK，FK: `DOC_tbDocument.DocumentId`) |
| TagName | varchar | 50 | NO | - | 文件關鍵字／標籤名稱 (PK)，同一文件內不可重複且不可為空白 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |

> PK 為 `(DocumentId, TagName)`，建立文件到標籤的一對多關聯；刪除文件前須先刪除其標籤列，資料庫不設定級聯刪除。`TagName` 僅在同一文件內唯一；不同文件可重複使用相同標籤。以 `TagName` 建立索引，供依關鍵字搜尋文件。

### DOC_ttDocumentVersion (檔案版本紀錄表)

每列代表一個文件版本。版本發行後視為歷程資料，不覆寫已發行檔案；新版本另新增一列，再更新 `DOC_tbDocument.LatestVersionNo`。`StorageKey` 指向檔案儲存服務中的檔案，不將二進位內容存入此表。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocumentId | varchar | 40 | NO | - | 所屬文件代碼 (PK，FK: `DOC_tbDocument.DocumentId`) |
| VersionNo | integer | - | NO | - | 文件版本號 (PK)，由 1 起算 |
| FileName | varchar | 255 | NO | - | 原始檔名 |
| StorageKey | varchar | 500 | NO | - | 檔案儲存服務中的物件鍵或路徑 |
| ContentType | varchar | 100 | YES | - | MIME 類型 |
| FileSize | bigint | - | NO | 0 | 檔案大小 (bytes) |
| Sha256 | varchar | 64 | NO | - | 檔案內容 SHA-256 雜湊值 |
| Published_dt | timestamp | - | YES | - | 發行時間；`NULL` 表示草稿，非 `NULL` 表示已發行 |
| Published_user | varchar | 20 | YES | - | 發行人員 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後修改時間 |
| update_user | varchar | 20 | YES | - | 最後修改人員 |

> PK 為 `(DocumentId, VersionNo)`；`DocumentId` 參照 `DOC_tbDocument.DocumentId`。`VersionNo` 必須大於 0，`FileSize` 不得小於 0。草稿可編輯；已發行版本不可覆寫或刪除，修改時須新增版本。`LatestVersionNo` 與版本列間的複合 FK 保證指向同一份文件的既有版本；是否已發行及是否為最新已發行版本，由應用層在發布交易中驗證。

### DOC_ttDocumentLog (文件操作紀錄表)

每列記錄一次針對單一文件的操作結果，包括成功、權限拒絕及執行失敗；支援公開文件的匿名瀏覽及系統背景操作。本表為規劃，尚未串接文件功能。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| DocumentId | varchar | 40 | YES | - | 文件代碼；失敗且無法取得代碼時可為 `NULL`，不建立 FK |
| VersionNo | integer | - | YES | - | 操作的文件版本；未涉及或無法確認版本時為 `NULL`，須大於 0 |
| Action | varchar | 20 | NO | - | `CREATE`、`UPDATE`、`VIEW`、`DOWNLOAD`、`DELETE` 或 `PUBLISH` |
| Result | varchar | 10 | NO | - | `SUCCESS`、`DENIED`（權限拒絕）或 `ERROR`（其他失敗） |
| ActorType | varchar | 10 | NO | - | `USER`、`ANONYMOUS` 或 `SYSTEM` |
| ActorUser_No | varchar | 20 | YES | - | 實際操作者帳號；`USER` 必填，其餘為 `NULL` |
| EffectiveUser_No | varchar | 20 | YES | - | 操作時使用的帳號；`USER` 必填，一般操作與實際操作者相同 |
| ImpersonationId | bigint | - | YES | - | 管理員切換帳號時對應 `SYS_ttImpersonation.Id`，僅邏輯關聯 |
| EventTime | timestamptz | - | NO | clock_timestamp() | 伺服器記錄時間 |
| RequestId | varchar | 100 | YES | - | 請求追蹤識別碼；背景操作可為 `NULL` |
| ClientIp | inet | - | YES | - | 請求來源 IP；背景操作可為 `NULL` |
| UserAgent | text | - | YES | - | 請求 User-Agent；背景操作可為 `NULL` |
| Detail | jsonb | - | YES | - | 經過濾的操作摘要，必須是 JSON 物件 |

> **操作範圍**：`CREATE` 建立文件或版本；`UPDATE` 修改文件資料或草稿；`VIEW` 瀏覽文件明細或預覽檔案；`DOWNLOAD` 下載檔案（管理員切換帳號期間一律禁止，見 `SYS_ttImpersonation`）；`DELETE` 刪除文件或草稿版本；`PUBLISH` 發行版本。已發行版本仍不可覆寫或刪除。文件清單查詢不視為個別文件的 `VIEW`；直接存取各文件時才記錄。多文件操作應對每個目標分別記錄結果。
>
> **關聯與稽核**：文件、版本、帳號及切換紀錄均為邏輯關聯，不建立 FK，以保留刪除後、建立失敗或目標不存在的紀錄。成功操作必須有 `DocumentId`；填寫版本時也必須有 `DocumentId`。`USER` 一般操作的兩個帳號相同；管理員切換操作時分別記錄實際管理員、目標帳號及 `ImpersonationId`，由應用層驗證與切換紀錄一致。匿名與系統操作不得填寫帳號及切換紀錄。`Detail` 可記錄變更欄位名稱或錯誤代碼，不存文件內容、Token、密碼、完整請求資料或其他敏感資料；限制查閱權限，來源 IP 只信任伺服器及已設定的反向代理。
>
> **寫入原則**：本表為 append-only，資料庫 trigger 拒絕 `UPDATE`／`DELETE`；應用程式資料庫角色只授予所需 `INSERT`／`SELECT`，不得授予 `TRUNCATE`。需保存期限或清理時應另訂受控的稽核保留程序。成功的資料庫修改及其紀錄應在同一交易提交；失敗或拒絕事件須在業務交易回滾後另行持久化。檔案儲存與資料庫不在同一交易，後續實作須處理跨系統失敗與補償，避免誤記成功；瀏覽／下載成功代表伺服器完成回應，不保證使用者實際閱讀。寫入失敗不得靜默忽略，應明確記錄錯誤並依操作階段拒絕或回報失敗。

### DOC_ttDocumentAttachment (文件附件關聯表)

關聯文件的特定版本與任意模組的業務資料，支援同一文件版本供多筆業務資料引用，也支援一筆業務資料附加多個文件版本。`BizTableName`／`BizDataId` 是多型關聯，因目標資料表不固定而不建立實體 FK；`BizDocNo` 僅供顯示或查詢，不作為關聯鍵。附件固定指向版本，避免文件新增版本後回溯改變既有簽核或業務資料所引用的檔案內容。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocumentId | varchar | 40 | NO | - | 文件代碼 (PK，與 `VersionNo` 組成 FK: `DOC_ttDocumentVersion.(DocumentId, VersionNo)`) |
| VersionNo | integer | - | NO | - | 附加的文件版本 (PK) |
| BizTableName | varchar | 100 | NO | - | 業務資料表名稱；由程式碼定義，非資料庫 FK |
| BizDataId | varchar | 50 | NO | - | 業務資料主鍵 ID，以文字儲存；由應用層依 `BizTableName` 解析 |
| BizDocNo | varchar | 50 | YES | - | 業務單號快照，僅供顯示或查詢，不作為關聯鍵 |
| Attached_dt | timestamp | - | NO | now() | 建立附件關聯時間 |
| Attached_user | varchar | 20 | YES | - | 建立附件關聯人員 |

> PK 為 `(DocumentId, VersionNo, BizTableName, BizDataId)`，避免同一文件版本重複關聯同一筆業務資料；複合 FK `(DocumentId, VersionNo)` 參照 `DOC_ttDocumentVersion`。解除附件時刪除關聯列，不刪除文件或版本檔案；`DOC_ttDocumentLog` 目前不記錄附件關聯的解除，若需稽核此操作應另行擴充。

### DOC_ttDocumentPermission (文件存取權限表)

每列代表一份文件對一種授權對象及權限層級的允許規則。`PUBLIC` 表示對所有人公開讀取（包含未登入者），僅可讀取已發行版本；`USER`／`GROUP`／`ORG` 則可將文件部份公開給指定使用者、群組或組織；多筆授權採 **OR** 判斷，沒有規則時預設拒絕。`EDIT` 權限隱含 `READ`；公開對象僅允許 `READ`。組織授權包含指定組織及其下層組織，群組授權依使用者所屬任一啟用群組比對（多群組權限取聯集，見 `SYS_tbUserGroup`）。此表控制文件內容的讀取／編輯，不授予修改權限規則的能力，也不代表可覆寫已發行版本；已發行檔案仍須新增版本。

**權限設定規則：**
1. 由文件主檔新建檔案時，預設加入權限的帳號為新增人員（`insert_user`）。
2. 由電子簽核流程附檔加入的檔案，不加上權限規則，但檔案也不公開不發行，仍可在電子簽核中瀏覽。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| DocumentId | varchar | 40 | NO | - | 文件代碼 (FK: `DOC_tbDocument.DocumentId`) |
| TargetType | varchar | 10 | NO | - | 授權對象類型：`PUBLIC`／`USER`／`GROUP`／`ORG` |
| User_No | varchar | 20 | YES | - | `TargetType=USER` 時的使用者帳號 (FK: `SYS_tbUser.User_No`) |
| UserGroup_id | integer | - | YES | - | `TargetType=GROUP` 時的群組 id (FK: `SYS_tbGroup.Id`) |
| Org_id | integer | - | YES | - | `TargetType=ORG` 時的組織 id (FK: `SYS_tbOrg.Id`)，授權包含下層組織 |
| PermissionLevel | varchar | 10 | NO | - | 權限層級：`READ` 或 `EDIT`；`EDIT` 隱含 `READ` |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> PK 為 `Id`；`TargetType` 與唯一對應目標欄位由 `CHECK` 約束確保一致，`PUBLIC` 規則不得填入目標欄位且只可授予 `READ`。同一文件、對象及權限層級不得重複授權（以部分唯一索引限制）。應用層須在每個讀取／編輯入口執行伺服器端檢查；任何符合的 `EDIT` 規則同時允許讀取，沒有符合規則時拒絕存取。

## 人事組織資料表

人員、單位與職級的關係統一記錄在 `SYS_tbUserPosition`（人員任職資料表）：一筆任職代表「某人在某單位擔任某職級」，一人可有多筆任職以表達兼任部門／職級；單位主管亦以任職列的 `IsManager` 標示，不在 `SYS_tbOrg`／`SYS_tbUser` 另存主管欄位。

### SYS_tbOrg (組織資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Code | varchar | 20 | YES | - | 組織代碼（可對應人事系統組織代碼） |
| SysCode | varchar | 10 | YES | - | 系統代號：本系統自訂的單位代號，與人事系統 `UnitNo`（`Code`）分開；有值時全表 `UNIQUE`；由本系統維護，人事同步不得覆寫；各模組編號的 `OrgCode` 段即取此值（長度配合 `OrgCode` 為 10 碼）；下層單位可為 `NULL`，取號時沿用最近一個有值的上層單位 `SysCode`；不可為 `GLOBAL`（不分大小寫，保留給書表全域編號，CHECK 約束 `ck_sys_tborg_syscode_not_global`） |
| Name | varchar | 50 | NO | - | 組織名稱 |
| ParentId | integer | - | NO | 0 | 父組織id (邏輯上參照 SYS_tbOrg.Id；0 代表頂層組織，比照 SYS_tbMenu.ParentId 慣例，不建立強制 FK) |
| OrgLevel | smallint | - | NO | - | 單位層級：1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級；數值越小層級越高，`CHECK (OrgLevel BETWEEN 1 AND 7)`；由人事系統 `UnitLevel` 換算，見下方說明 |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 單位主管不存於本表，以 `SYS_tbUserPosition.IsManager` 標示（見下方 `SYS_tbUserPosition`）；因此本表與 `SYS_tbUser` 之間沒有循環相依。
>
> **與人事系統單位資料的對應**：
>
> | 人事系統欄位 | 本系統欄位 | 說明 |
> |---|---|---|
> | `UnitNo`（如 `L1210`） | `Code` | 單位編號 |
> | `UnitName`（如 `維修處/車輛廠/檢修組`） | `Name` | 單位名稱 |
> | `UpUnit` | `ParentId` | 以上層單位編號找到對應的 `Id`；無上層（如董事長室）為 `0` |
> | `UnitLevel` | `OrgLevel` | 換算規則見下表 |
> | （無） | `SysCode` | 本系統自訂代號，不由人事系統帶入；同步新增時為 `NULL`，由管理者設定，之後同步不得覆寫 |
> | `UnitManager` | `SYS_tbUserPosition.IsManager` | 主管寫為該單位一筆 `IsManager = true` 的任職；同一人主管多個單位（如一人兼任處長與其下某課課長）時各寫一筆 |
>
> **`ParentId` 循環防護**：本系統各處沿 `ParentId` 往上尋找時都不限層數、直到頂層（`ParentId = 0`），包括「主管認定」、`INITIATOR_MGR`／`INITIATOR_UPPER_MGR` 解析、資源申請審核人、編號 `OrgCode` 取上層 `SysCode`。`ParentId` 未建立 FK，資料錯誤時可能形成循環，導致往上尋找無法結束，因此分兩層防護：
>
> 1. **寫入時阻擋**：人事同步與管理者維護組織時，`ParentId` 須為 `0` 或既有單位的 `Id`，不可為本身，也不可指到自己的下層單位（即沿新的 `ParentId` 往上，不得回到本單位）。違反的單位不寫入，由同步程序記錄錯誤，或由畫面提示管理者；同步時其他單位照常寫入。
> 2. **尋找時偵測**：往上尋找時記錄已走過的單位 `Id`，遇到已走過的單位（循環），或 `ParentId` 指向不存在的單位（斷鏈），立即停止並視為**組織資料異常**，寫入錯誤記錄供資訊部門處理。不以層數上限判斷。
>
> 組織資料異常**不視為「找不到」**，以免資料錯誤時簽核關卡被靜默跳過：
>
> - **電子簽核**：發起送出、簽核推進或退件時，解析遇到異常就整筆交易回復，畫面提示「組織資料異常，請洽資訊部門」，流程維持原狀，待資料修正後再操作。
> - **資源申請**：拒絕送出。
> - **編號**：比照「直到頂層都找不到」，拒絕發號。
>
> **`OrgLevel` 分級與換算規則**：人事系統的 `UnitLevel` 將處與董事長室、總經理室、副總經理室同列為 1，簽核設定無法區分處長、副總經理與總經理，因此本系統另行分為 7 級（層級名稱由應用程式以常數定義，如設定畫面顯示「處級主管」；日後增加層級須同步修改 `CHECK` 約束與程式常數）：
>
> | 人事 `UnitLevel` | 單位 | `OrgLevel` |
> |---|---|---|
> | 1 | 董事長室（A1000） | 1 董事長級 |
> | 1 | 總經理室（B1000） | 2 總經理級 |
> | 1 | 副總經理室（B2000、B4000） | 3 副總經理級 |
> | 1 | 各處、稽核室（B3000） | 4 處級 |
> | 2 | 課、廠、中心 | 5 課級 |
> | 3 | 組、段 | 6 組級 |
> | 4 | 股 | 7 股級 |
>
> - `UnitLevel` 2～4 可直接換算（加 3）；`UnitLevel` 1 的單位須依單位性質設定，人事同步新增時預設為 4（處級），室級單位由管理者調整，之後同步不得覆寫。
> - `OrgLevel` 是層級等級，不是樹狀深度：往上找某級主管時比對層級數值，不計算往上幾層。例如稽核室直屬董事長室，仍為 4（處級）。
> - `INITIATOR_UPPER_MGR` 依此欄位找發起部門往上某一級的主管（見 `WF_tbDefineNodeApprover`「簽核對象類型與解析規則」）。

### SYS_tcRank (職級代碼表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Code | varchar | 20 | NO | - | 職級編號（UNIQUE），對應人事系統 JobNO，格式「大類.序號」（如：`100.010`） |
| Name | varchar | 50 | NO | - | 職級名稱，對應人事系統 JobName（如：董事長、正工程師兼課長、暫代站長） |
| Level | integer | - | NO | 0 | 排序／分類顯示用數值；**不作為簽核層級判斷依據**（職級大類與實際職權高低並非一致，主管關係以 `SYS_tbUserPosition.IsManager` 為準） |
| Enabled | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> `SYS_tcRank` 是「命名規則」中 `SYS_tc`（系統代碼表）前綴的第一個實例。資料依人事系統職級清單原樣同步：兼任職稱（如「董事長兼總經理」）與代理／暫代職稱（如「代理課長」「暫代站長」）各自為一筆職級，不拆成多筆任職。`Code` 為固定格式 `999.999`，依字串排序即為人事系統排序。

### SYS_tbUserPosition (人員任職資料表)

一筆代表「某人在某單位擔任某職級」；一人可有多筆有效任職以表達兼任部門／職級，其中恰一筆為主要任職。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| User_No | varchar | 20 | NO | - | 人員帳號 (FK: SYS_tbUser.User_No) |
| Org_id | integer | - | NO | - | 任職單位id (FK: SYS_tbOrg.Id) |
| Rank_id | integer | - | NO | - | 職級id (FK: SYS_tcRank.Id) |
| IsPrimary | boolean | - | NO | false | 是否為主要任職；同一人同期間僅能有一筆 |
| IsManager | boolean | - | NO | false | 是否為該單位（`Org_id`）主管；同一單位同期間僅能有一位 |
| StartDate | date | - | YES | - | 任職起日；`NULL` 表示不限 |
| EndDate | date | - | YES | - | 任職迄日（含當日）；`NULL` 表示仍在任 |
| Ord | integer | - | NO | 0 | 排序（同一人多筆任職的顯示順序） |
| Enabled | boolean | - | NO | true | 是否有效；誤建或作廢時設為 `false`。正常卸任請填 `EndDate` 並保留 `Enabled = true` 以留存歷史 |
| DataSource | varchar | 10 | NO | 'SYSTEM' | 資料來源：`SYSTEM`（系統內人工建立／維護）／`SYNC`（人事系統介接同步寫入）；`CHECK (DataSource IN ('SYSTEM', 'SYNC'))` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **約束**：`CHECK (StartDate IS NULL OR EndDate IS NULL OR EndDate >= StartDate)`。以下三項以 `EXCLUDE USING gist`（需 `btree_gist`）搭配 `daterange(StartDate, EndDate, '[]')`（`NULL` 視為無界）限制 `Enabled = true` 的任職期間不得重疊：
> - 同一人、同一單位、同一職級不得重複任職：`(User_No =, Org_id =, Rank_id =, 期間 &&)`
> - 同一人僅能有一筆主要任職：`(User_No =, 期間 &&) WHERE (IsPrimary AND Enabled)`
> - 同一單位僅能有一位主管：`(Org_id =, 期間 &&) WHERE (IsManager AND Enabled)`
>
> 「每位在職人員至少有一筆主要任職」為跨列條件，由應用層（或人事同步程序）維護。
>
> **資料來源（`DataSource`）**：人事系統介接同步寫入的任職為 `SYNC`，於本系統畫面人工建立的任職為 `SYSTEM`（預設值，同步程序寫入時須明確指定 `SYNC`）。同步程序只新增、異動或結束 `DataSource = 'SYNC'` 的任職，不覆寫 `SYSTEM` 的任職。
>
> **主管認定**：單位主管查詢方式為 `SELECT User_No FROM SYS_tbUserPosition WHERE Org_id = @Org AND IsManager AND Enabled AND (StartDate IS NULL OR StartDate <= CURRENT_DATE) AND (EndDate IS NULL OR EndDate >= CURRENT_DATE)`。某人的上級主管依「該筆任職所屬單位」的主管認定；若本人即為該單位主管，或該單位未設主管，則沿 `SYS_tbOrg.ParentId` 往上層單位尋找第一個設有主管的單位，不限層數，直到頂層（`ParentId = 0`）為止，由應用層處理；遇到循環或斷鏈依 `SYS_tbOrg`「`ParentId` 循環防護」處理。原主管在任但暫時無法簽核（請假等）時，以 `SYS_tbDelegate` 代理機制處理，不變更 `IsManager`；主管出缺由他人實際代理時，才將代理人的任職列設為 `IsManager = true`。
>
> **兼任身分的使用**：權限判斷（如 `TargetType = ORG` 的授權）取該使用者所有有效任職單位的聯集；發起簽核、提出申請等需要「以哪個單位身分」的動作，由使用者從其有效任職中選定，預設為主要任職。

### SYS_tbGroup (權限群組資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Code | varchar | 20 | YES | - | 群組代碼 |
| Name | varchar | 50 | NO | - | 群組名稱 |
| Description | varchar | 200 | YES | - | 群組說明 |
| Enabled | boolean | - | NO | true | 是否啟用 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

### SYS_tbUser (使用者/員工資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| User_No | varchar | 20 | NO | - | 帳號/工號 (PK) |
| User_Name | varchar | 50 | NO | - | 姓名 |
| Password | varchar | 255 | YES | - | 密碼（雜湊後儲存） |
| User_Tel | varchar | 20 | YES | - | 聯絡電話 |
| Email | varchar | 100 | YES | - | 電子郵件 |
| SystemSource | varchar | 10 | YES | - | 系統來源（如 Web/App） |
| UserType | varchar | 10 | YES | - | 使用者類別 |
| IsActive | boolean | - | NO | true | 是否在職/啟用 |
| HireDate | date | - | YES | - | 到職日 |
| ResignDate | date | - | YES | - | 離職日 |
| FailedLoginCount | integer | - | NO | 0 | 登入失敗次數（配合 SYS_tbPasswordValidationRules.MaxFailedLogin） |
| LockoutEndDate | timestamp | - | YES | - | 帳號鎖定解除時間 |
| PasswordUpdateDate | timestamp | - | YES | - | 密碼最後更新時間（配合 PasswordChangeFrequencyDays 判斷是否需強制改密碼） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |

> 本表不存所屬組織、職級、直屬主管與權限群組：所屬單位與職級（含兼任）見 `SYS_tbUserPosition`，主要單位為 `IsPrimary = true` 的任職；直屬主管依任職單位的 `IsManager` 推導（見 `SYS_tbUserPosition` 的「主管認定」）；權限群組（可多個）見 `SYS_tbUserGroup`。

### SYS_tbUserGroup (使用者群組對應表)

一個帳號可屬於多個權限群組，一個群組也可有多個帳號（多對多）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| User_No | varchar | 20 | NO | - | 帳號 (PK, FK: SYS_tbUser.User_No) |
| UserGroup_id | integer | - | NO | - | 權限群組id (PK, FK: SYS_tbGroup.Id) |
| insert_dt | timestamp | - | NO | now() | 加入群組時間 |
| insert_user | varchar | 20 | YES | - | 加入群組的操作人員 |

> PK 為 `(User_No, UserGroup_id)`，同一帳號不會重複加入同一群組。移出群組時直接刪除該列；群組成員異動歷程如需稽核，由操作日誌（`SYS_ttLog`）記錄。
>
> **權限聯集**：使用者的有效權限為其所屬**所有啟用群組**（`SYS_tbGroup.Enabled = true`）權限的聯集，任一群組具備某權限即視為具備，不設群組間的優先順序或拒絕規則。各模組以群組為授權對象的規則（如 `DOC_ttDocumentPermission`、`WF_tbDefineInitiatorPermission`、`KM_ttKnowledgeVersionPermission` 的 `TargetType = GROUP`，及 `CAL_tbCalendar` 的 `GROUP` 行事曆）皆以「使用者所屬任一啟用群組符合」判斷（例外：`ANN_tbAnnouncementTarget` 不檢查群組是否啟用，見該表說明）；後續建立的選單／功能權限對應表（舊專案 `Web_MenuGroupList`）亦同。未加入任何群組的帳號不具群組授權。使用者自訂群組（`CAL_tbCustomGroup`，成員記錄於 `CAL_tbCustomGroupMember`，及其 `CUSTOM` 行事曆）不屬於群組授權，不納入權限聯集。

## 自訂首頁資料表

### SYS_tbCustomHomepageBlock (自訂首頁功能版塊清單)

系統提供的功能版塊定義表，列出所有可在首頁中顯示的功能模組。版塊由系統定義，不直接由使用者建立；使用者透過 `SYS_tbCustomHomepageLayoutBlock` 選擇要顯示的版塊及其所在欄位與排序。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| BlockCode | varchar | 50 | NO | - | 版塊代碼 (PK)，對應 Vue 組件檔案，如 `todo-list`、`notification-center`、`workflow-pending`；前端動態載入 `components/homepage/{BlockCode}.vue` |
| BlockName | varchar | 100 | NO | - | 版塊名稱，如「待辦事項」、「訊息中心」、「待簽流程」、「最近文件」 |
| Description | varchar | 500 | YES | - | 版塊說明 |
| RequiredPermission | varchar | 100 | YES | - | 存取所需權限代碼，`NULL` 表示所有使用者可見；詳見後端權限定義 |
| DefaultWidth | integer | - | NO | 12 | 預設寬度（12 欄柵欄系統；範圍 1-12），預設 12 欄滿寬 |
| DefaultHeight | integer | - | NO | 400 | 預設高度（像素） |
| Enabled | boolean | - | NO | true | 是否啟用 |
| Ord | integer | - | NO | 0 | 預設排序（系統內建版塊在未自訂時的預設排序順序） |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| update_dt | timestamp | - | YES | - | 更新時間 |

> `BlockCode` 是系統代碼且為自然主鍵，由應用層在系統初始化或升級時維護，前端動態載入對應的 Vue 組件（約定路徑：`components/homepage/{BlockCode}.vue`），無須在資料表中重複存儲組件路徑。`DefaultWidth`/`DefaultHeight` 提供版塊的建議尺寸；實際寬度由版塊所在位置決定：放在頂部滿版區時為 12，放在下方欄位時為該欄寬度（`SYS_tbCustomHomepageLayout.LayoutStructure.columnWidths`），高度由版塊內容決定，目前不提供使用者覆寫。`RequiredPermission` 為可選的權限檢查；若非 `NULL`，應用層應在前端組件掛載時驗證使用者權限，拒絕無權限的版塊顯示。

### SYS_tbCustomHomepageLayout (自訂首頁版型主檔 - 使用者自訂版型)

每個使用者自己的首頁版型定義，包括不同的欄位組態和寬度配比。每個使用者可定義多個版型（如 `363`、`237` 等不同的欄位配置）；系統預設版型使用 User_No = 'SYSTEM' 的記錄。

所有版型的最上方固定有一個寬 12 的「頂部滿版區」（`SYS_tbCustomHomepageLayoutBlock.ColumnIndex = 0`），不列入 `columnCount`／`columnWidths`；`LayoutCode` 只決定頂部滿版區下方的欄位分割。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| User_No | varchar | 20 | NO | - | 使用者帳號或 `SYSTEM`（系統預設版型） (FK: SYS_tbUser.User_No，允許 'SYSTEM' 特殊值) (PK part 1) |
| LayoutCode | varchar | 20 | NO | - | 版型代碼，表示頂部滿版區下方的欄位分割，如 `363`（三欄小大小）、`237`（三欄小小大）、`84`（二欄大小）、`48`（二欄小大），或使用者自訂代碼 (PK part 2) |
| LayoutName | varchar | 100 | NO | - | 版型名稱，如「我的三欄配置」、「工作版型」 |
| LayoutStructure | jsonb | - | NO | - | 版型結構定義（JSON 物件），包含欄數、寬度配比、描述等，詳見下文結構說明 |
| Enabled | boolean | - | NO | true | 是否啟用 |
| Ord | integer | - | NO | 0 | 排序順序（該使用者的版型排序） |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| update_dt | timestamp | - | YES | - | 更新時間 |

> PK：`(User_No, LayoutCode)` - 每個使用者可以有多個版型。應用層使用者登入時查詢 WHERE `User_No = '該使用者帳號'` 的版型，若無結果則回退至 WHERE `User_No = 'SYSTEM'` 查詢系統預設版型。
> 
> `LayoutStructure` 為 JSON 物件，包含：
> - `columnCount`：頂部滿版區下方的欄數（2 或 3），不含頂部滿版區
> - `columnWidths`：各欄寬度陣列（以 12 欄柵欄系統計，總和為 12，例如 `[3, 6, 3]` 表示 3-6-3），不含頂部滿版區（固定寬 12）
> - `description`：版型描述
> ```json
> {
>   "columnCount": 3,
>   "columnWidths": [3, 6, 3],
>   "columnLabels": ["col-1", "col-2", "col-3"],
>   "description": "三欄布局：小欄（3）-大欄（6）-小欄（3）"
> }
> ```

### SYS_tbCustomHomepageLayoutBlock (自訂首頁版型版塊對應)

每個使用者版型與版塊的對應關係明細表。每筆記錄定義一個版塊在該使用者特定版型和欄位中的位置。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| User_No | varchar | 20 | NO | - | 使用者帳號或 `SYSTEM`（系統預設版型） (FK: SYS_tbCustomHomepageLayout.User_No) (PK part 1) |
| LayoutCode | varchar | 20 | NO | - | 版型代碼 (FK: SYS_tbCustomHomepageLayout.LayoutCode) (PK part 2) |
| BlockCode | varchar | 50 | NO | - | 版塊代碼 (FK: SYS_tbCustomHomepageBlock.BlockCode) (PK part 3) |
| ColumnIndex | integer | - | NO | - | 欄位編號：`0` 為頂部滿版區（寬 12）；`1`～`columnCount` 為下方欄位（3 欄版型：1, 2, 3；2 欄版型：1, 2）。CHECK `ColumnIndex >= 0` |
| Ord | integer | - | NO | 0 | 該欄位內的排序順序 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| update_dt | timestamp | - | YES | - | 更新時間 |

> PK：`(User_No, LayoutCode, BlockCode)` - 該使用者的該版型中，每個版塊只分配一次；UC：`(User_No, LayoutCode, ColumnIndex, Ord)` - 該版型的該欄位內不重複。應用層在分配版塊時應檢查 BlockCode 在該版型內的唯一性。
>
> 頂部滿版區（`ColumnIndex = 0`）每個版型都有，可放置零到多個版塊，由上而下依 `Ord` 排列；未放置版塊時不顯示。`ColumnIndex` 上限（`columnCount`）存於 JSON，無法以資料庫約束檢查，應由應用層在寫入時驗證；切換為欄數較少的版型時，超出範圍的版塊應移至最後一欄。

**查詢邏輯**：
- 使用者登入時查詢 `SELECT * FROM SYS_tbCustomHomepageLayout WHERE User_No = '該使用者帳號' AND Enabled = true ORDER BY Ord`
- 若無結果，查詢 `SELECT * FROM SYS_tbCustomHomepageLayout WHERE User_No = 'SYSTEM' AND Enabled = true ORDER BY Ord`
- 然後查詢對應的版塊清單 `SELECT * FROM SYS_tbCustomHomepageLayoutBlock WHERE User_No = ? AND LayoutCode = ? ORDER BY ColumnIndex, Ord`，並排除 `SYS_tbCustomHomepageBlock.Enabled = false` 或使用者不具 `RequiredPermission` 的版塊

**儲存邏輯**：使用者首次儲存自訂首頁時，以自己的帳號建立 `SYS_tbCustomHomepageLayout` 與 `SYS_tbCustomHomepageLayoutBlock` 資料列（不修改 `SYSTEM` 的記錄）；之後的修改直接覆寫該使用者的資料列。應在同一筆交易內驗證使用者權限與版塊可用性後寫入。「還原預設」即刪除該使用者的資料列，回退至 `SYSTEM` 版型。本設計不保留首頁配置歷程。

## 代理人資料表

員工請假/出差期間，可設定代理人代為處理待辦事項與簽核；供電子簽核模組等判斷「目前這筆待辦該轉給誰」使用。

### SYS_tbDelegate (代理人設定表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| Delegator_User_No | varchar | 20 | NO | - | 被代理人（委任人）帳號 (FK: SYS_tbUser.User_No) |
| Delegate_User_No | varchar | 20 | NO | - | 代理人帳號 (FK: SYS_tbUser.User_No) |
| ModuleCode | varchar | 10 | YES | - | 代理範圍模組代碼；空值代表全模組皆代理，非空則只代理該模組（如電子簽核 `WF`）。代碼清單見 `SYS_tcModule`，非資料庫 FK，由應用層驗證 |
| StartDate | timestamp | - | NO | - | 代理生效時間 |
| EndDate | timestamp | - | NO | - | 代理結束時間；提前結束代理時直接更新此欄位，不另設狀態機 |
| Reason | varchar | 100 | YES | - | 代理原因（如：請假、出差、其他） |
| Enabled | boolean | - | NO | true | 是否啟用；管理者可隨時整組停用，不需連動修改日期 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 「目前是否代理中」＝ `Enabled = true AND now() BETWEEN StartDate AND EndDate`。約束：`Delegate_User_No <> Delegator_User_No`（不能代理自己）、`EndDate >= StartDate`。同一被代理人可能同時對不同 `ModuleCode` 設定不同代理人（例如工作代理給 A、簽核代理給 B），因此不用複合唯一鍵限制同期間只能有一筆，重疊時段的合理性由應用層判斷。多層代理鏈（A 代理 B、B 又代理 C 時待辦該轉給誰）也是應用層解析範圍，不在資料庫用遞迴表示。

## 行事曆資料表

行事曆模組（模組代碼 `CAL`）。目前已建立使用者自訂群組主檔 `CAL_tbCustomGroup`、自訂群組成員表 `CAL_tbCustomGroupMember`、行事曆主檔 `CAL_tbCalendar` 與使用者行事曆顯示設定表 `CAL_tbCalendarUserSetting`；事件、與會者、分享權限、重複事件例外與提醒等資料表待後續需求確認後再補上。事件附件規劃沿用 `DOC_ttDocumentAttachment`（`BizTableName='CAL_tbEvent'`），代理人沿用 `SYS_tbDelegate`（`ModuleCode='CAL'`），提醒寄送沿用排程資料表，不另建表。

### CAL_tbCalendar (行事曆主檔)

每筆代表一本行事曆，依 `CalendarType` 區分個人、部門（組織）、權限群組、使用者自訂群組、全公司與資源行事曆；事件將掛在行事曆底下，存取權限也以行事曆為單位設定，不逐筆事件設定。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Name | varchar | 50 | NO | - | 行事曆名稱，如「我的行事曆」、「資訊處行事曆」、「全公司行事曆」 |
| Description | varchar | 200 | YES | - | 行事曆說明 |
| CalendarType | varchar | 10 | NO | - | 行事曆類型：`PERSONAL`（個人）／`ORG`（組織）／`GROUP`（權限群組，成員依 `SYS_tbUserGroup`）／`CUSTOM`（使用者自訂群組，歸屬 `CAL_tbCustomGroup`，成員依 `CAL_tbCustomGroupMember`）／`PUBLIC`（全公司）／`RESOURCE`（資源，顯示資源被借用的時段） |
| User_No | varchar | 20 | YES | - | `CalendarType=PERSONAL` 時的擁有者帳號 (FK: `SYS_tbUser.User_No`)；其他類型為 `NULL`（`CUSTOM` 的擁有者記錄於 `CAL_tbCustomGroup.Owner_User_No`） |
| Org_id | integer | - | YES | - | `CalendarType=ORG` 時的所屬組織 id (FK: `SYS_tbOrg.Id`) |
| UserGroup_id | integer | - | YES | - | `CalendarType=GROUP` 時的所屬權限群組 id (FK: `SYS_tbGroup.Id`) |
| CustomGroup_id | integer | - | YES | - | `CalendarType=CUSTOM` 時的所屬使用者自訂群組 id (FK: `CAL_tbCustomGroup.Id`)；一個自訂群組可有多本行事曆 |
| Resource_id | integer | - | YES | - | `CalendarType=RESOURCE` 時對應的資源 id (FK: `RES_tbResource.Id`)；每項資源最多一本行事曆 |
| Color | varchar | 7 | YES | - | 預設顯示顏色，格式 `#RRGGBB`；使用者可於 `CAL_tbCalendarUserSetting` 自訂；皆為 `NULL` 時由前端依類型給預設色 |
| IsDefault | boolean | - | NO | false | 是否為該使用者的預設個人行事曆（新增事件時預設寫入的行事曆）；僅 `PERSONAL` 可為 `true` |
| Ord | integer | - | NO | 0 | 預設排序；使用者可於 `CAL_tbCalendarUserSetting` 自訂 |
| Enabled | boolean | - | NO | true | 是否啟用；停用代替刪除，保留已掛載的事件 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **歸屬約束**（`CHECK`）：比照 `DOC_ttDocumentPermission.TargetType` 的寫法，`CalendarType` 決定且限制唯一可填的歸屬欄位——`PERSONAL` 只填 `User_No`、`CUSTOM` 只填 `CustomGroup_id`、`ORG` 只填 `Org_id`、`GROUP` 只填 `UserGroup_id`、`RESOURCE` 只填 `Resource_id`、`PUBLIC` 五者皆為 `NULL`。`IsDefault = true` 僅允許 `PERSONAL`（`CUSTOM` 不可為預設行事曆），並以部分唯一索引 `(User_No) WHERE IsDefault` 確保每位使用者最多一本預設行事曆；`Color` 以 `CHECK` 限制為 `#` 加 6 碼十六進位。`RESOURCE` 行事曆以部分唯一索引 `(Resource_id) WHERE CalendarType = 'RESOURCE'` 確保每項資源最多一本。
>
> **存取規則**（應用層，分享權限表建立前的暫行規則）：`PERSONAL` 僅擁有者可讀寫；`ORG` 由該組織及其下層組織成員讀取；`GROUP` 由該群組成員讀取（依 `SYS_tbUserGroup`，使用者所屬任一啟用群組符合即可）；`CUSTOM` 由所屬自訂群組的擁有者（`CAL_tbCustomGroup.Owner_User_No`）讀寫，群組成員依 `CAL_tbCustomGroupMember.Permission` 讀取或編輯（詳見下方「使用者自訂群組行事曆」）；`PUBLIC` 由所有已登入使用者讀取（不含未登入者，與文件的 `PUBLIC` 不同）。共用行事曆（`ORG`／`GROUP`／`PUBLIC`）的編輯權限暫由應用層依角色判斷，後續規劃以 `CAL_tbCalendarPermission`（`USER`／`GROUP`／`ORG` 對象、`READ`／`EDIT` 層級）補足個人行事曆分享與共用行事曆的編輯授權。`RESOURCE` 由所有已登入使用者讀取，供申請前查看資源占用時段；事件內容唯讀，不開放使用者直接編輯（詳見下方「資源行事曆」）。
>
> **生命週期**：使用者首次進入行事曆時，由應用層自動建立一本 `IsDefault = true` 的個人行事曆；行事曆不實體刪除，改以 `Enabled = false` 停用。組織或群組停用、使用者離職時不連動處理，由應用層決定是否停用對應行事曆。
>
> **使用者自訂群組行事曆（`CUSTOM`）**：使用者可自行建立群組（`CAL_tbCustomGroup`）並指定成員（`CAL_tbCustomGroupMember`），群組底下可建立多本 `CUSTOM` 行事曆（如「專案會議」、「專案里程碑」），成員名單只維護一份，群組內各本行事曆共用：
> - **與權限群組區隔**：自訂群組不使用 `SYS_tbGroup`／`SYS_tbUserGroup`，不屬於群組授權，不參與「權限聯集」，也不會出現在其他模組以 `TargetType = GROUP` 授權的對象清單中。
> - **擁有者**：記錄於 `CAL_tbCustomGroup.Owner_User_No`，對群組內所有行事曆可讀寫事件，並可修改群組與行事曆設定、加入或移除成員、在群組下新增或停用行事曆；擁有者不另列於 `CAL_tbCustomGroupMember`。
> - **成員權限**：以群組為單位，`CAL_tbCustomGroupMember.Permission` 套用於群組內所有行事曆（`READ` 僅瀏覽、`EDIT` 可新增、修改事件）；同一成員在同群組不同行事曆有不同權限的需求目前不支援。`EDIT` 成員不可新增或停用行事曆。
> - **建立**：建立自訂群組時，由應用層同時建立第一本 `CUSTOM` 行事曆（`Name` 預設為群組名稱）。
> - **停用**：可個別停用群組內的行事曆（`CAL_tbCalendar.Enabled = false`）；停用群組（`CAL_tbCustomGroup.Enabled = false`）時，群組內所有行事曆對擁有者與成員皆不顯示，行事曆列不連動修改，重新啟用群組後恢復。
> - **後續延伸**：事件與會者、分享權限等資料表建立時，可將自訂群組作為邀請或分享對象（本次不建立）。
>
> **資源行事曆（`RESOURCE`）**：資源被借用時需顯示在行事曆上，因此每項 `UsageMode = 'BOOKING'` 的資源（會議室、場地、公務車、設備）各對應一本 `RESOURCE` 行事曆：
> - **建立**：總務新增預約類資源時，由應用層同時建立對應的行事曆（`Name` 預設為資源名稱）；`REQUISITION` 類資源（辦公用品）沒有占用時段，不建立行事曆。「`Resource_id` 須指向 `BOOKING` 類資源」為跨表條件，由應用層驗證。
> - **事件來源**：行事曆上的事件由資源管理模組依預約申請紀錄與暫停借用設定（`RES_tbResourceUnavailable`，如車輛保養）自動寫入、異動與取消，使用者不可在行事曆上直接新增或修改；暫停借用期間同樣鎖定時段。
> - **審核中即鎖定時段**：預約申請一送出（尚在主管審核或總務辦理中）就寫入資源行事曆並鎖定該時段，其他人不可再申請與之重疊的時段；行事曆上以狀態區分「審核中」與「已核准」（例如不同顏色）。申請被退回、駁回或取消時，由資源管理模組刪除或取消對應事件並釋放時段。重疊檢查以「審核中＋已核准」的預約為準，由 `RES_ttResourceRequest` 的 PostgreSQL `EXCLUDE` 約束（同一資源、時間區間重疊、狀態為審核中或已核准）在資料庫層防止重複占用，避免並發送出時兩筆同時通過應用層檢查。
> - **停用**：資源停用時，由應用層一併停用對應的資源行事曆；已有的借用事件保留。

### CAL_tbCustomGroup (使用者自訂群組主檔)

每筆代表一個由使用者自行建立的群組。群組本身不是行事曆，底下可掛多本 `CalendarType = 'CUSTOM'` 的行事曆（`CAL_tbCalendar.CustomGroup_id`），成員記錄於 `CAL_tbCustomGroupMember`，由群組內各本行事曆共用。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Name | varchar | 50 | NO | - | 群組名稱，如「EIP 專案小組」 |
| Description | varchar | 200 | YES | - | 群組說明 |
| Owner_User_No | varchar | 20 | NO | - | 群組擁有者（建立者）帳號 (FK: `SYS_tbUser.User_No`) |
| Enabled | boolean | - | NO | true | 是否啟用；停用代替刪除，停用時群組內所有行事曆皆不顯示 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 擁有者固定為建立者，目前不提供移轉；擁有者離職時不連動處理，由應用層決定是否停用群組。群組不實體刪除，改以 `Enabled = false` 停用，成員與行事曆資料保留。自訂群組不屬於權限群組（`SYS_tbGroup`），詳見上方「使用者自訂群組行事曆」。

### CAL_tbCustomGroupMember (使用者自訂群組成員表)

每筆代表使用者自訂群組的一位成員。一個群組可有多位成員，一位使用者也可加入多個群組（多對多）；成員權限套用於該群組內所有 `CUSTOM` 行事曆。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| CustomGroup_id | integer | - | NO | - | 自訂群組 id (PK, FK: `CAL_tbCustomGroup.Id`) |
| User_No | varchar | 20 | NO | - | 成員帳號 (PK, FK: `SYS_tbUser.User_No`) |
| Permission | varchar | 10 | NO | 'READ' | 成員對群組內行事曆的權限：`READ`（僅瀏覽）／`EDIT`（可新增、修改事件） |
| update_dt | timestamp | - | YES | - | 更新時間（如調整權限） |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 加入時間 |
| insert_user | varchar | 20 | YES | - | 加入成員的操作人員 |

> PK 為 `(CustomGroup_id, User_No)`，同一使用者不會重複加入同一群組。`Permission` 以 `CHECK` 限制為 `READ`／`EDIT`。「成員不得為該群組的擁有者」為跨表條件，由應用層驗證。
>
> 移出成員時直接刪除該列；成員異動歷程如需稽核，由操作日誌（`SYS_ttLog`）記錄（比照 `SYS_tbUserGroup`）。成員離職時不刪除，查詢可見行事曆時以 `SYS_tbUser.IsActive` 過濾。

### CAL_tbCalendarUserSetting (使用者行事曆顯示設定表)

每筆代表一位使用者對一本行事曆的個人顯示設定（是否顯示、顏色、排序），只影響該使用者自己的畫面，不影響其他人，也不影響存取權限。以「每本行事曆」為單位設定，因為一位使用者可見的行事曆數量依類型而不同：

| CalendarType | 使用者可見的行事曆 |
|---|---|
| `PERSONAL` | 自己的個人行事曆（一對一，對自己的帳號） |
| `PUBLIC` | 全公司行事曆（一對一，對整個公司） |
| `GROUP` | 所屬各啟用權限群組的行事曆（一對多，依 `SYS_tbUserGroup`） |
| `CUSTOM` | 擁有或加入的各自訂群組內的行事曆（一對多，依 `CAL_tbCustomGroup.Owner_User_No` 與 `CAL_tbCustomGroupMember`） |
| `ORG` | 所屬組織及上層組織的行事曆（一對多） |
| `RESOURCE` | 各預約類資源的行事曆（一對多） |

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| User_No | varchar | 20 | NO | - | 使用者帳號 (PK, FK: `SYS_tbUser.User_No`) |
| Calendar_id | integer | - | NO | - | 行事曆 id (PK, FK: `CAL_tbCalendar.Id`) |
| IsVisible | boolean | - | NO | true | 是否顯示在該使用者的行事曆畫面；`false` 時隱藏該行事曆的事件（仍可在清單中重新勾選） |
| Color | varchar | 7 | YES | - | 使用者自訂顏色，格式 `#RRGGBB`；`NULL` 時沿用 `CAL_tbCalendar.Color` |
| Ord | integer | - | YES | - | 使用者自訂排序；`NULL` 時沿用 `CAL_tbCalendar.Ord` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(User_No, Calendar_id)`，每位使用者對每本行事曆最多一筆設定。`Color` 以 `CHECK` 限制為 `#` 加 6 碼十六進位（比照 `CAL_tbCalendar.Color`）。
>
> **未設定時的預設值**：沒有設定列時視為「顯示、沿用行事曆的 `Color` 與 `Ord`」；設定列只在使用者變更顯示設定時由應用層建立（upsert），不需為每位使用者預先建立所有可見行事曆的設定。顏色決定順序為 `CAL_tbCalendarUserSetting.Color` → `CAL_tbCalendar.Color` → 前端依 `CalendarType` 給的預設色；排序同理。
>
> **不代表存取權**：本表只記錄顯示偏好，使用者能看到哪些行事曆仍依 `CAL_tbCalendar` 的存取規則判斷。「使用者須有權讀取該行事曆」為跨表條件，由應用層在寫入時驗證；之後若失去存取權（如移出群組、異動組織），設定列不需刪除，查詢時依存取規則過濾即可，重新取得權限後沿用原設定。

## 資源管理資料表

資源管理模組（模組代碼 `RES`），管理可供預約或領用的公務資源，如會議室、場地、公務車、設備與辦公用品。目前建立資源主檔 `RES_tbResource`、資源暫停借用時段表 `RES_tbResourceUnavailable`，以及資源借用申請表 `RES_ttResourceRequest`（預約與領用共用的申請單）、領用明細表 `RES_ttResourceRequestItem`（一張領用單可申請多個品項）與審核紀錄表 `RES_ttResourceRequestReview`。

資源依使用方式分為兩類，由 `UsageMode` 區分：
- **`BOOKING`（時段預約）**：同一時段只能由一筆預約占用（審核中的申請即占用並鎖定時段），如會議室、場地、公務車、投影機等設備；由總務預先建檔維護，並各自對應一本 `RESOURCE` 類型的行事曆（`CAL_tbCalendar.Resource_id`），借用時段會顯示在行事曆上。
- **`REQUISITION`（領用）**：依數量申請領取，如文具、紙張、碳粉等辦公用品；品項來自客戶 API，不主動建檔，庫存由客戶系統管理（詳見下方「辦公用品」說明）。

**辦理流程（預設）**：資源的預約與領用申請皆依下列流程辦理：

1. **申請人提出申請**：預約類填寫資源與使用時段，領用類填寫品項與數量。
2. **申請人部門主管審核**：審核人為申請時選定的任職單位（`SYS_tbUserPosition`，預設主要任職）之主管（該單位 `IsManager = true` 的任職人員）；主管不同意即退回／結案。
3. **總務辦理**：主管同意後轉總務承辦，安排場地、派車或發放物品，辦理完成後結案。

此流程**不走電子簽核**（不使用 `WF_*` 資料表與流程定義），而是資源管理模組自己的獨立流程：關卡固定為「主管審核 → 總務辦理」，由應用層依申請單狀態推進。申請的目前狀態與指派的審核主管記錄在 `RES_ttResourceRequest`，每次審核／辦理的執行人、時間與意見記錄在 `RES_ttResourceRequestReview`，不存於資源主檔；因此主檔不設管理單位、管理人或「是否需審核」等欄位。總務承辦人員的範圍如何認定（例如指定權限群組或組織）待後續需求確認。

### RES_tbResource (資源主檔)

每筆代表一項可預約或可領用的資源。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| ResourceCode | varchar | 30 | NO | - | 資源編號，如會議室代碼、財產編號、車牌號碼；`SUPPLY` 為客戶系統料號。與 `ResourceType` 組成 `UNIQUE` |
| Name | varchar | 100 | NO | - | 資源名稱，如「12F 大會議室」、「公務車 ABC-1234」、「A4 影印紙」 |
| ResourceType | varchar | 20 | NO | - | 資源類別：`ROOM`（會議室）／`VENUE`（場地）／`VEHICLE`（公務車）／`EQUIPMENT`（設備）／`SUPPLY`（辦公用品）；類別清單由程式碼定義，非資料庫 FK |
| UsageMode | varchar | 15 | NO | - | 使用方式：`BOOKING`（時段預約）／`REQUISITION`（領用） |
| Description | varchar | 500 | YES | - | 資源說明 |
| Location | varchar | 100 | YES | - | 所在位置，如樓層、停車位 |
| Capacity | integer | - | YES | - | 容納人數或座位數（會議室、場地、公務車使用）；有值時須大於 0 |
| Unit | varchar | 10 | YES | - | 計量單位（如：包、盒、支）；`UsageMode=REQUISITION` 時必填 |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用；停用後不可再預約／領用，已有紀錄保留，停用代替刪除 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員；`SUPPLY` 品項為首次申請該品項的申請人 |

> **約束**：`(ResourceType, ResourceCode)` 為 `UNIQUE`——辦公用品使用客戶系統料號，可能與內部建立的會議室、設備代碼相同，故唯一性以類別區分。另設 `UNIQUE (Id, ResourceType, UsageMode)`，供 `RES_ttResourceRequest`（預約）與 `RES_ttResourceRequestItem`（領用明細）以複合 FK 確保申請的資源類別、使用方式與資源一致；因此已被申請過的資源不可再變更 `ResourceType`／`UsageMode`。`CHECK`：`UsageMode` 限 `BOOKING`／`REQUISITION`；`Capacity` 有值時須大於 0；`UsageMode = 'REQUISITION'` 時 `Unit` 必填。`ResourceType` 與 `UsageMode` 的對應（`SUPPLY` 為 `REQUISITION`、其餘為 `BOOKING`）由應用層驗證，不在資料庫寫死。
>
> **類別清單由程式碼定義**：`ResourceType` 不另建代碼表——新增類別通常伴隨不同的預約／領用畫面與欄位（如公務車需記錄里程），本來就要改程式碼；若日後需由管理者在後台自行維護類別，再拆出 `RES_tcResourceType` 代碼表。
>
> **辦公用品（`SUPPLY`）不主動建檔**：消耗品品項以介接客戶 API 為主，系統不預先建立辦公用品資料。使用者提出領用申請時，由客戶 API 查詢品項；若本表尚無該料號，才新增一筆（`ResourceType='SUPPLY'`、`UsageMode='REQUISITION'`，`ResourceCode` 為客戶料號，`Name`／`Unit` 取自 API），供申請紀錄關聯；已存在則直接沿用，並可依 API 回傳值更新 `Name`／`Unit`。庫存數量以客戶系統為準，本系統不保存庫存，也不建立庫存異動紀錄；品名、單位日後於客戶端異動時，申請紀錄應自行保存申請當下的快照。

### RES_tbResourceUnavailable (資源暫停借用時段表)

每筆代表一項預約類資源在某段期間暫時不可借用，如公務車定期保養、維修、驗車，會議室裝修、內部保留等。此期間會顯示在該資源的行事曆上並鎖定時段，使用者不可申請預約。資源若是長期或永久不可使用（報廢、移撥），應將 `RES_tbResource.Enabled` 設為 `false`，不使用本表。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Resource_id | integer | - | NO | - | 資源 id (FK: `RES_tbResource.Id`)；限 `UsageMode = 'BOOKING'` 的資源 |
| ReasonType | varchar | 20 | NO | - | 原因類別：`MAINTENANCE`（保養）／`REPAIR`（維修）／`INSPECTION`（檢驗，如驗車）／`RESERVED`（保留，如內部活動、裝修）／`OTHER`（其他）；類別清單由程式碼定義，非資料庫 FK |
| Reason | varchar | 200 | YES | - | 原因說明，如「5 萬公里定期保養」；顯示於資源行事曆 |
| StartTime | timestamp | - | NO | - | 暫停借用開始時間 |
| EndTime | timestamp | - | NO | - | 暫停借用結束時間；提前結束或延長時直接更新此欄位，比照 `SYS_tbDelegate.EndDate` 不另設狀態機 |
| Enabled | boolean | - | NO | true | 是否有效；取消此暫停設定時設為 `false`，立即釋放時段，紀錄保留 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員（總務） |

> 「資源目前是否暫停借用」＝ `Enabled = true AND now() >= StartTime AND now() < EndTime`。約束：`EndTime > StartTime`。同一資源可有多筆暫停設定（例如保養與驗車），允許彼此重疊，不以資料庫約束限制。`Resource_id` 須指向 `BOOKING` 類資源為跨表條件，由應用層驗證。
>
> **行事曆顯示與時段鎖定**：暫停設定新增、異動或取消時，由資源管理模組同步寫入、更新或移除該資源 `RESOURCE` 行事曆上的事件，以「暫停借用」狀態標示（與「審核中」「已核准」的預約區分）；使用者不可在行事曆上直接修改。申請預約時，重疊檢查須同時涵蓋「審核中＋已核准的預約」與「有效的暫停設定」；`RES_ttResourceRequest` 的 `EXCLUDE` 約束只能防止預約彼此重疊，與本表之間的檢查屬跨表條件，由應用層在同一交易內先鎖定該資源（如 `SELECT ... FROM RES_tbResource WHERE Id = @Id FOR UPDATE`）再檢查與寫入，避免並發時漏判。
>
> **與既有預約衝突**：總務新增或延長暫停設定時，若與該資源「審核中」或「已核准」的預約重疊，應用層須列出衝突的預約，由總務聯繫申請人並取消或改期後才能儲存；系統不自動取消既有預約。

### RES_ttResourceRequest (資源借用申請表)

每筆代表一張資源預約或領用申請單，送出時才建立（不保存草稿），之後依「申請人部門主管審核 → 總務辦理」推進 `Status`；每次狀態異動都在同一交易內寫入一筆 `RES_ttResourceRequestReview` 審核紀錄。本流程為資源管理模組自己的審核流程，**不走電子簽核**（不使用 `WF_*` 資料表）。

- **預約單（`BOOKING`）**：一張單對應一項資源，資源與使用時段直接記在本表。
- **領用單（`REQUISITION`）**：一張單可申請多個品項，品項與數量記在明細表 `RES_ttResourceRequestItem`，本表的資源與時段欄位皆為 `NULL`。
- **一張單僅限一種資源類別**：`ResourceType` 記在本表，預約的資源與領用明細的每個品項都必須屬於該類別（由複合 FK 保證）；不同類別請分開申請。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK)；申請單號 |
| ResourceType | varchar | 20 | NO | - | 申請的資源類別（同 `RES_tbResource.ResourceType`：`ROOM`／`VENUE`／`VEHICLE`／`EQUIPMENT`／`SUPPLY`）；一張單僅限一種類別，清單由程式碼定義 |
| UsageMode | varchar | 15 | NO | - | 使用方式：`BOOKING`（時段預約）／`REQUISITION`（領用）；與 `Id`、`ResourceType` 組成 `UNIQUE`，供領用明細以複合 FK 確保只掛在同類別的領用單 |
| Resource_id | integer | - | YES | - | 預約的資源 id；與 `ResourceType`、`UsageMode` 組成複合 FK 參照 `RES_tbResource.(Id, ResourceType, UsageMode)`；`BOOKING` 必填，`REQUISITION` 為 `NULL`（品項記於明細） |
| ResourceName | varchar | 100 | YES | - | 預約資源名稱快照；`BOOKING` 必填，`REQUISITION` 為 `NULL` |
| Applicant_User_No | varchar | 20 | NO | - | 申請人帳號 (FK: `SYS_tbUser.User_No`) |
| Applicant_Org_id | integer | - | NO | - | 申請當下申請人所屬組織 id (FK: `SYS_tbOrg.Id`)，快照保存 |
| Reviewer_User_No | varchar | 20 | NO | - | 指派的審核主管帳號 (FK: `SYS_tbUser.User_No`)；送出時依申請人組織主管帶入並固定保存 |
| Purpose | varchar | 200 | NO | - | 申請事由／用途 |
| StartTime | timestamp | - | YES | - | 預約開始時間；`BOOKING` 必填，`REQUISITION` 為 `NULL` |
| EndTime | timestamp | - | YES | - | 預約結束時間；`BOOKING` 必填且須大於 `StartTime`，`REQUISITION` 為 `NULL` |
| Headcount | integer | - | YES | - | 使用人數（會議室、場地、公務車）；有值時須大於 0，僅 `BOOKING` 可填 |
| Status | varchar | 15 | NO | 'MGR_REVIEW' | 申請狀態：`MGR_REVIEW`（主管審核中）／`GA_PROCESS`（總務辦理中）／`APPROVED`（已核准，限 `BOOKING`）／`ISSUED`（已領取，限 `REQUISITION`）／`REJECTED`（不同意）／`CANCELLED`（已取消） |
| Remark | varchar | 500 | YES | - | 申請備註 |
| update_dt | timestamp | - | YES | - | 更新時間（最後一次狀態異動時間） |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間（即送出時間） |
| insert_user | varchar | 20 | YES | - | 新增人員（申請人） |

> **狀態流轉**（應用層推進，每次異動同時寫入審核紀錄）：
> - 送出 → `MGR_REVIEW`
> - `MGR_REVIEW` —主管同意→ `GA_PROCESS`；—主管不同意→ `REJECTED`（結案）
> - `GA_PROCESS` —總務同意（預約）→ `APPROVED`；—總務完成發放（領用）→ `ISSUED`；—總務不同意→ `REJECTED`（結案）
> - `MGR_REVIEW`／`GA_PROCESS`／`APPROVED` —申請人或總務取消→ `CANCELLED`（結案）；`APPROVED` 的取消是否限於使用開始前由應用層判斷
> - `REJECTED`／`ISSUED`／`CANCELLED` 為終止狀態；被駁回後不退回修改，申請人須重新送出新申請
>
> 審核與狀態以整張單為單位：領用單的多個品項一起審核、一起結案，不逐品項簽核；總務實際發放數量記在各明細的 `IssuedQuantity`。
>
> **審核人**：申請人有多筆任職（兼任）時，於申請時選定以哪個任職單位提出（預設主要任職）；送出時由應用層依該單位的主管（`SYS_tbUserPosition` 中該單位 `IsManager = true` 的有效任職）帶入 `Reviewer_User_No`，並快照 `Applicant_Org_id`；之後組織或主管異動不影響已送出的申請。若申請人本身就是該單位主管，或單位未設主管，改取上層組織（`ParentId`）的主管，由應用層處理。主管不在時由 `SYS_tbDelegate`（`ModuleCode = 'RES'` 或全模組）的代理人代為審核，實際執行人與原應審核人記錄在審核紀錄。總務辦理階段不指派個人，由具總務承辦權限者任一人處理（承辦範圍如何認定待需求確認），處理人同樣記錄於審核紀錄。
>
> **約束**：`(Resource_id, ResourceType, UsageMode)` 複合 FK 參照 `RES_tbResource.(Id, ResourceType, UsageMode)`（`Resource_id` 為 `NULL` 時不檢查），確保預約的資源屬於本單的類別且為 `BOOKING` 類；`UNIQUE (Id, ResourceType, UsageMode)` 供明細表參照。`ResourceType` 與 `UsageMode` 的對應（`SUPPLY` 為 `REQUISITION`、其餘為 `BOOKING`）比照資源主檔由應用層驗證；預約單因透過複合 FK 指向實際資源，對應關係自然一致。`CHECK`：`Status`、`UsageMode` 限上列值；`BOOKING` 須有 `Resource_id`、`ResourceName`、`StartTime`、`EndTime` 且 `EndTime > StartTime`；`REQUISITION` 的 `Resource_id`／`ResourceName`／`StartTime`／`EndTime`／`Headcount` 皆為 `NULL`；`APPROVED` 限 `BOOKING`、`ISSUED` 限 `REQUISITION`；`Headcount` 有值時須大於 0。資源須為啟用、`Headcount` 不超過資源 `Capacity`、領用單至少一筆明細等跨表條件由應用層驗證。
>
> **時段占用（`BOOKING`）**：以 PostgreSQL `EXCLUDE USING gist (Resource_id WITH =, tsrange(StartTime, EndTime, '[)') WITH &&) WHERE (UsageMode = 'BOOKING' AND Status IN ('MGR_REVIEW', 'GA_PROCESS', 'APPROVED'))` 在資料庫層防止同一資源的「審核中＋已核准」預約時段重疊（需 `btree_gist` 擴充套件）；區間採左閉右開，前一筆 10:00 結束、下一筆 10:00 開始不算重疊。進入 `REJECTED`／`CANCELLED` 即自動不再占用時段。與 `RES_tbResourceUnavailable` 暫停借用時段的衝突為跨表條件，由應用層在同一交易內先鎖定資源列（`SELECT ... FROM RES_tbResource WHERE Id = @Id FOR UPDATE`）再檢查與寫入。預約單維持一張單一項資源，正是為了讓時段與狀態同在一列，`EXCLUDE` 才能直接作用。
>
> **行事曆連動**：`BOOKING` 申請送出時寫入該資源 `RESOURCE` 行事曆事件（標示「審核中」），`APPROVED` 時改為「已核准」，`REJECTED`／`CANCELLED` 時移除；行事曆事件表尚未建立，申請與事件的關聯欄位待 `CAL` 事件表確定後補上。

### RES_ttResourceRequestItem (資源領用明細表)

每筆代表領用單中的一個品項（辦公用品）。明細於送出時與申請表在同一交易內建立；送出後品項與申請數量不可修改，需變更時取消後重新申請。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Request_id | integer | - | NO | - | 領用單 id；與 `ResourceType`、`UsageMode` 組成複合 FK 參照 `RES_ttResourceRequest.(Id, ResourceType, UsageMode)` |
| ResourceType | varchar | 20 | NO | - | 資源類別，須與所屬領用單相同；用於兩組複合 FK，確保同一張單的品項皆為同一類別 |
| UsageMode | varchar | 15 | NO | 'REQUISITION' | 固定為 `REQUISITION`（`CHECK`）；用於兩組複合 FK，確保明細只掛在領用單、品項為領用類資源 |
| Resource_id | integer | - | NO | - | 品項 id；與 `ResourceType`、`UsageMode` 組成複合 FK 參照 `RES_tbResource.(Id, ResourceType, UsageMode)`；同一張單不可重複 |
| ResourceName | varchar | 100 | NO | - | 申請當下的品名快照（`RES_tbResource.Name` 或客戶 API 回傳值） |
| Unit | varchar | 10 | NO | - | 申請當下的計量單位快照 |
| Quantity | integer | - | NO | - | 申請數量；須大於 0 |
| IssuedQuantity | integer | - | YES | - | 實發數量；總務完成發放時填寫，介於 0 與 `Quantity` 之間；`NULL` 表示尚未發放 |
| Ord | integer | - | NO | 0 | 單內顯示排序 |

> **約束**：`UNIQUE (Request_id, Resource_id)`，同一品項在同一張單只出現一次（要多領就加數量）。`CHECK`：`UsageMode = 'REQUISITION'`、`Quantity > 0`、`IssuedQuantity` 為 `NULL` 或介於 `0` 與 `Quantity` 之間。兩組複合 FK 讓「明細只能掛在領用單」「品項須為領用類資源」「品項類別與領用單相同」由資料庫保證。
>
> **發放**：總務 `COMPLETE` 時於同一交易填入每筆明細的 `IssuedQuantity`，並將申請改為 `ISSUED`；申請為 `ISSUED` 時所有明細的 `IssuedQuantity` 皆須有值，屬跨表條件，由應用層驗證。缺貨時可少發或填 0，原因寫在審核紀錄的 `Comment`；整張單都無法發放時應改用 `REJECT`。本系統不保存庫存，發放後是否需回寫客戶系統扣庫存待需求確認。
>
> 本表不設異動欄位（`insert_*`／`update_*`）：建立時間與人員同申請表的送出紀錄，`IssuedQuantity` 的填寫人與時間記在審核紀錄的 `COMPLETE` 動作。

### RES_ttResourceRequestReview (資源借用審核紀錄表)

每筆記錄一次申請單的狀態異動：送出、主管同意／不同意、總務同意或完成發放／不同意、取消。依 `Action_dt` 排序即為該申請的完整審核歷程；申請表的 `Status` 為目前狀態，本表為歷程，兩者在同一交易內寫入。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| Request_id | integer | - | NO | - | 申請 id (FK: `RES_ttResourceRequest.Id`) |
| Stage | varchar | 10 | NO | - | 執行階段：`APPLICANT`（申請人）／`MANAGER`（部門主管審核）／`GA`（總務辦理） |
| Action | varchar | 10 | NO | - | 動作：`SUBMIT`（送出）／`APPROVE`（主管同意）／`REJECT`（不同意）／`COMPLETE`（總務同意預約或完成發放）／`CANCEL`（取消） |
| FromStatus | varchar | 15 | YES | - | 動作前的申請狀態；`SUBMIT` 為 `NULL` |
| ToStatus | varchar | 15 | NO | - | 動作後的申請狀態 |
| Actor_User_No | varchar | 20 | NO | - | 實際執行人帳號 (FK: `SYS_tbUser.User_No`) |
| OnBehalfOf_User_No | varchar | 20 | YES | - | 代理審核時的原應審核人帳號 (FK: `SYS_tbUser.User_No`)；一般情況為 `NULL`，不可與 `Actor_User_No` 相同 |
| Comment | varchar | 500 | YES | - | 審核／辦理意見；`REJECT` 必填 |
| Action_dt | timestamp | - | NO | now() | 執行時間 |

> **動作與狀態組合**（`CHECK`）：
>
> | Action | Stage | FromStatus | ToStatus |
> |--------|-------|-----------|----------|
> | `SUBMIT` | `APPLICANT` | `NULL` | `MGR_REVIEW` |
> | `APPROVE` | `MANAGER` | `MGR_REVIEW` | `GA_PROCESS` |
> | `REJECT` | `MANAGER` | `MGR_REVIEW` | `REJECTED` |
> | `REJECT` | `GA` | `GA_PROCESS` | `REJECTED` |
> | `COMPLETE` | `GA` | `GA_PROCESS` | `APPROVED`（`BOOKING`）／`ISSUED`（`REQUISITION`） |
> | `CANCEL` | `APPLICANT`／`GA` | `MGR_REVIEW`／`GA_PROCESS`／`APPROVED` | `CANCELLED` |
>
> `COMPLETE` 的 `ToStatus` 須符合申請的 `UsageMode`、`FromStatus` 須等於申請當時的 `Status`，屬跨表條件，由應用層在同一交易內鎖定申請列（`FOR UPDATE`）後驗證並寫入，避免兩位總務同時處理同一申請。
>
> **執行人驗證**（應用層）：`MANAGER` 階段的 `Actor_User_No` 須為申請的 `Reviewer_User_No`，或其目前有效代理人（此時 `OnBehalfOf_User_No` 填 `Reviewer_User_No`）；`APPLICANT` 階段須為申請人本人；`GA` 階段須具總務承辦權限。
>
> **寫入原則**：本表為 append-only，應用層只 `INSERT`，不提供修改或刪除；需更正時以新的動作紀錄表示。

## 電子簽核資料表

### WF_tbDefine (流程定義主檔／版本索引表)

電子簽核流程定義的主檔與版本索引；每筆資料代表一個流程定義，`VersionNo` 記錄目前正式使用的版本號。`VersionNo` 為 `NULL` 表示尚未有正式版本；一旦填值，必須指向同一 `DefineId` 下存在且 `Published_dt IS NOT NULL` 的版本。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'WFD' | 樣板類型碼 (PK)，固定為 `'WFD'` |
| OrgCode | varchar | 10 | NO | - | 歸屬組織代碼 (PK)，**必填、不可為空字串**；取自 `SYS_tbOrg.SysCode`，表示負責維護此流程定義的組織，不代表使用範圍 |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，依歸零週期產生：`YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| DefineId | varchar | 40 | NO | (計算欄位) | 由前四欄依「編號字串格式」自動計算產生（如 `WFD-IT-20260702-0001`；Seq 補零 4 碼），並建立 `UNIQUE` 約束 |
| VersionNo | integer | - | YES | - | 目前正式使用且已發行的版本號；必須指向 `WF_tbDefineProcess` 中 `Published_dt IS NOT NULL` 的同一版本；`NULL` 表示尚未發行 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)` 四欄複合鍵；`DefineId` 為 PK 四欄以 `-` 串接而成的衍生欄位，供後續流程定義版本資料或流程實例以單欄 FK 參照。`VersionNo` 若非 `NULL`，必須指向同一 `DefineId` 下存在且已發行的 `WF_tbDefineProcess` 版本；尚未發行時為 `NULL`。此規則由資料庫 trigger 驗證。

> **歸屬組織與使用範圍分離**：`OrgCode` 是流程定義的**歸屬組織**（負責設計、維護與發行此流程的單位），為必要欄位，以 `CHECK (OrgCode <> '')` 禁止空字串，並由應用層驗證對應 `SYS_tbOrg.Code` 中存在且啟用的組織（`SYS_tbOrg.Code` 可為空且未建唯一約束，故不建立實體 FK）。流程定義建立後 `OrgCode` 屬於 PK 與 `DefineId` 的一部分，不可變更。誰可以發起此流程（**使用範圍**）由 `WF_tbDefineInitiatorPermission` 另行設定（`ALL`／`USER`／`GROUP`／`ORG`），兩者互不推導：歸屬於資訊處的流程仍可授權全公司發起，歸屬組織本身也不會因此自動取得發起權限。

### WF_tbDefineInitiatorPermission (流程發起權限表)

每筆資料代表一項允許發起指定流程的規則；權限隸屬流程定義，而非流程版本，變更後立即套用於後續發起，不影響已建立的流程實例。可授權所有啟用使用者、指定使用者、使用者群組或組織；組織授權包含該組織及其下層組織。多筆規則採 **OR** 判斷，符合任一規則即可發起；沒有任何規則時一律拒絕，若要開放所有人，須明確新增 `ALL` 規則。本表即流程定義的**使用範圍**，與 `WF_tbDefine.OrgCode`（歸屬組織）分開管理，不以歸屬組織推導發起權限。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (FK: `WF_tbDefine.DefineId`) |
| TargetType | varchar | 10 | NO | - | 授權對象類型：`ALL`、`USER`、`GROUP`、`ORG` |
| User_No | varchar | 20 | YES | - | `TargetType='USER'` 時的使用者帳號 (FK: `SYS_tbUser.User_No`) |
| UserGroup_id | integer | - | YES | - | `TargetType='GROUP'` 時的群組 id (FK: `SYS_tbGroup.Id`) |
| Org_id | integer | - | YES | - | `TargetType='ORG'` 時的組織 id (FK: `SYS_tbOrg.Id`) |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> `TargetType` 與對應目標欄位由 `CHECK` 約束確保一致：`ALL` 不填目標欄位；`USER`／`GROUP`／`ORG` 必須且只能填各自對應欄位。各類對象分別以部分唯一索引防止同一流程定義重複授權相同對象。發起時，應用層須驗證登入者為啟用使用者、流程定義有已發行版本，並在建立草稿或正式送出時執行發起權限檢查；群組授權比對使用者目前的 `UserGroup_id`，組織授權比對使用者目前組織及其祖先鏈。前端顯示或隱藏流程入口不能取代後端授權檢查。

### WF_tbDefineProcess (流程定義樣板表)

`WF_tbDefine` 的一對多版本內容表；每筆資料代表某一流程定義的一個版本，保存該版本的流程名稱與說明。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefine.DefineId`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK)，由 1 起算 |
| ProcessName | varchar | 100 | NO | - | 流程名稱 |
| ProcessDesc | varchar | 500 | YES | - | 流程說明 |
| Published_dt | timestamp | - | YES | - | 發行時間；`NULL` 表示尚未發行；非 `NULL` 表示版本曾被發行，之後不可編輯 |
| Published_user | varchar | 20 | YES | - | 發行人員 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後修改時間 |
| update_user | varchar | 20 | YES | - | 最後修改人員 |

> PK 為 `(DefineId, VersionNo)`；`DefineId` 對 `WF_tbDefine.DefineId` 建立實體 FK，確保版本必隸屬既有流程定義。`Published_dt IS NULL` 時為可編輯草稿；發行時應在同一交易內寫入 `Published_dt`／`Published_user` 並更新 `WF_tbDefine.VersionNo`，且 `WF_tbDefine.VersionNo` 只能指向這筆已發行版本。`Published_dt` 非 `NULL` 代表此版本曾被發行；已發行版本與其關聯節點、簽核人設定均不得編輯或更新，版本切換、修改與發行規則一致由系統應用層負責。若需修改，必須新增下一個 `VersionNo`。

### WF_tbDefineNode (流程定義關卡節點表)

電子簽核的樣板節點；每一列代表某個流程版本下的一個簽核關卡。`PrevNodeCode` 以自我參考方式表示父節點；同一個父節點可以有多個子節點，因此可表示平行分支。`NodeSeq` 由系統依流程圖拓撲排序後回填，僅供查詢或顯示，不是流程關係的唯一來源。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefineProcess.DefineId`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK，FK: `WF_tbDefineProcess.VersionNo`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK)，同一流程版本下唯一；格式為 `A`~`ZZ`，配合 `PrevNodeCode` 使用 |
| NodeName | varchar | 100 | NO | - | 關卡顯示名稱 |
| PrevNodeCode | varchar | 20 | YES | - | 上一流程節點；同一流程版本的另一個 `NodeCode`，起始關卡為 `NULL` |
| RejectNodeCode | varchar | 20 | YES | - | 退回流程節點；同一流程版本的另一個 `NodeCode`，必須為本關卡的上游節點（由應用層驗證）；`NULL` 時預設退回 `Start` |
| NodeSeq | integer | - | NO | - | 拓撲排序快取；由系統依流程圖計算後填入，同一版本下不重複 |
| NodeType | varchar | 20 | NO | - | 設計期節點類型：`Start`、`Approve`、`Notify`、`Gateway`、`Condition`（條件分歧）、`Initiator`、`RejectNotify`（退回知會）、`End`；會辦不屬於流程設計節點 |
| ApproveMode | varchar | 20 | YES | - | 決策／過關規則：`Approve` 使用 `Single`、`AndSign`、`OrSign`；其他節點為 `NULL` |
| TimeoutDays | integer | - | NO | 7 | 逾時天數；超過後觸發 `TimeoutAction` |
| TimeoutAction | varchar | 20 | YES | 'RETURN_TO_INITIATOR' | 逾時處理類型：`NULL`（不作動）、`RETURN_TO_INITIATOR`（退回 `Start`，由發起人處理）、`FORWARD_TO_SUPERIOR`、`AUTO_APPROVE_NEXT`；`NULL` 時逾時不自動處理、不寫入 `TIMEOUT` 事件；`Start`／`Initiator`／`RejectNotify` 逾時設定不適用，必須為 `NULL`（`CHECK`），`TimeoutDays` 保留預設值但不使用 |
| IsDigitalSignature | boolean | - | NO | false | 是否數位簽章；`true` 時本關卡簽核人同意/退件須以自然人憑證簽章（寫入 `WF_ttProcessSign.Signature`）；僅 `Approve` 節點可為 `true`，其他節點固定 `false` |
| ConditionJson | jsonb | - | YES | - | 條件分歧規則；`NodeType = 'Condition'` 時必填（JSON 物件），其他節點必須為 `NULL`；格式與判斷方式見下方「條件分歧」說明 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DefineId, VersionNo, NodeCode)`，前兩欄整組對 `WF_tbDefineProcess` 建立實體 FK，確保關卡屬於指定流程版本。`PrevNodeCode`／`RejectNodeCode` 以 `(DefineId, VersionNo, NodeCode)` 對本表建立可延遲的複合自我 FK，確保節點只能連至同一版本。多個節點可以擁有相同的 `PrevNodeCode`，表示同一父節點展開多個平行分支。**會辦不是流程設計階段建立的節點**；流程發起後如需會辦，使用執行期動態節點 `COORDINATE` 加入。

> `PrevNodeCode` 只能表示每個節點的一個直接父節點；平行分支以分流 `Gateway` 作為共同父節點，合流 `Gateway` 也指向該分流節點。`WF_tbDefineGatewayGroup`／`WF_tbDefineGatewayGroupNode` 明確記錄分流 Gateway、合流 Gateway 及合流前必須完成的末端節點（例如 A2、B、C2），不依賴 `NodeSeq` 推測等待集合。Gateway 不配置簽核人。正式送出時，系統在同一交易將群組與等待節點清單複製至 `WF_ttProcessGatewayGroup`／`WF_ttProcessGatewayGroupNode`；合流引擎依執行期快照判斷等待節點是否成功完成（`AND` 須全部完成；`XOR` 只看條件分歧選取的分支），並在同一交易更新 Gateway 與後續流程。條件分歧也可作為群組的分流點（`JoinMode = 'XOR'`，擇一合流），讓各條件分支完成後收攏到同一個合流 Gateway，再共用後段關卡。多層分流以多筆群組表示，內層合流 Gateway 可作為外層群組的等待節點；群組結構與等待清單須於版本發行前驗證。
>
> **設計期節點行為／流程控制類型 (NodeType)**：`Start`（簽核發起）為流程起點，不配置簽核人，首次正式送出時隨發起人的 `SUBMIT` 通過；被退件退回時不自動通過，改為 `PENDING` 等待發起人修改後重新送出（`SUBMIT`）或撤回流程，逾時設定不適用；`Approve`（審核）為阻塞式關卡，需完成才可推進；`Notify`（知會）為非阻塞分支，發出通知後主流程直接通過、不等待回覆；`Gateway`（網關）為純邏輯分流或合流點，無簽核人；`Condition`（條件分歧）為純邏輯判斷點，無簽核人，依 `ConditionJson` 與表單值擇一分支前進；`Initiator`（發起人處理）為阻塞式關卡，由發起人處理：正常流程到達時**不自動通過**，改為 `PENDING` 等待發起人修改表單後送出（`SUBMIT`）或撤回流程，送出後才進入下一個節點；流程由其他節點退件至此時，處理方式相同（修改後重送或撤回）；逾時設定不適用（`TimeoutAction` 必須為 `NULL`），停在 `PENDING` 期間系統不會自動處理，由發起人送出或撤回；`RejectNotify`（退回知會）正常流程到達時不發通知、直接通過，只有被其他節點的 `RejectNodeCode` 指為退回目標、流程由該節點退件至此時，才依 `WF_tbDefineNodeApprover` 設定的被知會對象發出退件知會，不等待回覆，隨即通過並從其下一個節點重新往下走；`End`（結案）為流程終點，由系統自動完成且不配置簽核人。本表以 `CHECK` 約束限制上述八種值；`Start`、`Gateway`、`Condition`、`Initiator`、`End` 不可於 `WF_tbDefineNodeApprover` 配置簽核人（`Notify`／`RejectNotify` 則以該表設定被知會對象）。會辦只能在簽核發起後以執行期動態節點 `COORDINATE` 加入，不是此處的流程定義節點。
>
> **退回知會 (`RejectNotify`)**：正常流程到達時自動通過、只有被退件退回至此才作用的節點，用於「流程被退回某一段時，需通知特定人員」的情境。
> - **只有被指為退回目標時才作用**：退件關卡的 `RejectNodeCode` 指向 R（`RejectNotify`）時，該關卡（及沿用其 `RejectNodeCode` 的前加簽／會辦／轉簽動態節點）退件，R 依設定的被知會對象發出退件知會、不等待回覆，隨即通過並從 R 的下一節點重新往下走；效果相當於「退回 R 的下一節點，同時知會」。例：`A → R → B → C`，C 的 `RejectNodeCode = R`，C 退件時知會 R 的對象，再由 B 重新簽核。
> - **設定限制**：須於 `WF_tbDefineNodeApprover` 設定至少一筆被知會對象（應用層於發行時驗證）；`ApproveMode`／`ConditionJson` 為 `NULL`、`IsDigitalSignature = false`（`CHECK`）；不會進入 `PENDING`，逾時設定不適用（`TimeoutAction` 必須為 `NULL`，`CHECK`）；不可發動轉簽、前加簽、會辦或並行加簽。
> - **發行前警示**（不阻擋發行，由流程設計師決定）：(1) R 未被任何節點的 `RejectNodeCode` 指為退回目標，永遠不會作用；(2) R 與退件關卡之間沒有其他有人簽的關卡，退件後由退件關卡自己重簽。
> - **不會觸發的情形**：逾時 `RETURN_TO_INITIATOR` 固定退回 `Start`，前加簽退回新插入的加簽節點，兩者都不會觸發 `RejectNotify`；流程前進經過 R 時也不發通知。
> - **知會紀錄與確認**：與 `Notify` 相同，作為退件最終退回目標而發出知會時，寫入系統 `NOTIFY` 事件與各被知會人的 `WF_ttProcessSignNotify` 資料列，被知會人須於「待我簽核」確認，確認結果記錄於簽核歷程（見 `WF_ttProcessSignNotify`「知會關卡的知會」）。
>
> **決策／過關規則 (ApproveMode)**：`Single`（單人）代表關卡預設只有一位簽核人；`AndSign`（會簽／全過）代表名單上所有人都須同意；`OrSign`（或簽／一人過）代表任一人同意後關卡即完成，其餘人自動設為 `Skipped`。`Approve` 節點必須指定其中一種規則；`Start`／`Notify`／`Gateway`／`Condition`／`Initiator`／`RejectNotify`／`End` 不適用，固定為 `NULL`。
>
> **條件分歧 (`Condition`／`ConditionJson`)**：`Condition` 節點的直接下一關（`PrevNodeCode` 指向它的節點）即為候選分支；流程抵達時由系統依 `ConditionJson` 與流程實例表單值（`WF_ttProcessFormValue`，以 `FieldCode` 對應）判斷，**只走其中一條分支**，其餘分支的執行期節點設為 `SKIPPED`。判斷完成後本節點由系統自動通過，不配置簽核人、不設退回關卡、也不可作為退回目標；逾時設定不適用。`ConditionJson` 格式如下：
>
> ```json
> {
>   "rules": [
>     {
>       "name": "金額≥100萬或特急",
>       "to": "K",
>       "logic": "OR",
>       "conditions": [
>         { "field": "Amount",  "op": "gte", "value": 1000000 },
>         { "field": "Urgency", "op": "eq",  "value": "X" }
>       ]
>     }
>   ],
>   "default": "M"
> }
> ```
>
> - `rules` 依陣列順序判斷，**第一個成立的規則**決定走向（`to`）；全部不成立時走 `default`。`to`／`default` 必須是本節點的直接下一關 `NodeCode`，且每個直接下一關都應被至少一條規則或 `default` 指到。
> - `logic`：`AND`（`conditions` 全部成立）或 `OR`（任一成立）；`conditions` 為空陣列時該規則視為成立。
> - `field`：同流程版本 `WF_tbDefineField.FieldCode`。`op`：`eq`、`ne`、`gt`、`gte`、`lt`、`lte`、`in`、`notIn`（`value` 為陣列）、`contains`（文字包含）、`empty`、`notEmpty`（不需 `value`）。
> - `MultiSelect` 欄位（值為 JSON 陣列字串）僅可使用 `in`、`notIn`、`empty`、`notEmpty`：`in` 表示**已選項目包含 `value` 中任一選項**（交集不為空），`notIn` 表示已選項目與 `value` 完全沒有交集；`empty`／`notEmpty` 依是否有選取任何項目判斷。例：`{ "field": "Category", "op": "in", "value": ["HW", "SW"] }` 在選了 `["SW","OFF"]` 時成立。
> - 比較方式：表單值以字串保存，兩側皆可轉為數值時以數值比較，否則以字串比較（`YYYY-MM-DD` 日期字串可直接比大小）；欄位為空時大小比較一律不成立（`ne` 例外視為成立）。
> - 資料庫僅以 `CHECK` 限制「`Condition` 必須有 JSON 物件、其他節點必須為 `NULL`」；`rules`／`default` 結構、運算子、欄位存在與目標分支正確性由應用層於設計與發行前驗證，引擎執行時若無法決定走向（例如沒有 `default`）應視為流程設定錯誤。
> - **分支的收攏方式**有兩種：(1) **不合流**：各分支各自抵達 `End`；(2) **擇一合流**：以本節點為 `SplitNodeCode` 建立 `JoinMode = 'XOR'` 的 `WF_tbDefineGatewayGroup`，合流 Gateway 的 `PrevNodeCode` 同樣指向本節點（與平行分流群組結構相同），各條件分支的完成端點全數列為等待節點，合流後再接續共同的後段關卡。設定擇一合流時，合流 Gateway 雖然也是本節點的直接下一關，但**不是候選分支**，`rules[].to`／`default` 不得指向它。
> - 條件分歧位於任何群組的分支內（分流與合流之間）時，**必須**自成擇一合流群組：群組內不得有 `End`（否則該分支結案時其他分支仍在進行），未選取的分支也不得作為外層群組的等待節點；先在內層擇一合流後，再由內層合流 Gateway 作為外層群組的等待節點。
>
> `NodeSeq` 是流程圖的拓撲排序快取：新增、刪除或調整分支時，應用層必須重新計算並回填；資料庫以 `UNIQUE (DefineId, VersionNo, NodeSeq)` 防止同一版本出現重複顯示排序值，但平行分支的先後不代表簽核依序。已發行版本的節點不得編輯或更新，相關版本控制由應用層負責；若需修改流程，必須建立新的 `VersionNo`。

> **流程循環與可完成性**：`PrevNodeCode`／`RejectNodeCode` 允許形成流程循環，這是系統開放式流程設計的一部分，資料庫不以 constraint 或 trigger 禁止循環。退件路徑則有限制：`RejectNodeCode` 必須為該關卡的上游節點（定義見 `WF_ttProcessNode`「退件」），不得指向自己、下游或其他平行分支上的節點，由應用層於發行版本時驗證。應用層應提供流程可完成性分析，例如找出可能無法抵達終止狀態的路徑，並將分析結果與警示提供給流程設計師；是否修正設計、是否發行版本，以及設計是否完整，均由流程設計師決定。`NodeSeq` 僅供查詢、顯示或應用層推演使用，不代表流程必須為無環圖。

### WF_tbDefineGatewayGroup (流程定義 Gateway 群組表)

每筆資料定義一個流程版本中的分流／合流群組：`SplitNodeCode` 是分流起點 X，`GatewayNodeCode` 是合流點 Y，分支節點及 Y 的 `PrevNodeCode` 均指向 X。依 `JoinMode` 分為兩種：`AND`（平行分流）的 X 為 `Gateway`，所有分支同時進行、全部完成才合流；`XOR`（擇一合流）的 X 為 `Condition`（條件分歧），只走被選取的一條分支，該分支完成即合流。Y 一律為 `Gateway`。合流前各分支的完成端點另列於 `WF_tbDefineGatewayGroupNode`，例如 A→A2、B、C→C2 的等待節點為 A2、B、C2。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefineProcess.DefineId`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK，FK: `WF_tbDefineProcess.VersionNo`) |
| GatewayGroupCode | varchar | 20 | NO | - | Gateway 群組代碼 (PK)，同一流程版本下唯一 |
| SplitNodeCode | varchar | 20 | NO | - | 分流開始節點 X (FK: `WF_tbDefineNode.(DefineId, VersionNo, NodeCode)`)；`AND` 時為 `Gateway`，`XOR` 時為 `Condition` |
| GatewayNodeCode | varchar | 20 | NO | - | 合流節點 Y (FK: `WF_tbDefineNode.(DefineId, VersionNo, NodeCode)`) |
| JoinMode | varchar | 20 | NO | 'AND' | 合流規則：`AND`(平行分流，所有等待節點均成功完成才合流)、`XOR`(擇一合流，條件分歧選取之分支的等待節點完成即合流，未選取分支的等待節點不列入判斷) |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後修改時間 |
| update_user | varchar | 20 | YES | - | 最後修改人員 |

> PK 為 `(DefineId, VersionNo, GatewayGroupCode)`；同一分流 Gateway 或合流 Gateway 在同一流程版本中各只能屬於一個群組。分流與合流節點必須不同；合流節點須為 `NodeType='Gateway'`，分流節點於 `JoinMode='AND'` 時須為 `Gateway`、於 `JoinMode='XOR'` 時須為 `Condition`；此跨表條件由應用層於發行前驗證。群組只描述一組 X→Y，等待端點不含 X、Y，且至少要有一筆；每個等待節點必須屬於該群組由 X 展開的分支，並且是該分支合流前的完成端點。分支內另有多節點時，記錄分支真正的完成端點；巢狀分流時，內層合流 Gateway 可列為外層等待節點。發行前須驗證每條分支可抵達 Y、等待節點沒有漏列或誤列、群組巢狀關係不會造成死鎖，且群組的分支內（X 與 Y 之間）不得有 `End`。`XOR` 群組的每一條條件分支都必須列出完成端點（任何一條都可能被選取），候選分支不含 Y（見 `WF_tbDefineNode`「條件分歧」）。已發行版本及其群組資料不得編輯；修改須建立新版本。

### WF_tbDefineGatewayGroupNode (流程定義 Gateway 等待節點表)

`WF_tbDefineGatewayGroup` 的子表；每列記錄 Y 合流前必須完成的一個節點。像 A→A2、B、C→C2 的設計，應記錄 A2、B、C2，而不是只記分支起點 A、B、C。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefineGatewayGroup`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK，FK: `WF_tbDefineGatewayGroup`) |
| GatewayGroupCode | varchar | 20 | NO | - | Gateway 群組代碼 (PK，FK: `WF_tbDefineGatewayGroup`) |
| NodeCode | varchar | 20 | NO | - | 合流前等待完成的分支末端節點 (PK，FK: `WF_tbDefineNode`) |
| WaitNodeSeq | integer | - | NO | - | 等待節點顯示／列舉順序；同群組內唯一，非流程先後依據 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |

> PK 為 `(DefineId, VersionNo, GatewayGroupCode, NodeCode)`，並以 `(DefineId, VersionNo, GatewayGroupCode, WaitNodeSeq)` 建立 `UNIQUE`。`NodeCode` 必須是流程版本內的節點，不能是群組的 X 或 Y；此條件及節點確實為分支完成端點由應用層驗證。只有 `APPROVED` 可直接視為成功完成；若流程規則允許自動核准後的 `SKIPPED` 合流，應用層還須依簽核歷程確認該跳過事件代表核准，而不能只看狀態值。`XOR` 群組中，未被條件分歧選取之分支的等待節點會被設為 `SKIPPED`，這類節點**不列入**合流判斷（不是視為核准，而是本來就不需等待）。

### WF_tbDefineNodeApprover (流程定義關卡簽核人表)

`WF_tbDefineNode` 的一對多子表；一個 `Approve` 關卡可對應多筆簽核對象設定（指定人員、發起人主管、某部門主管等，見下方「簽核對象類型與解析規則」）。`Notify` 節點則以本表設定被知會對象，系統僅發出通知、不等待回覆；`RejectNotify` 節點同樣以本表設定被知會對象，但只在退件退回該節點時才通知。`Start`、`Gateway`、`Condition`、`Initiator`、`End` 為流程控制或發起人處理節點，不配置簽核對象。會辦不在流程設計階段配置，須於流程發起後以執行期動態節點 `COORDINATE` 加入。只有一位簽核人時，本表就只有一筆列。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefineNode.DefineId`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK，FK: `WF_tbDefineNode.VersionNo`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK，FK: `WF_tbDefineNode.NodeCode`) |
| ApproverSeq | integer | - | NO | - | 簽核人序號 (PK)，同一關卡下由 1 起算；僅代表資料列識別，不代表簽核順序 |
| ApproverType | varchar | 20 | NO | - | 簽核（`Notify`／`RejectNotify` 時為被知會）對象類型：`USER`(指定人員)、`INITIATOR_MGR`(發起人主管)、`INITIATOR_UPPER_MGR`(發起部門往上某級單位主管)、`ORG_RANK`(某部門某職級)、`ORG_MGR`(某部門主管)、`ORG_ALL`(某部門全體)；解析方式見下方「簽核對象類型與解析規則」 |
| ApproveUser_No | varchar | 20 | YES | - | `USER` 時必填：指定人員帳號 (FK: `SYS_tbUser.User_No`)；其他類型為 `NULL` |
| ApproveOrg_id | integer | - | YES | - | `ORG_RANK`／`ORG_MGR`／`ORG_ALL` 時必填：指定部門 (FK: `SYS_tbOrg.Id`)，僅該部門本身、不含下層單位；其他類型為 `NULL` |
| ApproveRank_id | integer | - | YES | - | `ORG_RANK` 時必填：指定職級 (FK: `SYS_tcRank.Id`)，完全相符；其他類型為 `NULL` |
| ApproveOrgLevel | smallint | - | YES | - | `INITIATOR_UPPER_MGR` 時必填：目標單位層級，對應 `SYS_tbOrg.OrgLevel`（1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級），`CHECK` 1～7；其他類型為 `NULL` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DefineId, VersionNo, NodeCode, ApproverSeq)`，前 3 欄整組對 `WF_tbDefineNode` 建立實體 FK，表示該筆設定所屬的流程版本與關卡。`ApproverType` 與對應欄位以 `CHECK` 約束確保一致（見下方「簽核對象類型與解析規則」）。`Notify` 節點中，各列改表示被知會對象，系統解析後發出通知，不建立簽核待辦、也不等待回覆；`RejectNotify` 節點相同，但僅在退件退回該節點時解析並通知。`Start`／`Gateway`／`Condition`／`Initiator`／`End` 不建立本表資料；`Initiator` 只有在退件進入發起人處理時由應用層建立待辦或作業狀態，完成後依流程定義進入下一節點。已發行版本的設定不得編輯或更新，版本控制由應用層負責。

> **簽核對象類型與解析規則**：每一列只代表一個簽核對象，依 `ApproverType` 只填寫該類型所需欄位（以 `CHECK` 約束限制，其餘欄位必須為 `NULL`）；需要多個對象時新增多列，多列之間的關係由節點 `ApproveMode` 決定。關卡每次到達時才解析（非正式送出時），以 `WF_ttProcess.InitiatorOrg_id`（發起人送出時選定的任職單位）為「發起部門」，人員任職一律取到達當日有效者（`SYS_tbUserPosition.Enabled`、`StartDate`～`EndDate` 涵蓋當日）且帳號 `SYS_tbUser.IsActive = true`：
>
> | `ApproverType` | 需求 | 填寫欄位 | 解析方式 |
> |---|---|---|---|
> | `USER` | 單人 | `ApproveUser_No` | 該帳號；帳號已停用則不產生人員 |
> | `INITIATOR_MGR` | 發起人主管 | 無 | 依 `SYS_tbUserPosition` 的「主管認定」：取發起部門的主管；發起人即為該部門主管或該部門未設主管時，沿 `SYS_tbOrg.ParentId` 往上層單位尋找第一個設有主管的單位，**不限層數**，直到頂層（`ParentId = 0`）仍無主管才不產生人員 |
> | `INITIATOR_UPPER_MGR` | 發起部門往上某級主管（如課級主管、處級主管） | `ApproveOrgLevel` | 從發起部門**本身**開始沿 `ParentId` 往上，找到第一個 `OrgLevel = ApproveOrgLevel` 的單位，取該單位主管（`IsManager`）；到頂層仍找不到該層級單位則不產生人員（跳過）；找到該層級單位但未設主管時，續沿 `ParentId` 往上，由第一個設有主管的上層單位主管簽核，到頂層仍無主管才不產生人員 |
> | `ORG_RANK` | 某部門職級 | `ApproveOrg_id`、`ApproveRank_id` | 在該部門（不含下層單位）有該職級有效任職的所有人員；職級完全相符（`SYS_tcRank.Level` 不作為簽核層級判斷），兼任／代理職級各為不同職級，需要時以多列設定 |
> | `ORG_MGR` | 某部門主管 | `ApproveOrg_id` | 該部門（不含下層單位）`IsManager` 的有效任職人員；未設主管則不產生人員 |
> | `ORG_ALL` | 某部門全體 | `ApproveOrg_id` | 在該部門（不含下層單位）有任一有效任職的所有人員（含兼任該部門者）；搭配 `OrSign` 時一人同意即可，搭配 `AndSign` 時須全體同意 |
>
> - **發起人不排除**：解析結果包含發起人時，發起人與其他人同樣須簽核，不自動排除或自動通過（例如課長發起、節點設「課級主管」，由該課長簽核）。
> - **合併與去重**：同一關卡各列解析結果合併並去除重複帳號後，以同一 `RoundId` 寫入 `WF_ttProcessNodeAssignee`。
> - **找不到人時跳過**：同一關卡全部規則合併後仍為零人（任何類型皆同，例如往上找不到指定層級的單位、`ORG_MGR` 指定部門未設主管、部門無符合人員、指定人員已停用），系統不寫入指派名單與 `PENDING`，改寫入一筆關卡層級系統 `SKIP` 事件（`ActorType = 'SYSTEM'`、`OriginalApproveUser_No = NULL`、`RoundId` 為本次到達產生的輪次編號），將節點設為 `SKIPPED` 並推進至下一節點；合流判斷以此 `SKIP` 事件視為成功。部分規則解析為零、但其他規則有人時，僅由有人的規則產生名單，節點照常簽核。本規則適用於流程**前進**到達節點；**退件**的退回目標解析為零人時不跳過，改退回 `Start`（見 `WF_ttProcessNode`「退件」）。
> - `Notify`／`RejectNotify` 節點使用相同類型與解析方式決定被知會對象。
>
> | 需求範例 | 設定方式 |
> |------|---------|
> | 固定由 E10021 簽核 | 1 列：`ApproverType='USER'`、`ApproveUser_No='E10021'` |
> | 發起人主管 | 1 列：`ApproverType='INITIATOR_MGR'` |
> | 發起部門所屬課級主管（課長／廠長／中心主任） | 1 列：`ApproverType='INITIATOR_UPPER_MGR'`、`ApproveOrgLevel=5` |
> | 發起部門所屬處的處長 | 1 列：`ApproverType='INITIATOR_UPPER_MGR'`、`ApproveOrgLevel=4` |
> | 發起部門所屬的副總經理 | 1 列：`ApproverType='INITIATOR_UPPER_MGR'`、`ApproveOrgLevel=3` |
> | 總經理 | 1 列：`ApproverType='INITIATOR_UPPER_MGR'`、`ApproveOrgLevel=2`（或 `ORG_MGR` 指定總經理室） |
> | 資訊課的課長（含正工程師兼課長、代理課長） | 3 列 `ORG_RANK`（同一部門、各一職級），`ApproveMode='OrSign'`；或 1 列 `ApproverType='ORG_MGR'` |
> | 資訊課全體，任一人同意即可 | 1 列：`ApproverType='ORG_ALL'`、`ApproveOrg_id=資訊課`，`ApproveMode='OrSign'` |
> | 處長與 E10021 都須同意 | 2 列（`INITIATOR_UPPER_MGR`、`USER` 各一），`ApproveMode='AndSign'` |
>
> **往上某級主管的層級比對**：以 `SYS_tbOrg.OrgLevel`（單位層級數值）比對，不以單位名稱的「處／課／廠／中心／組／段／股」字尾判斷，因為同一層級有不同名稱（課級有課、廠、中心）。以人事系統資料為例（括號內為主管員工編號）：
>
> | 發起部門（OrgLevel） | 7 股級 | 6 組級 | 5 課級 | 4 處級 | 3 副總經理級 | 2 總經理級 |
> |---|---|---|---|---|---|---|
> | K1422 運務處/票務中心/自動收費組/硬體維修股（7） | K1422（110105） | K1420（110108） | K1400（110035） | K1000（110612） | B2000（110071） | B1000（111249） |
> | L1210 維修處/車輛廠/檢修組（6） | 找不到 | L1210 本身（110270） | L1200（110039） | L1000（110141） | B2000（110071） | B1000（111249） |
> | D1100 企劃處/企劃課（5） | 找不到 | 找不到 | D1100 本身（110888） | D1000（110071） | B2000（110071） | B1000（111249） |
> | D1000 企劃處（4） | 找不到 | 找不到 | 找不到 | D1000 本身（110071） | B2000（110071） | B1000（111249） |
>
> - 「找不到」表示發起部門已高於該層級，依「找不到人時跳過」處理。
> - **跳級（沒有該層級單位）**：往上只比對「等於」指定層級；若組織中出現跳級（例如組直屬處、中間沒有課），課級節點視為找不到，跳過該節點，不由上一級主管代簽。
> - **有該層級單位但未設主管**：例如發起部門所屬的課存在、但課長出缺，課級節點改由該課往上第一個設有主管的單位主管（通常為處長）簽核；後續處級節點仍由處長再簽一次（照簽兩次）。
> - **處本部人員**：直接隸屬於處、不屬於任何課的人員，發起部門即為該處本身（`OrgLevel=4`），其部門幹部就是該處主管；課級以下節點（`ApproveOrgLevel` 5～7）往上找不到而跳過，不另指定課長，由處級節點的該處主管簽核（見上表 D1000 企劃處列）。
> - 一流程可依序設多個節點（例如課級 → 處級 → 副總經理級），各節點依發起部門自動對應主管；同一人兼任多個層級主管時（如上表 110071 兼企劃處處長與副總經理），各節點仍各自解析、各自簽核，**照簽兩次**，後面的節點不因前面已由同一人簽過而自動通過（與「發起人不排除」原則一致）。

>
> 執行期正式送出時，各列複製至 `WF_ttProcessNodeApprover`（執行期關卡簽核規則表）；關卡每次到達時，再由該表的有效規則解析為實際帳號後合併寫入 `WF_ttProcessNodeAssignee`（重複帳號只保留一筆）。對象於關卡到達當下解析，而非正式送出時。

### WF_tbDefineField (流程定義動態表單欄位表)

`WF_tbDefineProcess` 的一對多子表；每一列代表某個流程版本表單上的一個欄位（PrimeVue 4.5.5 元件），並以 12 分割格線自訂欄位寬度。表單設計隨流程版本保存，版本發行後不可修改。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，FK: `WF_tbDefineProcess.DefineId`；邏輯上關聯 `WF_tbDefine.DefineId`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK，FK: `WF_tbDefineProcess.VersionNo`) |
| FieldCode | varchar | 30 | NO | - | 欄位代碼 (PK)，同一流程版本下唯一；僅限英數與底線，作為表單資料 key |
| FieldLabel | varchar | 100 | NO | - | 欄位顯示名稱；`Divider` 時為分割線標題，顯示於分割線上 |
| FieldType | varchar | 20 | NO | - | 元件類型：`InputText`、`InputNumber`、`Select`（下拉單選）、`MultiSelect`（下拉多選）、`Textarea`、`DatePicker`、`FileUpload`（檔案上傳）、`Divider`（分割線，僅供版面分段，不收集資料）；以 `CHECK` 限制 |
| DateMode | varchar | 10 | YES | - | 僅 `FieldType = 'DatePicker'` 必填：`Date`（日期）、`DateTime`（日期時間）、`Time`（時間）；其他類型必須為 `NULL` |
| ColSpan | smallint | - | NO | 12 | 桌面版寬度，佔 12 分割中的格數，`CHECK (ColSpan BETWEEN 1 AND 12)`；`Divider` 固定為 12（整列） |
| ColSpanMd | smallint | - | YES | - | 平板寬度（1~12）；`NULL` 時沿用 `ColSpan` |
| ColSpanSm | smallint | - | YES | - | 手機寬度（1~12）；`NULL` 時預設 12 |
| MaxLength | smallint | - | NO | 200 | 資料長度上限，`CHECK (MaxLength BETWEEN 1 AND 200)`；`InputText`／`Textarea` 作為字元上限，`Select`／`MultiSelect`／`DatePicker` 值轉字串存放亦不得超過此長度（`MultiSelect` 以序列化後的 JSON 陣列字串計算） |
| IsRequired | boolean | - | NO | false | 是否必填；`Divider` 必須為 `false` |
| Placeholder | varchar | 100 | YES | - | 提示文字 |
| DefaultValue | varchar | 200 | YES | - | 預設值（以字串保存，依 `FieldType` 解析；`MultiSelect` 為 JSON 陣列字串，如 `["A","B"]`） |
| MinValue | numeric | - | YES | - | 僅 `InputNumber`：最小值 |
| MaxValue | numeric | - | YES | - | 僅 `InputNumber`：最大值 |
| OptionTable | varchar | 50 | YES | - | 僅 `Select`／`MultiSelect`：選項來源的資料庫資料表名稱（例如 `SYS_tbCode`）；與 `OptionItems` 擇一填寫，其他類型必須為 `NULL`；非 FK，由應用層白名單驗證 |
| OptionItems | jsonb | - | YES | - | 僅 `Select`／`MultiSelect`：自訂選單選項，JSON 陣列，格式 `[{"value":"A","label":"選項A"}, ...]`，至少一筆；與 `OptionTable` 擇一填寫，其他類型必須為 `NULL`；`value` 同欄位內不得重複，由應用層驗證 |
| SortSeq | integer | - | NO | - | 表單顯示排序（由 1 起算），同一版本下唯一；依序排列並依 `ColSpan` 累計滿 12 自動換行 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DefineId, VersionNo, FieldCode)`，前兩欄整組對 `WF_tbDefineProcess` 建立實體 FK（`ON DELETE CASCADE` 與否比照節點表）；因 `WF_tbDefineProcess.DefineId` 已 FK 至 `WF_tbDefine`，欄位亦間接隸屬該流程定義。另建 `UNIQUE (DefineId, VersionNo, SortSeq)`。已發行版本（`Published_dt IS NOT NULL`）的欄位不得編輯，需修改時新增下一個 `VersionNo` 並複製欄位，規則由應用層負責，與節點表一致。
>
> **前端對應（PrimeVue 4.5.5）**：`InputText`→`<InputText>`；`InputNumber`→`<InputNumber>`；`Select`→`<Select :options>`、`MultiSelect`→`<MultiSelect :options display="chip">`（選項來源二擇一：`OptionTable` 由後端查詢，需限定為白名單內的資料表；`OptionItems` 直接使用 JSON 內的 `value`／`label`）；`Textarea`→`<Textarea>`；`Divider`→`<Divider align="left"><b>{FieldLabel}</b></Divider>`，獨佔一整列（`col-span-12`），以 `FieldLabel` 作為分割線標題；`DatePicker` 依 `DateMode`：`Date`→`<DatePicker dateFormat="yy/mm/dd">`、`DateTime`→`<DatePicker showTime hourFormat="24">`、`Time`→`<DatePicker timeOnly hourFormat="24">`；`FileUpload`→`<FileUpload mode="basic" chooseLabel="選擇檔案" uploadLabel="上傳" customUpload @uploader="handleUpload">`。寬度以 `col-span-{ColSpan}` 搭配 `grid grid-cols-12`（Tailwind／PrimeFlex 皆可，依專案 UI 規範），`ColSpanMd`／`ColSpanSm` 對應 `md:`／`sm:` 斷點。
>
> **表單資料保存**：每個欄位值皆限 200 字元，以字串保存；日期格式 `Date`＝`YYYY-MM-DD`、`DateTime`＝`YYYY-MM-DD HH:mm`、`Time`＝`HH:mm`，`InputNumber` 以字串存十進位數值，`MultiSelect` 以 JSON 陣列字串存選項值（如 `["A","B"]`）；`FileUpload` 保存上傳檔案的 `DocumentId`（`DOC_tbDocument.DocumentId`）及 `VersionNo`（`DOC_ttDocumentVersion.VersionNo`），以 JSON 格式 `{"DocumentId":"DOC-...-0001","VersionNo":1}` 存放，或多檔案時為 `[{...}, {...}]`，於流程發起時由 `DOC_ttDocumentAttachment` 建立附件關聯至該流程實例（`BizTableName`=`'WF_ttProcess'`）。流程實例的填寫值由 `WF_ttProcessFormValue` 以 key／value 保存，`Id` FK 至 `WF_ttProcess.Id`，並於送出時依本表定義驗證（必填、長度、數值範圍、Select／MultiSelect 選項、`FileUpload` 文件存在性；檔案格式與大小於上傳時依 `WF_tbAttachmentRule` 驗證）。
>
> **分割線 (`Divider`)**：只用於把表單分成幾個段落（如「申請內容」「資訊處填寫」），以 `FieldLabel` 作為分割線標題顯示；它不是資料欄位：
> - 不收集資料：不寫入 `WF_ttProcessFormValue`，不納入 `WF_ttProcessSign.FormSnapshot`、送出驗證、條件分歧 (`ConditionJson`) 的判斷欄位；應用層收到 `Divider` 的 `FieldCode` 值時拒絕。
> - 不可設為關卡可編輯欄位（`WF_tbDefineNodeField` 由 trigger 拒絕）。
> - 版面固定獨佔一整列：`ColSpan = 12`、`ColSpanMd`／`ColSpanSm` 為 `NULL`；`IsRequired = false`；`Placeholder`、`DefaultValue` 為 `NULL`（`CHECK`）。`MaxLength` 沿用預設值，不使用。
> - 仍以 `FieldCode` 為主鍵、依 `SortSeq` 與其他欄位一起排序，因此設計時可自由插入、移動。
>
> **CHECK 規則**：`DateMode` 與 `FieldType` 互斥一致；`MinValue`／`MaxValue` 僅限 `InputNumber`；`Select`／`MultiSelect` 必須在 `OptionTable` 與 `OptionItems` 中**恰好填寫一個**（`num_nonnulls(OptionTable, OptionItems) = 1`），其他類型兩者皆須為 `NULL`；`OptionItems` 必須為非空 JSON 陣列；`MinValue <= MaxValue`。陣列元素須含字串 `value`、`label` 且 `value` 不重複，屬結構細節，由應用層驗證。

### WF_tbDefineNodeField (流程定義關卡可編輯欄位表)

`WF_tbDefineNode` 與 `WF_tbDefineField` 的對照表；每一列表示「某流程版本的某個簽核關卡，可以修改表單上的某個欄位」。沒有資料列的欄位在該關卡一律**唯讀**，因此只需設定例外。用於「核定金額由主管填寫」「承辦人補填處理結果」等，表單須在特定簽核關卡補填或修正的情境。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DefineId | varchar | 40 | NO | - | 流程定義代碼 (PK，與 `VersionNo`、`NodeCode` 組成 FK: `WF_tbDefineNode`；與 `VersionNo`、`FieldCode` 組成 FK: `WF_tbDefineField`) |
| VersionNo | integer | - | NO | - | 流程版本號 (PK) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK)；只能是 `NodeType = 'Approve'` 的關卡（trigger 檢查） |
| FieldCode | varchar | 30 | NO | - | 可編輯的欄位代碼 (PK) |
| IsRequired | boolean | - | NO | false | 本關卡是否必填：`true` 時，簽核人於本關卡同意（`APPROVE`／`COORDINATE`）時，該欄位修改後須有值；與 `WF_tbDefineField.IsRequired`（發起送出時必填）各自獨立 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DefineId, VersionNo, NodeCode, FieldCode)`；`(DefineId, VersionNo, NodeCode)` 對 `WF_tbDefineNode`、`(DefineId, VersionNo, FieldCode)` 對 `WF_tbDefineField` 各建立實體複合 FK。兩組 FK 共用 `(DefineId, VersionNo)`，由資料庫保證關卡與欄位屬於**同一流程版本**。另在 `(DefineId, VersionNo, FieldCode)` 建立索引，供刪除欄位時檢查參照。
>
> **適用關卡**：只有 `Approve`（審核）關卡可設定，由 trigger 檢查；分割線（`FieldType = 'Divider'`）不收集資料，同一 trigger 一併拒絕；`Start`／`Initiator` 本來就可修改全部欄位（見 `WF_ttProcessFormValue`「發起人關卡的修改」），`Notify`／`RejectNotify`／`Gateway`／`Condition`／`End` 沒有簽核人，皆不適用。設計中的草稿若在建立本表資料後把關卡改成其他類型，由應用層於發行前再次驗證。
>
> **版本控制**：比照節點與欄位表，已發行版本（`Published_dt IS NOT NULL`）不得編輯；建立下一個 `VersionNo` 時，與 `WF_tbDefineNode`、`WF_tbDefineField` 一併複製本表資料列。
>
> **發行前警示**（不阻擋發行，由流程設計師決定）：同一欄位被設為可編輯的兩個關卡位於**不同平行分支**（可能同時待簽）時提出警示，因為兩邊同意時會互相覆蓋（後寫入者為準）。
>
> 正式送出時，各列複製至 `WF_ttProcessNodeField`（執行期關卡可編輯欄位表）作為快照，執行期一律以快照為準，不回頭查詢本表。

### WF_ttProcess (流程實例表)

電子簽核發起後的簽核主檔；一筆代表一次依某個 `WF_tbDefineProcess` 樣板版本實際發起的簽核流程，記錄目前進度與整體狀態。關卡層級的逐筆簽核歷程由後續執行期資料表記錄。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'WF' | 業務／單據類型碼 (PK)，固定為 `'WF'`，與樣板的 `'WFD'` 區分 |
| OrgCode | varchar | 10 | NO | '' | 組織／部門代碼 (PK)，取自 `SYS_tbOrg.SysCode` |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，格式 `YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| Id | varchar | 40 | NO | (計算欄位) | 由前四欄依「編號字串格式」自動計算產生（如 `WF-IT-20260702-0001`；Seq 補零 4 碼、空 OrgCode 省略該段），並建立 `UNIQUE` 約束；展示用衍生欄位，非本表 PK |
| DefineId | varchar | 40 | NO | - | 關聯使用的流程定義代碼 (FK: `WF_tbDefineProcess.DefineId`) |
| DefineVersionNo | integer | - | NO | - | 關聯使用的流程版本號 (與 `DefineId` 組成 FK: `WF_tbDefineProcess.(DefineId, VersionNo)`) |
| BizTableName | varchar | 100 | YES | - | 綁定的業務系統／表名；由程式碼定義，非資料庫 FK |
| BizDataId | varchar | 50 | YES | - | 綁定的業務資料主鍵 ID，以文字儲存 |
| BizDocNo | varchar | 50 | YES | - | 業務單號，如採購單號、請假單號 |
| Subject | varchar | 200 | NO | - | 簽核主旨 |
| Content | text | - | YES | - | 簽核內容／申請正文；保存主旨以外的詳細說明 |
| InitiatorUser_No | varchar | 20 | NO | - | 發起人帳號 (FK: `SYS_tbUser.User_No`) |
| InitiatorOrg_id | integer | - | YES | - | 發起部門 (FK: `SYS_tbOrg.Id`)；發起人正式送出時從其有效任職中選定（預設主要任職），作為 `INITIATOR_MGR`／`INITIATOR_UPPER_MGR` 簽核對象的解析原點；`DRAFT` 時可為 `NULL`，非 `DRAFT` 時必填（`CHECK`），送出後不得變更 |
| CurrentNodeCode | varchar | 20 | YES | - | 目前停留的執行期關卡代碼；草稿狀態為 `NULL`；分流期間指向合流 Gateway，各分支進度以 `WF_ttProcessNode.NodeStatus` 表示（與 `Id` 組成 FK: `WF_ttProcessNode.(Id, NodeCode)`） |
| ProcessStatus | varchar | 20 | NO | 'DRAFT' | 流程總狀態：`DRAFT`、`IN_PROGRESS`、`APPROVED`、`WITHDRAWN` |
| StartTime | timestamp | - | YES | - | `IN_PROGRESS` 時由應用層寫入；`DRAFT` 時必須為 `NULL` |
| EndTime | timestamp | - | YES | - | `APPROVED` 或 `WITHDRAWN` 時由應用層寫入；未進入終態時為 `NULL` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)`，直接沿用 `SYS_ttIssuedSerialNumber` 的發號結果（`DocType='WF'`），並建立實體 FK。`Id` 為 PK 四欄串接而成的衍生欄位，供未來子表以單欄 FK 參照流程實例。
>
> `WF_tbDefineProcess` 的 PK 是 `(DefineId, VersionNo)`，單獨 `DefineId` 不唯一，因此本表除 `DefineId` 外另存 `DefineVersionNo`，以複合 FK 固定指向發起當下採用的流程版本，避免日後版本切換造成實例的樣板來源不明。流程由 `DRAFT` 正式送出時，`DefineVersionNo` 必須等於 `WF_tbDefine.VersionNo`，且該版本必須已發行；此後流程實例固定使用該版本，不會因主檔日後切換版本而改變。
>
> `CurrentNodeCode` 與 `Id` 組成複合 FK，參照 `WF_ttProcessNode.(Id, NodeCode)`，確保目前停留的關卡必屬於本流程實例底下的執行期節點。`ProcessStatus` 以 `CHECK` 約束限制合法列舉；狀態轉換規則由應用層負責。簽核人員的逐人狀態不儲存在 `WF_ttProcessNodeAssignee`，而以 append-only 的 `WF_ttProcessSign` 事件歷程為判斷依據；應用層依該歷程及節點的 `ApproveMode` 分析關卡是否完成、下一個可處理關卡為何，再更新 `WF_ttProcess.CurrentNodeCode`。`BizTableName`、`BizDataId`、`BizDocNo` 的不可變規則亦由應用層在送出後鎖定。

> **流程狀態欄位規則**：以下狀態轉換、時間欄位與目前關卡的一致性皆由系統應用層在同一交易中處理，不以本表 `CHECK` 約束取代：`DRAFT` 時 `StartTime` 與 `CurrentNodeCode` 必須為 `NULL`；正式送出進入 `IN_PROGRESS` 時寫入 `StartTime` 並設定 `CurrentNodeCode`；平行分支等待合流時，`CurrentNodeCode` 指向合流 Gateway 作為代表性位置，但不得用它推導待辦分支，各分支進度依 `WF_ttProcessNode.NodeStatus` 表示（詳見 `WF_ttProcessNode` 的「分流時的關卡進度表示」）；合流引擎依 `WF_ttProcessGatewayGroup` 與其等待節點快照判斷是否放行；進入 `APPROVED` 時寫入 `EndTime`；進入 `WITHDRAWN` 時寫入 `EndTime`，並將 `PENDING`／`WAITING` 的執行期節點 `NodeStatus` 更新為 `WITHDRAWN`（已 `APPROVED`／`SKIPPED` 的節點保留原狀）。

> **同時簽核處理**：同一關卡可能有多位人員同時送出簽核。關卡進入待處理時系統先為該輪每位簽核人寫入 `PENDING`，簽核事件以 `PendingSignSeq` 指向所回應的待簽列；資料庫以部分唯一索引保證每筆 `PENDING` 只能被回應一次，同一席位（本人或代理人）同一輪只有第一筆回應成功寫入，後續請求因唯一性衝突而失敗；不同簽核人仍可在 `AndSign` 等模式下各自寫入有效事件。應用層只需分析當下 `WF_ttProcessSign` 的簽核事件歷程，依 `ApproveMode` 判斷節點完成條件並更新流程狀態與 `CurrentNodeCode`。

> **流程層級鎖定**：不同席位的事件不會觸發唯一性衝突，例如或簽關卡甲退件、乙同意同時送出，或 A 分支退件時 B 分支同時完成並觸發合流；若各自更新 `WF_ttProcessNode`，最後寫入者會覆蓋前者，造成「下一關」與「退回目標」同時為 `PENDING` 等不一致狀態。因此所有會改變流程狀態的交易（簽核、退件、轉簽、送出／重送、撤回／取消、跳過、逾時、加簽／會辦插入節點、合流判定）**第一步必須以 `SELECT ... FOR UPDATE` 鎖定該筆 `WF_ttProcess`**，之後才讀取節點狀態、最大 `RoundId` 與簽核歷程並進行驗證及寫入；同一流程實例的狀態變更因此依序執行。後取得鎖者須以最新狀態重新驗證（例如節點已非 `PENDING`、輪次已變更），驗證失敗時整筆交易回復，不得寫入事件。

> **同一業務單據的送簽限制**：同一組 `(BizTableName, BizDataId)` 是否可以建立流程，屬於應用層業務規則，不由本表建立唯一約束。正式送簽前，應用層必須檢查該業務單據是否已有 `ProcessStatus = 'IN_PROGRESS'` 的流程；簽核進行中時，不得再次送簽或建立另一筆進行中的流程；業務單據資料不在本系統，簽核進行中（含退件至發起人關卡期間）是否鎖定或開放修改，由各業務系統自行決定。業務單據進入 `APPROVED` 或 `WITHDRAWN` 等終態後，是否允許重新送簽，依各業務模組規則判斷。資料庫僅在 `(BizTableName, BizDataId)` 建立一般索引，供上述應用層檢查使用。

### WF_ttProcessFormValue (流程實例表單資料表)

`WF_ttProcess` 的一對多子表，以 key／value 保存發起簽核時填寫的動態表單資料；每一列代表一個欄位的填寫值。欄位定義來自該實例所用流程版本的 `WF_tbDefineField`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，FK: `WF_ttProcess.Id`) |
| FieldCode | varchar | 30 | NO | - | 欄位代碼／Key (PK)，對應 `WF_tbDefineField.FieldCode`；分割線（`Divider`）不寫入 |
| FieldValue | varchar | 200 | YES | - | 欄位值／Value；一律以字串保存，長度不超過 200 |
| FieldText | varchar | 200 | YES | - | 僅 `Select`／`MultiSelect`：送出當下的選項顯示文字，避免來源資料表日後異動後無法顯示；`MultiSelect` 以「、」串接多個顯示文字；其他類型為 `NULL` |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |
| update_dt | timestamp | - | YES | - | 更新時間（`DRAFT` 階段、退件至 `Initiator`／`Start` 關卡由發起人修改重送時，或簽核人依 `WF_ttProcessNodeField` 修改並同意時更新） |
| update_user | varchar | 20 | YES | - | 更新人員 |

> PK 為 `(Id, FieldCode)`，`Id` 對 `WF_ttProcess.Id` 建立實體 FK（`ON DELETE CASCADE`）；`FieldValue`、`FieldText` 以 `varchar(200)` 由資料庫限制長度。`FieldCode` 不另建 FK，因為 `WF_tbDefineField` 的 PK 含版本，需由應用層以 `WF_ttProcess.(DefineId, DefineVersionNo)` 對應查詢驗證。
>
> **寫入規則**：流程為 `DRAFT` 時可新增、修改；正式送出（進入 `IN_PROGRESS`）時，應用層必須在同一交易內依 `WF_tbDefineField` 驗證必填、長度、`InputNumber` 的 `MinValue`／`MaxValue`、`Select`／`MultiSelect` 選項（值須存在於 `OptionTable` 白名單資料表或 `OptionItems` 清單中）與日期格式後寫入；送出後資料鎖定，除下列「發起人關卡的修改」與「簽核關卡的欄位修改」兩種情形外，不得再新增、更新或刪除。非必填且未填寫的欄位可不建立資料列。
>
> **發起人關卡的修改**：流程停在 `Initiator`（發起人處理）關卡（正常流程到達或被退件至此），或被退件至 `Start`（簽核發起）關卡，且該關卡 `NodeStatus = 'PENDING'` 期間，發起人（`WF_ttProcess.InitiatorUser_No`）可修改表單內容（新增、更新或刪除欄位列）後送出。規則如下：
> - 修改與送出在同一交易完成，**不支援暫存修改、稍後再送**；發起人可不修改任何內容直接送出：發起人未送出前，本表維持上次送出的內容；鎖定該流程後，確認流程為 `IN_PROGRESS`、目前停在 `PENDING` 的 `Initiator` 關卡或被退回的 `Start` 關卡，且操作者為發起人；依 `WF_tbDefineField` 重新執行與正式送出相同的驗證；覆寫本表資料並寫入 `update_dt`／`update_user`；再寫入 `WF_ttProcessSign` 的 `SUBMIT` 事件，其 `FormSnapshot` 保存修改後內容。
> - 本表只保存目前（最新送出）的內容；修改前的內容由先前事件的 `FormSnapshot` 保留，可依序比對各次送出的差異，不另建歷程表。
> - 重送後流程重新推進，位於退回關卡**下游**（重設範圍內）的 `Condition` 節點依修改後的本表內容重新判斷分支；先前輪次的簽核結果仍以當時事件的 `FormSnapshot` 為準。
> - `Initiator` 位於某 `Condition` **下游**時，發起人修改表單**不設限制**（尊重流程設計）：上游 `Condition` 已完成、不在重設範圍內，不會依修改後內容重新判斷，流程沿原已選取的分支繼續；修改後內容與先前分支判斷不一致時，以原分支為準。需要依修改內容重新判斷分支者，應由流程設計將退回目標設在該 `Condition` 上游（如 `Start`）。
> - `FileUpload` 欄位若變更檔案，須在同一交易同步維護 `DOC_ttDocumentAttachment` 與流程實例的附件關聯。
> - 發起人選擇取消流程（`WITHDRAW`）時不修改本表；流程不在上述發起人關卡時（包含簽核中及其他關卡處理退件時），發起人一律不得修改；簽核人只能依下列「簽核關卡的欄位修改」修改授權欄位。
> - 本規則僅適用於本系統的動態表單資料（本表）。`BizTableName`／`BizDataId` 指向的業務單據資料不在本系統，退件期間是否開放修改由各業務系統自行決定；本系統不同步、也不鎖定外部業務資料。
>
> **簽核關卡的欄位修改**：關卡在 `WF_ttProcessNodeField`（執行期關卡可編輯欄位表）有設定的欄位，該關卡的簽核人（本人或代理人，即該輪 `PENDING` 席位）可以修改。規則如下：
> - **只能隨同意一起送出**：修改與 `APPROVE` 或 `COORDINATE`（會辦，視同同意）事件在同一交易完成，不支援暫存；`REJECT`／`TRANSFER`／`ADD_SIGN`／`PARALLEL_ADD` 不得修改表單。交易順序：鎖定 `WF_ttProcess` → 確認關卡為 `PENDING` 且操作者回應的是本輪自己席位的 `PENDING` → 確認變動的欄位**全部**在本關卡的 `WF_ttProcessNodeField` 內（後端比對，不信任前端；其他欄位與現值不同即拒絕）→ 依 `WF_tbDefineField` 執行與送出相同的驗證，並檢查 `WF_ttProcessNodeField.IsRequired = true` 的欄位有值 → 覆寫本表並寫入 `update_dt`／`update_user`（簽核人帳號）→ 寫入簽核事件，`FormSnapshot` 保存**修改後**內容。
> - 即使簽核人沒有變更任何值，同意時仍須通過本關卡必填（`IsRequired`）檢查。
> - **會簽（`AndSign`）**：同一關卡多位簽核人都可修改，資料以最後一位同意者的內容為準；各人同意時的內容各自留在其事件的 `FormSnapshot`。並行加簽（`PARALLEL_ADD`）加入的人員屬同一關卡的席位，同樣可修改。
> - **稽核**：本表只保存最新內容；比對前後事件的 `FormSnapshot`，即可知道哪一位簽核人在哪一關修改了哪些欄位，不另建歷程表。
> - **數位簽章**：關卡 `IsDigitalSignature = true` 時，簽章內容應涵蓋修改後的表單（即該事件的 `FormSnapshot`）。
> - **之後被退件**：簽核人修改過的值保留，不還原為發起時的內容；退回發起人時，發起人看到的是目前（含簽核人修改）的內容。
> - **條件分歧**：下游的 `Condition` 依修改後內容判斷；上游已完成的 `Condition` 不重新判斷。
> - `FileUpload` 欄位若變更檔案，須在同一交易同步維護 `DOC_ttDocumentAttachment` 與流程實例的附件關聯。
>
> **值格式**：`Date`＝`YYYY-MM-DD`、`DateTime`＝`YYYY-MM-DD HH:mm`、`Time`＝`HH:mm`；`InputNumber` 以十進位數值字串保存；`Select` 的 `FieldValue` 存選項值、`FieldText` 存顯示文字；`MultiSelect` 的 `FieldValue` 存選項值 JSON 陣列字串（如 `["A","B"]`，依選項順序排列）、`FieldText` 存以「、」串接的顯示文字，兩者序列化後皆不得超過 200 字元。

### WF_ttProcessNode (執行期關卡節點/狀態)

電子簽核正式送出時，由 `WF_tbDefineNode` 將樣板關卡逐筆**複製**到本表（快照，非即時查詢樣板），並將 Gateway 群組與等待節點清單複製到 `WF_ttProcessGatewayGroup`／`WF_ttProcessGatewayGroupNode`，供流程實例執行期間使用。執行期若發生前加簽/會辦/轉簽，則在本表新增動態插入的關卡列（`IsDynamicNode = true`），並依插入類型調整父子關係；若在 Gateway 群組中新增或改變分支末端，必須在同一交易同步更新執行期等待節點清單，且在合流判定鎖定該群組，避免新增節點與 Gateway 放行競爭。並行加簽則不新增關卡列，而是在既有關卡下的 `WF_ttProcessNodeApprover`（執行期關卡簽核規則表，見下）新增規則、並將解析出的人員加入該輪 `WF_ttProcessNodeAssignee`（節點簽核人員表，見下），同時將該關卡的 `ApproveMode` 改為 `AndSign`（會簽）。各動態節點的簽核對象一律寫入 `WF_ttProcessNodeApprover`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，FK: `WF_ttProcess.Id`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK)；簽核發起前複製自 `WF_tbDefineNode.NodeCode`，執行期動態插入的關卡則另行產生新代碼，格式同樣為 `A`~`ZZ` |
| NodeName | varchar | 100 | NO | - | 關卡顯示名稱（複製自樣板，或加簽/會辦時填入） |
| PrevNodeCode | varchar | 20 | YES | - | 上一流程節點（同一流程實例內的自我參考；起始關卡為 `NULL`）；複製自樣板後，執行期若插入前加簽/會辦/轉簽關卡，會由簽核引擎改寫為新關卡的代碼（前加簽改寫原關卡本身，會辦／轉簽改寫原關卡的後繼關卡） |
| RejectNodeCode | varchar | 20 | YES | - | 退回流程節點（同一流程實例內的另一個 `NodeCode`，指定本關卡被退件時應返回的關卡）；複製自樣板的 `WF_tbDefineNode.RejectNodeCode`；前加簽／會辦／轉簽插入的動態節點沿用提出加簽／會辦／轉簽之原節點的 `RejectNodeCode`（原節點為 `NULL` 時亦為 `NULL`），不另行指定；必須為本關卡的上游節點（由應用層驗證）；`NULL` 時預設退回 `Start` |
| NodeSeq | integer | - | NO | - | 拓撲排序快取；由系統依 `PrevNodeCode` 與流程圖計算後填入，比照 `WF_tbDefineNode.NodeSeq` 慣例 |
| NodeType | varchar | 20 | NO | - | 設計期複製的關卡為 `Start`、`Approve`、`Notify`、`Gateway`、`Condition`、`Initiator`、`RejectNotify`、`End`；流程發起後另可動態插入 `PRE_ADD`（前加簽）、`COORDINATE`（會辦，取代原「後加簽」）、`TRANSFER`（轉簽），共 11 種（並行加簽不新增關卡列，故無對應的 `NodeType` 值） |
| ApproveMode | varchar | 20 | YES | - | 決策／過關規則：`Approve`、`PRE_ADD`、`COORDINATE`、`TRANSFER` 使用 `Single`、`AndSign`、`OrSign`；其他節點為 `NULL` |
| TimeoutDays | integer | - | NO | 7 | 逾時天數（複製自樣板，或加簽/會辦動作指定） |
| TimeoutAction | varchar | 20 | YES | 'RETURN_TO_INITIATOR' | 逾時處理類型；`NULL`（不動作）/`RETURN_TO_INITIATOR`（退回 `Start`）/`FORWARD_TO_SUPERIOR`/`AUTO_APPROVE_NEXT`，同 `WF_tbDefineNode.TimeoutAction` 列舉；`Start`／`Initiator`／`RejectNotify` 必須為 `NULL`（`CHECK`），逾時設定不適用 |
| IsDigitalSignature | boolean | - | NO | false | 是否數位簽章（複製自樣板，或加簽/會辦/轉簽動作指定）；`true` 時 `APPROVE`/`REJECT`/`COORDINATE` 事件須寫入 `WF_ttProcessSign.Signature`；僅 `Approve`/`PRE_ADD`/`COORDINATE`/`TRANSFER` 可為 `true` |
| ConditionJson | jsonb | - | YES | - | 條件分歧規則，複製自樣板；僅 `Condition` 必填，其他節點為 `NULL`；引擎依表單值判斷走向，未選取分支的節點設為 `SKIPPED` |
| IsDynamicNode | boolean | - | NO | false | 是否為執行期臨時動態插入的節點（`true`＝簽核發起後因前加簽/會辦/轉簽新增，非樣板原有關卡） |
| NodeStatus | varchar | 20 | NO | 'WAITING' | 節點簽核狀態；`WAITING`(尚未抵達；退件重走時亦改回此狀態)、`PENDING`(待處理)、`APPROVED`(已核准)、`SKIPPED`(已跳過，如條件分歧未選取、逾時自動同意、簽核對象解析為零人)、`WITHDRAWN`(隨主流程撤回或取消而終止) 五種；正式送出整批複製時預設為 `WAITING`，流程抵達時才改為 `PENDING`；退件不另設節點狀態，以 `WF_ttProcessSign` 歷程為準 |
| GeneratedTime | timestamp | - | NO | now() | 生成時間（簽核發起時整批複製，或加簽/會辦時單筆產生的時間） |
| CompleteTime | timestamp | - | YES | - | 完成時間（進入 `APPROVED`/`SKIPPED`/`WITHDRAWN` 等終態的時間）；`WAITING`/`PENDING` 時為 `NULL`，退件重走改回 `WAITING` 時一併清空 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(Id, NodeCode)`；`Id` 對 `WF_ttProcess.Id` 建立實體 FK（該欄為 `WF_ttProcess` 的衍生 `UNIQUE` 欄位，詳見該表說明），確保關卡節點必屬於指定的流程實例。`PrevNodeCode`／`RejectNodeCode` 則以 `(Id, NodeCode)` 對本表建立可延遲的複合自我 FK，確保前置或退回的關卡屬於同一流程實例；多個節點可以共用同一個 `PrevNodeCode` 形成平行分支。
>
> 本表**不**對 `WF_tbDefineNode` 建立實體 FK：`NodeName`/`NodeType`/`TimeoutDays`/`TimeoutAction`/`IsDigitalSignature`/`ConditionJson` 皆為簽核發起當下的**複製快照**，樣板日後若被修改或發行新版本，不應回溯影響已在執行/已完成的流程實例，比照 `SYS_ttIssuedSerialNumber.IssuedCode`「保留當時實際發出的樣子」的慣例。
>
> **節點行為／流程控制類型 (NodeType) 列舉範圍**：樣板複製而來的設計期關卡沿用 `WF_tbDefineNode` 的 `Start`(簽核發起)、`Approve`(審核)、`Notify`(知會)、`Gateway`(分流或合流)、`Condition`(條件分歧)、`Initiator`(發起人處理)、`RejectNotify`(退回知會)、`End`(結案) 八種；其中 `Start`、`Gateway`、`Condition`、`Initiator`、`End` 不配置簽核人，`Condition` 由系統依 `ConditionJson` 擇一分支並將其餘分支設為 `SKIPPED`（若為擇一合流群組的分流點，同時將合流 Gateway 設為 `PENDING`），`Initiator` 不論正常流程到達或收到退件，都等待發起人修改送出或取消（見下方「發起人處理節點 (`Initiator`) 的執行期狀態」）；`RejectNotify` 在正常流程通過時直接進入下一節點、不發通知，收到退件時則知會其被知會對象後通過，從下一節點重新往下走。執行期動態插入的關卡另有 `PRE_ADD`(前加簽)、`COORDINATE`(會辦)、`TRANSFER`(轉簽) 三種（原「後加簽」與會辦行為相同，統一以會辦 `COORDINATE` 取代，不再有 `POST_ADD`）；會辦僅在簽核發起後以 `COORDINATE` 動態加入，本表就是這些動作實際發生、留下紀錄的地方，通常會同時將 `IsDynamicNode` 設為 `true`。**並行加簽不在此列舉中**：並行加簽不插入新的關卡列，只在既有關卡下的 `WF_ttProcessNodeApprover` 新增規則並將人員加入該輪 `WF_ttProcessNodeAssignee`、並將該關卡既有的 `ApproveMode` 改為會簽（`AndSign`），因此 `NodeType` 不會出現 `PARALLEL_ADD` 這個值。
>
> 本表刻意不含逐位簽核人員欄位：一個關卡節點對應多位簽核人（`或簽`/`會簽`）的名單，比照樣板端 `WF_tbDefineNode`→`WF_tbDefineNodeApprover` 的拆分方式，另建執行期子表：`WF_ttProcessNodeApprover`（執行期關卡簽核規則表，見下）存放「應該由誰簽」的規則，`WF_ttProcessNodeAssignee`（節點簽核人員表，見下）存放每一輪解析出的實際帳號。
>
> **轉簽／加簽／會辦節點限制**：因轉簽（`TRANSFER`）、前加簽（`PRE_ADD`）或會辦（`COORDINATE`）而動態插入的新關卡（`IsDynamicNode = true`），其簽核人**只能選擇同意或退件**，不得轉簽、前加簽、會辦或並行加簽，避免轉簽鏈、加簽鏈、會辦鏈無限延伸。此為應用層規則：以 `NodeType` 為 `TRANSFER`／`PRE_ADD`／`COORDINATE` 辨識，應用層拒絕該節點的 `TRANSFER`／`ADD_SIGN`／`COORDINATE`／`PARALLEL_ADD` 事件。換言之，**僅 `NodeType = 'Approve'` 的關卡可發動轉簽、前加簽、會辦或並行加簽**（`Start`／`Initiator` 等其他節點皆不可）。另多人關卡禁用轉簽（見下方「轉簽」）。
>
> **前加簽 (`ADD_SIGN`)**：原流程若為 `A-B`，應變更為 `(加簽)-A-B`，在原 `A` 節點**上游**插入一個加簽節點，並將關卡退回加簽節點；加簽完成後流程重新到達 `A`，由 `A` 的簽核人再簽一次。
> - **插入**（同一交易，**先插入加簽節點，再寫 `ADD_SIGN` 事件**：`WF_ttProcessSign.RejectToNodeCode` 的 FK 為非延遲檢查，寫入事件時加簽節點必須已存在）：先插入 `NodeType = 'PRE_ADD'`、`IsDynamicNode = true` 的加簽節點，其 `PrevNodeCode` 取 A 原本的 `PrevNodeCode`，A 的 `PrevNodeCode` 改指向加簽節點；再由 A 的簽核人於 A 寫入 `ADD_SIGN` 事件（`PendingSignSeq` 指向其 `PENDING`，`RejectToNodeCode` 記新插入的加簽節點）；加簽對象寫入 `WF_ttProcessNodeApprover`（`Source = 'PRE_ADD'`）。A 的後繼關卡與 Gateway 等待清單不變（A 若為分支第一個節點，加簽節點接替其在分支起點的位置；A 若為合流等待節點，等待清單仍為 A）。
> - **退回加簽節點**：插入後以加簽節點為退回目標，依下方「退件」第 1～6 步處理（關閉 A 本輪其他未回應的 `PENDING`、A 改回 `WAITING`、加簽節點改為 `PENDING` 並以新的 `RoundId` 寫入加簽對象）。A 本輪的簽核紀錄因此標記為 `ADD_SIGN`，而非 `APPROVE`／`REJECT`。
> - **加簽完成**：加簽節點依其 `ApproveMode` 完成後推進至 A，A 以新的 `RoundId` 重新解析原有規則、寫入新一輪 `PENDING`，A 的簽核人再次簽核（可同意、退件、轉簽、會辦，或再次前加簽）。
> - **限制**：加簽對象須於插入當下解析至少一人，否則應用層拒絕 `ADD_SIGN`（不適用「找不到人時跳過」，避免加簽節點自動跳過又回到 A）。多人關卡（`AndSign`／`OrSign`）任一席位前加簽時，A 本輪其他席位一併結束（含已同意者），加簽完成後全部席位以新一輪重新簽核。加簽節點的簽核人只能同意或退件（見上方「轉簽／加簽／會辦節點限制」）。
> - **條件分歧分支起點不得前加簽**：A 的上一關（`PrevNodeCode`）為 `Condition` 節點時（A 為條件分歧某分支的起點），應用層拒絕 `ADD_SIGN`。因條件分歧的 `ConditionJson` 以直接下一關的 `NodeCode` 指定分支，若在 A 上游插入加簽節點，規則仍指向 A，日後退件重走重新判斷分支時會選到非直接下一關的節點。此情形可改用會辦（於 A 下游插入，不影響條件分歧規則）。
>
> **會辦 (`COORDINATE`，取代原「後加簽」)**：原流程若為 `A-B`，應變更為 `A-(會辦)-B`，在原 `A` 節點下游插入一個會辦節點。
> - **插入**：A 的簽核人於 A 寫入 `COORDINATE` 事件（`PendingSignSeq` 指向其 `PENDING`）；該事件**視同該席位同意**，A 依 `ApproveMode` 判斷是否完成時與 `APPROVE` 同等計算。同一交易插入 `NodeType = 'COORDINATE'`、`IsDynamicNode = true` 的會辦節點（`PrevNodeCode` 指向 A，A 原後繼關卡改指向會辦節點；A 若為合流等待節點，等待清單同步改為會辦節點），會辦對象寫入 `WF_ttProcessNodeApprover`（`Source = 'COORDINATE'`）。
> - **狀態**：A 因此完成時，A 改為 `APPROVED`、會辦節點改為 `PENDING` 並寫入會辦對象；A 尚未完成時（如 `AndSign` 仍有其他席位未簽），會辦節點為 `WAITING`，待 A 完成後再推進。`AndSign` 關卡多位簽核人各自會辦時，每次新增的會辦節點一律插入為 A 的直接下一關，先前已插入的會辦節點往後推（例：`A-(會辦1)-B` 再會辦得 `A-(會辦2)-(會辦1)-B`），即後提出者的會辦節點先處理。
> - **限制**：會辦對象須於插入當下解析至少一人，否則應用層拒絕 `COORDINATE`（不適用「找不到人時跳過」，避免使用者提出的會辦被靜默跳過）。
> - 會辦節點的簽核人只能同意或退件，不得再轉簽、前加簽、會辦或並行加簽（見上方「轉簽／加簽／會辦節點限制」）。
>
> **動態節點的退回目標**：前加簽的加簽節點、會辦節點、轉簽節點的 `RejectNodeCode` 一律複製提出加簽／會辦／轉簽之原節點（上例的 `A`）的 `RejectNodeCode`，不由操作者另行指定；原節點為 `NULL`（預設退回 `Start`）時亦為 `NULL`。因此加簽、會辦或轉簽對象退件時，與原節點退件退回同一個關卡（轉簽節點不會退回已改為 `Notify` 的原關卡）。
>
> **並行加簽**：不插入新關卡，改在 `WF_ttProcessNodeApprover` 為既有關卡新增規則（`Source = 'PARALLEL_ADD'`），並將解析出的人員以該輪 `RoundId` 加入 `WF_ttProcessNodeAssignee`（節點簽核人員表），同時將該關卡的 `ApproveMode` 修正為會簽（`AndSign`）。
> - **事件**：提出者於該關卡本輪寫入 `PARALLEL_ADD` 事件（`ActorType = 'USER'`，`OriginalApproveUser_No` 為提出者席位，`PendingSignSeq` 為 `NULL`）；此事件**不回應**提出者的 `PENDING`，提出者本人的待簽保留，仍須同意或退件。提出者須為該關卡目前一輪尚有未回應 `PENDING` 的席位（由應用層驗證）；新增人員的 `PENDING` 於同一交易由系統寫入。
> - **限制**：並行加簽對象於提出當下解析後，先排除該關卡本輪已有的席位（`WF_ttProcessNodeAssignee` 的 PK 含 `ApproveUser_No`，同一輪不得重複指派同一人），排除後須至少一人，否則應用層拒絕 `PARALLEL_ADD`（不寫入規則、指派或事件）。
> - 加簽節點（`PRE_ADD`）、會辦節點（`COORDINATE`）與轉簽節點（`TRANSFER`）不得並行加簽（見上方「轉簽／加簽／會辦節點限制」）。
>
> **節點狀態 (NodeStatus) 轉換**：正式送出時所有關卡整批複製，一律為 `WAITING`（尚未抵達），用以區分「已複製但流程尚未走到」與「已輪到、等待處理」的關卡。流程抵達某節點時，應用層在同一交易中將其由 `WAITING` 改為 `PENDING`；節點完成後進入 `APPROVED` 或 `SKIPPED` 並寫入 `CompleteTime`。條件分歧未選取的分支直接由 `WAITING` 設為 `SKIPPED`。
>
> **退件**：節點狀態不設「已退回」。
>
> **退回目標**：為退件關卡的 `RejectNodeCode`；`NULL` 時預設退回 `Start`。退回目標必須是退件關卡的**上游節點**，也就是自退回目標出發、依下方第 1 步的子節點邊與合流邊可抵達退件關卡；不得為退件關卡本身、其下游，或另一條平行分支上的節點。設計期由應用層於發行版本時驗證 `WF_tbDefineNode.RejectNodeCode`；執行期前加簽／會辦／轉簽插入的動態節點，`RejectNodeCode` 一律沿用提出加簽／會辦／轉簽之原節點的值（見上方「動態節點的退回目標」）；會辦／轉簽節點位於原節點下游，前加簽節點則插在原節點與其原上游之間，原節點的退回目標對動態節點同樣是上游。退回 `Start`（或 `Initiator`）後不自動通過，等待發起人修改後重新送出（`SUBMIT`）或撤回流程；退回 `RejectNotify` 時則發出退件知會後自動通過，從其下一節點重新往下走（見下方第 4、7 步）。
>
> **退回目標不是簽核關卡時改退回 `Start`**：前進與退件的處理方式不同——前進時遇到沒有人簽的節點（`Notify`、`Gateway`、`Condition`）會依其行為直接通過、進入下一節點；退件時若退回目標**執行當下**的 `NodeType` 不是有人簽的關卡，也不是 `RejectNotify`（`Start`、`Initiator`、`Approve`、`PRE_ADD`、`COORDINATE`、`TRANSFER`、`RejectNotify` 以外，例如 `Notify`、`Gateway`、`Condition`），一律改為退回 `Start`，避免退回後立即通過又回到退件關卡、形成空轉。常見情形：退回目標已因轉簽改為 `Notify`。發行版本時，應用層對 `RejectNodeCode` 指向非簽核關卡（`RejectNotify` 除外）的設計提出警示。`RejectNotify` 是刻意設計的例外：它必為退件關卡的上游，通過後往下推進最晚會在退件關卡本身停下等待簽核，不會空轉。
>
> **退回目標解析為零人時改退回 `Start`**：退回目標為有人簽的關卡，但依 `WF_ttProcessNodeApprover` 有效規則以當下人事資料解析後為零人（例如主管出缺、指定人員已停用）時，不適用前進時的「找不到人時跳過」，一律改為退回 `Start`，避免退回目標自動跳過後又回到退件關卡。因此退件交易須**先確定最終退回目標**（依序判斷節點類型與解析人數，必要時改為 `Start`），再以最終目標執行下列步驟（重設範圍依最終目標計算）；`Start`／`Initiator` 的指派人員固定為發起人，不做此判斷；`RejectNotify` 只發知會、不需簽核人，被知會對象解析為零人時不發通知，也不改退回 `Start`。
>
> **退回 `Start`／`Initiator` 時發起人已離職**：`Start`／`Initiator` 的指派人員固定為發起人，不適用「找不到人時跳過」。發起人已離職或帳號停用（`SYS_tbUser.IsActive = false`）時，退件（或正常流程到達 `Initiator`）仍照常以新的 `RoundId` 寫入發起人指派與 `PENDING`，流程停在該關卡，**由資訊部門以具管理權限的後台處置**（例如撤回流程），處置事件於 `WF_ttProcessSign` 記為 `ActorType = 'ADMIN'`。系統應於後台提供「發起人已停用、停在發起人關卡」的流程清單供資訊部門查詢處理；一般使用者介面不提供替代處置。
>
> 退件交易（已依「流程層級鎖定」鎖定 `WF_ttProcess`）依序處理：
>
> 1. **計算重設範圍**：自退回目標出發，沿兩種邊找出所有下游節點：(a) 子節點邊——`PrevNodeCode` 指向該節點的節點；(b) 合流邊——該節點若為某 `WF_ttProcessGatewayGroupNode` 的等待節點，則加入該群組的合流 Gateway（`GatewayNodeCode`）。合流 Gateway 的 `PrevNodeCode` 指向分流 Gateway，不指向分支末端，只沿 `PrevNodeCode` 會漏掉合流 Gateway 及其後續節點，因此必須同時走合流邊。重設範圍不含退回目標本身。
> 2. **關閉未回應的待簽**：重設範圍內及退件關卡本身，凡目前狀態為 `PENDING` 的節點，對其最新一輪中尚未被回應的 `PENDING` 列逐筆寫入系統 `WITHDRAW` 事件（`ActorType = 'SYSTEM'`、`OriginalApproveUser_No` = 該席位、`PendingSignSeq` 指向該 `PENDING`）。之後若有人仍對該待簽送出動作，會因部分唯一索引衝突而失敗。
> 3. **重設節點狀態**：重設範圍內狀態不是 `WAITING` 的節點（含退件關卡本身）一律改回 `WAITING` 並清空 `CompleteTime`。
> 4. **啟動退回目標**（已依上方規則確定，為有人簽且解析至少一人的關卡，或 `RejectNotify`）：退回目標改為 `PENDING`，以先前解析出的名單，並以新的 `RoundId` 寫入新一輪指派名單與 `PENDING`（退回 `Initiator`／`Start` 時，指派人員為發起人）。退回目標為 `RejectNotify` 時改為：依其有效規則解析被知會對象並發出退件知會（零人時不通知、不寫事件），以新的 `RoundId` 寫入系統 `NOTIFY` 事件及各被知會人的 `WF_ttProcessSignNotify` 資料列，不寫入指派名單與 `PENDING`，將其設為 `APPROVED` 並寫入 `CompleteTime`，推進留待第 7 步。
> 5. **仍在進行中的分流區段**：若某 Gateway 群組的分流 Gateway 不在重設範圍內（仍為 `APPROVED`），但其合流 Gateway 在重設範圍內，表示退回目標位於該群組的分支內；此時將該合流 Gateway 改回 `PENDING`，重新等待合流（等待清單不變，已完成的其他分支維持 `APPROVED`）。
> 6. **更新 `CurrentNodeCode`**：若有第 5 步改回 `PENDING` 的合流 Gateway，`CurrentNodeCode` 設為其中最外層者；否則設為退回目標。
> 7. **自 `RejectNotify` 推進**（僅退回目標為 `RejectNotify` 時）：第 1～6 步完成後，自退回目標依一般前進規則推進（含 `Gateway`／`Condition` 行為、合流判斷與「找不到人時跳過」），並依前進規則更新 `CurrentNodeCode`。推進須在第 5 步之後進行，避免合流 Gateway 放行後又被第 5 步改回 `PENDING`。
>
> 以 `P → X`、`X → {A→A2, B, C→C2} → Y → Next` 為例：分支內 A2 退回 A，重設 A2，Y 維持 `PENDING`，`CurrentNodeCode` 維持 Y；合流後 Next 退回 A2，經合流邊重設 Y、Next，Y 改回 `PENDING`，`CurrentNodeCode` 設為 Y，A2 重簽後重新合流；退回 X 之前的 P 時，X、各分支、Y、Next 全部改回 `WAITING`，`CurrentNodeCode` 設為 P。
>
> 退回 `RejectNotify` 的例子：`A → R → B → C`，C 的 `RejectNodeCode = R`。C 退件時重設 B、C（改回 `WAITING`）；R 知會其被知會對象後設為 `APPROVED`，第 7 步推進至 B，B 改為 `PENDING` 由 B 的簽核人重新簽核，`CurrentNodeCode` 設為 B。REJECT 事件的 `RejectToNodeCode` 記 R。
>
> 退件的來源關卡、簽核人、意見及退回目標，以及各次簽核結果，一律以 `WF_ttProcessSign` 的歷程為準；最終退回目標記於 `REJECT`／逾時退回事件的 `RejectToNodeCode`。流程總狀態沒有「退件結案」，退件後一定是重走，或由發起人取消（撤回）。逾時 `RETURN_TO_INITIATOR`（退回發起人）等同系統退件，**退回目標固定為 `Start`**（不依該關卡的 `RejectNodeCode`，也不退回 `Initiator`／`RejectNotify`），適用相同步驟；`TIMEOUT` 事件的 `RejectToNodeCode` 記 `Start` 關卡。
>
> **轉簽 (`TRANSFER`)**：
> - **僅限單人關卡**：只有本輪簽核人為一人的關卡可以轉簽（以該關卡最大 `RoundId` 一輪的 `WF_ttProcessNodeAssignee` 人數判斷，`ApproveMode` 為 `AndSign`／`OrSign` 但本輪僅一人者亦視為單人）。**多人關卡禁用轉簽**，應用層須拒絕其 `TRANSFER` 事件並於介面隱藏轉簽功能。
> - **轉簽時**：原關卡的簽核人寫入 `TRANSFER` 事件；同一交易在原關卡下游插入 `NodeType = 'TRANSFER'`、`IsDynamicNode = true` 的轉簽節點（`PrevNodeCode` 指向原關卡，原關卡的後繼關卡改指向轉簽節點；原關卡若為合流等待節點，等待清單同步改為轉簽節點），並將轉簽對象寫入 `WF_ttProcessNodeApprover`（`Source = 'TRANSFER'`）；轉簽節點的 `RejectNodeCode` 複製原關卡的 `RejectNodeCode`。**原關卡改為 `NodeType = 'Notify'`（知會）**：依 `CHECK` 約束一併將 `ApproveMode` 設為 `NULL`、`IsDigitalSignature` 設為 `false`，`NodeStatus` 設為 `APPROVED` 並寫入 `CompleteTime`；轉簽節點設為 `PENDING` 並以新的 `RoundId` 寫入簽核人員。原關卡的 `WF_ttProcessNodeApprover` 規則列保留，此後作為被知會對象。原關卡轉簽前的類型與過關規則可由 `TRANSFER` 事件、樣板 `WF_tbDefineNode`（樣板節點）追溯。
> - **退件重走時**：轉簽節點不刪除（依「動態節點於退件重走時保留」）。原關卡此時已是 `Notify`，重新到達時依知會節點行為處理：解析其規則、通知原簽核人並寫入 `NOTIFY` 事件與知會資料列（原簽核人須確認），不寫入 `PENDING`、不等待回覆，直接設為 `APPROVED` 並推進至轉簽節點；轉簽節點依保留的規則解析新一輪人員，由轉簽對象簽核。原簽核人不再簽核，只收到知會。
>
> **知會節點 (`Notify`) 的執行期狀態**：流程到達 `Notify` 節點時，依 `WF_ttProcessNodeApprover` 有效規則解析被知會對象並發出通知，不寫入 `PENDING`、不等待回覆，同一交易將節點設為 `APPROVED`、寫入 `CompleteTime` 並推進至下一節點；合流判斷視為成功。知會**不擋流程**，但須留下紀錄並由被知會人確認：同一交易以本次到達產生的新 `RoundId` 寫入一筆系統 `NOTIFY` 事件（`WF_ttProcessSign`），並為每位被知會人寫入一列 `WF_ttProcessSignNotify`（見該表「知會關卡的知會」）。解析為零人時沿用「找不到人時跳過」，寫入 `SKIP`、設為 `SKIPPED`，不寫 `NOTIFY`。退件重走時節點改回 `WAITING`，再次到達即**重新知會**：以新的 `RoundId` 再寫一筆 `NOTIFY` 與新的知會列，舊輪次的知會列保留。轉簽後改為 `Notify` 的原關卡同樣適用。
>
> **退回知會節點 (`RejectNotify`) 的執行期狀態**：流程前進到達時不解析規則、不發通知、不寫入 `PENDING`，也不適用「找不到人時跳過」（不寫 `SKIP` 事件），同一交易設為 `APPROVED`、寫入 `CompleteTime` 並推進；合流判斷視為成功。只有作為退件的最終退回目標時，才解析 `WF_ttProcessNodeApprover` 有效規則並發出退件知會，同時寫入 `NOTIFY` 事件與知會列（見上方「退件」第 4、7 步）。
>
> **發起人處理節點 (`Initiator`) 的執行期狀態**：流程前進到達時，同一交易將節點設為 `PENDING`，以新的 `RoundId` 將發起人寫入 `WF_ttProcessNodeAssignee` 並寫入發起人的 `PENDING`；不適用「找不到人時跳過」（指派人員固定為發起人）。發起人可修改表單後以 `SUBMIT`（`PendingSignSeq` 指向該 `PENDING`）送出，節點設為 `APPROVED` 並推進；或撤回流程（`WITHDRAW`）。發起人不得對本節點退件、轉簽、加簽或會辦。逾時設定不適用（`TimeoutAction` 為 `NULL`，與 `Start` 相同），不會產生 `TIMEOUT` 事件。被退件至此時處理方式相同（見上方「退件」第 4 步）。發起人已離職或帳號停用時，同樣停在本節點由資訊部門後台處置（見「退回 `Start`／`Initiator` 時發起人已離職」）。`Initiator` 位於 `Condition` 下游時，修改表單不會讓上游 `Condition` 重新判斷（見 `WF_ttProcessFormValue`「發起人關卡的修改」）。
>
> **動態節點於退件重走時保留**：前加簽／會辦／轉簽插入的動態節點（`IsDynamicNode = true`）一經寫入本表即成為本流程實例的正式路徑，退件時**不刪除、不還原**——節點列本身及其 `PrevNodeCode` 等結構、以及因插入而改寫的後繼關卡 `PrevNodeCode` 均維持原狀，`WF_ttProcessGatewayGroupNode` 中因此新增的等待節點亦保留。退件只依上述步驟重設其 `NodeStatus`／`CompleteTime`；重走時動態節點與樣板節點一樣依序重新到達，並以 `WF_ttProcessNodeApprover` 中保留的規則解析新一輪簽核人員。已被轉簽的原關卡因已改為 `Notify`，重新到達時只知會原簽核人並直接通過，見上方「轉簽」。
>
> **撤回／取消**：流程進入 `WITHDRAWN` 時，同一交易中將所有 `PENDING`／`WAITING` 節點改為 `WITHDRAWN` 並寫入 `CompleteTime`；已 `APPROVED`／`SKIPPED` 的節點保留原狀，作為已完成紀錄。如此待辦查詢只需 `NodeStatus = 'PENDING'`，不會撈到已撤回流程的關卡。
>
> **其他**：前加簽節點插入後即因退回而為 `PENDING`；會辦／轉簽節點若插入後立即輪到處理則寫入 `PENDING`，否則寫入 `WAITING`。合流判斷只把 `APPROVED`（及經歷程證明為核准的 `SKIPPED`）視為成功，`WAITING`／`PENDING` 一律視為未完成；`XOR` 群組中未被選取分支的等待節點不列入判斷（見 `WF_ttProcessGatewayGroup`「擇一合流執行規則」）。
>
> **分流時的關卡進度表示**：`WF_ttProcess.CurrentNodeCode` 只能存一個值，分流期間僅作為代表性位置；各分支的實際進度一律以本表 `NodeStatus` 表示，兩者分工如下：
>
> | 資訊 | 判斷方式 |
> |------|---------|
> | 流程目前所在的分流區段 | `WF_ttProcess.CurrentNodeCode` 指向該區段的合流 Gateway Y，再由 `WF_ttProcessGatewayGroup.GatewayNodeCode = Y` 找到分流 Gateway X |
> | 目前需要處理的關卡（可能多筆） | 本流程實例中 `NodeStatus = 'PENDING'` 的節點；排除不配置簽核人的 `Gateway`／`Condition` 後，再以 `WF_ttProcessNodeAssignee` 中該關卡 `RoundId` 最大的一組取得各關卡的簽核人 |
> | 尚未輪到的關卡 | `NodeStatus = 'WAITING'` |
> | 已完成的關卡 | `NodeStatus` 為 `APPROVED`／`SKIPPED`（`WITHDRAWN` 僅出現在已撤回的流程） |
> | 是否可合流 | 依 `WF_ttProcessGatewayGroupNode` 等待節點快照，全部成功完成才放行 |
>
> 以 `P → X`、`X → {A, B, C, Y}`、`A → A2`、`C → C2`、`Y → Next` 為例：
>
> | 時點 | `CurrentNodeCode` | `PENDING` | `WAITING` | 已完成 |
> |------|------------------|-----------|-----------|--------|
> | P 簽核中 | `P` | P | X、A、A2、B、C、C2、Y、Next… | Start… |
> | X 通過、展開分支 | `Y` | A、B、C、Y | A2、C2、Next… | …、P、X |
> | A、B 完成 | `Y` | A2、C、Y | C2、Next… | …、A、B |
> | A2、C 完成 | `Y` | C2、Y | Next… | …、A2、C |
> | C2 完成，合流放行 | `Next` | Next | … | …、C2、Y |
>
> 規則：
> - 分流 Gateway X 放行的同一交易中，將 X 設為 `APPROVED`、各分支第一個節點與合流 Gateway Y 設為 `PENDING`，並將 `CurrentNodeCode` 設為 Y。Y 在等待合流期間維持 `PENDING`；因 Gateway 不配置簽核人，不會出現在任何人的待辦中。
> - 分支內的節點完成、推進到同分支的下一節點時，只更新 `NodeStatus`，**不更新** `CurrentNodeCode`。`CurrentNodeCode` 只在分流放行與合流放行的交易中變更，避免不同分支同時完成時互相覆寫。
> - 合流放行的同一交易中，將 Y 設為 `APPROVED`、Y 的下一節點設為 `PENDING`，並將 `CurrentNodeCode` 設為該節點。
> - 巢狀分流時，`CurrentNodeCode` 指向最外層尚未合流的 Gateway；內層群組的進度同樣由 `NodeStatus` 表示，內層合流 Gateway 在等待期間亦為 `PENDING`。
> - 不在分流區段時，`CurrentNodeCode` 即為唯一 `PENDING` 的關卡。

### WF_ttProcessGatewayGroup (流程實例 Gateway 群組快照表)

`WF_ttProcess` 的子表；正式送出時從對應流程版本的 `WF_tbDefineGatewayGroup` 複製群組、X 分流節點、Y 合流節點與合流規則（`AND` 平行分流／`XOR` 擇一合流）。這是執行期快照，不直接 FK 至定義層；群組的合流端點及流程節點均以本流程實例的 `WF_ttProcessNode` 為準。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，FK: `WF_ttProcess.Id`) |
| GatewayGroupCode | varchar | 20 | NO | - | Gateway 群組代碼 (PK)，複製自流程版本 |
| SplitNodeCode | varchar | 20 | NO | - | 分流開始節點 X (FK: `WF_ttProcessNode.(Id, NodeCode)`)；`AND` 時為 `Gateway`，`XOR` 時為 `Condition` |
| GatewayNodeCode | varchar | 20 | NO | - | 合流節點 Y (FK: `WF_ttProcessNode.(Id, NodeCode)`) |
| JoinMode | varchar | 20 | NO | - | 合流規則快照：`AND`(平行分流)、`XOR`(擇一合流) |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |

> PK 為 `(Id, GatewayGroupCode)`；同一流程實例的分流節點及合流節點各只能屬於一個群組。正式送出時，節點、群組及至少一筆等待節點快照須在同一交易建立；快照不對 `WF_tbDefineGatewayGroup` 建立 FK，確保已發起流程不受定義異動影響。Y 必須是本實例的 `Gateway` 節點，X 於 `AND` 時為 `Gateway`、於 `XOR` 時為 `Condition`，跨表型別驗證由應用層執行。合流判斷與狀態更新須在同一交易進行且具冪等性，避免不同分支同時完成時重複放行。

### WF_ttProcessGatewayGroupNode (流程實例 Gateway 等待節點快照表)

`WF_ttProcessGatewayGroup` 的子表；正式送出時將設計階段列於 `WF_tbDefineGatewayGroupNode` 的完成端點清單複製至本表，例如 A2、B、C2。引擎只依本表的執行期快照決定 Y 要等待的節點。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，FK: `WF_ttProcessGatewayGroup`) |
| GatewayGroupCode | varchar | 20 | NO | - | Gateway 群組代碼 (PK，FK: `WF_ttProcessGatewayGroup`) |
| NodeCode | varchar | 20 | NO | - | 合流前等待完成的分支末端節點 (PK，FK: `WF_ttProcessNode.(Id, NodeCode)`) |
| WaitNodeSeq | integer | - | NO | - | 等待節點列舉順序；同群組內唯一，非流程先後依據 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |

> PK 為 `(Id, GatewayGroupCode, NodeCode)`，並以 `(Id, GatewayGroupCode, WaitNodeSeq)` 建立 `UNIQUE`。此表不對設計層建立 FK，是流程定義的執行期快照；節點 FK 僅確保等待節點屬於同一流程實例。若允許執行中新增平行會辦，應在同一交易新增執行期節點與等待列，且與合流放行互斥；Gateway 已放行後不得再修改該群組等待清單。`AND` 合流要求所有等待節點 `APPROVED`；`SKIPPED` 僅在簽核歷程可證明是政策允許的自動核准時才可視為成功；`XOR` 合流只判斷被選取分支的等待節點，未選取分支的等待節點（已由條件分歧設為 `SKIPPED`）不列入；`WAITING`／`PENDING` 為未完成，`WITHDRAWN` 表示流程已撤回，皆不得當作成功合流。分支內退件時，相關節點會改回 `WAITING`，合流自然繼續等待；合流後再退回分支內時，依 `WF_ttProcessNode` 的「退件」規則將合流 Gateway 改回 `PENDING`，以原等待清單重新判斷合流。

> **Gateway 群組執行規則**：以 `P → X`、`X → {A, B, C, Y}`、`A → A2`、`C → C2`、`Y → Next` 為例，設計群組的 `SplitNodeCode=X`、`GatewayNodeCode=Y`，等待節點列為 A2、B、C2。X 通過後啟動分支，但 Y 不得因此立即通過；每個等待節點完成時，引擎在交易中重新檢查快照清單，全部成功才將 Y 設為 `APPROVED` 並推進至 Next。巢狀分流需先完成內層群組，並可將其合流 Gateway 列為外層等待節點。執行中新增分支須先同步更新執行期節點及等待清單，與合流判定互斥；合流成功後清單封存（清單內容不再變動；但退件退回該群組分支內時，合流 Gateway 可依退件規則改回 `PENDING` 重新等待合流）。待辦查詢依執行期節點狀態（`NodeStatus = 'PENDING'`）及簽核人資料，不依賴只有單值的 `CurrentNodeCode`；各時點的狀態變化見 `WF_ttProcessNode` 的「分流時的關卡進度表示」。

> **擇一合流執行規則 (`JoinMode = 'XOR'`)**：以 `I → J`（`Condition`）、`J → {K, N, O}`、`O → Next` 為例，群組 `SplitNodeCode=J`、`GatewayNodeCode=O`，等待節點列為 K、N（各條件分支的完成端點）。
>
> 1. **抵達條件分歧**：同一交易中依 `ConditionJson` 選出分支（候選分支不含 O），將 J 設為 `APPROVED`、O 設為 `PENDING`、`CurrentNodeCode` 設為 O；未選取分支的節點設為 `SKIPPED` 並寫入系統 `SKIP` 事件；再推進選取分支的第一個節點。
> 2. **合流判斷**：選取分支的等待節點成功完成（`APPROVED`，或簽核對象解析為零人的系統 `SKIP`）即放行 O；未選取分支的等待節點不列入判斷。判斷「選取分支」以條件分歧寫入的跳過事件區分，不可只看 `SKIPPED` 狀態值。放行時同 `AND`：O 設為 `APPROVED`、推進 Next、更新 `CurrentNodeCode`。
> 3. **退件**：重設範圍與第 5 步「仍在進行中的分流區段」規則與 `AND` 相同（J 視同分流 Gateway）。退回目標位於選取分支內時，O 改回 `PENDING` 繼續等待同一分支；退回目標位於 J 上游時，J、各分支與 O 全部改回 `WAITING`，重走時依當下表單值重新判斷分支。
> 4. **巢狀**：`XOR` 群組可位於 `AND` 群組的分支內（內層合流 Gateway O 作為外層等待節點），`AND` 群組也可位於某條件分支內；群組的分支內不得有 `End`。

### WF_ttProcessNodeApprover (執行期關卡簽核規則表)

`WF_ttProcessNode` 的子表，保存流程實例中每個關卡「應該由誰簽」的規則（對象類型同 `WF_tbDefineNodeApprover`）。正式送出時由 `WF_tbDefineNodeApprover` 將樣板規則逐筆**複製**到本表（快照）；執行期前加簽、會辦、轉簽、並行加簽所指定的對象，也在同一交易寫入本表。關卡每次到達時，簽核引擎**只讀本表**的有效規則解析出實際帳號，寫入 `WF_ttProcessNodeAssignee` 作為該輪名單。樣板節點與動態節點因此使用同一套解析邏輯，動態節點在尚未到達（`WAITING`）時所指定的簽核對象也有處可存。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，與 `NodeCode` 組成 FK: `WF_ttProcessNode.(Id, NodeCode)`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK) |
| ApproverSeq | integer | - | NO | - | 規則序號 (PK)，同一關卡下由 1 起算；僅代表資料列識別，不代表簽核順序；樣板規則沿用 `WF_tbDefineNodeApprover.ApproverSeq`，執行期新增者接續取號 |
| ApproverType | varchar | 20 | NO | - | 簽核（`Notify`／`RejectNotify` 時為被知會）對象類型：`USER`(指定人員)、`INITIATOR_MGR`(發起人主管)、`INITIATOR_UPPER_MGR`(發起部門往上某級單位主管)、`ORG_RANK`(某部門某職級)、`ORG_MGR`(某部門主管)、`ORG_ALL`(某部門全體)；解析方式見下方「簽核對象類型與解析規則」 |
| ApproveUser_No | varchar | 20 | YES | - | `USER` 時必填：指定人員帳號 (FK: `SYS_tbUser.User_No`)；其他類型為 `NULL` |
| ApproveOrg_id | integer | - | YES | - | `ORG_RANK`／`ORG_MGR`／`ORG_ALL` 時必填：指定部門 (FK: `SYS_tbOrg.Id`)，僅該部門本身、不含下層單位；其他類型為 `NULL` |
| ApproveRank_id | integer | - | YES | - | `ORG_RANK` 時必填：指定職級 (FK: `SYS_tcRank.Id`)，完全相符；其他類型為 `NULL` |
| ApproveOrgLevel | smallint | - | YES | - | `INITIATOR_UPPER_MGR` 時必填：目標單位層級，對應 `SYS_tbOrg.OrgLevel`（1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級），`CHECK` 1～7；其他類型為 `NULL` |
| Source | varchar | 20 | NO | - | 規則來源：`TEMPLATE`(樣板複製)、`PRE_ADD`(前加簽)、`COORDINATE`(會辦)、`TRANSFER`(轉簽)、`PARALLEL_ADD`(並行加簽) |
| IsActive | boolean | - | NO | true | 規則是否有效；失效規則保留不刪除，關卡到達解析名單時只讀 `IsActive = true` 的列 |
| update_dt | timestamp | - | YES | - | 更新時間（規則失效時寫入） |
| update_user | varchar | 20 | YES | - | 更新人員（規則失效時寫入；系統自動失效時為 `NULL`） |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員（執行加簽、會辦、轉簽者；正式送出複製樣板時為發起人） |

> PK 為 `(Id, NodeCode, ApproverSeq)`，前兩欄整組對 `WF_ttProcessNode` 建立實體 FK。`ApproverType` 與對應欄位以 `CHECK` 約束確保一致，類型與解析方式同 `WF_tbDefineNodeApprover` 的「簽核對象類型與解析規則」。同一關卡的有效規則不得重複：以唯一索引限制 `(Id, NodeCode, ApproverType, COALESCE(ApproveUser_No, ''), COALESCE(ApproveOrg_id, 0), COALESCE(ApproveRank_id, 0), COALESCE(ApproveOrgLevel, 0)) WHERE IsActive`。`Source` 以 `CHECK` 約束限制合法值。資料列不刪除，只能將 `IsActive` 由 `true` 改為 `false`（由應用層控制）；`Start`／`Initiator`／`Gateway`／`Condition`／`End` 節點不配置規則，由 trigger 拒絕寫入（`Start`／`Initiator` 的指派人員固定為發起人，直接寫入 `WF_ttProcessNodeAssignee`）。
>
> **與相關表的分工**：
>
> | 資料表 | 內容 | 何時寫入 |
> |--------|------|---------|
> | `WF_tbDefineNodeApprover` | 樣板規則（設計期） | 流程設計、版本發行前 |
> | `WF_ttProcessNodeApprover`（本表） | 本流程實例各關卡「應該由誰簽」的規則，可為主管、部門等動態對象 | 正式送出時複製樣板；加簽／會辦／轉簽／並行加簽時新增 |
> | `WF_ttProcessNodeAssignee` | 某關卡某一輪「實際由誰簽」的確定帳號 | 關卡每次到達時，由本表解析寫入 |
>
> **寫入規則**：
> - **正式送出**：與 `WF_ttProcessNode` 複製在同一交易，將該版本所有 `WF_tbDefineNodeApprover` 列複製為 `Source = 'TEMPLATE'`。
> - **前加簽**（`(加簽)-A-B`）：加簽節點寫入指定對象（`Source = 'PRE_ADD'`）；A 的規則不變，加簽完成後流程重新到達 A，依 A 原有規則解析新一輪人員再次簽核。
> - **會辦**（`A-(會辦)-B`，取代原後加簽）：會辦節點寫入指定對象（`Source = 'COORDINATE'`）。
> - **轉簽**：轉簽產生的新節點寫入轉簽對象（`Source = 'TRANSFER'`）。
> - **並行加簽**：在既有關卡新增規則列（`Source = 'PARALLEL_ADD'`），並於同一交易以該輪 `RoundId` 將解析出的帳號加入 `WF_ttProcessNodeAssignee`、寫入其 `PENDING`，同時將關卡 `ApproveMode` 改為 `AndSign`；提出者另寫入 `WF_ttProcessSign` 的 `PARALLEL_ADD` 事件。
> - **關卡到達**：讀取本表該關卡 `IsActive = true` 的規則，依 `WF_tbDefineNodeApprover` 的「簽核對象類型與解析規則」以到達當下的人事資料解析，合併去除重複帳號後以同一 `RoundId` 寫入 `WF_ttProcessNodeAssignee`；合併後為零人時，以系統 `SKIP` 事件跳過該節點（不寫入空名單）。
>
> **退件重走**：動態節點於退件重走時保留（見 `WF_ttProcessNode` 的「動態節點於退件重走時保留」），其在本表的規則也隨節點保留、不刪除且維持有效，重新到達時據以解析新一輪簽核人員。
>
> **並行加簽的後續輪次**：`PARALLEL_ADD` 規則加入後持續有效，該關卡之後每一輪（含退件重走）都依此規則解析，並行加簽的對象每一輪都需簽核；不因關卡完成或退件重設而失效。
>
> **轉簽後重走**：轉簽只在轉簽節點（`NodeType = 'TRANSFER'`）寫入 `Source = 'TRANSFER'` 規則，不刪除原關卡的規則列；原關卡於轉簽時改為 `Notify`，其規則此後作為被知會對象，重走時只知會原簽核人並直接通過，改由轉簽節點的轉簽對象簽核（見 `WF_ttProcessNode` 的「轉簽」）。轉簽節點及其規則依「動態節點於退件重走時保留」保留。
>
> **動態節點的簽核對象類型**：前加簽／會辦／轉簽／並行加簽可指定的對象類型與一般簽核節點相同，即與 `WF_tbDefineNodeApprover` 一致（`USER`、`INITIATOR_MGR`、`INITIATOR_UPPER_MGR`、`ORG_RANK`、`ORG_MGR`、`ORG_ALL`）；關卡到達時依同一套邏輯解析。日後若再擴充對象類型，須同時擴充 `WF_tbDefineNodeApprover` 與本表，兩表維持相同的對象欄位與 `CHECK` 約束。

### WF_ttProcessNodeField (執行期關卡可編輯欄位表)

`WF_ttProcessNode` 的子表，保存流程實例中每個關卡可修改的表單欄位。正式送出時由 `WF_tbDefineNodeField` 複製（快照），比照 `WF_ttProcessNode`／`WF_ttProcessNodeApprover` 不回頭查詢樣板；轉簽插入的動態節點則於執行期新增。簽核人修改表單的規則見 `WF_ttProcessFormValue`「簽核關卡的欄位修改」。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，與 `NodeCode` 組成 FK: `WF_ttProcessNode.(Id, NodeCode)`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK)；只能是 `NodeType` 為 `Approve` 或 `TRANSFER` 的關卡（trigger 檢查） |
| FieldCode | varchar | 30 | NO | - | 可編輯的欄位代碼 (PK)，對應 `WF_tbDefineField.FieldCode`；比照 `WF_ttProcessFormValue` 不建 FK，由應用層以 `WF_ttProcess.(DefineId, DefineVersionNo)` 驗證 |
| IsRequired | boolean | - | NO | false | 本關卡是否必填（複製自樣板，轉簽時複製自原關卡） |
| Source | varchar | 20 | NO | 'TEMPLATE' | 資料來源：`TEMPLATE`（正式送出時複製樣板）、`TRANSFER`（轉簽時複製原關卡設定）；以 `CHECK` 限制 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員（正式送出複製樣板時為發起人；轉簽時為轉簽者） |

> PK 為 `(Id, NodeCode, FieldCode)`，`(Id, NodeCode)` 對 `WF_ttProcessNode` 建立實體 FK。本表為快照，資料列寫入後不更新、不刪除，因此不設 `update_dt`／`update_user`。
>
> **寫入時機**：
> - **正式送出**：與 `WF_ttProcessNode`、`WF_ttProcessNodeApprover` 複製在同一交易，將該版本所有 `WF_tbDefineNodeField` 列複製為 `Source = 'TEMPLATE'`。
> - **轉簽**：轉簽代替原簽核人處理，因此插入 `TRANSFER` 節點的同一交易，將原關卡的本表資料列複製到轉簽節點（`Source = 'TRANSFER'`）。原關卡改為 `Notify` 後不再有人簽核，其資料列保留但不會再被使用。
> - **前加簽（`PRE_ADD`）／會辦（`COORDINATE`）**：插入的節點**不可**修改表單（不寫入本表），只提供意見；原關卡重新簽核時仍依原設定修改。
> - **並行加簽**：不新增節點，加入的人員屬於同一關卡，沿用該關卡的本表設定。
>
> **退件重走**：資料列不受退件影響；關卡重新到達時，新一輪簽核人依相同設定修改。

### WF_ttProcessNodeAssignee (節點簽核人員表)

`WF_ttProcessNode` 的子表：當簽核發起、或流程推演至某關卡時，簽核引擎依據該關卡在 `WF_ttProcessNodeApprover`（執行期關卡簽核規則表）中的有效角色/人員規則，**計算出這一次實際要簽核的所有人員**（角色動態解析為具體帳號、指定人員則直接採用），逐一寫入本表，作為該關卡實際的簽核人員名單。每次簽核關卡到達（含首次抵達、退件重走再次抵達）都視為新的一輪，該輪全部簽核人員於同一交易以**同一個 `RoundId` 時間戳記**寫入；歷次輪次名單皆保留，不覆寫、不刪除。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，與 `NodeCode` 組成 FK: `WF_ttProcessNode.(Id, NodeCode)`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK) |
| RoundId | varchar | 20 | NO | - | 輪次編號 (PK)：關卡每次到達時產生的時間戳記字串，只作為編號使用，格式 `yyyyMMddHHmmssffff`（18 碼數字，比照 `SYS_ttToken.TokenTime`，以 `CHECK` 檢查）；簽核關卡到達時依規則寫入簽核人員，該輪同一關卡全部人員為同一值，用以區分同一關卡的不同輪次；由應用層於寫入時給定，該輪並行加簽新增人員沿用同值 |
| ApproveUser_No | varchar | 20 | NO | - | 簽核人帳號 (PK)，FK: `SYS_tbUser.User_No` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(Id, NodeCode, RoundId, ApproveUser_No)`，前兩欄 `(Id, NodeCode)` 整組對 `WF_ttProcessNode` 建立實體 FK（同一關卡下的簽核人集合）。與樣板端 `WF_tbDefineNodeApprover` 不同，本表不需要額外的 `ApproverSeq` 序號欄位：樣板階段允許用「角色」表示一群尚未確定人選的簽核人，所以要靠序號區分多筆角色/人員設定；但本表是引擎**已經解析完成**的結果，每一列都對應一個確定的實際帳號，`ApproveUser_No` 本身即可保證同一關卡同一輪不會重複指派同一人，直接以此欄收尾複合鍵即可。`RoundId` 不設預設值，由應用層在關卡到達時取一次時間、格式化為 `yyyyMMddHHmmssffff` 字串並套用於該輪所有列（固定長度數字字串，字串排序即時間排序），確保同一輪的值完全相同；不同輪次的 `RoundId` 必然不同，故退件重走可再次指派同一人而不違反 PK。
>
> **發起人指派**：`Start`／`Initiator` 設計期不配置簽核人，但執行期由應用層將發起人（`WF_ttProcess.InitiatorUser_No`）寫入本表作為該關卡唯一指派人員，供 `SUBMIT` 事件通過 `WF_ttProcessSign` 的指派人複合 FK：正式送出時寫入 `Start`；正常流程到達 `Initiator`，或退件退回 `Initiator`（或 `Start`）時，於同一交易以新的 `RoundId` 寫入該關卡。`Gateway`／`Condition`／`End` 不寫入本表。
>
> 本表僅記錄「這個關卡這一輪要哪些人簽」，不含每位簽核人目前的簽核狀態、意見、時間等欄位，也不作為逐人狀態投影；逐人簽核狀態與動作紀錄一律以 append-only 的 `WF_ttProcessSign` 為準。應用層分析 `WF_ttProcessSign` 搭配節點的 `ApproveMode` 後，更新 `WF_ttProcessNode.NodeStatus`、流程的 `ProcessStatus` 與 `WF_ttProcess.CurrentNodeCode`。
>
> **目前簽核人員判定**：關卡的簽核人員以本表中該關卡 `RoundId` **最大**的一組為準（`RoundId` 為固定 18 碼數字字串，字串大小即時間先後）；較早輪次的名單僅保留作為歷程，不再具有簽核資格。應用層寫入 `WF_ttProcessSign` 的人工事件時，須在鎖定該流程後驗證事件的 `RoundId` 等於該關卡目前的最大 `RoundId`，資料庫 FK 只能確保席位存在於「某一輪」，無法判斷該輪是否為最新輪。待辦、通知、權限判斷等所有「目前簽核人」查詢皆須以最大 `RoundId` 篩選：
>
> ```sql
> SELECT a.ApproveUser_No
>   FROM WF_ttProcessNodeAssignee a
>  WHERE a.Id = :Id AND a.NodeCode = :NodeCode
>    AND a.RoundId = (SELECT MAX(RoundId) FROM WF_ttProcessNodeAssignee
>                         WHERE Id = :Id AND NodeCode = :NodeCode);
> ```
>
> 因以最大值判定最新輪次，新一輪的 `RoundId` 必須大於該關卡所有既有輪次；應用層產生時應確認此條件（多台應用伺服器時注意時鐘一致，或改取資料庫時間），否則不得寫入。

### WF_ttProcessSign (簽核意見與紀錄表)

當關卡進入待處理（系統寫入**待簽**）、發起人**送出**，或簽核人員、代理人、系統對某關卡執行**同意**、**退件**、**轉簽**、**前加簽**、**會辦**、**並行加簽**、**撤回／取消**、**跳過**或**逾時處理**時，產生一筆不可回溯變更的歷程紀錄；本表為 append-only 執行期紀錄表，只允許 `INSERT`，禁止 `UPDATE` 與 `DELETE`。資料庫以 trigger 拒絕修改或刪除，應用程式資料庫角色亦應只授予 `INSERT`／`SELECT` 權限；若需更正，必須新增更正事件，不得覆寫原紀錄。`SignTime` 是資料庫伺服器記錄事件的時間；`ApproveUser_No`／`OriginalApproveUser_No`、操作者快照及請求來源欄位保留該次事件的稽核資訊。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，FK: `WF_ttProcess.Id`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK) |
| RoundId | varchar | 20 | NO | - | 事件所屬的關卡輪次編號 (PK)，格式 `yyyyMMddHHmmssffff`（18 碼數字，以 `CHECK` 檢查），與 `WF_ttProcessNodeAssignee.RoundId` 同值；僅作為輪次編號，事件發生時間以 `SignTime` 為準；等於該輪 `WF_ttProcessNodeAssignee.RoundId`（與 `Id, NodeCode, OriginalApproveUser_No` 組成 FK）；未曾到達即被系統處理的關卡（如條件分歧未選取的 `SKIP`）無指派名單，以系統判定時間作為輪次；`Notify`／`RejectNotify` 不寫指派名單，`NOTIFY` 事件以本次知會產生的新輪次編號記錄（須大於該關卡既有輪次） |
| SignSeq | integer | - | NO | - | 簽核流水號 (PK)，同一關卡同一輪下第幾筆簽核紀錄，由 1 起算 |
| ApproveUser_No | varchar | 20 | YES | - | 實際執行事件的人員帳號 (FK: `SYS_tbUser.User_No`)；代理簽核時為代理人；`ADMIN` 事件為執行後台處置的資訊部門人員；系統產生的 `PENDING`／`WITHDRAW`／`SKIP`／`TIMEOUT` 事件為 `NULL` |
| OriginalApproveUser_No | varchar | 20 | YES | - | 原簽核人帳號（指派席位）；本人簽核時與 `ApproveUser_No` 相同，代理簽核時為被代理人；`PENDING` 必填（待簽人員）；針對整個關卡或流程的系統事件為 `NULL`（與 `Id, NodeCode, RoundId` 組成 FK: `WF_ttProcessNodeAssignee`） |
| PendingSignSeq | integer | - | YES | - | 本事件回應的 `PENDING` 待簽列 `SignSeq`（與 `Id, NodeCode, RoundId, OriginalApproveUser_No` 組成自我參照 FK，限同一輪、同一席位）；`APPROVE`／`REJECT`／`TRANSFER`／`ADD_SIGN`／`COORDINATE` 必填，針對單一席位的 `WITHDRAW`／`SKIP`／`TIMEOUT` 應填；`SUBMIT` 首次送出為 `NULL`；於 `Initiator` 送出（正常到達或退件）及退件後於 `Start` 重送時必填（指向發起人該輪的 `PENDING`）；`PENDING`、`PARALLEL_ADD`（不回應待簽）及關卡／流程層級系統事件為 `NULL` |
| ActorType | varchar | 20 | NO | - | 事件操作者類型：`USER`(使用者)、`SYSTEM`(系統服務)、`ADMIN`(資訊部門以管理權限於後台處置) |
| ActorNameSnapshot | varchar | 100 | YES | - | 事件當下操作者顯示名稱快照；系統事件可為 `NULL` |
| SignStatus | varchar | 20 | NO | - | 簽核事件；`PENDING`(待簽，系統寫入)、`SUBMIT`(送出，含首次送出、於 `Initiator` 關卡送出及退件後修改再送出)、`APPROVE`(同意)、`REJECT`(退件)、`TRANSFER`(轉簽)、`ADD_SIGN`(前加簽，本關卡退回新插入的加簽節點)、`COORDINATE`(會辦，視同本席位同意並於下游插入會辦節點)、`PARALLEL_ADD`(並行加簽，於本關卡新增簽核人；不回應待簽)、`WITHDRAW`(撤回或取消)、`SKIP`(跳過)、`TIMEOUT`(逾時)、`NOTIFY`(知會，系統於 `Notify` 到達或 `RejectNotify` 收到退件時寫入，被知會人列於 `WF_ttProcessSignNotify`) |
| SignComment | varchar | 500 | YES | - | 簽核意見/評語 |
| Signature | bytea | - | YES | - | 自然人憑證數位簽章；關卡 `WF_ttProcessNode.IsDigitalSignature = true` 時，`APPROVE`/`REJECT`/`COORDINATE` 事件由應用層建議必填（跨表條件，資料庫不以 CHECK 約束，允許空值） |
| FormSnapshot | jsonb | - | NO | - | 本事件當下不可變的表單資料快照；JSON 物件，至少保存欄位代碼、值及顯示文字，應用層每次新增事件均須提供；`SUBMIT` 保存送出當下內容（退件後修改再送出使用修改後內容） |
| ClientIp | inet | - | YES | - | 事件請求來源 IP；僅信任已設定的反向代理所提供的轉送標頭，系統事件可為 `NULL` |
| UserAgent | text | - | YES | - | 事件請求的 User-Agent；系統事件可為 `NULL` |
| RequestId | varchar | 100 | YES | - | 請求追蹤識別碼，用於關聯同一次請求的應用程式日誌 |
| SignTime | timestamptz | - | NO | clock_timestamp() | 資料庫伺服器記錄事件的時間（含時區）；不使用用戶端時間作為可信簽核時間 |
| TimeoutAction | varchar | 20 | YES | - | 逾時處理類型；`SignStatus = 'TIMEOUT'` 時必填，記錄 `RETURN_TO_INITIATOR`/`FORWARD_TO_SUPERIOR`/`AUTO_APPROVE_NEXT`；其他事件為 `NULL` |
| RejectToNodeCode | varchar | 20 | YES | - | 退回目標關卡代碼（與 `Id` 組成 FK: `WF_ttProcessNode.(Id, NodeCode)`）；`REJECT` 及 `TIMEOUT`（`TimeoutAction = 'RETURN_TO_INITIATOR'`，固定記 `Start`）必填，記錄實際退回的**最終**目標（已套用「非簽核關卡或解析為零人時改退回 `Start`」規則後的結果）；`ADD_SIGN` 必填，記錄本次插入並退回的加簽節點；其他事件必須為 `NULL` |

> PK 為 `(Id, NodeCode, RoundId, SignSeq)`；`RoundId` 標示事件所屬的關卡輪次，`SignSeq` 只作為同一關卡同一輪事件的歷程排序鍵，取號衝突時由資料庫唯一性處理並由寫入端重試。另以 `UNIQUE (Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No)` 作為 `PendingSignSeq` 自我參照複合 FK 的被參照鍵。每筆事件都必須在同一交易中寫入 `FormSnapshot`，快照應包含當時完整表單欄位值與顯示文字；若簽核判斷依賴外部業務資料，應由業務模組明確納入快照。`SUBMIT` 必須保存送出當下的內容，退件後修改再送出時不得沿用修改前快照。歷程列只能新增，禁止更新或刪除；任何修正、撤銷或補充都必須新增一筆事件保存原始紀錄。
>
> **FK 關係**：`Id` 對 `WF_ttProcess.Id` 建立實體 FK；`(Id, NodeCode)` 整組對 `WF_ttProcessNode.(Id, NodeCode)` 建立實體 FK，確保這筆簽核紀錄所屬的關卡存在（任何事件都會檢查）；`(Id, NodeCode, RoundId, OriginalApproveUser_No)` 整組對 `WF_ttProcessNodeAssignee.(Id, NodeCode, RoundId, ApproveUser_No)` 建立實體 FK，確保原簽核人（席位）為該關卡「該輪」的指派人員；`ApproveUser_No` 對 `SYS_tbUser.User_No` 建立 FK，記錄實際執行人；`(Id, NodeCode, RoundId, PendingSignSeq, OriginalApproveUser_No)` 自我參照 `(Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No)`，確保回應的是同一輪、同一席位的待簽列（被參照列必須為 `PENDING` 屬跨列條件，由應用層驗證）。複合 FK 在 `OriginalApproveUser_No` 為 `NULL` 時依 PostgreSQL 預設的 `MATCH SIMPLE` 語意略過檢查，因此關卡／流程層級的系統事件不能只依賴 NULL 辨識來源，仍須由權限與服務流程控管。
>
> **代理簽核**：`ApproveUser_No` 記實際執行人、`OriginalApproveUser_No` 記原簽核人（指派席位）；本人簽核時兩欄相同，代理人代為簽核時分別為代理人與被代理人。指派人 FK 以 `OriginalApproveUser_No` 為準，代理關係（`SYS_tbDelegate`）是否於事件當下有效由應用層驗證。
>
> **待簽與回應**：關卡進入待處理時，系統於同一交易為該輪每位需簽核人員寫入一筆 `PENDING`（`ActorType = 'SYSTEM'`、`ApproveUser_No = NULL`、`OriginalApproveUser_No` = 該人員）；每位人員的目前狀態為其在該輪的最新一筆事件；只有該關卡最大 `RoundId` 一輪的 `PENDING` 可被人工回應，較早輪次的 `PENDING` 即使未被回應也視為失效。人工回應前，應用層須在鎖定流程後同時驗證：該關卡 `NodeStatus = 'PENDING'`、事件 `RoundId` 等於該關卡最大 `RoundId`（`WF_ttProcessNodeAssignee`）、所回應的 `PENDING` 尚未被回應——僅比對 `RoundId` 不足，因退件後關卡改回 `WAITING`、尚未重新到達前，最大 `RoundId` 仍是舊一輪。退件時須依 `WF_ttProcessNode` 的「退件」規則，以系統 `WITHDRAW` 關閉被重設關卡中未回應的 `PENDING`，使資料庫唯一性也能擋下對舊待簽的回應。回應事件以 `PendingSignSeq` 指向所回應的 `PENDING` 列，資料庫以部分唯一索引 `(Id, NodeCode, RoundId, PendingSignSeq) WHERE PendingSignSeq IS NOT NULL` 保證每筆 `PENDING` 只能被回應一次：本人與代理人共用同一席位，同一輪只有第一筆人工或系統回應有效，唯一性衝突的後續請求不得視為有效簽核。退件重走時關卡以新的 `RoundId` 寫入新一輪指派名單與 `PENDING`，可再次簽核。不同簽核人可在 `AndSign` 等模式下各自寫入有效事件；應用層必須在同一個簽核交易中寫入本表、依 `ApproveMode` 分析節點完成條件，並更新 `WF_ttProcessNode.NodeStatus`、`WF_ttProcess.ProcessStatus` 及 `WF_ttProcess.CurrentNodeCode`，不在 `WF_ttProcessNodeAssignee` 另存逐人狀態。
>
> **送出 (SUBMIT)**：`SUBMIT` 為發起人的人工事件（`ActorType = 'USER'`，`OriginalApproveUser_No = WF_ttProcess.InitiatorUser_No`），含首次送出、於 `Initiator` 關卡送出及退件後修改再送出。首次送出記於 `Start` 關卡；正常流程到達 `Initiator` 時的送出記於該 `Initiator` 關卡；重送記於退回目標關卡（退回 `Initiator` 時記於該 `Initiator` 關卡，流程未設計 `Initiator` 或退回 `Start` 時記於 `Start` 關卡），由應用層驗證。發起人須事先以該輪 `RoundId` 寫入該關卡的 `WF_ttProcessNodeAssignee`，以通過指派人複合 FK。
>
> **重送防重複**：流程到達 `Initiator`（正常到達或退件）及退件至 `Start` 時，系統為發起人寫入該輪 `PENDING`；此時的 `SUBMIT` 必須以 `PendingSignSeq` 指向該 `PENDING`，由部分唯一索引保證只能回應一次。首次送出沒有 `PENDING`，`PendingSignSeq` 為 `NULL`，由鎖定流程後檢查 `ProcessStatus = 'DRAFT'` 防止重複。另以部分唯一索引 `(Id, NodeCode, RoundId) WHERE SignStatus = 'SUBMIT'` 保證同一關卡每一輪最多一筆 `SUBMIT`，連按兩次或多個分頁同時送出時，後到者因唯一性衝突失敗。
>
> **後台處置 (`ActorType = 'ADMIN'`)**：資訊部門以具管理權限的後台處置流程時（例如退回 `Start`／`Initiator` 時發起人已離職，由資訊部門撤回流程），事件記為 `ActorType = 'ADMIN'`：`ApproveUser_No` 記執行處置的資訊部門人員；處置特定席位時 `OriginalApproveUser_No` 記該席位（如發起人）並以 `PendingSignSeq` 指向其 `PENDING`，流程／關卡層級的處置則為 `NULL`；`ActorNameSnapshot` 保存管理者名稱。管理權限由應用層驗證，不經 `SYS_tbDelegate`，因此與代理簽核（`USER`，兩帳號不同）可明確區分。
>
> **切換帳號時禁止簽核**：切換帳號只能瀏覽（見 `SYS_ttImpersonation` 的「切換期間唯讀」），因此不得寫入任何人工簽核事件，包括 `SUBMIT`、`APPROVE`、`REJECT`、`TRANSFER`、`ADD_SIGN`、`COORDINATE`、`PARALLEL_ADD` 及人工 `WITHDRAW`，也不得確認知會（`WF_ttProcessSignNotify.ConfirmTime`）；可瀏覽流程、表單與簽核紀錄。本表因此不需記錄切換資訊。管理員需要處置流程時，應以本人帳號使用後台處置（`ActorType = 'ADMIN'`）。
>
> **退回目標紀錄**：`REJECT` 與逾時退回（`TIMEOUT` + `RETURN_TO_INITIATOR`）事件以 `RejectToNodeCode` 記錄實際退回的最終目標關卡，稽核時不需由後續事件推算；若因退回目標不是有人簽的關卡或解析為零人而改退回 `Start`，此欄記 `Start` 關卡，原設定可由退件關卡的 `RejectNodeCode` 比對。`ADD_SIGN` 事件亦以此欄記錄所插入並退回的加簽節點（`NodeType = 'PRE_ADD'`）。
>
> **前加簽、會辦與並行加簽事件**：
> - `ADD_SIGN`：原關卡簽核人提出前加簽的人工事件，記於原關卡本輪、回應其 `PENDING`；不視為同意或退件，原關卡本輪以此結束並退回加簽節點，加簽完成後原關卡以新一輪重新簽核（見 `WF_ttProcessNode` 的「前加簽」）。同一交易中須先插入加簽節點再寫入本事件（`RejectToNodeCode` 的 FK 為非延遲檢查）；原關卡本輪其他未回應的 `PENDING` 由系統 `WITHDRAW` 關閉。
> - `COORDINATE`：原關卡簽核人提出會辦的人工事件，記於原關卡本輪、回應其 `PENDING`；判斷原關卡是否完成時**視同 `APPROVE`**，並於原關卡下游插入會辦節點（見 `WF_ttProcessNode` 的「會辦」）。關卡須數位簽章時與 `APPROVE` 同樣建議寫入 `Signature`。
> - `PARALLEL_ADD`：原關卡簽核人提出並行加簽的人工事件，記於原關卡本輪（`OriginalApproveUser_No` 為提出者席位），`PendingSignSeq` 為 `NULL`、**不回應**其 `PENDING`，提出者仍須另行同意或退件；新增的簽核對象見 `WF_ttProcessNodeApprover`（`Source = 'PARALLEL_ADD'`）與該輪 `WF_ttProcessNodeAssignee`，其 `PENDING` 由系統於同一交易寫入。
> - 被插入的加簽節點、會辦節點本身的簽核人，仍以 `APPROVE`／`REJECT` 等一般事件記錄；加簽節點、會辦節點與轉簽節點的簽核人只能同意或退件。
>
> **簽核事件 (SignStatus) 列舉**：`PENDING`(待簽)、`SUBMIT`(送出)、`APPROVE`(同意)、`REJECT`(退件)、`TRANSFER`(轉簽)、`ADD_SIGN`(前加簽)、`COORDINATE`(會辦)、`PARALLEL_ADD`(並行加簽)、`WITHDRAW`(撤回或取消)、`SKIP`(跳過)、`TIMEOUT`(逾時)、`NOTIFY`(知會)，以 `CHECK` 約束限制。`NOTIFY` 為知會關卡的系統事件（`ActorType = 'SYSTEM'`、`ApproveUser_No`／`OriginalApproveUser_No`／`PendingSignSeq` 皆為 `NULL`），只代表「系統於此時發出知會」，被知會人與確認狀態記於 `WF_ttProcessSignNotify`，不影響關卡完成判斷。發起人修改後重新送出不另設事件，統一記為 `SUBMIT`；取消沿用既有的 `WITHDRAW`，不另設 `CANCEL`。撤回／取消、跳過與逾時都必須寫入本表；其中 `TIMEOUT` 事件須在 `TimeoutAction` 記錄實際觸發的逾時處理類型，不再把逾時動作假裝成其他簽核事件。關卡 `WF_ttProcessNode.TimeoutAction` 為 `NULL`（不動作）時，逾時不觸發任何自動處理，也不寫入 `TIMEOUT` 事件。
>
> **CHECK 約束**：
> - `ActorType`：`USER` 事件必須有 `ApproveUser_No` 與 `OriginalApproveUser_No`，且不得為 `PENDING`；`SYSTEM` 事件的 `ApproveUser_No` 必須為 `NULL`，若為 `PENDING` 則 `OriginalApproveUser_No` 必填。人工事件保存操作者當時的顯示名稱，系統事件名稱可為 `NULL`。`ADMIN` 事件必須有 `ApproveUser_No`（管理者帳號），且不得為 `PENDING`／`SUBMIT`。`ADD_SIGN`／`COORDINATE`／`PARALLEL_ADD` 為簽核人的人工動作，只能是 `USER` 事件（`SYSTEM`／`ADMIN` 皆不得寫入）。`NOTIFY` 只能是 `SYSTEM` 事件，且 `OriginalApproveUser_No` 必須為 `NULL`（`USER`／`ADMIN` 皆不得寫入）。
> - `RejectToNodeCode`：`SignStatus` 為 `REJECT`／`ADD_SIGN`，或 `SignStatus = 'TIMEOUT'` 且 `TimeoutAction = 'RETURN_TO_INITIATOR'` 時必填；其他事件必須為 `NULL`。
> - `PendingSignSeq`：有值時必須小於本列 `SignSeq` 且 `OriginalApproveUser_No` 必填；`APPROVE`／`REJECT`／`TRANSFER`／`ADD_SIGN`／`COORDINATE` 必填；`PENDING`、`PARALLEL_ADD` 必須為 `NULL`；`SUBMIT` 可為 `NULL`（首次送出）或指向發起人該輪的 `PENDING`（重送，由應用層要求必填）。
> - `TimeoutAction`：`SignStatus = 'TIMEOUT'` 時必須填入逾時處理類型；其他事件類型必須為 `NULL`。
> - `FormSnapshot` 必須為 JSON 物件；`SignSeq > 0`。
>
> `WITHDRAW` 代表流程或關卡撤回，亦包含發起人選擇取消流程；`SKIP` 代表因或簽完成、流程分支判定或其他受控規則而跳過，不應使用 `TimeoutAction` 假裝成逾時。`ClientIp` 僅可由伺服器端可信的連線資訊或已設定的反向代理取得，不得直接信任任意用戶端傳入的轉送標頭。快照可能含個人資料或機密業務資料，應限制讀取權限並避免收錄密碼、Token 等認證機密。

### WF_ttProcessSignNotify (簽核知會紀錄表)

知會有兩種來源，都記於本表：(1) 簽核人在簽核關卡執行簽核動作時**手動指定知會對象**，隨該筆簽核動作於同一交易一併送出；(2) 流程設計的**知會關卡**（`Notify`、作為退件目標的 `RejectNotify`，含轉簽後改為 `Notify` 的原關卡）到達時，由系統寫入 `NOTIFY` 事件並知會其設定的對象。本表一列代表「某一筆簽核事件知會了某一位人員」，並記錄該人員是否已確認、確認時間及確認留言。知會**僅供告知，不影響簽核關卡**：被知會人不是簽核席位，不寫入 `WF_ttProcessNodeAssignee`、不寫入 `PENDING`，關卡完成判斷與 `ApproveMode` 都不讀取本表；被知會人是否確認、何時確認，都不會阻擋或推進流程。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | varchar | 40 | NO | - | 所屬流程實例鍵 (PK，與 `NodeCode, RoundId, SignSeq` 組成 FK: `WF_ttProcessSign`) |
| NodeCode | varchar | 20 | NO | - | 關卡代碼 (PK) |
| RoundId | varchar | 20 | NO | - | 簽核動作所屬的關卡輪次編號 (PK)，與 `WF_ttProcessSign.RoundId` 同值 |
| SignSeq | integer | - | NO | - | 發出知會的簽核事件流水號 (PK)，指向 `WF_ttProcessSign.SignSeq`；人工簽核動作或知會關卡的系統 `NOTIFY` 事件 |
| NotifyUser_No | varchar | 20 | NO | - | 被知會人帳號 (PK，FK: `SYS_tbUser.User_No`) |
| NotifyNameSnapshot | varchar | 100 | YES | - | 知會當下被知會人顯示名稱快照 |
| NotifyContent | jsonb | - | NO | - | 知會內容快照：知會發出當下案件如何被處置的不可變紀錄（JSON 物件，`CHECK`）；由應用層於寫入時組成，寫入後不可修改（trigger），內容見下方「知會內容快照」 |
| ConfirmTime | timestamptz | - | YES | - | 被知會人確認時間；`NULL` 代表尚未確認，有值代表已確認；由應用層以資料庫時間（`clock_timestamp()`）寫入 |
| ConfirmComment | varchar | 500 | YES | - | 被知會人確認時的留言；僅能於確認時一併寫入（`CHECK`：`ConfirmTime` 為 `NULL` 時必須為 `NULL`） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(Id, NodeCode, RoundId, SignSeq, NotifyUser_No)`，前四欄整組對 `WF_ttProcessSign` 的 PK 建立實體 FK，表示知會隨哪一筆簽核動作發出；同一筆簽核動作不會重複知會同一人。`NotifyUser_No` 對 `SYS_tbUser.User_No` 建立 FK。
>
> **可發出知會的簽核事件**：知會必須跟著一筆簽核事件一起寫入，不能單獨發出。可附帶知會的事件只有兩類：(1) 簽核人回應 `PENDING` 的人工簽核動作：`ActorType = 'USER'` 且 `SignStatus` 為 `APPROVE`／`REJECT`／`TRANSFER`／`ADD_SIGN`／`COORDINATE`；(2) 知會關卡的系統事件：`ActorType = 'SYSTEM'` 且 `SignStatus = 'NOTIFY'`。`PENDING`、`SUBMIT`、`PARALLEL_ADD`、其他系統事件與 `ADMIN` 事件不得附帶知會；`NOTIFY` 事件至少須有一列知會。此為跨表條件，由應用層驗證。簽核動作與其知會列須於同一交易寫入：先寫 `WF_ttProcessSign`，再寫本表。代理人代為簽核時，知會隨代理人寫入的該筆事件發出。
>
> **知會內容快照 (`NotifyContent`)**：讓被知會人看到「知會當下」案件的處置情形，不受之後流程推進、退件、撤回或結案而改變。應用層於寫入知會列的同一交易中，在簽核動作寫入並完成流程推進**之後**組成快照，至少包含：`Subject`（簽核主旨）、`NodeName`（關卡名稱）、`SignStatus` 與其顯示文字（處置）、`SignComment`（簽核意見）、`ActorName`／`OriginalApproverName`（處置人／原簽核人）、`SignTime`、`RejectToNodeName`（退件／前加簽時的目標關卡），以及處置後的 `ProcessStatus` 與目前待處理關卡名稱。同一筆簽核動作的各知會列內容相同。表單資料不重複保存，以 FK 關聯 `WF_ttProcessSign.FormSnapshot` 取得當下表單內容；`WF_ttProcessSign` 本身也是 append-only，簽核動作的原始紀錄不會變動，本欄補足的是名稱等顯示文字與處置後的流程狀態（`WF_ttProcess`／`WF_ttProcessNode` 會隨後續簽核更新，事後查不到當下狀態）。快照可能含業務資訊，讀取權限比照表單內容。
>
> **知會對象**：手動知會由簽核人於簽核當下直接指定為具體帳號（不存角色規則）；知會關卡則於知會當下依 `WF_ttProcessNodeApprover` 有效規則解析為具體帳號後寫入。應用層驗證帳號為有效使用者，並排除重複帳號。
>
> **知會關卡的知會**：
> - **不擋流程**：知會關卡照常直接 `APPROVED` 並推進，被知會人是否確認不影響流程（包括合流判斷與結案）。
> - **寫入**：與節點推進同一交易，先寫 `NOTIFY` 事件（新的 `RoundId`），再為每位被知會人寫一列本表；`NotifyContent` 的處置文字為「知會」、處置人為「系統」，其餘內容（主旨、關卡名稱、處置後流程狀態與待處理關卡）於推進後組成，規則同上。
> - **重新知會**：退件重走再次到達知會關卡（或 `RejectNotify` 再次成為退回目標）時，以新的 `RoundId` 寫入新的 `NOTIFY` 與知會列，被知會人須再次確認；舊輪次的知會列保留，未確認者仍可確認。
> - **確認方式**：與手動知會相同，只有被知會人本人可確認，**代理人不代為確認**，代理人的「待我簽核」也不列出被代理人的待確認知會；管理員切換帳號時也不得確認（見 `WF_ttProcessSign` 的「切換帳號時禁止簽核」）。
>
> **確認**：只有被知會人本人可以確認，**不經 `SYS_tbDelegate` 代理**。確認時於同一筆更新寫入 `ConfirmTime`，並可一併寫入 `ConfirmComment`；`update_user` 記確認人帳號。每列只能確認一次。
>
> **異動限制（trigger）**：本表與 `WF_ttProcessSign` 不同，允許更新，但只能做「確認」這個動作：禁止 `DELETE`；禁止修改 PK 欄位、`NotifyNameSnapshot`、`NotifyContent`、`insert_dt`、`insert_user`；`ConfirmTime` 只能由 `NULL` 改為有值一次，已確認後 `ConfirmTime` 與 `ConfirmComment` 皆不可再變更或清除。
>
> **退件、撤回與結案**：知會屬於歷程紀錄，流程退件重走、撤回或核准結案時**不刪除、不作廢**，未確認的知會仍可確認。退件重走時原關卡以新的 `RoundId` 開始新一輪，舊輪次的知會列保留在原簽核動作下。
>
> **閱讀權限**：被知會人須能檢視該流程實例與表單內容。應用層的檢視權限判斷除了發起人與簽核人，也須納入本表的 `NotifyUser_No`。
>
> **查詢**：「我的待確認知會」以 `NotifyUser_No = :User_No AND ConfirmTime IS NULL` 查詢（部分索引），於「待我簽核」頁面與待簽清單（`WF_ttProcessSign` 的 `PENDING`）分開列出，被知會人在此開啟流程後確認；確認結果（確認時間、留言）顯示於簽核歷程中該筆事件之下；知會意見與簽核意見可由 FK 關聯 `WF_ttProcessSign` 取得。

### WF_tbUserCertBinding (帳號與憑證綁定表)

依《自然人憑證數位簽章流程》E 節「帳號與憑證身分比對」設計。簽章驗證只能證明「某張自然人憑證簽了這份內容」，不能證明該憑證屬於目前登入的簽核帳號本人；因此簽核人須先以自然人憑證簽署系統產生的一次性挑戰值，並經憑證身分與人事資料比對相符後，於本表建立綁定紀錄。之後每次簽署，簽章所附憑證的「簽發者＋憑證序號」須與該帳號的有效綁定紀錄完全相同才採用。實體與行動自然人憑證是不同的憑證，各自綁定。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| User_No | varchar | 20 | NO | - | 綁定的簽核帳號 (FK: SYS_tbUser.User_No) |
| CertType | varchar | 10 | NO | - | 憑證類型：`CARD`(實體自然人憑證)、`MOBILE`(行動自然人憑證) |
| CertIssuer | varchar | 500 | NO | - | 憑證簽發者 DN（Issuer） |
| CertSerialNo | varchar | 64 | NO | - | 憑證序號（十六進位大寫、不含分隔字元）；與 `CertIssuer` 合併唯一識別一張憑證，換發後序號會改變 |
| CertSubject | varchar | 500 | NO | - | 憑證主體 DN（Subject），綁定當下的快照 |
| CertNotBefore | timestamptz | - | NO | - | 憑證有效期間起 |
| CertNotAfter | timestamptz | - | NO | - | 憑證有效期間迄 |
| Certificate | bytea | - | NO | - | 綁定時取得的憑證本體（DER），供日後驗章時比對「簽署當時綁定的憑證」 |
| BindMethod | varchar | 20 | NO | - | 綁定方式：`SELF_CHALLENGE`(本人登入後以憑證簽署挑戰值)、`ADMIN`(管理者代為建立；是否允許列為待決定) |
| BindChallenge | bytea | - | YES | - | 綁定時系統產生的一次性挑戰值；`BindMethod = 'SELF_CHALLENGE'` 時必填 |
| BindSignature | bytea | - | YES | - | 使用者以憑證對挑戰值的簽章值，作為「當下持有憑證」的證據；`BindMethod = 'SELF_CHALLENGE'` 時必填 |
| BindTime | timestamptz | - | NO | clock_timestamp() | 綁定生效時間（資料庫伺服器時間） |
| BindStatus | varchar | 10 | NO | 'ACTIVE' | 綁定狀態：`ACTIVE`(有效)、`ENDED`(已結束) |
| EndTime | timestamptz | - | YES | - | 綁定結束時間；`BindStatus = 'ENDED'` 時必填 |
| EndReason | varchar | 20 | YES | - | 結束原因；`BindStatus = 'ENDED'` 時必填：`RENEWED`(憑證換發／重新申請)、`CERT_REVOKED`(憑證被廢止)、`CERT_EXPIRED`(憑證到期)、`USER_DISABLED`(帳號停用或人員離職)、`USER_UNBIND`(使用者自行解除)、`ADMIN_DISABLED`(管理者停用) |
| EndUser_No | varchar | 20 | YES | - | 執行結束的人員帳號；系統自動處理（廢止、到期、離職批次）時為 `NULL` (FK: SYS_tbUser.User_No) |
| EndRemark | varchar | 200 | YES | - | 結束說明 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **只停用、不刪除**：綁定紀錄一經建立即不得刪除，資料庫以 trigger 拒絕 `DELETE`，並拒絕修改帳號、憑證類型、憑證識別及綁定證據等欄位；允許的更新只有將 `BindStatus` 由 `ACTIVE` 改為 `ENDED` 並填入結束資訊（以及 `update_dt`／`update_user`），已結束的紀錄不得再改回 `ACTIVE`，需重新綁定時新增一筆。日後驗章時依「簽署當時」的綁定紀錄判斷簽章者是否為簽核帳號本人，因此歷史紀錄必須完整保留。
>
> **唯一性**：同一張憑證（`CertIssuer` + `CertSerialNo`）同一時間只能有一筆 `ACTIVE` 綁定，即「一張憑證只能綁定一個帳號」；同一帳號每種 `CertType` 同一時間只能有一筆 `ACTIVE` 綁定，即同一帳號可同時綁定實體與行動各一張（是否允許兩者並存仍列為待決定，若決定只允許一種，再將唯一索引改為僅 `User_No`）。兩者皆以部分唯一索引（`WHERE BindStatus = 'ACTIVE'`）實作，已結束的歷史紀錄不受限制。
>
> **綁定流程（應用層）**：挑戰值為一次性隨機值並設有效時間，避免重送舊簽章完成綁定；挑戰值的暫存與過期控管不在本表，本表只保存綁定成功時的挑戰值與簽章作為證據。建立綁定前須確認：簽章正確、憑證由內政部憑證管理中心簽發且在有效期內未廢止、憑證身分與人事資料相符（以身分證統一編號為主，姓名僅輔助）、此憑證未有其他 `ACTIVE` 綁定。綁定失敗（拒絕綁定）的紀錄寫入操作日誌，不寫入本表。
>
> **個人資料**：身分證統一編號屬個人資料，本表**不**另存身分證統一編號欄位；比對所需的身分資料以人事資料為準。`CertSubject`／`Certificate` 可能含姓名或部分身分資訊，畫面顯示時應遮罩並限制讀取權限。自然人憑證是否含完整身分證統一編號、能否直接比對，仍待內政部憑證管理中心規格確認。
>
> **綁定異動**：憑證到期換發或重新申請 → 舊綁定 `ENDED`／`RENEWED`，以新憑證重新綁定；憑證被廢止 → 立即 `ENDED`／`CERT_REVOKED`；帳號停用或人員離職 → 該帳號所有 `ACTIVE` 綁定 `ENDED`／`USER_DISABLED`；使用者自行解除須登入並再次確認後 `ENDED`／`USER_UNBIND`；管理者介入停用為 `ENDED`／`ADMIN_DISABLED`。
>
> **每次簽署時比對（應用層）**：簽署前確認帳號有所選 `CertType` 的 `ACTIVE` 綁定（沒有則引導先完成綁定）；簽署後比對簽章所附憑證的 `CertIssuer` + `CertSerialNo` 與該綁定完全相同，不以姓名比對取代；行動自然人憑證結果回來時再確認綁定仍為 `ACTIVE`。代理人簽署時比對的是代理人自己的帳號與綁定憑證。比對所使用的綁定紀錄 `Id` 與比對時間應一併寫入簽章紀錄；目前 `WF_ttProcessSign` 僅有 `Signature` 欄位，簽章紀錄（主雜湊值、憑證、時戳、使用的綁定紀錄等）的完整欄位設計待後續補充。

### WF_tbAttachmentRule (電子簽核附檔上傳限制表)

電子簽核附檔上傳時允許的檔案格式與大小上限；每筆代表一種允許的格式，全系統的電子簽核附檔共用同一份設定（不分流程定義）。初始資料只開放 PDF、單檔上限 4MB（4194304 bytes），由管理者視需要新增其他格式或調整上限。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | - | 流水號 (PK) |
| FileExtension | varchar | 10 | NO | - | 允許的副檔名，小寫、不含 `.`（如 `pdf`）；`UNIQUE`，`CHECK (FileExtension ~ '^[a-z0-9]{1,10}$')` |
| MimeType | varchar | 100 | NO | - | 對應的 MIME 類型（如 `application/pdf`），供後端比對上傳檔案的實際類型 |
| MaxFileSize | bigint | - | NO | 4194304 | 單檔大小上限 (bytes)，預設 4MB；`CHECK (MaxFileSize > 0)` |
| Enabled | boolean | - | NO | true | 是否啟用；停用後該格式不可再上傳 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **初始資料**：`('pdf', 'application/pdf', 4194304)`。
>
> **上傳驗證（應用層）**：電子簽核附檔（`WF_tbDefineField` 的 `FileUpload` 欄位）上傳時，後端須依本表 `Enabled = true` 的設定驗證：副檔名須在清單內、檔案實際類型（MIME 及檔頭特徵）須與該筆 `MimeType` 相符、檔案大小不得超過該筆 `MaxFileSize`；不符者拒絕上傳。沒有任何啟用設定時，一律拒絕上傳。前端可依本表設定 `<FileUpload>` 的 `accept` 與 `maxFileSize` 作為提示，但不能取代後端檢查。
>
> **異動不回溯**：調整或停用設定只影響之後的上傳，已上傳並關聯至流程實例的附檔不受影響。

## 知識管理資料表

知識管理模組（模組代碼 `KM`），提供知識的分類、版本控管、簽核發行與查詢。目前建立：

- `KM_tbCategory`：知識分類（樹狀、多層級）
- `KM_tbKnowledge`：知識主檔，編號沿用 `SYS_ttIssuedSerialNumber`（`DocType='KM'`）
- `KM_ttKnowledgeVersion`：知識版本，保存主題、主題描述、分類、中捷公司專案編碼、上架期間（開始／結束日期）等資料；知識內容以附檔提供（依書表／文件架構）
- `KM_ttKnowledgeVersionTag`：版本標籤
- `KM_ttKnowledgeVersionPermission`：版本權限設定
- `KM_ttKnowledgeLog`：知識管理操作紀錄（含附檔瀏覽、下載），不另寫入 `DOC_ttDocumentLog`

分類（`KM_tbCategory`）不做權限管控，知識的存取權限一律由 `KM_ttKnowledgeVersionPermission` 決定。收藏／評分等互動資料表待後續需求確認後補上。

**版本控管原則**：主檔只保存「身分」（編號、目前上架版本、是否停用），**主題、主題描述、分類、專案編碼、附檔關聯、標籤、權限設定全部掛在版本底下**，任何異動都必須開新版本、送電子簽核，簽核通過才發行上架。已送審或已發行的版本內容由資料庫 trigger 鎖定，不可修改。

**版本狀態（`VersionStatus`）**：

| 狀態 | 說明 | 內容可編輯 |
|------|------|-----------|
| `DRAFT` | 草稿；新建或簽核被撤回後退回此狀態 | 是 |
| `REVIEWING` | 已送電子簽核，等待簽核結果 | 否 |
| `PUBLISHED` | 簽核通過、已發行上架；每筆知識同時最多一個 | 否 |
| `ARCHIVED` | 曾發行，已被較新的發行版本取代 | 否 |
| `CANCELLED` | 曾送審但放棄的草稿；終態 | 否 |

允許的狀態轉換（由 trigger 檢查）：`DRAFT → REVIEWING`（送審）、`REVIEWING → DRAFT`（簽核撤回／退回，可修改後重新送審）、`REVIEWING → PUBLISHED`（簽核通過）、`PUBLISHED → ARCHIVED`（被新版取代）、`DRAFT → CANCELLED`（放棄曾送審的草稿）。從未送審的草稿可直接刪除。

**與電子簽核的串接**：送審時建立一筆 `WF_ttProcess`，`BizTableName = 'KM_ttKnowledgeVersion'`、`BizDataId = KnowledgeId || '#' || VersionNo`（如 `KM-RD-20261125-0001#3`），並將流程編號寫入版本的 `Process_Id`。Trigger 檢查：
- 進入 `REVIEWING` 時，`Process_Id` 指向的流程必須綁定本版本（`BizTableName`／`BizDataId` 相符）。
- 進入 `PUBLISHED` 時，該流程的 `ProcessStatus` 必須為 `APPROVED`——**資料庫層保證未經簽核通過的版本無法發行**。

簽核結果回寫由應用層在電子簽核狀態變更的同一交易內完成：
- **通過**：本版本 `REVIEWING → PUBLISHED` 並寫入 `Published_dt`；原上架版本 `PUBLISHED → ARCHIVED` 並寫入 `Archived_dt`；`KM_tbKnowledge.PublishedVersionNo` 改指向本版本。三者須在同一交易內完成（先將舊版改為 `ARCHIVED`，再發行新版，以免違反「最多一個 `PUBLISHED`」的唯一索引）。
- **撤回**（`WF_ttProcess` 進入 `WITHDRAWN`）：本版本 `REVIEWING → DRAFT`，`Process_Id` 保留最後一次送審的流程供追溯；修改後重新送審會建立新的流程。歷次送審流程可依 `(BizTableName, BizDataId)` 從 `WF_ttProcess` 查得。

使用哪一個流程定義（`WF_tbDefine`）送審，待需求確認（全模組共用一個流程，或依分類指定）。

**知識內容（附檔）**：知識版本不存內文，知識內容一律以附檔提供，附檔依「書表／文件檔案管理」（`DOC_*`）架構管理，KM 不另建檔案或附件資料表：

1. 每個附檔是一份 `DOC_tbDocument`（編號 `DocType='DOC'`，如 `DOC-20261125-0001`），檔案本體與各版本存於 `DOC_ttDocumentVersion`（`StorageKey`、`Sha256` 等），文件本身的版本歷程即保存在此。
2. **附檔文件不做版本控制**：KM 使用的附檔，在 `DOC_tbDocument` 中都只會有一個版本（`DOC_ttDocumentVersion.VersionNo = 1`），文件本身不改版；版本控制一律由知識版本（`KM_ttKnowledgeVersion`）負責。知識改版需要更換內容時，**新增一份文件（新的 `DocumentId`）**，不覆寫原文件，因此舊知識版本仍指向當時的文件。
3. 知識版本以 `DOC_ttDocumentAttachment` 關聯附檔：`BizTableName = 'KM_ttKnowledgeVersion'`、`BizDataId = KnowledgeId || '#' || VersionNo`（`VersionNo` 欄位即該文件唯一的版本）。
4. **主要文件**：知識版本以 `DocumentId` 直接記錄主要文件編號（送審後必填，FK 參照 `DOC_tbDocument.DocumentId`），與附件關聯相互對應：
   - 從知識版本可直接取得主要文件編號；文件版本、檔名、儲存位置等資料經 `DOC_tbDocument`／`DOC_ttDocumentVersion` 關聯取得，不在本表重複保存。
   - 從 `DOC_ttDocumentAttachment` 的 `(BizTableName, BizDataId)` 或本表 `DocumentId` 索引，可反查引用該文件的知識版本。
   - 版本紀錄：知識版本歷程（`KM_ttKnowledgeVersion`）記錄各版知識對應的文件編號，即可追溯每一版的內容檔。
   - 主要文件也須登記於 `DOC_ttDocumentAttachment`（同上 `BizTableName`／`BizDataId`），由應用層在同一交易內寫入；其他補充附檔只以 `DOC_ttDocumentAttachment` 關聯。
5. 知識改版時，應用層複製上架版本的 `DocumentId` 與附件關聯（以新版本的 `BizDataId`）到新草稿；要更換內容時，上傳為新文件，再讓草稿的 `DocumentId` 與附件關聯改指向新文件。附檔文件於知識版本送審時應已發行（`DOC_ttDocumentVersion.Published_dt` 非 `NULL`），避免簽核後內容被修改，由應用層檢查。
6. 附檔的讀取權限：讀者對知識版本有讀取權時，即可讀取該版本關聯的附檔，由應用層判斷；不必另在 `DOC_ttDocumentPermission` 為每位讀者授權（比照 `DOC_ttDocumentPermission` 規則 2：附件經業務資料存取）。
7. `DOC_ttDocumentAttachment` 不在 KM trigger 的保護範圍內，「非草稿知識版本不可增刪附檔關聯」及「主要文件須登記為附件」由應用層檢查；`DocumentId` 本身屬版控內容，送審後由 trigger 鎖定。

**中捷公司專案編碼**：`KM_ttKnowledgeVersion.TmrtProjectCode` 記錄知識所屬的公司專案編碼（如 `TMRT-HRD-GEN-0-2045`），與系統知識編號 `KnowledgeId` 是兩回事：`KnowledgeId` 由 `SYS_ttIssuedSerialNumber` 發號、不可變；專案編碼由使用者自行管理，屬於版本內容（在版控之下），變更時須開新版本並經電子簽核審核通過才生效；送審後由 trigger 鎖定不可修改。

**專案編碼不得重複使用**：以 PostgreSQL `EXCLUDE USING gist (TmrtProjectCode WITH =, KnowledgeId WITH <>)` 在資料庫層保證「同一個專案編碼只能屬於一則知識」（需 `btree_gist`），並發送出時也不會有兩則知識同時取得相同編碼：
- 同一則知識的各版本可沿用相同編碼（改版不受影響）。
- 約束涵蓋所有狀態的版本（含 `ARCHIVED`、`CANCELLED`），因此**編碼一經使用即不再釋出**：知識 A 把編碼由 X 改為 Y 後，X 仍保留給 A（A 日後可改回 X），其他知識不可使用；知識停用（下架）後其編碼同樣保留。
- 草稿填入編碼即佔用；從未送審的草稿被刪除時才釋出。
- 為避免以大小寫或空白差異繞過唯一性，`CHECK` 限定編碼存為大寫、不含前後空白、不可為空字串；應用層寫入前先 `upper(trim())` 正規化。
- 未填（`NULL`）不受唯一限制。

各段代表的意義、格式規則、是否必填，待需求確認；目前由應用層驗證格式。

### KM_tbCategory (知識分類表)

樹狀、多層級的知識分類，每筆代表一個分類節點；知識版本以 `KM_ttKnowledgeVersion.Category_id` 參照本表（分類屬於版本內容，變更分類也須經簽核）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Code | varchar | 30 | YES | - | 分類代碼，供匯入、介接或網址使用；有值時全表 `UNIQUE` |
| Name | varchar | 50 | NO | - | 分類名稱；同一父分類下不可重複（`UNIQUE (ParentId, Name)`） |
| ParentId | integer | - | NO | 0 | 父分類id (邏輯上參照 KM_tbCategory.Id；0 代表頂層分類，比照 SYS_tbOrg.ParentId 慣例，不建立強制 FK) |
| Description | varchar | 500 | YES | - | 分類說明 |
| Ord | integer | - | NO | 0 | 同層排序 |
| Enabled | boolean | - | NO | true | 是否啟用；停用代替刪除 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **樹狀結構**：以 `ParentId` 自我參考組成多層級樹（鄰接串列），`ParentId=0` 為頂層，慣例與 `SYS_tbMenu`／`SYS_tbOrg` 相同；不另存 `Path`／`Level` 等衍生欄位，查詢子樹或麵包屑路徑以 PostgreSQL `WITH RECURSIVE` 取得，避免搬移節點時需連帶更新整棵子樹。層級深度不在資料庫限制，若需求要求上限（例如最多 3 層）由應用層驗證。
>
> **約束**：`CHECK (ParentId <> Id)` 防止節點以自己為父；多層循環（A→B→A）屬跨列條件，由應用層在新增／搬移節點時以遞迴查詢驗證新父節點不是自己的子孫。`UNIQUE (ParentId, Name)` 確保同層名稱不重複，不同層可同名。`ParentId` 非 0 時須指向存在的分類，由應用層驗證（因 0 哨兵值不建立實體 FK）。
>
> **停用與刪除**：分類不實體刪除，以 `Enabled=false` 停用。停用後不可再於該分類下新增文章或子分類，既有文章保留；上層停用時，其下所有子分類在前台一併視為不可見（由應用層以遞迴判斷，不回寫子節點的 `Enabled`），以便上層重新啟用時子分類恢復原狀態。
>
> **權限**：分類**不做權限管控**，不建立分類權限表，本表也不設管理單位、管理人等欄位。所有登入使用者皆可看到分類樹，任何人都可將知識歸到任一啟用中的分類；分類下實際能看到哪些知識，完全由各知識上架版本的 `KM_ttKnowledgeVersionPermission` 決定（例如分類下沒有可讀知識時，該分類在前台顯示為空）。分類的新增、修改、停用屬後台維護功能，由選單／功能權限控管，不在本表記錄。

### KM_tbKnowledge (知識主檔)

每筆代表一則知識，只保存不隨版本變動的身分資料；內容全部在 `KM_ttKnowledgeVersion`。知識編號沿用 `SYS_ttIssuedSerialNumber`，`DocType` 固定為 `'KM'`；`KnowledgeId` 為四欄複合 PK 串接而成的衍生唯一鍵。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'KM' | 知識類型碼 (PK)，固定為 `'KM'` |
| OrgCode | varchar | 10 | NO | '' | 歸屬組織／部門代碼 (PK)，建立時依建立人主要任職單位的 `SYS_tbOrg.SysCode` 帶入（兼任者可改選其他有效任職單位）；不分部門時為空字串 |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，格式 `YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| KnowledgeId | varchar | 40 | NO | (計算欄位) | 由前四欄依「編號字串格式」自動計算產生（如 `KM-RD-20261125-0001`；Seq 補零 4 碼、空 OrgCode 省略該段），並建立 `UNIQUE` 約束 |
| PublishedVersionNo | integer | - | YES | - | 目前上架版本號 (與 `KnowledgeId` 組成 FK: `KM_ttKnowledgeVersion.(KnowledgeId, VersionNo)`)；尚未發行時為 `NULL` |
| Enabled | boolean | - | NO | true | 是否啟用；停用即下架（前台不可見），已發行版本保留 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)`，並以相同四欄參照 `SYS_ttIssuedSerialNumber`。`PublishedVersionNo` 的複合 FK 設為 `DEFERRABLE INITIALLY DEFERRED`，讓發行交易可以先更新主檔指標、再調整版本狀態；應用層須確保指向的版本狀態為 `PUBLISHED`，且與該知識唯一的 `PUBLISHED` 版本一致。主檔不實體刪除，以 `Enabled=false` 停用。下架（停用）是否也須經電子簽核，待需求確認；目前視為管理功能直接修改。

### KM_ttKnowledgeVersion (知識版本表)

每列代表一則知識的一個版本，保存該版本的主題、描述等資料；**本表不存知識內文，知識內容一律以附檔提供**（見下方「知識內容（附檔）」）。標籤與權限設定另存於子表，同樣以 `(KnowledgeId, VersionNo)` 歸屬版本。修改已發行知識時，由應用層複製目前 `PUBLISHED` 版本（含標籤、權限、附件關聯）為新的 `DRAFT` 版本（`VersionNo` 取該知識最大版本號 + 1）再編輯。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| KnowledgeId | varchar | 40 | NO | - | 所屬知識代碼 (PK，FK: `KM_tbKnowledge.KnowledgeId`) |
| VersionNo | integer | - | NO | - | 版本號 (PK)，由 1 起算 |
| Category_id | integer | - | NO | - | 所屬分類 (FK: `KM_tbCategory.Id`)；送審時應用層須確認分類為啟用 |
| TmrtProjectCode | varchar | 30 | YES | - | 中捷公司專案編碼，如 `TMRT-HRD-GEN-0-2045`；由使用者自行管理（非系統發號），屬版控內容，變更須開新版本並經電子簽核；**不得重複使用**（同一編碼只能屬於一則知識）；存大寫、不含前後空白；格式由應用層驗證 |
| Subject | varchar | 200 | NO | - | 主題 |
| Summary | varchar | 1000 | YES | - | 主題描述／摘要，供列表與搜尋結果顯示 |
| VersionNote | varchar | 500 | YES | - | 改版說明，供簽核人與讀者了解本版差異 |
| StartDate | date | - | YES | - | 開始日期（含當日起上架，前一日以前前台不顯示）；`NULL` 表示簽核通過即上架。屬版控內容，變更須開新版本並經電子簽核；可早於送審日（視同立即上架）；與 `EndDate` 皆有值時 `EndDate >= StartDate`（`CHECK`） |
| EndDate | date | - | YES | - | 結束日期（含當日仍有效，隔日起前台不顯示）；`NULL` 表示不限期。屬版控內容，變更須開新版本並經電子簽核；送審時應用層須確認不早於當日 |
| DocumentId | varchar | 40 | YES | - | 主要文件編號 (FK: `DOC_tbDocument.DocumentId`，如 `DOC-20261125-0001`)；附檔文件只有一個版本，不另存文件版本號；`REVIEWING`／`PUBLISHED`／`ARCHIVED` 必填 |
| VersionStatus | varchar | 15 | NO | 'DRAFT' | 版本狀態：`DRAFT`／`REVIEWING`／`PUBLISHED`／`ARCHIVED`／`CANCELLED` |
| Process_Id | varchar | 40 | YES | - | 最後一次送審的電子簽核流程 (FK: `WF_ttProcess.Id`)；`REVIEWING`／`PUBLISHED`／`ARCHIVED` 必填 |
| Submitted_dt | timestamp | - | YES | - | 最後一次送審時間 |
| Submitted_user | varchar | 20 | YES | - | 最後一次送審人員 |
| Published_dt | timestamp | - | YES | - | 發行上架時間（簽核通過時寫入）；`PUBLISHED`／`ARCHIVED` 必填，其他狀態必須為 `NULL` |
| Archived_dt | timestamp | - | YES | - | 被新版取代時間；僅 `ARCHIVED` 有值 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員（版本作者） |
| update_dt | timestamp | - | YES | - | 最後修改時間 |
| update_user | varchar | 20 | YES | - | 最後修改人員 |

> **約束**：PK 為 `(KnowledgeId, VersionNo)`，`VersionNo > 0`，`CHECK (StartDate IS NULL OR EndDate IS NULL OR EndDate >= StartDate)`。`CHECK` 確保各狀態的必填欄位一致（如 `REVIEWING` 必有 `Process_Id`、`PUBLISHED` 必有 `Published_dt`）。部分唯一索引確保：同一知識同時最多一個「進行中」版本（`DRAFT` 或 `REVIEWING`），避免平行改版互相覆蓋；同一知識同時最多一個 `PUBLISHED` 版本；一個簽核流程只綁定一個版本（`Process_Id` 唯一）。
>
> **Trigger 鎖定**（`km_guard_knowledgeversion`）：
> - 新增的版本只能是未送審的 `DRAFT`（`Process_Id` 為 `NULL`），無法繞過簽核直接寫入已發行版本。
> - 不可修改 `KnowledgeId`／`VersionNo`。
> - 非 `DRAFT` 版本不可修改內容欄位（`Category_id`、`TmrtProjectCode`、`Subject`、`Summary`、`VersionNote`、`StartDate`、`EndDate`、`DocumentId`）。
>
> **上架期間（開始／結束日期）**：`StartDate`～`EndDate` 為閉區間（兩端含當日），`NULL` 表示該端不限。版本簽核通過即轉為 `PUBLISHED`，不因開始日期未到而延後發行，也不由排程改寫狀態：`StartDate` 未到或 `EndDate` 已過時，版本仍維持 `PUBLISHED`，僅前台不顯示。前台查詢時以 `(StartDate IS NULL OR StartDate <= CURRENT_DATE) AND (EndDate IS NULL OR EndDate >= CURRENT_DATE)` 篩選。要變更開始或結束日期，須開新版本修改並經電子簽核。
>
> **改版發行與舊版失效（已確認）**：新版本簽核通過即發行，原上架版本同時轉為 `ARCHIVED` 而失效（每則知識同時最多一個 `PUBLISHED`），**不會**等到新版本的 `StartDate` 才失效；新版本在前台何時顯示，完全依其 `StartDate`／`EndDate` 設定決定。因此新版本設定了未來的 `StartDate` 時，從簽核通過到開始日期之前，該知識在前台不顯示，此為預期行為。應用層於編輯或送審時，對「已有上架版本且 `StartDate` 晚於當日」的改版提示此情形，讓作者確認。
> - 狀態只能依上方「允許的狀態轉換」變更；`REVIEWING` 之後不可更換 `Process_Id`。
> - 進入 `REVIEWING` 時，`Process_Id` 指向的 `WF_ttProcess` 須綁定本版本；進入 `PUBLISHED` 時，該流程須為 `APPROVED`；由 `REVIEWING` 退回 `DRAFT` 時，該流程須為 `WITHDRAWN`（簽核進行中不可解鎖內容）。
> - 只有從未送審（`Process_Id` 為 `NULL`）的 `DRAFT` 可以刪除；刪除前須先刪除其標籤與權限列。

### KM_ttKnowledgeVersionTag (知識版本標籤表)

每列記錄一個版本的一個標籤；標籤屬於版本內容，改標籤須開新版本並經簽核。標籤名稱只在同一版本內唯一，不另建共用標籤主檔（比照 `DOC_ttDocumentTag`）；若日後需要標籤統一管理或同義詞，再拆出 `KM_tbTag`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| KnowledgeId | varchar | 40 | NO | - | 所屬知識代碼 (PK) |
| VersionNo | integer | - | NO | - | 所屬版本號 (PK；與 `KnowledgeId` 組成 FK: `KM_ttKnowledgeVersion.(KnowledgeId, VersionNo)`) |
| TagName | varchar | 50 | NO | - | 標籤名稱 (PK)；同一版本內不可重複且不可為空白 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |

> 依標籤搜尋已上架知識時，以 `TagName` 索引查詢，再關聯 `KM_ttKnowledgeVersion` 篩選 `VersionStatus = 'PUBLISHED'`。所屬版本非 `DRAFT` 時，trigger（`km_guard_knowledgeversion_child`）拒絕新增、修改、刪除。

### KM_ttKnowledgeVersionPermission (知識版本權限設定表)

每列代表某版本對一種授權對象及權限層級的允許規則；權限設定屬於版本內容，變更權限須開新版本並經簽核。多筆規則採 **OR** 判斷，沒有符合的規則時預設拒絕。權限分三級 `READ` < `DOWNLOAD` < `EDIT`，高階隱含低階。

| 權限層級 | 線上瀏覽（受限，見下方） | 下載原始檔 | 建立新版本／編輯草稿 |
|---------|:---:|:---:|:---:|
| `READ` | ✓ | ✗ | ✗ |
| `DOWNLOAD` | ✓ | ✓ | ✗ |
| `EDIT` | ✓ | ✓ | ✓ |

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| KnowledgeId | varchar | 40 | NO | - | 所屬知識代碼 |
| VersionNo | integer | - | NO | - | 所屬版本號 (與 `KnowledgeId` 組成 FK: `KM_ttKnowledgeVersion.(KnowledgeId, VersionNo)`) |
| TargetType | varchar | 10 | NO | - | 授權對象類型：`ALL`（所有登入使用者）／`USER`／`GROUP`／`ORG` |
| User_No | varchar | 20 | YES | - | `TargetType=USER` 時的使用者帳號 (FK: `SYS_tbUser.User_No`) |
| UserGroup_id | integer | - | YES | - | `TargetType=GROUP` 時的群組 id (FK: `SYS_tbGroup.Id`) |
| Org_id | integer | - | YES | - | `TargetType=ORG` 時的組織 id (FK: `SYS_tbOrg.Id`)，授權包含下層組織 |
| PermissionLevel | varchar | 10 | NO | - | 權限層級（高階隱含低階）：`READ`（僅線上瀏覽上架版本）／`DOWNLOAD`（`READ`＋下載原始檔）／`EDIT`（`DOWNLOAD`＋建立新版本並編輯草稿）；`ALL` 只可 `READ`。線上瀏覽不論層級一律受限，見下方「線上瀏覽限制」 |
| insert_dt | timestamp | - | NO | now() | 建立時間 |
| insert_user | varchar | 20 | YES | - | 建立人員 |
| update_dt | timestamp | - | YES | - | 最後更新時間 |
| update_user | varchar | 20 | YES | - | 最後更新人員 |

> **生效規則**：只有 `PUBLISHED` 版本的權限列生效；`DRAFT`／`REVIEWING` 版本的權限列是「待生效設定」，隨版本一起簽核，發行後才取代舊權限。知識無上架版本時，僅版本作者與知識管理員可見。草稿與送審中版本的可見範圍：版本作者、目前上架版本的 `EDIT` 權限者、知識管理員；簽核人透過電子簽核畫面檢視。知識為 KM 內部使用，不提供未登入的匿名存取（與 `DOC_ttDocumentPermission.PUBLIC` 不同）。
>
> **線上瀏覽限制（防止下載）**：只要是在瀏覽器線上瀏覽附檔，**不論權限層級（`READ`／`DOWNLOAD`／`EDIT`）一律適用下列限制**；線上瀏覽畫面本身不提供下載或取得原始檔：
> - **支援格式**：線上瀏覽僅支援圖檔與 PDF。其他格式的附檔無法線上瀏覽，只有 `DOWNLOAD`／`EDIT` 權限者能以下載方式取得；是否在上傳時限制格式或轉檔為 PDF，待需求確認。
> - **圖檔**：由伺服器經權限檢查後直接輸出圖檔內容。
> - **PDF**：由伺服器將 PDF 一頁一頁轉成圖檔輸出，前端依頁碼逐頁請求，不傳送 PDF 原檔。
> - **前端渲染**：前端以 `<canvas>` 繪製圖檔，不使用 `<img>` 直接連結或瀏覽器內建 PDF 檢視器，並在 Canvas 上疊加浮水印。
> - **浮水印內容**：閱讀者相關資料，如帳號、姓名、所屬單位、瀏覽時間，以半透明斜向重複鋪滿頁面，外流時可追查來源。
> - **輸出端點**：每次請求都在伺服器端檢查讀取權限，不暴露 `DOC_ttDocumentVersion.StorageKey` 或檔案的直接連結。回應加上 `Cache-Control: no-store`，並使用短效存取權杖，避免網址被轉貼或從快取取得。
> - **稽核**：每次瀏覽寫入 `KM_ttKnowledgeLog`（`Action = 'VIEW'`），不另寫入 `DOC_ttDocumentLog`。
> - **限制**：前端浮水印與禁止右鍵、拖曳等措施只能提高下載門檻，無法完全防止螢幕截圖或拍照，也可能被技術手段移除 Canvas 上的浮水印。若需更強保護，可改由伺服器輸出圖檔時即壓上浮水印。
>
> **下載原始檔**：僅 `DOWNLOAD`／`EDIT` 權限者可下載，與線上瀏覽是不同的入口；管理員切換帳號期間一律禁止下載（見 `SYS_ttImpersonation` 的「切換期間唯讀」）；由伺服器檢查權限後輸出原始檔（不經 Canvas 渲染、不加浮水印），每次下載寫入 `KM_ttKnowledgeLog`（`Action = 'DOWNLOAD'`），不另寫入 `DOC_ttDocumentLog`。下載的原始檔是否也要加上閱讀者浮水印（例如 PDF 壓印），待需求確認。
>
> **預設值**：建立第一個版本時，應用層預設加入一筆建立人 `USER`／`EDIT` 規則（比照 `DOC_ttDocumentPermission` 規則 1）。分類不做權限管控，知識的存取只依本表判斷，不與分類合併計算。
>
> **約束**：`TargetType` 與唯一對應目標欄位由 `CHECK` 確保一致；同一版本、對象及權限層級不得重複（部分唯一索引）。所屬版本非 `DRAFT` 時，trigger（`km_guard_knowledgeversion_child`）拒絕新增、修改、刪除。應用層須在每個讀取／編輯入口執行伺服器端檢查。

### KM_ttKnowledgeLog (知識管理操作紀錄表)

每列記錄一次針對單一知識的操作結果，包括成功、權限拒絕及執行失敗。**知識管理模組的所有操作（含附檔的線上瀏覽、下載、上傳）都只記錄在本表，不另寫入 `DOC_ttDocumentLog`**；`DOC_ttDocumentLog` 只記錄透過文件檔案管理功能直接進行的操作。結構與寫入原則比照 `DOC_ttDocumentLog`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| KnowledgeId | varchar | 40 | YES | - | 知識代碼；失敗且無法取得時可為 `NULL`，邏輯關聯，不建立 FK |
| VersionNo | integer | - | YES | - | 操作的知識版本；未涉及或無法確認時為 `NULL`，須大於 0 |
| DocumentId | varchar | 40 | YES | - | 操作的附檔文件編號；`VIEW`／`DOWNLOAD`／`ATTACH`／`DETACH` 成功時必填，邏輯關聯，不建立 FK |
| Action | varchar | 20 | NO | - | 操作類型，見下方「操作類型」 |
| Result | varchar | 10 | NO | - | `SUCCESS`、`DENIED`（權限拒絕）或 `ERROR`（其他失敗） |
| ActorType | varchar | 10 | NO | - | `USER` 或 `SYSTEM`；知識管理不提供匿名存取，無 `ANONYMOUS` |
| ActorUser_No | varchar | 20 | YES | - | 實際操作者帳號；`USER` 必填，`SYSTEM` 為 `NULL` |
| EffectiveUser_No | varchar | 20 | YES | - | 操作時使用的帳號；`USER` 必填，一般操作與實際操作者相同 |
| ImpersonationId | bigint | - | YES | - | 管理員切換帳號時對應 `SYS_ttImpersonation.Id`，僅邏輯關聯 |
| EventTime | timestamptz | - | NO | clock_timestamp() | 伺服器記錄時間 |
| RequestId | varchar | 100 | YES | - | 請求追蹤識別碼；系統操作可為 `NULL` |
| ClientIp | inet | - | YES | - | 請求來源 IP；系統操作可為 `NULL` |
| UserAgent | text | - | YES | - | 請求 User-Agent；系統操作可為 `NULL` |
| Detail | jsonb | - | YES | - | 經過濾的操作摘要，必須是 JSON 物件（如變更欄位名稱、簽核流程編號、錯誤代碼） |

> **操作類型（`Action`）**：
>
> | Action | 說明 | ActorType |
> |--------|------|-----------|
> | `CREATE` | 建立知識或新版本（草稿） | USER |
> | `UPDATE` | 修改草稿內容、標籤、權限設定 | USER |
> | `DELETE` | 刪除從未送審的草稿 | USER |
> | `ATTACH`／`DETACH` | 草稿加入／移除附檔（含上傳新文件），`DocumentId` 必填 | USER |
> | `SUBMIT` | 送電子簽核（`DRAFT → REVIEWING`），`Detail` 記錄流程編號 | USER |
> | `WITHDRAW` | 簽核撤回，版本退回草稿（`REVIEWING → DRAFT`） | USER／SYSTEM |
> | `CANCEL` | 放棄曾送審的草稿（`DRAFT → CANCELLED`） | USER |
> | `PUBLISH` | 簽核通過、版本發行（`REVIEWING → PUBLISHED`；舊版同時 `ARCHIVED`，不另記一筆） | SYSTEM |
> | `ENABLE`／`DISABLE` | 知識啟用／停用（下架） | USER |
> | `VIEW` | 線上瀏覽附檔（Canvas 渲染）；`DocumentId` 必填；PDF 每次開啟只記一筆 | USER |
> | `DOWNLOAD` | 下載附檔原始檔（`DOWNLOAD`／`EDIT` 權限）；`DocumentId` 必填 | USER |
>
> 知識清單、搜尋結果不視為個別知識的 `VIEW`；開啟附檔瀏覽時才記錄。PDF 雖逐頁轉圖輸出，**同一次開啟只記錄一筆 `VIEW`**（於開啟附檔時寫入），後續逐頁請求不另記錄。
>
> **關聯與稽核**：知識、版本、文件、帳號及切換紀錄均為邏輯關聯，不建立 FK，以保留刪除後、建立失敗或目標不存在的紀錄。成功操作必須有 `KnowledgeId`；填寫 `VersionNo` 時也必須有 `KnowledgeId`；`VIEW`／`DOWNLOAD`／`ATTACH`／`DETACH` 成功時必須有 `DocumentId`。`USER` 操作必填兩個帳號，管理員切換帳號時分別記錄實際管理員、目標帳號及 `ImpersonationId`；`SYSTEM` 操作不得填寫帳號及切換紀錄。`Detail` 不存文件內容、Token、密碼或其他敏感資料。
>
> **寫入原則**：本表為 append-only，資料庫 trigger 拒絕 `UPDATE`／`DELETE`；應用程式資料庫角色只授予 `INSERT`／`SELECT`。成功的資料庫修改及其紀錄應在同一交易提交（如 `PUBLISH` 與版本狀態更新同交易）；失敗或拒絕事件須在業務交易回滾後另行寫入。寫入失敗不得靜默忽略。

## 公告資料表

公告模組（模組代碼 `ANN`）。公告發布前須經發布者的直屬主管同意，為本模組自己的審核流程，**不走電子簽核**（不使用 `WF_*` 資料表）。個人分類顯示設定、操作紀錄等資料表尚未建立。

### ANN_tcCategory (公告分類代碼表)

公告的分類清單，由資訊處管理者維護。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| Name | varchar | 50 | NO | - | 分類名稱（UNIQUE） |
| Purpose | varchar | 200 | YES | - | 用途說明 |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用；停用後不可再選用，既有公告仍正常顯示分類名稱 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **初始資料**（沿用首頁 DEMO 的分類，管理者可自行調整）：公告（10）、營運（20）、行政（30）、資訊（40）、人事（50），括號內為 `Ord`。
>
> 分類只能以 `Enabled = false` 停用，不提供刪除；已被公告使用的分類另受 FK 保護。

### ANN_tbAnnouncement (公告主檔)

每列代表一則公告。**不提供草稿**：按「送出審核」時才取號並新增本列，未送出就離開不留資料。公告編號沿用 `SYS_ttIssuedSerialNumber`，`DocType` 固定為 `'ANN'`；`AnnouncementId` 為四欄複合 PK 串接而成的衍生唯一鍵（如 `ANN-IT-20261231-0001`），退回後重送沿用同一編號。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'ANN' | 公告類型碼 (PK)，固定為 `'ANN'` |
| OrgCode | varchar | 10 | NO | - | 發布單位代碼 (PK)，依 `PublishOrg_id` 取 `SYS_tbOrg.SysCode`（未設定時沿用最近一個有值的上層單位，見「編號字串格式」）；不可為空字串 |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，格式 `YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| AnnouncementId | varchar | 40 | NO | (計算欄位) | 公告編號，由前四欄依「編號字串格式」自動計算產生，並建立 `UNIQUE` 約束 |
| Category_id | integer | - | NO | - | 公告分類 (FK: `ANN_tcCategory.Id`)；送審時應用層須確認分類為啟用 |
| Subject | varchar | 200 | NO | - | 主旨（標題） |
| ContentType | varchar | 10 | NO | 'EDITOR' | 內文方式：`EDITOR`（文字編輯器）／`PDF`（上傳 PDF 轉圖） |
| ContentHtml | text | - | NO | - | 公告內文（HTML），上限 15MB；寫入前須由後端過濾，防止 XSS；`PDF` 時由系統轉成圖片後產生，不保留 PDF 原檔；`CHECK (octet_length(ContentHtml) <= 15728640)` |
| Publisher_User_No | varchar | 20 | NO | - | 發布者（發起人）帳號 (FK: `SYS_tbUser.User_No`)；須具公告管理者角色 |
| PublishOrg_id | integer | - | NO | - | 發布單位 (FK: `SYS_tbOrg.Id`)；從發布者的有效任職單位選定，預設主要任職；亦為尋找直屬主管的起點 |
| StartTime | timestamp | - | NO | - | 上架時間；公告的發布日期以此為準 |
| EndTime | timestamp | - | YES | - | 下架時間，須晚於 `StartTime`；`NULL` 表示持續上架 |
| IsNotify | boolean | - | NO | false | 上架時是否通知全部公告對象 |
| Notified_dt | timestamp | - | YES | - | 通知送出時間，供排程判斷是否已發送，避免重複；僅 `IsNotify = true` 可填 |
| IsTop | boolean | - | NO | false | 是否置頂；新增畫面不提供，核准後由資訊處管理者設定 |
| TopOrd | integer | - | YES | - | 置頂排序，數字小的在前；`NULL` 表示未調整過排序，不代表不置頂；僅 `IsTop = true` 可填 |
| Status | varchar | 15 | NO | 'REVIEWING' | 簽核狀態：`REVIEWING`（審核中）／`RETURNED`（退回）／`PUBLISHED`（已核准）／`REVOKED`（手動下架）／`VOIDED`（作廢） |
| Submitted_dt | timestamp | - | NO | now() | 最後一次送審時間 |
| Reviewer_User_No | varchar | 20 | NO | - | 應審核的直屬主管帳號 (FK: `SYS_tbUser.User_No`)；送審時由應用層帶入，不可為發布者本人 |
| Reviewed_dt | timestamp | - | YES | - | 最後一次審核時間；`REVIEWING` 為 `NULL`，其他狀態必填 |
| ReviewedBy_User_No | varchar | 20 | YES | - | 實際審核人帳號 (FK: `SYS_tbUser.User_No`)；代理審核時為代理人，不可為發布者本人；必填條件同 `Reviewed_dt` |
| ReviewComment | varchar | 500 | YES | - | 最後一次審核意見；`RETURNED` 必填（退回原因） |
| Revoked_dt | timestamp | - | YES | - | 手動下架時間；僅 `REVOKED` 有值且必填 |
| Revoked_user | varchar | 20 | YES | - | 手動下架人員（發布者本人或系統管理員）；僅 `REVOKED` 有值且必填 |
| RevokeReason | varchar | 200 | YES | - | 手動下架原因；僅 `REVOKED` 可填 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)`，並以相同四欄參照 `SYS_ttIssuedSerialNumber`。
>
> **允許的狀態轉換**：
>
> | 原狀態 | 新狀態 | 動作 | 執行人 |
> |-------|-------|------|-------|
> | （新增） | `REVIEWING` | 送出審核 | 公告管理者（即發布者） |
> | `REVIEWING` | `PUBLISHED` | 核准 | 直屬主管或其代理人 |
> | `REVIEWING` | `RETURNED` | 退回，須填原因 | 直屬主管或其代理人 |
> | `RETURNED` | `REVIEWING` | 修改後重新送審 | 發布者 |
> | `RETURNED` | `VOIDED` | 刪除作廢（終止狀態） | 發布者 |
> | `PUBLISHED` | `REVOKED` | 手動下架，立即生效（終止狀態） | 發布者本人或系統管理員 |
>
> **畫面顯示狀態**：`PUBLISHED` 依當下時間推算，不另存欄位，也不需排程改寫：
>
> | Status | 時間條件 | 顯示 |
> |--------|---------|------|
> | `REVIEWING` | - | 審核中 |
> | `RETURNED` | - | 退回 |
> | `PUBLISHED` | `now() < StartTime` | 排程中 |
> | `PUBLISHED` | `now() >= StartTime AND (EndTime IS NULL OR now() < EndTime)` | 上架 |
> | `PUBLISHED` | `now() >= EndTime` | 下架 |
> | `REVOKED` | - | 下架 |
> | `VOIDED` | - | 不顯示於管理清單 |
>
> **鎖定**：審核中的公告不可撤回，也不可修改；只有 `RETURNED` 時可由發布者本人修改。核准後不可修改分類、主旨、內文、對象、上下架時間與通知設定，需更正時先下架，再新增一則重新送審。附件（`DOC_ttDocumentAttachment`）同樣只能在 `RETURNED` 時異動，由應用層檢查。
>
> **退回後的處理**：被退回的公告狀態為「退回」，由發布者自行決定修改後重送，或刪除作廢。畫面上的「刪除」只將 `Status` 改為 `VOIDED`，**不實體刪除**：主檔、對象、附件關聯與審核紀錄全部保留。公告管理清單固定加上 `Status <> 'VOIDED'` 條件；作廢後不可復原，也不可再修改或送審。作廢時間與執行人記於 `ANN_ttAnnouncementReview`（`Action = 'VOID'`）。
>
> **直屬主管認定**：送審時由應用層依 `SYS_tbUserPosition` 的「主管認定」，取 `PublishOrg_id` 單位的主管；該單位未設主管，或發布者本人即為該單位主管時，沿 `SYS_tbOrg.ParentId` 依序往上級單位尋找，不限層數，並略過發布者本人。直到頂層仍找不到時，不可送審並提示使用者。退回後重新送審時重新認定。
>
> **管理清單範圍**：公告管理清單只列出本人發布的公告（`Publisher_User_No`）；系統管理員（即資訊處管理者）可查看全部。審核人於「公告審核」查看待審核與自己審核過的公告，不受此限。
>
> **手動下架權限**：由發布者本人或系統管理員執行，同發布單位的其他公告管理者不可下架；系統管理員不限發布單位，供發布者離職或不在時處理。下架後不能重新上架。操作者身分由應用層驗證。
>
> **代理審核**：主管不在時，由 `SYS_tbDelegate`（`ModuleCode = 'ANN'` 或全模組）的有效代理人審核；代理人若為發布者本人則不可審核。因審核中不可撤回，主管離職等無法審核的情形，由管理者改派 `Reviewer_User_No`。
>
> **置頂與排序**：只有資訊處管理者能設定，且只能對排程中、上架的公告設定；是否已過下架時間由應用層檢查。列表順序為 `ORDER BY IsTop DESC, TopOrd ASC NULLS LAST, StartTime DESC`。
>
> **通知**：`IsNotify = true` 的公告在到達上架時間（顯示狀態變為「上架」）時由排程發送，成功後寫入 `Notified_dt`；送審或排程中不發送。
>
> **內文大小**：`ContentHtml` 上限 15MB（15 × 1024 × 1024 = 15,728,640 bytes），以過濾後、實際存入內容的 UTF-8 位元組數計算，兩種內文方式相同。內嵌於 HTML 的圖片（含 PDF 轉成的圖片）一併計入，Base64 編碼後約為原檔的 1.33 倍。應用層須在送審前檢查並提示，資料庫以 `CHECK` 把關。附件不計入。
>
> **PDF 上傳**：`ContentType = 'PDF'` 時，上傳的 PDF 原檔不得超過 15MB（15,728,640 bytes），前端選檔時檢查並提示，後端須再次驗證。後端將 PDF 逐頁轉成圖片後**進行壓縮**，再產生 `ContentHtml`。原檔大小與轉換後的內文大小是兩項獨立的限制：壓縮後的 `ContentHtml` 仍須符合上述 15MB 上限，超過時不可送審，並提示使用者減少頁數或改以附件提供。
>
> **圖片寬度白名單**：文字編輯器調整圖片大小時，寬度記在 `<img>` 的 `style`。後端過濾 HTML 時，`<img>` 的 `style` 只保留 `width`，其餘 CSS 屬性一律移除；`width` 的值只接受下列兩種格式，不符者移除該設定，圖片以原始大小顯示：
>
> - 百分比：大於 0、不超過 100，最多一位小數，例如 `width: 62.5%`；一般內文使用，以內容寬度為基準。
> - 像素：正整數，例如 `width: 120px`；表格儲存格內的圖片使用。
>
> 高度不儲存，由前端以 `height: auto` 依原比例顯示，並以 `max-width: 100%` 避免超出內容寬度。調整寬度只影響顯示，不改變圖片檔，內文大小仍以完整的 Base64 內容計算。
>
> **對齊與表格樣式白名單**：後端過濾 HTML 時，下列標籤的 `style` 只保留表列屬性，值不符格式者移除該屬性，不影響同一標籤的其他屬性。
>
> | 適用標籤 | 保留的屬性 | 可接受的值 |
> |---------|-----------|-----------|
> | `p`、`div`、`h1`～`h6`、`li`、`table`、`thead`、`tbody`、`tfoot`、`tr`、`th`、`td` | `text-align` | `left`、`center`、`right` |
> | `table`、`th`、`td` | `width` | 大於 0、不超過 100 的百分比，或正數 px |
> | `table` | `border-collapse` | `collapse`、`separate` |
> | `table` | `border-spacing`、`margin-top` | 0 或正數長度 |
> | `table`、`thead`、`tbody`、`tfoot`、`tr`、`th`、`td` | `border`、`border-top`／`-right`／`-bottom`／`-left`，及其 `-width`、`-style`、`-color` 屬性 | 寬度為 0 或正數長度；線型為 `none`、`solid`、`dashed`、`dotted`、`double`；顏色見下方說明 |
> | `table`、`thead`、`tbody`、`tfoot`、`tr`、`th`、`td` | `background`、`background-color` | 只接受單一顏色，不接受圖片或漸層 |
> | `table`、`thead`、`tbody`、`tfoot`、`tr`、`th`、`td` | `font-size`、`font-weight` | 字級為正數長度；字重為 `normal`、`bold` 或 100～900 |
> | `th`、`td` | `padding` 及其四邊屬性 | 0 或正數長度，簡寫最多四個值 |
> | `thead`、`tbody`、`tfoot`、`tr`、`th`、`td` | `vertical-align` | `top`、`middle`、`bottom` |
>
> - **長度**：單位只接受 `px`、`pt`（從 Excel／Word 貼上時使用），可含小數；數值為 0 時可省略單位。
> - **顏色**：接受 `#RGB`、`#RRGGBB`、`rgb(r, g, b)`。
> - **等價寫法**：瀏覽器在編輯時會改寫 `style`，例如將 `border` 拆成 `border-width`、`border-style`、`border-color`（各最多四個值），並將色碼改為 `rgb()`，過濾時須視為相同樣式。
> - **一律移除**：值含有 `url()`、`expression()`、`var()` 或 `!important` 的屬性。
> - **合併儲存格**：`th`、`td` 保留 `colspan`、`rowspan` 屬性，值須為正整數。
>
> **附件**：沿用 `DOC_ttDocumentAttachment`，`BizTableName = 'ANN_tbAnnouncement'`、`BizDataId = AnnouncementId`。只接受 pdf、xlsx、docx、jpg、jpeg、png、odf，由應用層驗證。
>
> **約束**：`CHECK` 確保 `EndTime > StartTime` 及各狀態的必填欄位一致。Trigger（`ann_guard_announcement`）確保：新增時只能為 `REVIEWING` 且未置頂；狀態只能依上表轉換；`RETURNED` 以外不可修改內容；`PUBLISHED` 以外不可變更置頂；不可變更編號、發布者與發布單位；不可實體刪除。「操作者是否為發布者本人、直屬主管、代理人、公告管理者或系統管理員」資料庫無法得知，由應用層驗證。
>
> **審核歷程**：主檔只保留最後一次審核結果，重新送審時清空 `Reviewed_dt`、`ReviewedBy_User_No`、`ReviewComment`；完整歷程見 `ANN_ttAnnouncementReview`。

### ANN_tbAnnouncementTarget (公告對象表)

每列代表一則公告的一個對象；一則公告至少一筆，可多筆，符合任一筆即可閱讀（**OR**），沒有符合的對象時不可見。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | integer | - | NO | identity | 流水號 (PK) |
| AnnouncementId | varchar | 40 | NO | - | 公告編號 (FK: `ANN_tbAnnouncement.AnnouncementId`) |
| TargetType | varchar | 10 | NO | - | 對象類型：`ALL`（所有登入使用者）／`USER`（指定人員）／`GROUP`（使用者群組）／`ORG`（組織，含下層） |
| User_No | varchar | 20 | YES | - | `TargetType=USER` 時的使用者帳號 (FK: `SYS_tbUser.User_No`) |
| UserGroup_id | integer | - | YES | - | `TargetType=GROUP` 時的使用者群組 id (FK: `SYS_tbGroup.Id`)；不可使用行事曆的使用者自訂群組（`CAL_tbCustomGroup`） |
| Org_id | integer | - | YES | - | `TargetType=ORG` 時的組織 id (FK: `SYS_tbOrg.Id`)，包含所有下層組織 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **約束**：`TargetType` 與唯一對應的目標欄位由 `CHECK` 確保一致；同一公告不得重複設定相同對象（部分唯一索引）。變更對象以刪除後新增表示，不提供修改。
>
> **對象判斷**：以讀者**開啟當下**的資料判斷，不在發布時展開成名單，因此調部門或群組異動後，看得到的公告隨之改變：
> - `ORG`：讀者任一有效任職（`SYS_tbUserPosition`）單位等於 `Org_id`，或為其下層單位。
> - `GROUP`：讀者目前為該群組成員（`SYS_tbUserGroup`）。群組須為啟用才能選用；之後停用**不影響**既有公告，因此判斷時不檢查 `SYS_tbGroup.Enabled`，此為 `SYS_tbUserGroup`「權限聯集」規則的例外。
>
> **適用範圍**：公佈欄、首頁、差勤 APP 的清單與明細，以及附件下載，都須在伺服器端檢查「顯示狀態為上架，且對象包含本人」；非對象取得網址也不可閱讀或下載。公告管理與審核畫面依發布者／系統管理員／審核人身分判斷，不使用本表。上架通知（`IsNotify`）於發送當下依本表展開收件人，同一人符合多筆只發一次。
>
> **鎖定**：對象屬於公告內容，核准後不可變更。Trigger（`ann_guard_announcementtarget`）只允許在公告為 `RETURNED`，或首次送審尚未寫入 `ANN_ttAnnouncementReview` 時異動。寫入順序因此固定，且須在同一交易內完成：
> - 首次送審：新增主檔 → 新增對象 → 寫入 `SUBMIT` 審核紀錄。
> - 退回重送：異動對象 → 主檔改為 `REVIEWING` → 寫入 `SUBMIT` 審核紀錄。
>
> 「至少一筆對象」與「對象須為啟用」由應用層於送審時驗證。

### ANN_ttAnnouncementReview (公告審核紀錄表)

每筆記錄一次公告的審核動作：送審、核准、退回、改派審核人、手動下架、作廢。依 `Action_dt`、`Id` 排序即為該公告的完整歷程；主檔的 `Status` 為目前狀態，本表為歷程，兩者在同一交易內寫入。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| AnnouncementId | varchar | 40 | NO | - | 公告編號 (FK: `ANN_tbAnnouncement.AnnouncementId`) |
| Action | varchar | 10 | NO | - | 動作：`SUBMIT`（送審，含退回後重送）／`APPROVE`（核准）／`RETURN`（退回）／`REASSIGN`（改派審核人）／`REVOKE`（手動下架）／`VOID`（作廢） |
| FromStatus | varchar | 15 | YES | - | 動作前的公告狀態；首次送審為 `NULL`，其他動作必填 |
| ToStatus | varchar | 15 | NO | - | 動作後的公告狀態 |
| Actor_User_No | varchar | 20 | NO | - | 實際執行人帳號 (FK: `SYS_tbUser.User_No`) |
| Reviewer_User_No | varchar | 20 | NO | - | 動作當下的應審核主管帳號 (FK: `SYS_tbUser.User_No`)，快照保存；`REASSIGN` 為改派後的審核人 |
| OnBehalfOf_User_No | varchar | 20 | YES | - | 代理審核時的原應審核人帳號 (FK: `SYS_tbUser.User_No`)；僅 `APPROVE`／`RETURN` 可填，須等於 `Reviewer_User_No` 且不可與 `Actor_User_No` 相同；非代理為 `NULL` |
| Comment | varchar | 500 | YES | - | 審核意見／改派、手動下架或作廢原因；`RETURN` 必填 |
| Action_dt | timestamp | - | NO | now() | 執行時間 |

> **動作與狀態組合**（`CHECK`）：
>
> | Action | FromStatus | ToStatus |
> |--------|-----------|----------|
> | `SUBMIT` | `NULL`（首次）／`RETURNED`（重送） | `REVIEWING` |
> | `APPROVE` | `REVIEWING` | `PUBLISHED` |
> | `RETURN` | `REVIEWING` | `RETURNED` |
> | `REASSIGN` | `REVIEWING` | `REVIEWING` |
> | `REVOKE` | `PUBLISHED` | `REVOKED` |
> | `VOID` | `RETURNED` | `VOIDED` |
>
> **審核人**（`CHECK`）：`APPROVE`／`RETURN` 的 `Actor_User_No` 須等於 `Reviewer_User_No`，或以 `OnBehalfOf_User_No` 標示代理。代理關係是否有效由應用層依 `SYS_tbDelegate` 驗證。
>
> **寫入原則**：本表為 append-only，trigger（`ann_prevent_announcementreview_change`）拒絕修改與刪除。應用層在同一交易內鎖定公告列（`FOR UPDATE`）、確認目前狀態等於 `FromStatus` 後，更新主檔並寫入本表；首次送審則為新增主檔後寫入。

### ANN_ttAnnouncementRead (公告點閱紀錄表)

以使用者帳號為單位，每人每則公告一列，同時作為已讀紀錄與點閱次數。首次開啟公告明細時新增，之後每開一次 `ReadCount` 加 1。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| AnnouncementId | varchar | 40 | NO | - | 公告編號 (PK，FK: `ANN_tbAnnouncement.AnnouncementId`) |
| User_No | varchar | 20 | NO | - | 閱讀者帳號 (PK，FK: `SYS_tbUser.User_No`) |
| ReadCount | integer | - | NO | 1 | 該帳號的累計點閱次數，須大於 0 |
| FirstRead_dt | timestamp | - | NO | now() | 首次閱讀時間（即已讀時間） |
| LastRead_dt | timestamp | - | NO | now() | 最近一次閱讀時間，不早於 `FirstRead_dt` |

> **計算方式**：有列即為已讀，沒有列即為未讀。單則公告的已讀人數為 `COUNT(*)`，總點閱次數為 `SUM(ReadCount)`。未讀筆數＝顯示狀態為上架、對象包含本人（見 `ANN_tbAnnouncementTarget`），且本表沒有該帳號紀錄的公告數。
>
> **計入時機**：由公佈欄、首頁或差勤 APP 開啟公告明細，且通過「上架中且對象包含本人」檢查時才寫入。只看到清單、在公告管理或審核畫面查看，都不算已讀，也不計點閱。管理員切換帳號期間查看，不代表該使用者本人已閱讀，亦不寫入（見 `SYS_ttImpersonation`）。以上由應用層控制。
>
> **寫入方式**：以單一語句完成新增或累加，避免同一帳號同時開啟多個視窗時漏計或 PK 衝突：
>
> ```sql
> INSERT INTO ANN_ttAnnouncementRead (AnnouncementId, User_No) VALUES (@AnnouncementId, @User_No)
> ON CONFLICT (AnnouncementId, User_No)
> DO UPDATE SET ReadCount = ANN_ttAnnouncementRead.ReadCount + 1, LastRead_dt = now();
> ```
>
> 本表不保留每次點閱的明細時間；公告下架後紀錄繼續保存。

## 書表報表資料表

書表報表模組（模組代碼 `RPT`）保存產生報表用的原始資料（raw data），由應用層產生 HTML 書表（`RPT_tbReport`）後透過電子簽核送審。

**命名規則**：raw data 資料表命名為 `RPT_tt{NNN}_{分類}`，其中 `NNN` 是 3 碼書表編號（001～999），`{分類}` 只保留書表所屬分類的英文縮寫（如人力資源為 `HR`），書表的區分完全由編號決定；同一張書表的多張資料表共用同一個編號，例如主檔和明細。編號一經分配就不再變動，書表廢止後編號也不回收。書表專用的代碼表則命名為 `RPT_tc{NNN}_{分類}`，使用和該書表相同的編號。

**欄位命名**：鍵值欄位以外的資料欄位依序以 `A`～`Z` 命名，型別一律為 `varchar`（例外：`RPT_tt007_TD` 的里程欄位 `A`、`B` 需比對大小，使用 `numeric`，且 `A` 為 PK；`RPT_tt013_PD` 的社群媒體類型 `C`、`RPT_tt027_MT` 的線別 `A` 為 PK 的一部分；`RPT_tt017_TD`、`RPT_tt018_TD` 使用英文欄位名稱，不使用 `A`～`Z`）。欄位代號和中文名稱的對照以本文件和資料庫 `COMMENT` 為準。

| 書表編號 | 資料表 | 書表名稱 |
|---|---|---|
| 001 | `RPT_tt001_HR` | 人力資源月報 |
| 002 | `RPT_tt002_HR` | 用人費用 |
| 003 | `RPT_tt003_TD` | 年度旅運量 |
| 004 | `RPT_tt004_TD` | 國內捷運同業平均延人公里 |
| 005 | `RPT_tt005_TD` | 台中捷運進出站資料 |
| 006 | `RPT_tt006_TD` | 台灣各捷運長度 |
| 007 | `RPT_tt007_TD` | 台中捷運票價結構 |
| 008 | `RPT_tt008_TD` | 台中捷運運價率 |
| 009 | `RPT_tt009_TD` | 行動支付每日明細 |
| 010 | `RPT_tt010_TD` | 優惠補貼彙總表 |
| 011 | `RPT_tt011_PD` | 販賣店契約列表 |
| 012 | `RPT_tt012_PD` | 販賣店契約車站（`RPT_tt011_PD` 的明細） |
| 013 | `RPT_tt013_PD` | 社群媒體互動統計 |
| 014 | `RPT_tt014_PD` | 藝文廊及公益廣告統計 |
| 015 | `RPT_tt015_IT` | APP使用人次統計 |
| 016 | `RPT_tt016_PD` | 旅客滿意度資料 |
| 017 | `RPT_tt017_TD` | 每日行車運轉狀況 |
| 018 | `RPT_tt018_TD` | 每日行車運轉狀況結果 |
| 019 | `RPT_tt019_TD` | 旅客受傷人數統計 |
| 020 | `RPT_tt020_IS` | 職災統計各單位 |
| 021 | `RPT_tt021_IS` | 職災統計 |
| 022 | `RPT_tt022_IS` | 行車事件 |
| 023 | `RPT_tt023_IS` | MKBF目標值 |
| 024 | `RPT_tt024_MT` | 每日可用列車數 |
| 025 | `RPT_tt025_MT` | 號誌及通訊可用度資料 |
| 026 | `RPT_tt026_MT` | 電梯及電扶梯系統可用度 |
| 027 | `RPT_tt027_MT` | 系統故障工單數 |
| 028 | `RPT_tt028_MT` | 台中捷運用電資料 |

### RPT_tbReportType (書表類型設定表)

每列代表一種書表類型（如 `3-1`、`3-2`、`5-1`）及其專責單位，供 `RPT_tbReport.ReportType` 參照。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| ReportType | varchar | 10 | NO | - | 書表類型 (PK)，如 `3-1`、`3-2`、`5-1` |
| Name | varchar | 100 | NO | - | 書表名稱 |
| ResponsibleOrg_id | integer | - | NO | - | 專責單位 (FK: `SYS_tbOrg.Id`) |
| Ord | integer | - | NO | 0 | 排序 |
| Enabled | boolean | - | NO | true | 是否啟用；停用後不可再產生新書表，既有書表保留 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 每種書表類型只有一個專責單位。書表類型不實體刪除（已被 `RPT_tbReport` 參照），改以 `Enabled = false` 停用。專責單位可以產生、送簽哪些書表，由應用層依 `ResponsibleOrg_id` 與使用者的任職單位（`SYS_tbUserPosition`）判斷。

### RPT_tbReport (書表主檔)

每列代表一份依年月與書表類型產生的書表。書表內容是應用層從 raw data（`RPT_tt{NNN}_{分類}`）客製產生的 HTML，送出後以電子簽核審核。書表編號沿用 `SYS_ttIssuedSerialNumber`，`DocType` 固定為 `'RPT'`；`OrgCode` 自動帶入該書表類型專責單位的代碼；`ReportId` 為四欄複合 PK 串接而成的衍生唯一鍵（如 `RPT-HR-20261208-0001`）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DocType | varchar | 4 | NO | 'RPT' | 書表類型碼 (PK)，固定為 `'RPT'` |
| OrgCode | varchar | 10 | NO | - | 專責單位代碼 (PK)；產生書表時自動帶入 `RPT_tbReportType.ResponsibleOrg_id` 對應的 `SYS_tbOrg.SysCode`（該單位未設定時沿用最近一個有值的上層單位 `SysCode`）；上溯至頂層仍無值時改用全域字串 `'GLOBAL'`；不可為空字串 |
| PeriodKey | varchar | 8 | NO | - | 日期序列碼 (PK)，格式 `YYYYMMDD` |
| Seq | integer | - | NO | - | 動態流水號 (PK) |
| ReportId | varchar | 40 | NO | (計算欄位) | 由前四欄依「編號字串格式」自動計算產生（如 `RPT-HR-20261208-0001`；Seq 補零 4 碼），並建立 `UNIQUE` 約束 |
| DataYear | smallint | - | NO | - | 資料年度，西元年 |
| DataMonth | smallint | - | NO | - | 資料月份，1～12（`CHECK`） |
| ReportType | varchar | 10 | NO | - | 書表類型 (FK: `RPT_tbReportType.ReportType`)，如 `3-1`、`3-2`、`5-1`；產生新書表時應用層須確認該類型為啟用 |
| SignStatus | varchar | 15 | NO | 'DRAFT' | 簽核狀態：`DRAFT`（未送簽）／`IN_PROGRESS`（簽核中）／`APPROVED`（簽核完成）／`WITHDRAWN`（已撤回），值與 `WF_ttProcess.ProcessStatus` 相同 |
| Process_Id | varchar | 40 | YES | - | 送簽的電子簽核流程 (FK: `WF_ttProcess.Id`，`UNIQUE`)；`DRAFT` 必須為 `NULL`，其他狀態必填（`CHECK`） |
| GenerateUser_No | varchar | 20 | NO | - | 書表生成的帳號 (FK: `SYS_tbUser.User_No`) |
| Generate_dt | timestamp | - | NO | now() | 書表生成時間；重新生成時更新 |
| ContentHtml | text | - | NO | - | 書表內容（HTML），由應用層從 raw data 客製產生 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DocType, OrgCode, PeriodKey, Seq)`，並以相同四欄參照 `SYS_ttIssuedSerialNumber`。
>
> **專責單位代碼（OrgCode）**：產生書表時，應用層先依 `ReportType` 查出專責單位的 `SYS_tbOrg.SysCode`（未設定時沿 `ParentId` 往上取最近一個有值的上層單位 `SysCode`），以 `DocType = 'RPT'`、該代碼向 `SYS_ttIssuedSerialNumber` 取號，再寫入本表。因為取號在寫入本表之前，代碼必須由應用層帶入，資料庫無法在寫入時自動補上；trigger `rpt_validate_report_orgcode` 於新增時檢查 `OrgCode` 必須等於當下專責單位的代碼，並禁止修改 `ReportType`／`OrgCode`。日後書表類型改由其他單位負責時，既有書表的編號維持原單位代碼不變。專責單位及其所有上層單位的 `SYS_tbOrg.SysCode` 皆為 `NULL` 或空白而無法參照時，改用全域字串 `'GLOBAL'` 取號（此為書表模組的例外，其他模組一律拒絕發號；如 `RPT-GLOBAL-20261208-0001`），應用層與 trigger 採相同判斷。
>
> **重複送簽限制**：同一 `(ReportType, DataYear, DataMonth)` 同時最多只能有一筆 `IN_PROGRESS`，由部分唯一索引 `uq_rpt_tbreport_inprogress`（`WHERE SignStatus = 'IN_PROGRESS'`）強制，並發送出時只有一筆能成功。簽核完成（`APPROVED`）、撤回（`WITHDRAWN`）或未送簽（`DRAFT`）的書表不受限制，同一年月可以再產生新的書表送簽。
>
> **狀態與內容規則**（應用層）：
> - 書表在 `DRAFT` 時可以重新生成，覆寫 `ContentHtml`、`GenerateUser_No`、`Generate_dt`。
> - 送簽時在同一交易內建立 `WF_ttProcess`（`BizTableName = 'RPT_tbReport'`、`BizDataId = ReportId`），寫入 `Process_Id`，並將狀態改為 `IN_PROGRESS`。
> - 送出後 `ContentHtml` 即為送審版本，不得再修改；`SignStatus` 隨流程結果同步為 `APPROVED` 或 `WITHDRAWN`。
> - `ContentHtml` 與公告使用同一個文字編輯器，後端過濾 HTML 時，比照 `ANN_tbAnnouncement` 的「圖片寬度白名單」與「對齊與表格樣式白名單」。
> - 系統產生的書表另含上述白名單未涵蓋的內容：標題、段落及區塊的 `font-size`、`margin`，圖表外框的 `border`、`padding`，以及內嵌 `<svg>` 圖表。過濾規則**待確認**；確認前不可直接套用上述白名單，否則圖表與版面會遺失。
> - 撤回後如需重送，產生一筆新的書表（新編號），原紀錄保留作為歷程。

### RPT_tt001_HR (人力資源月報原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 在職人員預算員額 |
| B | varchar | 20 | YES | - | 在職人員現有人力 |
| C | varchar | 20 | YES | - | 用人率 |
| D | varchar | 20 | YES | - | 身障法定應進用人數 |
| E | varchar | 20 | YES | - | 身障實際進用人數 |
| F | varchar | 20 | YES | - | 身障加權人數 |
| G | varchar | 20 | YES | - | 身障比例(加權) |
| H | varchar | 20 | YES | - | 原住民法定應進用人數 |
| I | varchar | 20 | YES | - | 原住民實際進用人數 |
| J | varchar | 20 | YES | - | 原住民比例 |
| K | varchar | 20 | YES | - | 期初人數 |
| L | varchar | 20 | YES | - | 進用人數 |
| M | varchar | 20 | YES | - | 離職人數 |
| N | varchar | 20 | YES | - | 離職率 |
| O | varchar | 20 | YES | - | 加班人數 |
| P | varchar | 20 | YES | - | 每人每月平均加班時數 |
| Q | varchar | 20 | YES | - | 經管加班總時數 |
| R | varchar | 20 | YES | - | 運務加班總時數 |
| S | varchar | 20 | YES | - | 維修加班總時數 |
| T | varchar | 20 | YES | - | 加班總時數合計 |
| U | varchar | 20 | YES | - | 總經歷工時 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料。鍵值欄位不使用 `Year`／`Month`，以避開 SQL 關鍵字（見「命名規則」）。`A`～`U` 以文字保存原始資料，包含比例和率（例如用人率、離職率）；數值格式和計算由應用層負責。

### RPT_tt002_HR (用人費用原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 預算數 |
| B | varchar | 20 | YES | - | 執行數 |
| C | varchar | 20 | YES | - | 執行率 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`C` 以文字保存原始資料，執行率亦同；數值格式和計算由應用層負責。

### RPT_tt003_TD (年度旅運量原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 月運量 |
| B | varchar | 20 | YES | - | 平均平日運量 |
| C | varchar | 20 | YES | - | 平均假日運量 |
| D | varchar | 20 | YES | - | 平均日運量 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`；年度書表由應用層彙整當年各月資料產生。`A`～`D` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt004_TD (國內捷運同業平均延人公里原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 台北捷運 |
| B | varchar | 20 | YES | - | 新北捷運 |
| C | varchar | 20 | YES | - | 桃園捷運 |
| D | varchar | 20 | YES | - | 高雄捷運(含輕軌) |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`D` 為各同業的平均延人公里，以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt005_TD (台中捷運進出站原始資料表)

每列一筆旅客進出站紀錄（交易明細），同一個月有多筆資料，因此不同於 `RPT_tt001_HR`，改以流水號 `Id` 為 PK，`DataDate` 為資料所屬日期。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| DataDate | date | - | NO | - | 資料日期 |
| A | varchar | 20 | YES | - | 卡號內碼 |
| B | varchar | 20 | YES | - | 票證別 |
| C | varchar | 20 | YES | - | 進站車站工程代碼（邏輯參照 `SYS_tcStation.EngineeringCode`） |
| D | varchar | 20 | YES | - | 進站時間 |
| E | varchar | 20 | YES | - | 出站車站工程代碼（邏輯參照 `SYS_tcStation.EngineeringCode`） |
| F | varchar | 20 | YES | - | 出站時間 |
| G | varchar | 20 | YES | - | 交易金額 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 以 `DataDate` 建立索引，供依日期區間查詢與產生書表（月報以 `DataDate` 的月初～月底區間查詢）。`A`～`G` 比照其他 raw data 表以文字保存原始資料（時間、金額亦同），格式轉換與計算由應用層負責。進出站車站工程代碼為原始資料，不建立 FK，對應車站時以 `SYS_tcStation.EngineeringCode` 比對；無法對應的代碼照樣保存。
>
> 本表為交易明細，資料量遠大於其他書表 raw data 表（每月可達數十萬至上百萬筆），保留期限與清理方式待確認。

### RPT_tt006_TD (台灣各捷運長度原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 台中捷運 |
| B | varchar | 20 | YES | - | 台北捷運 |
| C | varchar | 20 | YES | - | 新北捷運(含輕軌) |
| D | varchar | 20 | YES | - | 桃園捷運 |
| E | varchar | 20 | YES | - | 高雄捷運 |
| F | varchar | 20 | YES | - | 高雄捷運(含輕軌) |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`F` 為各捷運系統的路網長度，以文字保存原始資料；數值格式和計算由應用層負責。
>
> **查無該年月時沿用最新資料**：路網長度不常變動，查詢某年月時若本表沒有該 `(DataYear, DataMonth)` 的資料，應用層取該年月之前最近一筆（`(DataYear, DataMonth) < 查詢年月` 中最大者），將 `A`～`F` 複製新增為該年月的資料後回傳；`insert_user` 記錄觸發查詢的帳號。新增時使用 `INSERT ... ON CONFLICT (DataYear, DataMonth) DO NOTHING`，同時多人查詢只會新增一筆。該年月之前完全沒有資料時不新增，回傳查無資料。

### RPT_tt007_TD (台中捷運票價結構表)

每列一個里程級距及其現行票價。本表是現行設定資料，沒有年月欄位；票價調整時直接更新，不保留歷史票價。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| A | numeric | 8,3 | NO | - | 開始里程（公里） (PK)，不含本值；須大於等於 0（`CHECK`） |
| B | numeric | 8,3 | NO | - | 結束里程（公里），含本值；須大於 `A`（`CHECK`） |
| C | varchar | 20 | YES | - | 現行票價 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **級距規則**：里程大於 `A` 且小於等於 `B` 時適用該列票價，查詢條件為 `A < 里程 AND 里程 <= B`。例如級距 `0～5` 與 `5～7` 相鄰，里程剛好 5 公里時適用 `0～5`。里程為 0（同站進出）不符合任何級距，由應用層另行處理。
>
> 級距不得重疊，由 `EXCLUDE` 約束（`numrange(A, B, '(]')`）強制，因此同一里程最多對應一列；級距之間是否有缺口由應用層檢查。`A`、`B` 需要比對大小，因此不同於其他 raw data 表的 `varchar`，改用 `numeric`，精度與 `SYS_tcStationDistance.DistanceKm` 相同；`C` 比照其他 raw data 表以文字保存，數值格式和計算由應用層負責。

### RPT_tt008_TD (台中捷運運價率原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK)，西元年 |
| A | varchar | 20 | YES | - | 合理運價率（元／人公里） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataYear`，每年只有一筆資料，沒有月份欄位。`A` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt009_TD (行動支付每日明細原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 單程票使用率 |
| B | varchar | 20 | YES | - | 悠遊卡使用率 |
| C | varchar | 20 | YES | - | 一卡通使用率 |
| D | varchar | 20 | YES | - | 愛金卡使用率 |
| E | varchar | 20 | YES | - | 電子票證使用率小計 |
| F | varchar | 20 | YES | - | 行政院公共運輸定期票使用率 |
| G | varchar | 20 | YES | - | 旅遊票使用率 |
| H | varchar | 20 | YES | - | 團體票使用率 |
| I | varchar | 20 | YES | - | 攜帶自行車票使用率 |
| J | varchar | 20 | YES | - | 其他使用率 |
| K | varchar | 20 | YES | - | 信用卡使用率 |
| L | varchar | 20 | YES | - | 乘車碼使用率 |
| M | varchar | 20 | YES | - | MaaS使用率 |
| N | varchar | 20 | YES | - | 自發QR使用率 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`N` 為各票種／支付方式的使用率，以文字保存原始資料（小計 `E` 亦同）；數值格式和計算由應用層負責。

### RPT_tt010_TD (優惠補貼彙總原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 敬老愛心卡人次 |
| B | varchar | 20 | YES | - | 敬老愛心卡金額 |
| C | varchar | 20 | YES | - | 敬老愛心卡點數 |
| D | varchar | 20 | YES | - | 敬老愛心卡補助金額 |
| E | varchar | 20 | YES | - | 臺中市兒童卡人次 |
| F | varchar | 20 | YES | - | 臺中市兒童卡補助金額 |
| G | varchar | 20 | YES | - | 社福卡人次小計 |
| H | varchar | 20 | YES | - | 補助金額小計 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`H` 以文字保存原始資料（小計 `G`、`H` 亦同）；數值格式和計算由應用層負責。

### RPT_tt011_PD (販賣店契約列表原始資料表)

每列一份販賣店契約，沒有年月欄位，以流水號 `Id` 為 PK。契約適用的車站記錄在 `RPT_tt012_PD`（一對多）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| A | varchar | 20 | YES | - | 類型：店鋪長租、店鋪短租、場地租用 |
| B | varchar | 200 | YES | - | 標案名稱 |
| C | varchar | 100 | YES | - | 簽約廠商 |
| D | varchar | 200 | YES | - | 營業項目 |
| E | varchar | 20 | YES | - | 契約起日 |
| F | varchar | 20 | YES | - | 契約迄日 |
| G | varchar | 20 | YES | - | 租賃年限(月) |
| H | varchar | 20 | YES | - | 續約年限(月) |
| I | varchar | 200 | YES | - | 月租金 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> `A`（類型）的選項為「店鋪長租」、「店鋪短租」、「場地租用」，直接保存選項文字，由應用層驗證。
>
> `A`～`I` 以文字保存原始資料（日期、月數、金額亦同）；數值格式和計算由應用層負責。`I`（月租金）長度為 200，可保存分期或分段租金等文字說明。

### RPT_tt012_PD (販賣店契約車站設定表)

每列記錄一份販賣店契約（`RPT_tt011_PD`）適用的一個車站；一份契約可設定多個車站。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Contract_Id | bigint | - | NO | - | 契約流水號 (PK part 1，FK: `RPT_tt011_PD.Id`，`ON DELETE CASCADE`) |
| StationCode | varchar | 10 | NO | - | 車站代碼 (PK part 2，FK: `SYS_tcStation.Code`) |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(Contract_Id, StationCode)`，同一契約不會重複設定同一車站。刪除契約時，車站設定一併刪除。`StationCode` 以實體 FK 參照 `SYS_tcStation.Code`，已設定於契約的車站不可刪除（車站本來就以 `Enabled = false` 停用、不實體刪除）。
>
> 本表沒有獨立的書表內容，是 `RPT_tt011_PD` 的明細，但使用獨立編號 012。

### RPT_tt013_PD (社群媒體互動統計原始資料表)

每列記錄一個社群媒體類型在某年月的貼文數與互動總數，每個月每種類型一筆。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 貼文數 |
| B | varchar | 20 | YES | - | 互動總數 |
| C | varchar | 20 | NO | - | 社群媒體類型：Facebook、Instagram、Threads (PK part 3) |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth, C)`，同一個月同一類型只有一筆資料。`C`（社群媒體類型）的選項為「Facebook」、「Instagram」、「Threads」，直接保存選項文字，由應用層驗證。`A`、`B` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt014_PD (藝文廊及公益廣告統計原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK)，西元年 |
| A | varchar | 20 | YES | - | 藝文廊展出統計(件) |
| B | varchar | 20 | YES | - | 藝文廊展出天數(天) |
| C | varchar | 20 | YES | - | 管理費收入(元) |
| D | varchar | 20 | YES | - | 公益廣告展出統計(件) |
| E | varchar | 20 | YES | - | 公益廣告收入(元) |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataYear`，每年只有一筆資料，沒有月份欄位，結構比照 `RPT_tt008_TD`。`A`～`E` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt015_IT (APP使用人次統計原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataDate | date | - | NO | - | 統計日期 (PK) |
| A | varchar | 20 | YES | - | 時刻資訊人次 |
| B | varchar | 20 | YES | - | 車站資訊人次 |
| C | varchar | 20 | YES | - | 公告資訊人次 |
| D | varchar | 20 | YES | - | 轉乘資訊人次 |
| E | varchar | 20 | YES | - | 會員資訊人次 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataDate`，每天只有一筆資料；月報以 `DataDate` 的月初～月底區間查詢後彙總。`A`～`E` 為 APP 各功能的使用人次，以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt016_PD (旅客滿意度原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK)，西元年 |
| A | varchar | 20 | YES | - | 台中捷運 |
| B | varchar | 20 | YES | - | 台北捷運 |
| C | varchar | 20 | YES | - | 桃園捷運 |
| D | varchar | 20 | YES | - | 高雄捷運 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataYear`，每年只有一筆資料，沒有月份欄位，結構比照 `RPT_tt008_TD`。`A`～`D` 為各捷運系統的旅客滿意度，以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt017_TD (每日行車運轉狀況原始資料表)

每列一筆列車在某車站月台的到離站紀錄，每天有多筆資料，因此以流水號 `Id` 為 PK，`DataDate` 為資料所屬日期。資料欄位沿用來源系統的欄位名稱，不使用 `A`～`Z`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| DataDate | date | - | NO | - | 資料日期（營運日），依 `ArrivalTime_Scheduled` 決定：05:00 至隔日 02:00 為同一天 |
| TripKeyReference | varchar | 20 | YES | - | 車次識別碼 |
| TimeSlotId | varchar | 20 | YES | - | 時段代碼 |
| StationName | varchar | 20 | YES | - | 車站名稱 |
| PlatformId | varchar | 30 | YES | - | 月台代碼 |
| ArrivalTime_Scheduled | varchar | 30 | YES | - | 表定到站時間 |
| ArrivalTime_Realised | varchar | 30 | YES | - | 實際到站時間 |
| ArrivalTimeDeviation | varchar | 20 | YES | - | 到站時間偏差 |
| DwellTime_Scheduled | varchar | 20 | YES | - | 表定停站時間 |
| DwellTime_Realised | varchar | 20 | YES | - | 實際停站時間 |
| DwellTimeDeviation | varchar | 20 | YES | - | 停站時間偏差 |
| DepartureTime_Scheduled | varchar | 30 | YES | - | 表定離站時間 |
| DepartureTime_Realised | varchar | 30 | YES | - | 實際離站時間 |
| DepartureTimeDeviation | varchar | 20 | YES | - | 離站時間偏差 |
| Headway_Scheduled | varchar | 20 | YES | - | 表定班距 |
| Headway_Realised | varchar | 20 | YES | - | 實際班距 |
| HeadwayDeviation | varchar | 20 | YES | - | 班距偏差 |
| PlatformHold | varchar | 20 | YES | - | 月台扣車（列車於月台延長停留） |
| PlatformSkip | varchar | 20 | YES | - | 過站不停 |
| TripPlan | varchar | 20 | YES | - | 行車計畫 |
| ExitLink | varchar | 50 | YES | - | 離站路段 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 以 `DataDate` 建立索引，供依日期區間查詢與產生書表。`DataDate` 以外的資料欄位以文字保存原始資料（時間、偏差值亦同）；格式轉換與計算由應用層負責。`StationName` 為原始資料，不建立 FK。
>
> **資料日期（營運日）**：來源 CSV 沒有日期欄位，匯入時由應用層依 `ArrivalTime_Scheduled`（表定到站時間）計算 `DataDate`：當日 05:00 至隔日 02:00 為同一個營運日，因此凌晨的班次歸前一天。計算方式為表定到站時間減 5 小時後取日期，例如 `2026-11-10 00:01:02` 的 `DataDate` 為 `2026-11-09`，`2026-11-10 05:00:00` 為 `2026-11-10`。02:00～05:00 為非營運時段，正常不應有資料；若出現，依同一算式歸前一天。
>
> `ArrivalTime_Scheduled` 為 `NULL` 時（如起點站、加班車），依序改用 `DepartureTime_Scheduled`、`ArrivalTime_Realised`，以同一算式計算。三者皆為 `NULL` 時無法決定 `DataDate`，該筆不寫入，由匯入程式記錄錯誤。

### RPT_tt018_TD (每日行車運轉狀況結果表)

每列一個列車趟次從起點離站到終點到站的運轉結果，由 `RPT_tt017_TD`（每日行車運轉狀況）整理而來。每天有多筆資料，因此以流水號 `Id` 為 PK。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| DataDate | date | - | NO | - | 資料日期（營運日），沿用 `RPT_tt017_TD.DataDate` |
| Type | varchar | 20 | YES | - | 類型 |
| DepartureTripKeyReference | varchar | 20 | YES | - | 起點車次識別碼 |
| DeparturePlatformId | varchar | 30 | YES | - | 起點月台代碼 |
| DepartureTime_Scheduled | varchar | 30 | YES | - | 起點表定離站時間 |
| DepartureTime_Realised | varchar | 30 | YES | - | 起點實際離站時間 |
| ArrivalTripKeyReference | varchar | 20 | YES | - | 終點車次識別碼 |
| ArrivalPlatformId | varchar | 30 | YES | - | 終點月台代碼 |
| ArrivalTime_Scheduled | varchar | 30 | YES | - | 終點表定到站時間 |
| ArrivalTime_Realised | varchar | 30 | YES | - | 終點實際到站時間 |
| TerminalDelay | varchar | 20 | YES | - | 終點延誤 |
| TripDelay | varchar | 20 | YES | - | 趟次延滯 |
| TravelTime | varchar | 20 | YES | - | 行駛時間 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> 來源的 `TripKeyReference`、`PlatformId` 在起點與終點各有一組，因此以 `Departure`（起點）、`Arrival`（終點）前綴區分。以 `DataDate` 建立索引，供依日期區間查詢與產生書表。
>
> `DataDate` 以外的資料欄位以文字保存，長度與 `RPT_tt017_TD` 的對應欄位相同；格式轉換與計算由應用層負責。本表不對 `RPT_tt017_TD` 建立 FK。

### RPT_tt019_TD (旅客受傷人數統計原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 電扶梯（人數） |
| B | varchar | 20 | YES | - | 列車（人數） |
| C | varchar | 20 | YES | - | 車站（人數） |
| D | varchar | 20 | YES | - | 路權外（人數） |
| E | varchar | 20 | YES | - | 無須協助就醫同意書（件數） |
| F | varchar | 20 | YES | - | 送診證明單（件數） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`～`D` 為各地點的受傷人數，`E`、`F` 為文件件數，皆以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt020_IS (職災統計各單位設定表)

每列代表職災統計的一個單位；沒有部門的處只有一筆，有部門的處每個部門各一筆。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DeptCode | varchar | 20 | NO | - | 部門代碼 (PK)，本表自訂，如 `0801` |
| A | varchar | 50 | NO | - | 處名 |
| B | varchar | 50 | YES | - | 部門名；沒有部門的單位為 `NULL` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **初始資料**（`DeptCode` 前 2 碼為處、後 2 碼為部門，沒有部門者為 `00`；依代碼排序即為單位顯示順序）：
>
> | DeptCode | A 處名 | B 部門名 |
> |---|---|---|
> | 0100 | 高層辦公室(含稽核室) | `NULL` |
> | 0200 | 行政處 | `NULL` |
> | 0300 | 企劃處 | `NULL` |
> | 0400 | 財會處 | `NULL` |
> | 0500 | 人力資源處 | `NULL` |
> | 0600 | 工安處 | `NULL` |
> | 0700 | 資訊處 | `NULL` |
> | 0801 | 運務處 | 處本部 |
> | 0802 | 運務處 | 行控中心 |
> | 0803 | 運務處 | 站務中心 |
> | 0804 | 運務處 | 票務中心 |
> | 0901 | 維修處 | 處本部 |
> | 0902 | 維修處 | 車輛廠 |
> | 0903 | 維修處 | 電子廠 |
> | 0904 | 維修處 | 電機廠 |
> | 0905 | 維修處 | 軌土廠 |
>
> `DeptCode` 與人事系統的單位代碼（`SYS_tbOrg.Code`）無關，也不建立 FK：「高層辦公室(含稽核室)」為合併單位，「處本部」亦非人事系統的獨立單位，無法一對一對應。

### RPT_tt021_IS (職災統計原始資料表)

每列一個單位在一個月的職災統計；單位清單見 `RPT_tt020_IS`。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| DeptCode | varchar | 20 | NO | - | 部門代碼 (PK part 3，FK: `RPT_tt020_IS.DeptCode`) |
| A | varchar | 20 | YES | - | 通勤職災次數 |
| B | varchar | 20 | YES | - | 通勤職災損失日數 |
| C | varchar | 20 | YES | - | 工作中職災次數 |
| D | varchar | 20 | YES | - | 工作中職災損失日數 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth, DeptCode)`，每個單位每個月只有一筆資料。`A`～`D` 以文字保存原始資料；數值格式和計算（含各處、全公司合計）由應用層負責。
>
> 處名與部門名不存於本表，以 `DeptCode` 關聯 `RPT_tt020_IS` 取得；已有統計資料的單位不可從 `RPT_tt020_IS` 刪除。

### RPT_tt022_IS (行車事件原始資料表)

每列一件行車事件。同一天可能有多件，因此以流水號 `Id` 為 PK。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | identity | 流水號 (PK) |
| DataDate | date | - | NO | - | 事件日期；只能新增六個月內的資料（見下方說明） |
| A | varchar | 20 | YES | - | 事件類別：重大行車事故／一般行車事故／異常事件 |
| B | varchar | 200 | YES | - | 事件名稱 |
| C | varchar | 20 | YES | - | 輕傷（人數） |
| D | varchar | 20 | YES | - | 重傷（人數） |
| E | varchar | 20 | YES | - | 死亡（人數） |
| F | varchar | 20 | YES | - | 是否為5分鐘以上延誤事件：是／否 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> **新增期限**：新增時 `DataDate` 須介於「系統當日往前推六個月」與「系統當日」之間（含首尾），例如 2026-12-31 可新增 2026-06-30～2026-12-31 的事件；不符合時不寫入並提示使用者。此規則由應用層（後端）驗證，不建立 `CHECK`：判斷結果會隨當日日期改變，若寫成約束，既有資料滿六個月後就無法修改，備份還原也會失敗。
>
> `A`（事件類別）、`F`（是否為5分鐘以上延誤事件）的選項由應用層驗證，不建立 `CHECK`。`A`～`F` 以文字保存；數值格式和計算由應用層負責。以 `DataDate` 建立索引，供依日期區間查詢與產生書表。

### RPT_tt023_IS (MKBF目標值原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK)，西元年 |
| A | varchar | 20 | YES | - | MKBF目標值（萬車廂公里） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataYear`，每年只有一筆資料。MKBF（Mean Kilometers Between Failures）為平均故障間隔里程。`A` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt024_MT (每日可用列車數原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataDate | date | - | NO | - | 日期 (PK) |
| A | varchar | 20 | YES | - | 可用列車數 |
| B | varchar | 20 | YES | - | 列車總數 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `DataDate`，每天只有一筆資料。`A`、`B` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt025_MT (號誌及通訊可用度原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 號誌可用度（%），只存數字，如 `99.95` |
| B | varchar | 20 | YES | - | 通訊可用度（%），只存數字，如 `99.95` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`、`B` 單位為百分比，以文字保存且只存數字、不含 `%` 符號（如 `99.95`，不可存 `99.95%` 或 `0.9995`）；匯入時由應用層檢查格式，書表顯示時再加上 `%`。

### RPT_tt026_MT (電梯及電扶梯系統可用度原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 電梯可用度（%），只存數字，如 `99.95` |
| B | varchar | 20 | YES | - | 電扶梯可用度（%），只存數字，如 `99.95` |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`、`B` 單位為百分比，存放格式與 `RPT_tt025_MT` 相同：以文字保存且只存數字、不含 `%` 符號（如 `99.95`，不可存 `99.95%` 或 `0.9995`）；匯入時由應用層檢查格式，書表顯示時再加上 `%`。

### RPT_tt027_MT (系統故障工單數原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | NO | - | 線別 (PK part 3) |
| B | varchar | 20 | YES | - | 號誌故障工單數 |
| C | varchar | 20 | YES | - | 通訊故障工單數 |
| D | varchar | 20 | YES | - | 電梯故障工單數 |
| E | varchar | 20 | YES | - | 電扶梯故障工單數 |
| F | varchar | 20 | YES | - | 電聯車故障工單數 |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth, A)`，每條線每個月一筆資料，因此 `A`（線別）為必填。`B`～`F` 以文字保存原始資料；數值格式和計算由應用層負責。

### RPT_tt028_MT (台中捷運用電原始資料表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| DataYear | smallint | - | NO | - | 年 (PK part 1)，西元年 |
| DataMonth | smallint | - | NO | - | 月 (PK part 2)，1～12（`CHECK`） |
| A | varchar | 20 | YES | - | 用電金額總計（元） |
| B | varchar | 20 | YES | - | 用電度數總計（度） |
| update_dt | timestamp | - | YES | - | 更新時間 |
| update_user | varchar | 20 | YES | - | 更新人員 |
| insert_dt | timestamp | - | NO | now() | 新增時間 |
| insert_user | varchar | 20 | YES | - | 新增人員 |

> PK 為 `(DataYear, DataMonth)`，每個月只有一筆資料，結構比照 `RPT_tt001_HR`。`A`、`B` 以文字保存原始資料；數值格式和計算由應用層負責。

## 系統交易/紀錄表

### SYS_ttLog (操作日誌表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | - | 流水號 (PK) |
| User_No | varchar | 20 | YES | - | 帳號 (邏輯上參照 SYS_tbUser.User_No；未登入時寫入空字串而非 NULL，故不建立強制 FK，詳見下方「關聯說明」)；管理員切換帳號時為被切換的帳號 |
| ActorUser_No | varchar | 20 | YES | - | 實際操作的管理員帳號；僅管理員切換帳號時填寫，一般操作為 `NULL`（邏輯參照 `SYS_tbUser.User_No`，不建立 FK） |
| WebPage | varchar | 100 | YES | - | 網頁路徑 |
| Api | varchar | 100 | YES | - | API |
| PostData | text | - | YES | - | 傳送資料 |
| Token | text | - | YES | - | web token |
| ReturnNumber | varchar | 5 | YES | - | 回傳狀態代碼 |
| ReturnMsg | text | - | YES | - | 回傳訊息 |
| SystemTime | timestamp | - | NO | now() | 系統時間 |

> **管理員切換帳號**：切換 Token 必須帶 `ActorUser_No` claim，記錄管理員原本的 `User_No`；Token 的使用者帳號則為被切換的帳號。一般登入的 Token 不帶此 claim，有此 claim 即表示切換中，不得再切換。寫 LOG 時，`User_No` 記被切換的帳號，`ActorUser_No` 取自 Token 的 `ActorUser_No`；兩者不得相同（`CHECK` 約束），失敗的操作也要記錄。Token 內容僅作為 LOG 來源，每次請求仍須以 `SYS_ttImpersonation` 驗證切換工作階段有效。查詢管理員的切換操作以 `ActorUser_No` 為條件，不需解析 `Token` 欄位。
>
> 與 `DOC_ttDocumentLog`／`KM_ttKnowledgeLog` 的差異：那兩張表的 `ActorUser_No` 在一般操作時也要填寫，並另有 `EffectiveUser_No`；本表沿用既有 `User_No` 作為使用的帳號，`ActorUser_No` 只在切換時填寫。

### SYS_ttToken (Token管理表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| TokenTime | varchar | 20 | NO | - | 時間戳記 (PK) |
| Token | text | - | YES | - | token |
| SignOut | timestamp | - | YES | - | 登出時間 |

### SYS_ttImpersonation (管理員切換帳號紀錄表)

每列記錄一次管理員以另一帳號身分操作的工作階段，與一般使用者間的委任 `SYS_tbDelegate` 無關。本表僅為規劃，尚未實作授權、切換或操作記錄功能。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | - | 流水號 (PK) |
| AdminUser_No | varchar | 20 | NO | - | 實際操作的系統管理員帳號 (FK: `SYS_tbUser.User_No`) |
| TargetUser_No | varchar | 20 | NO | - | 被切換的帳號 (FK: `SYS_tbUser.User_No`) |
| AdminTokenTime | varchar | 20 | NO | - | 管理員原始 Token 的 session 識別碼，邏輯對應 `SYS_ttToken.TokenTime` |
| AdminTokenHash | varchar | 64 | NO | - | 管理員原始 access token 的 SHA-256 指紋 |
| ImpersonationTokenHash | varchar | 64 | NO | - | 專為此次切換簽發的 access token 的 SHA-256 指紋，唯一 |
| Reason | varchar | 500 | NO | - | 切換原因，不可空白 |
| StartTime | timestamptz | - | NO | now() | 開始時間 |
| ExpiresAt | timestamptz | - | NO | - | 切換工作階段失效時間 |
| EndTime | timestamptz | - | YES | - | 提前結束或記錄到期的時間 |
| EndReason | varchar | 20 | YES | - | 結束原因：`MANUAL`、`EXPIRED`、`REVOKED`；與 `EndTime` 同時填寫 |
| ClientIp | inet | - | YES | - | 發起切換的來源 IP |
| UserAgent | text | - | YES | - | 發起切換的 User-Agent |

> **Token**：兩個指紋均為對原始 access token 的 UTF-8 位元組計算 SHA-256，保存 64 碼小寫十六進位字串，不含 `Bearer ` 前綴，不保存明文、refresh token 或被切換者原有的登入 Token。切換 Token 必須是專門簽發的新 Token，而非取得或重用被切換者的 Token；指紋僅供辨識及稽核，不能取代 Token 驗證。`AdminTokenTime` 可用於查找原始工作階段，沒有實體 FK，避免 Token 清理影響歷史紀錄；原始工作階段不存在時必須拒絕切換請求。目前 `SYS_ttToken` 與 `SYS_ttLog` 仍可能保存明文 Token，本次設計不改變既有行為。
>
> **約束與生命週期**：帳號不得相同；`ExpiresAt` 必須晚於 `StartTime`，且不得晚於管理員原始 Token 與切換 Token 的到期時間；`EndTime` 不得早於 `StartTime`。是否有效須同時檢查 `EndTime IS NULL` 且目前時間早於 `ExpiresAt`；逾期即使尚未填寫 `EndTime` 也不可使用。管理員原始 Token 更新、登出或撤銷時，應結束既有切換工作階段；重新切換時建立新紀錄，不覆寫指紋。保留紀錄期間，FK 禁止刪除相關帳號。
>
> **切換期間唯讀**：切換帳號僅供以目標帳號身分瀏覽系統畫面，不得有任何資料異動，包括新增、修改、刪除、送出、上傳、簽核、確認知會，以及個人設定（如首頁版型、行事曆顯示設定、密碼）。
> - **禁止下載檔案**：不得下載任何檔案，包括文件原始檔（`DOC_ttDocumentLog` 的 `DOWNLOAD`）、知識附檔原始檔（`KM_ttKnowledgeLog` 的 `DOWNLOAD`）、電子簽核附檔，即使目標帳號具備下載權限也一樣。線上預覽（`VIEW`）屬瀏覽，可以使用。被拒絕的下載照常寫入稽核紀錄（`Result = 'DENIED'`）。
> - **禁止匯出**：不得匯出或產生任何檔案，包括畫面資料匯出 Excel／CSV／PDF、報表與書表輸出、列印用檔案等；匯出 API 不得列為唯讀 API。被拒絕的匯出照常寫入 `SYS_ttLog`。
> - **後端強制**：目前 API 一律使用 POST，無法以 HTTP 方法區分讀寫，因此採**預設拒絕**：Token 帶有 `ActorUser_No` 時，只允許明確標示為唯讀的 API，其餘一律拒絕；不能只靠前端隱藏按鈕。被拒絕的請求照常寫入 `SYS_ttLog`。新增 API 時須判斷是否列為唯讀，未標示者視為異動。
> - **例外**：以下為系統自動寫入、非使用者資料異動，照常進行：`SYS_ttLog` 與 `DOC_ttDocumentLog`／`KM_ttKnowledgeLog` 等稽核紀錄、切換 Token 的工作階段管理，以及結束切換時更新本表。
> - **不寫入**：`SYS_ttMenuAccessLog` 不記錄切換期間的頁面進入，避免計入目標帳號的使用統計。
>
> **後續實作要求**：切換前由伺服器驗證實際操作者的系統管理員權限與兩個帳號狀態，禁止巢狀切換；每次請求均驗證切換 Token、該紀錄及管理員原始工作階段仍有效，並以目標帳號權限進行授權，不授予額外管理員權限。切換期間唯讀，規則見上方「切換期間唯讀」；電子簽核的對應規則見 `WF_ttProcessSign` 的「切換帳號時禁止簽核」。操作稽核必須記錄實際管理員與目標帳號，包含失敗操作：`SYS_ttLog` 以 `ActorUser_No`（取自切換 Token 的 `ActorUser_No` claim）與 `User_No` 記錄，規則見 `SYS_ttLog` 說明；`DOC_ttDocumentLog`／`KM_ttKnowledgeLog` 另記錄本紀錄 `Id`。限制稽核資料讀取權限，僅信任已設定的反向代理所提供的來源 IP。

## 排程資料表

仿 Windows 工作排程器（Task Scheduler）的結構，供 .NET `BackgroundWorker`（`IHostedService`）使用，取代以 `BackGroundSettings.json` 存放排程設定與執行結果的作法。與 Windows 工作排程器的對應：

| Windows 工作排程器 | 本設計 |
|---|---|
| 工作（Task）：一般／動作／設定 | `SYS_tbSchedule` |
| 觸發程序（Trigger），一個工作可有多個 | `SYS_tbScheduleTrigger`（一對多） |
| 一次／每天／每週／每月／啟動時 | `TriggerType`：`ONCE`／`DAILY`／`WEEKLY`／`MONTHLY`／`STARTUP` |
| 重複工作間隔與持續時間 | `RepeatIntervalMinutes`／`RepeatDurationMinutes` |
| 延遲工作最多／隨機延遲 | `RandomDelayMinutes` |
| 動作（啟動程式） | `HandlerName`＋`Parameters`（`BackgroundWorker` 以反射呼叫的方法與其 JSON 參數） |
| 若工作已在執行，適用規則 | `MultipleInstancePolicy` |
| 如果工作執行超過…就停止 | `ExecutionTimeLimitMinutes` |
| 失敗時重新啟動 | `RestartCount`／`RestartIntervalMinutes` |
| 錯過排程時儘速啟動 | `RunMissed` |
| 立即執行（Run） | `ForceRun` |
| 歷程記錄 | `SYS_ttScheduleLog` |
| 上次執行時間／結果、下次執行時間 | `LastRunTime`／`LastRunResult`、觸發程序的 `NextRunTime` |
| （本設計新增）失敗通知對象 | `SYS_tbScheduleNotify`（一對多，連續失敗達門檻時通知） |

`BackgroundWorker` 每個輪詢週期（例如 1 分鐘）找出 `NextRunTime` 已到的觸發程序，執行對應工作，並於每次執行寫入 `SYS_ttScheduleLog`。

### SYS_tbSchedule (排程工作表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| TaskName | varchar | 50 | NO | - | 工作名稱 (PK) |
| Description | varchar | 200 | YES | - | 工作說明 |
| Enabled | varchar | 1 | NO | 'Y' | 是否啟用 (`Y`/`N`)；`N` 時所有觸發程序皆不執行（含 `ForceRun` 以外的自動觸發） |
| HandlerName | varchar | 100 | NO | - | 動作：`BackgroundWorker` 以反射呼叫的方法名稱（如 `TaskDeleteLog`） |
| Parameters | text | - | YES | - | 動作參數（JSON），傳給 Handler |
| MultipleInstancePolicy | varchar | 15 | NO | 'IGNORE_NEW' | 工作已在執行時再次觸發的處理：`IGNORE_NEW`（不啟動新執行個體，記錄 `SKIPPED`）／`PARALLEL`（平行執行新執行個體） |
| ExecutionTimeLimitMinutes | integer | - | YES | 4320 | 執行逾時（分鐘），超過即視為 `TIMEOUT` 並放棄；NULL 代表不限制。預設 4320＝3 天，同 Windows 預設 |
| RestartCount | integer | - | NO | 0 | 失敗時最多重試次數 |
| RestartIntervalMinutes | integer | - | YES | - | 重試間隔（分鐘）；`RestartCount > 0` 時必填 |
| RunMissed | varchar | 1 | NO | 'Y' | 錯過排程（服務停機或前次未執行）時，服務恢復後是否儘速補執行一次 (`Y`/`N`) |
| ForceRun | varchar | 1 | NO | 'N' | 立即執行旗標 (`Y`/`N`)，相當於右鍵「執行」；Worker 領取後重設為 `N` |
| LastRunTime | timestamp | - | YES | - | 上次執行開始時間 |
| LastRunResult | varchar | 10 | YES | - | 上次執行結果：`RUNNING`／`SUCCESS`／`FAIL`／`TIMEOUT` |
| LastRunMessage | text | - | YES | - | 上次執行訊息（失敗時為錯誤訊息） |
| ConsecutiveFailCount | integer | - | NO | 0 | 連續失敗次數：一次排程執行的最終結果（重試用盡後）為 `FAIL`／`TIMEOUT` 時加一，`SUCCESS` 時歸零，`SKIPPED` 與重試過程中的失敗不計；供 `SYS_tbScheduleNotify` 判斷是否通知 |
| LockedBy | varchar | 100 | YES | - | 目前執行中的主機／程序識別（`IGNORE_NEW` 於多實例部署時避免重複執行） |
| LockedUntil | timestamp | - | YES | - | 執行鎖到期時間（依 `ExecutionTimeLimitMinutes`，不限制時使用 Worker 心跳逾時）；逾時視為異常中斷，可被接手 |
| CreateDate | timestamp | - | NO | now() | 新增時間 |
| UpdateDate | timestamp | - | NO | now() | 最後異動時間 |

### SYS_tbScheduleTrigger (排程觸發程序表)
一個工作可有多個觸發程序，(`TaskName`, `TriggerSeq`) 為 PK。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| TaskName | varchar | 50 | NO | - | 工作名稱 (PK，FK: `SYS_tbSchedule.TaskName`) |
| TriggerSeq | smallint | - | NO | - | 觸發程序序號 (PK) |
| Enabled | varchar | 1 | NO | 'Y' | 此觸發程序是否啟用 (`Y`/`N`) |
| TriggerType | varchar | 10 | NO | - | `ONCE`（一次）／`DAILY`（每天）／`WEEKLY`（每週）／`MONTHLY`（每月）／`STARTUP`（服務啟動時） |
| StartBoundary | timestamp | - | NO | - | 開始時間：首次生效日期與每次執行的時間點 |
| EndBoundary | timestamp | - | YES | - | 到期時間（對應「到期」）；NULL 代表永不到期 |
| RecurEvery | integer | - | NO | 1 | `DAILY`：每 N 天；`WEEKLY`：每 N 週；其他類型忽略 |
| DaysOfWeek | smallint | - | YES | - | `WEEKLY` 使用，位元遮罩：週日=1、週一=2、週二=4、週三=8、週四=16、週五=32、週六=64 |
| MonthsOfYear | smallint | - | YES | - | `MONTHLY` 使用，位元遮罩：1 月=1 … 12 月=2048；全選為 4095 |
| DaysOfMonth | varchar | 100 | YES | - | `MONTHLY` 使用，逗號分隔日期，`L` 代表當月最後一天，如 `1,15,L` |
| RepeatIntervalMinutes | integer | - | YES | - | 重複工作間隔（分鐘）：每次觸發時間點後，每隔多久再執行一次 |
| RepeatDurationMinutes | integer | - | YES | - | 重複持續時間（分鐘）；`RepeatIntervalMinutes` 有值而此欄為 NULL 代表無限期重複（直到 `EndBoundary`） |
| RandomDelayMinutes | integer | - | NO | 0 | 隨機延遲上限（分鐘），避免多工作同時啟動 |
| NextRunTime | timestamp | - | YES | - | 下次預計執行時間，由 Worker 依上列規則計算；NULL 代表已無下次（`ONCE` 已執行或超過 `EndBoundary`） |
| LastRunTime | timestamp | - | YES | - | 此觸發程序上次觸發時間 |

> **觸發類型欄位規則**（以 `CHECK` 約束）：`ONCE` 只用 `StartBoundary`；`DAILY` 用 `RecurEvery`；`WEEKLY` 用 `RecurEvery`＋`DaysOfWeek`（必填）；`MONTHLY` 用 `MonthsOfYear`＋`DaysOfMonth`（皆必填）；`STARTUP` 不設 `NextRunTime`，由 Worker 啟動時直接觸發一次。`RepeatDurationMinutes` 須大於 `RepeatIntervalMinutes`。
>
> **領取排程（避免重複執行）**：Worker 先以樂觀更新領取觸發程序，成功更新筆數為 1 才執行：
> `UPDATE SYS_tbScheduleTrigger SET NextRunTime=@computedNext, LastRunTime=now() WHERE TaskName=@name AND TriggerSeq=@seq AND NextRunTime=@oldNext`（只查 `Enabled='Y'` 且 `SYS_tbSchedule.Enabled='Y'`、`NextRunTime <= now()` 的列）。
> 接著依 `MultipleInstancePolicy`：`IGNORE_NEW` 時再以 `UPDATE SYS_tbSchedule SET LockedBy=@host, LockedUntil=@until, LastRunTime=now(), LastRunResult='RUNNING' WHERE TaskName=@name AND (LockedUntil IS NULL OR LockedUntil < now())` 搶鎖，筆數為 0 表示已有執行個體，寫入 `SKIPPED` 紀錄；`PARALLEL` 則不搶鎖。執行結束更新 `LastRunResult`／`LastRunMessage` 並清除鎖。
> 錯過排程：Worker 啟動時，若 `RunMissed='Y'` 且 `NextRunTime < now()`，只補執行一次，之後依規則重算 `NextRunTime`（不逐次補跑）。`ForceRun='Y'` 的工作不受 `NextRunTime` 限制，立即執行並記錄為 `MANUAL`。排程設定的新增／修改只改資料表，不需重啟服務。

### SYS_ttScheduleLog (排程執行紀錄表)
| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | - | 流水號 (PK) |
| TaskName | varchar | 50 | NO | - | 工作名稱 (FK: SYS_tbSchedule.TaskName) |
| TriggerSeq | smallint | - | YES | - | 觸發的觸發程序序號；`MANUAL`／`RETRY` 為 NULL（邏輯參照，不建立 FK） |
| TriggerType | varchar | 10 | NO | 'SCHEDULE' | 觸發來源：`SCHEDULE`（到期）／`STARTUP`（服務啟動）／`MISSED`（補執行）／`MANUAL`（立即執行）／`RETRY`（失敗重試） |
| Attempt | integer | - | NO | 1 | 第幾次嘗試（含重試） |
| HostName | varchar | 100 | YES | - | 執行的主機／程序識別 |
| StartTime | timestamp | - | NO | now() | 開始執行時間 |
| EndTime | timestamp | - | YES | - | 結束時間；NULL 代表執行中或異常中斷 |
| Status | varchar | 10 | NO | 'RUNNING' | `RUNNING`／`SUCCESS`／`FAIL`／`TIMEOUT`／`SKIPPED`（因 `IGNORE_NEW` 略過） |
| Message | text | - | YES | - | 執行結果或錯誤訊息 |

> 本表為執行歷程（開始時 `INSERT`、結束時回填 `EndTime`/`Status`/`Message`），可依 `StartTime` 定期清理舊資料（例如由 `TaskDeleteLog` 類排程處理）。

### SYS_tbScheduleNotify (排程失敗通知對象表)

設定排程連續失敗達 N 次時要通知的人員。一個排程可設定多位人員，每位人員一列，(`TaskName`, `User_No`) 為 PK。通知對象只限系統帳號（`SYS_tbUser`），不支援群組、單位或外部 Email。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| TaskName | varchar | 50 | NO | - | 工作名稱 (PK，FK: `SYS_tbSchedule.TaskName`，`ON DELETE CASCADE`) |
| User_No | varchar | 20 | NO | - | 通知對象帳號 (PK，FK: `SYS_tbUser.User_No`) |
| FailThreshold | integer | - | NO | 3 | 連續失敗達幾次時通知（≥ 1）；可依人員設定不同門檻做逐級通報（如 3 次通知承辦、10 次通知主管） |
| NotifyRecovery | varchar | 1 | NO | 'N' | 已發過失敗通知後，恢復成功時是否再通知一次 (`Y`/`N`) |
| Enabled | varchar | 1 | NO | 'Y' | 是否啟用 (`Y`/`N`) |
| CreateDate | timestamptz | - | NO | now() | 新增時間 |
| UpdateDate | timestamptz | - | NO | now() | 最後異動時間 |

> **發送時機**：每次排程執行結束更新 `SYS_tbSchedule.ConsecutiveFailCount` 後，若新的連續失敗次數**剛好等於**某列的 `FailThreshold`，即通知該人員；同一段連續失敗對同一人只通知一次，不會每次失敗都通知。恢復成功（次數由大於 0 歸零）時，對 `NotifyRecovery = 'Y'` 且歸零前次數已達 `FailThreshold`（即曾收到失敗通知）的人員發送恢復通知。
>
> **其他規則**：`Enabled = 'N'` 或帳號已停用（`SYS_tbUser.IsActive = false`）者不發送。通知管道（Email、站內通知等）由應用層決定，本表不記錄；發送結果只寫實體 LOG，不另建發送紀錄表。通知失敗不影響排程執行結果。

## WEB API 監控資料表

監控**本系統對外提供**的 WEB API（外部系統呼叫本系統），供平台顯示每支 API 的最後執行狀態與執行歷程。只記錄實際呼叫的結果（被動記錄），不做主動健康檢查；連續失敗達門檻時，通知 `SYS_tbApiMonitorNotify` 設定的人員。

**詳細內容不進資料庫**：Request／Response body、Header、Exception stack trace 等完整內容只寫實體 LOG 檔（沿用 `clsApiBase` 既有路徑 `log/yyyyMMdd/{Api}/yyyyMMddHHmmssffff.log`，由 `TaskDeleteLog` 定期清除）。資料庫只存摘要，並以 `LogFile`／`TraceId` 指向實體 LOG，供平台查看或據以搜尋。

### SYS_tbApiMonitor (WEB API 監控主檔)

每支被監控的 API 一列，只有本表已登錄且 `Enabled = 'Y'` 的 API 才寫入歷程。`Last*` 欄位是最後一次呼叫的快照，平台列表直接讀本表，不必彙總歷程（比照 `SYS_tbSchedule.LastRunTime`／`LastRunResult`）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Api | varchar | 100 | NO | - | API 識別名稱 (PK)；與程式記錄 LOG 時使用的 `api` 名稱相同（即 `SYS_ttLog.Api`、實體 LOG 目錄名稱） |
| ApiName | varchar | 100 | NO | - | 顯示名稱 |
| Description | varchar | 200 | YES | - | 說明（如：提供給哪個外部系統、用途） |
| ModuleCode | varchar | 10 | YES | - | 所屬模組（邏輯參照 `SYS_tcModule.Code`，比照既有規則不建立實體 FK） |
| HttpMethod | varchar | 10 | YES | - | `GET`／`POST`／`PUT`／`PATCH`／`DELETE`，僅供顯示 |
| Route | varchar | 200 | YES | - | API 路由（如 `/api/Hr/SyncEmployee`），僅供顯示 |
| Enabled | varchar | 1 | NO | 'Y' | 是否監控 (`Y`/`N`)；`N` 時不寫歷程、不更新快照 |
| Ord | integer | - | NO | 0 | 排序 |
| LastCallTime | timestamptz | - | YES | - | 最後呼叫時間（請求開始時間） |
| LastStatus | varchar | 10 | YES | - | 最後狀態：`SUCCESS`／`FAIL` |
| LastHttpStatus | smallint | - | YES | - | 最後回傳的 HTTP 狀態碼 |
| LastReturnNumber | varchar | 5 | YES | - | 最後回傳的業務狀態代碼（同 `SYS_ttLog.ReturnNumber`） |
| LastDurationMs | integer | - | YES | - | 最後一次處理耗時（毫秒） |
| LastMessage | varchar | 500 | YES | - | 最後訊息摘要 |
| LastSuccessTime | timestamptz | - | YES | - | 最後成功時間 |
| ConsecutiveFailCount | integer | - | NO | 0 | 連續失敗次數；成功時歸零；供 `SYS_tbApiMonitorNotify` 判斷是否通知 |
| CreateDate | timestamptz | - | NO | now() | 新增時間 |
| UpdateDate | timestamptz | - | NO | now() | 最後異動時間（設定異動或快照更新） |

> **平台顯示狀態**只依 `LastStatus` 顯示「正常」／「失敗」（`ConsecutiveFailCount` 可作為嚴重程度）；從未被呼叫時不顯示狀態。API 為被動被呼叫，「多久沒有被呼叫」取決於呼叫端與業務量，不代表本系統 API 異常，因此不判定為狀態，只以 `LastCallTime`（如「X 分鐘前」）呈現供人判斷。`Enabled` 是監控設定而非 API 狀態，與狀態分開顯示。

### SYS_ttApiMonitorLog (WEB API 執行歷程表)

每次呼叫一列，只存摘要。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Id | bigint | - | NO | - | 流水號 (PK) |
| Api | varchar | 100 | NO | - | API 識別名稱 (FK: `SYS_tbApiMonitor.Api`) |
| RequestTime | timestamptz | - | NO | now() | 請求開始時間 |
| DurationMs | integer | - | YES | - | 處理耗時（毫秒） |
| Status | varchar | 10 | NO | - | `SUCCESS`／`FAIL` |
| HttpStatus | smallint | - | YES | - | 回傳的 HTTP 狀態碼 |
| ReturnNumber | varchar | 5 | YES | - | 回傳的業務狀態代碼（同 `SYS_ttLog.ReturnNumber`） |
| Message | varchar | 500 | YES | - | 訊息摘要；錯誤訊息超過長度時截斷，完整內容見實體 LOG |
| ClientIp | inet | - | YES | - | 呼叫端來源 IP（僅信任已設定的反向代理提供的來源 IP） |
| CallerId | varchar | 50 | YES | - | 呼叫端識別（如外部系統代碼、API Key 名稱或帳號）；**不存金鑰或 Token 本身** |
| HostName | varchar | 100 | YES | - | 處理請求的主機／程序識別（多實例部署時區分） |
| TraceId | varchar | 50 | YES | - | 關聯識別碼（如 ASP.NET Core `HttpContext.TraceIdentifier`），同一值寫入實體 LOG 供搜尋 |
| LogFile | varchar | 260 | YES | - | 實體 LOG 檔相對路徑，如 `log/20261218/HrSyncEmployee/202612181030001234.log`；未寫實體 LOG 時為 NULL |

> **成功／失敗判定**：HTTP 2xx 且業務狀態代碼為成功才記為 `SUCCESS`，其餘（含未處理例外）記為 `FAIL`；判定規則由應用層統一實作。
>
> **寫入原則**：請求處理結束時寫入一次（不使用 `RUNNING` 狀態），在同一交易中 `INSERT` 一筆歷程，並 `UPDATE` 主檔的 `Last*` 欄位與 `ConsecutiveFailCount`（成功歸零、失敗加一）、`LastSuccessTime`（成功時）。append-only，歷程不修改。監控寫入失敗只記錄於實體 LOG，不影響 API 本身的回應。
>
> **保留期限**：歷程依 `RequestTime` 由排程定期清理（新增排程或擴充 `TaskDeleteLog`，保留天數另訂）。實體 LOG 先於歷程被清除時，平台點開 `LogFile` 應顯示「檔案已清除」，資料庫摘要照常保留。

### SYS_tbApiMonitorNotify (WEB API 失敗通知對象表)

設定 API 連續失敗達 N 次時要通知的人員，結構與規則同 `SYS_tbScheduleNotify`。一支 API 可設定多位人員，每位人員一列，(`Api`, `User_No`) 為 PK；通知對象只限系統帳號（`SYS_tbUser`）。

| 欄位名稱 | 資料型別 | 長度 | 允許空值 | 預設值 | 說明 |
|---------|---------|------|---------|-------|------|
| Api | varchar | 100 | NO | - | API 識別名稱 (PK，FK: `SYS_tbApiMonitor.Api`，`ON DELETE CASCADE`) |
| User_No | varchar | 20 | NO | - | 通知對象帳號 (PK，FK: `SYS_tbUser.User_No`) |
| FailThreshold | integer | - | NO | 3 | 連續失敗達幾次時通知（≥ 1）；可依人員設定不同門檻做逐級通報 |
| NotifyRecovery | varchar | 1 | NO | 'N' | 已發過失敗通知後，恢復成功時是否再通知一次 (`Y`/`N`) |
| Enabled | varchar | 1 | NO | 'Y' | 是否啟用 (`Y`/`N`) |
| CreateDate | timestamptz | - | NO | now() | 新增時間 |
| UpdateDate | timestamptz | - | NO | now() | 最後異動時間 |

> **發送時機**：寫入歷程並更新 `SYS_tbApiMonitor.ConsecutiveFailCount` 後，若新的連續失敗次數**剛好等於**某列的 `FailThreshold`，即通知該人員；同一段連續失敗對同一人只通知一次。恢復成功時，對 `NotifyRecovery = 'Y'` 且歸零前次數已達門檻的人員發送恢復通知。`Enabled = 'N'`、帳號已停用、或 `SYS_tbApiMonitor.Enabled = 'N'` 時不發送。通知在交易提交後發送，通知失敗只寫實體 LOG，不影響 API 回應。

## 資料表關聯圖
```mermaid
erDiagram
    %% 選單自我參考
    SYS_tbMenu ||--o{ SYS_tbMenu : "parent-child"

    %% 組織自我參考（樹狀結構）
    SYS_tbOrg ||--o{ SYS_tbOrg : "parent-child"
    %% 人員任職：一人可在多個單位擔任多個職級（兼任）；單位主管以 IsManager 標示
    SYS_tbUser ||--o{ SYS_tbUserPosition : "holds"
    SYS_tbOrg ||--o{ SYS_tbUserPosition : "staffed-by"
    SYS_tcRank ||--o{ SYS_tbUserPosition : "classifies"
    %% 使用者群組：一個帳號可屬多個群組，權限取聯集
    SYS_tbUser ||--o{ SYS_tbUserGroup : "member-of"
    SYS_tbGroup ||--o{ SYS_tbUserGroup : "has-member"
    SYS_tbUser ||--o{ SYS_ttIssuedSerialNumber : "issues"
    %% 代理人設定：一位使用者可能是多筆代理設定的被代理人，也可能是多筆設定的代理人
    SYS_tbUser ||--o{ SYS_tbDelegate : "delegator-of"
    SYS_tbUser ||--o{ SYS_tbDelegate : "delegate-of"
    %% 行事曆歸屬：依 CalendarType 擇一參照使用者／自訂群組／組織／權限群組（PUBLIC 皆不參照）
    SYS_tbUser ||--o{ CAL_tbCalendar : "personal-owner"
    CAL_tbCustomGroup ||--o{ CAL_tbCalendar : "custom-calendar"
    SYS_tbOrg ||--o{ CAL_tbCalendar : "org-calendar"
    SYS_tbGroup ||--o{ CAL_tbCalendar : "group-calendar"
    %% 使用者自訂群組：擁有者與成員（成員權限套用於群組內所有 CUSTOM 行事曆）
    SYS_tbUser ||--o{ CAL_tbCustomGroup : "custom-group-owner"
    CAL_tbCustomGroup ||--o{ CAL_tbCustomGroupMember : "has-member"
    SYS_tbUser ||--o{ CAL_tbCustomGroupMember : "custom-group-member"
    %% 使用者對各行事曆的個人顯示設定（是否顯示、顏色、排序）
    SYS_tbUser ||--o{ CAL_tbCalendarUserSetting : "display-settings"
    CAL_tbCalendar ||--o{ CAL_tbCalendarUserSetting : "user-display-settings"
    %% 預約類資源各對應一本資源行事曆，顯示借用時段
    RES_tbResource ||--o| CAL_tbCalendar : "resource-calendar"
    %% 資源暫停借用時段（保養、維修等）
    RES_tbResource ||--o{ RES_tbResourceUnavailable : "unavailable-periods"
    %% 資源借用申請（預約／領用）與審核紀錄；審核流程不走電子簽核
    RES_tbResource ||--o{ RES_ttResourceRequest : "booked"
    RES_ttResourceRequest ||--o{ RES_ttResourceRequestItem : "requisition-items"
    RES_tbResource ||--o{ RES_ttResourceRequestItem : "requisitioned"
    SYS_tbUser ||--o{ RES_ttResourceRequest : "applicant-or-reviewer"
    SYS_tbOrg ||--o{ RES_ttResourceRequest : "applicant-org"
    RES_ttResourceRequest ||--o{ RES_ttResourceRequestReview : "review-log"
    SYS_tbUser ||--o{ RES_ttResourceRequestReview : "acts"
    %% 文件編號沿用共用發號結果，主檔保存目前發行版本
    SYS_ttIssuedSerialNumber ||--o| DOC_tbDocument : "issues"
    DOC_tbDocument ||--o{ DOC_ttDocumentTag : "has-tags"
    DOC_tbDocument ||--o{ DOC_ttDocumentVersion : "has-versions"
    DOC_ttDocumentVersion ||--o| DOC_tbDocument : "current-version-of"
    DOC_ttDocumentVersion ||--o{ DOC_ttDocumentAttachment : "attached-version"
    DOC_tbDocument ||--o{ DOC_ttDocumentPermission : "access-rules"
    SYS_tbUser ||--o{ DOC_ttDocumentPermission : "document-user"
    SYS_tbGroup ||--o{ DOC_ttDocumentPermission : "document-group"
    SYS_tbOrg ||--o{ DOC_ttDocumentPermission : "document-org"
    %% 一個流程定義有多個版本內容
    WF_tbDefine ||--o{ WF_tbDefineProcess : "has-versions"
    %% 流程定義可有多筆發起權限規則
    WF_tbDefine ||--o{ WF_tbDefineInitiatorPermission : "allows-initiators"
    SYS_tbUser ||--o{ WF_tbDefineInitiatorPermission : "initiator-user"
    SYS_tbGroup ||--o{ WF_tbDefineInitiatorPermission : "initiator-group"
    SYS_tbOrg ||--o{ WF_tbDefineInitiatorPermission : "initiator-org"
    %% 一個流程版本有多個關卡節點
    WF_tbDefineProcess ||--o{ WF_tbDefineNode : "has-nodes"
    %% 關卡節點自我參考（前一關、下一關、退回關）
    WF_tbDefineNode ||--o{ WF_tbDefineNode : "prev-next-reject"
    %% 設計期 Gateway 群組指定分流/合流節點及合流等待端點
    WF_tbDefineNode ||--o{ WF_tbDefineGatewayGroup : "split-or-join"
    WF_tbDefineGatewayGroup ||--o{ WF_tbDefineGatewayGroupNode : "wait-nodes"
    WF_tbDefineNode ||--o{ WF_tbDefineGatewayGroupNode : "wait-endpoint"
    %% 關卡可對應多筆簽核設定或被知會對象
    WF_tbDefineNode ||--o{ WF_tbDefineNodeApprover : "has-targets"
    SYS_tbUser ||--o{ WF_tbDefineNodeApprover : "assigned-or-notified"
    SYS_tbOrg ||--o{ WF_tbDefineNodeApprover : "target-org"
    SYS_tcRank ||--o{ WF_tbDefineNodeApprover : "target-rank"
    %% 一個流程版本有多個動態表單欄位
    WF_tbDefineProcess ||--o{ WF_tbDefineField : "has-fields"
    %% 關卡可編輯欄位（關卡 × 欄位對照，同一版本）
    WF_tbDefineNode ||--o{ WF_tbDefineNodeField : "editable-fields"
    WF_tbDefineField ||--o{ WF_tbDefineNodeField : "editable-at"
    %% 一個流程版本可發起多個流程實例
    WF_tbDefineProcess ||--o{ WF_ttProcess : "instantiates"
    SYS_tbUser ||--o{ WF_ttProcess : "initiates"
    SYS_tbOrg ||--o{ WF_ttProcess : "initiating-org"
    %% 一個流程實例有多個執行期關卡節點
    WF_ttProcess ||--o{ WF_ttProcessNode : "has-nodes"
    %% 一個流程實例有多筆表單欄位值（key/value）
    WF_ttProcess ||--o{ WF_ttProcessFormValue : "has-form-values"
    %% 執行期關卡節點自我參考（前一關、下一關、退回關）
    WF_ttProcessNode ||--o{ WF_ttProcessNode : "prev-next-reject"
    %% Gateway 群組與等待端點的執行期快照
    WF_ttProcess ||--o{ WF_ttProcessGatewayGroup : "gateway-groups"
    WF_ttProcessNode ||--o{ WF_ttProcessGatewayGroup : "split-or-join"
    WF_ttProcessGatewayGroup ||--o{ WF_ttProcessGatewayGroupNode : "wait-nodes"
    WF_ttProcessNode ||--o{ WF_ttProcessGatewayGroupNode : "wait-endpoint"
    %% 流程實例目前停留的執行期關卡
    WF_ttProcessNode ||--o| WF_ttProcess : "current-node-of"
    %% 一個執行期關卡節點可對應多筆已解析完成的簽核人員
    %% 一個執行期關卡節點可有多筆簽核規則（樣板複製或執行期加簽／會辦／轉簽新增）
    WF_ttProcessNode ||--o{ WF_ttProcessNodeApprover : "has-rules"
    SYS_tbUser ||--o{ WF_ttProcessNodeApprover : "designated-as"
    SYS_tbOrg ||--o{ WF_ttProcessNodeApprover : "target-org"
    SYS_tcRank ||--o{ WF_ttProcessNodeApprover : "target-rank"
    %% 執行期關卡可編輯欄位（樣板快照或轉簽複製）
    WF_ttProcessNode ||--o{ WF_ttProcessNodeField : "editable-fields"
    WF_ttProcessNode ||--o{ WF_ttProcessNodeAssignee : "assigned-to"
    SYS_tbUser ||--o{ WF_ttProcessNodeAssignee : "signs-as"
    %% 一個執行期關卡節點可累積多筆簽核歷程紀錄
    WF_ttProcessNode ||--o{ WF_ttProcessSign : "signed-at"
    WF_ttProcessNode ||--o{ WF_ttProcessSign : "reject-target"
    %% 原簽核人（席位）須為該關卡該輪的指派簽核人之一
    WF_ttProcessNodeAssignee ||--o{ WF_ttProcessSign : "acts-as"
    %% 實際執行人（本人或代理人）
    SYS_tbUser ||--o{ WF_ttProcessSign : "executes"
    %% 回應事件指向同一輪、同一席位的 PENDING 待簽列
    WF_ttProcessSign ||--o| WF_ttProcessSign : "responds-to"
    %% 一筆簽核動作可附帶多位知會對象；知會不影響簽核關卡
    WF_ttProcessSign ||--o{ WF_ttProcessSignNotify : "notifies"
    SYS_tbUser ||--o{ WF_ttProcessSignNotify : "notified"
    %% 一個帳號可有多筆憑證綁定紀錄（實體／行動各自綁定，換發後新增，歷史保留）
    SYS_tbUser ||--o{ WF_tbUserCertBinding : "binds-cert"
    %% 知識分類自我參考（樹狀、多層級）
    KM_tbCategory ||--o{ KM_tbCategory : "parent-child"
    %% 知識編號沿用共用發號結果；主檔指向目前上架版本
    SYS_ttIssuedSerialNumber ||--o| KM_tbKnowledge : "numbers"
    KM_tbKnowledge ||--o{ KM_ttKnowledgeVersion : "has-versions"
    KM_ttKnowledgeVersion |o--o| KM_tbKnowledge : "published-as"
    KM_tbCategory ||--o{ KM_ttKnowledgeVersion : "classifies"
    %% 標籤與權限設定隨版本控管
    KM_ttKnowledgeVersion ||--o{ KM_ttKnowledgeVersionTag : "tagged"
    KM_ttKnowledgeVersion ||--o{ KM_ttKnowledgeVersionPermission : "grants"
    SYS_tbUser ||--o{ KM_ttKnowledgeVersionPermission : "user-target"
    SYS_tbGroup ||--o{ KM_ttKnowledgeVersionPermission : "group-target"
    SYS_tbOrg ||--o{ KM_ttKnowledgeVersionPermission : "org-target"
    %% 版本送電子簽核，簽核通過方可發行
    WF_ttProcess |o--o| KM_ttKnowledgeVersion : "approves"
    %% 知識內容以文件提供（附檔文件只有一個版本）：知識版本記錄主要文件編號
    DOC_tbDocument |o--o{ KM_ttKnowledgeVersion : "main-document"
    %% 公告：編號沿用統一發號；由直屬主管審核，不走電子簽核
    SYS_ttIssuedSerialNumber ||--o| ANN_tbAnnouncement : "numbers"
    ANN_tcCategory ||--o{ ANN_tbAnnouncement : "classifies"
    SYS_tbOrg ||--o{ ANN_tbAnnouncement : "publishes"
    SYS_tbUser ||--o{ ANN_tbAnnouncement : "publisher"
    SYS_tbUser |o--o{ ANN_tbAnnouncement : "assigned-reviewer"
    SYS_tbUser |o--o{ ANN_tbAnnouncement : "reviewed-by"
    ANN_tbAnnouncement ||--o{ ANN_tbAnnouncementTarget : "targets"
    SYS_tbUser |o--o{ ANN_tbAnnouncementTarget : "user-target"
    SYS_tbGroup |o--o{ ANN_tbAnnouncementTarget : "group-target"
    SYS_tbOrg |o--o{ ANN_tbAnnouncementTarget : "org-target"
    ANN_tbAnnouncement ||--o{ ANN_ttAnnouncementReview : "review-history"
    SYS_tbUser ||--o{ ANN_ttAnnouncementReview : "actor"
    SYS_tbUser ||--o{ ANN_ttAnnouncementReview : "assigned-reviewer"
    SYS_tbUser |o--o{ ANN_ttAnnouncementReview : "on-behalf-of"
    ANN_tbAnnouncement ||--o{ ANN_ttAnnouncementRead : "read-by"
    SYS_tbUser ||--o{ ANN_ttAnnouncementRead : "reads"

    SYS_tbMenu {
        integer Id PK
        varchar Type
        varchar Name
        varchar Path
        integer Ord
        integer ParentId FK
        varchar Icon
        varchar Enabled
        varchar Visible
    }

    SYS_tbPasswordValidationRules {
        integer Id PK
        varchar RuleName
        integer MinLength
        integer PasswordChangeFrequencyDays
        boolean IsActive
    }

    SYS_tcModule {
        integer Id PK
        varchar Code UK
        varchar Name
        integer Ord
        boolean Enabled
    }

    SYS_tcStation {
        varchar Code PK
        varchar EngineeringCode UK
        varchar Name
        integer Ord
        boolean Enabled
    }

    SYS_tcStation ||--o{ SYS_tcStationDistance : "from-to"
    SYS_tcStationDistance {
        varchar FromStationCode PK,FK
        varchar ToStationCode PK,FK
        numeric DistanceKm
    }

    SYS_ttIssuedSerialNumber {
        varchar DocType PK
        varchar OrgCode PK
        varchar PeriodKey PK
        integer Seq PK
        varchar IssuedCode
        varchar IssuedUser_No FK
        timestamp IssuedTime
    }

    SYS_tbOrg {
        integer Id PK
        varchar Code
        varchar SysCode
        varchar Name
        integer ParentId FK
        smallint OrgLevel
        boolean Enabled
    }

    SYS_tcRank {
        integer Id PK
        varchar Code UK
        varchar Name
        integer Level
        boolean Enabled
    }

    SYS_tbUserPosition {
        integer Id PK
        varchar User_No FK
        integer Org_id FK
        integer Rank_id FK
        boolean IsPrimary
        boolean IsManager
        date StartDate
        date EndDate
        boolean Enabled
        varchar DataSource
    }

    SYS_tbGroup {
        integer Id PK
        varchar Code
        varchar Name
        varchar Description
        boolean Enabled
    }

    SYS_tbUser {
        varchar User_No PK
        varchar User_Name
        boolean IsActive
        date HireDate
        date ResignDate
    }

    SYS_tbUserGroup {
        varchar User_No PK FK
        integer UserGroup_id PK FK
        timestamp insert_dt
    }

    WF_tbDefineInitiatorPermission {
        integer Id PK
        varchar DefineId FK
        varchar TargetType
        varchar User_No FK
        integer UserGroup_id FK
        integer Org_id FK
    }

    SYS_tbDelegate {
        integer Id PK
        varchar Delegator_User_No FK
        varchar Delegate_User_No FK
        varchar ModuleCode
        timestamp StartDate
        timestamp EndDate
        boolean Enabled
    }

    CAL_tbCalendar {
        integer Id PK
        varchar Name
        varchar CalendarType
        varchar User_No FK
        integer Org_id FK
        integer UserGroup_id FK
        integer CustomGroup_id FK
        integer Resource_id FK
        boolean IsDefault
        boolean Enabled
    }

    CAL_tbCustomGroup {
        integer Id PK
        varchar Name
        varchar Owner_User_No FK
        boolean Enabled
    }

    CAL_tbCustomGroupMember {
        integer CustomGroup_id PK, FK
        varchar User_No PK, FK
        varchar Permission
    }

    CAL_tbCalendarUserSetting {
        varchar User_No PK, FK
        integer Calendar_id PK, FK
        boolean IsVisible
        varchar Color
        integer Ord
    }

    RES_tbResource {
        integer Id PK
        varchar ResourceCode
        varchar Name
        varchar ResourceType
        varchar UsageMode
        integer Capacity
        varchar Unit
        boolean Enabled
    }

    RES_tbResourceUnavailable {
        integer Id PK
        integer Resource_id FK
        varchar ReasonType
        timestamp StartTime
        timestamp EndTime
        boolean Enabled
    }

    RES_ttResourceRequest {
        integer Id PK
        varchar ResourceType
        varchar UsageMode
        integer Resource_id FK
        varchar Applicant_User_No FK
        integer Applicant_Org_id FK
        varchar Reviewer_User_No FK
        timestamp StartTime
        timestamp EndTime
        varchar Status
    }

    RES_ttResourceRequestItem {
        integer Id PK
        integer Request_id FK
        varchar ResourceType FK
        varchar UsageMode FK
        integer Resource_id FK
        varchar ResourceName
        varchar Unit
        integer Quantity
        integer IssuedQuantity
    }

    RES_ttResourceRequestReview {
        bigint Id PK
        integer Request_id FK
        varchar Stage
        varchar Action
        varchar FromStatus
        varchar ToStatus
        varchar Actor_User_No FK
        varchar OnBehalfOf_User_No FK
        timestamp Action_dt
    }

    DOC_tbDocument {
        varchar DocType PK
        varchar OrgCode PK
        varchar PeriodKey PK
        integer Seq PK
        varchar DocumentId
        varchar DocumentName
        integer LatestVersionNo FK
        boolean Enabled
    }

    DOC_ttDocumentTag {
        varchar DocumentId PK FK
        varchar TagName PK
        timestamp insert_dt
        varchar insert_user
    }

    DOC_ttDocumentVersion {
        varchar DocumentId PK FK
        integer VersionNo PK
        varchar FileName
        varchar StorageKey
        varchar ContentType
        bigint FileSize
        varchar Sha256
        timestamp Published_dt
        varchar Published_user
    }

    DOC_ttDocumentLog {
        bigint Id PK
        varchar DocumentId
        integer VersionNo
        varchar Action
        varchar Result
        varchar ActorType
        varchar ActorUser_No
        varchar EffectiveUser_No
        bigint ImpersonationId
        timestamptz EventTime
        varchar RequestId
    }

    DOC_ttDocumentAttachment {
        varchar DocumentId PK FK
        integer VersionNo PK FK
        varchar BizTableName PK
        varchar BizDataId PK
        varchar BizDocNo
        timestamp Attached_dt
        varchar Attached_user
    }

    DOC_ttDocumentPermission {
        integer Id PK
        varchar DocumentId FK
        varchar TargetType
        varchar User_No FK
        integer UserGroup_id FK
        integer Org_id FK
        varchar PermissionLevel
        timestamp insert_dt
        varchar insert_user
        timestamp update_dt
        varchar update_user
    }

    WF_tbDefine {
        varchar DocType PK
        varchar OrgCode PK
        varchar PeriodKey PK
        integer Seq PK
        varchar DefineId
        integer VersionNo
    }

    WF_tbDefineProcess {
        varchar DefineId PK FK
        integer VersionNo PK
        varchar ProcessName
        varchar ProcessDesc
        timestamp Published_dt
        varchar Published_user
    }

    WF_tbDefineNode {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar NodeCode PK
        varchar NodeName
        varchar PrevNodeCode FK
        varchar RejectNodeCode FK
        integer NodeSeq
        varchar NodeType
        varchar ApproveMode
        integer TimeoutDays
        varchar TimeoutAction
        boolean IsDigitalSignature
        jsonb ConditionJson
    }

    WF_tbDefineGatewayGroup {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar GatewayGroupCode PK
        varchar SplitNodeCode FK
        varchar GatewayNodeCode FK
        varchar JoinMode
    }

    WF_tbDefineGatewayGroupNode {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar GatewayGroupCode PK FK
        varchar NodeCode PK FK
        integer WaitNodeSeq
    }

    WF_tbDefineNodeApprover {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar NodeCode PK FK
        integer ApproverSeq PK
        varchar ApproverType
        varchar ApproveUser_No FK
        integer ApproveOrg_id FK
        integer ApproveRank_id FK
        smallint ApproveOrgLevel
    }

    WF_tbDefineField {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar FieldCode PK
        varchar FieldLabel
        varchar FieldType
        varchar DateMode
        smallint ColSpan
        smallint ColSpanMd
        smallint ColSpanSm
        smallint MaxLength
        boolean IsRequired
        varchar DefaultValue
        numeric MinValue
        numeric MaxValue
        varchar OptionTable
        jsonb OptionItems
        integer SortSeq
    }

    WF_tbDefineNodeField {
        varchar DefineId PK FK
        integer VersionNo PK FK
        varchar NodeCode PK FK
        varchar FieldCode PK FK
        boolean IsRequired
    }

    WF_ttProcess {
        varchar DocType PK
        varchar OrgCode PK
        varchar PeriodKey PK
        integer Seq PK
        varchar Id
        varchar DefineId FK
        integer DefineVersionNo FK
        varchar BizTableName
        varchar BizDataId
        varchar BizDocNo
        varchar Subject
        varchar InitiatorUser_No FK
        integer InitiatorOrg_id FK
        varchar CurrentNodeCode
        varchar ProcessStatus
        timestamp StartTime
        timestamp EndTime
    }

    WF_ttProcessFormValue {
        varchar Id PK FK
        varchar FieldCode PK
        varchar FieldValue
        varchar FieldText
    }

    WF_ttProcessNode {
        varchar Id PK FK
        varchar NodeCode PK
        varchar NodeName
        varchar PrevNodeCode FK
        varchar RejectNodeCode FK
        integer NodeSeq
        varchar NodeType
        varchar ApproveMode
        integer TimeoutDays
        varchar TimeoutAction
        boolean IsDigitalSignature
        jsonb ConditionJson
        boolean IsDynamicNode
        varchar NodeStatus
        timestamp GeneratedTime
        timestamp CompleteTime
    }

    WF_ttProcessGatewayGroup {
        varchar Id PK FK
        varchar GatewayGroupCode PK
        varchar SplitNodeCode FK
        varchar GatewayNodeCode FK
        varchar JoinMode
    }

    WF_ttProcessGatewayGroupNode {
        varchar Id PK FK
        varchar GatewayGroupCode PK FK
        varchar NodeCode PK FK
        integer WaitNodeSeq
    }

    WF_ttProcessNodeApprover {
        varchar Id PK FK
        varchar NodeCode PK FK
        integer ApproverSeq PK
        varchar ApproverType
        varchar ApproveUser_No FK
        integer ApproveOrg_id FK
        integer ApproveRank_id FK
        smallint ApproveOrgLevel
        varchar Source
        boolean IsActive
    }

    WF_ttProcessNodeField {
        varchar Id PK FK
        varchar NodeCode PK FK
        varchar FieldCode PK
        boolean IsRequired
        varchar Source
    }

    WF_ttProcessNodeAssignee {
        varchar Id PK FK
        varchar NodeCode PK FK
        varchar RoundId PK
        varchar ApproveUser_No PK FK
    }

    WF_ttProcessSign {
        varchar Id PK FK
        varchar NodeCode PK FK
        varchar RoundId PK FK
        integer SignSeq PK
        varchar ApproveUser_No FK
        varchar OriginalApproveUser_No FK
        integer PendingSignSeq FK
        varchar ActorType
        varchar ActorNameSnapshot
        varchar SignStatus
        varchar SignComment
        bytea Signature
        jsonb FormSnapshot
        inet ClientIp
        text UserAgent
        varchar RequestId
        timestamptz SignTime
        varchar TimeoutAction
        varchar RejectToNodeCode FK
    }

    WF_ttProcessSignNotify {
        varchar Id PK FK
        varchar NodeCode PK FK
        varchar RoundId PK FK
        integer SignSeq PK FK
        varchar NotifyUser_No PK FK
        varchar NotifyNameSnapshot
        jsonb NotifyContent
        timestamptz ConfirmTime
        varchar ConfirmComment
    }

    WF_tbUserCertBinding {
        integer Id PK
        varchar User_No FK
        varchar CertType
        varchar CertIssuer
        varchar CertSerialNo
        varchar CertSubject
        timestamptz CertNotBefore
        timestamptz CertNotAfter
        bytea Certificate
        varchar BindMethod
        timestamptz BindTime
        varchar BindStatus
        timestamptz EndTime
        varchar EndReason
        varchar EndUser_No FK
    }

    WF_tbAttachmentRule {
        integer Id PK
        varchar FileExtension
        varchar MimeType
        bigint MaxFileSize
        boolean Enabled
    }

    KM_tbCategory {
        integer Id PK
        varchar Code
        varchar Name
        integer ParentId FK
        varchar Description
        integer Ord
        boolean Enabled
    }

    KM_tbKnowledge {
        varchar DocType PK
        varchar OrgCode PK
        varchar PeriodKey PK
        integer Seq PK
        varchar KnowledgeId UK
        integer PublishedVersionNo FK
        boolean Enabled
    }

    KM_ttKnowledgeVersion {
        varchar KnowledgeId PK
        integer VersionNo PK
        integer Category_id FK
        varchar Subject
        varchar TmrtProjectCode
        varchar Summary
        varchar VersionNote
        date StartDate
        date EndDate
        varchar DocumentId FK
        varchar VersionStatus
        varchar Process_Id FK
        timestamp Submitted_dt
        timestamp Published_dt
        timestamp Archived_dt
    }

    KM_ttKnowledgeVersionTag {
        varchar KnowledgeId PK
        integer VersionNo PK
        varchar TagName PK
    }

    KM_ttKnowledgeLog {
        bigint Id PK
        varchar KnowledgeId
        integer VersionNo
        varchar DocumentId
        varchar Action
        varchar Result
        varchar ActorType
        varchar ActorUser_No
        varchar EffectiveUser_No
        bigint ImpersonationId
        timestamptz EventTime
        varchar RequestId
        inet ClientIp
        text UserAgent
        jsonb Detail
    }

    KM_ttKnowledgeVersionPermission {
        integer Id PK
        varchar KnowledgeId FK
        integer VersionNo FK
        varchar TargetType
        varchar User_No FK
        integer UserGroup_id FK
        integer Org_id FK
        varchar PermissionLevel
    }

    ANN_tcCategory {
        integer Id PK
        varchar Name UK
        varchar Purpose
        integer Ord
        boolean Enabled
    }

    ANN_tbAnnouncement {
        varchar DocType PK,FK
        varchar OrgCode PK,FK
        varchar PeriodKey PK,FK
        integer Seq PK,FK
        varchar AnnouncementId UK
        integer Category_id FK
        varchar Subject
        varchar ContentType
        text ContentHtml
        varchar Publisher_User_No FK
        integer PublishOrg_id FK
        timestamp StartTime
        timestamp EndTime
        boolean IsNotify
        timestamp Notified_dt
        boolean IsTop
        integer TopOrd
        varchar Status
        timestamp Submitted_dt
        varchar Reviewer_User_No FK
        timestamp Reviewed_dt
        varchar ReviewedBy_User_No FK
        varchar ReviewComment
        timestamp Revoked_dt
        varchar Revoked_user
        varchar RevokeReason
    }

    ANN_tbAnnouncementTarget {
        integer Id PK
        varchar AnnouncementId FK
        varchar TargetType
        varchar User_No FK
        integer UserGroup_id FK
        integer Org_id FK
    }

    ANN_ttAnnouncementReview {
        bigint Id PK
        varchar AnnouncementId FK
        varchar Action
        varchar FromStatus
        varchar ToStatus
        varchar Actor_User_No FK
        varchar Reviewer_User_No FK
        varchar OnBehalfOf_User_No FK
        varchar Comment
        timestamp Action_dt
    }

    ANN_ttAnnouncementRead {
        varchar AnnouncementId PK,FK
        varchar User_No PK,FK
        integer ReadCount
        timestamp FirstRead_dt
        timestamp LastRead_dt
    }

    SYS_ttLog {
        bigint Id PK
        varchar User_No FK
        varchar ActorUser_No
        varchar WebPage
        varchar Api
        varchar ReturnNumber
        timestamp SystemTime
    }

    SYS_tbMenu ||--o{ SYS_ttMenuAccessLog : "accessed"
    SYS_ttMenuAccessLog {
        bigint Id PK
        integer MenuId FK
        varchar Path
        varchar User_No FK
        timestamptz AccessTime
    }

    SYS_ttToken {
        varchar TokenTime PK
        varchar Token
        timestamp SignOut
    }

    SYS_tbUser ||--o{ SYS_ttImpersonation : "administrator"
    SYS_tbUser ||--o{ SYS_ttImpersonation : "target"
    SYS_ttImpersonation {
        bigint Id PK
        varchar AdminUser_No FK
        varchar TargetUser_No FK
        varchar AdminTokenTime
        varchar AdminTokenHash
        varchar ImpersonationTokenHash
        timestamptz StartTime
        timestamptz ExpiresAt
        timestamptz EndTime
        varchar EndReason
    }

    %% 排程
    SYS_tbSchedule ||--o{ SYS_ttScheduleLog : "executes"
    SYS_tbSchedule ||--o{ SYS_tbScheduleTrigger : "has triggers"
    SYS_tbSchedule {
        varchar TaskName PK
        varchar Enabled
        varchar HandlerName
        text Parameters
        varchar MultipleInstancePolicy
        integer ExecutionTimeLimitMinutes
        integer RestartCount
        varchar RunMissed
        varchar ForceRun
        timestamp LastRunTime
        varchar LastRunResult
        varchar LockedBy
        integer ConsecutiveFailCount
        timestamp LockedUntil
    }

    SYS_tbScheduleTrigger {
        varchar TaskName PK
        smallint TriggerSeq PK
        varchar TriggerType
        timestamp StartBoundary
        timestamp EndBoundary
        integer RecurEvery
        smallint DaysOfWeek
        smallint MonthsOfYear
        varchar DaysOfMonth
        integer RepeatIntervalMinutes
        integer RepeatDurationMinutes
        timestamp NextRunTime
    }

    SYS_ttScheduleLog {
        bigint Id PK
        varchar TaskName FK
        varchar TriggerType
        timestamp StartTime
        timestamp EndTime
        varchar Status
    }

    %% WEB API 監控
    SYS_tbApiMonitor ||--o{ SYS_ttApiMonitorLog : "records"
    SYS_tbApiMonitor {
        varchar Api PK
        varchar ApiName
        varchar Route
        varchar Enabled
        timestamptz LastCallTime
        varchar LastStatus
        integer ConsecutiveFailCount
    }

    SYS_ttApiMonitorLog {
        bigint Id PK
        varchar Api FK
        timestamptz RequestTime
        integer DurationMs
        varchar Status
        smallint HttpStatus
        varchar TraceId
        varchar LogFile
    }

    %% 失敗通知對象（排程／WEB API，一對多的單一人員）
    SYS_tbSchedule ||--o{ SYS_tbScheduleNotify : "notifies"
    SYS_tbUser ||--o{ SYS_tbScheduleNotify : "receives"
    SYS_tbScheduleNotify {
        varchar TaskName PK,FK
        varchar User_No PK,FK
        integer FailThreshold
        varchar NotifyRecovery
        varchar Enabled
    }

    SYS_tbApiMonitor ||--o{ SYS_tbApiMonitorNotify : "notifies"
    SYS_tbUser ||--o{ SYS_tbApiMonitorNotify : "receives"
    SYS_tbApiMonitorNotify {
        varchar Api PK,FK
        varchar User_No PK,FK
        integer FailThreshold
        varchar NotifyRecovery
        varchar Enabled
    }

```

### 關聯說明

- `SYS_ttScheduleLog.TaskName` 為一般強制 FK 參照 `SYS_tbSchedule.TaskName`（一個工作對應多筆執行紀錄）；`SYS_tbScheduleTrigger.TaskName` 亦為 FK（`ON DELETE CASCADE`，刪除工作時連同觸發程序刪除）。`SYS_ttScheduleLog.TriggerSeq` 僅為邏輯參照（`MANUAL`／`RETRY` 無觸發程序，且觸發程序被刪除後歷程仍須保留）。排程資料表除 `SYS_tbScheduleNotify` 外，與其他業務資料表無關聯。

- `SYS_ttApiMonitorLog.Api` 為一般強制 FK 參照 `SYS_tbApiMonitor.Api`（一支 API 對應多筆歷程；停用監控請改 `Enabled = 'N'`，有歷程的 API 不可刪除）。`SYS_tbApiMonitor.ModuleCode` 邏輯參照 `SYS_tcModule.Code`，不建立實體 FK。`SYS_tbApiMonitor.Api` 與 `SYS_ttLog.Api` 使用同一個 API 名稱，但兩表互不參照。
- `SYS_tbScheduleNotify.TaskName`／`SYS_tbApiMonitorNotify.Api` 為 FK（`ON DELETE CASCADE`，刪除排程或監控 API 時連同通知設定刪除）；兩表的 `User_No` 皆為一般強制 FK 參照 `SYS_tbUser.User_No`（通知對象必為實際使用者；有通知設定的帳號不可刪除，離職以 `IsActive` 停用，發送時略過）。

- `SYS_tbMenu` 透過 `ParentId` 自我參考，組成選單樹狀結構（`ParentId=0` 代表頂層節點）。
- `SYS_tcModule` 為獨立的代碼清單，不參照其他資料表，也不被任何資料表以實體 FK 參照；`SYS_ttIssuedSerialNumber.DocType`、各模組主檔的 `DocType`、`SYS_tbDelegate.ModuleCode` 與其代碼對應僅為邏輯關係，由應用層驗證。
- `SYS_tcStation` 為車站參考清單，不參照其他資料表；僅 `SYS_tcStationDistance`、`RPT_tt012_PD` 以實體 FK 參照。
- `SYS_tcStationDistance.FromStationCode`／`ToStationCode` 皆為一般強制 FK 參照 `SYS_tcStation.Code`。
- `RPT_tt012_PD.Contract_Id` 為 FK 參照 `RPT_tt011_PD.Id`（`ON DELETE CASCADE`，一份契約對應多個車站）；`StationCode` 為一般強制 FK 參照 `SYS_tcStation.Code`。
- `RPT_tt021_IS.DeptCode` 為一般強制 FK 參照 `RPT_tt020_IS.DeptCode`（一個單位對應多個月份的統計）。
- `SYS_ttIssuedSerialNumber` 以 `(DocType, OrgCode, PeriodKey, Seq)` 四欄複合鍵識別每一次發行，`IssuedUser_No` 邏輯參照 `SYS_tbUser.User_No`（比照 `SYS_ttLog.User_No` 的處理方式，背景排程觸發時可為空，不建立強制 FK）。
- `SYS_tbDelegate.Delegator_User_No`／`Delegate_User_No` 皆為一般強制 FK 參照 `SYS_tbUser.User_No`（不像 `SYS_ttLog`/`SYS_ttIssuedSerialNumber` 有匿名/系統觸發的情況，代理雙方必為實際使用者，故直接建立約束）。
- `CAL_tbCalendar.User_No`／`CustomGroup_id`／`Org_id`／`UserGroup_id`／`Resource_id` 分別為可為空的一般 FK，參照 `SYS_tbUser.User_No`／`CAL_tbCustomGroup.Id`／`SYS_tbOrg.Id`／`SYS_tbGroup.Id`／`RES_tbResource.Id`；由 `CalendarType` 的 `CHECK` 約束決定且限制唯一可填的歸屬欄位（`PERSONAL` 填 `User_No`、`CUSTOM` 填 `CustomGroup_id`），`PUBLIC` 行事曆不參照任何對象。`RES_tbResource` 於 SQL 檔中建立在本表之後，故 `Resource_id` 的 FK 於資源主檔建立後以 `ALTER TABLE` 補上（詳見 SQL 檔）。
- `CAL_tbCustomGroup.Owner_User_No` 為一般強制 FK 參照 `SYS_tbUser.User_No`。`CAL_tbCustomGroupMember.CustomGroup_id`／`User_No` 分別參照 `CAL_tbCustomGroup.Id`／`SYS_tbUser.User_No` 並組成 PK；成員掛在群組而非行事曆上，因此群組內新增行事曆時不需重建成員名單。
- `CAL_tbCalendarUserSetting.User_No`／`Calendar_id` 分別參照 `SYS_tbUser.User_No`／`CAL_tbCalendar.Id`；不限 `CalendarType`，任一類型的行事曆皆可設定。「使用者須有權讀取該行事曆」為跨表條件，由應用層驗證。
- `RES_tbResource` 不參照其他資料表（預約類資源的行事曆由 `CAL_tbCalendar.Resource_id`、暫停借用時段由 `RES_tbResourceUnavailable.Resource_id` 反向參照本表）：`ResourceType` 由程式碼定義；辦理流程為本模組獨立流程（不走電子簽核），審核人（申請人部門主管）與總務承辦人記錄於後續的申請紀錄，不存於主檔；`SUPPLY` 品項的 `ResourceCode` 對應客戶系統料號，屬外部資料。預約申請 `RES_ttResourceRequest` 與領用明細 `RES_ttResourceRequestItem` 皆以 `(Id, ResourceType, UsageMode)` 複合 FK 參照本表。
- `RES_tbResourceUnavailable.Resource_id` 為一般強制 FK 參照 `RES_tbResource.Id`；「須為 `BOOKING` 類資源」及「不得與既有預約重疊」皆為跨表條件，由應用層驗證。
- `RES_ttResourceRequest.(Resource_id, ResourceType, UsageMode)` 整組參照 `RES_tbResource.(Id, ResourceType, UsageMode)`（僅預約單有值）；`Applicant_User_No`／`Reviewer_User_No` 參照 `SYS_tbUser.User_No`，`Applicant_Org_id` 參照 `SYS_tbOrg.Id`，皆為送出當下的快照，之後人事異動不回寫。審核流程為本模組獨立流程，不參照任何 `WF_*` 資料表。
- `RES_ttResourceRequestItem.(Request_id, ResourceType, UsageMode)` 整組參照 `RES_ttResourceRequest.(Id, ResourceType, UsageMode)`、`(Resource_id, ResourceType, UsageMode)` 整組參照 `RES_tbResource.(Id, ResourceType, UsageMode)`；`UsageMode` 固定為 `REQUISITION`，因此明細只能掛在領用單、品項只能是領用類資源，且品項類別必與領用單相同。
- `RES_ttResourceRequestReview.Request_id` 參照 `RES_ttResourceRequest.Id`；`Actor_User_No`／`OnBehalfOf_User_No` 參照 `SYS_tbUser.User_No`（審核紀錄一律由實際使用者產生，故建立強制 FK）。代理關係以 `SYS_tbDelegate` 判斷，本表只記錄結果，不參照代理設定列。
- `SYS_tbOrg` 透過 `ParentId` 自我參考，組成組織樹狀結構，慣例與 `SYS_tbMenu.ParentId` 相同（`ParentId=0` 代表頂層組織，不建立強制 FK）；`OrgLevel` 以 `CHECK` 限制為 1～7。
- `SYS_tbUserGroup`（使用者群組對應表）為 `SYS_tbUser` 與 `SYS_tbGroup` 的多對多關聯表：`User_No`、`UserGroup_id` 皆為強制 FK 並組成 PK，一個帳號可屬多個群組，權限取所屬啟用群組的聯集。`SYS_tbUser` 本身不再存群組欄位。
- `SYS_tbUserPosition`（人員任職資料表）為 `SYS_tbUser`、`SYS_tbOrg`、`SYS_tcRank` 的多對多關聯表：`User_No`、`Org_id`、`Rank_id` 皆為 `NOT NULL` 的強制 FK，分別參照 `SYS_tbUser.User_No`、`SYS_tbOrg.Id`、`SYS_tcRank.Id`。一人可有多筆任職（兼任部門／職級），以 `IsPrimary` 標示主要任職；單位主管以 `IsManager` 標示，主管必為該單位的任職人員。期間重疊限制以 `EXCLUDE` 約束保證（見該表說明）。
- `SYS_tbOrg` 與 `SYS_tbUser` 之間不直接互相參照（主管關係改由 `SYS_tbUserPosition.IsManager` 表達），因此沒有循環相依，建表順序為 `SYS_tbOrg`／`SYS_tcRank`／`SYS_tbGroup` → `SYS_tbUser` → `SYS_tbUserGroup`／`SYS_tbUserPosition`。
- `SYS_ttLog.User_No` 概念上對應 `SYS_tbUser.User_No`，但依現行程式碼（`clsApiBase.DoAppRecLog`），未登入的請求會寫入空字串 `''` 而非 `NULL`，若建立強制 FK 會導致匿名操作的寫入失敗，因此維持邏輯關聯、不建立強制 FK 約束。`SYS_ttLog.ActorUser_No`（管理員切換帳號時的實際管理員）同樣僅邏輯參照 `SYS_tbUser.User_No`，以保留帳號刪除後的稽核紀錄。
- `SYS_ttMenuAccessLog.MenuId`／`User_No` 概念上分別對應 `SYS_tbMenu.Id`、`SYS_tbUser.User_No`，但為紀錄表，選單或帳號刪除後使用紀錄仍須保留，因此維持邏輯關聯、不建立強制 FK 約束（比照 `DOC_ttDocumentLog`）；另以 `Path` 保存進入當下的路徑快照。
- `SYS_ttToken` 沒有直接的 FK 欄位；`TokenTime` 與登入時產生的使用者 Token payload（`User.datetime`）對應，屬性上是一組使用者 session 的識別鍵，而非結構化外鍵。
- `SYS_ttImpersonation.AdminUser_No`／`TargetUser_No` 均參照 `SYS_tbUser.User_No`；Token 指紋不建立 FK。`SYS_ttLog` 以 `ActorUser_No`／`User_No` 記錄切換期間的操作，不直接參照本表。
- `DOC_tbDocument.(DocType, OrgCode, PeriodKey, Seq)` 整組參照 `SYS_ttIssuedSerialNumber` 的同名複合鍵（`DocType` 固定為 `'DOC'`）；`DocumentId` 為該複合鍵衍生的 `UNIQUE` 欄位。`DOC_ttDocumentVersion.DocumentId` 參照主檔；主檔的 `(DocumentId, LatestVersionNo)` 參照版本表 `(DocumentId, VersionNo)`，確保目前版本屬於該文件。發布狀態及最新版判斷由應用層在同一交易內驗證。
- `DOC_ttDocumentTag.DocumentId` 參照 `DOC_tbDocument.DocumentId`；每列只屬於一份文件，PK `(DocumentId, TagName)` 確保同一文件不重複記錄相同標籤，不同文件可共用標籤名稱。
- `DOC_ttDocumentLog` 的文件、版本、帳號與切換紀錄為邏輯關聯，不建立實體 FK，以保留失敗操作與刪除後的歷程。
- `DOC_ttDocumentAttachment.(DocumentId, VersionNo)` 整組參照 `DOC_ttDocumentVersion`，固定記錄業務資料附加的檔案版本；`(BizTableName, BizDataId)` 是多型關聯，因目標資料表依模組而異，不建立實體 FK，由應用層解析及驗證。`BizDocNo` 僅為顯示用快照，不作關聯鍵。
- `DOC_ttDocumentPermission.DocumentId` 參照 `DOC_tbDocument.DocumentId`；`User_No`、`UserGroup_id`、`Org_id` 分別參照 `SYS_tbUser.User_No`、`SYS_tbGroup.Id`、`SYS_tbOrg.Id`。`TargetType` 限制唯一目標欄位；`PUBLIC` 允許所有人（含未登入者）讀取，`USER`／`GROUP`／`ORG` 可設定部分公開。多筆規則採 OR，零筆規則預設拒絕；任何 `EDIT` 規則隱含 `READ`，公開規則不可授予編輯。應用層須於伺服器端執行授權檢查。
- `WF_tbDefine` 以 `(DocType, OrgCode, PeriodKey, Seq)` 複合鍵識別流程定義，`DefineId` 為該複合鍵串接而成的 `UNIQUE` 衍生欄位，供後續流程版本明細或流程實例使用單欄 FK 參照。
- `WF_tbDefineInitiatorPermission.DefineId` 參照 `WF_tbDefine.DefineId`；`User_No`、`UserGroup_id`、`Org_id` 分別參照 `SYS_tbUser.User_No`、`SYS_tbGroup.Id`、`SYS_tbOrg.Id`。`TargetType` 決定且限制唯一可填的目標欄位；`ALL` 明確授權所有啟用使用者。多筆規則採 OR，零筆規則預設拒絕；群組依使用者所屬任一啟用群組比對（`SYS_tbUserGroup`，權限取聯集），組織授權包含指定組織及其下層組織。此表屬於定義層級的執行權限，不隨流程版本複製；變更只影響之後發起的流程，應用層必須在建立草稿及正式送出等發起入口執行伺服器端檢查。
- `WF_tbDefineProcess.(DefineId, VersionNo)` 為流程定義的版本內容，`DefineId` 對 `WF_tbDefine.DefineId` 建立一般強制 FK。`Published_dt` 為 `NULL` 時可編輯；一旦 `Published_dt` 非 `NULL`，即代表版本曾被發行，已發行版本及其關聯資料不得編輯或更新，版本控制與發行規則一致由應用層處理，修改時須新增版本。`WF_tbDefine.VersionNo` 非 `NULL` 時，應由應用層驗證其指向同一 `DefineId` 下已存在且已發行的版本。
- `WF_tbDefineNode.(DefineId, VersionNo)` 整組參照 `WF_tbDefineProcess` 的同名複合鍵，表示該關卡所屬的流程版本。`PrevNodeCode`／`RejectNodeCode` 皆以 `(DefineId, VersionNo, NodeCode)` 對本表建立複合自我 FK；多個節點可共用 `PrevNodeCode`，因此可表示平行分支。
- `WF_tbDefineGatewayGroup.(DefineId, VersionNo)` 參照 `WF_tbDefineProcess`；`SplitNodeCode`／`GatewayNodeCode` 分別參照同一流程版本的 `WF_tbDefineNode`，由應用層驗證兩者為不同節點，且合流為 `Gateway`、分流依 `JoinMode` 為 `Gateway`（`AND`）或 `Condition`（`XOR`）。`WF_tbDefineGatewayGroupNode` 以群組複合 FK 參照群組表、以 `(DefineId, VersionNo, NodeCode)` 參照節點表，明確保存合流前應等待的末端節點。
- `WF_tbDefineNodeApprover.(DefineId, VersionNo, NodeCode)` 整組參照 `WF_tbDefineNode` 的同名複合鍵。`Approve` 節點中，該表表示簽核對象設定；`Notify`／`RejectNotify` 節點中，則表示被知會對象（`RejectNotify` 僅在退件退回該節點時通知），系統發出通知後不等待回覆。`ApproveUser_No`、`ApproveOrg_id`、`ApproveRank_id` 為可為空 FK，分別參照 `SYS_tbUser.User_No`、`SYS_tbOrg.Id`、`SYS_tcRank.Id`，依 `ApproverType` 擇用；`ApproveOrgLevel` 對應 `SYS_tbOrg.OrgLevel` 的層級數值（`CHECK` 1～7），不建立 FK。`Gateway` 節點由 trigger 禁止配置簽核人。
- `WF_tbDefineNodeField.(DefineId, VersionNo, NodeCode)` 整組參照 `WF_tbDefineNode`，`(DefineId, VersionNo, FieldCode)` 整組參照 `WF_tbDefineField`；兩組 FK 共用版本欄位，確保關卡與欄位屬於同一流程版本。關卡須為 `Approve`，由 trigger 檢查。
- `WF_ttProcess.(DocType, OrgCode, PeriodKey, Seq)` 整組參照 `SYS_ttIssuedSerialNumber` 的同名複合鍵（`DocType` 固定為 `'WF'`）。`(DefineId, DefineVersionNo)` 整組參照 `WF_tbDefineProcess.(DefineId, VersionNo)`，固定保存流程發起時採用的版本；正式送出時由應用層在同一交易內驗證該版本等於當時的 `WF_tbDefine.VersionNo` 且已發行。流程送出後不再要求該版本是目前版本，既有流程仍可依原版本完成或撤回。`InitiatorUser_No` 參照 `SYS_tbUser.User_No`；`InitiatorOrg_id` 參照 `SYS_tbOrg.Id`（發起部門）；`(Id, CurrentNodeCode)` 整組參照 `WF_ttProcessNode.(Id, NodeCode)`。
- `WF_ttProcessNode.Id` 對 `WF_ttProcess.Id` 建立一般強制 FK，確保關卡節點必屬於指定的流程實例；`PrevNodeCode`／`RejectNodeCode` 皆以 `(Id, NodeCode)` 對本表建立複合自我 FK，比照 `WF_tbDefineNode` 的父子關係慣例。本表不對 `WF_tbDefineNode` 建立實體 FK（複製快照，避免樣板異動回溯影響已執行/已完成的流程實例）。
- `WF_ttProcessGatewayGroup.Id` 參照 `WF_ttProcess.Id`；群組的分流／合流節點及 `WF_ttProcessGatewayGroupNode` 的等待節點皆以 `(Id, NodeCode)` 參照同一流程實例的 `WF_ttProcessNode`。群組與等待端點均為設計資料的執行期快照，不直接參照定義表；發起時須與執行期節點在同一交易複製，動態新增群組分支時也須同步維護等待端點清單。
- `WF_ttProcessNodeApprover.(Id, NodeCode)` 整組參照 `WF_ttProcessNode` 的同名複合鍵，表示該筆規則所屬的執行期關卡；`ApproveUser_No`、`ApproveOrg_id`、`ApproveRank_id` 為可為空 FK，分別參照 `SYS_tbUser.User_No`、`SYS_tbOrg.Id`、`SYS_tcRank.Id`；`ApproveOrgLevel` 對應 `SYS_tbOrg.OrgLevel` 的層級數值（`CHECK` 1～7），不建立 FK。本表為樣板規則的執行期快照加上執行期新增的規則，不對 `WF_tbDefineNodeApprover` 建立 FK。
- `WF_ttProcessNodeField.(Id, NodeCode)` 整組參照 `WF_ttProcessNode` 的同名複合鍵；`FieldCode` 比照 `WF_ttProcessFormValue` 不建 FK（定義表 PK 含版本），由應用層驗證。本表為執行期快照，不參照 `WF_tbDefineNodeField`。
- `WF_ttProcessNodeAssignee.(Id, NodeCode)` 整組參照 `WF_ttProcessNode` 的同名複合鍵，表示該筆簽核人設定所屬的執行期關卡；`RoundId` 為輪次編號（關卡到達時產生的時間戳記字串），區分同一關卡的不同輪次（同一輪所有人員同值）；`ApproveUser_No` 參照 `SYS_tbUser.User_No`。本表沒有目前狀態欄位，也不作為逐人狀態投影；與樣板端 `WF_tbDefineNodeApprover` 不同，本表無角色欄位、也無需 `ApproverSeq` 序號——每一列都是引擎解析完成的確定帳號。
- `WF_ttProcessSign.Id` 參照 `WF_ttProcess.Id`；`(Id, NodeCode)` 整組參照 `WF_ttProcessNode` 的同名複合鍵，確保簽核紀錄所屬的關卡存在。`(Id, NodeCode, RoundId, OriginalApproveUser_No)` 另整組參照 `WF_ttProcessNodeAssignee.(Id, NodeCode, RoundId, ApproveUser_No)`，確保原簽核人（席位）是該關卡該輪的指派簽核人之一；`ApproveUser_No` 參照 `SYS_tbUser.User_No`，記錄實際執行人（代理簽核時為代理人）；`(Id, NodeCode, RoundId, PendingSignSeq, OriginalApproveUser_No)` 自我參照 `(Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No)`，確保回應的是同一輪、同一席位的 `PENDING` 待簽列。`(Id, RejectToNodeCode)` 整組參照 `WF_ttProcessNode.(Id, NodeCode)`，記錄退件／逾時退回的最終目標關卡。`ActorType` 區分使用者、系統與後台處置（`ADMIN`）事件，並須與 `ApproveUser_No` 是否為 NULL 一致（系統事件為 NULL，使用者與後台處置事件必填）。每筆事件的 `FormSnapshot` 保存當下表單內容，`ClientIp`、`UserAgent`、`RequestId` 提供請求稽核線索；逐人簽核狀態以本表歷程為準，應用層分析後更新 `WF_ttProcess.CurrentNodeCode`。`OriginalApproveUser_No` 為 `NULL`（關卡／流程層級系統事件）時，複合 FK 依 PostgreSQL 預設的 `MATCH SIMPLE` 語意略過檢查。
- `WF_ttProcessSignNotify.(Id, NodeCode, RoundId, SignSeq)` 整組參照 `WF_ttProcessSign` 的 PK，表示知會隨哪一筆簽核動作發出；`NotifyUser_No` 參照 `SYS_tbUser.User_No`。知會列不參照 `WF_ttProcessNodeAssignee`：被知會人不是簽核席位。
- `WF_tbUserCertBinding.User_No` 為一般強制 FK 參照 `SYS_tbUser.User_No`（綁定對象必為實際使用者）；`EndUser_No` 為可為空 FK 參照 `SYS_tbUser.User_No`，系統自動結束綁定時為 `NULL`。憑證以 `(CertIssuer, CertSerialNo)` 識別，屬外部憑證資料，不對應任何資料表。
- `WF_tbAttachmentRule` 為獨立設定表，不參照其他資料表，也不被其他資料表參照；上傳驗證由應用層讀取。
- `KM_tbCategory` 透過 `ParentId` 自我參考，組成知識分類樹狀結構，慣例與 `SYS_tbOrg.ParentId` 相同（`ParentId=0` 代表頂層分類，不建立強制 FK）；父節點存在與不可形成循環由應用層驗證。`KM_ttKnowledgeVersion.Category_id` 以一般強制 FK 參照本表。
- `KM_tbKnowledge.(DocType, OrgCode, PeriodKey, Seq)` 整組參照 `SYS_ttIssuedSerialNumber` 的同名複合鍵（`DocType` 固定為 `'KM'`）；`KnowledgeId` 為該複合鍵衍生的 `UNIQUE` 欄位。`KM_ttKnowledgeVersion.KnowledgeId` 參照主檔；主檔的 `(KnowledgeId, PublishedVersionNo)` 參照版本表 `(KnowledgeId, VersionNo)`（`DEFERRABLE INITIALLY DEFERRED`），確保上架版本屬於該知識。
- `KM_ttKnowledgeVersionTag`、`KM_ttKnowledgeVersionPermission` 皆以 `(KnowledgeId, VersionNo)` 複合 FK 參照 `KM_ttKnowledgeVersion`，使標籤與權限設定隨版本控管；權限表的 `User_No`、`UserGroup_id`、`Org_id` 分別參照 `SYS_tbUser.User_No`、`SYS_tbGroup.Id`、`SYS_tbOrg.Id`。
- `KM_ttKnowledgeLog` 的知識、版本、文件、帳號與切換紀錄皆為邏輯關聯，不建立實體 FK（比照 `DOC_ttDocumentLog`），以保留失敗操作與刪除後的歷程；知識管理的操作不寫入 `DOC_ttDocumentLog`。
- `KM_ttKnowledgeVersion.Process_Id` 參照 `WF_ttProcess.Id`（一個流程只綁定一個版本）；反向由 `WF_ttProcess.(BizTableName, BizDataId) = ('KM_ttKnowledgeVersion', KnowledgeId || '#' || VersionNo)` 綁定，屬多型邏輯關聯，由 trigger 於狀態轉換時比對。知識內容以附檔提供，沿用 `DOC_ttDocumentAttachment`，同樣以 `BizTableName`／`BizDataId` 多型關聯至知識版本；KM 附檔文件只有一個版本，不做文件版本控制。主要文件另以 `KM_ttKnowledgeVersion.DocumentId` 一般 FK 參照 `DOC_tbDocument.DocumentId`。
- `ANN_tbAnnouncement.(DocType, OrgCode, PeriodKey, Seq)` 整組參照 `SYS_ttIssuedSerialNumber` 的同名複合鍵（`DocType` 固定為 `'ANN'`）；`AnnouncementId` 為該複合鍵衍生的 `UNIQUE` 欄位。`Category_id` 參照 `ANN_tcCategory.Id`，`PublishOrg_id` 參照 `SYS_tbOrg.Id`，`Publisher_User_No`／`Reviewer_User_No`／`ReviewedBy_User_No` 皆參照 `SYS_tbUser.User_No`。審核為本模組獨立流程，不參照 `WF_ttProcess`；代理關係以 `SYS_tbDelegate` 判斷，不建立 FK。
- `ANN_tbAnnouncementTarget.AnnouncementId` 參照 `ANN_tbAnnouncement.AnnouncementId`；`User_No`、`UserGroup_id`、`Org_id` 分別為可為空的 FK，參照 `SYS_tbUser.User_No`、`SYS_tbGroup.Id`、`SYS_tbOrg.Id`，由 `TargetType` 限制唯一可填的目標欄位；`ALL` 皆不參照。
- `ANN_ttAnnouncementReview.AnnouncementId` 參照 `ANN_tbAnnouncement.AnnouncementId`（一則公告對應多筆審核紀錄）；`Actor_User_No`／`Reviewer_User_No`／`OnBehalfOf_User_No` 皆參照 `SYS_tbUser.User_No`（審核紀錄一律由實際使用者產生，故建立強制 FK）。
- `ANN_ttAnnouncementRead` 為 `ANN_tbAnnouncement` 與 `SYS_tbUser` 的多對多關聯表：`AnnouncementId`、`User_No` 皆為強制 FK 並組成 PK，每人每則公告一列。

## 索引建議
PostgreSQL 沒有 SQL Server 「CLUSTERED / NONCLUSTERED」的索引型態區分（PK 預設建立一般的 unique B-tree 索引，資料實體排序與索引無關），以下皆為一般 `CREATE INDEX`（B-tree）建議：

- `SYS_tbMenu`：在 `ParentId`、`Type`、`Enabled` 上建立索引
- `SYS_tbPasswordValidationRules`：在 `IsActive` 上建立索引（查詢啟用中規則）
- `SYS_tcModule`：`Code` 為 `UNIQUE` 約束（自動具備索引）；另在 `Enabled` 上建立索引
- `SYS_tcStation`：`Code` 已是 PK；`EngineeringCode` 為 `UNIQUE` 約束（自動具備索引）；另在 `Enabled` 上建立索引
- `RPT_tt005_TD`、`RPT_tt017_TD`、`RPT_tt018_TD`、`RPT_tt022_IS`：在 `DataDate` 上建立索引
- `RPT_tt012_PD`：`(Contract_Id, StationCode)` 已是 PK；另在 `StationCode` 上建立索引（FK 查詢、依車站查詢契約）
- `RPT_tt021_IS`：`(DataYear, DataMonth, DeptCode)` 已是 PK；另在 `DeptCode` 上建立索引（FK 查詢、依單位查詢歷月統計）
- `RPT_tt007_TD`：`A` 已是 PK；`EXCLUDE` 約束已自動建立 GiST 索引，不需另建
- `SYS_tcStationDistance`：`(FromStationCode, ToStationCode)` 已是 PK；另在 `ToStationCode` 上建立索引（FK 查詢、反向查詢）
- `SYS_ttIssuedSerialNumber`：`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK；另在 `IssuedCode`（唯一索引）、`IssuedUser_No`、`PeriodKey` 上建立索引
- `SYS_tbDelegate`：在 `Delegator_User_No`、`Delegate_User_No` 上建立索引；`(Delegate_User_No, Enabled, StartDate, EndDate)` 建立複合索引，供「查目前正在代理我的人」這類高頻查詢使用
- `CAL_tbCalendar`：在 `User_No`、`CustomGroup_id`、`Org_id`、`UserGroup_id` 上建立索引，供依擁有者（個人）／自訂群組／組織／權限群組查詢可見行事曆；另以部分唯一索引 `(User_No) WHERE IsDefault` 確保每位使用者最多一本預設個人行事曆、`(Resource_id) WHERE CalendarType = 'RESOURCE'` 確保每項資源最多一本資源行事曆（亦供依資源查找行事曆）
- `CAL_tbCustomGroup`：在 `Owner_User_No` 上建立索引，供查詢使用者建立的自訂群組
- `CAL_tbCustomGroupMember`：`(CustomGroup_id, User_No)` 已是 PK（供依群組列出成員）；另在 `User_No` 上建立索引，供查詢使用者加入的自訂群組
- `CAL_tbCalendarUserSetting`：`(User_No, Calendar_id)` 已是 PK（以 `User_No` 為前導欄，供載入使用者的所有顯示設定）；不另建索引
- `RES_tbResource`：`(ResourceType, ResourceCode)` 為 `UNIQUE` 約束（自動具備索引，亦供 `SUPPLY` 申請時以客戶料號比對是否已建檔）；另在 `(ResourceType, Enabled)` 上建立索引，供依類別列出可用資源
- `RES_tbResourceUnavailable`：在 `(Resource_id, StartTime, EndTime)` 上建立索引，供申請預約時檢查時段是否落在暫停借用期間、及依資源列出暫停設定
- `RES_ttResourceRequest`：`EXCLUDE` 約束自動建立 `(Resource_id, tsrange(StartTime, EndTime))` 的 GiST 索引，兼供依資源查詢占用時段；另在 `(Applicant_User_No, insert_dt)`（我的申請）、`(Reviewer_User_No, Status)`（主管待審）、`(Status, UsageMode)`（總務待辦）上建立索引
- `RES_ttResourceRequestItem`：`(Request_id, Resource_id)` 為 `UNIQUE` 約束（自動具備索引，供依申請單列出明細）；另在 `Resource_id` 上建立索引，供依品項統計領用量
- `RES_ttResourceRequestReview`：在 `(Request_id, Action_dt)` 上建立索引，供查詢單筆申請的審核歷程；在 `(Actor_User_No, Action_dt)` 上建立索引，供查詢「我審核過的申請」
- `SYS_tbOrg`：`SysCode` 為 `UNIQUE` 約束（自動具備索引，`NULL` 不受限），並以 CHECK 約束禁止值為 `GLOBAL`；另在 `ParentId`、`Enabled`、`OrgLevel` 上建立索引
- `SYS_tcRank`：`Code` 為 `UNIQUE` 約束（自動具備索引，供人事同步比對）；另在 `Enabled` 上建立索引
- `SYS_tbUserPosition`：三個 `EXCLUDE` 約束自動建立 GiST 索引，其中 `(Org_id, 期間) WHERE IsManager AND Enabled` 兼供查詢單位主管；另在 `User_No`（查某人的所有任職）、`Org_id`（查單位成員）、`Rank_id` 上建立索引
- `SYS_tbGroup`：在 `Enabled` 上建立索引
- `SYS_tbUser`：在 `IsActive` 上建立索引
- `SYS_tbUserGroup`：PK `(User_No, UserGroup_id)` 自動具備索引（供查詢某帳號的所有群組）；另在 `UserGroup_id` 上建立索引，供查詢群組成員
- `SYS_tbCustomHomepageLayout`：PK `(User_No, LayoutCode)` 自動具備唯一複合索引；另在 `Enabled`、`Ord` 上建立索引，供查詢該使用者啟用的版型；在 `User_No` 上建立索引加速使用者登入時查詢其版型清單（先查該使用者，無結果再查 'SYSTEM'）
- `SYS_tbCustomHomepageLayoutBlock`：PK `(User_No, LayoutCode, BlockCode)` 自動具備唯一三欄複合索引；另在 `(User_No, LayoutCode, ColumnIndex, Ord)` 上建立唯一索引，確保欄位內的版塊排序不重複；在 `BlockCode` 上建立索引，供查詢某版塊被哪些版型使用（如版塊停用或刪除前的影響評估）
- `SYS_tbCustomHomepageBlock`：在 `Enabled`、`Ord` 上建立索引，供查詢啟用的版塊
- `DOC_ttDocumentTag`：`(DocumentId, TagName)` 已是 PK；另在 `TagName` 上建立索引，供依關鍵字搜尋文件
- `DOC_ttDocumentVersion`：`(DocumentId, VersionNo)` 已是 PK；另在 `Published_dt` 上建立索引，供查詢草稿與已發行版本
- `DOC_ttDocumentLog`：在 `(DocumentId, EventTime)`、`(ActorUser_No, EventTime)` 與 `RequestId` 上建立索引，供查詢文件歷程、操作者與請求。
- `DOC_ttDocumentAttachment`：`(DocumentId, VersionNo, BizTableName, BizDataId)` 已是 PK；另在 `(BizTableName, BizDataId)` 上建立索引，供查詢業務資料的附件
- `DOC_ttDocumentPermission`：以部分唯一索引防止同一文件重複授予相同 `PUBLIC`／`USER`／`GROUP`／`ORG` 對象及權限層級；另在 `DocumentId` 上建立索引，供查詢文件存取規則
- `WF_tbDefine`：`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK，`DefineId` 已是 `UNIQUE` 約束（自動具備索引）；另在 `VersionNo` 上建立索引，供查詢目前正式使用的版本使用
- `WF_tbDefineInitiatorPermission`：以部分唯一索引分別限制同一流程定義不得重複授權相同 `ALL`／`USER`／`GROUP`／`ORG` 對象；另在 `DefineId` 上建立索引，供查詢流程可發起對象使用
- `WF_tbDefineProcess`：`(DefineId, VersionNo)` 已是 PK；另在 `Published_dt` 上建立索引，供查詢已發行版本與草稿使用
- `WF_tbDefineNode`：`(DefineId, VersionNo, NodeCode)` 已是 PK；`(DefineId, VersionNo, NodeSeq)` 為 `UNIQUE` 約束，供依排序列出版本關卡
- `WF_tbDefineGatewayGroup`：`(DefineId, VersionNo, GatewayGroupCode)` 已是 PK；另以 `(DefineId, VersionNo, SplitNodeCode)` 與 `(DefineId, VersionNo, GatewayNodeCode)` 唯一索引確保分流／合流 Gateway 不重複配對
- `WF_tbDefineGatewayGroupNode`：`(DefineId, VersionNo, GatewayGroupCode, NodeCode)` 已是 PK，另以群組及 `WaitNodeSeq` 建立唯一索引；在 `(DefineId, VersionNo, NodeCode)` 建立索引供依等待端點查找群組
- `WF_tbDefineNodeApprover`：`(DefineId, VersionNo, NodeCode, ApproverSeq)` 已是 PK；另在 `ApproveUser_No`、`ApproveOrg_id` 上建立索引
- `WF_tbDefineNodeField`：`(DefineId, VersionNo, NodeCode, FieldCode)` 已是 PK；另在 `(DefineId, VersionNo, FieldCode)` 建立索引，供刪除欄位時檢查 FK 參照
- `WF_ttProcess`：`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK，`Id` 已是 `UNIQUE` 約束；另在 `(DefineId, DefineVersionNo)`、`InitiatorUser_No`、`InitiatorOrg_id`、`ProcessStatus`、`(BizTableName, BizDataId)`、`CurrentNodeCode` 上建立一般索引。`(BizTableName, BizDataId)` 不建立唯一約束；簽核中鎖檔、禁止修改與防止重複送簽由應用層處理
- `WF_ttProcessNode`：`(Id, NodeCode)` 已是 PK；`(Id, NodeSeq)` 為 `UNIQUE` 約束，供依排序列出流程實例的執行期關卡；另在 `NodeStatus`、`IsDynamicNode` 上建立索引，供查詢待處理關卡／動態插入關卡使用
- `WF_ttProcessGatewayGroup`：`(Id, GatewayGroupCode)` 已是 PK；另以 `(Id, SplitNodeCode)` 與 `(Id, GatewayNodeCode)` 唯一索引確保執行期分流／合流 Gateway 不重複配對
- `WF_ttProcessGatewayGroupNode`：`(Id, GatewayGroupCode, NodeCode)` 已是 PK，另以群組及 `WaitNodeSeq` 建立唯一索引；在 `(Id, NodeCode)` 建立索引，讓節點完成時快速定位需重新檢查的合流群組
- `WF_ttProcessNodeApprover`：`(Id, NodeCode, ApproverSeq)` 已是 PK；以唯一索引限制同一關卡的有效規則不重複（依對象類型及各對象欄位）；另在 `ApproveUser_No`、`ApproveOrg_id` 上建立索引
- `WF_ttProcessNodeField`：`(Id, NodeCode, FieldCode)` 已是 PK，簽核時依 `(Id, NodeCode)` 查詢即可使用 PK 索引，不另建索引
- `WF_ttProcessNodeAssignee`：`(Id, NodeCode, RoundId, ApproveUser_No)` 已是 PK；另在 `ApproveUser_No` 上建立索引，供查詢「某人目前有哪些待簽關卡」使用
- `WF_ttProcessSign`：`(Id, NodeCode, RoundId, SignSeq)` 已是 PK；`UNIQUE (Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No)` 供 `PendingSignSeq` 自我參照 FK 使用；另以部分唯一索引 `(Id, NodeCode, RoundId, PendingSignSeq) WHERE PendingSignSeq IS NOT NULL` 限制每筆 `PENDING` 只能被回應一次、`(Id, NodeCode, RoundId) WHERE SignStatus = 'SUBMIT'` 限制同一關卡每輪最多一筆送出，並在 `ApproveUser_No`、`OriginalApproveUser_No`、`SignStatus` 上建立索引，供查詢「某人簽過哪些單」／「某人（含被代理）有哪些待簽」／依狀態統計使用
- `WF_ttProcessSignNotify`：`(Id, NodeCode, RoundId, SignSeq, NotifyUser_No)` 已是 PK；另以部分索引 `(NotifyUser_No) WHERE ConfirmTime IS NULL` 供查詢「我的待確認知會」，並在 `NotifyUser_No` 上建立一般索引供查詢知會歷程
- `WF_tbUserCertBinding`：以部分唯一索引 `(CertIssuer, CertSerialNo) WHERE BindStatus = 'ACTIVE'` 確保一張憑證只綁定一個帳號、`(User_No, CertType) WHERE BindStatus = 'ACTIVE'` 確保同一帳號每種憑證類型只有一筆有效綁定；另在 `User_No`、`(CertIssuer, CertSerialNo)` 上建立一般索引，供查詢帳號綁定歷程及驗章時依憑證反查綁定紀錄
- `WF_tbAttachmentRule`：`FileExtension` 為 `UNIQUE` 約束（自動具備索引），資料量極少，不另建索引
- `KM_tbCategory`：`Code` 為 `UNIQUE` 約束、`(ParentId, Name)` 為 `UNIQUE` 約束（皆自動具備索引）；另在 `(ParentId, Ord)` 上建立索引，供依父節點依序列出子分類及遞迴查詢子樹
- `KM_tbKnowledge`：`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK，`KnowledgeId` 已是 `UNIQUE` 約束；另在 `Enabled` 上建立索引
- `KM_ttKnowledgeVersion`：`(KnowledgeId, VersionNo)` 已是 PK；部分唯一索引 `(KnowledgeId) WHERE VersionStatus IN ('DRAFT','REVIEWING')`（每則知識最多一個進行中版本）、`(KnowledgeId) WHERE VersionStatus = 'PUBLISHED'`（每則知識最多一個上架版本）、`(Process_Id) WHERE Process_Id IS NOT NULL`（一個流程只綁定一個版本）；另以部分索引 `(Category_id) WHERE VersionStatus = 'PUBLISHED'` 供依分類列出上架知識，`(insert_user, VersionStatus)` 供查詢「我的草稿／送審中」；`EXCLUDE` 約束自動建立 `(TmrtProjectCode, KnowledgeId)` 的 GiST 索引，兼供依中捷專案編碼查詢；另在 `DocumentId` 上建立索引，供依文件反查引用的知識版本
- `KM_ttKnowledgeVersionTag`：`(KnowledgeId, VersionNo, TagName)` 已是 PK；另在 `TagName` 上建立索引，供依標籤搜尋
- `KM_ttKnowledgeVersionPermission`：以部分唯一索引防止同一版本重複授予相同 `ALL`／`USER`／`GROUP`／`ORG` 對象及權限層級；另在 `(KnowledgeId, VersionNo)` 上建立索引，供查詢版本權限規則
- `KM_ttKnowledgeLog`：在 `(KnowledgeId, EventTime)`、`(DocumentId, EventTime)`、`(ActorUser_No, EventTime)` 與 `RequestId` 上建立索引，供查詢知識歷程、附檔存取紀錄、操作者與請求
- `ANN_tcCategory`：`Name` 為 `UNIQUE` 約束（自動具備索引），資料量極少，不另建索引
- `ANN_tbAnnouncement`：`(DocType, OrgCode, PeriodKey, Seq)` 已是 PK，`AnnouncementId` 已是 `UNIQUE` 約束；另以部分索引 `(StartTime, EndTime) WHERE Status = 'PUBLISHED'` 供前台列出公告、`(Reviewer_User_No) WHERE Status = 'REVIEWING'` 供查詢主管待審公告；在 `(Publisher_User_No, Status)`（我的公告）、`Category_id`、`PublishOrg_id` 上建立索引
- `ANN_tbAnnouncementTarget`：以部分唯一索引防止同一公告重複設定相同 `ALL`／`USER`／`GROUP`／`ORG` 對象；另在 `AnnouncementId` 上建立索引，供查詢公告的所有對象，並在 `User_No`、`UserGroup_id`、`Org_id` 上建立部分索引（非 `NULL`），供依讀者反查可見公告
- `ANN_ttAnnouncementReview`：在 `(AnnouncementId, Action_dt)` 上建立索引，供查詢單則公告的審核歷程；在 `(Actor_User_No, Action_dt)` 上建立索引，供查詢「我審核過的公告」
- `ANN_ttAnnouncementRead`：`(AnnouncementId, User_No)` 已是 PK（供判斷已讀與統計單則公告點閱）；另在 `User_No` 上建立索引，供查詢個人已讀公告與計算未讀筆數
- `SYS_ttLog`：在 `User_No`、`SystemTime`、`Api` 上建立索引；另以 `(ActorUser_No, SystemTime)` 建立部分索引（`WHERE ActorUser_No IS NOT NULL`），查詢管理員切換帳號期間的操作，一般 LOG 不進入索引
- `SYS_ttMenuAccessLog`：在 `(MenuId, AccessTime)`、`(User_No, AccessTime)`、`AccessTime` 上建立索引，供統計各功能使用量、查詢個人使用紀錄與清理舊資料
- `SYS_ttToken`：`TokenTime` 已是 PK（自動具備 unique 索引），若常以 `SignOut IS NULL` 查詢有效 Token，可另建立部分索引（partial index，`WHERE SignOut IS NULL`）
- `SYS_ttImpersonation`：`ImpersonationTokenHash` 為唯一索引；另以 `(AdminUser_No, StartTime)`、`(TargetUser_No, StartTime)` 查詢切換歷程，`AdminTokenHash` 查詢原始工作階段的切換紀錄。
- `SYS_tbSchedule`：`TaskName` 已是 PK
- `SYS_tbScheduleTrigger`：`(TaskName, TriggerSeq)` 已是 PK；另建立部分索引 `(NextRunTime) WHERE Enabled = 'Y'`，供 Worker 輪詢到期觸發程序
- `SYS_ttScheduleLog`：在 `(TaskName, StartTime)`、`StartTime` 上建立索引，供查詢單一排程歷程與清理舊資料
- `SYS_tbScheduleNotify`：`(TaskName, User_No)` 已是 PK；另在 `User_No` 上建立索引，供查詢某人員的通知設定與 FK 檢查
- `SYS_tbApiMonitor`：`Api` 已是 PK
- `SYS_ttApiMonitorLog`：在 `(Api, RequestTime)`、`RequestTime` 上建立索引，供查詢單一 API 歷程與清理舊資料；另建立部分索引 `(RequestTime) WHERE Status = 'FAIL'`，供查詢跨 API 的失敗清單
- `SYS_tbApiMonitorNotify`：`(Api, User_No)` 已是 PK；另在 `User_No` 上建立索引

## 命名規則
- **系統基本資料表**：`SYS_tb` 開頭（如 `SYS_tbMenu`、`SYS_tbPasswordValidationRules`、`SYS_tbOrg`、`SYS_tbUserPosition`、`SYS_tbGroup`、`SYS_tbUser`、`SYS_tbUserGroup`）
- **系統交易/紀錄表**：`SYS_tt` 開頭（如 `SYS_ttLog`、`SYS_ttMenuAccessLog`、`SYS_ttToken`、`SYS_ttScheduleLog`、`SYS_ttApiMonitorLog`；排程設定為 `SYS_tbSchedule`／`SYS_tbScheduleTrigger`／`SYS_tbScheduleNotify`，WEB API 監控設定為 `SYS_tbApiMonitor`／`SYS_tbApiMonitorNotify`；規劃中的 `SYS_ttLoginLog` 亦同）
- **系統代碼表**：`SYS_tc` 開頭（沿用舊專案慣例，供狀態/代碼類資料表使用，如 `SYS_tcRank`、`SYS_tcModule`、`SYS_tcStation`、`SYS_tcStationDistance`）
- **模組資料表**：以模組代碼（如 `DOC`、`WF`、`CAL`、`RES`、`KM`、`RPT`、`ANN`）取代 `SYS`，其餘沿用 `_tb`/`_tt`/`_tc` 規則，藉此區分「可被覆寫的設定」（`_tb`，設計期樣板）與「不可回溯變動的歷史紀錄」（`_tt`，執行期資料）
- **書表報表 raw data 表**：`RPT_tt{NNN}_{分類}`，`NNN` 為 3 碼書表編號，`{分類}` 為書表分類縮寫（如 `HR`）；鍵值以外的資料欄位以 `A`～`Z` 命名（詳見「書表報表資料表」）
- 欄位命名不加資料表實體前綴（例如 `SYS_tbMenu` 用 `Name`/`Path` 而非 `Menu_Name`/`Menu_Path`），僅在下列情況加前綴：
  - 欲強調欄位所屬實體以避免歧義時（例如 FK 欄位視情況可用 `<實體>_id`，如舊專案 `TMS_ttTask_Master.Car_id`）
  - 欄位名稱與 SQL 保留字/型別關鍵字衝突時，改用語意更明確的名稱（例如 `Web_Token.[datetime]` 正名為 `SYS_ttToken.TokenTime`）

## 備註
- 本文件涵蓋目前資料庫 schema 設計的所有資料表，依應用程式串接狀況分兩類：
  - 已有應用程式碼（Controller/Service）實際查詢使用：`SYS_tbMenu`、`SYS_tbPasswordValidationRules`、`SYS_ttLog`、`SYS_ttToken`；其中 `SYS_tbMenu`/`SYS_ttLog`/`SYS_ttToken` 是由舊模版的 `Web_Menu`/`Web_Log`/`Web_Token` 正規化重新命名而來（詳見遷移對話紀錄）。
  - `SYS_ttImpersonation` 為新設計、尚未串接應用程式碼。
  - `SYS_ttMenuAccessLog`（選單頁面進入紀錄表）為新設計，已由 `CmpAuth` 寫入，統計查詢功能尚未實作。
  - `DOC_ttDocumentLog` 為新設計、尚未串接應用程式碼。
  - `SYS_tbApiMonitor`（WEB API 監控主檔）、`SYS_ttApiMonitorLog`（WEB API 執行歷程表）為新設計、尚未串接應用程式碼；只監控本系統對外提供的 API 的實際呼叫結果，詳細內容存實體 LOG。
  - `SYS_tbScheduleNotify`（排程失敗通知對象表）、`SYS_tbApiMonitorNotify`（WEB API 失敗通知對象表）及 `SYS_tbSchedule.ConsecutiveFailCount` 為新設計、尚未串接應用程式碼；目前專案尚無 Email／站內通知發送機制，需另行實作。
  - `SYS_tbCustomHomepageLayout`、`SYS_tbCustomHomepageLayoutBlock`、`SYS_tbCustomHomepageBlock` 為新增設計，組成「自訂首頁」三層架構（版塊清單 → 使用者版型 → 版型明細），每個使用者擁有自己的版型配置；系統預設版型使用 User_No = 'SYSTEM' 的記錄；無額外操作記錄表
  - `CAL_tbCustomGroup`（使用者自訂群組主檔）、`CAL_tbCustomGroupMember`（使用者自訂群組成員表）、`CAL_tbCalendar`（行事曆主檔）、`CAL_tbCalendarUserSetting`（使用者行事曆顯示設定表）為新設計、尚未串接應用程式碼；行事曆模組其餘資料表（事件、與會者、分享權限等）尚未建立。
  - `RES_tbResource`（資源主檔）為新設計、尚未串接應用程式碼；`RES_tbResourceUnavailable`（資源暫停借用時段表）、`RES_ttResourceRequest`（資源借用申請表）、`RES_ttResourceRequestItem`（資源領用明細表）、`RES_ttResourceRequestReview`（資源借用審核紀錄表）亦同；辦公用品庫存由客戶系統管理，不另建表。
  - `KM_tbCategory`（知識分類表）、`KM_tbKnowledge`（知識主檔）、`KM_ttKnowledgeVersion`（知識版本表）、`KM_ttKnowledgeVersionTag`（知識版本標籤表）、`KM_ttKnowledgeVersionPermission`（知識版本權限設定表）、`KM_ttKnowledgeLog`（知識管理操作紀錄表）為新設計、尚未串接應用程式碼；分類不做權限管控（不建分類權限表）；收藏／評分等互動資料表尚未建立。
  - `ANN_tcCategory`（公告分類代碼表）、`ANN_tbAnnouncement`（公告主檔）、`ANN_tbAnnouncementTarget`（公告對象表）、`ANN_ttAnnouncementReview`（公告審核紀錄表）、`ANN_ttAnnouncementRead`（公告點閱紀錄表）為新設計、尚未串接應用程式碼；發布前由直屬主管審核，不走電子簽核；個人分類顯示設定、操作紀錄等資料表尚未建立。
  - `RPT_tt001_HR`（人力資源月報原始資料表，書表編號 001）、`RPT_tt002_HR`（用人費用原始資料表，書表編號 002）、`RPT_tt003_TD`（年度旅運量原始資料表，書表編號 003）、`RPT_tt004_TD`（國內捷運同業平均延人公里原始資料表，書表編號 004）、`RPT_tt005_TD`（台中捷運進出站原始資料表，書表編號 005）、`RPT_tt006_TD`（台灣各捷運長度原始資料表，書表編號 006）、`RPT_tt007_TD`（台中捷運票價結構表，書表編號 007）、`RPT_tt008_TD`（台中捷運運價率原始資料表，書表編號 008）、`RPT_tt009_TD`（行動支付每日明細原始資料表，書表編號 009）、`RPT_tt010_TD`（優惠補貼彙總原始資料表，書表編號 010）、`RPT_tt011_PD`（販賣店契約列表原始資料表，書表編號 011）、`RPT_tt012_PD`（販賣店契約車站設定表，書表編號 012）、`RPT_tt013_PD`（社群媒體互動統計原始資料表，書表編號 013）、`RPT_tt014_PD`（藝文廊及公益廣告統計原始資料表，書表編號 014）、`RPT_tt015_IT`（APP使用人次統計原始資料表，書表編號 015）、`RPT_tt016_PD`（旅客滿意度原始資料表，書表編號 016）、`RPT_tt017_TD`（每日行車運轉狀況原始資料表，書表編號 017）、`RPT_tt018_TD`（每日行車運轉狀況結果表，書表編號 018）、`RPT_tt019_TD`（旅客受傷人數統計原始資料表，書表編號 019）、`RPT_tt020_IS`（職災統計各單位設定表，書表編號 020）、`RPT_tt021_IS`（職災統計原始資料表，書表編號 021）、`RPT_tt022_IS`（行車事件原始資料表，書表編號 022）、`RPT_tt023_IS`（MKBF目標值原始資料表，書表編號 023）、`RPT_tt024_MT`（每日可用列車數原始資料表，書表編號 024）、`RPT_tt025_MT`（號誌及通訊可用度原始資料表，書表編號 025）、`RPT_tt026_MT`（電梯及電扶梯系統可用度原始資料表，書表編號 026）、`RPT_tt027_MT`（系統故障工單數原始資料表，書表編號 027）、`RPT_tt028_MT`（台中捷運用電原始資料表，書表編號 028）為新設計、尚未串接應用程式碼；`RPT_tbReportType`（書表類型設定表）、`RPT_tbReport`（書表主檔）亦同。
  - 目前資料表合計 104 張（與 `postgresql_create_tables.sql`、`dbdiagram.dbml` 一致）
    - 新設計、尚未串接應用程式碼：`SYS_tcModule`（模組代碼表）、`SYS_tcStation`（車站代碼表）、`SYS_tcStationDistance`（車站站間距離表）、`SYS_tbOrg`、`SYS_tcRank`（職級代碼表）、`SYS_tbUserPosition`（人員任職資料表）、`SYS_tbGroup`、`SYS_tbUser`、`SYS_tbUserGroup`（使用者群組對應表）（人事組織資料表）、`SYS_ttIssuedSerialNumber`（編碼／序號管理資料表）、`SYS_tbDelegate`（代理人資料表）、`SYS_tbCustomHomepageBlock`、`SYS_tbCustomHomepageLayout`、`SYS_tbCustomHomepageLayoutBlock`（自訂首頁相關表）、`DOC_tbDocument`／`DOC_ttDocumentTag`／`DOC_ttDocumentVersion`／`DOC_ttDocumentAttachment`／`DOC_ttDocumentPermission`（表單／文件主檔、文件關鍵字標籤、檔案版本紀錄、附件關聯與存取權限）、`WF_tbDefine`／`WF_tbDefineInitiatorPermission`／`WF_tbDefineProcess`／`WF_tbDefineNode`／`WF_tbDefineGatewayGroup`／`WF_tbDefineGatewayGroupNode`／`WF_tbDefineNodeApprover`／`WF_tbDefineNodeField`／`WF_ttProcess`／`WF_ttProcessNode`／`WF_ttProcessGatewayGroup`／`WF_ttProcessGatewayGroupNode`／`WF_ttProcessNodeApprover`／`WF_ttProcessNodeField`／`WF_ttProcessNodeAssignee`／`WF_ttProcessSign`／`WF_ttProcessSignNotify`／`WF_tbUserCertBinding`／`WF_tbAttachmentRule`（電子簽核流程定義主檔／發起權限／版本內容／關卡節點／設計期 Gateway 群組與等待端點／關卡簽核人／流程實例／執行期 Gateway 群組與等待端點快照／執行期關卡節點／執行期關卡簽核規則／節點簽核人員／簽核意見與紀錄表／帳號與憑證綁定表／附檔上傳限制表）。已完成欄位定義與 PostgreSQL DDL，待後續開發相關功能模組時實際串接使用。
- 舊專案的 `Web_Login_log`（規劃新名 `SYS_ttLoginLog`）、`Web_MenuGroupList`（選單與群組權限對應表）等資料表，中捷 EIP 尚未建立，待建立後需補進本文件。
- 所有日期時間欄位預設使用 `now()`（PostgreSQL；等同 `CURRENT_TIMESTAMP`）。
- ⚠️ 上述型別為 **PostgreSQL Schema**，後端查詢執行層（`Application/Common/Infrastructure/Data/clsPostgreDB.cs`）已依此改寫；但尚未在真正的 PostgreSQL 伺服器上建立/驗證過這些資料表，詳見 `docs/server/README.md`。
- 對應的 PostgreSQL `CREATE TABLE` 語法見 [`docs/schemas/postgresql_create_tables.sql`](./postgresql_create_tables.sql)。
- 可貼到 [dbdiagram.io](https://dbdiagram.io/d) 顯示互動式 ER 圖的 DBML 檔見 [`docs/schemas/dbdiagram.dbml`](./dbdiagram.dbml)。

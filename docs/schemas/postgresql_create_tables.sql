-- ============================================================================
-- SkyEyesWeb_TmrtEIP 資料庫 Schema — PostgreSQL CREATE TABLE
-- 依 docs/schemas/database_schema.md 產生，共 104 張資料表：
--   - 已有應用程式碼實際查詢使用：
--       SYS_tbMenu / SYS_tbPasswordValidationRules / SYS_ttLog / SYS_ttToken
--   - 模組代碼表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       SYS_tcModule（系統各模組／單據類型英文代碼清單，不被實體 FK 參照） /
--       SYS_tcStation（車站代碼表：車站代碼、工程代碼、車站名稱，系統參考用） /
--       SYS_tcStationDistance（車站站間距離表：起站、迄站、站間距離 KM）
--   - 編碼/序號管理資料表（新設計，DDL 已備妥，ICodeGeneratorService 尚未實作）：
--       SYS_ttIssuedSerialNumber（每發行一個號碼一列，非計數器，見表註解）
--   - 人事組織資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       SYS_tbOrg / SYS_tcRank（職級） / SYS_tbGroup / SYS_tbUser / SYS_tbUserGroup（使用者群組） / SYS_tbUserPosition（人員任職）
--   - 代理人資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       SYS_tbDelegate
--   - 行事曆資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       CAL_tbCustomGroup（使用者自訂群組主檔） / CAL_tbCustomGroupMember（使用者自訂群組成員表） /
--       CAL_tbCalendar（行事曆主檔） / CAL_tbCalendarUserSetting（使用者行事曆顯示設定表）
--   - 資源管理資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       RES_tbResource（資源主檔：會議室、場地、公務車、設備、辦公用品） /
--       RES_tbResourceUnavailable（資源暫停借用時段表：保養、維修等） /
--       RES_ttResourceRequest（資源借用申請表：預約與領用共用） /
--       RES_ttResourceRequestItem（資源領用明細表：一張領用單多個品項） /
--       RES_ttResourceRequestReview（資源借用審核紀錄表：主管審核→總務辦理，不走電子簽核）
--   - 自訂首頁資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       SYS_tbCustomHomepageLayout（版型主檔） / SYS_tbCustomHomepageLayoutBlock（版型版塊對應） / SYS_tbCustomHomepageBlock（首頁功能版塊清單）
--   - 管理員切換帳號紀錄表（設計中，尚未串接應用程式）：SYS_ttImpersonation
--   - 選單頁面進入紀錄表（新設計，由 CmpAuth 寫入）：SYS_ttMenuAccessLog
--   - WEB API 監控資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       SYS_tbApiMonitor（WEB API 監控主檔：最後狀態快照） / SYS_ttApiMonitorLog（WEB API 執行歷程表：摘要，詳細內容存實體 LOG） /
--       SYS_tbApiMonitorNotify（WEB API 失敗通知對象表）
--   - 排程失敗通知對象表（新設計，DDL 已備妥，應用程式碼尚未串接）：SYS_tbScheduleNotify
--   - 文件檔案管理資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       DOC_tbDocument / DOC_ttDocumentTag / DOC_ttDocumentVersion / DOC_ttDocumentLog / DOC_ttDocumentAttachment / DOC_ttDocumentPermission
--   - 電子簽核資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       WF_tbDefine（流程定義主檔／版本索引表） / WF_tbDefineInitiatorPermission（流程發起權限表） /
--       WF_tbDefineProcess（流程定義樣板表） /
--       WF_tbDefineNode（流程定義關卡節點表） / WF_tbDefineNodeApprover（流程定義關卡簽核人表） /
--       WF_tbDefineGatewayGroup（設計期 Gateway 群組表） / WF_tbDefineGatewayGroupNode（設計期等待節點表） /
--       WF_tbDefineField（流程定義動態表單欄位表） / WF_tbDefineNodeField（流程定義關卡可編輯欄位表） /
--       WF_ttProcess（流程實例表） / WF_ttProcessFormValue（流程實例表單資料表） /
--       WF_ttProcessNode（執行期關卡節點/狀態表） /
--       WF_ttProcessGatewayGroup（執行期 Gateway 群組快照表） / WF_ttProcessGatewayGroupNode（執行期等待節點快照表） /
--       WF_ttProcessNodeApprover（執行期關卡簽核規則表） / WF_ttProcessNodeField（執行期關卡可編輯欄位表） /
--       WF_ttProcessNodeAssignee（節點簽核人員表） / WF_ttProcessSign（簽核意見與紀錄表） /
--       WF_ttProcessSignNotify（簽核知會紀錄表） /
--       WF_tbUserCertBinding（帳號與憑證綁定表） / WF_tbAttachmentRule（附檔上傳限制表）
--   - 知識管理資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       KM_tbCategory（知識分類表：樹狀、多層級） /
--       KM_tbKnowledge（知識主檔：編號沿用統一發號，DocType='KM'） /
--       KM_ttKnowledgeVersion（知識版本表：主題、描述、分類、中捷專案編碼；內容以附檔提供；電子簽核通過方可發行） /
--       KM_ttKnowledgeVersionTag（知識版本標籤表） / KM_ttKnowledgeVersionPermission（知識版本權限設定表） /
--       KM_ttKnowledgeLog（知識管理操作紀錄表：append-only，不另寫入 DOC_ttDocumentLog）
--   - 公告資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       ANN_tcCategory（公告分類代碼表） /
--       ANN_tbAnnouncement（公告主檔：編號沿用統一發號，DocType='ANN'；由直屬主管審核，不走電子簽核） /
--       ANN_tbAnnouncementTarget（公告對象表：所有登入使用者／指定人員／使用者群組／組織） /
--       ANN_ttAnnouncementReview（公告審核紀錄表：append-only） /
--       ANN_ttAnnouncementRead（公告點閱紀錄表：每人每則一列，累計點閱次數）
--   - 書表報表資料表（新設計，DDL 已備妥，應用程式碼尚未串接）：
--       RPT_tbReportType（書表類型設定表：各類型的專責單位） /
--       RPT_tbReport（書表主檔：HTML 書表內容與簽核狀態，編號沿用統一發號，DocType='RPT'） /
--       RPT_tt001_HR（人力資源月報原始資料表，書表編號 001） /
--       RPT_tt002_HR（用人費用原始資料表，書表編號 002） /
--       RPT_tt003_TD（年度旅運量原始資料表，書表編號 003） /
--       RPT_tt004_TD（國內捷運同業平均延人公里原始資料表，書表編號 004） /
--       RPT_tt005_TD（台中捷運進出站原始資料表，書表編號 005） /
--       RPT_tt006_TD（台灣各捷運長度原始資料表，書表編號 006） /
--       RPT_tt007_TD（台中捷運票價結構表，書表編號 007） /
--       RPT_tt008_TD（台中捷運運價率原始資料表，書表編號 008） /
--       RPT_tt009_TD（行動支付每日明細原始資料表，書表編號 009） /
--       RPT_tt010_TD（優惠補貼彙總原始資料表，書表編號 010） /
--       RPT_tt011_PD（販賣店契約列表原始資料表，書表編號 011） /
--       RPT_tt012_PD（販賣店契約車站設定表，書表編號 012；RPT_tt011_PD 的明細） /
--       RPT_tt013_PD（社群媒體互動統計原始資料表，書表編號 013） /
--       RPT_tt014_PD（藝文廊及公益廣告統計原始資料表，書表編號 014） /
--       RPT_tt015_IT（APP使用人次統計原始資料表，書表編號 015） /
--       RPT_tt016_PD（旅客滿意度原始資料表，書表編號 016） /
--       RPT_tt017_TD（每日行車運轉狀況原始資料表，書表編號 017） /
--       RPT_tt018_TD（每日行車運轉狀況結果表，書表編號 018） /
--       RPT_tt019_TD（旅客受傷人數統計原始資料表，書表編號 019） /
--       RPT_tt020_IS（職災統計各單位設定表，書表編號 020） /
--       RPT_tt021_IS（職災統計原始資料表，書表編號 021） /
--       RPT_tt022_IS（行車事件原始資料表，書表編號 022） /
--       RPT_tt023_IS（MKBF目標值原始資料表，書表編號 023） /
--       RPT_tt024_MT（每日可用列車數原始資料表，書表編號 024） /
--       RPT_tt025_MT（號誌及通訊可用度原始資料表，書表編號 025） /
--       RPT_tt026_MT（電梯及電扶梯系統可用度原始資料表，書表編號 026） /
--       RPT_tt027_MT（系統故障工單數原始資料表，書表編號 027） /
--       RPT_tt028_MT（台中捷運用電原始資料表，書表編號 028）
--
-- ⚠️ 這是目標 PostgreSQL Schema（尚未實際建立/遷移）；目前實際運行中的資料庫
-- 仍是 SQL Server，詳見 docs/server/README.md「資料庫引擎（PostgreSQL 遷移中）」。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SYS_tbMenu（選單資料表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbMenu (
    Id          integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Type        varchar(10) NOT NULL DEFAULT 'app',
    Name        varchar(20),
    Path        varchar(50),
    Ord         integer     NOT NULL DEFAULT 0,
    ParentId    integer     NOT NULL DEFAULT 0,
    Icon        varchar(50),
    NewWindow   varchar(1)  NOT NULL DEFAULT 'N',
    Enabled     varchar(1)  NOT NULL DEFAULT 'Y',
    Visible     varchar(1)  NOT NULL DEFAULT 'Y',
    Global      varchar(1)  NOT NULL DEFAULT 'N',
    Auth        varchar(1)  NOT NULL DEFAULT 'Y',
    CreateDate  timestamp   NOT NULL DEFAULT now()
);

COMMENT ON TABLE  SYS_tbMenu             IS '選單資料表';
COMMENT ON COLUMN SYS_tbMenu.Id          IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbMenu.Type        IS '型態';
COMMENT ON COLUMN SYS_tbMenu.Name        IS '節點名稱';
COMMENT ON COLUMN SYS_tbMenu.Path        IS '節點路徑';
COMMENT ON COLUMN SYS_tbMenu.Ord         IS '排序';
COMMENT ON COLUMN SYS_tbMenu.ParentId    IS '父節點id (邏輯上參照 SYS_tbMenu.Id；0 代表頂層節點)';
COMMENT ON COLUMN SYS_tbMenu.Icon        IS 'Icon路徑';
COMMENT ON COLUMN SYS_tbMenu.NewWindow   IS '是否開新分頁';
COMMENT ON COLUMN SYS_tbMenu.Enabled     IS '是否啟用';
COMMENT ON COLUMN SYS_tbMenu.Visible     IS '是否顯示';
COMMENT ON COLUMN SYS_tbMenu.Global      IS '是否為全域';
COMMENT ON COLUMN SYS_tbMenu.Auth        IS '是否驗證登入的狀態';
COMMENT ON COLUMN SYS_tbMenu.CreateDate  IS '新增時間';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tbmenu_parentid ON SYS_tbMenu (ParentId);
CREATE INDEX ix_sys_tbmenu_type     ON SYS_tbMenu (Type);
CREATE INDEX ix_sys_tbmenu_enabled  ON SYS_tbMenu (Enabled);

-- 選單自我參考的 FK（database_schema.md「關聯說明」：ParentId 概念上參照 Id）。
-- 預設值 0 是「頂層節點」的哨兵值，而非實際存在的 Id=0 資料列，因此不建立為
-- 強制 FK 約束（若要啟用，需先確保有一筆 Id=0 的根節點，或改用 NULL 代表頂層）：
-- ALTER TABLE SYS_tbMenu
--     ADD CONSTRAINT fk_sys_tbmenu_parentid
--     FOREIGN KEY (ParentId) REFERENCES SYS_tbMenu (Id);

-- ----------------------------------------------------------------------------
-- SYS_tbPasswordValidationRules（密碼驗證規則表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbPasswordValidationRules (
    Id                              integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    RuleName                        varchar(100) NOT NULL,
    MinLength                       integer      NOT NULL DEFAULT 8,
    PasswordChangeFrequencyDays     integer      NOT NULL DEFAULT 90,
    MinUppercaseLength              integer      NOT NULL DEFAULT 1,
    MinLowercaseLength              integer      NOT NULL DEFAULT 1,
    MinSpecialCharLength            integer      NOT NULL DEFAULT 1,
    MinNumericLength                integer      NOT NULL DEFAULT 1,
    TokenLimit                      integer      NOT NULL DEFAULT 480,
    MaxFailedLogin                  integer      NOT NULL DEFAULT 3,
    AccountLockoutTime              integer      NOT NULL DEFAULT 30,
    IsActive                        boolean      NOT NULL DEFAULT true,
    update_dt                       timestamp,
    update_user                     varchar(20),
    insert_dt                       timestamp    DEFAULT now(),
    insert_user                     varchar(20)
);

COMMENT ON TABLE  SYS_tbPasswordValidationRules                              IS '密碼驗證規則表';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.Id                           IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.RuleName                     IS '名稱';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MinLength                    IS '密碼最小長度';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.PasswordChangeFrequencyDays  IS '密碼更新頻率';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MinUppercaseLength           IS '大寫英文最小長度';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MinLowercaseLength           IS '小寫英文最小長度';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MinSpecialCharLength         IS '特殊符號最小長度';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MinNumericLength             IS '數字最小長度';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.TokenLimit                   IS 'Token期限(分鐘)';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.MaxFailedLogin               IS '登入失敗次數上限';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.AccountLockoutTime           IS '帳號鎖定時間(分鐘)';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.IsActive                     IS '是否啟用';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.update_dt                    IS '更新時間';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.update_user                  IS '更新人員';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.insert_dt                    IS '新增時間';
COMMENT ON COLUMN SYS_tbPasswordValidationRules.insert_user                  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tbpasswordvalidationrules_isactive ON SYS_tbPasswordValidationRules (IsActive);

-- ----------------------------------------------------------------------------
-- SYS_tcModule（模組代碼表）
-- 系統各模組／單據類型的英文代碼清單（DOC、WF、WFD…），供畫面下拉與顯示名稱使用。
-- 僅作為清單，不被其他資料表以實體 FK 參照（SYS_ttIssuedSerialNumber.DocType、
-- SYS_tbDelegate.ModuleCode 等仍由應用層驗證）。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tcModule (
    Id           integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Code         varchar(10) NOT NULL,
    Name         varchar(50) NOT NULL,
    Ord          integer     NOT NULL DEFAULT 0,
    Enabled      boolean     NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT uq_sys_tcmodule_code UNIQUE (Code),
    CONSTRAINT ck_sys_tcmodule_code CHECK (Code ~ '^[A-Z0-9]{2,10}$')
);

COMMENT ON TABLE  SYS_tcModule              IS '模組代碼表；系統各模組／單據類型的英文代碼清單，不被其他資料表以實體 FK 參照';
COMMENT ON COLUMN SYS_tcModule.Id           IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tcModule.Code         IS '模組／單據類型英文代碼 (UNIQUE)，2~10 碼大寫英數字（如：DOC、WF、WFD）';
COMMENT ON COLUMN SYS_tcModule.Name         IS '中文名稱（如：文件、電子簽核、電子簽核設計）';
COMMENT ON COLUMN SYS_tcModule.Ord          IS '排序';
COMMENT ON COLUMN SYS_tcModule.Enabled      IS '是否啟用';
COMMENT ON COLUMN SYS_tcModule.update_dt    IS '更新時間';
COMMENT ON COLUMN SYS_tcModule.update_user  IS '更新人員';
COMMENT ON COLUMN SYS_tcModule.insert_dt    IS '新增時間';
COMMENT ON COLUMN SYS_tcModule.insert_user  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：Code 已是 UNIQUE
CREATE INDEX ix_sys_tcmodule_enabled ON SYS_tcModule (Enabled);

-- 初始資料：目前文件中已使用的模組代碼與單據類型碼
INSERT INTO SYS_tcModule (Code, Name, Ord, insert_user) VALUES
    ('DOC', '文件',         10, 'SYSTEM'),
    ('WF',  '電子簽核',     20, 'SYSTEM'),
    ('WFD', '電子簽核設計', 30, 'SYSTEM'),
    ('CAL', '行事曆',       40, 'SYSTEM'),
    ('RES', '資源管理',     50, 'SYSTEM'),
    ('KM',  '知識管理',     60, 'SYSTEM'),
    ('RPT', '書表報表',     70, 'SYSTEM'),
    ('ANN', '公告',         80, 'SYSTEM');

-- ----------------------------------------------------------------------------
-- SYS_tcStation（車站代碼表）
-- 捷運車站的車站代碼、工程代碼與名稱（如 103a / G0 / 北屯總站），供系統各模組參考。
-- 僅 SYS_tcStationDistance、RPT_tt012_PD 以實體 FK 參照。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tcStation (
    Code             varchar(10) NOT NULL PRIMARY KEY,
    EngineeringCode  varchar(10) NOT NULL,
    Name             varchar(50) NOT NULL,
    Ord              integer     NOT NULL DEFAULT 0,
    Enabled          boolean     NOT NULL DEFAULT true,
    update_dt        timestamp,
    update_user      varchar(20),
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    CONSTRAINT uq_sys_tcstation_engineeringcode UNIQUE (EngineeringCode)
);

COMMENT ON TABLE  SYS_tcStation              IS '車站代碼表；系統參考用的車站清單，僅 SYS_tcStationDistance、RPT_tt012_PD 以實體 FK 參照';
COMMENT ON COLUMN SYS_tcStation.Code            IS '車站代碼 (PK)，如 103a';
COMMENT ON COLUMN SYS_tcStation.EngineeringCode IS '工程代碼 (UNIQUE)，如 G0';
COMMENT ON COLUMN SYS_tcStation.Name         IS '車站名稱，如 北屯總站';
COMMENT ON COLUMN SYS_tcStation.Ord          IS '排序';
COMMENT ON COLUMN SYS_tcStation.Enabled      IS '是否啟用';
COMMENT ON COLUMN SYS_tcStation.update_dt    IS '更新時間';
COMMENT ON COLUMN SYS_tcStation.update_user  IS '更新人員';
COMMENT ON COLUMN SYS_tcStation.insert_dt    IS '新增時間';
COMMENT ON COLUMN SYS_tcStation.insert_user  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：Code 已是 PK、EngineeringCode 已是 UNIQUE
CREATE INDEX ix_sys_tcstation_enabled ON SYS_tcStation (Enabled);

-- ----------------------------------------------------------------------------
-- SYS_tcStationDistance（車站站間距離表）
-- 每列一組車站之間的距離（公里）；不分方向，每組車站只存一筆：起站代碼須小於迄站代碼，
-- 寫入與查詢時以 LEAST/GREATEST 排序兩個站碼。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tcStationDistance (
    FromStationCode  varchar(10)   NOT NULL REFERENCES SYS_tcStation (Code),
    ToStationCode    varchar(10)   NOT NULL REFERENCES SYS_tcStation (Code),
    DistanceKm       numeric(8,3)  NOT NULL,
    update_dt        timestamp,
    update_user      varchar(20),
    insert_dt        timestamp     NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    CONSTRAINT pk_sys_tcstationdistance PRIMARY KEY (FromStationCode, ToStationCode),
    CONSTRAINT ck_sys_tcstationdistance_order CHECK (FromStationCode < ToStationCode),
    CONSTRAINT ck_sys_tcstationdistance_km   CHECK (DistanceKm > 0)
);

COMMENT ON TABLE  SYS_tcStationDistance                 IS '車站站間距離表；距離不分方向，每組車站只存一筆（起站代碼 < 迄站代碼）';
COMMENT ON COLUMN SYS_tcStationDistance.FromStationCode IS '起站代碼 (PK, FK: SYS_tcStation.Code)；兩站中代碼較小者';
COMMENT ON COLUMN SYS_tcStationDistance.ToStationCode   IS '迄站代碼 (PK, FK: SYS_tcStation.Code)；兩站中代碼較大者';
COMMENT ON COLUMN SYS_tcStationDistance.DistanceKm      IS '站間距離（公里），須大於 0，保留 3 位小數';
COMMENT ON COLUMN SYS_tcStationDistance.update_dt       IS '更新時間';
COMMENT ON COLUMN SYS_tcStationDistance.update_user     IS '更新人員';
COMMENT ON COLUMN SYS_tcStationDistance.insert_dt       IS '新增時間';
COMMENT ON COLUMN SYS_tcStationDistance.insert_user     IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：PK 已涵蓋 FromStationCode
CREATE INDEX ix_sys_tcstationdistance_to ON SYS_tcStationDistance (ToStationCode);

-- ----------------------------------------------------------------------------
-- SYS_ttIssuedSerialNumber（已發行序號紀錄表）
-- 不是計數器，而是每發行一個號碼即一列：PK 為 (DocType, OrgCode, PeriodKey, Seq)，
-- 同一個號碼不可能被插入兩列，由資料庫主鍵約束本身物理上保證不會重複發放，
-- 且本表逐筆記錄「誰在何時拿到哪個號碼」，本身就是完整的發行歷程。
-- 見 docs/schemas/database_schema.md「編碼/序號管理資料表」。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_ttIssuedSerialNumber (
    DocType         varchar(10)  NOT NULL,
    OrgCode         varchar(10)  NOT NULL DEFAULT '',
    PeriodKey       varchar(8)   NOT NULL,
    Seq             integer      NOT NULL,
    IssuedCode      varchar(50)  NOT NULL,
    IssuedUser_No   varchar(20),
    IssuedTime      timestamp    NOT NULL DEFAULT now(),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    UNIQUE (IssuedCode)
);

COMMENT ON TABLE  SYS_ttIssuedSerialNumber                  IS '已發行序號紀錄表';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.DocType          IS '業務/單據類型碼 (PK)，2~10 碼，如 PA、DRAW、LEAVE；代碼清單見 SYS_tcModule（不建立 FK）';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.OrgCode          IS '發起組織/部門代碼 (PK)，取自 SYS_tbOrg.SysCode，選填，如 HQ、RD、TC；不分部門時為空字串（哨兵值，非 NULL）';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.PeriodKey        IS '日期序列碼 (PK)，固定 8 碼，格式統一為 YYYYMMDD（每日歸零重新編號）';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.Seq              IS '動態流水號 (PK)，本次實際發出的號碼';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.IssuedCode       IS '完整編號字串，如 PA-RD-20260911-0042；保留當時實際發出的樣子，不受日後格式樣板變更影響';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.IssuedUser_No    IS '開立帳號；邏輯參照 SYS_tbUser.User_No，比照 SYS_ttLog.User_No 慣例，背景排程觸發時可為空，未建立強制 FK';
COMMENT ON COLUMN SYS_ttIssuedSerialNumber.IssuedTime       IS '發行時間';

-- 索引建議（database_schema.md「索引建議」）：(DocType, OrgCode, PeriodKey, Seq) 已是 PK，IssuedCode 已是 UNIQUE
CREATE INDEX ix_sys_ttissuedserialnumber_userno    ON SYS_ttIssuedSerialNumber (IssuedUser_No);
CREATE INDEX ix_sys_ttissuedserialnumber_periodkey ON SYS_ttIssuedSerialNumber (PeriodKey);

-- 取號方式：沒有另外維護的計數器，查目前週期已發過的最大 Seq、加 1、嘗試插入；
-- 若與其他並發請求衝突（ON CONFLICT DO NOTHING 沒有插入任何列，RETURNING 也不會有資料）
-- 就由應用層重新執行同一句語句一次即可。(DocType, OrgCode, PeriodKey, Seq) 已是 PK 索引的
-- 前綴，MAX(Seq) 是有索引支援的範圍掃描，不是全表掃描；不需要比照 SQL Server 用
-- UPDLOCK/ROWLOCK 顯式鎖列，也不需要引入 Redis（目前專案規模尚不需要）：
--
-- INSERT INTO SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq, IssuedCode, IssuedUser_No, IssuedTime)
-- SELECT @DocType, @OrgCode, @PeriodKey,
--        COALESCE(MAX(Seq), 0) + 1,
--        @IssuedCodeTemplate, -- 應用層依補零規則組出的完整編號字串
--        @User_No,
--        now()
-- FROM SYS_ttIssuedSerialNumber
-- WHERE DocType = @DocType AND OrgCode = @OrgCode AND PeriodKey = @PeriodKey
-- ON CONFLICT (DocType, OrgCode, PeriodKey, Seq) DO NOTHING
-- RETURNING Seq;

-- ----------------------------------------------------------------------------
-- 人事組織資料表
-- 建立順序：SYS_tbOrg / SYS_tcRank / SYS_tbGroup 先建立（互不依賴），接著建立
-- SYS_tbUser，再建立 SYS_tbUserGroup（使用者群組對應表，參照 SYS_tbUser /
-- SYS_tbGroup），最後建立 SYS_tbUserPosition（人員任職資料表，
-- 參照 SYS_tbUser / SYS_tbOrg / SYS_tcRank）。人員所屬單位、職級（含兼任）與
-- 單位主管統一記錄於 SYS_tbUserPosition，SYS_tbOrg 與 SYS_tbUser 不互相參照，
-- 沒有循環相依。詳見 docs/schemas/database_schema.md「人事組織資料表」。
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- SYS_tbOrg（組織資料表）
-- 單位主管不存於本表，以 SYS_tbUserPosition.IsManager 標示。
-- 對應人事系統單位資料：Code=UnitNo、Name=UnitName、ParentId=UpUnit 對應單位的 Id；
-- OrgLevel 由 UnitLevel 換算：UnitLevel 2/3/4 → 5/6/7；UnitLevel 1 依單位設為 1（董事長室）、2（總經理室）、
-- 3（副總經理室）或 4（處、稽核室），人事同步不得覆寫已設定的值。
-- 單位主管 UnitManager 轉入 SYS_tbUserPosition（IsManager = true），一人主管多個單位時各寫一筆任職。
-- OrgLevel 為層級等級而非樹狀深度：往上找主管時比對層級數值，不計算往上幾層。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbOrg (
    Id               integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Code             varchar(20),
    SysCode          varchar(10),
    Name             varchar(50) NOT NULL,
    ParentId         integer     NOT NULL DEFAULT 0,
    OrgLevel         smallint    NOT NULL,
    Ord              integer     NOT NULL DEFAULT 0,
    Enabled          boolean     NOT NULL DEFAULT true,
    update_dt        timestamp,
    update_user      varchar(20),
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    CONSTRAINT uq_sys_tborg_syscode UNIQUE (SysCode),
    CONSTRAINT ck_sys_tborg_syscode_not_global CHECK (SysCode IS NULL OR upper(btrim(SysCode)) <> 'GLOBAL'),
    CONSTRAINT ck_sys_tborg_orglevel CHECK (OrgLevel BETWEEN 1 AND 7)
);

COMMENT ON TABLE  SYS_tbOrg                  IS '組織資料表；單位主管以 SYS_tbUserPosition.IsManager 標示';
COMMENT ON COLUMN SYS_tbOrg.Id                IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbOrg.Code              IS '組織代碼（可對應人事系統組織代碼）';
COMMENT ON COLUMN SYS_tbOrg.SysCode           IS '系統代號：本系統自訂的單位代號，與人事系統 UnitNo (Code) 分開；有值時全表 UNIQUE；由本系統維護，人事同步不得覆寫；各模組編號的 OrgCode 段取此值；下層單位可為 NULL，取號時沿用最近一個有值的上層單位 SysCode；不可為 GLOBAL（保留給書表全域編號，CHECK 約束）';
COMMENT ON COLUMN SYS_tbOrg.Name              IS '組織名稱';
COMMENT ON COLUMN SYS_tbOrg.ParentId          IS '父組織id (邏輯上參照 SYS_tbOrg.Id；0 代表頂層組織，比照 SYS_tbMenu.ParentId 慣例，不建立強制 FK)';
COMMENT ON COLUMN SYS_tbOrg.OrgLevel          IS '單位層級：1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級；數值越小層級越高，CHECK 1~7；由本系統維護，不直接等於人事系統 UnitLevel';
COMMENT ON COLUMN SYS_tbOrg.Ord               IS '排序';
COMMENT ON COLUMN SYS_tbOrg.Enabled           IS '是否啟用';
COMMENT ON COLUMN SYS_tbOrg.update_dt         IS '更新時間';
COMMENT ON COLUMN SYS_tbOrg.update_user       IS '更新人員';
COMMENT ON COLUMN SYS_tbOrg.insert_dt         IS '新增時間';
COMMENT ON COLUMN SYS_tbOrg.insert_user       IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tborg_parentid  ON SYS_tbOrg (ParentId);
CREATE INDEX ix_sys_tborg_enabled   ON SYS_tbOrg (Enabled);
CREATE INDEX ix_sys_tborg_orglevel  ON SYS_tbOrg (OrgLevel);

-- 組織自我參考的 FK（比照 SYS_tbMenu.ParentId：0 為頂層節點的哨兵值，不建立強制 FK）：
-- ALTER TABLE SYS_tbOrg
--     ADD CONSTRAINT fk_sys_tborg_parentid
--     FOREIGN KEY (ParentId) REFERENCES SYS_tbOrg (Id);

-- ----------------------------------------------------------------------------
-- SYS_tcRank（職級代碼表）
-- 命名規則「SYS_tc」（系統代碼表）前綴的第一個實例。
-- 依人事系統職級清單（JobNO / JobName）原樣同步；兼任職稱（如「董事長兼總經理」）
-- 與代理／暫代職稱（如「代理課長」）各自為一筆職級。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tcRank (
    Id           integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Code         varchar(20) NOT NULL,
    Name         varchar(50) NOT NULL,
    Level        integer     NOT NULL DEFAULT 0,
    Enabled      boolean     NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT uq_sys_tcrank_code UNIQUE (Code)
);

COMMENT ON TABLE  SYS_tcRank                IS '職級代碼表；依人事系統職級清單同步';
COMMENT ON COLUMN SYS_tcRank.Id              IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tcRank.Code            IS '職級編號 (UNIQUE)，對應人事系統 JobNO，格式「大類.序號」（如：100.010）';
COMMENT ON COLUMN SYS_tcRank.Name            IS '職級名稱，對應人事系統 JobName（如：董事長、正工程師兼課長、暫代站長）';
COMMENT ON COLUMN SYS_tcRank.Level           IS '排序／分類顯示用數值；不作為簽核層級判斷依據（主管關係以 SYS_tbUserPosition.IsManager 為準）';
COMMENT ON COLUMN SYS_tcRank.Enabled         IS '是否啟用';
COMMENT ON COLUMN SYS_tcRank.update_dt       IS '更新時間';
COMMENT ON COLUMN SYS_tcRank.update_user     IS '更新人員';
COMMENT ON COLUMN SYS_tcRank.insert_dt       IS '新增時間';
COMMENT ON COLUMN SYS_tcRank.insert_user     IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：Code 已是 UNIQUE
CREATE INDEX ix_sys_tcrank_enabled ON SYS_tcRank (Enabled);

-- ----------------------------------------------------------------------------
-- SYS_tbGroup（權限群組資料表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbGroup (
    Id           integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Code         varchar(20),
    Name         varchar(50)  NOT NULL,
    Description  varchar(200),
    Enabled      boolean      NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20)
);

COMMENT ON TABLE  SYS_tbGroup                IS '權限群組資料表';
COMMENT ON COLUMN SYS_tbGroup.Id              IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbGroup.Code            IS '群組代碼';
COMMENT ON COLUMN SYS_tbGroup.Name            IS '群組名稱';
COMMENT ON COLUMN SYS_tbGroup.Description     IS '群組說明';
COMMENT ON COLUMN SYS_tbGroup.Enabled         IS '是否啟用';
COMMENT ON COLUMN SYS_tbGroup.update_dt       IS '更新時間';
COMMENT ON COLUMN SYS_tbGroup.update_user     IS '更新人員';
COMMENT ON COLUMN SYS_tbGroup.insert_dt       IS '新增時間';
COMMENT ON COLUMN SYS_tbGroup.insert_user     IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tbgroup_enabled ON SYS_tbGroup (Enabled);

-- ----------------------------------------------------------------------------
-- SYS_tbUser（使用者/員工資料表）
-- 所屬單位、職級（含兼任）與直屬主管不存於本表，見 SYS_tbUserPosition；
-- 權限群組（可多個）見 SYS_tbUserGroup。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbUser (
    User_No             varchar(20)  PRIMARY KEY,
    User_Name           varchar(50)  NOT NULL,
    Password            varchar(255),
    User_Tel            varchar(20),
    Email               varchar(100),
    SystemSource        varchar(10),
    UserType            varchar(10),
    IsActive            boolean      NOT NULL DEFAULT true,
    HireDate            date,
    ResignDate          date,
    FailedLoginCount    integer      NOT NULL DEFAULT 0,
    LockoutEndDate      timestamp,
    PasswordUpdateDate  timestamp,
    update_dt           timestamp,
    update_user         varchar(20),
    insert_dt           timestamp    NOT NULL DEFAULT now(),
    insert_user         varchar(20)
);

COMMENT ON TABLE  SYS_tbUser                     IS '使用者/員工資料表；所屬單位、職級與主管關係見 SYS_tbUserPosition，權限群組見 SYS_tbUserGroup';
COMMENT ON COLUMN SYS_tbUser.User_No              IS '帳號/工號 (PK)';
COMMENT ON COLUMN SYS_tbUser.User_Name            IS '姓名';
COMMENT ON COLUMN SYS_tbUser.Password             IS '密碼（雜湊後儲存）';
COMMENT ON COLUMN SYS_tbUser.User_Tel              IS '聯絡電話';
COMMENT ON COLUMN SYS_tbUser.Email                 IS '電子郵件';
COMMENT ON COLUMN SYS_tbUser.SystemSource          IS '系統來源（如 Web/App）';
COMMENT ON COLUMN SYS_tbUser.UserType              IS '使用者類別';
COMMENT ON COLUMN SYS_tbUser.IsActive              IS '是否在職/啟用';
COMMENT ON COLUMN SYS_tbUser.HireDate              IS '到職日';
COMMENT ON COLUMN SYS_tbUser.ResignDate            IS '離職日';
COMMENT ON COLUMN SYS_tbUser.FailedLoginCount      IS '登入失敗次數（配合 SYS_tbPasswordValidationRules.MaxFailedLogin）';
COMMENT ON COLUMN SYS_tbUser.LockoutEndDate        IS '帳號鎖定解除時間';
COMMENT ON COLUMN SYS_tbUser.PasswordUpdateDate    IS '密碼最後更新時間（配合 PasswordChangeFrequencyDays 判斷是否需強制改密碼）';
COMMENT ON COLUMN SYS_tbUser.update_dt             IS '更新時間';
COMMENT ON COLUMN SYS_tbUser.update_user           IS '更新人員';
COMMENT ON COLUMN SYS_tbUser.insert_dt             IS '新增時間';
COMMENT ON COLUMN SYS_tbUser.insert_user           IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tbuser_isactive       ON SYS_tbUser (IsActive);

-- ----------------------------------------------------------------------------
-- SYS_tbUserGroup（使用者群組對應表）
-- SYS_tbUser 與 SYS_tbGroup 的多對多關聯：一個帳號可屬多個權限群組。
-- 使用者有效權限為其所屬「所有啟用群組（SYS_tbGroup.Enabled = true）」權限的聯集，
-- 任一群組具備即視為具備，不設群組間優先順序或拒絕規則；各模組 TargetType = GROUP
-- 的授權皆以「使用者所屬任一啟用群組符合」判斷（應用層處理）。
-- 移出群組時直接刪除該列。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbUserGroup (
    User_No       varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    UserGroup_id  integer     NOT NULL REFERENCES SYS_tbGroup (Id),
    insert_dt     timestamp   NOT NULL DEFAULT now(),
    insert_user   varchar(20),
    CONSTRAINT pk_sys_tbusergroup PRIMARY KEY (User_No, UserGroup_id)
);

COMMENT ON TABLE  SYS_tbUserGroup              IS '使用者群組對應表；一個帳號可屬多個群組，權限取所屬啟用群組的聯集';
COMMENT ON COLUMN SYS_tbUserGroup.User_No      IS '帳號 (PK, FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN SYS_tbUserGroup.UserGroup_id IS '權限群組id (PK, FK: SYS_tbGroup.Id)';
COMMENT ON COLUMN SYS_tbUserGroup.insert_dt    IS '加入群組時間';
COMMENT ON COLUMN SYS_tbUserGroup.insert_user  IS '加入群組的操作人員';

-- 索引建議（database_schema.md「索引建議」）：PK 已涵蓋依帳號查詢群組
CREATE INDEX ix_sys_tbusergroup_usergroupid ON SYS_tbUserGroup (UserGroup_id);

-- ----------------------------------------------------------------------------
-- SYS_tbUserPosition（人員任職資料表）
-- 一筆代表「某人在某單位擔任某職級」；一人可有多筆有效任職以表達兼任部門／職級。
-- 期間以 daterange(StartDate, EndDate, '[]') 表示（NULL 視為無界），以下三項
-- 以 EXCLUDE 約束限制 Enabled = true 的任職期間不得重疊（需 btree_gist）：
--   1. 同一人、同一單位、同一職級不得重複任職
--   2. 同一人僅能有一筆主要任職（IsPrimary）
--   3. 同一單位僅能有一位主管（IsManager）
-- 正常卸任填 EndDate 並保留 Enabled = true 以留存歷史；誤建／作廢才設 Enabled = false。
-- 「每位在職人員至少有一筆主要任職」為跨列條件，由應用層（或人事同步程序）維護。
-- DataSource 區分資料來源：SYSTEM（系統內人工建立，預設）／SYNC（人事系統介接同步）；
-- 同步程序寫入時須明確指定 SYNC，且只異動 SYNC 的任職，不覆寫 SYSTEM 的任職。
-- 單位主管查詢：
--   SELECT User_No FROM SYS_tbUserPosition
--   WHERE Org_id = @Org AND IsManager AND Enabled
--     AND (StartDate IS NULL OR StartDate <= CURRENT_DATE)
--     AND (EndDate   IS NULL OR EndDate   >= CURRENT_DATE);
-- 本人即為主管或單位未設主管時，沿 SYS_tbOrg.ParentId 往上層尋找（應用層處理）。
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE SYS_tbUserPosition (
    Id           integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    User_No      varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    Org_id       integer     NOT NULL REFERENCES SYS_tbOrg (Id),
    Rank_id      integer     NOT NULL REFERENCES SYS_tcRank (Id),
    IsPrimary    boolean     NOT NULL DEFAULT false,
    IsManager    boolean     NOT NULL DEFAULT false,
    StartDate    date,
    EndDate      date,
    Ord          integer     NOT NULL DEFAULT 0,
    Enabled      boolean     NOT NULL DEFAULT true,
    DataSource   varchar(10) NOT NULL DEFAULT 'SYSTEM',
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT ck_sys_tbuserposition_datasource
        CHECK (DataSource IN ('SYSTEM', 'SYNC')),
    CONSTRAINT ck_sys_tbuserposition_date_range
        CHECK (StartDate IS NULL OR EndDate IS NULL OR EndDate >= StartDate),
    CONSTRAINT ex_sys_tbuserposition_duplicate EXCLUDE USING gist (
        User_No WITH =,
        Org_id  WITH =,
        Rank_id WITH =,
        daterange(StartDate, EndDate, '[]') WITH &&
    ) WHERE (Enabled),
    CONSTRAINT ex_sys_tbuserposition_primary EXCLUDE USING gist (
        User_No WITH =,
        daterange(StartDate, EndDate, '[]') WITH &&
    ) WHERE (IsPrimary AND Enabled),
    CONSTRAINT ex_sys_tbuserposition_manager EXCLUDE USING gist (
        Org_id WITH =,
        daterange(StartDate, EndDate, '[]') WITH &&
    ) WHERE (IsManager AND Enabled)
);

COMMENT ON TABLE  SYS_tbUserPosition             IS '人員任職資料表；一人可有多筆任職（兼任部門／職級），IsPrimary 標示主要任職，IsManager 標示單位主管';
COMMENT ON COLUMN SYS_tbUserPosition.Id           IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbUserPosition.User_No      IS '人員帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN SYS_tbUserPosition.Org_id       IS '任職單位id (FK: SYS_tbOrg.Id)';
COMMENT ON COLUMN SYS_tbUserPosition.Rank_id      IS '職級id (FK: SYS_tcRank.Id)';
COMMENT ON COLUMN SYS_tbUserPosition.IsPrimary    IS '是否為主要任職；同一人同期間僅能有一筆';
COMMENT ON COLUMN SYS_tbUserPosition.IsManager    IS '是否為該單位 (Org_id) 主管；同一單位同期間僅能有一位。主管請假等暫時無法簽核以 SYS_tbDelegate 處理，不變更本欄';
COMMENT ON COLUMN SYS_tbUserPosition.StartDate    IS '任職起日；NULL 表示不限';
COMMENT ON COLUMN SYS_tbUserPosition.EndDate      IS '任職迄日（含當日）；NULL 表示仍在任';
COMMENT ON COLUMN SYS_tbUserPosition.Ord          IS '排序（同一人多筆任職的顯示順序）';
COMMENT ON COLUMN SYS_tbUserPosition.Enabled      IS '是否有效；誤建或作廢時設為 false，正常卸任請填 EndDate';
COMMENT ON COLUMN SYS_tbUserPosition.DataSource   IS '資料來源：SYSTEM（系統內人工建立）／SYNC（人事系統介接同步）；同步程序只異動 SYNC 的任職';
COMMENT ON COLUMN SYS_tbUserPosition.update_dt    IS '更新時間';
COMMENT ON COLUMN SYS_tbUserPosition.update_user  IS '更新人員';
COMMENT ON COLUMN SYS_tbUserPosition.insert_dt    IS '新增時間';
COMMENT ON COLUMN SYS_tbUserPosition.insert_user  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：EXCLUDE 約束已自動建立 GiST 索引
-- （ex_sys_tbuserposition_manager 兼供查詢單位主管）
CREATE INDEX ix_sys_tbuserposition_userno  ON SYS_tbUserPosition (User_No);
CREATE INDEX ix_sys_tbuserposition_orgid   ON SYS_tbUserPosition (Org_id);
CREATE INDEX ix_sys_tbuserposition_rankid  ON SYS_tbUserPosition (Rank_id);

-- ----------------------------------------------------------------------------
-- SYS_tbDelegate（代理人設定表）
-- Delegator_User_No / Delegate_User_No 皆為一般強制 FK：代理雙方必為實際使用者，
-- 不像 SYS_ttLog/SYS_ttIssuedSerialNumber 有匿名或背景排程觸發的情況。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbDelegate (
    Id                  integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Delegator_User_No   varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    Delegate_User_No    varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    ModuleCode          varchar(10),
    StartDate           timestamp   NOT NULL,
    EndDate             timestamp   NOT NULL,
    Reason              varchar(100),
    Enabled             boolean     NOT NULL DEFAULT true,
    update_dt           timestamp,
    update_user         varchar(20),
    insert_dt           timestamp   NOT NULL DEFAULT now(),
    insert_user         varchar(20),
    CONSTRAINT ck_sys_tbdelegate_not_self CHECK (Delegate_User_No <> Delegator_User_No),
    CONSTRAINT ck_sys_tbdelegate_date_range CHECK (EndDate >= StartDate)
);

COMMENT ON TABLE  SYS_tbDelegate                     IS '代理人設定表';
COMMENT ON COLUMN SYS_tbDelegate.Id                   IS '流水號 (PK)';
COMMENT ON COLUMN SYS_tbDelegate.Delegator_User_No    IS '被代理人（委任人）帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN SYS_tbDelegate.Delegate_User_No     IS '代理人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN SYS_tbDelegate.ModuleCode           IS '代理範圍模組代碼；空值代表全模組皆代理，非空則只代理該模組（如 WF）。模組清單由程式碼定義，非資料庫 FK';
COMMENT ON COLUMN SYS_tbDelegate.StartDate            IS '代理生效時間';
COMMENT ON COLUMN SYS_tbDelegate.EndDate              IS '代理結束時間；提前結束代理時直接更新此欄位，不另設狀態機';
COMMENT ON COLUMN SYS_tbDelegate.Reason               IS '代理原因（如：請假、出差、其他）';
COMMENT ON COLUMN SYS_tbDelegate.Enabled              IS '是否啟用；管理者可隨時整組停用，不需連動修改日期';
COMMENT ON COLUMN SYS_tbDelegate.update_dt            IS '更新時間';
COMMENT ON COLUMN SYS_tbDelegate.update_user          IS '更新人員';
COMMENT ON COLUMN SYS_tbDelegate.insert_dt            IS '新增時間';
COMMENT ON COLUMN SYS_tbDelegate.insert_user          IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_tbdelegate_delegatoruserno ON SYS_tbDelegate (Delegator_User_No);
CREATE INDEX ix_sys_tbdelegate_delegateuserno  ON SYS_tbDelegate (Delegate_User_No);
CREATE INDEX ix_sys_tbdelegate_active_lookup   ON SYS_tbDelegate (Delegate_User_No, Enabled, StartDate, EndDate);

-- ============================================================================
-- 行事曆資料表（模組代碼 CAL）
-- 目前建立使用者自訂群組（主檔、成員）、行事曆主檔與使用者顯示設定；
-- 事件、與會者、分享權限等資料表待後續需求確認後補上。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- CAL_tbCustomGroup（使用者自訂群組主檔）
-- 使用者自行建立的群組；群組本身不是行事曆，底下可掛多本 CUSTOM 行事曆
-- （CAL_tbCalendar.CustomGroup_id），成員記錄於 CAL_tbCustomGroupMember 並由群組內
-- 各本行事曆共用。不使用 SYS_tbGroup，不屬於群組授權（不納入權限聯集）。
-- 擁有者固定為建立者；不實體刪除，以 Enabled=false 停用（群組內行事曆皆不顯示）。
-- 建在 CAL_tbCalendar 之前，避免 CustomGroup_id 的前向參照。
-- ----------------------------------------------------------------------------
CREATE TABLE CAL_tbCustomGroup (
    Id              integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Name            varchar(50)  NOT NULL,
    Description     varchar(200),
    Owner_User_No   varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Enabled         boolean      NOT NULL DEFAULT true,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20)
);

COMMENT ON TABLE  CAL_tbCustomGroup               IS '使用者自訂群組主檔；一個群組可有多本 CUSTOM 行事曆，成員共用，不屬於群組授權';
COMMENT ON COLUMN CAL_tbCustomGroup.Id            IS '流水號 (PK)';
COMMENT ON COLUMN CAL_tbCustomGroup.Name          IS '群組名稱';
COMMENT ON COLUMN CAL_tbCustomGroup.Description   IS '群組說明';
COMMENT ON COLUMN CAL_tbCustomGroup.Owner_User_No IS '群組擁有者（建立者）帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN CAL_tbCustomGroup.Enabled       IS '是否啟用；停用代替刪除，停用時群組內所有行事曆皆不顯示';
COMMENT ON COLUMN CAL_tbCustomGroup.update_dt     IS '更新時間';
COMMENT ON COLUMN CAL_tbCustomGroup.update_user   IS '更新人員';
COMMENT ON COLUMN CAL_tbCustomGroup.insert_dt     IS '新增時間';
COMMENT ON COLUMN CAL_tbCustomGroup.insert_user   IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_cal_tbcustomgroup_owner ON CAL_tbCustomGroup (Owner_User_No);

-- ----------------------------------------------------------------------------
-- CAL_tbCustomGroupMember（使用者自訂群組成員表）
-- 自訂群組的成員；Permission 套用於群組內所有 CUSTOM 行事曆。擁有者記錄於
-- CAL_tbCustomGroup.Owner_User_No，不另列於本表（「成員不得為擁有者」由應用層驗證）。
-- 移出成員時直接刪除該列，異動歷程由 SYS_ttLog 記錄；成員離職不刪除，查詢時以
-- SYS_tbUser.IsActive 過濾。
-- ----------------------------------------------------------------------------
CREATE TABLE CAL_tbCustomGroupMember (
    CustomGroup_id  integer      NOT NULL REFERENCES CAL_tbCustomGroup (Id),
    User_No         varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Permission      varchar(10)  NOT NULL DEFAULT 'READ',
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    CONSTRAINT pk_cal_tbcustomgroupmember PRIMARY KEY (CustomGroup_id, User_No),
    CONSTRAINT ck_cal_tbcustomgroupmember_permission CHECK (Permission IN ('READ', 'EDIT'))
);

COMMENT ON TABLE  CAL_tbCustomGroupMember                IS '使用者自訂群組成員表；成員權限套用於群組內所有 CUSTOM 行事曆，不屬於群組授權';
COMMENT ON COLUMN CAL_tbCustomGroupMember.CustomGroup_id IS '自訂群組 id (PK, FK: CAL_tbCustomGroup.Id)';
COMMENT ON COLUMN CAL_tbCustomGroupMember.User_No        IS '成員帳號 (PK, FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN CAL_tbCustomGroupMember.Permission     IS '成員對群組內行事曆的權限：READ（僅瀏覽）／EDIT（可新增、修改事件）';
COMMENT ON COLUMN CAL_tbCustomGroupMember.update_dt      IS '更新時間';
COMMENT ON COLUMN CAL_tbCustomGroupMember.update_user    IS '更新人員';
COMMENT ON COLUMN CAL_tbCustomGroupMember.insert_dt      IS '加入時間';
COMMENT ON COLUMN CAL_tbCustomGroupMember.insert_user    IS '加入成員的操作人員';

-- 索引建議（database_schema.md「索引建議」）：(CustomGroup_id, User_No) 已是 PK
CREATE INDEX ix_cal_tbcustomgroupmember_userno ON CAL_tbCustomGroupMember (User_No);

-- ----------------------------------------------------------------------------
-- CAL_tbCalendar（行事曆主檔）
-- CalendarType 決定且限制唯一可填的歸屬欄位（比照 DOC_ttDocumentPermission.TargetType）：
-- PERSONAL→User_No、CUSTOM→CustomGroup_id（使用者自訂群組）、ORG→Org_id、
-- GROUP→UserGroup_id（權限群組）、RESOURCE→Resource_id、PUBLIC→五者皆 NULL。
-- CUSTOM 為使用者自訂群組的行事曆，一個群組可有多本；擁有者與成員依所屬
-- CAL_tbCustomGroup／CAL_tbCustomGroupMember 判斷。
-- RESOURCE 行事曆顯示預約類資源的借用時段，每項資源最多一本；Resource_id 的 FK 待
-- RES_tbResource 建立後以 ALTER TABLE 補上（RES_tbResource 建立在本表之後）。
-- 行事曆不實體刪除，以 Enabled=false 停用。
-- ----------------------------------------------------------------------------
CREATE TABLE CAL_tbCalendar (
    Id              integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Name            varchar(50)  NOT NULL,
    Description     varchar(200),
    CalendarType    varchar(10)  NOT NULL,
    User_No         varchar(20)  REFERENCES SYS_tbUser (User_No),
    Org_id          integer      REFERENCES SYS_tbOrg (Id),
    UserGroup_id    integer      REFERENCES SYS_tbGroup (Id),
    CustomGroup_id  integer      REFERENCES CAL_tbCustomGroup (Id),
    Resource_id     integer,
    Color           varchar(7),
    IsDefault       boolean      NOT NULL DEFAULT false,
    Ord             integer      NOT NULL DEFAULT 0,
    Enabled         boolean      NOT NULL DEFAULT true,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    CONSTRAINT ck_cal_tbcalendar_owner
        CHECK (
            (CalendarType = 'PERSONAL' AND User_No IS NOT NULL AND CustomGroup_id IS NULL AND Org_id IS NULL AND UserGroup_id IS NULL AND Resource_id IS NULL)
            OR (CalendarType = 'CUSTOM' AND User_No IS NULL AND CustomGroup_id IS NOT NULL AND Org_id IS NULL AND UserGroup_id IS NULL AND Resource_id IS NULL)
            OR (CalendarType = 'ORG' AND User_No IS NULL AND CustomGroup_id IS NULL AND Org_id IS NOT NULL AND UserGroup_id IS NULL AND Resource_id IS NULL)
            OR (CalendarType = 'GROUP' AND User_No IS NULL AND CustomGroup_id IS NULL AND Org_id IS NULL AND UserGroup_id IS NOT NULL AND Resource_id IS NULL)
            OR (CalendarType = 'RESOURCE' AND User_No IS NULL AND CustomGroup_id IS NULL AND Org_id IS NULL AND UserGroup_id IS NULL AND Resource_id IS NOT NULL)
            OR (CalendarType = 'PUBLIC' AND User_No IS NULL AND CustomGroup_id IS NULL AND Org_id IS NULL AND UserGroup_id IS NULL AND Resource_id IS NULL)
        ),
    CONSTRAINT ck_cal_tbcalendar_default CHECK (IsDefault = false OR CalendarType = 'PERSONAL'),
    CONSTRAINT ck_cal_tbcalendar_color   CHECK (Color IS NULL OR Color ~ '^#[0-9A-Fa-f]{6}$')
);

COMMENT ON TABLE  CAL_tbCalendar              IS '行事曆主檔；依 CalendarType 區分個人／組織／權限群組／自訂群組／全公司／資源行事曆';
COMMENT ON COLUMN CAL_tbCalendar.Id           IS '流水號 (PK)';
COMMENT ON COLUMN CAL_tbCalendar.Name         IS '行事曆名稱';
COMMENT ON COLUMN CAL_tbCalendar.Description  IS '行事曆說明';
COMMENT ON COLUMN CAL_tbCalendar.CalendarType IS '行事曆類型：PERSONAL／ORG／GROUP（權限群組）／CUSTOM（使用者自訂群組）／PUBLIC／RESOURCE；決定唯一可填的歸屬欄位';
COMMENT ON COLUMN CAL_tbCalendar.User_No      IS 'CalendarType=PERSONAL 時的擁有者帳號 (FK: SYS_tbUser.User_No)；其他類型為 NULL';
COMMENT ON COLUMN CAL_tbCalendar.Org_id       IS 'CalendarType=ORG 時的所屬組織 id (FK: SYS_tbOrg.Id)';
COMMENT ON COLUMN CAL_tbCalendar.UserGroup_id IS 'CalendarType=GROUP 時的所屬權限群組 id (FK: SYS_tbGroup.Id)';
COMMENT ON COLUMN CAL_tbCalendar.CustomGroup_id IS 'CalendarType=CUSTOM 時的所屬使用者自訂群組 id (FK: CAL_tbCustomGroup.Id)；一個群組可有多本';
COMMENT ON COLUMN CAL_tbCalendar.Resource_id  IS 'CalendarType=RESOURCE 時對應的資源 id (FK: RES_tbResource.Id)；每項資源最多一本';
COMMENT ON COLUMN CAL_tbCalendar.Color        IS '預設顯示顏色，格式 #RRGGBB；使用者可於 CAL_tbCalendarUserSetting 自訂；皆為 NULL 時由前端依類型給預設色';
COMMENT ON COLUMN CAL_tbCalendar.IsDefault    IS '是否為該使用者的預設個人行事曆；僅 PERSONAL 可為 true，每位使用者最多一本';
COMMENT ON COLUMN CAL_tbCalendar.Ord          IS '預設排序；使用者可於 CAL_tbCalendarUserSetting 自訂';
COMMENT ON COLUMN CAL_tbCalendar.Enabled      IS '是否啟用；停用代替刪除';
COMMENT ON COLUMN CAL_tbCalendar.update_dt    IS '更新時間';
COMMENT ON COLUMN CAL_tbCalendar.update_user  IS '更新人員';
COMMENT ON COLUMN CAL_tbCalendar.insert_dt    IS '新增時間';
COMMENT ON COLUMN CAL_tbCalendar.insert_user  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_cal_tbcalendar_userno      ON CAL_tbCalendar (User_No);
CREATE INDEX ix_cal_tbcalendar_orgid       ON CAL_tbCalendar (Org_id);
CREATE INDEX ix_cal_tbcalendar_usergroupid ON CAL_tbCalendar (UserGroup_id);
CREATE INDEX ix_cal_tbcalendar_customgroupid ON CAL_tbCalendar (CustomGroup_id);
CREATE UNIQUE INDEX ux_cal_tbcalendar_default_personal
    ON CAL_tbCalendar (User_No)
    WHERE IsDefault;
CREATE UNIQUE INDEX ux_cal_tbcalendar_resource
    ON CAL_tbCalendar (Resource_id)
    WHERE CalendarType = 'RESOURCE';

-- ----------------------------------------------------------------------------
-- CAL_tbCalendarUserSetting（使用者行事曆顯示設定表）
-- 使用者對各本行事曆的個人顯示設定（是否顯示、顏色、排序），只影響自己的畫面，
-- 不代表存取權。以「每本行事曆」為單位：PERSONAL／PUBLIC 一對一，GROUP／CUSTOM／
-- ORG／RESOURCE 一位使用者可見多本。沒有設定列時視為顯示、沿用 CAL_tbCalendar 的
-- Color 與 Ord；設定列於使用者變更時才 upsert。「使用者須有權讀取該行事曆」由應用層
-- 驗證；失去存取權時設定列保留，查詢時依存取規則過濾。
-- ----------------------------------------------------------------------------
CREATE TABLE CAL_tbCalendarUserSetting (
    User_No         varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Calendar_id     integer      NOT NULL REFERENCES CAL_tbCalendar (Id),
    IsVisible       boolean      NOT NULL DEFAULT true,
    Color           varchar(7),
    Ord             integer,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    CONSTRAINT pk_cal_tbcalendarusersetting PRIMARY KEY (User_No, Calendar_id),
    CONSTRAINT ck_cal_tbcalendarusersetting_color CHECK (Color IS NULL OR Color ~ '^#[0-9A-Fa-f]{6}$')
);

COMMENT ON TABLE  CAL_tbCalendarUserSetting             IS '使用者行事曆顯示設定表；每位使用者對每本行事曆的是否顯示、顏色、排序，不代表存取權';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.User_No     IS '使用者帳號 (PK, FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.Calendar_id IS '行事曆 id (PK, FK: CAL_tbCalendar.Id)';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.IsVisible   IS '是否顯示在該使用者的行事曆畫面';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.Color       IS '使用者自訂顏色，格式 #RRGGBB；NULL 時沿用 CAL_tbCalendar.Color';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.Ord         IS '使用者自訂排序；NULL 時沿用 CAL_tbCalendar.Ord';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.update_dt   IS '更新時間';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.update_user IS '更新人員';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.insert_dt   IS '新增時間';
COMMENT ON COLUMN CAL_tbCalendarUserSetting.insert_user IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：(User_No, Calendar_id) 已是 PK，不另建索引

-- ============================================================================
-- 資源管理資料表（模組代碼 RES）
-- 資源主檔、暫停借用時段、借用申請（預約／領用）、領用明細與審核紀錄（辦公用品庫存由客戶系統管理）。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RES_tbResource（資源主檔）
-- UsageMode 區分 BOOKING（時段預約：會議室、場地、公務車、設備）與
-- REQUISITION（領用：辦公用品）。ResourceType 清單由程式碼定義，不建代碼表；
-- ResourceType 與 UsageMode 的對應由應用層驗證。
-- 預設辦理流程：申請人部門主管審核 → 總務辦理；為本模組獨立流程，不走電子簽核，
-- 審核人與承辦人記錄於 RES_ttResourceRequest／RES_ttResourceRequestReview，不存於主檔。
-- SUPPLY（辦公用品）不主動建檔：品項以介接客戶 API 為主，使用者申請時若本表尚無
-- 該客戶料號才新增一筆供關聯；庫存以客戶系統為準，本系統不保存。
-- 資源不實體刪除，以 Enabled=false 停用。
-- ----------------------------------------------------------------------------
CREATE TABLE RES_tbResource (
    Id               integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    ResourceCode     varchar(30)  NOT NULL,
    Name             varchar(100) NOT NULL,
    ResourceType     varchar(20)  NOT NULL,
    UsageMode        varchar(15)  NOT NULL,
    Description      varchar(500),
    Location         varchar(100),
    Capacity         integer,
    Unit             varchar(10),
    Ord              integer      NOT NULL DEFAULT 0,
    Enabled          boolean      NOT NULL DEFAULT true,
    update_dt        timestamp,
    update_user      varchar(20),
    insert_dt        timestamp    NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    CONSTRAINT uq_res_tbresource_type_code UNIQUE (ResourceType, ResourceCode),
    CONSTRAINT uq_res_tbresource_id_type_usagemode UNIQUE (Id, ResourceType, UsageMode), -- 供 RES_ttResourceRequest／RES_ttResourceRequestItem 複合 FK
    CONSTRAINT ck_res_tbresource_usagemode CHECK (UsageMode IN ('BOOKING', 'REQUISITION')),
    CONSTRAINT ck_res_tbresource_capacity  CHECK (Capacity IS NULL OR Capacity > 0),
    CONSTRAINT ck_res_tbresource_unit      CHECK (UsageMode <> 'REQUISITION' OR Unit IS NOT NULL)
);

COMMENT ON TABLE  RES_tbResource               IS '資源主檔；會議室、場地、公務車、設備（預約）與辦公用品（領用，依客戶 API 於申請時建檔）';
COMMENT ON COLUMN RES_tbResource.Id            IS '流水號 (PK)';
COMMENT ON COLUMN RES_tbResource.ResourceCode  IS '資源編號（會議室代碼、財產編號、車牌號碼；SUPPLY 為客戶系統料號）；與 ResourceType 組成 UNIQUE';
COMMENT ON COLUMN RES_tbResource.Name          IS '資源名稱';
COMMENT ON COLUMN RES_tbResource.ResourceType  IS '資源類別：ROOM／VENUE／VEHICLE／EQUIPMENT／SUPPLY；清單由程式碼定義，非資料庫 FK';
COMMENT ON COLUMN RES_tbResource.UsageMode     IS '使用方式：BOOKING（時段預約）／REQUISITION（領用）';
COMMENT ON COLUMN RES_tbResource.Description   IS '資源說明';
COMMENT ON COLUMN RES_tbResource.Location      IS '所在位置';
COMMENT ON COLUMN RES_tbResource.Capacity      IS '容納人數或座位數；有值時須大於 0';
COMMENT ON COLUMN RES_tbResource.Unit          IS '計量單位；UsageMode=REQUISITION 時必填';
COMMENT ON COLUMN RES_tbResource.Ord           IS '排序';
COMMENT ON COLUMN RES_tbResource.Enabled       IS '是否啟用；停用代替刪除';
COMMENT ON COLUMN RES_tbResource.update_dt     IS '更新時間';
COMMENT ON COLUMN RES_tbResource.update_user   IS '更新人員';
COMMENT ON COLUMN RES_tbResource.insert_dt     IS '新增時間';
COMMENT ON COLUMN RES_tbResource.insert_user   IS '新增人員；SUPPLY 品項為首次申請該品項的申請人';

-- 索引建議（database_schema.md「索引建議」）：(ResourceType, ResourceCode) 已是 UNIQUE
CREATE INDEX ix_res_tbresource_type_enabled ON RES_tbResource (ResourceType, Enabled);

-- 補上 CAL_tbCalendar.Resource_id 對 RES_tbResource 的 FK（CAL_tbCalendar 建立在前，
-- 待本表建立後才能補上）：
ALTER TABLE CAL_tbCalendar
    ADD CONSTRAINT fk_cal_tbcalendar_resourceid
    FOREIGN KEY (Resource_id) REFERENCES RES_tbResource (Id);

-- ----------------------------------------------------------------------------
-- RES_tbResourceUnavailable（資源暫停借用時段表）
-- 預約類資源暫時不可借用的期間（保養、維修、驗車、內部保留等），同步顯示於
-- 資源行事曆並鎖定時段。長期／永久不可用請改將 RES_tbResource.Enabled 設為 false。
-- 「須為 BOOKING 類資源」「不得與既有預約重疊」為跨表條件，由應用層驗證；
-- 同一資源的多筆暫停設定允許重疊。取消時設 Enabled=false，紀錄保留。
-- ----------------------------------------------------------------------------
CREATE TABLE RES_tbResourceUnavailable (
    Id           integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Resource_id  integer      NOT NULL REFERENCES RES_tbResource (Id),
    ReasonType   varchar(20)  NOT NULL,
    Reason       varchar(200),
    StartTime    timestamp    NOT NULL,
    EndTime      timestamp    NOT NULL,
    Enabled      boolean      NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT ck_res_tbresourceunavailable_time_range CHECK (EndTime > StartTime)
);

COMMENT ON TABLE  RES_tbResourceUnavailable             IS '資源暫停借用時段表；保養、維修等期間顯示於資源行事曆並鎖定時段';
COMMENT ON COLUMN RES_tbResourceUnavailable.Id          IS '流水號 (PK)';
COMMENT ON COLUMN RES_tbResourceUnavailable.Resource_id IS '資源 id (FK: RES_tbResource.Id)；限 BOOKING 類資源';
COMMENT ON COLUMN RES_tbResourceUnavailable.ReasonType  IS '原因類別：MAINTENANCE／REPAIR／INSPECTION／RESERVED／OTHER；清單由程式碼定義';
COMMENT ON COLUMN RES_tbResourceUnavailable.Reason      IS '原因說明；顯示於資源行事曆';
COMMENT ON COLUMN RES_tbResourceUnavailable.StartTime   IS '暫停借用開始時間';
COMMENT ON COLUMN RES_tbResourceUnavailable.EndTime     IS '暫停借用結束時間；提前結束或延長時直接更新';
COMMENT ON COLUMN RES_tbResourceUnavailable.Enabled     IS '是否有效；取消時設為 false，立即釋放時段';
COMMENT ON COLUMN RES_tbResourceUnavailable.update_dt   IS '更新時間';
COMMENT ON COLUMN RES_tbResourceUnavailable.update_user IS '更新人員';
COMMENT ON COLUMN RES_tbResourceUnavailable.insert_dt   IS '新增時間';
COMMENT ON COLUMN RES_tbResourceUnavailable.insert_user IS '新增人員（總務）';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_res_tbresourceunavailable_resource_time
    ON RES_tbResourceUnavailable (Resource_id, StartTime, EndTime);

-- ----------------------------------------------------------------------------
-- RES_ttResourceRequest（資源借用申請表）
-- 預約（BOOKING）與領用（REQUISITION）共用的申請單，送出時才建立。
--   - BOOKING：一張單一項資源，資源與時段記在本表。
--   - REQUISITION：一張單多個品項，品項記在 RES_ttResourceRequestItem，本表資源／時段為 NULL。
-- 審核流程：申請人部門主管審核 → 總務辦理（同意預約／完成發放）；為本模組獨立
-- 流程，不走電子簽核（不使用 WF_* 資料表）。每次狀態異動同交易寫入
-- RES_ttResourceRequestReview。
-- 一張單僅限一種資源類別（ResourceType）：
-- (Resource_id, ResourceType, UsageMode) 複合 FK 確保預約的資源屬本單類別且為 BOOKING 類；
-- UNIQUE (Id, ResourceType, UsageMode) 供領用明細以複合 FK 確保只掛在同類別的領用單。
-- BOOKING 的「審核中＋已核准」時段以 EXCLUDE 約束防止重疊（需 btree_gist）；
-- 與 RES_tbResourceUnavailable 的衝突為跨表條件，由應用層鎖定資源列後檢查。
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS btree_gist;  -- 已於人事組織段落建立，保留以利單獨執行本段

CREATE TABLE RES_ttResourceRequest (
    Id                 integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    ResourceType       varchar(20)  NOT NULL,
    UsageMode          varchar(15)  NOT NULL,
    Resource_id        integer,
    ResourceName       varchar(100),
    Applicant_User_No  varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Applicant_Org_id   integer      NOT NULL REFERENCES SYS_tbOrg (Id),
    Reviewer_User_No   varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Purpose            varchar(200) NOT NULL,
    StartTime          timestamp,
    EndTime            timestamp,
    Headcount          integer,
    Status             varchar(15)  NOT NULL DEFAULT 'MGR_REVIEW',
    Remark             varchar(500),
    update_dt          timestamp,
    update_user        varchar(20),
    insert_dt          timestamp    NOT NULL DEFAULT now(),
    insert_user        varchar(20),
    CONSTRAINT uq_res_ttresourcerequest_id_type_usagemode UNIQUE (Id, ResourceType, UsageMode), -- 供 RES_ttResourceRequestItem 複合 FK
    CONSTRAINT fk_res_ttresourcerequest_resource
        FOREIGN KEY (Resource_id, ResourceType, UsageMode) REFERENCES RES_tbResource (Id, ResourceType, UsageMode),
    CONSTRAINT ck_res_ttresourcerequest_usagemode CHECK (UsageMode IN ('BOOKING', 'REQUISITION')),
    CONSTRAINT ck_res_ttresourcerequest_status CHECK (
        Status IN ('MGR_REVIEW', 'GA_PROCESS', 'APPROVED', 'ISSUED', 'REJECTED', 'CANCELLED')),
    CONSTRAINT ck_res_ttresourcerequest_booking CHECK (
        UsageMode <> 'BOOKING'
        OR (Resource_id IS NOT NULL AND ResourceName IS NOT NULL
            AND StartTime IS NOT NULL AND EndTime IS NOT NULL AND EndTime > StartTime)),
    CONSTRAINT ck_res_ttresourcerequest_requisition CHECK (
        UsageMode <> 'REQUISITION'
        OR (Resource_id IS NULL AND ResourceName IS NULL
            AND StartTime IS NULL AND EndTime IS NULL AND Headcount IS NULL)),
    CONSTRAINT ck_res_ttresourcerequest_headcount CHECK (Headcount IS NULL OR Headcount > 0),
    CONSTRAINT ck_res_ttresourcerequest_final_status CHECK (
        (Status <> 'APPROVED' OR UsageMode = 'BOOKING')
        AND (Status <> 'ISSUED' OR UsageMode = 'REQUISITION')),
    CONSTRAINT ex_res_ttresourcerequest_booking_overlap EXCLUDE USING gist (
        Resource_id WITH =,
        tsrange(StartTime, EndTime, '[)') WITH &&
    ) WHERE (UsageMode = 'BOOKING' AND Status IN ('MGR_REVIEW', 'GA_PROCESS', 'APPROVED'))
);

COMMENT ON TABLE  RES_ttResourceRequest                   IS '資源借用申請表；預約（單一資源）與領用（多品項，見明細表）共用，流程為申請人部門主管審核→總務辦理（不走電子簽核）';
COMMENT ON COLUMN RES_ttResourceRequest.Id                IS '流水號 (PK)；申請單號';
COMMENT ON COLUMN RES_ttResourceRequest.ResourceType      IS '申請的資源類別（同 RES_tbResource.ResourceType）；一張單僅限一種類別';
COMMENT ON COLUMN RES_ttResourceRequest.UsageMode         IS '使用方式：BOOKING／REQUISITION';
COMMENT ON COLUMN RES_ttResourceRequest.Resource_id       IS '預約的資源 id；與 ResourceType、UsageMode 組成複合 FK；BOOKING 必填，REQUISITION 為 NULL';
COMMENT ON COLUMN RES_ttResourceRequest.ResourceName      IS '預約資源名稱快照；BOOKING 必填，REQUISITION 為 NULL';
COMMENT ON COLUMN RES_ttResourceRequest.Applicant_User_No IS '申請人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN RES_ttResourceRequest.Applicant_Org_id  IS '申請當下申請人所屬組織 id 快照 (FK: SYS_tbOrg.Id)';
COMMENT ON COLUMN RES_ttResourceRequest.Reviewer_User_No  IS '指派的審核主管帳號 (FK: SYS_tbUser.User_No)；送出時依申請人組織主管帶入並固定';
COMMENT ON COLUMN RES_ttResourceRequest.Purpose           IS '申請事由／用途';
COMMENT ON COLUMN RES_ttResourceRequest.StartTime         IS '預約開始時間；BOOKING 必填，REQUISITION 為 NULL';
COMMENT ON COLUMN RES_ttResourceRequest.EndTime           IS '預約結束時間；BOOKING 必填且 > StartTime，REQUISITION 為 NULL';
COMMENT ON COLUMN RES_ttResourceRequest.Headcount         IS '使用人數；有值時須 > 0，僅 BOOKING 可填';
COMMENT ON COLUMN RES_ttResourceRequest.Status            IS '狀態：MGR_REVIEW／GA_PROCESS／APPROVED（限 BOOKING）／ISSUED（限 REQUISITION）／REJECTED／CANCELLED';
COMMENT ON COLUMN RES_ttResourceRequest.Remark            IS '申請備註';
COMMENT ON COLUMN RES_ttResourceRequest.update_dt         IS '更新時間（最後一次狀態異動）';
COMMENT ON COLUMN RES_ttResourceRequest.update_user       IS '更新人員';
COMMENT ON COLUMN RES_ttResourceRequest.insert_dt         IS '新增時間（即送出時間）';
COMMENT ON COLUMN RES_ttResourceRequest.insert_user       IS '新增人員（申請人）';

-- 索引建議（database_schema.md「索引建議」）：EXCLUDE 約束已建立 GiST 索引
CREATE INDEX ix_res_ttresourcerequest_applicant ON RES_ttResourceRequest (Applicant_User_No, insert_dt);
CREATE INDEX ix_res_ttresourcerequest_reviewer  ON RES_ttResourceRequest (Reviewer_User_No, Status);
CREATE INDEX ix_res_ttresourcerequest_status    ON RES_ttResourceRequest (Status, UsageMode);

-- ----------------------------------------------------------------------------
-- RES_ttResourceRequestItem（資源領用明細表）
-- 一張領用單可申請多個品項；送出時與申請表同交易建立，送出後品項與數量不可修改。
-- UsageMode 固定 REQUISITION，兩組複合 FK 保證「只掛在領用單」「品項為領用類資源」
-- 「品項類別（ResourceType）與領用單相同」。
-- 總務 COMPLETE 時填 IssuedQuantity（0～Quantity）；申請為 ISSUED 時全部明細
-- 須已填實發數量，屬跨表條件，由應用層驗證。
-- ----------------------------------------------------------------------------
CREATE TABLE RES_ttResourceRequestItem (
    Id              integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Request_id      integer      NOT NULL,
    ResourceType    varchar(20)  NOT NULL,
    UsageMode       varchar(15)  NOT NULL DEFAULT 'REQUISITION',
    Resource_id     integer      NOT NULL,
    ResourceName    varchar(100) NOT NULL,
    Unit            varchar(10)  NOT NULL,
    Quantity        integer      NOT NULL,
    IssuedQuantity  integer,
    Ord             integer      NOT NULL DEFAULT 0,
    CONSTRAINT fk_res_ttresourcerequestitem_request
        FOREIGN KEY (Request_id, ResourceType, UsageMode) REFERENCES RES_ttResourceRequest (Id, ResourceType, UsageMode),
    CONSTRAINT fk_res_ttresourcerequestitem_resource
        FOREIGN KEY (Resource_id, ResourceType, UsageMode) REFERENCES RES_tbResource (Id, ResourceType, UsageMode),
    CONSTRAINT uq_res_ttresourcerequestitem_request_resource UNIQUE (Request_id, Resource_id),
    CONSTRAINT ck_res_ttresourcerequestitem_usagemode CHECK (UsageMode = 'REQUISITION'),
    CONSTRAINT ck_res_ttresourcerequestitem_quantity CHECK (Quantity > 0),
    CONSTRAINT ck_res_ttresourcerequestitem_issued CHECK (
        IssuedQuantity IS NULL OR (IssuedQuantity >= 0 AND IssuedQuantity <= Quantity))
);

COMMENT ON TABLE  RES_ttResourceRequestItem                IS '資源領用明細表；一張領用單多個品項';
COMMENT ON COLUMN RES_ttResourceRequestItem.Id             IS '流水號 (PK)';
COMMENT ON COLUMN RES_ttResourceRequestItem.Request_id     IS '領用單 id；與 ResourceType、UsageMode 組成複合 FK 參照 RES_ttResourceRequest.(Id, ResourceType, UsageMode)';
COMMENT ON COLUMN RES_ttResourceRequestItem.ResourceType   IS '資源類別；須與所屬領用單相同';
COMMENT ON COLUMN RES_ttResourceRequestItem.UsageMode      IS '固定 REQUISITION；供兩組複合 FK 使用';
COMMENT ON COLUMN RES_ttResourceRequestItem.Resource_id    IS '品項 id；與 ResourceType、UsageMode 組成複合 FK 參照 RES_tbResource.(Id, ResourceType, UsageMode)；同一張單不可重複';
COMMENT ON COLUMN RES_ttResourceRequestItem.ResourceName   IS '申請當下的品名快照';
COMMENT ON COLUMN RES_ttResourceRequestItem.Unit           IS '申請當下的計量單位快照';
COMMENT ON COLUMN RES_ttResourceRequestItem.Quantity       IS '申請數量；> 0';
COMMENT ON COLUMN RES_ttResourceRequestItem.IssuedQuantity IS '實發數量；總務完成發放時填寫，0～Quantity；NULL 表示尚未發放';
COMMENT ON COLUMN RES_ttResourceRequestItem.Ord            IS '單內顯示排序';

-- 索引建議（database_schema.md「索引建議」）：(Request_id, Resource_id) 已是 UNIQUE
CREATE INDEX ix_res_ttresourcerequestitem_resource ON RES_ttResourceRequestItem (Resource_id);

-- ----------------------------------------------------------------------------
-- RES_ttResourceRequestReview（資源借用審核紀錄表）
-- 每次狀態異動一筆（送出／主管同意或不同意／總務同意、完成發放或不同意／取消）；
-- append-only。Action、Stage、FromStatus、ToStatus 的合法組合以 CHECK 限制；
-- FromStatus 須等於申請當時狀態、COMPLETE 的 ToStatus 須符合 UsageMode、
-- 執行人資格（審核主管或其代理人、總務承辦）等跨表條件由應用層驗證。
-- ----------------------------------------------------------------------------
CREATE TABLE RES_ttResourceRequestReview (
    Id                  bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Request_id          integer      NOT NULL REFERENCES RES_ttResourceRequest (Id),
    Stage               varchar(10)  NOT NULL,
    Action              varchar(10)  NOT NULL,
    FromStatus          varchar(15),
    ToStatus            varchar(15)  NOT NULL,
    Actor_User_No       varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    OnBehalfOf_User_No  varchar(20)  REFERENCES SYS_tbUser (User_No),
    Comment             varchar(500),
    Action_dt           timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT ck_res_ttresourcerequestreview_transition CHECK (
           (Action = 'SUBMIT'   AND Stage = 'APPLICANT' AND FromStatus IS NULL         AND ToStatus = 'MGR_REVIEW')
        OR (Action = 'APPROVE'  AND Stage = 'MANAGER'   AND FromStatus = 'MGR_REVIEW'  AND ToStatus = 'GA_PROCESS')
        OR (Action = 'REJECT'   AND Stage = 'MANAGER'   AND FromStatus = 'MGR_REVIEW'  AND ToStatus = 'REJECTED')
        OR (Action = 'REJECT'   AND Stage = 'GA'        AND FromStatus = 'GA_PROCESS'  AND ToStatus = 'REJECTED')
        OR (Action = 'COMPLETE' AND Stage = 'GA'        AND FromStatus = 'GA_PROCESS'  AND ToStatus IN ('APPROVED', 'ISSUED'))
        OR (Action = 'CANCEL'   AND Stage IN ('APPLICANT', 'GA')
                                AND FromStatus IN ('MGR_REVIEW', 'GA_PROCESS', 'APPROVED') AND ToStatus = 'CANCELLED')),
    CONSTRAINT ck_res_ttresourcerequestreview_reject_comment CHECK (Action <> 'REJECT' OR Comment IS NOT NULL),
    CONSTRAINT ck_res_ttresourcerequestreview_onbehalf CHECK (
        OnBehalfOf_User_No IS NULL OR OnBehalfOf_User_No <> Actor_User_No)
);

COMMENT ON TABLE  RES_ttResourceRequestReview                    IS '資源借用審核紀錄表；每次狀態異動一筆，append-only';
COMMENT ON COLUMN RES_ttResourceRequestReview.Id                 IS '流水號 (PK)';
COMMENT ON COLUMN RES_ttResourceRequestReview.Request_id         IS '申請 id (FK: RES_ttResourceRequest.Id)';
COMMENT ON COLUMN RES_ttResourceRequestReview.Stage              IS '執行階段：APPLICANT／MANAGER／GA';
COMMENT ON COLUMN RES_ttResourceRequestReview.Action             IS '動作：SUBMIT／APPROVE／REJECT／COMPLETE（總務同意預約或完成發放）／CANCEL';
COMMENT ON COLUMN RES_ttResourceRequestReview.FromStatus         IS '動作前狀態；SUBMIT 為 NULL';
COMMENT ON COLUMN RES_ttResourceRequestReview.ToStatus           IS '動作後狀態';
COMMENT ON COLUMN RES_ttResourceRequestReview.Actor_User_No      IS '實際執行人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN RES_ttResourceRequestReview.OnBehalfOf_User_No IS '代理審核時的原應審核人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN RES_ttResourceRequestReview.Comment            IS '審核／辦理意見；REJECT 必填';
COMMENT ON COLUMN RES_ttResourceRequestReview.Action_dt          IS '執行時間';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_res_ttresourcerequestreview_request ON RES_ttResourceRequestReview (Request_id, Action_dt);
CREATE INDEX ix_res_ttresourcerequestreview_actor   ON RES_ttResourceRequestReview (Actor_User_No, Action_dt);

-- ============================================================================
-- 自訂首頁資料表
-- 三層架構：版塊清單（Block）→ 使用者版型（Layout）→ 版型版塊對應（LayoutBlock）
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SYS_tbCustomHomepageBlock（自訂首頁功能版塊清單）
-- 系統提供的功能版塊定義表，列出所有可在首頁中顯示的功能模組。
-- 版塊由系統定義，不直接由使用者建立；使用者透過 SYS_tbCustomHomepageLayoutBlock
-- 選擇要顯示的版塊及其所在欄位與排序。
-- 本表設計強調簡化：BlockCode 直接作為自然主鍵，對應 Vue 組件（約定：components/homepage/{BlockCode}.vue），
-- 無須冗餘地存儲組件路徑或序號；前端應按 BlockCode 動態載入組件。
-- BlockCode 是系統定義的業務標識，不可修改，適合作為主鍵。
-- DefaultWidth/DefaultHeight 提供版塊的建議尺寸；實際寬度由版塊所在位置決定：頂部滿版區為 12，下方欄位為該欄寬度
-- （SYS_tbCustomHomepageLayout.LayoutStructure.columnWidths）決定，高度由版塊內容決定，目前不提供使用者覆寫。
-- RequiredPermission 為可選的權限檢查；若非 NULL，應用層應在前端組件掛載時驗證使用者權限，
-- 拒絕無權限的版塊顯示。
-- 須先於 SYS_tbCustomHomepageLayoutBlock 建立（後者以 FK 參照本表）。
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbCustomHomepageBlock (
    BlockCode           varchar(50) PRIMARY KEY,
    BlockName           varchar(100) NOT NULL,
    Description         varchar(500),
    RequiredPermission  varchar(100),
    DefaultWidth        integer     NOT NULL DEFAULT 12,
    DefaultHeight       integer     NOT NULL DEFAULT 400,
    Enabled             boolean     NOT NULL DEFAULT true,
    Ord                 integer     NOT NULL DEFAULT 0,
    insert_dt           timestamp   NOT NULL DEFAULT now(),
    update_dt           timestamp
);

COMMENT ON TABLE  SYS_tbCustomHomepageBlock                     IS '自訂首頁功能版塊清單；系統級定義，使用者透過 SYS_tbCustomHomepageLayoutBlock 選擇要顯示的版塊及其所在欄位與排序';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.BlockCode            IS '版塊代碼 (PK)；對應 Vue 組件檔案，如 todo-list、notification-center；前端動態載入 components/homepage/{BlockCode}.vue';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.BlockName            IS '版塊名稱；如「待辦事項」、「訊息中心」、「待簽流程」、「最近文件」';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.Description          IS '版塊說明';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.RequiredPermission   IS '存取所需權限代碼，NULL 表示所有使用者可見；詳見後端權限定義';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.DefaultWidth         IS '預設寬度（12 欄柵欄系統；範圍 1-12），預設 12 欄滿寬';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.DefaultHeight        IS '預設高度（像素）';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.Enabled              IS '是否啟用';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.Ord                  IS '預設排序（系統內建版塊在未自訂時的預設排序順序）';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.insert_dt            IS '建立時間';
COMMENT ON COLUMN SYS_tbCustomHomepageBlock.update_dt            IS '更新時間';

-- 索引建議
CREATE INDEX ix_sys_tbcustomhomepageblock_enabled ON SYS_tbCustomHomepageBlock (Enabled);
CREATE INDEX ix_sys_tbcustomhomepageblock_ord     ON SYS_tbCustomHomepageBlock (Ord);

-- ----------------------------------------------------------------------------
-- SYS_tbCustomHomepageLayout（自訂首頁版型主檔 - 使用者自訂版型）
-- 每個使用者擁有自己的版型配置集合，系統內建版型由 User_No = 'SYSTEM' 的記錄代表。
-- 新使用者登入時若無自訂版型配置則使用 SYSTEM 的預設版型。
-- 所有版型的最上方固定有一個寬 12 的頂部滿版區（LayoutBlock.ColumnIndex = 0），
-- 不列入 columnCount／columnWidths；LayoutCode 只決定頂部滿版區下方的欄位分割。
-- LayoutStructure 為 JSONB 物件，包含：
--   - columnCount: 頂部滿版區下方的欄位數（如 2 或 3）
--   - columnWidths: 各欄寬度陣列（12 欄柵欄系統，總和為 12；如 [3,6,3]），不含頂部滿版區
--   - columnLabels: 欄位標籤陣列（如 ["左欄","中欄","右欄"]，用於管理介面展示）
--   - description: 版型描述（如「三欄布局：小欄（3）-大欄（6）-小欄（3）」）
-- LayoutCode 是每個使用者內版型的業務標識，與 User_No 組成複合主鍵。
-- Enabled 控制該版型是否可用；若停用舊版型，不影響已選用該版型的使用者配置。
-- Ord 決定版型在管理介面選單中的排序順序。

-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbCustomHomepageLayout (
    User_No         varchar(20) NOT NULL,
    LayoutCode      varchar(20) NOT NULL,
    LayoutName      varchar(100) NOT NULL,
    LayoutStructure jsonb       NOT NULL,
    Enabled         boolean     NOT NULL DEFAULT true,
    Ord             integer     NOT NULL DEFAULT 0,
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (User_No, LayoutCode),
    FOREIGN KEY (User_No) REFERENCES SYS_tbUser (User_No)
);

COMMENT ON TABLE  SYS_tbCustomHomepageLayout                    IS '自訂首頁版型主檔，每個使用者擁有自己的版型配置；User_No=SYSTEM 時為系統預設版型';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.User_No            IS '使用者帳號或 SYSTEM（系統預設版型）';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.LayoutCode         IS '版型代碼；使用者內唯一，表示頂部滿版區下方的欄位分割，系統內建版型如 363、237、84、48';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.LayoutName         IS '版型名稱；如「三欄（小-大-小）」、「二欄（大-小）」等';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.LayoutStructure    IS '版型結構定義 (JSONB)；包含 columnCount、columnWidths、columnLabels、description';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.Enabled            IS '是否啟用；若停用，不影響已選用該版型的使用者配置';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.Ord                IS '排序序號；決定版型在管理介面選單中的顯示順序';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.insert_dt          IS '建立時間';
COMMENT ON COLUMN SYS_tbCustomHomepageLayout.update_dt          IS '更新時間';

-- 索引建議
CREATE INDEX ix_sys_tbcustomhomepagelay_enabled ON SYS_tbCustomHomepageLayout (Enabled);
CREATE INDEX ix_sys_tbcustomhomepagelay_ord     ON SYS_tbCustomHomepageLayout (Ord);
CREATE INDEX ix_sys_tbcustomhomepagelay_userno  ON SYS_tbCustomHomepageLayout (User_No);

-- 初始化數據示例
-- INSERT INTO SYS_tbCustomHomepageLayout (User_No, LayoutCode, LayoutName, LayoutStructure, Enabled, Ord) VALUES
--   ('SYSTEM', '363', '三欄（小-大-小）', '{"columnCount":3,"columnWidths":[3,6,3],"columnLabels":["左欄","中欄","右欄"],"description":"三欄布局：小欄（3）-大欄（6）-小欄（3）"}', true, 1),
--   ('SYSTEM', '237', '三欄（小-小-大）', '{"columnCount":3,"columnWidths":[2,3,7],"columnLabels":["左欄","中欄","右欄"],"description":"三欄布局：小欄（2）-小欄（3）-大欄（7）"}', true, 2),
--   ('SYSTEM', '84', '二欄（大-小）', '{"columnCount":2,"columnWidths":[8,4],"columnLabels":["左欄","右欄"],"description":"二欄布局：大欄（8）-小欄（4）"}', true, 3),
--   ('SYSTEM', '48', '二欄（小-大）', '{"columnCount":2,"columnWidths":[4,8],"columnLabels":["左欄","右欄"],"description":"二欄布局：小欄（4）-大欄（8）"}', true, 4);

-- ============================================================================
-- SYS_tbCustomHomepageLayoutBlock（使用者版型版塊對應表）
-- 定義某個使用者的版型內各版塊的位置和排序。
-- 建立用戶版型與版塊之間的 N:M 對應關係：
--   - 一個使用者的版型可包含多個版塊（排列於不同欄位）
--   - 一個版塊在同一版型內只分配一次（版塊互不重複，避免顯示多次）
-- 每筆記錄代表「某使用者的某版型的某欄位位置上要顯示哪些版塊及其排序」。
--
-- 複合主鍵 (User_No, LayoutCode, BlockCode)：
--   - User_No + LayoutCode 決定使用者的版型
--   - 每個版塊在該版型內只分配一次（BlockCode 在該版型內唯一）
--
-- 唯一索引 (User_No, LayoutCode, ColumnIndex, Ord)：
--   - 確保同一版型內，同一欄位內的 Ord（排序）不重複
--   - 防止多個版塊在同一位置擁有相同的排序序號
--
-- ColumnIndex: 欄位編號；0 = 頂部滿版區（固定寬 12，每個版型都有，可放置多個版塊），
--              1～columnCount = 下方欄位（三欄版型為 1、2、3；二欄版型為 1、2）
--              上限存於 LayoutStructure JSON，由應用層驗證；資料庫僅檢查 >= 0
-- Ord: 版塊在該欄位中的排序序號
-- 應用層查詢版型內的版塊時，應按 ColumnIndex、Ord 排序，並透過 BlockCode 查詢
-- SYS_tbCustomHomepageBlock 獲取版塊詳細資訊。
-- ============================================================================

CREATE TABLE SYS_tbCustomHomepageLayoutBlock (
    User_No         varchar(20) NOT NULL,
    LayoutCode      varchar(20) NOT NULL,
    BlockCode       varchar(50) NOT NULL,
    ColumnIndex     integer     NOT NULL CHECK (ColumnIndex >= 0),
    Ord             integer     NOT NULL DEFAULT 0,
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    update_dt       timestamp,
    PRIMARY KEY (User_No, LayoutCode, BlockCode),
    FOREIGN KEY (User_No, LayoutCode) REFERENCES SYS_tbCustomHomepageLayout (User_No, LayoutCode),
    FOREIGN KEY (BlockCode) REFERENCES SYS_tbCustomHomepageBlock (BlockCode)
);

COMMENT ON TABLE  SYS_tbCustomHomepageLayoutBlock                   IS '使用者版型版塊對應表；定義某個使用者的版型內各版塊的位置和排序';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.User_No           IS '使用者帳號或 SYSTEM (PK, FK: SYS_tbCustomHomepageLayout)';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.LayoutCode        IS '版型代碼 (PK, FK: SYS_tbCustomHomepageLayout)';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.BlockCode         IS '版塊代碼 (PK, FK: SYS_tbCustomHomepageBlock.BlockCode)；系統中每個版塊在該版型內只分配一次';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.ColumnIndex       IS '欄位編號；0 = 頂部滿版區（寬 12），1～columnCount = 下方欄位（三欄版型為 1、2、3；二欄版型為 1、2）';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.Ord               IS '排序序號；版塊在該欄位中的排序順序（同欄內不重複）';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.insert_dt         IS '建立時間';
COMMENT ON COLUMN SYS_tbCustomHomepageLayoutBlock.update_dt         IS '更新時間';

-- 唯一索引：確保同一版型內，同一欄位內的 Ord 不重複
CREATE UNIQUE INDEX uix_sys_tbcustomhomepageblock_user_layout_col_ord 
    ON SYS_tbCustomHomepageLayoutBlock (User_No, LayoutCode, ColumnIndex, Ord);

-- 普通索引：快速查詢某版塊屬於哪個版型
CREATE INDEX ix_sys_tbcustomhomepageblock_blockcode 
    ON SYS_tbCustomHomepageLayoutBlock (BlockCode);

-- 初始化數據示例
-- INSERT INTO SYS_tbCustomHomepageLayoutBlock (User_No, LayoutCode, BlockCode, ColumnIndex, Ord) VALUES
--   ('SYSTEM', '363', 'welcome', 0, 1),
--   ('SYSTEM', '363', 'todo-list', 1, 1),
--   ('SYSTEM', '363', 'notification-center', 2, 1),
--   ('SYSTEM', '363', 'workflow-pending', 3, 1),
--   ('SYSTEM', '237', 'todo-list', 1, 1),
--   ('SYSTEM', '237', 'notification-center', 2, 1),
--   ('SYSTEM', '237', 'workflow-pending', 3, 1),
--   ('SYSTEM', '84', 'welcome', 0, 1),
--   ('SYSTEM', '84', 'todo-list', 1, 1),
--   ('SYSTEM', '84', 'notification-center', 2, 1),
--   ('SYSTEM', '48', 'todo-list', 2, 1),
--   ('SYSTEM', '48', 'notification-center', 1, 1);

-- ----------------------------------------------------------------------------
-- DOC_tbDocument（表單／文件主檔）
-- 文件編號沿用 SYS_ttIssuedSerialNumber；LatestVersionNo 指向目前主要發行版本。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_tbDocument (
    DocType          varchar(4)  NOT NULL DEFAULT 'DOC',
    OrgCode          varchar(10) NOT NULL DEFAULT '',
    PeriodKey        varchar(8)  NOT NULL,
    Seq              integer     NOT NULL,
    DocumentId       varchar(40) GENERATED ALWAYS AS
                                (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                    || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    DocumentName     varchar(100) NOT NULL,
    Description      varchar(500),
    LatestVersionNo  integer,
    Enabled          boolean     NOT NULL DEFAULT true,
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    update_dt        timestamp,
    update_user      varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_doc_tbdocument_doctype CHECK (DocType = 'DOC'),
    CONSTRAINT fk_doc_tbdocument_issuedserial
        FOREIGN KEY (DocType, OrgCode, PeriodKey, Seq)
        REFERENCES SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq),
    UNIQUE (DocumentId)
);

COMMENT ON TABLE  DOC_tbDocument                    IS '表單／文件主檔';
COMMENT ON COLUMN DOC_tbDocument.DocType            IS '文件類型碼 (PK)，固定為 DOC';
COMMENT ON COLUMN DOC_tbDocument.OrgCode            IS '組織／部門代碼 (PK)，取自 SYS_tbOrg.SysCode；不分部門時為空字串';
COMMENT ON COLUMN DOC_tbDocument.PeriodKey          IS '日期序列碼 (PK)，格式 YYYYMMDD';
COMMENT ON COLUMN DOC_tbDocument.Seq                IS '動態流水號 (PK)';
COMMENT ON COLUMN DOC_tbDocument.DocumentId         IS 'DocType-OrgCode-PeriodKey-Seq，由前四欄自動計算產生（Seq 補零 4 碼、空 OrgCode 省略該段）並建立 UNIQUE 約束';
COMMENT ON COLUMN DOC_tbDocument.DocumentName       IS '表單／文件名稱';
COMMENT ON COLUMN DOC_tbDocument.Description        IS '文件說明';
COMMENT ON COLUMN DOC_tbDocument.LatestVersionNo    IS '目前主要發行版本號；NULL 表示尚未發行';
COMMENT ON COLUMN DOC_tbDocument.Enabled            IS '是否啟用';
COMMENT ON COLUMN DOC_tbDocument.insert_dt          IS '建立時間';
COMMENT ON COLUMN DOC_tbDocument.insert_user        IS '建立人員';
COMMENT ON COLUMN DOC_tbDocument.update_dt          IS '最後更新時間';
COMMENT ON COLUMN DOC_tbDocument.update_user        IS '最後更新人員';

CREATE INDEX ix_doc_tbdocument_enabled ON DOC_tbDocument (Enabled);

-- ----------------------------------------------------------------------------
-- DOC_ttDocumentTag（文件關鍵字標籤表）
-- 每列為一份文件的一個標籤；同一文件內標籤名稱不得重複。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_ttDocumentTag (
    DocumentId   varchar(40) NOT NULL REFERENCES DOC_tbDocument (DocumentId),
    TagName      varchar(50) NOT NULL,
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    PRIMARY KEY (DocumentId, TagName),
    CONSTRAINT ck_doc_ttdocumenttag_tagname CHECK (length(btrim(TagName)) > 0)
);

COMMENT ON TABLE  DOC_ttDocumentTag                  IS '文件關鍵字標籤表；每份文件可有多筆標籤';
COMMENT ON COLUMN DOC_ttDocumentTag.DocumentId       IS '所屬文件代碼 (PK，FK: DOC_tbDocument.DocumentId)';
COMMENT ON COLUMN DOC_ttDocumentTag.TagName          IS '文件關鍵字／標籤名稱 (PK)，同一文件內不可重複且不可為空白';
COMMENT ON COLUMN DOC_ttDocumentTag.insert_dt        IS '建立時間';
COMMENT ON COLUMN DOC_ttDocumentTag.insert_user      IS '建立人員';

CREATE INDEX ix_doc_ttdocumenttag_tagname ON DOC_ttDocumentTag (TagName);

-- ----------------------------------------------------------------------------
-- DOC_ttDocumentVersion（檔案版本紀錄表）
-- 已發行版本不可覆寫或刪除；StorageKey 指向外部檔案儲存服務，不存放檔案本體。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_ttDocumentVersion (
    DocumentId     varchar(40)  NOT NULL REFERENCES DOC_tbDocument (DocumentId),
    VersionNo      integer      NOT NULL,
    FileName       varchar(255) NOT NULL,
    StorageKey     varchar(500) NOT NULL,
    ContentType    varchar(100),
    FileSize       bigint       NOT NULL DEFAULT 0,
    Sha256         varchar(64)  NOT NULL,
    Published_dt   timestamp,
    Published_user varchar(20),
    insert_dt      timestamp    NOT NULL DEFAULT now(),
    insert_user    varchar(20),
    update_dt      timestamp,
    update_user    varchar(20),
    PRIMARY KEY (DocumentId, VersionNo),
    CONSTRAINT ck_doc_ttdocumentversion_versionno CHECK (VersionNo > 0),
    CONSTRAINT ck_doc_ttdocumentversion_filesize CHECK (FileSize >= 0)
);

COMMENT ON TABLE  DOC_ttDocumentVersion                   IS '檔案版本紀錄表';
COMMENT ON COLUMN DOC_ttDocumentVersion.DocumentId        IS '所屬文件代碼 (PK，FK: DOC_tbDocument.DocumentId)';
COMMENT ON COLUMN DOC_ttDocumentVersion.VersionNo         IS '文件版本號 (PK)，由 1 起算';
COMMENT ON COLUMN DOC_ttDocumentVersion.FileName          IS '原始檔名';
COMMENT ON COLUMN DOC_ttDocumentVersion.StorageKey        IS '檔案儲存服務中的物件鍵或路徑';
COMMENT ON COLUMN DOC_ttDocumentVersion.ContentType       IS 'MIME 類型';
COMMENT ON COLUMN DOC_ttDocumentVersion.FileSize          IS '檔案大小 (bytes)';
COMMENT ON COLUMN DOC_ttDocumentVersion.Sha256            IS '檔案內容 SHA-256 雜湊值';
COMMENT ON COLUMN DOC_ttDocumentVersion.Published_dt      IS '發行時間；NULL 表示草稿，非 NULL 表示已發行';
COMMENT ON COLUMN DOC_ttDocumentVersion.Published_user    IS '發行人員';
COMMENT ON COLUMN DOC_ttDocumentVersion.insert_dt          IS '建立時間';
COMMENT ON COLUMN DOC_ttDocumentVersion.insert_user       IS '建立人員';
COMMENT ON COLUMN DOC_ttDocumentVersion.update_dt          IS '最後修改時間';
COMMENT ON COLUMN DOC_ttDocumentVersion.update_user        IS '最後修改人員';

ALTER TABLE DOC_tbDocument
    ADD CONSTRAINT fk_doc_tbdocument_latestversion
    FOREIGN KEY (DocumentId, LatestVersionNo)
    REFERENCES DOC_ttDocumentVersion (DocumentId, VersionNo)
    DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX ix_doc_ttdocumentversion_publisheddt ON DOC_ttDocumentVersion (Published_dt);

-- ----------------------------------------------------------------------------
-- DOC_ttDocumentLog（文件操作紀錄表）
-- 文件、版本、帳號及切換紀錄為邏輯關聯，以保留失敗及刪除後的歷程。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_ttDocumentLog (
    Id                bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DocumentId        varchar(40),
    VersionNo         integer,
    Action            varchar(20)  NOT NULL,
    Result            varchar(10)  NOT NULL,
    ActorType         varchar(10)  NOT NULL,
    ActorUser_No      varchar(20),
    EffectiveUser_No  varchar(20),
    ImpersonationId   bigint,
    EventTime         timestamptz  NOT NULL DEFAULT clock_timestamp(),
    RequestId         varchar(100),
    ClientIp          inet,
    UserAgent         text,
    Detail            jsonb,
    CONSTRAINT ck_doc_ttdocumentlog_action CHECK (Action IN ('CREATE', 'UPDATE', 'VIEW', 'DOWNLOAD', 'DELETE', 'PUBLISH')),
    CONSTRAINT ck_doc_ttdocumentlog_result CHECK (Result IN ('SUCCESS', 'DENIED', 'ERROR')),
    CONSTRAINT ck_doc_ttdocumentlog_document CHECK (
        (Result <> 'SUCCESS' OR DocumentId IS NOT NULL)
        AND (VersionNo IS NULL OR (DocumentId IS NOT NULL AND VersionNo > 0))
    ),
    CONSTRAINT ck_doc_ttdocumentlog_actor CHECK (
        (ActorType = 'USER' AND ActorUser_No IS NOT NULL AND EffectiveUser_No IS NOT NULL)
        OR (ActorType IN ('ANONYMOUS', 'SYSTEM') AND ActorUser_No IS NULL
            AND EffectiveUser_No IS NULL AND ImpersonationId IS NULL)
    ),
    CONSTRAINT ck_doc_ttdocumentlog_detail CHECK (Detail IS NULL OR jsonb_typeof(Detail) = 'object')
);

COMMENT ON TABLE  DOC_ttDocumentLog                     IS '文件操作紀錄表；append-only，尚未串接應用程式';
COMMENT ON COLUMN DOC_ttDocumentLog.Id                  IS '流水號 (PK)';
COMMENT ON COLUMN DOC_ttDocumentLog.DocumentId          IS '文件代碼；失敗且無法取得時可為 NULL，邏輯關聯';
COMMENT ON COLUMN DOC_ttDocumentLog.VersionNo           IS '操作的文件版本；未涉及或無法確認時為 NULL';
COMMENT ON COLUMN DOC_ttDocumentLog.Action              IS 'CREATE、UPDATE、VIEW、DOWNLOAD、DELETE、PUBLISH';
COMMENT ON COLUMN DOC_ttDocumentLog.Result              IS 'SUCCESS、DENIED、ERROR';
COMMENT ON COLUMN DOC_ttDocumentLog.ActorType           IS 'USER、ANONYMOUS、SYSTEM';
COMMENT ON COLUMN DOC_ttDocumentLog.ActorUser_No        IS '實際操作者帳號；USER 必填';
COMMENT ON COLUMN DOC_ttDocumentLog.EffectiveUser_No    IS '操作時使用的帳號；USER 必填';
COMMENT ON COLUMN DOC_ttDocumentLog.ImpersonationId     IS '管理員切換帳號紀錄的邏輯關聯';
COMMENT ON COLUMN DOC_ttDocumentLog.EventTime           IS '伺服器記錄時間';
COMMENT ON COLUMN DOC_ttDocumentLog.RequestId           IS '請求追蹤識別碼';
COMMENT ON COLUMN DOC_ttDocumentLog.ClientIp            IS '請求來源 IP';
COMMENT ON COLUMN DOC_ttDocumentLog.UserAgent           IS '請求 User-Agent';
COMMENT ON COLUMN DOC_ttDocumentLog.Detail              IS '經過濾的操作摘要，JSON 物件';

CREATE OR REPLACE FUNCTION doc_prevent_documentlog_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'DOC_ttDocumentLog 僅允許 INSERT，不允許 UPDATE 或 DELETE';
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_doc_ttdocumentlog_prevent_change
BEFORE UPDATE OR DELETE ON DOC_ttDocumentLog
FOR EACH ROW
EXECUTE FUNCTION doc_prevent_documentlog_change();

CREATE INDEX ix_doc_ttdocumentlog_document_time ON DOC_ttDocumentLog (DocumentId, EventTime);
CREATE INDEX ix_doc_ttdocumentlog_actor_time ON DOC_ttDocumentLog (ActorUser_No, EventTime);
CREATE INDEX ix_doc_ttdocumentlog_requestid ON DOC_ttDocumentLog (RequestId);

-- ----------------------------------------------------------------------------
-- DOC_ttDocumentAttachment（文件附件關聯表）
-- 附件關聯固定指向文件版本，避免後續新增版本改變既有業務資料所引用的檔案。
-- BizTableName/BizDataId 為多型關聯，不建立指向業務資料表的實體 FK。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_ttDocumentAttachment (
    DocumentId    varchar(40)  NOT NULL,
    VersionNo     integer      NOT NULL,
    BizTableName  varchar(100) NOT NULL,
    BizDataId     varchar(50)  NOT NULL,
    BizDocNo      varchar(50),
    Attached_dt   timestamp    NOT NULL DEFAULT now(),
    Attached_user varchar(20),
    PRIMARY KEY (DocumentId, VersionNo, BizTableName, BizDataId),
    CONSTRAINT fk_doc_ttdocumentattachment_version
        FOREIGN KEY (DocumentId, VersionNo)
        REFERENCES DOC_ttDocumentVersion (DocumentId, VersionNo)
);

COMMENT ON TABLE  DOC_ttDocumentAttachment                  IS '文件附件關聯表；關聯業務資料與指定文件版本';
COMMENT ON COLUMN DOC_ttDocumentAttachment.DocumentId       IS '文件代碼 (PK，與 VersionNo 組成 FK: DOC_ttDocumentVersion.(DocumentId, VersionNo))';
COMMENT ON COLUMN DOC_ttDocumentAttachment.VersionNo        IS '附加的文件版本 (PK)，固定附件內容版本';
COMMENT ON COLUMN DOC_ttDocumentAttachment.BizTableName     IS '業務資料表名稱 (PK)；多型關聯，由程式碼定義，非資料庫 FK';
COMMENT ON COLUMN DOC_ttDocumentAttachment.BizDataId        IS '業務資料主鍵 ID (PK)，以文字儲存，由應用層依 BizTableName 解析';
COMMENT ON COLUMN DOC_ttDocumentAttachment.BizDocNo         IS '業務單號快照，僅供顯示或查詢，不作為關聯鍵';
COMMENT ON COLUMN DOC_ttDocumentAttachment.Attached_dt      IS '建立附件關聯時間';
COMMENT ON COLUMN DOC_ttDocumentAttachment.Attached_user    IS '建立附件關聯人員';

CREATE INDEX ix_doc_ttdocumentattachment_bizdata
    ON DOC_ttDocumentAttachment (BizTableName, BizDataId);

-- ----------------------------------------------------------------------------
-- DOC_ttDocumentPermission（文件存取權限表）
-- PUBLIC 對所有人（含未登入者）開放讀取已發行版本；USER/GROUP/ORG 規則可部分公開。
-- EDIT 隱含 READ；規則採 OR，無符合規則時預設拒絕。權限規則修改另行控管。
-- ----------------------------------------------------------------------------
CREATE TABLE DOC_ttDocumentPermission (
    Id              integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DocumentId      varchar(40) NOT NULL REFERENCES DOC_tbDocument (DocumentId),
    TargetType      varchar(10) NOT NULL,
    User_No         varchar(20) REFERENCES SYS_tbUser (User_No),
    UserGroup_id    integer     REFERENCES SYS_tbGroup (Id),
    Org_id          integer     REFERENCES SYS_tbOrg (Id),
    PermissionLevel varchar(10) NOT NULL,
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20),
    CONSTRAINT ck_doc_ttdocumentpermission_target
        CHECK (
            (TargetType = 'PUBLIC' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NULL
                AND PermissionLevel = 'READ')
            OR (TargetType = 'USER' AND User_No IS NOT NULL AND UserGroup_id IS NULL AND Org_id IS NULL
                AND PermissionLevel IN ('READ', 'EDIT'))
            OR (TargetType = 'GROUP' AND User_No IS NULL AND UserGroup_id IS NOT NULL AND Org_id IS NULL
                AND PermissionLevel IN ('READ', 'EDIT'))
            OR (TargetType = 'ORG' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NOT NULL
                AND PermissionLevel IN ('READ', 'EDIT'))
        )
);

COMMENT ON TABLE  DOC_ttDocumentPermission                    IS '文件存取權限表；多筆允許規則採 OR，無符合規則時預設拒絕';
COMMENT ON COLUMN DOC_ttDocumentPermission.Id                 IS '流水號 (PK)';
COMMENT ON COLUMN DOC_ttDocumentPermission.DocumentId         IS '文件代碼 (FK: DOC_tbDocument.DocumentId)';
COMMENT ON COLUMN DOC_ttDocumentPermission.TargetType         IS '授權對象類型：PUBLIC／USER／GROUP／ORG；每筆只能設定一種對象';
COMMENT ON COLUMN DOC_ttDocumentPermission.User_No            IS 'TargetType=USER 時的使用者帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN DOC_ttDocumentPermission.UserGroup_id       IS 'TargetType=GROUP 時的群組 id (FK: SYS_tbGroup.Id)';
COMMENT ON COLUMN DOC_ttDocumentPermission.Org_id             IS 'TargetType=ORG 時的組織 id (FK: SYS_tbOrg.Id)，授權包含下層組織';
COMMENT ON COLUMN DOC_ttDocumentPermission.PermissionLevel    IS '權限層級：READ 或 EDIT；EDIT 隱含 READ；PUBLIC 僅能 READ';
COMMENT ON COLUMN DOC_ttDocumentPermission.insert_dt           IS '建立時間';
COMMENT ON COLUMN DOC_ttDocumentPermission.insert_user         IS '建立人員';
COMMENT ON COLUMN DOC_ttDocumentPermission.update_dt           IS '最後更新時間';
COMMENT ON COLUMN DOC_ttDocumentPermission.update_user         IS '最後更新人員';

CREATE INDEX ix_doc_ttdocumentpermission_documentid
    ON DOC_ttDocumentPermission (DocumentId);
CREATE UNIQUE INDEX ux_doc_ttdocumentpermission_public
    ON DOC_ttDocumentPermission (DocumentId)
    WHERE TargetType = 'PUBLIC';
CREATE UNIQUE INDEX ux_doc_ttdocumentpermission_user
    ON DOC_ttDocumentPermission (DocumentId, User_No, PermissionLevel)
    WHERE TargetType = 'USER';
CREATE UNIQUE INDEX ux_doc_ttdocumentpermission_group
    ON DOC_ttDocumentPermission (DocumentId, UserGroup_id, PermissionLevel)
    WHERE TargetType = 'GROUP';
CREATE UNIQUE INDEX ux_doc_ttdocumentpermission_org
    ON DOC_ttDocumentPermission (DocumentId, Org_id, PermissionLevel)
    WHERE TargetType = 'ORG';

-- ----------------------------------------------------------------------------
-- WF_tbDefine（流程定義主檔／版本索引表）
-- 流程定義的主檔與版本索引。DefineId 為 PK 四欄串接而成的衍生欄位，供
-- 後續流程版本明細或流程實例以單欄 FK 參照；VersionNo 為目前正式使用版本，
-- 尚未發行時為 NULL。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefine (
    DocType      varchar(4)  NOT NULL DEFAULT 'WFD',
    OrgCode      varchar(10) NOT NULL,
    PeriodKey    varchar(8)  NOT NULL,
    Seq          integer     NOT NULL,
    DefineId     varchar(40) GENERATED ALWAYS AS
                              (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                    || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    VersionNo    integer,
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_wf_tbdefine_doctype CHECK (DocType = 'WFD'),
    -- 歸屬組織為必要欄位（使用範圍另由 WF_tbDefineInitiatorPermission 設定）
    CONSTRAINT ck_wf_tbdefine_orgcode CHECK (OrgCode <> ''),
    UNIQUE (DefineId)
);

COMMENT ON TABLE  WF_tbDefine              IS '流程定義主檔／版本索引表';
COMMENT ON COLUMN WF_tbDefine.DocType      IS '樣板類型碼 (PK)，固定為 WFD';
COMMENT ON COLUMN WF_tbDefine.OrgCode      IS '歸屬組織代碼 (PK)，必填不可為空字串；取自 SYS_tbOrg.SysCode；不代表使用範圍（發起權限見 WF_tbDefineInitiatorPermission）';
COMMENT ON COLUMN WF_tbDefine.PeriodKey    IS '日期序列碼 (PK)，固定 YYYYMMDD';
COMMENT ON COLUMN WF_tbDefine.Seq          IS '動態流水號 (PK)';
COMMENT ON COLUMN WF_tbDefine.DefineId     IS 'DocType-OrgCode-PeriodKey-Seq，由前四欄自動計算產生（Seq 補零 4 碼、空 OrgCode 省略該段），並建立 UNIQUE 約束';
COMMENT ON COLUMN WF_tbDefine.VersionNo    IS '目前正式使用的版本號；NULL 表示尚未發行';
COMMENT ON COLUMN WF_tbDefine.insert_dt    IS '建立時間';
COMMENT ON COLUMN WF_tbDefine.insert_user  IS '建立人員';
COMMENT ON COLUMN WF_tbDefine.update_dt    IS '最後更新時間';
COMMENT ON COLUMN WF_tbDefine.update_user  IS '最後更新人員';

CREATE INDEX ix_wf_tbdefine_versionno ON WF_tbDefine (VersionNo);

-- ----------------------------------------------------------------------------
-- WF_tbDefineInitiatorPermission（流程發起權限表）
-- 每筆規則允許指定流程定義的特定發起對象；多筆規則採 OR，無規則時拒絕。
-- 權限不綁流程版本，變更只影響之後發起的流程。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineInitiatorPermission (
    Id              integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DefineId        varchar(40) NOT NULL REFERENCES WF_tbDefine (DefineId),
    TargetType      varchar(10) NOT NULL,
    User_No         varchar(20) REFERENCES SYS_tbUser (User_No),
    UserGroup_id    integer     REFERENCES SYS_tbGroup (Id),
    Org_id          integer     REFERENCES SYS_tbOrg (Id),
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20),
    CONSTRAINT ck_wf_tbdefineinitiatorpermission_target
        CHECK (
            (TargetType = 'ALL' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NULL)
            OR (TargetType = 'USER' AND User_No IS NOT NULL AND UserGroup_id IS NULL AND Org_id IS NULL)
            OR (TargetType = 'GROUP' AND User_No IS NULL AND UserGroup_id IS NOT NULL AND Org_id IS NULL)
            OR (TargetType = 'ORG' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NOT NULL)
        )
);

COMMENT ON TABLE  WF_tbDefineInitiatorPermission                    IS '流程發起權限表；多筆允許規則採 OR，無規則時預設拒絕';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.Id                 IS '流水號 (PK)';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.DefineId           IS '流程定義代碼 (FK: WF_tbDefine.DefineId)；權限不綁定流程版本';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.TargetType         IS '授權對象類型：ALL／USER／GROUP／ORG；每筆只能設定一種對象';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.User_No            IS 'TargetType=USER 時的使用者帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.UserGroup_id       IS 'TargetType=GROUP 時的群組 id (FK: SYS_tbGroup.Id)';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.Org_id             IS 'TargetType=ORG 時的組織 id (FK: SYS_tbOrg.Id)，授權包含下層組織';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.insert_dt          IS '建立時間';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.insert_user        IS '建立人員';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.update_dt          IS '最後更新時間';
COMMENT ON COLUMN WF_tbDefineInitiatorPermission.update_user        IS '最後更新人員';

CREATE INDEX ix_wf_tbdefineinitiatorpermission_defineid
    ON WF_tbDefineInitiatorPermission (DefineId);
CREATE UNIQUE INDEX ux_wf_tbdefineinitiatorpermission_all
    ON WF_tbDefineInitiatorPermission (DefineId)
    WHERE TargetType = 'ALL';
CREATE UNIQUE INDEX ux_wf_tbdefineinitiatorpermission_user
    ON WF_tbDefineInitiatorPermission (DefineId, User_No)
    WHERE TargetType = 'USER';
CREATE UNIQUE INDEX ux_wf_tbdefineinitiatorpermission_group
    ON WF_tbDefineInitiatorPermission (DefineId, UserGroup_id)
    WHERE TargetType = 'GROUP';
CREATE UNIQUE INDEX ux_wf_tbdefineinitiatorpermission_org
    ON WF_tbDefineInitiatorPermission (DefineId, Org_id)
    WHERE TargetType = 'ORG';

-- ----------------------------------------------------------------------------
-- WF_tbDefineProcess（流程定義樣板表）
-- WF_tbDefine 的版本內容表。Published_dt 非 NULL 代表版本曾被發行；
-- 已發行版本的編輯、更新與版本切換由應用層控制，若需變更應建立下一個 VersionNo。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineProcess (
    DefineId        varchar(40)  NOT NULL REFERENCES WF_tbDefine (DefineId),
    VersionNo       integer      NOT NULL,
    ProcessName     varchar(100) NOT NULL,
    ProcessDesc     varchar(500),
    Published_dt    timestamp,
    Published_user  varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20),
    PRIMARY KEY (DefineId, VersionNo),
    CONSTRAINT ck_wf_tbdefineprocess_versionno CHECK (VersionNo > 0)
);

COMMENT ON TABLE  WF_tbDefineProcess                IS '流程定義樣板表（流程版本內容）';
COMMENT ON COLUMN WF_tbDefineProcess.DefineId       IS '流程定義代碼 (PK，FK: WF_tbDefine.DefineId)';
COMMENT ON COLUMN WF_tbDefineProcess.VersionNo      IS '流程版本號 (PK)，由 1 起算';
COMMENT ON COLUMN WF_tbDefineProcess.ProcessName    IS '流程名稱';
COMMENT ON COLUMN WF_tbDefineProcess.ProcessDesc    IS '流程說明';
COMMENT ON COLUMN WF_tbDefineProcess.Published_dt   IS '發行時間；NULL 表示尚未發行；非 NULL 表示版本曾被發行且不可再編輯';
COMMENT ON COLUMN WF_tbDefineProcess.Published_user IS '發行人員';
COMMENT ON COLUMN WF_tbDefineProcess.insert_dt      IS '建立時間';
COMMENT ON COLUMN WF_tbDefineProcess.insert_user    IS '建立人員';
COMMENT ON COLUMN WF_tbDefineProcess.update_dt      IS '最後修改時間';
COMMENT ON COLUMN WF_tbDefineProcess.update_user    IS '最後修改人員';

CREATE INDEX ix_wf_tbdefineprocess_publisheddt ON WF_tbDefineProcess (Published_dt);

-- ----------------------------------------------------------------------------
-- WF_tbDefineNode（流程定義關卡節點表）
-- 每列是流程版本中的一個關卡。PrevNodeCode 表示父節點；同一父節點可有多個子節點，
-- 因此可表示平行分支。Gateway 群組與等待端點另由 WF_tbDefineGatewayGroup 與其子表
-- 明確記錄；正式送出時複製至執行期群組快照表。
-- RejectNodeCode 必須為本關卡的上游節點（自其出發沿子節點邊與合流邊可抵達本關卡），NULL 時退回 Start，由應用層驗證；
-- 退件當下目標不是有人簽的關卡（Notify/Gateway/Condition；RejectNotify 例外），或其規則解析為零人時，改退回 Start；
-- Initiator（發起人處理）：正常到達或被退件至此皆設為 PENDING，由發起人修改表單後 SUBMIT 才推進，或撤回流程；
-- RejectNotify（退回知會）：前進到達時不通知、直接 APPROVED；被指為退回目標而收到退件時，
-- 知會其被知會對象（零人不通知）後 APPROVED，並從其下一節點依前進規則重新推進；
-- Notify／RejectNotify 實際發出知會時寫入系統 NOTIFY 事件（新 RoundId）與各被知會人的 WF_ttProcessSignNotify，知會不擋流程，被知會人本人確認；
-- 退回 Start/Initiator（或正常到達 Initiator）時發起人已離職或停用，流程停在該關卡，由資訊部門以管理權限於後台處置；
-- PrevNodeCode/RejectNodeCode 允許形成流程循環；是否可完成由應用層分析並提供警示，
-- 是否發行及設計是否完整由流程設計師決定。NodeSeq 是查詢/顯示用排序快取，非無環限制。
-- 已發行版本的編輯與更新由應用層控制。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineNode (
    DefineId        varchar(40)  NOT NULL,
    VersionNo       integer      NOT NULL,
    NodeCode        varchar(20)  NOT NULL,
    NodeName        varchar(100) NOT NULL,
    PrevNodeCode    varchar(20),
    RejectNodeCode  varchar(20),
    NodeSeq         integer      NOT NULL,
    NodeType        varchar(20)  NOT NULL,
    ApproveMode     varchar(20),
    TimeoutDays     integer      NOT NULL DEFAULT 7,
    TimeoutAction   varchar(20)  DEFAULT 'RETURN_TO_INITIATOR',
    IsDigitalSignature boolean   NOT NULL DEFAULT false,
    ConditionJson   jsonb,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    PRIMARY KEY (DefineId, VersionNo, NodeCode),
    CONSTRAINT ck_wf_tbdefinenode_nodecode CHECK (NodeCode ~ '^[A-Z]{1,2}$'),
    CONSTRAINT ck_wf_tbdefinenode_nodeseq CHECK (NodeSeq > 0),
    CONSTRAINT ck_wf_tbdefinenode_nodetype
        CHECK (NodeType IN ('Start', 'Approve', 'Notify', 'Gateway', 'Condition', 'Initiator', 'RejectNotify', 'End')),
    CONSTRAINT ck_wf_tbdefinenode_approvemode
        CHECK (
            (NodeType = 'Approve' AND ApproveMode IN ('Single', 'AndSign', 'OrSign'))
            OR (NodeType IN ('Start', 'Notify', 'Gateway', 'Condition', 'Initiator', 'RejectNotify', 'End') AND ApproveMode IS NULL)
        ),
    CONSTRAINT ck_wf_tbdefinenode_timeoutdays CHECK (TimeoutDays > 0),
    CONSTRAINT ck_wf_tbdefinenode_timeoutaction
        CHECK (TimeoutAction IS NULL OR TimeoutAction IN ('RETURN_TO_INITIATOR', 'FORWARD_TO_SUPERIOR', 'AUTO_APPROVE_NEXT')),
    -- Start/Initiator 由發起人處理、RejectNotify 不會停在 PENDING，逾時設定皆不適用
    CONSTRAINT ck_wf_tbdefinenode_initiator_timeout
        CHECK (NodeType NOT IN ('Start', 'Initiator', 'RejectNotify') OR TimeoutAction IS NULL),
    CONSTRAINT ck_wf_tbdefinenode_isdigitalsignature
        CHECK (NodeType = 'Approve' OR IsDigitalSignature = false),
    -- 條件分歧必須有條件 JSON 物件（rules/default 結構與目標分支由應用層驗證）；其他節點不得填寫
    CONSTRAINT ck_wf_tbdefinenode_conditionjson
        CHECK (
            (NodeType = 'Condition' AND ConditionJson IS NOT NULL AND jsonb_typeof(ConditionJson) = 'object')
            OR (NodeType <> 'Condition' AND ConditionJson IS NULL)
        ),
    CONSTRAINT fk_wf_tbdefinenode_process
        FOREIGN KEY (DefineId, VersionNo)
        REFERENCES WF_tbDefineProcess (DefineId, VersionNo),
    UNIQUE (DefineId, VersionNo, NodeSeq)
);

COMMENT ON TABLE  WF_tbDefineNode                  IS '流程定義關卡節點表';
COMMENT ON COLUMN WF_tbDefineNode.DefineId          IS '流程定義代碼 (PK，FK: WF_tbDefineProcess.DefineId)';
COMMENT ON COLUMN WF_tbDefineNode.VersionNo         IS '流程版本號 (PK，FK: WF_tbDefineProcess.VersionNo)';
COMMENT ON COLUMN WF_tbDefineNode.NodeCode          IS '關卡代碼 (PK)，同一流程版本下唯一；格式為 A~ZZ';
COMMENT ON COLUMN WF_tbDefineNode.NodeName          IS '關卡顯示名稱';
COMMENT ON COLUMN WF_tbDefineNode.PrevNodeCode      IS '上一流程節點；同一流程版本的另一個 NodeCode，起始關卡為 NULL';
COMMENT ON COLUMN WF_tbDefineNode.RejectNodeCode    IS '退回流程節點；同一流程版本的另一個 NodeCode，必須為本關卡的上游節點（應用層於發行時驗證）；NULL 時預設退回 Start';
COMMENT ON COLUMN WF_tbDefineNode.NodeSeq           IS '拓撲排序快取；由系統依 PrevNodeCode 與流程圖計算後填入';
COMMENT ON COLUMN WF_tbDefineNode.NodeType          IS '設計期節點類型：Start/Approve/Notify/Gateway/Condition(條件分歧)/Initiator/RejectNotify(退回知會)/End；會辦不是設計期節點，需於流程發起後以 COORDINATE 動態加入';
COMMENT ON COLUMN WF_tbDefineNode.ApproveMode       IS '決策／過關規則；Approve 僅允許 Single/AndSign/OrSign，其他節點為 NULL';
COMMENT ON COLUMN WF_tbDefineNode.TimeoutDays       IS '逾時天數';
COMMENT ON COLUMN WF_tbDefineNode.TimeoutAction     IS '逾時處理類型：NULL(不動作)/RETURN_TO_INITIATOR(退回 Start)/FORWARD_TO_SUPERIOR/AUTO_APPROVE_NEXT；NULL 時逾時不自動處理、不寫入 TIMEOUT 事件；Start/Initiator/RejectNotify 逾時設定不適用，必須為 NULL（CHECK）';
COMMENT ON COLUMN WF_tbDefineNode.IsDigitalSignature IS '是否數位簽章；true 時本關卡簽核人同意/退件須以自然人憑證簽章（寫入 WF_ttProcessSign.Signature）；僅 Approve 節點可為 true';
COMMENT ON COLUMN WF_tbDefineNode.ConditionJson     IS '條件分歧規則 (jsonb)；僅 NodeType=Condition 必填，其他節點為 NULL；格式 {"rules":[{"name","to","logic":"AND|OR","conditions":[{"field","op","value"}]}],"default":"NodeCode"}，rules 依序判斷，第一個成立者決定走向，皆不成立走 default';
COMMENT ON COLUMN WF_tbDefineNode.update_dt         IS '更新時間';
COMMENT ON COLUMN WF_tbDefineNode.update_user       IS '更新人員';
COMMENT ON COLUMN WF_tbDefineNode.insert_dt         IS '新增時間';
COMMENT ON COLUMN WF_tbDefineNode.insert_user       IS '新增人員';

ALTER TABLE WF_tbDefineNode
    ADD CONSTRAINT fk_wf_tbdefinenode_prevnode
    FOREIGN KEY (DefineId, VersionNo, PrevNodeCode)
    REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode)
    DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE WF_tbDefineNode
    ADD CONSTRAINT fk_wf_tbdefinenode_rejectnode
    FOREIGN KEY (DefineId, VersionNo, RejectNodeCode)
    REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode)
    DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX ix_wf_tbdefinenode_prevnode
    ON WF_tbDefineNode (DefineId, VersionNo, PrevNodeCode);

-- ----------------------------------------------------------------------------
-- WF_tbDefineGatewayGroup / WF_tbDefineGatewayGroupNode
-- 設計期將分流節點 X、合流 Gateway Y 與需匯入 Y 的分支完成端點明確分組。
-- JoinMode：AND＝平行分流（X 為 Gateway，全部完成才合流）；XOR＝擇一合流（X 為 Condition，選取分支完成即合流）。
-- A→A2、B、C→C2 的等待端點應登錄 A2/B/C2；NodeType 與圖形可達性等跨列條件
-- 且每個群組至少須有一筆等待端點，由應用層於流程發行前驗證。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineGatewayGroup (
    DefineId         varchar(40) NOT NULL,
    VersionNo        integer     NOT NULL,
    GatewayGroupCode varchar(20) NOT NULL,
    SplitNodeCode    varchar(20) NOT NULL,
    GatewayNodeCode  varchar(20) NOT NULL,
    JoinMode         varchar(20) NOT NULL DEFAULT 'AND',
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    update_dt        timestamp,
    update_user      varchar(20),
    PRIMARY KEY (DefineId, VersionNo, GatewayGroupCode),
    CONSTRAINT ck_wf_tbdefinegatewaygroup_joinmode CHECK (JoinMode IN ('AND', 'XOR')),
    CONSTRAINT ck_wf_tbdefinegatewaygroup_nodes CHECK (SplitNodeCode <> GatewayNodeCode),
    CONSTRAINT fk_wf_tbdefinegatewaygroup_process
        FOREIGN KEY (DefineId, VersionNo)
        REFERENCES WF_tbDefineProcess (DefineId, VersionNo),
    CONSTRAINT fk_wf_tbdefinegatewaygroup_split
        FOREIGN KEY (DefineId, VersionNo, SplitNodeCode)
        REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode),
    CONSTRAINT fk_wf_tbdefinegatewaygroup_gateway
        FOREIGN KEY (DefineId, VersionNo, GatewayNodeCode)
        REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode),
    UNIQUE (DefineId, VersionNo, SplitNodeCode),
    UNIQUE (DefineId, VersionNo, GatewayNodeCode)
);

COMMENT ON TABLE  WF_tbDefineGatewayGroup IS '流程定義 Gateway 群組表；配對分流 X、合流 Y 與合流規則（AND 平行分流／XOR 擇一合流）';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.DefineId IS '流程定義代碼 (PK，與 VersionNo 組成 FK: WF_tbDefineProcess)';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.VersionNo IS '流程版本號 (PK，與 DefineId 組成 FK: WF_tbDefineProcess)';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.GatewayGroupCode IS 'Gateway 群組代碼 (PK)，同一流程版本下唯一';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.SplitNodeCode IS '分流開始節點 X (FK: WF_tbDefineNode)；AND 時為 Gateway，XOR 時為 Condition';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.GatewayNodeCode IS '合流 Gateway Y (FK: WF_tbDefineNode)';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.JoinMode IS '合流規則：AND(平行分流，等待端點均須成功完成)/XOR(擇一合流，條件分歧選取分支的等待端點完成即合流，未選取分支不列入)';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.insert_dt IS '建立時間';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.insert_user IS '建立人員';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.update_dt IS '最後修改時間';
COMMENT ON COLUMN WF_tbDefineGatewayGroup.update_user IS '最後修改人員';

CREATE TABLE WF_tbDefineGatewayGroupNode (
    DefineId         varchar(40) NOT NULL,
    VersionNo        integer     NOT NULL,
    GatewayGroupCode varchar(20) NOT NULL,
    NodeCode         varchar(20) NOT NULL,
    WaitNodeSeq      integer     NOT NULL,
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    PRIMARY KEY (DefineId, VersionNo, GatewayGroupCode, NodeCode),
    CONSTRAINT ck_wf_tbdefinegatewaygroupnode_waitnodeseq CHECK (WaitNodeSeq > 0),
    CONSTRAINT fk_wf_tbdefinegatewaygroupnode_group
        FOREIGN KEY (DefineId, VersionNo, GatewayGroupCode)
        REFERENCES WF_tbDefineGatewayGroup (DefineId, VersionNo, GatewayGroupCode),
    CONSTRAINT fk_wf_tbdefinegatewaygroupnode_node
        FOREIGN KEY (DefineId, VersionNo, NodeCode)
        REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode),
    UNIQUE (DefineId, VersionNo, GatewayGroupCode, WaitNodeSeq)
);

COMMENT ON TABLE  WF_tbDefineGatewayGroupNode IS '流程定義 Gateway 等待節點表；記錄 Y 合流前必須完成的分支末端節點';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.DefineId IS '流程定義代碼 (PK，組成 FK: WF_tbDefineGatewayGroup)';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.VersionNo IS '流程版本號 (PK，組成 FK: WF_tbDefineGatewayGroup)';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.GatewayGroupCode IS 'Gateway 群組代碼 (PK，FK: WF_tbDefineGatewayGroup)';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.NodeCode IS '合流前等待完成的節點 (PK，FK: WF_tbDefineNode)；例如 A2/B/C2';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.WaitNodeSeq IS '等待節點列舉順序；同群組唯一，不代表流程先後';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.insert_dt IS '建立時間';
COMMENT ON COLUMN WF_tbDefineGatewayGroupNode.insert_user IS '建立人員';

CREATE INDEX ix_wf_tbdefinegatewaygroupnode_node
    ON WF_tbDefineGatewayGroupNode (DefineId, VersionNo, NodeCode);

-- ----------------------------------------------------------------------------
-- WF_tbDefineNodeApprover（流程定義關卡簽核人表）
-- 每列為流程版本特定關卡的一筆簽核對象設定；Notify/RejectNotify 節點則用於記錄被知會對象（RejectNotify 僅在退件退回該節點時通知）。
-- 版本資料的發行與修改由應用層控制；Gateway 不可配置簽核人。
-- 每列依 ApproverType 只填該類型所需欄位（CHECK 約束）；多個對象請新增多列，由節點 ApproveMode 決定過關規則。
-- 對象類型（ApproverType）與解析（關卡到達時，以 WF_ttProcess.InitiatorOrg_id 為發起部門，任職取當日有效者）：
--   USER 指定人員；INITIATOR_MGR 依「主管認定」取發起部門主管（本人即主管或未設主管時往上層找）；
--   INITIATOR_UPPER_MGR 自發起部門本身沿 ParentId 往上找第一個 OrgLevel = ApproveOrgLevel 的單位主管
--     （找不到該層級單位則跳過；該單位未設主管則續往上取第一個設有主管的上層單位主管）；
--   ORG_RANK／ORG_MGR／ORG_ALL 僅取 ApproveOrg_id 該部門本身（不含下層）的指定職級／主管／全體有效任職人員。
-- 同一人兼任多個層級主管時各節點各自簽核（照簽，不自動通過）；解析結果包含發起人時發起人亦須簽核；全部規則合併仍為零人時，寫入關卡層級系統 SKIP 事件並將節點設為 SKIPPED（僅限前進到達；退件的退回目標解析為零人時改退回 Start）。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineNodeApprover (
    DefineId        varchar(40) NOT NULL,
    VersionNo       integer     NOT NULL,
    NodeCode        varchar(20) NOT NULL,
    ApproverSeq     integer     NOT NULL,
    ApproverType    varchar(20) NOT NULL,
    ApproveUser_No  varchar(20) REFERENCES SYS_tbUser (User_No),
    ApproveOrg_id   integer     REFERENCES SYS_tbOrg (Id),
    ApproveRank_id  integer     REFERENCES SYS_tcRank (Id),
    ApproveOrgLevel smallint,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    PRIMARY KEY (DefineId, VersionNo, NodeCode, ApproverSeq),
    CONSTRAINT ck_wf_tbdefinenodeapprover_seq CHECK (ApproverSeq > 0),
    CONSTRAINT ck_wf_tbdefinenodeapprover_approvertype
        CHECK (ApproverType IN ('USER', 'INITIATOR_MGR', 'INITIATOR_UPPER_MGR', 'ORG_RANK', 'ORG_MGR', 'ORG_ALL')),
    CONSTRAINT ck_wf_tbdefinenodeapprover_target
        CHECK (
            (ApproverType = 'USER'                AND ApproveUser_No IS NOT NULL AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
         OR (ApproverType = 'INITIATOR_MGR'       AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
         OR (ApproverType = 'INITIATOR_UPPER_MGR' AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NOT NULL)
         OR (ApproverType = 'ORG_RANK'            AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NOT NULL AND ApproveRank_id IS NOT NULL AND ApproveOrgLevel IS NULL)
         OR (ApproverType IN ('ORG_MGR', 'ORG_ALL') AND ApproveUser_No IS NULL   AND ApproveOrg_id IS NOT NULL AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
        ),
    CONSTRAINT ck_wf_tbdefinenodeapprover_orglevel CHECK (ApproveOrgLevel BETWEEN 1 AND 7),
    CONSTRAINT fk_wf_tbdefinenodeapprover_node
        FOREIGN KEY (DefineId, VersionNo, NodeCode)
        REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode)
);

COMMENT ON TABLE  WF_tbDefineNodeApprover                  IS '流程定義關卡簽核人表；Notify/RejectNotify 節點中記錄被知會對象';
COMMENT ON COLUMN WF_tbDefineNodeApprover.DefineId          IS '流程定義代碼 (PK，FK: WF_tbDefineNode.DefineId)';
COMMENT ON COLUMN WF_tbDefineNodeApprover.VersionNo         IS '流程版本號 (PK，FK: WF_tbDefineNode.VersionNo)';
COMMENT ON COLUMN WF_tbDefineNodeApprover.NodeCode          IS '關卡代碼 (PK，FK: WF_tbDefineNode.NodeCode)';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproverSeq       IS '簽核人序號 (PK)，同一關卡下由 1 起算；僅代表資料列識別，不代表簽核順序';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproverType      IS '簽核（Notify/RejectNotify 時為被知會）對象類型：USER/INITIATOR_MGR(發起人主管)/INITIATOR_UPPER_MGR(發起部門往上某級主管)/ORG_RANK(某部門職級)/ORG_MGR(某部門主管)/ORG_ALL(某部門全體)';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproveUser_No    IS 'USER 時必填：指定人員 (FK: SYS_tbUser.User_No)；其他類型為 NULL';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproveOrg_id     IS 'ORG_RANK/ORG_MGR/ORG_ALL 時必填：指定部門 (FK: SYS_tbOrg.Id)，僅該部門本身、不含下層單位';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproveRank_id    IS 'ORG_RANK 時必填：指定職級 (FK: SYS_tcRank.Id)，完全相符';
COMMENT ON COLUMN WF_tbDefineNodeApprover.ApproveOrgLevel    IS 'INITIATOR_UPPER_MGR 時必填：目標單位層級，對應 SYS_tbOrg.OrgLevel（1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級），CHECK 1~7';
COMMENT ON COLUMN WF_tbDefineNodeApprover.update_dt         IS '更新時間';
COMMENT ON COLUMN WF_tbDefineNodeApprover.update_user       IS '更新人員';
COMMENT ON COLUMN WF_tbDefineNodeApprover.insert_dt         IS '新增時間';
COMMENT ON COLUMN WF_tbDefineNodeApprover.insert_user       IS '新增人員';

CREATE INDEX ix_wf_tbdefinenodeapprover_approveuserno ON WF_tbDefineNodeApprover (ApproveUser_No);
CREATE INDEX ix_wf_tbdefinenodeapprover_approveorgid  ON WF_tbDefineNodeApprover (ApproveOrg_id);

CREATE OR REPLACE FUNCTION wf_validate_definenodeapprover_gateway()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    target_define_id varchar(40);
    target_version_no integer;
BEGIN
    target_define_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.DefineId ELSE NEW.DefineId END;
    target_version_no := CASE WHEN TG_OP = 'DELETE' THEN OLD.VersionNo ELSE NEW.VersionNo END;

    IF EXISTS (
        SELECT 1
        FROM WF_tbDefineNode
        WHERE DefineId = target_define_id
          AND VersionNo = target_version_no
          AND NodeCode = CASE WHEN TG_OP = 'DELETE' THEN OLD.NodeCode ELSE NEW.NodeCode END
          AND NodeType = 'Gateway'
    ) THEN
        RAISE EXCEPTION 'Gateway 節點不可配置簽核人';
    END IF;

    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE TRIGGER trg_wf_tbdefinenodeapprover_validate_gateway
BEFORE INSERT OR UPDATE OR DELETE ON WF_tbDefineNodeApprover
FOR EACH ROW
EXECUTE FUNCTION wf_validate_definenodeapprover_gateway();

-- ----------------------------------------------------------------------------
-- WF_tbDefineField（流程定義動態表單欄位表）
-- 每列為流程版本表單上的一個 PrimeVue 欄位；寬度以 12 分割格線設定。
-- Divider（分割線）僅供版面分段，以 FieldLabel 為標題；不收集資料（不寫 WF_ttProcessFormValue、不入 FormSnapshot／條件判斷），
-- 固定整列寬、非必填、無提示與預設值，且不可設為關卡可編輯欄位。
-- 版本發行後不可編輯，修改須新增下一個版本，由應用層控制（比照節點表）。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineField (
    DefineId       varchar(40)  NOT NULL,
    VersionNo      integer      NOT NULL,
    FieldCode      varchar(30)  NOT NULL,
    FieldLabel     varchar(100) NOT NULL,
    FieldType      varchar(20)  NOT NULL,
    DateMode       varchar(10),
    ColSpan        smallint     NOT NULL DEFAULT 12,
    ColSpanMd      smallint,
    ColSpanSm      smallint,
    MaxLength      smallint     NOT NULL DEFAULT 200,
    IsRequired     boolean      NOT NULL DEFAULT false,
    Placeholder    varchar(100),
    DefaultValue   varchar(200),
    MinValue       numeric,
    MaxValue       numeric,
    OptionTable    varchar(50),
    OptionItems    jsonb,
    SortSeq       integer      NOT NULL,
    update_dt      timestamp,
    update_user    varchar(20),
    insert_dt      timestamp    NOT NULL DEFAULT now(),
    insert_user    varchar(20),
    PRIMARY KEY (DefineId, VersionNo, FieldCode),
    CONSTRAINT fk_wf_tbdefinefield_process
        FOREIGN KEY (DefineId, VersionNo)
        REFERENCES WF_tbDefineProcess (DefineId, VersionNo),
    CONSTRAINT ck_wf_tbdefinefield_code CHECK (FieldCode ~ '^[A-Za-z0-9_]+$'),
    CONSTRAINT ck_wf_tbdefinefield_type
        CHECK (FieldType IN ('InputText', 'InputNumber', 'Select', 'MultiSelect', 'Textarea', 'DatePicker', 'FileUpload', 'Divider')),
    -- 分割線固定整列寬、非必填，無提示文字與預設值
    CONSTRAINT ck_wf_tbdefinefield_divider
        CHECK (
            FieldType <> 'Divider'
            OR (ColSpan = 12 AND ColSpanMd IS NULL AND ColSpanSm IS NULL AND NOT IsRequired AND Placeholder IS NULL AND DefaultValue IS NULL)
        ),
    CONSTRAINT ck_wf_tbdefinefield_datemode
        CHECK (
            (FieldType = 'DatePicker' AND DateMode IN ('Date', 'DateTime', 'Time'))
            OR (FieldType <> 'DatePicker' AND DateMode IS NULL)
        ),
    CONSTRAINT ck_wf_tbdefinefield_colspan CHECK (ColSpan BETWEEN 1 AND 12),
    CONSTRAINT ck_wf_tbdefinefield_colspanmd CHECK (ColSpanMd IS NULL OR ColSpanMd BETWEEN 1 AND 12),
    CONSTRAINT ck_wf_tbdefinefield_colspansm CHECK (ColSpanSm IS NULL OR ColSpanSm BETWEEN 1 AND 12),
    CONSTRAINT ck_wf_tbdefinefield_maxlength CHECK (MaxLength BETWEEN 1 AND 200),
    CONSTRAINT ck_wf_tbdefinefield_number
        CHECK (FieldType = 'InputNumber' OR (MinValue IS NULL AND MaxValue IS NULL)),
    CONSTRAINT ck_wf_tbdefinefield_minmax CHECK (MinValue IS NULL OR MaxValue IS NULL OR MinValue <= MaxValue),
    -- Select / MultiSelect：OptionTable 與 OptionItems 恰好擇一；其他類型兩者皆為 NULL
    CONSTRAINT ck_wf_tbdefinefield_options
        CHECK (
            (FieldType IN ('Select', 'MultiSelect') AND num_nonnulls(OptionTable, OptionItems) = 1)
            OR (FieldType NOT IN ('Select', 'MultiSelect') AND OptionTable IS NULL AND OptionItems IS NULL)
        ),
    -- OptionItems 須為非空 JSON 陣列；元素結構 {value, label} 與 value 唯一性由應用層驗證
    CONSTRAINT ck_wf_tbdefinefield_optionitems
        CHECK (
            OptionItems IS NULL
            OR CASE WHEN jsonb_typeof(OptionItems) = 'array' THEN jsonb_array_length(OptionItems) > 0 ELSE false END
        ),
    CONSTRAINT ck_wf_tbdefinefield_sortseq CHECK (SortSeq > 0),
    UNIQUE (DefineId, VersionNo, SortSeq)
);

COMMENT ON TABLE  WF_tbDefineField                IS '流程定義動態表單欄位表；已發行版本不得編輯，版本控制由應用層處理';
COMMENT ON COLUMN WF_tbDefineField.DefineId       IS '流程定義代碼 (PK，FK: WF_tbDefineProcess.DefineId；間接隸屬 WF_tbDefine)';
COMMENT ON COLUMN WF_tbDefineField.VersionNo      IS '流程版本號 (PK，FK: WF_tbDefineProcess.VersionNo)';
COMMENT ON COLUMN WF_tbDefineField.FieldCode      IS '欄位代碼 (PK)，同一流程版本下唯一；僅限英數與底線，作為表單資料 key';
COMMENT ON COLUMN WF_tbDefineField.FieldLabel     IS '欄位顯示名稱；Divider 時為分割線標題';
COMMENT ON COLUMN WF_tbDefineField.FieldType      IS '元件類型：InputText/InputNumber/Select/MultiSelect/Textarea/DatePicker/FileUpload/Divider(分割線，不收集資料)';
COMMENT ON COLUMN WF_tbDefineField.DateMode       IS '僅 DatePicker 必填：Date/DateTime/Time；其他類型為 NULL';
COMMENT ON COLUMN WF_tbDefineField.ColSpan        IS '桌面版寬度，佔 12 分割中的格數 (1~12)';
COMMENT ON COLUMN WF_tbDefineField.ColSpanMd      IS '平板寬度 (1~12)；NULL 時沿用 ColSpan';
COMMENT ON COLUMN WF_tbDefineField.ColSpanSm      IS '手機寬度 (1~12)；NULL 時預設 12';
COMMENT ON COLUMN WF_tbDefineField.MaxLength      IS '資料長度上限 (1~200)';
COMMENT ON COLUMN WF_tbDefineField.IsRequired     IS '是否必填';
COMMENT ON COLUMN WF_tbDefineField.Placeholder    IS '提示文字';
COMMENT ON COLUMN WF_tbDefineField.DefaultValue   IS '預設值（以字串保存，依 FieldType 解析；MultiSelect 為 JSON 陣列字串）';
COMMENT ON COLUMN WF_tbDefineField.MinValue       IS '僅 InputNumber：最小值';
COMMENT ON COLUMN WF_tbDefineField.MaxValue       IS '僅 InputNumber：最大值';
COMMENT ON COLUMN WF_tbDefineField.OptionTable    IS '僅 Select/MultiSelect：選項來源的資料庫資料表名稱；與 OptionItems 擇一，非 FK，由應用層白名單驗證';
COMMENT ON COLUMN WF_tbDefineField.OptionItems    IS '僅 Select/MultiSelect：自訂選項 JSON 陣列 [{"value":"A","label":"選項A"}]；與 OptionTable 擇一';
COMMENT ON COLUMN WF_tbDefineField.SortSeq        IS '表單顯示排序（由 1 起算），同一版本下唯一；依序排列並依 ColSpan 累計滿 12 自動換行';
COMMENT ON COLUMN WF_tbDefineField.update_dt      IS '更新時間';
COMMENT ON COLUMN WF_tbDefineField.update_user    IS '更新人員';
COMMENT ON COLUMN WF_tbDefineField.insert_dt      IS '新增時間';
COMMENT ON COLUMN WF_tbDefineField.insert_user    IS '新增人員';

-- ----------------------------------------------------------------------------
-- WF_tbDefineNodeField（流程定義關卡可編輯欄位表）
-- WF_tbDefineNode × WF_tbDefineField 對照表：某流程版本的某個 Approve 關卡可修改哪些表單欄位；
-- 無資料列的欄位在該關卡唯讀。兩組複合 FK 共用 (DefineId, VersionNo)，保證關卡與欄位屬於同一版本。
-- IsRequired 為本關卡同意（APPROVE/COORDINATE）時須有值，與 WF_tbDefineField.IsRequired（發起時必填）各自獨立。
-- 已發行版本不得編輯；建立新版本時與節點、欄位一併複製，由應用層控制。
-- 正式送出時複製至 WF_ttProcessNodeField（執行期快照）。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbDefineNodeField (
    DefineId     varchar(40) NOT NULL,
    VersionNo    integer     NOT NULL,
    NodeCode     varchar(20) NOT NULL,
    FieldCode    varchar(30) NOT NULL,
    IsRequired   boolean     NOT NULL DEFAULT false,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    PRIMARY KEY (DefineId, VersionNo, NodeCode, FieldCode),
    CONSTRAINT fk_wf_tbdefinenodefield_node
        FOREIGN KEY (DefineId, VersionNo, NodeCode)
        REFERENCES WF_tbDefineNode (DefineId, VersionNo, NodeCode),
    CONSTRAINT fk_wf_tbdefinenodefield_field
        FOREIGN KEY (DefineId, VersionNo, FieldCode)
        REFERENCES WF_tbDefineField (DefineId, VersionNo, FieldCode)
);

COMMENT ON TABLE  WF_tbDefineNodeField              IS '流程定義關卡可編輯欄位表；Approve 關卡可修改的表單欄位，無資料列者唯讀；已發行版本不得編輯';
COMMENT ON COLUMN WF_tbDefineNodeField.DefineId     IS '流程定義代碼 (PK，FK: WF_tbDefineNode / WF_tbDefineField)';
COMMENT ON COLUMN WF_tbDefineNodeField.VersionNo    IS '流程版本號 (PK，FK: WF_tbDefineNode / WF_tbDefineField)';
COMMENT ON COLUMN WF_tbDefineNodeField.NodeCode     IS '關卡代碼 (PK，FK: WF_tbDefineNode.NodeCode)；僅限 NodeType = Approve（trigger 檢查）';
COMMENT ON COLUMN WF_tbDefineNodeField.FieldCode    IS '可編輯的欄位代碼 (PK，FK: WF_tbDefineField.FieldCode)';
COMMENT ON COLUMN WF_tbDefineNodeField.IsRequired   IS '本關卡是否必填：true 時簽核人同意（APPROVE/COORDINATE）時該欄位須有值；與 WF_tbDefineField.IsRequired 各自獨立';
COMMENT ON COLUMN WF_tbDefineNodeField.update_dt    IS '更新時間';
COMMENT ON COLUMN WF_tbDefineNodeField.update_user  IS '更新人員';
COMMENT ON COLUMN WF_tbDefineNodeField.insert_dt    IS '新增時間';
COMMENT ON COLUMN WF_tbDefineNodeField.insert_user  IS '新增人員';

CREATE INDEX ix_wf_tbdefinenodefield_field ON WF_tbDefineNodeField (DefineId, VersionNo, FieldCode);

CREATE OR REPLACE FUNCTION wf_validate_definenodefield_nodetype()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM WF_tbDefineNode
        WHERE DefineId = NEW.DefineId
          AND VersionNo = NEW.VersionNo
          AND NodeCode = NEW.NodeCode
          AND NodeType = 'Approve'
    ) THEN
        RAISE EXCEPTION '僅 Approve 關卡可設定可編輯欄位';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM WF_tbDefineField
        WHERE DefineId = NEW.DefineId
          AND VersionNo = NEW.VersionNo
          AND FieldCode = NEW.FieldCode
          AND FieldType = 'Divider'
    ) THEN
        RAISE EXCEPTION '分割線 (Divider) 不收集資料，不可設為關卡可編輯欄位';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_wf_tbdefinenodefield_validate_nodetype
BEFORE INSERT OR UPDATE ON WF_tbDefineNodeField
FOR EACH ROW
EXECUTE FUNCTION wf_validate_definenodefield_nodetype();

-- ----------------------------------------------------------------------------
-- WF_ttProcess（流程實例表）
-- 每列是依某一已發行流程版本實際發起的一次簽核。流程樣板版本以
-- (DefineId, DefineVersionNo) 固定參照，避免日後切換目前版本影響既有實例。
-- CurrentNodeCode 的執行期關卡 FK 於 WF_ttProcessNode 建表後以 ALTER TABLE 補上
-- （詳見該表區塊），避免建表順序上的前向參照。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcess (
    DocType           varchar(4)   NOT NULL DEFAULT 'WF',
    OrgCode           varchar(10)  NOT NULL DEFAULT '',
    PeriodKey         varchar(8)   NOT NULL,
    Seq               integer      NOT NULL,
    Id                varchar(40)  GENERATED ALWAYS AS
                                       (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                    || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    DefineId          varchar(40)  NOT NULL,
    DefineVersionNo   integer      NOT NULL,
    BizTableName      varchar(100),
    BizDataId         varchar(50),
    BizDocNo          varchar(50),
    Subject           varchar(200) NOT NULL,
    Content           text,
    InitiatorUser_No  varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    InitiatorOrg_id   integer      REFERENCES SYS_tbOrg (Id),
    CurrentNodeCode   varchar(20),
    ProcessStatus     varchar(20)  NOT NULL DEFAULT 'DRAFT',
    StartTime         timestamp,
    EndTime           timestamp,
    update_dt         timestamp,
    update_user       varchar(20),
    insert_dt         timestamp    NOT NULL DEFAULT now(),
    insert_user       varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_wf_ttprocess_doctype CHECK (DocType = 'WF'),
    CONSTRAINT ck_wf_ttprocess_status
        CHECK (ProcessStatus IN ('DRAFT', 'IN_PROGRESS', 'APPROVED', 'WITHDRAWN')),
    CONSTRAINT ck_wf_ttprocess_initiatororg
        CHECK (ProcessStatus = 'DRAFT' OR InitiatorOrg_id IS NOT NULL),
    CONSTRAINT fk_wf_ttprocess_issuedserial
        FOREIGN KEY (DocType, OrgCode, PeriodKey, Seq)
        REFERENCES SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT fk_wf_ttprocess_defineversion
        FOREIGN KEY (DefineId, DefineVersionNo)
        REFERENCES WF_tbDefineProcess (DefineId, VersionNo),
    UNIQUE (Id)
);

COMMENT ON TABLE  WF_ttProcess                        IS '流程實例表';
COMMENT ON COLUMN WF_ttProcess.DocType                 IS '業務／單據類型碼 (PK)，固定為 WF';
COMMENT ON COLUMN WF_ttProcess.OrgCode                 IS '組織／部門代碼 (PK)，取自 SYS_tbOrg.SysCode';
COMMENT ON COLUMN WF_ttProcess.PeriodKey               IS '日期序列碼 (PK)，格式 YYYYMMDD';
COMMENT ON COLUMN WF_ttProcess.Seq                     IS '動態流水號 (PK)';
COMMENT ON COLUMN WF_ttProcess.Id                      IS 'DocType-OrgCode-PeriodKey-Seq，由前四欄自動計算產生（Seq 補零 4 碼、空 OrgCode 省略該段），並建立 UNIQUE 約束；展示用衍生欄位，非本表 PK';
COMMENT ON COLUMN WF_ttProcess.DefineId                IS '關聯使用的流程定義代碼 (複合 FK: WF_tbDefineProcess.DefineId)';
COMMENT ON COLUMN WF_ttProcess.DefineVersionNo         IS '關聯使用的流程版本號 (複合 FK: WF_tbDefineProcess.VersionNo)';
COMMENT ON COLUMN WF_ttProcess.BizTableName            IS '綁定的業務系統／表名；由程式碼定義，非資料庫 FK';
COMMENT ON COLUMN WF_ttProcess.BizDataId               IS '綁定的業務資料主鍵 ID，以文字儲存；同一業務單據的簽核中鎖檔與防止重複送簽由應用層處理';
COMMENT ON COLUMN WF_ttProcess.BizDocNo                IS '業務單號';
COMMENT ON COLUMN WF_ttProcess.Subject                 IS '簽核主旨';
COMMENT ON COLUMN WF_ttProcess.Content                 IS '簽核內容／申請正文；保存主旨以外的詳細說明';
COMMENT ON COLUMN WF_ttProcess.InitiatorUser_No        IS '發起人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_ttProcess.InitiatorOrg_id         IS '發起部門 (FK: SYS_tbOrg.Id)；正式送出時從發起人有效任職中選定（預設主要任職），為 INITIATOR_MGR/INITIATOR_UPPER_MGR 解析原點；非 DRAFT 必填，送出後不得變更';
COMMENT ON COLUMN WF_ttProcess.CurrentNodeCode         IS '目前停留的執行期關卡代碼；草稿為 NULL；分流期間指向合流 Gateway，各分支進度以 WF_ttProcessNode.NodeStatus 表示 (與 Id 組成 FK: WF_ttProcessNode.(Id, NodeCode))';
COMMENT ON COLUMN WF_ttProcess.ProcessStatus           IS '流程總狀態：DRAFT/IN_PROGRESS/APPROVED/WITHDRAWN；狀態轉換由應用層維護';
COMMENT ON COLUMN WF_ttProcess.StartTime                IS 'DRAFT 時為 NULL；進入 IN_PROGRESS 時由應用層寫入';
COMMENT ON COLUMN WF_ttProcess.EndTime                  IS '進入 APPROVED 或 WITHDRAWN 時由應用層寫入';
COMMENT ON COLUMN WF_ttProcess.update_dt                IS '更新時間';
COMMENT ON COLUMN WF_ttProcess.update_user              IS '更新人員';
COMMENT ON COLUMN WF_ttProcess.insert_dt                IS '新增時間';
COMMENT ON COLUMN WF_ttProcess.insert_user              IS '新增人員';

CREATE INDEX ix_wf_ttprocess_defineversion ON WF_ttProcess (DefineId, DefineVersionNo);
CREATE INDEX ix_wf_ttprocess_initiatoruserno ON WF_ttProcess (InitiatorUser_No);
CREATE INDEX ix_wf_ttprocess_initiatororgid   ON WF_ttProcess (InitiatorOrg_id);
CREATE INDEX ix_wf_ttprocess_status          ON WF_ttProcess (ProcessStatus);
-- 僅供應用層檢查同一業務單據是否已有進行中的流程；不建立唯一約束。
CREATE INDEX ix_wf_ttprocess_bizdata         ON WF_ttProcess (BizTableName, BizDataId);
CREATE INDEX ix_wf_ttprocess_currentnode     ON WF_ttProcess (CurrentNodeCode);

-- ----------------------------------------------------------------------------
-- WF_ttProcessFormValue（流程實例表單資料表）
-- 以 key/value 保存簽核發起時填寫的動態表單資料；欄位定義來自該實例所用流程版本的
-- WF_tbDefineField。FieldCode 不建 FK（定義表 PK 含版本），由應用層驗證；
-- 送出（IN_PROGRESS）後資料鎖定，由應用層控制；例外一：簽核人可於 APPROVE/COORDINATE 的同一交易內，
-- 修改該關卡 WF_ttProcessNodeField 授權的欄位（後端比對其他欄位不得變動，FormSnapshot 保存修改後內容，
-- 之後退件不還原）；例外二：流程停在 Initiator（發起人處理）關卡（正常到達或退件），或被退件至 Start 關卡，且該關卡
-- NodeStatus = 'PENDING' 時，發起人可修改表單內容，並與 SUBMIT 事件在同一交易完成（重新驗證、覆寫本表，
-- SUBMIT 的 FormSnapshot 保存修改後內容）；不支援暫存修改、稍後再送。本表只保存最新送出內容，修改前內容由先前事件的
-- FormSnapshot 保留。外部業務單據（BizTableName/BizDataId）是否開放修改由各業務系統決定。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessFormValue (
    Id           varchar(40)  NOT NULL REFERENCES WF_ttProcess (Id) ON DELETE CASCADE,
    FieldCode    varchar(30)  NOT NULL,
    FieldValue   varchar(200),
    FieldText    varchar(200),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    PRIMARY KEY (Id, FieldCode)
);

COMMENT ON TABLE  WF_ttProcessFormValue              IS '流程實例表單資料表；key/value 保存發起簽核時填寫的動態表單資料';
COMMENT ON COLUMN WF_ttProcessFormValue.Id           IS '所屬流程實例鍵 (PK，FK: WF_ttProcess.Id)';
COMMENT ON COLUMN WF_ttProcessFormValue.FieldCode    IS '欄位代碼／Key (PK)，對應 WF_tbDefineField.FieldCode；由應用層驗證';
COMMENT ON COLUMN WF_ttProcessFormValue.FieldValue   IS '欄位值／Value；一律以字串保存，長度不超過 200';
COMMENT ON COLUMN WF_ttProcessFormValue.FieldText    IS '僅 Select/MultiSelect：送出當下的選項顯示文字（MultiSelect 以「、」串接）；其他類型為 NULL';
COMMENT ON COLUMN WF_ttProcessFormValue.insert_dt    IS '新增時間';
COMMENT ON COLUMN WF_ttProcessFormValue.insert_user  IS '新增人員';
COMMENT ON COLUMN WF_ttProcessFormValue.update_dt    IS '更新時間（DRAFT 階段、發起人於 Initiator 關卡或退件至 Start 關卡修改送出時，或簽核人依 WF_ttProcessNodeField 修改並同意時更新）';
COMMENT ON COLUMN WF_ttProcessFormValue.update_user  IS '更新人員';

-- ----------------------------------------------------------------------------
-- WF_ttProcessNode（執行期關卡節點/狀態表）
-- 正式送出時由 WF_tbDefineNode 逐筆複製而來的快照（NodeName/NodeType/
-- TimeoutDays/TimeoutAction/IsDigitalSignature/ConditionJson 等皆為複製當下的樣子，本表不對 WF_tbDefineNode
-- 建立實體 FK，避免樣板日後異動回溯影響已執行/已完成的流程實例）。
-- 前加簽(PRE_ADD)/會辦(COORDINATE，取代原後加簽)/轉簽(TRANSFER) 動態插入新關卡列（IsDynamicNode = true）：
-- 前加簽 A-B → (加簽)-A-B，同一交易先插入加簽節點（取 A 原 PrevNodeCode，A 改指向加簽節點），再由 A 寫入 ADD_SIGN 事件
-- （WF_ttProcessSign.RejectToNodeCode 的 FK 非延遲檢查，加簽節點須先存在）並依退件規則
-- 退回加簽節點，加簽完成後 A 以新一輪重新簽核；會辦 A-B → A-(會辦)-B，A 寫入 COORDINATE 事件（視同同意），
-- 會辦節點插在 A 下游並改寫後繼關卡的 PrevNodeCode；並行加簽不插入新關卡列，
-- 只在既有關卡下的 WF_ttProcessNodeApprover 新增規則並將人員加入該輪 WF_ttProcessNodeAssignee，
-- 並將該關卡的 ApproveMode 改為 AndSign。各動態節點的簽核對象一律寫入 WF_ttProcessNodeApprover。
-- 動態節點一經寫入即為正式路徑：退件重走時不刪除、不還原（節點列、PrevNodeCode 結構及其簽核規則皆保留），
-- 僅依退件規則重設 NodeStatus/CompleteTime，重走時依保留的規則解析新一輪簽核人員。
-- 轉簽：插入 NodeType='TRANSFER' 節點於原關卡下游；原關卡改為 NodeType='Notify'（ApproveMode=NULL、
-- IsDigitalSignature=false、NodeStatus=APPROVED），其規則列保留作為被知會對象。退件重走時原關卡依知會節點行為
-- 通知原簽核人（寫 NOTIFY 事件與知會列）後直接 APPROVED，由轉簽節點的轉簽對象簽核。
-- Notify 節點到達時：依規則通知、不寫 PENDING、不等待，同一交易以新 RoundId 寫入系統 NOTIFY 事件及各被知會人的
-- WF_ttProcessSignNotify 列，設為 APPROVED 並推進；解析為零人時改寫 SKIP、不寫 NOTIFY；退件重走再次到達時重新知會。
-- RejectNotify 節點前進到達時不通知，直接 APPROVED 並推進；作為退件最終退回目標時，於退件交易知會其被知會對象
-- （零人不通知、不改退回 Start；有人時寫 NOTIFY 事件與知會列），設為 APPROVED，於重設完成後依前進規則自其下一節點推進。
-- 轉簽／前加簽／會辦節點（TRANSFER/PRE_ADD/COORDINATE）的簽核人只能同意或退件，不得轉簽、前加簽、會辦或並行加簽（應用層依 NodeType 判斷）；
-- 條件分歧分支起點（上一關為 Condition）不得前加簽；AndSign 多人各自會辦時，新會辦節點一律插為原關卡的直接下一關，先前的會辦節點往後推；
-- 僅 NodeType='Approve' 的關卡可發動轉簽／前加簽／會辦／並行加簽；前加簽、會辦對象須解析至少一人，並行加簽對象排除本輪既有席位後須至少一人，否則拒絕；
-- 多人關卡（本輪 Assignee 超過一人）禁用轉簽，由應用層拒絕。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessNode (
    Id              varchar(40)  NOT NULL REFERENCES WF_ttProcess (Id),
    NodeCode        varchar(20)  NOT NULL,
    NodeName        varchar(100) NOT NULL,
    PrevNodeCode    varchar(20),
    RejectNodeCode  varchar(20),
    NodeSeq         integer      NOT NULL,
    NodeType        varchar(20)  NOT NULL,
    ApproveMode     varchar(20),
    TimeoutDays     integer      NOT NULL DEFAULT 7,
    TimeoutAction   varchar(20)  DEFAULT 'RETURN_TO_INITIATOR',
    IsDigitalSignature boolean   NOT NULL DEFAULT false,
    ConditionJson   jsonb,
    IsDynamicNode   boolean      NOT NULL DEFAULT false,
    NodeStatus      varchar(20)  NOT NULL DEFAULT 'WAITING',
    GeneratedTime   timestamp    NOT NULL DEFAULT now(),
    CompleteTime    timestamp,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp    NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    PRIMARY KEY (Id, NodeCode),
    CONSTRAINT ck_wf_ttprocessnode_nodecode CHECK (NodeCode ~ '^[A-Z]{1,2}$'),
    CONSTRAINT ck_wf_ttprocessnode_nodeseq CHECK (NodeSeq > 0),
    CONSTRAINT ck_wf_ttprocessnode_nodetype
        CHECK (NodeType IN ('Start', 'Approve', 'Notify', 'Gateway', 'Condition', 'Initiator', 'RejectNotify', 'End', 'PRE_ADD', 'COORDINATE', 'TRANSFER')),
    CONSTRAINT ck_wf_ttprocessnode_approvemode
        CHECK (
            (NodeType IN ('Approve', 'PRE_ADD', 'COORDINATE', 'TRANSFER') AND ApproveMode IN ('Single', 'AndSign', 'OrSign'))
            OR (NodeType IN ('Start', 'Notify', 'Gateway', 'Condition', 'Initiator', 'RejectNotify', 'End') AND ApproveMode IS NULL)
        ),
    CONSTRAINT ck_wf_ttprocessnode_timeoutdays CHECK (TimeoutDays > 0),
    CONSTRAINT ck_wf_ttprocessnode_timeoutaction
        CHECK (TimeoutAction IS NULL OR TimeoutAction IN ('RETURN_TO_INITIATOR', 'FORWARD_TO_SUPERIOR', 'AUTO_APPROVE_NEXT')),
    -- Start/Initiator 由發起人處理、RejectNotify 不會停在 PENDING，逾時設定皆不適用
    CONSTRAINT ck_wf_ttprocessnode_initiator_timeout
        CHECK (NodeType NOT IN ('Start', 'Initiator', 'RejectNotify') OR TimeoutAction IS NULL),
    CONSTRAINT ck_wf_ttprocessnode_isdigitalsignature
        CHECK (NodeType IN ('Approve', 'PRE_ADD', 'COORDINATE', 'TRANSFER') OR IsDigitalSignature = false),
    -- 條件分歧必須有條件 JSON 物件（rules/default 結構與目標分支由應用層驗證）；其他節點不得填寫
    CONSTRAINT ck_wf_ttprocessnode_conditionjson
        CHECK (
            (NodeType = 'Condition' AND ConditionJson IS NOT NULL AND jsonb_typeof(ConditionJson) = 'object')
            OR (NodeType <> 'Condition' AND ConditionJson IS NULL)
        ),
    -- WAITING：已複製但流程尚未抵達（退件重走時亦改回）；PENDING：已輪到、等待處理（分流時可同時有多筆）
    -- 退件不另設節點狀態，以 WF_ttProcessSign 歷程為準
    CONSTRAINT ck_wf_ttprocessnode_nodestatus
        CHECK (NodeStatus IN ('WAITING', 'PENDING', 'APPROVED', 'SKIPPED', 'WITHDRAWN')),
    UNIQUE (Id, NodeSeq)
);

COMMENT ON TABLE  WF_ttProcessNode                  IS '執行期關卡節點/狀態表';
COMMENT ON COLUMN WF_ttProcessNode.Id               IS '所屬流程實例鍵 (PK，FK: WF_ttProcess.Id)';
COMMENT ON COLUMN WF_ttProcessNode.NodeCode         IS '關卡代碼 (PK)；簽核發起前複製自 WF_tbDefineNode.NodeCode，執行期動態插入的關卡則另行產生新代碼，格式同樣為 A~ZZ';
COMMENT ON COLUMN WF_ttProcessNode.NodeName         IS '關卡顯示名稱（複製自樣板，或加簽/會辦時填入）';
COMMENT ON COLUMN WF_ttProcessNode.PrevNodeCode     IS '上一流程節點；同一流程實例的另一個 NodeCode，起始關卡為 NULL；多個節點可共用同一父節點形成平行分支';
COMMENT ON COLUMN WF_ttProcessNode.RejectNodeCode   IS '退回流程節點；同一流程實例的另一個 NodeCode；複製自樣板；加簽/會辦/轉簽插入的動態節點沿用原節點的 RejectNodeCode；必須為本關卡的上游節點（應用層驗證）；NULL 時預設退回 Start；退件當下目標不是有人簽的關卡（如已轉簽改為 Notify、Gateway、Condition）時改退回 Start；RejectNotify 例外，知會後從其下一節點重新推進';
COMMENT ON COLUMN WF_ttProcessNode.NodeSeq          IS '拓撲排序快取；由系統依 PrevNodeCode 與流程圖計算後填入';
COMMENT ON COLUMN WF_ttProcessNode.NodeType         IS '節點行為／流程控制類型；設計期快照為 Start/Approve/Notify/Gateway/Condition/Initiator/RejectNotify/End，執行期動態插入的前加簽/會辦（取代原後加簽）/轉簽另為 PRE_ADD/COORDINATE/TRANSFER（並行加簽不插入新關卡，無對應值）';
COMMENT ON COLUMN WF_ttProcessNode.ApproveMode      IS '決策／過關規則；Approve/PRE_ADD/COORDINATE/TRANSFER 僅允許 Single/AndSign/OrSign，其他節點為 NULL';
COMMENT ON COLUMN WF_ttProcessNode.TimeoutDays      IS '逾時天數（複製自樣板，或加簽/會辦動作指定）';
COMMENT ON COLUMN WF_ttProcessNode.TimeoutAction    IS '逾時處理類型：NULL(不動作)/RETURN_TO_INITIATOR(退回 Start)/FORWARD_TO_SUPERIOR/AUTO_APPROVE_NEXT；NULL 時逾時不自動處理、不寫入 TIMEOUT 事件；Start/Initiator/RejectNotify 逾時設定不適用，必須為 NULL（CHECK）';
COMMENT ON COLUMN WF_ttProcessNode.IsDigitalSignature IS '是否數位簽章（複製自樣板，或加簽/會辦/轉簽動作指定）；true 時同意/退件/會辦事件須寫入 WF_ttProcessSign.Signature；僅 Approve/PRE_ADD/COORDINATE/TRANSFER 可為 true';
COMMENT ON COLUMN WF_ttProcessNode.ConditionJson    IS '條件分歧規則 (jsonb)，複製自樣板；僅 NodeType=Condition 必填，其他節點為 NULL；引擎依表單值 (WF_ttProcessFormValue) 判斷走向，未選取的分支設為 SKIPPED';
COMMENT ON COLUMN WF_ttProcessNode.IsDynamicNode    IS '是否為執行期臨時動態插入的節點（true＝簽核發起後因前加簽/會辦/轉簽新增，非樣板原有關卡）';
COMMENT ON COLUMN WF_ttProcessNode.NodeStatus       IS '節點簽核狀態：WAITING(尚未抵達)/PENDING(待處理)/APPROVED/SKIPPED/WITHDRAWN；整批複製時預設 WAITING，流程抵達時改為 PENDING；退件時退回目標下游節點改回 WAITING；撤回時 PENDING/WAITING 改為 WITHDRAWN；分流時各分支進度以本欄表示，可同時有多筆 PENDING';
COMMENT ON COLUMN WF_ttProcessNode.GeneratedTime    IS '生成時間（簽核發起時整批複製，或加簽/會辦時單筆產生的時間）';
COMMENT ON COLUMN WF_ttProcessNode.CompleteTime     IS '完成時間（進入 APPROVED/SKIPPED/WITHDRAWN 等終態的時間）；WAITING/PENDING 時為 NULL，退件改回 WAITING 時清空';
COMMENT ON COLUMN WF_ttProcessNode.update_dt        IS '更新時間';
COMMENT ON COLUMN WF_ttProcessNode.update_user      IS '更新人員';
COMMENT ON COLUMN WF_ttProcessNode.insert_dt        IS '新增時間';
COMMENT ON COLUMN WF_ttProcessNode.insert_user      IS '新增人員';

ALTER TABLE WF_ttProcessNode
    ADD CONSTRAINT fk_wf_ttprocessnode_prevnode
    FOREIGN KEY (Id, PrevNodeCode)
    REFERENCES WF_ttProcessNode (Id, NodeCode)
    DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE WF_ttProcessNode
    ADD CONSTRAINT fk_wf_ttprocessnode_rejectnode
    FOREIGN KEY (Id, RejectNodeCode)
    REFERENCES WF_ttProcessNode (Id, NodeCode)
    DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX ix_wf_ttprocessnode_status      ON WF_ttProcessNode (NodeStatus);
CREATE INDEX ix_wf_ttprocessnode_isdynamic   ON WF_ttProcessNode (IsDynamicNode);
CREATE INDEX ix_wf_ttprocessnode_prevnode    ON WF_ttProcessNode (Id, PrevNodeCode);

-- WF_ttProcess.CurrentNodeCode 的執行期關卡 FK：WF_ttProcessNode 建表後才能補上，
-- 避免建表順序上的前向參照（比照 CAL_tbCalendar.Resource_id 的處理方式）。
ALTER TABLE WF_ttProcess
    ADD CONSTRAINT fk_wf_ttprocess_currentnode
    FOREIGN KEY (Id, CurrentNodeCode)
    REFERENCES WF_ttProcessNode (Id, NodeCode)
    DEFERRABLE INITIALLY DEFERRED;

-- ----------------------------------------------------------------------------
-- WF_ttProcessGatewayGroup / WF_ttProcessGatewayGroupNode
-- 正式送出時複製設計期群組與等待端點，作為此流程實例的固定快照。
-- 每個群組至少須複製一筆等待端點；動態新增分支須同步更新等待清單，
-- 且不可與 Gateway 放行競爭。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessGatewayGroup (
    Id               varchar(40) NOT NULL REFERENCES WF_ttProcess (Id) ON DELETE CASCADE,
    GatewayGroupCode varchar(20) NOT NULL,
    SplitNodeCode    varchar(20) NOT NULL,
    GatewayNodeCode  varchar(20) NOT NULL,
    JoinMode         varchar(20) NOT NULL,
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    PRIMARY KEY (Id, GatewayGroupCode),
    CONSTRAINT ck_wf_ttprocessgatewaygroup_joinmode CHECK (JoinMode IN ('AND', 'XOR')),
    CONSTRAINT ck_wf_ttprocessgatewaygroup_nodes CHECK (SplitNodeCode <> GatewayNodeCode),
    CONSTRAINT fk_wf_ttprocessgatewaygroup_split
        FOREIGN KEY (Id, SplitNodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    CONSTRAINT fk_wf_ttprocessgatewaygroup_gateway
        FOREIGN KEY (Id, GatewayNodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    UNIQUE (Id, SplitNodeCode),
    UNIQUE (Id, GatewayNodeCode)
);

COMMENT ON TABLE  WF_ttProcessGatewayGroup IS '流程實例 Gateway 群組快照表；記錄分流 X、合流 Y 與合流規則';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.Id IS '所屬流程實例鍵 (PK，FK: WF_ttProcess.Id)';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.GatewayGroupCode IS 'Gateway 群組代碼 (PK)，複製自流程版本';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.SplitNodeCode IS '分流開始節點 X (FK: WF_ttProcessNode)；AND 時為 Gateway，XOR 時為 Condition';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.GatewayNodeCode IS '合流 Gateway Y (FK: WF_ttProcessNode)';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.JoinMode IS '合流規則快照：AND(平行分流)/XOR(擇一合流)';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.insert_dt IS '建立時間';
COMMENT ON COLUMN WF_ttProcessGatewayGroup.insert_user IS '建立人員';

CREATE TABLE WF_ttProcessGatewayGroupNode (
    Id               varchar(40) NOT NULL,
    GatewayGroupCode varchar(20) NOT NULL,
    NodeCode         varchar(20) NOT NULL,
    WaitNodeSeq      integer     NOT NULL,
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    PRIMARY KEY (Id, GatewayGroupCode, NodeCode),
    CONSTRAINT ck_wf_ttprocessgatewaygroupnode_waitnodeseq CHECK (WaitNodeSeq > 0),
    CONSTRAINT fk_wf_ttprocessgatewaygroupnode_group
        FOREIGN KEY (Id, GatewayGroupCode)
        REFERENCES WF_ttProcessGatewayGroup (Id, GatewayGroupCode)
        ON DELETE CASCADE,
    CONSTRAINT fk_wf_ttprocessgatewaygroupnode_node
        FOREIGN KEY (Id, NodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    UNIQUE (Id, GatewayGroupCode, WaitNodeSeq)
);

COMMENT ON TABLE  WF_ttProcessGatewayGroupNode IS '流程實例 Gateway 等待節點快照表；記錄 Y 合流前必須完成的分支末端節點';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.Id IS '所屬流程實例鍵 (PK，組成 FK: WF_ttProcessGatewayGroup)';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.GatewayGroupCode IS 'Gateway 群組代碼 (PK，FK: WF_ttProcessGatewayGroup)';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.NodeCode IS 'Y 合流前等待完成的節點 (PK，FK: WF_ttProcessNode)；例如 A2/B/C2';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.WaitNodeSeq IS '等待節點列舉順序；同群組唯一，不代表流程先後';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.insert_dt IS '建立時間';
COMMENT ON COLUMN WF_ttProcessGatewayGroupNode.insert_user IS '建立人員';

CREATE INDEX ix_wf_ttprocessgatewaygroupnode_node
    ON WF_ttProcessGatewayGroupNode (Id, NodeCode);

-- ----------------------------------------------------------------------------
-- WF_ttProcessNodeApprover（執行期關卡簽核規則表）
-- WF_ttProcessNode 的子表，保存流程實例各關卡「應該由誰簽」的規則（對象類型同 WF_tbDefineNodeApprover）。
-- 正式送出時與 WF_ttProcessNode 同一交易，自 WF_tbDefineNodeApprover 複製為 Source='TEMPLATE'（快照，不 FK 至樣板）；
-- 前加簽/會辦/轉簽/並行加簽於同一交易新增規則列（Source 記錄來源；前加簽只為加簽節點寫入 PRE_ADD 規則，原關卡規則不變，加簽完成後原關卡依原規則重新簽核）。
-- 關卡每次到達時只讀本表 IsActive = true 的規則，依 WF_tbDefineNodeApprover 的解析規則以到達當下人事資料解析，
-- 去重後以同一 RoundId 寫入 WF_ttProcessNodeAssignee；合併後為零人時以系統 SKIP 事件跳過該節點。資料列不刪除，只能由應用層將 IsActive 改為 false。
-- 退件重走時動態節點保留，其規則亦隨節點保留且維持有效。
-- PARALLEL_ADD 規則持續有效，之後每一輪都需簽核；轉簽時原關卡改為 Notify，其規則列保留作為被知會對象，
-- 由轉簽節點（NodeType='TRANSFER'）的轉簽對象簽核。
-- 動態節點可指定的對象類型與 WF_tbDefineNodeApprover 相同（USER/INITIATOR_MGR/INITIATOR_UPPER_MGR/ORG_RANK/ORG_MGR/ORG_ALL），擴充時兩表須同步。
-- Start/Initiator/Gateway/Condition/End 不配置規則（Start/Initiator 指派人員固定為發起人，直接寫入 Assignee）。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessNodeApprover (
    Id              varchar(40) NOT NULL,
    NodeCode        varchar(20) NOT NULL,
    ApproverSeq     integer     NOT NULL,
    ApproverType    varchar(20) NOT NULL,
    ApproveUser_No  varchar(20) REFERENCES SYS_tbUser (User_No),
    ApproveOrg_id   integer     REFERENCES SYS_tbOrg (Id),
    ApproveRank_id  integer     REFERENCES SYS_tcRank (Id),
    ApproveOrgLevel smallint,
    Source          varchar(20) NOT NULL,
    IsActive        boolean     NOT NULL DEFAULT true,
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    PRIMARY KEY (Id, NodeCode, ApproverSeq),
    CONSTRAINT ck_wf_ttprocessnodeapprover_seq CHECK (ApproverSeq > 0),
    CONSTRAINT ck_wf_ttprocessnodeapprover_approvertype
        CHECK (ApproverType IN ('USER', 'INITIATOR_MGR', 'INITIATOR_UPPER_MGR', 'ORG_RANK', 'ORG_MGR', 'ORG_ALL')),
    CONSTRAINT ck_wf_ttprocessnodeapprover_target
        CHECK (
            (ApproverType = 'USER'                AND ApproveUser_No IS NOT NULL AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
         OR (ApproverType = 'INITIATOR_MGR'       AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
         OR (ApproverType = 'INITIATOR_UPPER_MGR' AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NULL     AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NOT NULL)
         OR (ApproverType = 'ORG_RANK'            AND ApproveUser_No IS NULL     AND ApproveOrg_id IS NOT NULL AND ApproveRank_id IS NOT NULL AND ApproveOrgLevel IS NULL)
         OR (ApproverType IN ('ORG_MGR', 'ORG_ALL') AND ApproveUser_No IS NULL   AND ApproveOrg_id IS NOT NULL AND ApproveRank_id IS NULL     AND ApproveOrgLevel IS NULL)
        ),
    CONSTRAINT ck_wf_ttprocessnodeapprover_orglevel CHECK (ApproveOrgLevel BETWEEN 1 AND 7),
    CONSTRAINT ck_wf_ttprocessnodeapprover_source
        CHECK (Source IN ('TEMPLATE', 'PRE_ADD', 'COORDINATE', 'TRANSFER', 'PARALLEL_ADD')),
    CONSTRAINT fk_wf_ttprocessnodeapprover_node
        FOREIGN KEY (Id, NodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode)
);

COMMENT ON TABLE  WF_ttProcessNodeApprover                 IS '執行期關卡簽核規則表；樣板規則快照加上執行期加簽/會辦/轉簽/並行加簽新增的規則；關卡到達時由本表解析寫入 WF_ttProcessNodeAssignee';
COMMENT ON COLUMN WF_ttProcessNodeApprover.Id              IS '所屬流程實例鍵 (PK，與 NodeCode 組成 FK: WF_ttProcessNode.(Id, NodeCode))';
COMMENT ON COLUMN WF_ttProcessNodeApprover.NodeCode        IS '關卡代碼 (PK)';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproverSeq     IS '規則序號 (PK)，同一關卡下由 1 起算；僅代表資料列識別，不代表簽核順序；樣板規則沿用原序號，執行期新增者接續取號';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproverType      IS '簽核（Notify/RejectNotify 時為被知會）對象類型：USER/INITIATOR_MGR(發起人主管)/INITIATOR_UPPER_MGR(發起部門往上某級主管)/ORG_RANK(某部門職級)/ORG_MGR(某部門主管)/ORG_ALL(某部門全體)';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproveUser_No    IS 'USER 時必填：指定人員 (FK: SYS_tbUser.User_No)；其他類型為 NULL';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproveOrg_id     IS 'ORG_RANK/ORG_MGR/ORG_ALL 時必填：指定部門 (FK: SYS_tbOrg.Id)，僅該部門本身、不含下層單位';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproveRank_id    IS 'ORG_RANK 時必填：指定職級 (FK: SYS_tcRank.Id)，完全相符';
COMMENT ON COLUMN WF_ttProcessNodeApprover.ApproveOrgLevel    IS 'INITIATOR_UPPER_MGR 時必填：目標單位層級，對應 SYS_tbOrg.OrgLevel（1=董事長級、2=總經理級、3=副總經理級、4=處級（處／稽核室）、5=課級（課／廠／中心）、6=組級（組／段）、7=股級），CHECK 1~7';
COMMENT ON COLUMN WF_ttProcessNodeApprover.Source          IS '規則來源：TEMPLATE(樣板複製)/PRE_ADD(前加簽)/COORDINATE(會辦)/TRANSFER(轉簽)/PARALLEL_ADD(並行加簽)';
COMMENT ON COLUMN WF_ttProcessNodeApprover.IsActive        IS '規則是否有效；失效規則保留不刪除，關卡到達時只解析有效規則';
COMMENT ON COLUMN WF_ttProcessNodeApprover.update_dt       IS '更新時間（規則失效時寫入）';
COMMENT ON COLUMN WF_ttProcessNodeApprover.update_user     IS '更新人員（規則失效時寫入；系統自動失效時為 NULL）';
COMMENT ON COLUMN WF_ttProcessNodeApprover.insert_dt       IS '新增時間';
COMMENT ON COLUMN WF_ttProcessNodeApprover.insert_user     IS '新增人員（執行加簽/會辦/轉簽者；正式送出複製樣板時為發起人）';

-- 同一關卡的有效規則不得重複（依對象類型及各對象欄位）
CREATE UNIQUE INDEX ux_wf_ttprocessnodeapprover_active_target
        ON WF_ttProcessNodeApprover (Id, NodeCode, ApproverType,
            COALESCE(ApproveUser_No, ''), COALESCE(ApproveOrg_id, 0),
            COALESCE(ApproveRank_id, 0), COALESCE(ApproveOrgLevel, 0))
        WHERE IsActive;
CREATE INDEX ix_wf_ttprocessnodeapprover_approveuserno ON WF_ttProcessNodeApprover (ApproveUser_No);
CREATE INDEX ix_wf_ttprocessnodeapprover_approveorgid  ON WF_ttProcessNodeApprover (ApproveOrg_id);

CREATE OR REPLACE FUNCTION wf_validate_processnodeapprover_nodetype()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM WF_ttProcessNode
        WHERE Id = NEW.Id
          AND NodeCode = NEW.NodeCode
          AND NodeType IN ('Start', 'Initiator', 'Gateway', 'Condition', 'End')
    ) THEN
        RAISE EXCEPTION 'Start/Initiator/Gateway/Condition/End 節點不可配置簽核規則';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_wf_ttprocessnodeapprover_validate_nodetype
BEFORE INSERT OR UPDATE ON WF_ttProcessNodeApprover
FOR EACH ROW
EXECUTE FUNCTION wf_validate_processnodeapprover_nodetype();

-- ----------------------------------------------------------------------------
-- WF_ttProcessNodeField（執行期關卡可編輯欄位表）
-- WF_ttProcessNode 的子表；正式送出時由 WF_tbDefineNodeField 複製為 Source='TEMPLATE'（快照，不 FK 至定義表）。
-- 轉簽插入 TRANSFER 節點時，同一交易將原關卡的資料列複製到轉簽節點（Source='TRANSFER'）；
-- 前加簽（PRE_ADD）/會辦（COORDINATE）節點不可修改表單，不寫入本表；並行加簽沿用同一關卡設定。
-- 簽核人只能在 APPROVE/COORDINATE 的同一交易內修改本表授權的欄位（規則見 WF_ttProcessFormValue）。
-- FieldCode 比照 WF_ttProcessFormValue 不建 FK，由應用層驗證。資料列寫入後不更新、不刪除。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessNodeField (
    Id           varchar(40) NOT NULL,
    NodeCode     varchar(20) NOT NULL,
    FieldCode    varchar(30) NOT NULL,
    IsRequired   boolean     NOT NULL DEFAULT false,
    Source       varchar(20) NOT NULL DEFAULT 'TEMPLATE',
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    PRIMARY KEY (Id, NodeCode, FieldCode),
    CONSTRAINT fk_wf_ttprocessnodefield_node
        FOREIGN KEY (Id, NodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    CONSTRAINT ck_wf_ttprocessnodefield_source CHECK (Source IN ('TEMPLATE', 'TRANSFER'))
);

COMMENT ON TABLE  WF_ttProcessNodeField              IS '執行期關卡可編輯欄位表；正式送出時複製樣板，轉簽時複製原關卡設定；寫入後不更新、不刪除';
COMMENT ON COLUMN WF_ttProcessNodeField.Id           IS '所屬流程實例鍵 (PK，與 NodeCode 組成 FK: WF_ttProcessNode.(Id, NodeCode))';
COMMENT ON COLUMN WF_ttProcessNodeField.NodeCode     IS '關卡代碼 (PK)；僅限 NodeType = Approve/TRANSFER（trigger 檢查）';
COMMENT ON COLUMN WF_ttProcessNodeField.FieldCode    IS '可編輯的欄位代碼 (PK)，對應 WF_tbDefineField.FieldCode；由應用層驗證';
COMMENT ON COLUMN WF_ttProcessNodeField.IsRequired   IS '本關卡是否必填（複製自樣板，轉簽時複製自原關卡）';
COMMENT ON COLUMN WF_ttProcessNodeField.Source       IS '資料來源：TEMPLATE(正式送出複製樣板)/TRANSFER(轉簽時複製原關卡設定)';
COMMENT ON COLUMN WF_ttProcessNodeField.insert_dt    IS '新增時間';
COMMENT ON COLUMN WF_ttProcessNodeField.insert_user  IS '新增人員（正式送出時為發起人；轉簽時為轉簽者）';

CREATE OR REPLACE FUNCTION wf_validate_processnodefield_nodetype()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM WF_ttProcessNode
        WHERE Id = NEW.Id
          AND NodeCode = NEW.NodeCode
          AND NodeType IN ('Approve', 'TRANSFER')
    ) THEN
        RAISE EXCEPTION '僅 Approve/TRANSFER 關卡可設定可編輯欄位';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_wf_ttprocessnodefield_validate_nodetype
BEFORE INSERT OR UPDATE ON WF_ttProcessNodeField
FOR EACH ROW
EXECUTE FUNCTION wf_validate_processnodefield_nodetype();

-- ----------------------------------------------------------------------------
-- WF_ttProcessNodeAssignee（節點簽核人員表）
-- WF_ttProcessNode 的子表：簽核引擎依 WF_ttProcessNodeApprover（執行期關卡簽核規則）的有效簽核對象
-- 規則解析出這一次實際要簽核的所有帳號，逐一寫入本表。每列皆為確定帳號，
-- 不像樣板端 WF_tbDefineNodeApprover 需要 ApproverSeq 區分各筆對象設定，
-- ApproveUser_No 本身即可保證同一關卡同一輪不重複指派同一人。
-- RoundId（輪次編號，關卡到達時產生的時間戳記字串，只作為編號）區分同一關卡的不同輪次：簽核關卡每次到達（含首次抵達、退件重走再次抵達）時，
-- 應用層依規則解析簽核人員，於同一交易以「同一個 RoundId 值」寫入該輪全部簽核人員；
-- 該輪並行加簽新增的人員沿用該輪的 RoundId。歷次輪次的指派名單皆保留，不覆寫、不刪除。
-- RoundId 為 varchar，格式 yyyyMMddHHmmssffff（18 碼數字，比照 SYS_ttToken.TokenTime），由應用層產生，以 CHECK 檢查格式。
-- 關卡目前的簽核人員以該關卡 RoundId 最大的一組為準（固定長度數字字串，字串大小即時間先後），較早輪次僅為歷程；
-- 新一輪 RoundId 須大於既有輪次。WF_ttProcessSign 的人工事件由應用層驗證其 RoundId 等於該關卡目前最大 RoundId
-- （FK 僅能確保席位存在於某一輪），待辦/權限查詢亦一律以最大 RoundId 篩選。
-- Start/Initiator 設計期不配置簽核人，但執行期由應用層將發起人（WF_ttProcess.InitiatorUser_No）寫入本表
-- 作為唯一指派人員，供 SUBMIT 事件通過 WF_ttProcessSign 的複合 FK：正式送出時寫入 Start；
-- 正常到達 Initiator，或退件退回 Initiator（或 Start）時，於同一交易以新的 RoundId 寫入該關卡。Gateway/Condition/End 不寫入本表。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessNodeAssignee (
    Id              varchar(40) NOT NULL,
    NodeCode        varchar(20) NOT NULL,
    RoundId         varchar(20) NOT NULL,
    ApproveUser_No  varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    update_dt       timestamp,
    update_user     varchar(20),
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    PRIMARY KEY (Id, NodeCode, RoundId, ApproveUser_No),
    CONSTRAINT ck_wf_ttprocessnodeassignee_roundid CHECK (RoundId ~ '^[0-9]{18}$'),
    CONSTRAINT fk_wf_ttprocessnodeassignee_node
        FOREIGN KEY (Id, NodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode)
);

COMMENT ON TABLE  WF_ttProcessNodeAssignee                 IS '節點簽核人員表；以 RoundId 區分輪次，保存每輪關卡到達時的指派名單，不保存逐人目前狀態；狀態以 WF_ttProcessSign 歷程為準';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.Id              IS '所屬流程實例鍵 (PK，與 NodeCode 組成 FK: WF_ttProcessNode.(Id, NodeCode))';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.NodeCode        IS '關卡代碼 (PK)';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.RoundId         IS '輪次編號 (PK)，關卡每次到達時產生的時間戳記字串，格式 yyyyMMddHHmmssffff；簽核關卡到達時依規則寫入簽核人員，該輪同一關卡全部人員為同一值，區分同一關卡的不同輪次（退件重走為新一輪）';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.ApproveUser_No  IS '簽核人帳號 (PK，FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.update_dt       IS '更新時間';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.update_user     IS '更新人員';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.insert_dt       IS '新增時間';
COMMENT ON COLUMN WF_ttProcessNodeAssignee.insert_user     IS '新增人員';

CREATE INDEX ix_wf_ttprocessnodeassignee_approveuserno ON WF_ttProcessNodeAssignee (ApproveUser_No);

-- ----------------------------------------------------------------------------
-- WF_ttProcessSign（簽核意見與紀錄表）
-- 執行期歷程紀錄，只允許 INSERT，不允許 UPDATE/DELETE；FormSnapshot 保留事件當下表單內容，
-- RoundId 為事件所屬關卡輪次（等於該輪 WF_ttProcessNodeAssignee.RoundId），SignSeq 於同一關卡同一輪由 1 起算；
-- 未曾到達即被系統處理的關卡（如條件分歧未選取的 SKIP）無指派名單，RoundId 以系統判定時間作為該關卡輪次。
-- ActorType/ActorNameSnapshot/ClientIp/UserAgent/RequestId 保留操作者及請求稽核資訊。
-- ActorType = ADMIN 為資訊部門以管理權限於後台處置（如發起人已離職時撤回流程）：ApproveUser_No 記管理者帳號，
-- OriginalApproveUser_No 記被處置的席位（流程／關卡層級處置為 NULL），管理權限由應用層驗證，不經 SYS_tbDelegate。
-- RejectToNodeCode 記錄 REJECT 及 TIMEOUT(RETURN_TO_INITIATOR，固定退回 Start) 實際退回的最終目標關卡；
-- ADD_SIGN（前加簽）記錄所插入並退回的加簽節點（NodeType='PRE_ADD'）。
-- ADD_SIGN：原關卡簽核人提出前加簽，原關卡本輪結束並退回加簽節點，加簽完成後原關卡以新一輪重新簽核；
-- COORDINATE：原關卡簽核人提出會辦，判斷原關卡是否完成時視同 APPROVE，並於原關卡下游插入會辦節點。
-- PARALLEL_ADD：原關卡簽核人提出並行加簽，記於本輪提出者席位、PendingSignSeq 為 NULL（不回應其 PENDING，提出者仍須同意或退件）。
-- ADD_SIGN 須在同一交易先插入加簽節點後寫入（RejectToNodeCode 的 FK 非延遲檢查）。
-- 加簽節點（PRE_ADD）、會辦節點（COORDINATE）與轉簽節點（TRANSFER）的簽核人只能同意或退件，應用層拒絕其 TRANSFER/ADD_SIGN/COORDINATE/PARALLEL_ADD 事件。
-- 條件分歧分支起點（上一關為 Condition）不得前加簽（ConditionJson 以直接下一關指定分支）；AndSign 多人各自會辦時，新會辦節點一律插為原關卡的直接下一關，先前的會辦節點往後推。
-- ApproveUser_No 為實際執行事件的人員帳號；OriginalApproveUser_No 為原簽核人帳號（指派席位），
-- 本人簽核時兩欄相同，代理人代為簽核時 ApproveUser_No 為代理人、OriginalApproveUser_No 為被代理人。
-- 對 WF_ttProcessNodeAssignee 的複合 FK 以 (Id, NodeCode, RoundId, OriginalApproveUser_No) 為準，確保原簽核人為「該輪」指派人員。代理關係（SYS_tbDelegate）是否有效由應用層驗證。
-- PendingSignSeq 記錄本事件所回應的 PENDING 待簽列 SignSeq（以 PK (Id, NodeCode, RoundId, SignSeq) 自我參照，限同一輪）：
-- APPROVE/REJECT/TRANSFER/ADD_SIGN/COORDINATE 必填；針對單一席位的系統 WITHDRAW/SKIP/TIMEOUT 亦應填入以關閉該待簽；SUBMIT 首次送出為 NULL、
-- 於 Initiator 送出（正常到達或退件）及退件後於 Start 重送時指向發起人該輪的 PENDING（應用層要求必填）；PENDING 及針對整個關卡或流程的系統事件為 NULL。複合 FK 含 OriginalApproveUser_No，確保回應的是同一席位的待簽；
-- 被參照列必須為 PENDING 屬跨列條件，由應用層驗證。每筆 PENDING 只能被回應一次（部分唯一索引），
-- 本人與代理人共用同一席位，因此同一輪只有一筆有效動作；退件重走時關卡以新的 RoundId 寫入新一輪指派名單與 PENDING，可再次簽核。
-- 關卡進入待處理時，系統為每位需簽核人員寫入一筆 PENDING（ActorType=SYSTEM、ApproveUser_No=NULL、
-- OriginalApproveUser_No=該人員）；每位人員的目前狀態為其最新一筆事件，每次簽核後由應用層依關卡設定判斷是否推進。
-- SUBMIT 為發起人的人工事件（ActorType=USER，OriginalApproveUser_No=WF_ttProcess.InitiatorUser_No），含首次送出、於 Initiator 關卡送出及退件後修改再送出：
-- 首次送出記於 Start 關卡；正常到達 Initiator 時的送出記於該 Initiator 關卡；重送記於退回目標關卡（退回 Initiator 時記於該 Initiator 關卡，流程未設計 Initiator 或退回 Start 時記於 Start 關卡），由應用層驗證；
-- 發起人須事先寫入該關卡的 WF_ttProcessNodeAssignee（見上方說明）以通過指派人複合 FK。
-- 退件時：同一交易以系統 WITHDRAW（填 PendingSignSeq）關閉被重設關卡中未回應的 PENDING，使舊待簽無法再被回應；
-- 到達 Initiator（正常或退件）及退回 Start 時為發起人寫入新一輪 PENDING，SUBMIT 指向它。重設範圍須沿 PrevNodeCode 子節點邊及
-- Gateway 群組合流邊（等待節點 → 合流 Gateway）計算，詳見 database_schema.md「退件」規則。
-- 併發：所有改變流程狀態的交易第一步須 SELECT ... FOR UPDATE 鎖定 WF_ttProcess，再驗證 NodeStatus = 'PENDING'、
-- RoundId 等於該關卡最大 RoundId（WF_ttProcessNodeAssignee）等條件後寫入；不同席位的事件不會觸發唯一性衝突，需靠此鎖序列化。
-- ApproveUser_No 為 NULL 代表系統產生的待簽、撤回、跳過或逾時事件（比照 SYS_ttIssuedSerialNumber.
-- IssuedUser_No「背景排程觸發時可為空」慣例，不寫入 'SYSTEM' 之類字面值哨兵，
-- 否則會違反下方對 WF_ttProcessNodeAssignee 的複合 FK）；PostgreSQL 複合 FK
-- 預設 MATCH SIMPLE，OriginalApproveUser_No 為 NULL 時會略過該筆 FK 檢查。ActorType 仍明確記錄 USER/SYSTEM/ADMIN。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessSign (
    Id                varchar(40)  NOT NULL REFERENCES WF_ttProcess (Id),
    NodeCode          varchar(20)  NOT NULL,
    RoundId           varchar(20)  NOT NULL,
    SignSeq           integer      NOT NULL,
    ApproveUser_No    varchar(20)  REFERENCES SYS_tbUser (User_No),
    OriginalApproveUser_No varchar(20),
    PendingSignSeq    integer,
    ActorType         varchar(20)  NOT NULL,
    ActorNameSnapshot varchar(100),
    SignStatus        varchar(20)  NOT NULL,
    SignComment       varchar(500),
    Signature         bytea,
    FormSnapshot      jsonb        NOT NULL,
    ClientIp          inet,
    UserAgent         text,
    RequestId         varchar(100),
    SignTime          timestamptz  NOT NULL DEFAULT clock_timestamp(),
    TimeoutAction     varchar(20),
    RejectToNodeCode  varchar(20),
    PRIMARY KEY (Id, NodeCode, RoundId, SignSeq),
    CONSTRAINT ck_wf_ttprocesssign_signseq CHECK (SignSeq > 0),
    CONSTRAINT ck_wf_ttprocesssign_roundid CHECK (RoundId ~ '^[0-9]{18}$'),
    CONSTRAINT ck_wf_ttprocesssign_actortype
        CHECK (
            (ActorType = 'USER' AND ApproveUser_No IS NOT NULL AND OriginalApproveUser_No IS NOT NULL
                AND SignStatus NOT IN ('PENDING', 'NOTIFY'))
            OR (ActorType = 'SYSTEM' AND ApproveUser_No IS NULL
                AND (SignStatus <> 'PENDING' OR OriginalApproveUser_No IS NOT NULL)
                AND SignStatus NOT IN ('ADD_SIGN', 'COORDINATE', 'PARALLEL_ADD')
                AND (SignStatus <> 'NOTIFY' OR OriginalApproveUser_No IS NULL))
            OR (ActorType = 'ADMIN' AND ApproveUser_No IS NOT NULL
                AND SignStatus NOT IN ('PENDING', 'SUBMIT', 'ADD_SIGN', 'COORDINATE', 'PARALLEL_ADD', 'NOTIFY'))
        ),
    CONSTRAINT ck_wf_ttprocesssign_signstatus
        CHECK (SignStatus IN ('PENDING', 'SUBMIT', 'APPROVE', 'REJECT', 'TRANSFER', 'ADD_SIGN', 'COORDINATE', 'PARALLEL_ADD', 'WITHDRAW', 'SKIP', 'TIMEOUT', 'NOTIFY')),
    CONSTRAINT ck_wf_ttprocesssign_pendingsignseq
        CHECK (
            (PendingSignSeq IS NULL OR (PendingSignSeq < SignSeq AND OriginalApproveUser_No IS NOT NULL))
            AND (SignStatus NOT IN ('APPROVE', 'REJECT', 'TRANSFER', 'ADD_SIGN', 'COORDINATE') OR PendingSignSeq IS NOT NULL)
            AND (SignStatus NOT IN ('PENDING', 'PARALLEL_ADD') OR PendingSignSeq IS NULL)
        ),
    CONSTRAINT uq_wf_ttprocesssign_seat
        UNIQUE (Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No),
    CONSTRAINT ck_wf_ttprocesssign_formsnapshot
        CHECK (jsonb_typeof(FormSnapshot) = 'object'),
    CONSTRAINT ck_wf_ttprocesssign_timeoutaction
        CHECK (
            (SignStatus = 'TIMEOUT' AND TimeoutAction IN ('RETURN_TO_INITIATOR', 'FORWARD_TO_SUPERIOR', 'AUTO_APPROVE_NEXT'))
            OR (SignStatus <> 'TIMEOUT' AND TimeoutAction IS NULL)
        ),
    CONSTRAINT ck_wf_ttprocesssign_rejecttonodecode
        CHECK (
            (SignStatus IN ('REJECT', 'ADD_SIGN') OR (SignStatus = 'TIMEOUT' AND TimeoutAction = 'RETURN_TO_INITIATOR'))
            = (RejectToNodeCode IS NOT NULL)
        ),
    CONSTRAINT fk_wf_ttprocesssign_node
        FOREIGN KEY (Id, NodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    CONSTRAINT fk_wf_ttprocesssign_rejectto
        FOREIGN KEY (Id, RejectToNodeCode)
        REFERENCES WF_ttProcessNode (Id, NodeCode),
    CONSTRAINT fk_wf_ttprocesssign_assignee
        FOREIGN KEY (Id, NodeCode, RoundId, OriginalApproveUser_No)
        REFERENCES WF_ttProcessNodeAssignee (Id, NodeCode, RoundId, ApproveUser_No),
    CONSTRAINT fk_wf_ttprocesssign_pending
        FOREIGN KEY (Id, NodeCode, RoundId, PendingSignSeq, OriginalApproveUser_No)
        REFERENCES WF_ttProcessSign (Id, NodeCode, RoundId, SignSeq, OriginalApproveUser_No)
);

COMMENT ON TABLE  WF_ttProcessSign                  IS '簽核意見與紀錄表；append-only，只允許 INSERT，禁止 UPDATE/DELETE；保存每筆事件的表單快照及操作者/請求稽核資訊，為逐人簽核狀態的唯一歷程來源；管理員切換帳號時禁止寫入人工簽核事件（應用層檢查）';
COMMENT ON COLUMN WF_ttProcessSign.Id                IS '所屬流程實例鍵 (PK，FK: WF_ttProcess.Id)';
COMMENT ON COLUMN WF_ttProcessSign.NodeCode          IS '關卡代碼 (PK)';
COMMENT ON COLUMN WF_ttProcessSign.RoundId           IS '事件所屬的關卡輪次編號 (PK)，格式 yyyyMMddHHmmssffff，僅作為編號（事件時間以 SignTime 為準）；等於該輪 WF_ttProcessNodeAssignee.RoundId (與 Id, NodeCode, OriginalApproveUser_No 組成 FK)';
COMMENT ON COLUMN WF_ttProcessSign.SignSeq           IS '簽核流水號 (PK)，同一關卡同一輪下第幾筆簽核紀錄，由 1 起算';
COMMENT ON COLUMN WF_ttProcessSign.ApproveUser_No    IS '實際執行事件的人員帳號 (FK: SYS_tbUser.User_No)；代理簽核時為代理人；ADMIN 事件為執行後台處置的資訊部門人員；系統產生的待簽/撤回/跳過/逾時/知會事件為 NULL';
COMMENT ON COLUMN WF_ttProcessSign.OriginalApproveUser_No IS '原簽核人帳號（指派席位）；本人簽核時與 ApproveUser_No 相同，代理簽核時為被代理人；PENDING 必填（待簽人員）；針對整個關卡或流程的系統事件為 NULL (與 Id, NodeCode, RoundId 組成 FK: WF_ttProcessNodeAssignee)';
COMMENT ON COLUMN WF_ttProcessSign.PendingSignSeq    IS '本事件回應的 PENDING 待簽列 SignSeq（與 Id, NodeCode, RoundId, OriginalApproveUser_No 組成自我參照 FK，限同一輪）；APPROVE/REJECT/TRANSFER/ADD_SIGN/COORDINATE 必填，針對單一席位的 WITHDRAW/SKIP/TIMEOUT 應填；SUBMIT 首次送出為 NULL，於 Initiator 送出（正常到達或退件）及退件後於 Start 重送時指向發起人該輪 PENDING；PENDING、PARALLEL_ADD 及關卡/流程層級系統事件為 NULL；每筆 PENDING 只能被回應一次';
COMMENT ON COLUMN WF_ttProcessSign.ActorType         IS '事件操作者類型：USER(使用者)/SYSTEM(系統服務)/ADMIN(資訊部門以管理權限於後台處置)；ADMIN 不得為 PENDING/SUBMIT；ADD_SIGN/COORDINATE/PARALLEL_ADD 只能為 USER；NOTIFY 只能為 SYSTEM';
COMMENT ON COLUMN WF_ttProcessSign.ActorNameSnapshot IS '事件當下操作者顯示名稱快照；系統事件可為 NULL';
COMMENT ON COLUMN WF_ttProcessSign.SignStatus        IS '簽核事件：PENDING(待簽，系統寫入)/SUBMIT(送出，含首次送出、於 Initiator 關卡送出及退件後修改再送出)/APPROVE(同意)/REJECT(退件)/TRANSFER(轉簽)/ADD_SIGN(前加簽，退回新插入的加簽節點)/COORDINATE(會辦，視同同意並於下游插入會辦節點)/PARALLEL_ADD(並行加簽，不回應待簽)/WITHDRAW(撤回)/SKIP(跳過)/TIMEOUT(逾時)/NOTIFY(知會關卡發出知會的系統事件，被知會人見 WF_ttProcessSignNotify)';
COMMENT ON COLUMN WF_ttProcessSign.SignComment       IS '簽核意見/評語';
COMMENT ON COLUMN WF_ttProcessSign.Signature         IS '自然人憑證數位簽章；關卡 WF_ttProcessNode.IsDigitalSignature = true 時，APPROVE/REJECT/COORDINATE 事件由應用層建議必填，允許空值';
COMMENT ON COLUMN WF_ttProcessSign.FormSnapshot      IS '本事件當下不可變的表單資料快照 (JSON 物件)；每次新增事件均須提供，SUBMIT 保存送出當下內容（退件後修改再送出使用修改後內容）；必要的業務資料須由業務模組明確納入';
COMMENT ON COLUMN WF_ttProcessSign.ClientIp          IS '事件請求來源 IP (inet)；僅信任伺服器或已設定反向代理提供的來源資訊';
COMMENT ON COLUMN WF_ttProcessSign.UserAgent         IS '事件請求的 User-Agent；系統事件可為 NULL';
COMMENT ON COLUMN WF_ttProcessSign.RequestId         IS '請求追蹤識別碼，用於關聯應用程式日誌';
COMMENT ON COLUMN WF_ttProcessSign.SignTime          IS '資料庫伺服器記錄事件的時間 (含時區)，預設 clock_timestamp()；不採信用戶端時間';
COMMENT ON COLUMN WF_ttProcessSign.TimeoutAction     IS '逾時處理類型；SignStatus=TIMEOUT 時必填，其他事件必須為 NULL：RETURN_TO_INITIATOR/FORWARD_TO_SUPERIOR/AUTO_APPROVE_NEXT（關卡 TimeoutAction 為 NULL 不作動時不產生 TIMEOUT 事件）';
COMMENT ON COLUMN WF_ttProcessSign.RejectToNodeCode  IS '退回目標關卡代碼（與 Id 組成 FK: WF_ttProcessNode）；REJECT 及 TIMEOUT（TimeoutAction = RETURN_TO_INITIATOR）必填，記錄實際退回的最終目標（已套用「非簽核關卡或解析為零人時改退回 Start」規則後的結果）；ADD_SIGN 必填，記錄所插入並退回的加簽節點；其他事件為 NULL';

-- 每筆 PENDING 待簽只能被回應一次（部分唯一索引，以 PK 的 RoundId + SignSeq 識別待簽列）：同一席位同一輪只有第一筆
-- 人工或系統回應有效（本人與代理人共用同一席位）；退件重走時寫入新的 PENDING，可再次簽核。
-- 不同簽核人可在 AndSign 等模式下各自寫入事件，節點完成條件仍由應用層分析。

CREATE OR REPLACE FUNCTION wf_prevent_processsign_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'WF_ttProcessSign 僅允許 INSERT，不允許 UPDATE 或 DELETE';
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_wf_ttprocesssign_prevent_change
BEFORE UPDATE OR DELETE ON WF_ttProcessSign
FOR EACH ROW
EXECUTE FUNCTION wf_prevent_processsign_change();

CREATE UNIQUE INDEX ux_wf_ttprocesssign_first_user_action
        ON WF_ttProcessSign (Id, NodeCode, RoundId, PendingSignSeq)
        WHERE PendingSignSeq IS NOT NULL;

-- 同一關卡每一輪最多一筆 SUBMIT（防止重送連按或多分頁同時送出）
CREATE UNIQUE INDEX ux_wf_ttprocesssign_submit_once
        ON WF_ttProcessSign (Id, NodeCode, RoundId)
        WHERE SignStatus = 'SUBMIT';

CREATE INDEX ix_wf_ttprocesssign_approveuserno ON WF_ttProcessSign (ApproveUser_No);
CREATE INDEX ix_wf_ttprocesssign_originalapproveuserno ON WF_ttProcessSign (OriginalApproveUser_No);
CREATE INDEX ix_wf_ttprocesssign_status        ON WF_ttProcessSign (SignStatus);

-- ----------------------------------------------------------------------------
-- WF_ttProcessSignNotify（簽核知會紀錄表）
-- 兩種來源，皆隨一筆簽核事件於同一交易寫入（先寫 WF_ttProcessSign，再寫本表）：
-- (1) 簽核人在簽核關卡執行簽核動作時手動指定知會對象：ActorType = USER 且 SignStatus 為 APPROVE/REJECT/TRANSFER/ADD_SIGN/COORDINATE；
-- (2) 知會關卡（Notify、作為退件目標的 RejectNotify、轉簽後改為 Notify 的原關卡）：ActorType = SYSTEM 且 SignStatus = NOTIFY，
--     依關卡規則解析的每位被知會人一列，NOTIFY 至少一列；退件重走再次知會時為新 RoundId 的新 NOTIFY 與新列，舊列保留。
-- 上述為跨表條件，由應用層驗證；PENDING/SUBMIT/PARALLEL_ADD、其他系統事件與 ADMIN 事件不得附帶知會。
-- 知會不影響簽核關卡：被知會人不寫入 WF_ttProcessNodeAssignee、不寫入 PENDING，關卡完成判斷不讀取本表。
-- 確認：只有被知會人本人可確認，不經 SYS_tbDelegate；確認時寫入 ConfirmTime（資料庫時間）並可一併寫入 ConfirmComment。
-- NotifyContent 為知會當下的處置快照（主旨、關卡、處置、意見、處置人、時間、退回目標、處置後流程狀態），於簽核動作與流程推進後組成；
-- 表單內容不重複保存，以 FK 關聯 WF_ttProcessSign.FormSnapshot 取得。
-- 異動限制（trigger）：禁止 DELETE；PK、NotifyNameSnapshot、NotifyContent、insert_* 不可修改；ConfirmTime 只能由 NULL 改為有值一次，
-- 已確認後 ConfirmTime/ConfirmComment 不可再變更。退件重走、撤回或結案時知會列不刪除、不作廢，未確認者仍可確認。
-- 被知會人須能檢視該流程實例，應用層檢視權限須納入 NotifyUser_No。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_ttProcessSignNotify (
    Id                 varchar(40)  NOT NULL,
    NodeCode           varchar(20)  NOT NULL,
    RoundId            varchar(20)  NOT NULL,
    SignSeq            integer      NOT NULL,
    NotifyUser_No      varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    NotifyNameSnapshot varchar(100),
    NotifyContent      jsonb        NOT NULL,
    ConfirmTime        timestamptz,
    ConfirmComment     varchar(500),
    update_dt          timestamp,
    update_user        varchar(20),
    insert_dt          timestamp    NOT NULL DEFAULT now(),
    insert_user        varchar(20),
    PRIMARY KEY (Id, NodeCode, RoundId, SignSeq, NotifyUser_No),
    CONSTRAINT ck_wf_ttprocesssignnotify_notifycontent
        CHECK (jsonb_typeof(NotifyContent) = 'object'),
    CONSTRAINT ck_wf_ttprocesssignnotify_confirmcomment
        CHECK (ConfirmComment IS NULL OR ConfirmTime IS NOT NULL),
    CONSTRAINT fk_wf_ttprocesssignnotify_sign
        FOREIGN KEY (Id, NodeCode, RoundId, SignSeq)
        REFERENCES WF_ttProcessSign (Id, NodeCode, RoundId, SignSeq)
);

COMMENT ON TABLE  WF_ttProcessSignNotify                    IS '簽核知會紀錄表；簽核人於人工簽核動作時手動指定知會對象，或知會關卡到達時由系統 NOTIFY 事件知會，同一交易寫入；知會不擋流程；不影響簽核關卡；只有被知會人本人可確認（不經代理），ConfirmTime 只能由 NULL 改為有值一次，禁止 DELETE';
COMMENT ON COLUMN WF_ttProcessSignNotify.Id                 IS '所屬流程實例鍵 (PK，與 NodeCode, RoundId, SignSeq 組成 FK: WF_ttProcessSign)';
COMMENT ON COLUMN WF_ttProcessSignNotify.NodeCode           IS '關卡代碼 (PK)';
COMMENT ON COLUMN WF_ttProcessSignNotify.RoundId            IS '簽核動作所屬的關卡輪次編號 (PK)，與 WF_ttProcessSign.RoundId 同值';
COMMENT ON COLUMN WF_ttProcessSignNotify.SignSeq            IS '發出知會的簽核事件流水號 (PK)；該事件須為 USER 的 APPROVE/REJECT/TRANSFER/ADD_SIGN/COORDINATE，或 SYSTEM 的 NOTIFY（應用層驗證）';
COMMENT ON COLUMN WF_ttProcessSignNotify.NotifyUser_No      IS '被知會人帳號 (PK，FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_ttProcessSignNotify.NotifyNameSnapshot IS '知會當下被知會人顯示名稱快照';
COMMENT ON COLUMN WF_ttProcessSignNotify.NotifyContent      IS '知會內容快照 (JSON 物件)：知會當下的主旨、關卡、處置、意見、處置人、時間、退回目標及處置後流程狀態；寫入後不可修改；表單內容以 WF_ttProcessSign.FormSnapshot 取得';
COMMENT ON COLUMN WF_ttProcessSignNotify.ConfirmTime        IS '被知會人確認時間；NULL 代表尚未確認；只能由 NULL 改為有值一次';
COMMENT ON COLUMN WF_ttProcessSignNotify.ConfirmComment     IS '確認留言；僅能於確認時一併寫入，ConfirmTime 為 NULL 時必須為 NULL；確認後不可變更';
COMMENT ON COLUMN WF_ttProcessSignNotify.update_dt          IS '更新時間';
COMMENT ON COLUMN WF_ttProcessSignNotify.update_user        IS '更新人員；確認時為被知會人本人帳號';
COMMENT ON COLUMN WF_ttProcessSignNotify.insert_dt          IS '新增時間';
COMMENT ON COLUMN WF_ttProcessSignNotify.insert_user        IS '新增人員';

CREATE OR REPLACE FUNCTION wf_guard_processsignnotify_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'WF_ttProcessSignNotify 知會紀錄不允許 DELETE';
    END IF;

    IF NEW.Id                 IS DISTINCT FROM OLD.Id
       OR NEW.NodeCode           IS DISTINCT FROM OLD.NodeCode
       OR NEW.RoundId            IS DISTINCT FROM OLD.RoundId
       OR NEW.SignSeq            IS DISTINCT FROM OLD.SignSeq
       OR NEW.NotifyUser_No      IS DISTINCT FROM OLD.NotifyUser_No
       OR NEW.NotifyNameSnapshot IS DISTINCT FROM OLD.NotifyNameSnapshot
       OR NEW.NotifyContent      IS DISTINCT FROM OLD.NotifyContent
       OR NEW.insert_dt          IS DISTINCT FROM OLD.insert_dt
       OR NEW.insert_user        IS DISTINCT FROM OLD.insert_user THEN
        RAISE EXCEPTION 'WF_ttProcessSignNotify 只允許確認，不允許修改知會對象或新增資訊';
    END IF;

    IF OLD.ConfirmTime IS NOT NULL AND (
           NEW.ConfirmTime    IS DISTINCT FROM OLD.ConfirmTime
        OR NEW.ConfirmComment IS DISTINCT FROM OLD.ConfirmComment) THEN
        RAISE EXCEPTION 'WF_ttProcessSignNotify 已確認的知會不可再變更確認時間或留言';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_wf_ttprocesssignnotify_guard
BEFORE UPDATE OR DELETE ON WF_ttProcessSignNotify
FOR EACH ROW
EXECUTE FUNCTION wf_guard_processsignnotify_change();

-- 我的待確認知會
CREATE INDEX ix_wf_ttprocesssignnotify_pending
        ON WF_ttProcessSignNotify (NotifyUser_No)
        WHERE ConfirmTime IS NULL;
CREATE INDEX ix_wf_ttprocesssignnotify_notifyuserno ON WF_ttProcessSignNotify (NotifyUser_No);

-- ----------------------------------------------------------------------------
-- WF_tbUserCertBinding（帳號與憑證綁定表）
-- 依《自然人憑證數位簽章流程》E 節：簽核人以自然人憑證簽署一次性挑戰值、憑證身分與人事資料
-- 比對相符後建立綁定；每次簽署時比對簽章憑證的 CertIssuer + CertSerialNo 與有效綁定完全相同。
-- 實體(CARD)與行動(MOBILE)自然人憑證各自綁定。
-- 綁定紀錄只停用、不刪除：trigger 拒絕 DELETE、拒絕修改識別/證據欄位及 ENDED → ACTIVE；
-- 驗章時依「簽署當時」的綁定紀錄判斷簽章者是否為簽核帳號本人。
-- 本表不保存身分證統一編號（個資），比對以人事資料為準。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbUserCertBinding (
    Id             integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    User_No        varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    CertType       varchar(10)  NOT NULL,
    CertIssuer     varchar(500) NOT NULL,
    CertSerialNo   varchar(64)  NOT NULL,
    CertSubject    varchar(500) NOT NULL,
    CertNotBefore  timestamptz  NOT NULL,
    CertNotAfter   timestamptz  NOT NULL,
    Certificate    bytea        NOT NULL,
    BindMethod     varchar(20)  NOT NULL,
    BindChallenge  bytea,
    BindSignature  bytea,
    BindTime       timestamptz  NOT NULL DEFAULT clock_timestamp(),
    BindStatus     varchar(10)  NOT NULL DEFAULT 'ACTIVE',
    EndTime        timestamptz,
    EndReason      varchar(20),
    EndUser_No     varchar(20)  REFERENCES SYS_tbUser (User_No),
    EndRemark      varchar(200),
    update_dt      timestamp,
    update_user    varchar(20),
    insert_dt      timestamp    NOT NULL DEFAULT now(),
    insert_user    varchar(20),
    CONSTRAINT ck_wf_tbusercertbinding_certtype
        CHECK (CertType IN ('CARD', 'MOBILE')),
    CONSTRAINT ck_wf_tbusercertbinding_validity
        CHECK (CertNotAfter > CertNotBefore),
    CONSTRAINT ck_wf_tbusercertbinding_bindmethod
        CHECK (
            (BindMethod = 'SELF_CHALLENGE' AND BindChallenge IS NOT NULL AND BindSignature IS NOT NULL)
            OR BindMethod = 'ADMIN'
        ),
    CONSTRAINT ck_wf_tbusercertbinding_status
        CHECK (
            (BindStatus = 'ACTIVE' AND EndTime IS NULL AND EndReason IS NULL AND EndUser_No IS NULL)
            OR (BindStatus = 'ENDED' AND EndTime IS NOT NULL
                AND EndReason IN ('RENEWED', 'CERT_REVOKED', 'CERT_EXPIRED', 'USER_DISABLED', 'USER_UNBIND', 'ADMIN_DISABLED'))
        ),
    CONSTRAINT ck_wf_tbusercertbinding_endtime
        CHECK (EndTime IS NULL OR EndTime >= BindTime)
);

COMMENT ON TABLE  WF_tbUserCertBinding               IS '帳號與憑證綁定表；簽核帳號與經身分比對的自然人憑證（實體/行動各自綁定）的對應關係，作為每次簽署判斷「簽章者是否為帳號本人」的依據；只停用、不刪除';
COMMENT ON COLUMN WF_tbUserCertBinding.Id            IS '流水號 (PK)';
COMMENT ON COLUMN WF_tbUserCertBinding.User_No       IS '綁定的簽核帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_tbUserCertBinding.CertType      IS '憑證類型：CARD(實體自然人憑證)/MOBILE(行動自然人憑證)';
COMMENT ON COLUMN WF_tbUserCertBinding.CertIssuer    IS '憑證簽發者 DN (Issuer)';
COMMENT ON COLUMN WF_tbUserCertBinding.CertSerialNo  IS '憑證序號（十六進位大寫、不含分隔字元）；與 CertIssuer 合併唯一識別一張憑證，換發後序號改變';
COMMENT ON COLUMN WF_tbUserCertBinding.CertSubject   IS '憑證主體 DN (Subject)，綁定當下快照';
COMMENT ON COLUMN WF_tbUserCertBinding.CertNotBefore IS '憑證有效期間起';
COMMENT ON COLUMN WF_tbUserCertBinding.CertNotAfter  IS '憑證有效期間迄';
COMMENT ON COLUMN WF_tbUserCertBinding.Certificate   IS '綁定時取得的憑證本體 (DER)，供驗章時比對簽署當時綁定的憑證';
COMMENT ON COLUMN WF_tbUserCertBinding.BindMethod    IS '綁定方式：SELF_CHALLENGE(本人以憑證簽署挑戰值)/ADMIN(管理者代為建立；是否允許待決定)';
COMMENT ON COLUMN WF_tbUserCertBinding.BindChallenge IS '綁定時的一次性挑戰值；SELF_CHALLENGE 時必填';
COMMENT ON COLUMN WF_tbUserCertBinding.BindSignature IS '使用者以憑證對挑戰值的簽章值（持有憑證的證據）；SELF_CHALLENGE 時必填';
COMMENT ON COLUMN WF_tbUserCertBinding.BindTime      IS '綁定生效時間（資料庫伺服器時間）';
COMMENT ON COLUMN WF_tbUserCertBinding.BindStatus    IS '綁定狀態：ACTIVE(有效)/ENDED(已結束)；ENDED 不可改回 ACTIVE，重新綁定須新增一筆';
COMMENT ON COLUMN WF_tbUserCertBinding.EndTime       IS '綁定結束時間；ENDED 時必填';
COMMENT ON COLUMN WF_tbUserCertBinding.EndReason     IS '結束原因；ENDED 時必填：RENEWED(換發/重新申請)/CERT_REVOKED(憑證廢止)/CERT_EXPIRED(憑證到期)/USER_DISABLED(帳號停用或離職)/USER_UNBIND(使用者自行解除)/ADMIN_DISABLED(管理者停用)';
COMMENT ON COLUMN WF_tbUserCertBinding.EndUser_No    IS '執行結束的人員帳號；系統自動處理時為 NULL (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN WF_tbUserCertBinding.EndRemark     IS '結束說明';
COMMENT ON COLUMN WF_tbUserCertBinding.update_dt     IS '更新時間';
COMMENT ON COLUMN WF_tbUserCertBinding.update_user   IS '更新人員';
COMMENT ON COLUMN WF_tbUserCertBinding.insert_dt     IS '新增時間';
COMMENT ON COLUMN WF_tbUserCertBinding.insert_user   IS '新增人員';

-- 只停用、不刪除：拒絕 DELETE；UPDATE 僅允許 ACTIVE → ENDED 並填入結束資訊（及 update_dt/update_user）
CREATE OR REPLACE FUNCTION wf_guard_usercertbinding_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'WF_tbUserCertBinding 綁定紀錄只能停用，不允許 DELETE';
    END IF;

    IF NEW.Id            IS DISTINCT FROM OLD.Id
       OR NEW.User_No       IS DISTINCT FROM OLD.User_No
       OR NEW.CertType      IS DISTINCT FROM OLD.CertType
       OR NEW.CertIssuer    IS DISTINCT FROM OLD.CertIssuer
       OR NEW.CertSerialNo  IS DISTINCT FROM OLD.CertSerialNo
       OR NEW.CertSubject   IS DISTINCT FROM OLD.CertSubject
       OR NEW.CertNotBefore IS DISTINCT FROM OLD.CertNotBefore
       OR NEW.CertNotAfter  IS DISTINCT FROM OLD.CertNotAfter
       OR NEW.Certificate   IS DISTINCT FROM OLD.Certificate
       OR NEW.BindMethod    IS DISTINCT FROM OLD.BindMethod
       OR NEW.BindChallenge IS DISTINCT FROM OLD.BindChallenge
       OR NEW.BindSignature IS DISTINCT FROM OLD.BindSignature
       OR NEW.BindTime      IS DISTINCT FROM OLD.BindTime
       OR NEW.insert_dt     IS DISTINCT FROM OLD.insert_dt
       OR NEW.insert_user   IS DISTINCT FROM OLD.insert_user THEN
        RAISE EXCEPTION 'WF_tbUserCertBinding 不允許修改帳號、憑證識別或綁定證據欄位';
    END IF;

    IF OLD.BindStatus = 'ENDED' AND (
           NEW.BindStatus IS DISTINCT FROM OLD.BindStatus
        OR NEW.EndTime    IS DISTINCT FROM OLD.EndTime
        OR NEW.EndReason  IS DISTINCT FROM OLD.EndReason
        OR NEW.EndUser_No IS DISTINCT FROM OLD.EndUser_No) THEN
        RAISE EXCEPTION 'WF_tbUserCertBinding 已結束的綁定不可恢復或變更結束資訊，請重新綁定';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_wf_tbusercertbinding_guard
BEFORE UPDATE OR DELETE ON WF_tbUserCertBinding
FOR EACH ROW
EXECUTE FUNCTION wf_guard_usercertbinding_change();

-- 一張憑證同一時間只能綁定一個帳號；同一帳號每種憑證類型同一時間只能有一筆有效綁定
CREATE UNIQUE INDEX ux_wf_tbusercertbinding_active_cert
        ON WF_tbUserCertBinding (CertIssuer, CertSerialNo)
        WHERE BindStatus = 'ACTIVE';
CREATE UNIQUE INDEX ux_wf_tbusercertbinding_active_user_type
        ON WF_tbUserCertBinding (User_No, CertType)
        WHERE BindStatus = 'ACTIVE';

CREATE INDEX ix_wf_tbusercertbinding_userno ON WF_tbUserCertBinding (User_No);
CREATE INDEX ix_wf_tbusercertbinding_cert   ON WF_tbUserCertBinding (CertIssuer, CertSerialNo);

-- ----------------------------------------------------------------------------
-- WF_tbAttachmentRule（電子簽核附檔上傳限制表）
-- 每筆代表一種允許上傳的檔案格式及單檔大小上限，全系統電子簽核附檔共用（不分流程定義）。
-- 預設只開放 PDF、單檔 4MB。上傳時由後端依 Enabled = true 的設定驗證副檔名、
-- 實際檔案類型（MIME／檔頭）與大小；沒有任何啟用設定時一律拒絕上傳。
-- 設定異動只影響之後的上傳，不回溯已上傳的附檔。
-- ----------------------------------------------------------------------------
CREATE TABLE WF_tbAttachmentRule (
    Id             integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    FileExtension  varchar(10)  NOT NULL,
    MimeType       varchar(100) NOT NULL,
    MaxFileSize    bigint       NOT NULL DEFAULT 4194304,
    Enabled        boolean      NOT NULL DEFAULT true,
    update_dt      timestamp,
    update_user    varchar(20),
    insert_dt      timestamp    NOT NULL DEFAULT now(),
    insert_user    varchar(20),
    CONSTRAINT uq_wf_tbattachmentrule_ext UNIQUE (FileExtension),
    CONSTRAINT ck_wf_tbattachmentrule_ext CHECK (FileExtension ~ '^[a-z0-9]{1,10}$'),
    CONSTRAINT ck_wf_tbattachmentrule_size CHECK (MaxFileSize > 0)
);

COMMENT ON TABLE  WF_tbAttachmentRule               IS '電子簽核附檔上傳限制表；每筆為一種允許的檔案格式與單檔大小上限，全系統共用；預設只開放 PDF、4MB';
COMMENT ON COLUMN WF_tbAttachmentRule.Id            IS '流水號 (PK)';
COMMENT ON COLUMN WF_tbAttachmentRule.FileExtension IS '允許的副檔名，小寫、不含點（如 pdf）；UNIQUE';
COMMENT ON COLUMN WF_tbAttachmentRule.MimeType      IS '對應的 MIME 類型（如 application/pdf），供後端比對上傳檔案實際類型';
COMMENT ON COLUMN WF_tbAttachmentRule.MaxFileSize   IS '單檔大小上限 (bytes)，預設 4194304 (4MB)';
COMMENT ON COLUMN WF_tbAttachmentRule.Enabled       IS '是否啟用；停用後該格式不可再上傳';
COMMENT ON COLUMN WF_tbAttachmentRule.update_dt     IS '更新時間';
COMMENT ON COLUMN WF_tbAttachmentRule.update_user   IS '更新人員';
COMMENT ON COLUMN WF_tbAttachmentRule.insert_dt     IS '新增時間';
COMMENT ON COLUMN WF_tbAttachmentRule.insert_user   IS '新增人員';

-- 初始資料：預設只允許 PDF，單檔上限 4MB
INSERT INTO WF_tbAttachmentRule (FileExtension, MimeType, MaxFileSize, insert_user)
VALUES ('pdf', 'application/pdf', 4194304, 'SYSTEM');

-- ============================================================================
-- 知識管理資料表（模組代碼 KM）
-- 分類、知識主檔與版本（含標籤、權限）；版本須經電子簽核通過方可發行。
-- 分類不做權限管控（知識存取只依 KM_ttKnowledgeVersionPermission）；收藏／評分等互動資料表待後續需求確認後補上。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- KM_tbCategory（知識分類表）
-- 樹狀、多層級；ParentId 自我參考，0 為頂層節點的哨兵值，比照 SYS_tbOrg.ParentId
-- 慣例不建立強制 FK。子樹／路徑以 WITH RECURSIVE 查詢，不另存 Path／Level。
-- 多層循環（A→B→A）與層級上限由應用層於新增／搬移節點時驗證。
-- 分類不實體刪除，以 Enabled=false 停用；上層停用時子分類由應用層視為不可見。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_tbCategory (
    Id           integer      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Code         varchar(30),
    Name         varchar(50)  NOT NULL,
    ParentId     integer      NOT NULL DEFAULT 0,
    Description  varchar(500),
    Ord          integer      NOT NULL DEFAULT 0,
    Enabled      boolean      NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT uq_km_tbcategory_code        UNIQUE (Code),
    CONSTRAINT uq_km_tbcategory_parent_name UNIQUE (ParentId, Name),
    CONSTRAINT ck_km_tbcategory_not_self    CHECK (ParentId <> Id)
);

COMMENT ON TABLE  KM_tbCategory              IS '知識分類表；樹狀、多層級，ParentId=0 為頂層';
COMMENT ON COLUMN KM_tbCategory.Id           IS '流水號 (PK)';
COMMENT ON COLUMN KM_tbCategory.Code         IS '分類代碼，供匯入、介接或網址使用；有值時全表 UNIQUE';
COMMENT ON COLUMN KM_tbCategory.Name         IS '分類名稱；同一父分類下不可重複';
COMMENT ON COLUMN KM_tbCategory.ParentId     IS '父分類id (邏輯上參照 KM_tbCategory.Id；0 代表頂層分類，比照 SYS_tbOrg.ParentId 慣例，不建立強制 FK)';
COMMENT ON COLUMN KM_tbCategory.Description  IS '分類說明';
COMMENT ON COLUMN KM_tbCategory.Ord          IS '同層排序';
COMMENT ON COLUMN KM_tbCategory.Enabled      IS '是否啟用；停用代替刪除';
COMMENT ON COLUMN KM_tbCategory.update_dt    IS '更新時間';
COMMENT ON COLUMN KM_tbCategory.update_user  IS '更新人員';
COMMENT ON COLUMN KM_tbCategory.insert_dt    IS '新增時間';
COMMENT ON COLUMN KM_tbCategory.insert_user  IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）：Code、(ParentId, Name) 已是 UNIQUE
CREATE INDEX ix_km_tbcategory_parent_ord ON KM_tbCategory (ParentId, Ord);

-- ----------------------------------------------------------------------------
-- KM_tbKnowledge（知識主檔）
-- 知識編號沿用 SYS_ttIssuedSerialNumber（DocType='KM'）；只保存身分資料，
-- 主題、描述、分類、專案編碼、附檔關聯、標籤、權限皆在版本底下，異動須開新版本並經電子簽核。
-- PublishedVersionNo 指向目前上架版本，FK 於版本表建立後以 ALTER TABLE 補上。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_tbKnowledge (
    DocType             varchar(4)  NOT NULL DEFAULT 'KM',
    OrgCode             varchar(10) NOT NULL DEFAULT '',
    PeriodKey           varchar(8)  NOT NULL,
    Seq                 integer     NOT NULL,
    KnowledgeId         varchar(40) GENERATED ALWAYS AS
                                   (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                       || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    PublishedVersionNo  integer,
    Enabled             boolean     NOT NULL DEFAULT true,
    insert_dt           timestamp   NOT NULL DEFAULT now(),
    insert_user         varchar(20),
    update_dt           timestamp,
    update_user         varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_km_tbknowledge_doctype CHECK (DocType = 'KM'),
    CONSTRAINT fk_km_tbknowledge_issuedserial
        FOREIGN KEY (DocType, OrgCode, PeriodKey, Seq)
        REFERENCES SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT uq_km_tbknowledge_knowledgeid UNIQUE (KnowledgeId)
);

COMMENT ON TABLE  KM_tbKnowledge                     IS '知識主檔；只保存身分資料，內容皆在 KM_ttKnowledgeVersion 版控之下';
COMMENT ON COLUMN KM_tbKnowledge.DocType             IS '知識類型碼 (PK)，固定為 KM';
COMMENT ON COLUMN KM_tbKnowledge.OrgCode             IS '歸屬組織／部門代碼 (PK)，取自 SYS_tbOrg.SysCode；不分部門時為空字串';
COMMENT ON COLUMN KM_tbKnowledge.PeriodKey           IS '日期序列碼 (PK)，格式 YYYYMMDD';
COMMENT ON COLUMN KM_tbKnowledge.Seq                 IS '動態流水號 (PK)';
COMMENT ON COLUMN KM_tbKnowledge.KnowledgeId         IS 'DocType-OrgCode-PeriodKey-Seq，由前四欄自動計算產生（Seq 補零 4 碼、空 OrgCode 省略該段）並建立 UNIQUE 約束';
COMMENT ON COLUMN KM_tbKnowledge.PublishedVersionNo  IS '目前上架版本號；NULL 表示尚未發行';
COMMENT ON COLUMN KM_tbKnowledge.Enabled             IS '是否啟用；停用即下架，已發行版本保留';
COMMENT ON COLUMN KM_tbKnowledge.insert_dt           IS '建立時間';
COMMENT ON COLUMN KM_tbKnowledge.insert_user         IS '建立人員';
COMMENT ON COLUMN KM_tbKnowledge.update_dt           IS '最後更新時間';
COMMENT ON COLUMN KM_tbKnowledge.update_user         IS '最後更新人員';

CREATE INDEX ix_km_tbknowledge_enabled ON KM_tbKnowledge (Enabled);

-- ----------------------------------------------------------------------------
-- KM_ttKnowledgeVersion（知識版本表）
-- 每列為一個版本的主題、描述、分類、中捷專案編碼等資料；本表不存內文，知識內容一律
-- 以附檔提供，依書表／文件架構（DOC_tbDocument／DOC_ttDocumentVersion）管理，並以
-- DOC_ttDocumentAttachment（BizTableName='KM_ttKnowledgeVersion'）關聯；附檔文件只有一個版本，
-- 更換內容須新增一份文件（新 DocumentId），主要文件編號記於 DocumentId。
-- 狀態：DRAFT → REVIEWING → PUBLISHED → ARCHIVED；
-- REVIEWING → DRAFT（簽核撤回）；DRAFT → CANCELLED（放棄曾送審的草稿）。
-- 送審時建立 WF_ttProcess（BizTableName='KM_ttKnowledgeVersion'，
-- BizDataId=KnowledgeId || '#' || VersionNo）並寫入 Process_Id；
-- trigger 確保只有簽核通過（APPROVED）的版本才能發行，且非草稿內容不可修改。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_ttKnowledgeVersion (
    KnowledgeId     varchar(40)   NOT NULL REFERENCES KM_tbKnowledge (KnowledgeId),
    VersionNo       integer       NOT NULL,
    Category_id     integer       NOT NULL REFERENCES KM_tbCategory (Id),
    TmrtProjectCode varchar(30),
    Subject         varchar(200)  NOT NULL,
    Summary         varchar(1000),
    VersionNote     varchar(500),
    StartDate       date,
    EndDate         date,
    DocumentId      varchar(40)   REFERENCES DOC_tbDocument (DocumentId),
    VersionStatus   varchar(15)   NOT NULL DEFAULT 'DRAFT',
    Process_Id      varchar(40)   REFERENCES WF_ttProcess (Id),
    Submitted_dt    timestamp,
    Submitted_user  varchar(20),
    Published_dt    timestamp,
    Archived_dt     timestamp,
    insert_dt       timestamp     NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    update_dt       timestamp,
    update_user     varchar(20),
    PRIMARY KEY (KnowledgeId, VersionNo),
    CONSTRAINT ck_km_ttknowledgeversion_versionno CHECK (VersionNo > 0),
    CONSTRAINT ck_km_ttknowledgeversion_subject   CHECK (length(btrim(Subject)) > 0),
    -- 上架期間 StartDate～EndDate 為閉區間；NULL 表示該端不限。
    -- 發行後狀態不隨日期改變，前台以
    --   (StartDate IS NULL OR StartDate <= CURRENT_DATE) AND (EndDate IS NULL OR EndDate >= CURRENT_DATE)
    -- 篩選；開始日期未到或結束日期已過的 PUBLISHED 版本前台不顯示。
    CONSTRAINT ck_km_ttknowledgeversion_date_range
        CHECK (StartDate IS NULL OR EndDate IS NULL OR EndDate >= StartDate),
    -- 專案編碼統一存大寫、去除前後空白，避免以大小寫或空白差異繞過唯一性
    CONSTRAINT ck_km_ttknowledgeversion_projectcode
        CHECK (TmrtProjectCode IS NULL
               OR (TmrtProjectCode = upper(btrim(TmrtProjectCode)) AND TmrtProjectCode <> '')),
    -- 專案編碼不得重複使用：同一編碼只能屬於一則知識（同一知識的各版本可沿用）；
    -- 涵蓋所有狀態的版本（含 ARCHIVED／CANCELLED），用過的編碼不會再釋出給其他知識。
    -- 需 btree_gist（已於人事組織段落 SYS_tbUserPosition 前建立）。
    CONSTRAINT ex_km_ttknowledgeversion_projectcode EXCLUDE USING gist (
        TmrtProjectCode WITH =,
        KnowledgeId     WITH <>
    ),
    CONSTRAINT ck_km_ttknowledgeversion_status
        CHECK (
            (VersionStatus = 'DRAFT'
                AND Published_dt IS NULL AND Archived_dt IS NULL)
            OR (VersionStatus = 'REVIEWING' AND Process_Id IS NOT NULL AND Submitted_dt IS NOT NULL
                AND Published_dt IS NULL AND Archived_dt IS NULL)
            OR (VersionStatus = 'PUBLISHED' AND Process_Id IS NOT NULL
                AND Published_dt IS NOT NULL AND Archived_dt IS NULL)
            OR (VersionStatus = 'ARCHIVED' AND Process_Id IS NOT NULL
                AND Published_dt IS NOT NULL AND Archived_dt IS NOT NULL)
            OR (VersionStatus = 'CANCELLED' AND Process_Id IS NOT NULL
                AND Published_dt IS NULL AND Archived_dt IS NULL)
        ),
    -- 主要文件編號送審後（REVIEWING／PUBLISHED／ARCHIVED）必填
    CONSTRAINT ck_km_ttknowledgeversion_document_required
        CHECK (VersionStatus IN ('DRAFT', 'CANCELLED') OR DocumentId IS NOT NULL)
);

COMMENT ON TABLE  KM_ttKnowledgeVersion                 IS '知識版本表；內容、分類、標籤、權限皆隨版本控管，簽核通過（WF APPROVED）方可發行';
COMMENT ON COLUMN KM_ttKnowledgeVersion.KnowledgeId     IS '所屬知識代碼 (PK，FK: KM_tbKnowledge.KnowledgeId)';
COMMENT ON COLUMN KM_ttKnowledgeVersion.VersionNo       IS '版本號 (PK)，由 1 起算';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Category_id     IS '所屬分類 (FK: KM_tbCategory.Id)';
COMMENT ON COLUMN KM_ttKnowledgeVersion.TmrtProjectCode IS '中捷公司專案編碼，如 TMRT-HRD-GEN-0-2045；使用者自行管理（非系統發號），屬版控內容，變更須開新版本並經電子簽核；不得重複使用（EXCLUDE：同一編碼只屬於一則知識），存大寫去空白；格式由應用層驗證';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Subject         IS '主題';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Summary         IS '主題描述／摘要';
COMMENT ON COLUMN KM_ttKnowledgeVersion.VersionNote     IS '改版說明';
COMMENT ON COLUMN KM_ttKnowledgeVersion.StartDate       IS '開始日期（含當日起上架）；NULL 表示簽核通過即上架；屬版控內容，變更須開新版本並經電子簽核';
COMMENT ON COLUMN KM_ttKnowledgeVersion.EndDate        IS '結束日期（含當日仍有效）；NULL 表示不限期；屬版控內容，變更須開新版本並經電子簽核';
COMMENT ON COLUMN KM_ttKnowledgeVersion.DocumentId      IS '主要文件編號 (FK: DOC_tbDocument.DocumentId，如 DOC-20261125-0001)；附檔文件只有一個版本，不另存文件版本號；送審後必填';
COMMENT ON COLUMN KM_ttKnowledgeVersion.VersionStatus   IS 'DRAFT／REVIEWING／PUBLISHED／ARCHIVED／CANCELLED';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Process_Id      IS '最後一次送審的電子簽核流程 (FK: WF_ttProcess.Id)';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Submitted_dt    IS '最後一次送審時間';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Submitted_user  IS '最後一次送審人員';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Published_dt    IS '發行上架時間（簽核通過時寫入）';
COMMENT ON COLUMN KM_ttKnowledgeVersion.Archived_dt     IS '被新版取代時間';
COMMENT ON COLUMN KM_ttKnowledgeVersion.insert_dt       IS '建立時間';
COMMENT ON COLUMN KM_ttKnowledgeVersion.insert_user     IS '建立人員（版本作者）';
COMMENT ON COLUMN KM_ttKnowledgeVersion.update_dt       IS '最後修改時間';
COMMENT ON COLUMN KM_ttKnowledgeVersion.update_user     IS '最後修改人員';

ALTER TABLE KM_tbKnowledge
    ADD CONSTRAINT fk_km_tbknowledge_publishedversion
    FOREIGN KEY (KnowledgeId, PublishedVersionNo)
    REFERENCES KM_ttKnowledgeVersion (KnowledgeId, VersionNo)
    DEFERRABLE INITIALLY DEFERRED;

-- 每則知識最多一個進行中版本、最多一個上架版本；一個流程只綁定一個版本
CREATE UNIQUE INDEX ux_km_ttknowledgeversion_open
    ON KM_ttKnowledgeVersion (KnowledgeId)
    WHERE VersionStatus IN ('DRAFT', 'REVIEWING');
CREATE UNIQUE INDEX ux_km_ttknowledgeversion_published
    ON KM_ttKnowledgeVersion (KnowledgeId)
    WHERE VersionStatus = 'PUBLISHED';
CREATE UNIQUE INDEX ux_km_ttknowledgeversion_process
    ON KM_ttKnowledgeVersion (Process_Id)
    WHERE Process_Id IS NOT NULL;
CREATE INDEX ix_km_ttknowledgeversion_category_published
    ON KM_ttKnowledgeVersion (Category_id)
    WHERE VersionStatus = 'PUBLISHED';
CREATE INDEX ix_km_ttknowledgeversion_author
    ON KM_ttKnowledgeVersion (insert_user, VersionStatus);
-- 依專案編碼查詢由 ex_km_ttknowledgeversion_projectcode 的 GiST 索引支援，不另建索引
-- 依文件反查引用它的知識版本（文件改版前評估影響範圍）
CREATE INDEX ix_km_ttknowledgeversion_document
    ON KM_ttKnowledgeVersion (DocumentId);

-- 版本守門：新增只能是未送審草稿；非草稿內容鎖定；狀態依規則轉換；
-- 送審須綁定本版本的流程、發行須該流程 APPROVED、撤回須該流程 WITHDRAWN；
-- 只有從未送審的草稿可刪除。
CREATE OR REPLACE FUNCTION km_guard_knowledgeversion()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_biz_table  varchar(100);
    v_biz_id     varchar(50);
    v_status     varchar(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.VersionStatus <> 'DRAFT' OR NEW.Process_Id IS NOT NULL THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 新增的版本必須為未送審的 DRAFT';
        END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'DELETE' THEN
        IF OLD.VersionStatus <> 'DRAFT' OR OLD.Process_Id IS NOT NULL THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 只有從未送審的 DRAFT 可刪除（%#%）', OLD.KnowledgeId, OLD.VersionNo;
        END IF;
        RETURN OLD;
    END IF;

    -- UPDATE
    IF NEW.KnowledgeId <> OLD.KnowledgeId OR NEW.VersionNo <> OLD.VersionNo THEN
        RAISE EXCEPTION 'KM_ttKnowledgeVersion 不允許修改 KnowledgeId／VersionNo';
    END IF;

    IF OLD.VersionStatus <> 'DRAFT' THEN
        IF (NEW.Category_id, NEW.TmrtProjectCode, NEW.Subject, NEW.Summary, NEW.VersionNote, NEW.StartDate,
            NEW.EndDate, NEW.DocumentId)
           IS DISTINCT FROM (OLD.Category_id, OLD.TmrtProjectCode, OLD.Subject, OLD.Summary, OLD.VersionNote, OLD.StartDate,
            OLD.EndDate, OLD.DocumentId) THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 非草稿版本內容不可修改，請建立新版本（%#%）', OLD.KnowledgeId, OLD.VersionNo;
        END IF;
        IF NEW.Process_Id IS DISTINCT FROM OLD.Process_Id
           OR NEW.Submitted_dt IS DISTINCT FROM OLD.Submitted_dt
           OR NEW.Submitted_user IS DISTINCT FROM OLD.Submitted_user THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 非草稿版本不可更換送審流程或送審資訊';
        END IF;
        IF OLD.VersionStatus IN ('PUBLISHED', 'ARCHIVED')
           AND NEW.Published_dt IS DISTINCT FROM OLD.Published_dt THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 不可修改已發行版本的發行時間';
        END IF;
        IF OLD.VersionStatus = 'ARCHIVED'
           AND NEW.Archived_dt IS DISTINCT FROM OLD.Archived_dt THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 不可修改已封存版本的封存時間';
        END IF;
    END IF;

    IF NEW.VersionStatus <> OLD.VersionStatus THEN
        IF NOT ((OLD.VersionStatus, NEW.VersionStatus) IN (
                ('DRAFT', 'REVIEWING'),
                ('REVIEWING', 'DRAFT'),
                ('REVIEWING', 'PUBLISHED'),
                ('PUBLISHED', 'ARCHIVED'),
                ('DRAFT', 'CANCELLED'))) THEN
            RAISE EXCEPTION 'KM_ttKnowledgeVersion 不允許的狀態轉換：% → %', OLD.VersionStatus, NEW.VersionStatus;
        END IF;

        IF NEW.VersionStatus IN ('REVIEWING', 'PUBLISHED') OR (OLD.VersionStatus = 'REVIEWING' AND NEW.VersionStatus = 'DRAFT') THEN
            SELECT BizTableName, BizDataId, ProcessStatus
              INTO v_biz_table, v_biz_id, v_status
              FROM WF_ttProcess
             WHERE Id = NEW.Process_Id
               FOR SHARE;

            IF v_biz_table IS DISTINCT FROM 'KM_ttKnowledgeVersion'
               OR v_biz_id IS DISTINCT FROM (NEW.KnowledgeId || '#' || NEW.VersionNo) THEN
                RAISE EXCEPTION 'KM_ttKnowledgeVersion 送審流程 % 未綁定本版本（%#%）', NEW.Process_Id, NEW.KnowledgeId, NEW.VersionNo;
            END IF;

            IF NEW.VersionStatus = 'PUBLISHED' AND v_status <> 'APPROVED' THEN
                RAISE EXCEPTION 'KM_ttKnowledgeVersion 電子簽核未通過（流程 % 狀態 %），不可發行', NEW.Process_Id, v_status;
            END IF;
            IF NEW.VersionStatus = 'DRAFT' AND v_status <> 'WITHDRAWN' THEN
                RAISE EXCEPTION 'KM_ttKnowledgeVersion 簽核流程 % 尚未撤回（狀態 %），不可退回草稿', NEW.Process_Id, v_status;
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_km_ttknowledgeversion_guard
BEFORE INSERT OR UPDATE OR DELETE ON KM_ttKnowledgeVersion
FOR EACH ROW
EXECUTE FUNCTION km_guard_knowledgeversion();

-- 版本子表守門（標籤、權限）：所屬版本必須為 DRAFT 才可新增、修改、刪除。
-- 以 FOR SHARE 鎖住版本列，避免與送審（DRAFT → REVIEWING）並行時漏擋。
CREATE OR REPLACE FUNCTION km_guard_knowledgeversion_child()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_status varchar(15);
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        SELECT VersionStatus INTO v_status
          FROM KM_ttKnowledgeVersion
         WHERE KnowledgeId = OLD.KnowledgeId AND VersionNo = OLD.VersionNo
           FOR SHARE;
        IF v_status IS DISTINCT FROM 'DRAFT' THEN
            RAISE EXCEPTION '% 所屬版本（%#%）非草稿，不可異動', TG_TABLE_NAME, OLD.KnowledgeId, OLD.VersionNo;
        END IF;
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        SELECT VersionStatus INTO v_status
          FROM KM_ttKnowledgeVersion
         WHERE KnowledgeId = NEW.KnowledgeId AND VersionNo = NEW.VersionNo
           FOR SHARE;
        IF v_status IS DISTINCT FROM 'DRAFT' THEN
            RAISE EXCEPTION '% 所屬版本（%#%）非草稿，不可異動', TG_TABLE_NAME, NEW.KnowledgeId, NEW.VersionNo;
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- KM_ttKnowledgeVersionTag（知識版本標籤表）
-- 標籤隨版本控管；同一版本內標籤名稱不得重複。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_ttKnowledgeVersionTag (
    KnowledgeId  varchar(40) NOT NULL,
    VersionNo    integer     NOT NULL,
    TagName      varchar(50) NOT NULL,
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    PRIMARY KEY (KnowledgeId, VersionNo, TagName),
    CONSTRAINT fk_km_ttknowledgeversiontag_version
        FOREIGN KEY (KnowledgeId, VersionNo)
        REFERENCES KM_ttKnowledgeVersion (KnowledgeId, VersionNo),
    CONSTRAINT ck_km_ttknowledgeversiontag_tagname CHECK (length(btrim(TagName)) > 0)
);

COMMENT ON TABLE  KM_ttKnowledgeVersionTag              IS '知識版本標籤表；標籤隨版本控管，非草稿版本不可異動';
COMMENT ON COLUMN KM_ttKnowledgeVersionTag.KnowledgeId  IS '所屬知識代碼 (PK)';
COMMENT ON COLUMN KM_ttKnowledgeVersionTag.VersionNo    IS '所屬版本號 (PK；與 KnowledgeId 組成 FK: KM_ttKnowledgeVersion)';
COMMENT ON COLUMN KM_ttKnowledgeVersionTag.TagName      IS '標籤名稱 (PK)，同一版本內不可重複且不可為空白';
COMMENT ON COLUMN KM_ttKnowledgeVersionTag.insert_dt    IS '建立時間';
COMMENT ON COLUMN KM_ttKnowledgeVersionTag.insert_user  IS '建立人員';

CREATE INDEX ix_km_ttknowledgeversiontag_tagname ON KM_ttKnowledgeVersionTag (TagName);

CREATE TRIGGER trg_km_ttknowledgeversiontag_guard
BEFORE INSERT OR UPDATE OR DELETE ON KM_ttKnowledgeVersionTag
FOR EACH ROW
EXECUTE FUNCTION km_guard_knowledgeversion_child();

-- ----------------------------------------------------------------------------
-- KM_ttKnowledgeVersionPermission（知識版本權限設定表）
-- 權限隨版本控管，只有 PUBLISHED 版本的規則生效；規則採 OR，無符合規則時預設拒絕。
-- 三級權限 READ < DOWNLOAD < EDIT，高階隱含低階；ALL（所有登入使用者）僅能 READ；不提供匿名存取。
-- 線上瀏覽一律受限（僅圖檔與 PDF、PDF 逐頁轉圖、前端 Canvas 渲染加浮水印），不論權限層級；
-- 只有 DOWNLOAD／EDIT 可另行下載原始檔。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_ttKnowledgeVersionPermission (
    Id               integer     GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    KnowledgeId      varchar(40) NOT NULL,
    VersionNo        integer     NOT NULL,
    TargetType       varchar(10) NOT NULL,
    User_No          varchar(20) REFERENCES SYS_tbUser (User_No),
    UserGroup_id     integer     REFERENCES SYS_tbGroup (Id),
    Org_id           integer     REFERENCES SYS_tbOrg (Id),
    PermissionLevel  varchar(10) NOT NULL,
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    update_dt        timestamp,
    update_user      varchar(20),
    CONSTRAINT fk_km_ttknowledgeversionpermission_version
        FOREIGN KEY (KnowledgeId, VersionNo)
        REFERENCES KM_ttKnowledgeVersion (KnowledgeId, VersionNo),
    CONSTRAINT ck_km_ttknowledgeversionpermission_target
        CHECK (
            (TargetType = 'ALL' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NULL
                AND PermissionLevel = 'READ')
            OR (TargetType = 'USER' AND User_No IS NOT NULL AND UserGroup_id IS NULL AND Org_id IS NULL
                AND PermissionLevel IN ('READ', 'DOWNLOAD', 'EDIT'))
            OR (TargetType = 'GROUP' AND User_No IS NULL AND UserGroup_id IS NOT NULL AND Org_id IS NULL
                AND PermissionLevel IN ('READ', 'DOWNLOAD', 'EDIT'))
            OR (TargetType = 'ORG' AND User_No IS NULL AND UserGroup_id IS NULL AND Org_id IS NOT NULL
                AND PermissionLevel IN ('READ', 'DOWNLOAD', 'EDIT'))
        )
);

COMMENT ON TABLE  KM_ttKnowledgeVersionPermission                  IS '知識版本權限設定表；隨版本控管，只有 PUBLISHED 版本的規則生效，多筆規則採 OR，無符合規則時預設拒絕';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.Id               IS '流水號 (PK)';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.KnowledgeId      IS '所屬知識代碼';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.VersionNo        IS '所屬版本號 (與 KnowledgeId 組成 FK: KM_ttKnowledgeVersion)';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.TargetType       IS '授權對象類型：ALL（所有登入使用者）／USER／GROUP／ORG';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.User_No          IS 'TargetType=USER 時的使用者帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.UserGroup_id     IS 'TargetType=GROUP 時的群組 id (FK: SYS_tbGroup.Id)';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.Org_id           IS 'TargetType=ORG 時的組織 id (FK: SYS_tbOrg.Id)，授權包含下層組織';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.PermissionLevel  IS '權限層級（高階隱含低階）：READ（僅線上瀏覽上架版本）／DOWNLOAD（READ＋下載原始檔）／EDIT（DOWNLOAD＋建立新版本並編輯草稿）；ALL 僅能 READ；線上瀏覽不論層級一律僅支援圖檔與 PDF（PDF 逐頁轉圖），前端 Canvas 渲染並加閱讀者浮水印';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.insert_dt        IS '建立時間';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.insert_user      IS '建立人員';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.update_dt        IS '最後更新時間';
COMMENT ON COLUMN KM_ttKnowledgeVersionPermission.update_user      IS '最後更新人員';

CREATE INDEX ix_km_ttknowledgeversionpermission_version
    ON KM_ttKnowledgeVersionPermission (KnowledgeId, VersionNo);
CREATE UNIQUE INDEX ux_km_ttknowledgeversionpermission_all
    ON KM_ttKnowledgeVersionPermission (KnowledgeId, VersionNo)
    WHERE TargetType = 'ALL';
CREATE UNIQUE INDEX ux_km_ttknowledgeversionpermission_user
    ON KM_ttKnowledgeVersionPermission (KnowledgeId, VersionNo, User_No, PermissionLevel)
    WHERE TargetType = 'USER';
CREATE UNIQUE INDEX ux_km_ttknowledgeversionpermission_group
    ON KM_ttKnowledgeVersionPermission (KnowledgeId, VersionNo, UserGroup_id, PermissionLevel)
    WHERE TargetType = 'GROUP';
CREATE UNIQUE INDEX ux_km_ttknowledgeversionpermission_org
    ON KM_ttKnowledgeVersionPermission (KnowledgeId, VersionNo, Org_id, PermissionLevel)
    WHERE TargetType = 'ORG';

CREATE TRIGGER trg_km_ttknowledgeversionpermission_guard
BEFORE INSERT OR UPDATE OR DELETE ON KM_ttKnowledgeVersionPermission
FOR EACH ROW
EXECUTE FUNCTION km_guard_knowledgeversion_child();

-- ----------------------------------------------------------------------------
-- KM_ttKnowledgeLog（知識管理操作紀錄表）
-- 知識管理模組的所有操作（含附檔瀏覽、下載、上傳）只記錄於本表，不另寫入 DOC_ttDocumentLog。
-- PDF 逐頁轉圖輸出，但同一次開啟只記錄一筆 VIEW，逐頁請求不另記錄。
-- 知識、版本、文件、帳號及切換紀錄為邏輯關聯，以保留失敗及刪除後的歷程；append-only。
-- ----------------------------------------------------------------------------
CREATE TABLE KM_ttKnowledgeLog (
    Id                bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    KnowledgeId       varchar(40),
    VersionNo         integer,
    DocumentId        varchar(40),
    Action            varchar(20)  NOT NULL,
    Result            varchar(10)  NOT NULL,
    ActorType         varchar(10)  NOT NULL,
    ActorUser_No      varchar(20),
    EffectiveUser_No  varchar(20),
    ImpersonationId   bigint,
    EventTime         timestamptz  NOT NULL DEFAULT clock_timestamp(),
    RequestId         varchar(100),
    ClientIp          inet,
    UserAgent         text,
    Detail            jsonb,
    CONSTRAINT ck_km_ttknowledgelog_action CHECK (Action IN (
        'CREATE', 'UPDATE', 'DELETE', 'ATTACH', 'DETACH', 'SUBMIT', 'WITHDRAW', 'CANCEL',
        'PUBLISH', 'ENABLE', 'DISABLE', 'VIEW', 'DOWNLOAD')),
    CONSTRAINT ck_km_ttknowledgelog_result CHECK (Result IN ('SUCCESS', 'DENIED', 'ERROR')),
    CONSTRAINT ck_km_ttknowledgelog_target CHECK (
        (Result <> 'SUCCESS' OR KnowledgeId IS NOT NULL)
        AND (VersionNo IS NULL OR (KnowledgeId IS NOT NULL AND VersionNo > 0))
        AND (Result <> 'SUCCESS' OR Action NOT IN ('VIEW', 'DOWNLOAD', 'ATTACH', 'DETACH') OR DocumentId IS NOT NULL)
    ),
    CONSTRAINT ck_km_ttknowledgelog_actor CHECK (
        (ActorType = 'USER' AND ActorUser_No IS NOT NULL AND EffectiveUser_No IS NOT NULL)
        OR (ActorType = 'SYSTEM' AND ActorUser_No IS NULL
            AND EffectiveUser_No IS NULL AND ImpersonationId IS NULL)
    ),
    CONSTRAINT ck_km_ttknowledgelog_detail CHECK (Detail IS NULL OR jsonb_typeof(Detail) = 'object')
);

COMMENT ON TABLE  KM_ttKnowledgeLog                   IS '知識管理操作紀錄表；append-only，知識管理操作（含附檔瀏覽、下載）不另寫入 DOC_ttDocumentLog';
COMMENT ON COLUMN KM_ttKnowledgeLog.Id                IS '流水號 (PK)';
COMMENT ON COLUMN KM_ttKnowledgeLog.KnowledgeId       IS '知識代碼；失敗且無法取得時可為 NULL，邏輯關聯';
COMMENT ON COLUMN KM_ttKnowledgeLog.VersionNo         IS '操作的知識版本；未涉及或無法確認時為 NULL';
COMMENT ON COLUMN KM_ttKnowledgeLog.DocumentId        IS '操作的附檔文件編號；VIEW／DOWNLOAD／ATTACH／DETACH 成功時必填，邏輯關聯';
COMMENT ON COLUMN KM_ttKnowledgeLog.Action            IS 'CREATE、UPDATE、DELETE、ATTACH、DETACH、SUBMIT、WITHDRAW、CANCEL、PUBLISH、ENABLE、DISABLE、VIEW、DOWNLOAD';
COMMENT ON COLUMN KM_ttKnowledgeLog.Result            IS 'SUCCESS、DENIED、ERROR';
COMMENT ON COLUMN KM_ttKnowledgeLog.ActorType         IS 'USER、SYSTEM（知識管理不提供匿名存取）';
COMMENT ON COLUMN KM_ttKnowledgeLog.ActorUser_No      IS '實際操作者帳號；USER 必填';
COMMENT ON COLUMN KM_ttKnowledgeLog.EffectiveUser_No  IS '操作時使用的帳號；USER 必填';
COMMENT ON COLUMN KM_ttKnowledgeLog.ImpersonationId   IS '管理員切換帳號紀錄的邏輯關聯';
COMMENT ON COLUMN KM_ttKnowledgeLog.EventTime         IS '伺服器記錄時間';
COMMENT ON COLUMN KM_ttKnowledgeLog.RequestId         IS '請求追蹤識別碼';
COMMENT ON COLUMN KM_ttKnowledgeLog.ClientIp          IS '請求來源 IP';
COMMENT ON COLUMN KM_ttKnowledgeLog.UserAgent         IS '請求 User-Agent';
COMMENT ON COLUMN KM_ttKnowledgeLog.Detail            IS '經過濾的操作摘要，JSON 物件（如變更欄位、簽核流程編號、錯誤代碼）';

CREATE OR REPLACE FUNCTION km_prevent_knowledgelog_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'KM_ttKnowledgeLog 僅允許 INSERT，不允許 UPDATE 或 DELETE';
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_km_ttknowledgelog_prevent_change
BEFORE UPDATE OR DELETE ON KM_ttKnowledgeLog
FOR EACH ROW
EXECUTE FUNCTION km_prevent_knowledgelog_change();

CREATE INDEX ix_km_ttknowledgelog_knowledge_time ON KM_ttKnowledgeLog (KnowledgeId, EventTime);
CREATE INDEX ix_km_ttknowledgelog_document_time  ON KM_ttKnowledgeLog (DocumentId, EventTime);
CREATE INDEX ix_km_ttknowledgelog_actor_time     ON KM_ttKnowledgeLog (ActorUser_No, EventTime);
CREATE INDEX ix_km_ttknowledgelog_requestid      ON KM_ttKnowledgeLog (RequestId);

-- ============================================================================
-- 公告資料表（模組代碼 ANN）
-- 發布前由發布者的直屬主管審核，為本模組自己的流程，不使用 WF_* 資料表。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ANN_tcCategory（公告分類代碼表）
-- 由資訊處管理者維護；分類只能以 Enabled = false 停用，不提供刪除。
-- ----------------------------------------------------------------------------
CREATE TABLE ANN_tcCategory (
    Id           integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    Name         varchar(50) NOT NULL,
    Purpose      varchar(200),
    Ord          integer     NOT NULL DEFAULT 0,
    Enabled      boolean     NOT NULL DEFAULT true,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT uq_ann_tccategory_name UNIQUE (Name),
    CONSTRAINT ck_ann_tccategory_name CHECK (btrim(Name) <> '')
);

COMMENT ON TABLE  ANN_tcCategory IS '公告分類代碼表；由資訊處管理者維護';
COMMENT ON COLUMN ANN_tcCategory.Id                  IS '流水號 (PK)';
COMMENT ON COLUMN ANN_tcCategory.Name                IS '分類名稱 (UNIQUE)';
COMMENT ON COLUMN ANN_tcCategory.Purpose             IS '用途說明';
COMMENT ON COLUMN ANN_tcCategory.Ord                 IS '排序';
COMMENT ON COLUMN ANN_tcCategory.Enabled             IS '是否啟用；停用後不可再選用，既有公告仍正常顯示分類名稱';
COMMENT ON COLUMN ANN_tcCategory.update_dt           IS '更新時間';
COMMENT ON COLUMN ANN_tcCategory.update_user         IS '更新人員';
COMMENT ON COLUMN ANN_tcCategory.insert_dt           IS '新增時間';
COMMENT ON COLUMN ANN_tcCategory.insert_user         IS '新增人員';

-- 初始資料：沿用首頁 DEMO 的分類，管理者可自行調整
INSERT INTO ANN_tcCategory (Name, Ord, insert_user) VALUES
    ('公告', 10, 'SYSTEM'),
    ('營運', 20, 'SYSTEM'),
    ('行政', 30, 'SYSTEM'),
    ('資訊', 40, 'SYSTEM'),
    ('人事', 50, 'SYSTEM');

-- ----------------------------------------------------------------------------
-- ANN_tbAnnouncement（公告主檔）
-- 公告編號沿用 SYS_ttIssuedSerialNumber（DocType='ANN'，如 ANN-IT-20261231-0001）；不提供草稿，送出審核才取號新增。
-- 狀態：REVIEWING → PUBLISHED → REVOKED；REVIEWING → RETURNED → REVIEWING；RETURNED → VOIDED（作廢，資料保留）。
-- 排程中／上架／下架由 PUBLISHED 依 StartTime、EndTime 推算，不另存狀態。
-- 審核中不可撤回或修改；內容僅 RETURNED 可由發布者修改；置頂僅 PUBLISHED 可設定。
-- ----------------------------------------------------------------------------
CREATE TABLE ANN_tbAnnouncement (
    DocType             varchar(4)   NOT NULL DEFAULT 'ANN',
    OrgCode             varchar(10)  NOT NULL,
    PeriodKey           varchar(8)   NOT NULL,
    Seq                 integer      NOT NULL,
    AnnouncementId      varchar(40)  GENERATED ALWAYS AS
                                    (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                        || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    Category_id         integer      NOT NULL REFERENCES ANN_tcCategory (Id),
    Subject             varchar(200) NOT NULL,
    ContentType         varchar(10)  NOT NULL DEFAULT 'EDITOR',
    ContentHtml         text         NOT NULL,
    Publisher_User_No   varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    PublishOrg_id       integer      NOT NULL REFERENCES SYS_tbOrg (Id),
    StartTime           timestamp    NOT NULL,
    EndTime             timestamp,
    IsNotify            boolean      NOT NULL DEFAULT false,
    Notified_dt         timestamp,
    IsTop               boolean      NOT NULL DEFAULT false,
    TopOrd              integer,
    Status              varchar(15)  NOT NULL DEFAULT 'REVIEWING',
    Submitted_dt        timestamp    NOT NULL DEFAULT now(),
    Reviewer_User_No    varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Reviewed_dt         timestamp,
    ReviewedBy_User_No  varchar(20)  REFERENCES SYS_tbUser (User_No),
    ReviewComment       varchar(500),
    Revoked_dt          timestamp,
    Revoked_user        varchar(20),
    RevokeReason        varchar(200),
    update_dt           timestamp,
    update_user         varchar(20),
    insert_dt           timestamp    NOT NULL DEFAULT now(),
    insert_user         varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_ann_tbannouncement_doctype CHECK (DocType = 'ANN'),
    CONSTRAINT ck_ann_tbannouncement_orgcode CHECK (OrgCode <> ''),
    CONSTRAINT fk_ann_tbannouncement_issuedserial
        FOREIGN KEY (DocType, OrgCode, PeriodKey, Seq)
        REFERENCES SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT uq_ann_tbannouncement_announcementid UNIQUE (AnnouncementId),
    CONSTRAINT ck_ann_tbannouncement_contenttype CHECK (ContentType IN ('EDITOR', 'PDF')),
    -- 內文上限 15MB（UTF-8 位元組數，含內嵌圖片）
    CONSTRAINT ck_ann_tbannouncement_contentsize CHECK (octet_length(ContentHtml) <= 15728640),
    CONSTRAINT ck_ann_tbannouncement_period CHECK (EndTime IS NULL OR EndTime > StartTime),
    CONSTRAINT ck_ann_tbannouncement_notify CHECK (IsNotify OR Notified_dt IS NULL),
    CONSTRAINT ck_ann_tbannouncement_top CHECK (IsTop OR TopOrd IS NULL),
    CONSTRAINT ck_ann_tbannouncement_status CHECK (Status IN ('REVIEWING', 'RETURNED', 'PUBLISHED', 'REVOKED', 'VOIDED')),
    -- 審核結果：REVIEWING 為 NULL，其他狀態必填；退回須填原因
    CONSTRAINT ck_ann_tbannouncement_review CHECK (
        (Status = 'REVIEWING') = (Reviewed_dt IS NULL)
        AND (Status = 'REVIEWING') = (ReviewedBy_User_No IS NULL)
        AND (Status <> 'REVIEWING' OR ReviewComment IS NULL)
        AND (Status <> 'RETURNED' OR btrim(COALESCE(ReviewComment, '')) <> '')
    ),
    CONSTRAINT ck_ann_tbannouncement_revoke CHECK (
        (Status = 'REVOKED') = (Revoked_dt IS NOT NULL)
        AND (Status = 'REVOKED') = (Revoked_user IS NOT NULL)
        AND (Status = 'REVOKED' OR RevokeReason IS NULL)
    ),
    -- 發布者不可審核自己的公告（含代理審核）
    CONSTRAINT ck_ann_tbannouncement_selfreview CHECK (
        Reviewer_User_No <> Publisher_User_No
        AND (ReviewedBy_User_No IS NULL OR ReviewedBy_User_No <> Publisher_User_No)
    )
);

COMMENT ON TABLE  ANN_tbAnnouncement IS '公告主檔；由直屬主管審核，不走電子簽核；不提供草稿';
COMMENT ON COLUMN ANN_tbAnnouncement.DocType             IS '公告類型碼 (PK)，固定為 ''ANN''';
COMMENT ON COLUMN ANN_tbAnnouncement.OrgCode             IS '發布單位代碼 (PK)，依 PublishOrg_id 取 SYS_tbOrg.SysCode（未設定時沿用最近一個有值的上層單位，見「編號字串格式」）；不可為空字串';
COMMENT ON COLUMN ANN_tbAnnouncement.PeriodKey           IS '日期序列碼 (PK)，格式 YYYYMMDD';
COMMENT ON COLUMN ANN_tbAnnouncement.Seq                 IS '動態流水號 (PK)';
COMMENT ON COLUMN ANN_tbAnnouncement.AnnouncementId      IS '公告編號，由前四欄依「編號字串格式」自動計算產生，並建立 UNIQUE 約束';
COMMENT ON COLUMN ANN_tbAnnouncement.Category_id         IS '公告分類 (FK: ANN_tcCategory.Id)；送審時應用層須確認分類為啟用';
COMMENT ON COLUMN ANN_tbAnnouncement.Subject             IS '主旨（標題）';
COMMENT ON COLUMN ANN_tbAnnouncement.ContentType         IS '內文方式：EDITOR（文字編輯器）／PDF（上傳 PDF 轉圖）';
COMMENT ON COLUMN ANN_tbAnnouncement.ContentHtml         IS '公告內文（HTML），上限 15MB（15728640 bytes，含內嵌圖片）；寫入前須由後端過濾，防止 XSS；PDF 時由系統轉成圖片後產生，不保留 PDF 原檔';
COMMENT ON COLUMN ANN_tbAnnouncement.Publisher_User_No   IS '發布者（發起人）帳號 (FK: SYS_tbUser.User_No)；須具公告管理者角色';
COMMENT ON COLUMN ANN_tbAnnouncement.PublishOrg_id       IS '發布單位 (FK: SYS_tbOrg.Id)；從發布者的有效任職單位選定，預設主要任職；亦為尋找直屬主管的起點';
COMMENT ON COLUMN ANN_tbAnnouncement.StartTime           IS '上架時間；公告的發布日期以此為準';
COMMENT ON COLUMN ANN_tbAnnouncement.EndTime             IS '下架時間，須晚於 StartTime；NULL 表示持續上架';
COMMENT ON COLUMN ANN_tbAnnouncement.IsNotify            IS '上架時是否通知全部公告對象';
COMMENT ON COLUMN ANN_tbAnnouncement.Notified_dt         IS '通知送出時間，供排程判斷是否已發送，避免重複；僅 IsNotify = true 可填';
COMMENT ON COLUMN ANN_tbAnnouncement.IsTop               IS '是否置頂；新增畫面不提供，核准後由資訊處管理者設定';
COMMENT ON COLUMN ANN_tbAnnouncement.TopOrd              IS '置頂排序，數字小的在前；NULL 表示未調整過排序，不代表不置頂；僅 IsTop = true 可填';
COMMENT ON COLUMN ANN_tbAnnouncement.Status              IS '簽核狀態：REVIEWING（審核中）／RETURNED（退回）／PUBLISHED（已核准）／REVOKED（手動下架）／VOIDED（作廢，不顯示於管理清單）';
COMMENT ON COLUMN ANN_tbAnnouncement.Submitted_dt        IS '最後一次送審時間';
COMMENT ON COLUMN ANN_tbAnnouncement.Reviewer_User_No    IS '應審核的直屬主管帳號 (FK: SYS_tbUser.User_No)；送審時由應用層帶入，不可為發布者本人';
COMMENT ON COLUMN ANN_tbAnnouncement.Reviewed_dt         IS '最後一次審核時間；REVIEWING 為 NULL，其他狀態必填';
COMMENT ON COLUMN ANN_tbAnnouncement.ReviewedBy_User_No  IS '實際審核人帳號 (FK: SYS_tbUser.User_No)；代理審核時為代理人，不可為發布者本人；必填條件同 Reviewed_dt';
COMMENT ON COLUMN ANN_tbAnnouncement.ReviewComment       IS '最後一次審核意見；RETURNED 必填（退回原因）';
COMMENT ON COLUMN ANN_tbAnnouncement.Revoked_dt          IS '手動下架時間；僅 REVOKED 有值且必填';
COMMENT ON COLUMN ANN_tbAnnouncement.Revoked_user        IS '手動下架人員（發布者本人或系統管理員）；僅 REVOKED 有值且必填';
COMMENT ON COLUMN ANN_tbAnnouncement.RevokeReason        IS '手動下架原因；僅 REVOKED 可填';
COMMENT ON COLUMN ANN_tbAnnouncement.update_dt           IS '更新時間';
COMMENT ON COLUMN ANN_tbAnnouncement.update_user         IS '更新人員';
COMMENT ON COLUMN ANN_tbAnnouncement.insert_dt           IS '新增時間';
COMMENT ON COLUMN ANN_tbAnnouncement.insert_user         IS '新增人員';

CREATE INDEX ix_ann_tbannouncement_published ON ANN_tbAnnouncement (StartTime, EndTime) WHERE Status = 'PUBLISHED';
CREATE INDEX ix_ann_tbannouncement_reviewer  ON ANN_tbAnnouncement (Reviewer_User_No) WHERE Status = 'REVIEWING';
CREATE INDEX ix_ann_tbannouncement_publisher ON ANN_tbAnnouncement (Publisher_User_No, Status);
CREATE INDEX ix_ann_tbannouncement_category  ON ANN_tbAnnouncement (Category_id);
CREATE INDEX ix_ann_tbannouncement_org       ON ANN_tbAnnouncement (PublishOrg_id);

-- 公告守門：限制狀態轉換；內容僅 RETURNED 可修改；置頂僅 PUBLISHED 可設定；不可實體刪除（作廢改 Status = VOIDED）。
-- 操作者身分（發布者、直屬主管、代理人、公告管理者、系統管理員）由應用層驗證；手動下架限發布者本人或系統管理員。
CREATE OR REPLACE FUNCTION ann_guard_announcement()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.Status <> 'REVIEWING' OR NEW.IsTop THEN
            RAISE EXCEPTION 'ANN_tbAnnouncement 新增的公告必須為 REVIEWING 且未置頂';
        END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'ANN_tbAnnouncement 不可刪除，請改為作廢（%）', OLD.AnnouncementId;
    END IF;

    -- UPDATE
    IF (NEW.DocType, NEW.OrgCode, NEW.PeriodKey, NEW.Seq, NEW.Publisher_User_No, NEW.PublishOrg_id)
       IS DISTINCT FROM (OLD.DocType, OLD.OrgCode, OLD.PeriodKey, OLD.Seq, OLD.Publisher_User_No, OLD.PublishOrg_id) THEN
        RAISE EXCEPTION 'ANN_tbAnnouncement 不可變更公告編號、發布者或發布單位（%）', OLD.AnnouncementId;
    END IF;

    IF OLD.Status <> 'RETURNED'
       AND (NEW.Category_id, NEW.Subject, NEW.ContentType, NEW.ContentHtml, NEW.StartTime, NEW.EndTime, NEW.IsNotify)
           IS DISTINCT FROM (OLD.Category_id, OLD.Subject, OLD.ContentType, OLD.ContentHtml, OLD.StartTime, OLD.EndTime, OLD.IsNotify) THEN
        RAISE EXCEPTION 'ANN_tbAnnouncement 狀態 % 不可修改公告內容（%）', OLD.Status, OLD.AnnouncementId;
    END IF;

    IF OLD.Status <> 'PUBLISHED'
       AND (NEW.IsTop, NEW.TopOrd) IS DISTINCT FROM (OLD.IsTop, OLD.TopOrd) THEN
        RAISE EXCEPTION 'ANN_tbAnnouncement 狀態 % 不可變更置頂設定（%）', OLD.Status, OLD.AnnouncementId;
    END IF;

    IF NEW.Status <> OLD.Status
       AND (OLD.Status, NEW.Status) NOT IN (
            ('REVIEWING', 'PUBLISHED'),
            ('REVIEWING', 'RETURNED'),
            ('RETURNED', 'REVIEWING'),
            ('RETURNED', 'VOIDED'),
            ('PUBLISHED', 'REVOKED')) THEN
        RAISE EXCEPTION 'ANN_tbAnnouncement 不允許的狀態轉換：% → %（%）', OLD.Status, NEW.Status, OLD.AnnouncementId;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_ann_tbannouncement_guard
BEFORE INSERT OR UPDATE OR DELETE ON ANN_tbAnnouncement
FOR EACH ROW
EXECUTE FUNCTION ann_guard_announcement();

-- ----------------------------------------------------------------------------
-- ANN_tbAnnouncementTarget（公告對象表）
-- 多筆採 OR；以讀者開啟當下的任職單位與群組判斷，不展開名單。
-- 首次送審寫入順序：主檔 → 對象 → SUBMIT 審核紀錄（同一交易）。
-- ----------------------------------------------------------------------------
CREATE TABLE ANN_tbAnnouncementTarget (
    Id              integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    AnnouncementId  varchar(40) NOT NULL REFERENCES ANN_tbAnnouncement (AnnouncementId),
    TargetType      varchar(10) NOT NULL,
    User_No         varchar(20) REFERENCES SYS_tbUser (User_No),
    UserGroup_id    integer     REFERENCES SYS_tbGroup (Id),
    Org_id          integer     REFERENCES SYS_tbOrg (Id),
    insert_dt       timestamp   NOT NULL DEFAULT now(),
    insert_user     varchar(20),
    CONSTRAINT ck_ann_tbannouncementtarget_target CHECK (
        (TargetType = 'ALL'      AND User_No IS NULL     AND UserGroup_id IS NULL     AND Org_id IS NULL)
        OR (TargetType = 'USER'  AND User_No IS NOT NULL AND UserGroup_id IS NULL     AND Org_id IS NULL)
        OR (TargetType = 'GROUP' AND User_No IS NULL     AND UserGroup_id IS NOT NULL AND Org_id IS NULL)
        OR (TargetType = 'ORG'   AND User_No IS NULL     AND UserGroup_id IS NULL     AND Org_id IS NOT NULL)
    )
);

COMMENT ON TABLE  ANN_tbAnnouncementTarget IS '公告對象表；多筆採 OR，無符合對象時不可見';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.Id             IS '流水號 (PK)';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.AnnouncementId IS '公告編號 (FK: ANN_tbAnnouncement.AnnouncementId)';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.TargetType     IS '對象類型：ALL（所有登入使用者）／USER（指定人員）／GROUP（使用者群組）／ORG（組織，含下層）';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.User_No        IS 'TargetType=USER 時的使用者帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.UserGroup_id   IS 'TargetType=GROUP 時的使用者群組 id (FK: SYS_tbGroup.Id)；群組停用不影響既有公告';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.Org_id         IS 'TargetType=ORG 時的組織 id (FK: SYS_tbOrg.Id)，包含所有下層組織';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.insert_dt      IS '新增時間';
COMMENT ON COLUMN ANN_tbAnnouncementTarget.insert_user    IS '新增人員';

CREATE UNIQUE INDEX ux_ann_tbannouncementtarget_all
    ON ANN_tbAnnouncementTarget (AnnouncementId) WHERE TargetType = 'ALL';
CREATE UNIQUE INDEX ux_ann_tbannouncementtarget_user
    ON ANN_tbAnnouncementTarget (AnnouncementId, User_No) WHERE TargetType = 'USER';
CREATE UNIQUE INDEX ux_ann_tbannouncementtarget_group
    ON ANN_tbAnnouncementTarget (AnnouncementId, UserGroup_id) WHERE TargetType = 'GROUP';
CREATE UNIQUE INDEX ux_ann_tbannouncementtarget_org
    ON ANN_tbAnnouncementTarget (AnnouncementId, Org_id) WHERE TargetType = 'ORG';
CREATE INDEX ix_ann_tbannouncementtarget_announcement ON ANN_tbAnnouncementTarget (AnnouncementId);
CREATE INDEX ix_ann_tbannouncementtarget_user  ON ANN_tbAnnouncementTarget (User_No)      WHERE User_No IS NOT NULL;
CREATE INDEX ix_ann_tbannouncementtarget_group ON ANN_tbAnnouncementTarget (UserGroup_id) WHERE UserGroup_id IS NOT NULL;
CREATE INDEX ix_ann_tbannouncementtarget_org   ON ANN_tbAnnouncementTarget (Org_id)       WHERE Org_id IS NOT NULL;

-- 對象守門：公告為 RETURNED，或首次送審尚未寫入審核紀錄時，才可新增、刪除；一律不可修改。
-- 以 FOR SHARE 鎖住公告列，避免與重新送審並行時漏擋。
CREATE OR REPLACE FUNCTION ann_guard_announcementtarget()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_id      varchar(40);
    v_status  varchar(15);
BEGIN
    IF TG_OP = 'UPDATE' THEN
        RAISE EXCEPTION 'ANN_tbAnnouncementTarget 不可修改，請刪除後新增';
    END IF;

    v_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.AnnouncementId ELSE NEW.AnnouncementId END;

    SELECT Status INTO v_status
      FROM ANN_tbAnnouncement
     WHERE AnnouncementId = v_id
       FOR SHARE;

    IF v_status = 'RETURNED'
       OR (v_status = 'REVIEWING'
           AND NOT EXISTS (SELECT 1 FROM ANN_ttAnnouncementReview WHERE AnnouncementId = v_id)) THEN
        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        END IF;
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'ANN_tbAnnouncementTarget 公告 % 狀態 % 不可異動對象', v_id, COALESCE(v_status, '（不存在）');
END;
$$;

CREATE TRIGGER trg_ann_tbannouncementtarget_guard
BEFORE INSERT OR UPDATE OR DELETE ON ANN_tbAnnouncementTarget
FOR EACH ROW
EXECUTE FUNCTION ann_guard_announcementtarget();

-- ----------------------------------------------------------------------------
-- ANN_ttAnnouncementReview（公告審核紀錄表）
-- 每次送審、核准、退回、改派、手動下架、作廢各寫入一筆，與主檔狀態異動同一交易；append-only。
-- ----------------------------------------------------------------------------
CREATE TABLE ANN_ttAnnouncementReview (
    Id                  bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    AnnouncementId      varchar(40)  NOT NULL REFERENCES ANN_tbAnnouncement (AnnouncementId),
    Action              varchar(10)  NOT NULL,
    FromStatus          varchar(15),
    ToStatus            varchar(15)  NOT NULL,
    Actor_User_No       varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    Reviewer_User_No    varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    OnBehalfOf_User_No  varchar(20)  REFERENCES SYS_tbUser (User_No),
    Comment             varchar(500),
    Action_dt           timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT ck_ann_ttannouncementreview_from CHECK (Action = 'SUBMIT' OR FromStatus IS NOT NULL),
    CONSTRAINT ck_ann_ttannouncementreview_action CHECK (
        (Action = 'SUBMIT'      AND (FromStatus IS NULL OR FromStatus = 'RETURNED') AND ToStatus = 'REVIEWING')
        OR (Action = 'APPROVE'  AND FromStatus = 'REVIEWING' AND ToStatus = 'PUBLISHED')
        OR (Action = 'RETURN'   AND FromStatus = 'REVIEWING' AND ToStatus = 'RETURNED')
        OR (Action = 'REASSIGN' AND FromStatus = 'REVIEWING' AND ToStatus = 'REVIEWING')
        OR (Action = 'REVOKE'   AND FromStatus = 'PUBLISHED' AND ToStatus = 'REVOKED')
        OR (Action = 'VOID'     AND FromStatus = 'RETURNED'  AND ToStatus = 'VOIDED')
    ),
    -- 審核動作須由應審核人本人執行，或標示代理；其他動作不可標示代理
    CONSTRAINT ck_ann_ttannouncementreview_actor CHECK (
        CASE WHEN Action IN ('APPROVE', 'RETURN')
             THEN (Actor_User_No = Reviewer_User_No AND OnBehalfOf_User_No IS NULL)
                  OR (Actor_User_No <> Reviewer_User_No AND OnBehalfOf_User_No IS NOT NULL
                      AND OnBehalfOf_User_No = Reviewer_User_No)
             ELSE OnBehalfOf_User_No IS NULL
        END
    ),
    CONSTRAINT ck_ann_ttannouncementreview_comment CHECK (Action <> 'RETURN' OR btrim(COALESCE(Comment, '')) <> '')
);

COMMENT ON TABLE  ANN_ttAnnouncementReview IS '公告審核紀錄表；append-only，與主檔狀態異動同一交易寫入';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Id                 IS '流水號 (PK)';
COMMENT ON COLUMN ANN_ttAnnouncementReview.AnnouncementId     IS '公告編號 (FK: ANN_tbAnnouncement.AnnouncementId)';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Action             IS '動作：SUBMIT（送審，含退回後重送）／APPROVE（核准）／RETURN（退回）／REASSIGN（改派審核人）／REVOKE（手動下架）／VOID（作廢）';
COMMENT ON COLUMN ANN_ttAnnouncementReview.FromStatus         IS '動作前的公告狀態；首次送審為 NULL，其他動作必填';
COMMENT ON COLUMN ANN_ttAnnouncementReview.ToStatus           IS '動作後的公告狀態';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Actor_User_No      IS '實際執行人帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Reviewer_User_No   IS '動作當下的應審核主管帳號 (FK: SYS_tbUser.User_No)，快照保存；REASSIGN 為改派後的審核人';
COMMENT ON COLUMN ANN_ttAnnouncementReview.OnBehalfOf_User_No IS '代理審核時的原應審核人帳號 (FK: SYS_tbUser.User_No)；非代理為 NULL';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Comment            IS '審核意見／改派、手動下架或作廢原因；RETURN 必填';
COMMENT ON COLUMN ANN_ttAnnouncementReview.Action_dt          IS '執行時間';

CREATE INDEX ix_ann_ttannouncementreview_announcement ON ANN_ttAnnouncementReview (AnnouncementId, Action_dt);
CREATE INDEX ix_ann_ttannouncementreview_actor        ON ANN_ttAnnouncementReview (Actor_User_No, Action_dt);

CREATE OR REPLACE FUNCTION ann_prevent_announcementreview_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'ANN_ttAnnouncementReview 為 append-only，不允許 %', TG_OP;
END;
$$;

CREATE TRIGGER trg_ann_ttannouncementreview_prevent_change
BEFORE UPDATE OR DELETE ON ANN_ttAnnouncementReview
FOR EACH ROW
EXECUTE FUNCTION ann_prevent_announcementreview_change();

-- ----------------------------------------------------------------------------
-- ANN_ttAnnouncementRead（公告點閱紀錄表）
-- 每人每則公告一列；有列即已讀，每開啟一次明細 ReadCount 加 1（INSERT ... ON CONFLICT DO UPDATE）。
-- ----------------------------------------------------------------------------
CREATE TABLE ANN_ttAnnouncementRead (
    AnnouncementId  varchar(40) NOT NULL REFERENCES ANN_tbAnnouncement (AnnouncementId),
    User_No         varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    ReadCount       integer     NOT NULL DEFAULT 1,
    FirstRead_dt    timestamp   NOT NULL DEFAULT now(),
    LastRead_dt     timestamp   NOT NULL DEFAULT now(),
    PRIMARY KEY (AnnouncementId, User_No),
    CONSTRAINT ck_ann_ttannouncementread_count CHECK (ReadCount > 0),
    CONSTRAINT ck_ann_ttannouncementread_time  CHECK (LastRead_dt >= FirstRead_dt)
);

COMMENT ON TABLE  ANN_ttAnnouncementRead IS '公告點閱紀錄表；以使用者帳號為單位，每人每則公告一列，有列即為已讀';
COMMENT ON COLUMN ANN_ttAnnouncementRead.AnnouncementId IS '公告編號 (PK，FK: ANN_tbAnnouncement.AnnouncementId)';
COMMENT ON COLUMN ANN_ttAnnouncementRead.User_No        IS '閱讀者帳號 (PK，FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN ANN_ttAnnouncementRead.ReadCount      IS '該帳號的累計點閱次數，須大於 0';
COMMENT ON COLUMN ANN_ttAnnouncementRead.FirstRead_dt   IS '首次閱讀時間（即已讀時間）';
COMMENT ON COLUMN ANN_ttAnnouncementRead.LastRead_dt    IS '最近一次閱讀時間，不早於 FirstRead_dt';

CREATE INDEX ix_ann_ttannouncementread_user ON ANN_ttAnnouncementRead (User_No);

-- ============================================================================
-- 書表報表資料表（模組代碼 RPT）
-- raw data 表命名為 RPT_tt{NNN}_{分類}，NNN 為 3 碼書表編號，{分類} 為書表分類縮寫（如 HR）；
-- 鍵值以外的資料欄位以 A~Z 命名、型別為 varchar，中文名稱見 COMMENT。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RPT_tbReportType（書表類型設定表）
-- 每種書表類型（如 3-1、3-2、5-1）的名稱與專責單位，供 RPT_tbReport.ReportType 參照。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tbReportType (
    ReportType         varchar(10)  NOT NULL PRIMARY KEY,
    Name               varchar(100) NOT NULL,
    ResponsibleOrg_id  integer      NOT NULL REFERENCES SYS_tbOrg (Id),
    Ord                integer      NOT NULL DEFAULT 0,
    Enabled            boolean      NOT NULL DEFAULT true,
    update_dt          timestamp,
    update_user        varchar(20),
    insert_dt          timestamp    NOT NULL DEFAULT now(),
    insert_user        varchar(20)
);

COMMENT ON TABLE  RPT_tbReportType                   IS '書表類型設定表；每種書表類型的專責單位';
COMMENT ON COLUMN RPT_tbReportType.ReportType        IS '書表類型 (PK)，如 3-1、3-2、5-1';
COMMENT ON COLUMN RPT_tbReportType.Name              IS '書表名稱';
COMMENT ON COLUMN RPT_tbReportType.ResponsibleOrg_id IS '專責單位 (FK: SYS_tbOrg.Id)';
COMMENT ON COLUMN RPT_tbReportType.Ord               IS '排序';
COMMENT ON COLUMN RPT_tbReportType.Enabled           IS '是否啟用；停用後不可再產生新書表';
COMMENT ON COLUMN RPT_tbReportType.update_dt         IS '更新時間';
COMMENT ON COLUMN RPT_tbReportType.update_user       IS '更新人員';
COMMENT ON COLUMN RPT_tbReportType.insert_dt         IS '新增時間';
COMMENT ON COLUMN RPT_tbReportType.insert_user       IS '新增人員';

CREATE INDEX ix_rpt_tbreporttype_org ON RPT_tbReportType (ResponsibleOrg_id);

-- ----------------------------------------------------------------------------
-- RPT_tbReport（書表主檔）
-- 書表編號沿用 SYS_ttIssuedSerialNumber（DocType='RPT'，OrgCode=書表類型專責單位代碼，如 RPT-HR-20261208-0001）；ContentHtml 由應用層從 raw data 客製產生。
-- 送簽時建立 WF_ttProcess（BizTableName='RPT_tbReport'，BizDataId=ReportId）並寫入 Process_Id。
-- 同一書表類型＋年月同時最多一筆 IN_PROGRESS（部分唯一索引），簽核完成或未送簽者不受限。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tbReport (
    DocType          varchar(4)  NOT NULL DEFAULT 'RPT',
    OrgCode          varchar(10) NOT NULL,
    PeriodKey        varchar(8)  NOT NULL,
    Seq              integer     NOT NULL,
    ReportId         varchar(40) GENERATED ALWAYS AS
                                (DocType || '-' || CASE WHEN OrgCode = '' THEN '' ELSE OrgCode || '-' END || PeriodKey || '-'
                                    || lpad(Seq::text, GREATEST(4, length(Seq::text)), '0')) STORED,
    DataYear         smallint    NOT NULL,
    DataMonth        smallint    NOT NULL,
    ReportType       varchar(10) NOT NULL REFERENCES RPT_tbReportType (ReportType),
    SignStatus       varchar(15) NOT NULL DEFAULT 'DRAFT',
    Process_Id       varchar(40) REFERENCES WF_ttProcess (Id),
    GenerateUser_No  varchar(20) NOT NULL REFERENCES SYS_tbUser (User_No),
    Generate_dt      timestamp   NOT NULL DEFAULT now(),
    ContentHtml      text        NOT NULL,
    update_dt        timestamp,
    update_user      varchar(20),
    insert_dt        timestamp   NOT NULL DEFAULT now(),
    insert_user      varchar(20),
    PRIMARY KEY (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT ck_rpt_tbreport_doctype    CHECK (DocType = 'RPT'),
    CONSTRAINT ck_rpt_tbreport_orgcode    CHECK (OrgCode <> ''),
    CONSTRAINT fk_rpt_tbreport_issuedserial
        FOREIGN KEY (DocType, OrgCode, PeriodKey, Seq)
        REFERENCES SYS_ttIssuedSerialNumber (DocType, OrgCode, PeriodKey, Seq),
    CONSTRAINT uq_rpt_tbreport_reportid   UNIQUE (ReportId),
    CONSTRAINT uq_rpt_tbreport_processid  UNIQUE (Process_Id),
    CONSTRAINT ck_rpt_tbreport_month      CHECK (DataMonth BETWEEN 1 AND 12),
    CONSTRAINT ck_rpt_tbreport_signstatus CHECK (SignStatus IN ('DRAFT', 'IN_PROGRESS', 'APPROVED', 'WITHDRAWN')),
    CONSTRAINT ck_rpt_tbreport_process    CHECK ((SignStatus = 'DRAFT') = (Process_Id IS NULL))
);

COMMENT ON TABLE  RPT_tbReport                 IS '書表主檔；HTML 書表內容由 raw data 產生，透過電子簽核送審';
COMMENT ON COLUMN RPT_tbReport.DocType         IS '書表類型碼 (PK)，固定為 RPT';
COMMENT ON COLUMN RPT_tbReport.OrgCode         IS '專責單位代碼 (PK)；產生時自動帶入 RPT_tbReportType.ResponsibleOrg_id 對應的 SYS_tbOrg.SysCode（未設定時沿用最近有值的上層單位），上溯至頂層仍無值時為全域字串 GLOBAL';
COMMENT ON COLUMN RPT_tbReport.PeriodKey       IS '日期序列碼 (PK)，格式 YYYYMMDD';
COMMENT ON COLUMN RPT_tbReport.Seq             IS '動態流水號 (PK)';
COMMENT ON COLUMN RPT_tbReport.ReportId        IS 'DocType-OrgCode-PeriodKey-Seq，由前四欄自動計算產生（Seq 補零 4 碼、空 OrgCode 省略該段）並建立 UNIQUE 約束';
COMMENT ON COLUMN RPT_tbReport.DataYear        IS '資料年度，西元年';
COMMENT ON COLUMN RPT_tbReport.DataMonth       IS '資料月份，1~12';
COMMENT ON COLUMN RPT_tbReport.ReportType      IS '書表類型 (FK: RPT_tbReportType.ReportType)，如 3-1、3-2、5-1';
COMMENT ON COLUMN RPT_tbReport.SignStatus      IS '簽核狀態：DRAFT（未送簽）／IN_PROGRESS（簽核中）／APPROVED（簽核完成）／WITHDRAWN（已撤回）';
COMMENT ON COLUMN RPT_tbReport.Process_Id      IS '送簽的電子簽核流程 (FK: WF_ttProcess.Id)；DRAFT 為 NULL，其他狀態必填';
COMMENT ON COLUMN RPT_tbReport.GenerateUser_No IS '書表生成的帳號 (FK: SYS_tbUser.User_No)';
COMMENT ON COLUMN RPT_tbReport.Generate_dt     IS '書表生成時間；重新生成時更新';
COMMENT ON COLUMN RPT_tbReport.ContentHtml     IS '書表內容（HTML），由應用層從 raw data 客製產生；送簽後不得修改';
COMMENT ON COLUMN RPT_tbReport.update_dt       IS '更新時間';
COMMENT ON COLUMN RPT_tbReport.update_user     IS '更新人員';
COMMENT ON COLUMN RPT_tbReport.insert_dt       IS '新增時間';
COMMENT ON COLUMN RPT_tbReport.insert_user     IS '新增人員';

-- 同一書表類型＋年月同時最多一筆簽核中，防止重複送簽（含並發送出）
CREATE UNIQUE INDEX uq_rpt_tbreport_inprogress ON RPT_tbReport (ReportType, DataYear, DataMonth) WHERE SignStatus = 'IN_PROGRESS';
CREATE INDEX ix_rpt_tbreport_period ON RPT_tbReport (DataYear, DataMonth, ReportType);

-- 新增時 OrgCode 必須等於書表類型當下專責單位的 SYS_tbOrg.SysCode；
-- 該單位未設定時沿 ParentId 往上取最近一個有值的上層單位 SysCode；
-- 上溯至頂層仍無值（NULL 或空白）時改用全域字串 'GLOBAL'；
-- 新增後不可修改 ReportType／OrgCode（專責單位日後變更不影響既有書表編號）。
CREATE OR REPLACE FUNCTION rpt_validate_report_orgcode()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    responsible_code varchar(10);
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.ReportType IS DISTINCT FROM OLD.ReportType OR NEW.OrgCode IS DISTINCT FROM OLD.OrgCode THEN
            RAISE EXCEPTION '書表新增後不可修改書表類型或專責單位代碼';
        END IF;
        RETURN NEW;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM RPT_tbReportType WHERE ReportType = NEW.ReportType) THEN
        RAISE EXCEPTION '書表類型 % 不存在', NEW.ReportType;
    END IF;

    -- 由專責單位沿 ParentId 往上，取最近一個有設定 SysCode 的單位；Depth 上限防止資料循環
    WITH RECURSIVE chain AS (
        SELECT o.Id, o.ParentId, o.SysCode, 0 AS Depth
        FROM RPT_tbReportType t
        JOIN SYS_tbOrg o ON o.Id = t.ResponsibleOrg_id
        WHERE t.ReportType = NEW.ReportType
        UNION ALL
        SELECT p.Id, p.ParentId, p.SysCode, c.Depth + 1
        FROM chain c
        JOIN SYS_tbOrg p ON p.Id = c.ParentId
        WHERE (c.SysCode IS NULL OR btrim(c.SysCode) = '') AND c.ParentId <> 0 AND c.Depth < 20
    )
    SELECT SysCode INTO responsible_code
    FROM chain
    WHERE SysCode IS NOT NULL AND btrim(SysCode) <> ''
    ORDER BY Depth
    LIMIT 1;

    responsible_code := COALESCE(responsible_code, 'GLOBAL');

    IF NEW.OrgCode IS DISTINCT FROM responsible_code THEN
        RAISE EXCEPTION '書表 OrgCode (%) 必須等於書表類型 % 專責單位代碼 (%)', NEW.OrgCode, NEW.ReportType, responsible_code;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_rpt_tbreport_validate_orgcode
BEFORE INSERT OR UPDATE OF ReportType, OrgCode ON RPT_tbReport
FOR EACH ROW
EXECUTE FUNCTION rpt_validate_report_orgcode();

-- ----------------------------------------------------------------------------
-- RPT_tt001_HR（人力資源月報原始資料表，書表編號 001）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt001_HR (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    G            varchar(20),
    H            varchar(20),
    I            varchar(20),
    J            varchar(20),
    K            varchar(20),
    L            varchar(20),
    M            varchar(20),
    N            varchar(20),
    O            varchar(20),
    P            varchar(20),
    Q            varchar(20),
    R            varchar(20),
    S            varchar(20),
    T            varchar(20),
    U            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt001_hr PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt001_hr_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt001_HR             IS '人力資源月報原始資料表（書表編號 001：人力資源月報）';
COMMENT ON COLUMN RPT_tt001_HR.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt001_HR.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt001_HR.A           IS '在職人員預算員額';
COMMENT ON COLUMN RPT_tt001_HR.B           IS '在職人員現有人力';
COMMENT ON COLUMN RPT_tt001_HR.C           IS '用人率';
COMMENT ON COLUMN RPT_tt001_HR.D           IS '身障法定應進用人數';
COMMENT ON COLUMN RPT_tt001_HR.E           IS '身障實際進用人數';
COMMENT ON COLUMN RPT_tt001_HR.F           IS '身障加權人數';
COMMENT ON COLUMN RPT_tt001_HR.G           IS '身障比例(加權)';
COMMENT ON COLUMN RPT_tt001_HR.H           IS '原住民法定應進用人數';
COMMENT ON COLUMN RPT_tt001_HR.I           IS '原住民實際進用人數';
COMMENT ON COLUMN RPT_tt001_HR.J           IS '原住民比例';
COMMENT ON COLUMN RPT_tt001_HR.K           IS '期初人數';
COMMENT ON COLUMN RPT_tt001_HR.L           IS '進用人數';
COMMENT ON COLUMN RPT_tt001_HR.M           IS '離職人數';
COMMENT ON COLUMN RPT_tt001_HR.N           IS '離職率';
COMMENT ON COLUMN RPT_tt001_HR.O           IS '加班人數';
COMMENT ON COLUMN RPT_tt001_HR.P           IS '每人每月平均加班時數';
COMMENT ON COLUMN RPT_tt001_HR.Q           IS '經管加班總時數';
COMMENT ON COLUMN RPT_tt001_HR.R           IS '運務加班總時數';
COMMENT ON COLUMN RPT_tt001_HR.S           IS '維修加班總時數';
COMMENT ON COLUMN RPT_tt001_HR.T           IS '加班總時數合計';
COMMENT ON COLUMN RPT_tt001_HR.U           IS '總經歷工時';
COMMENT ON COLUMN RPT_tt001_HR.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt001_HR.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt001_HR.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt001_HR.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt002_HR（用人費用原始資料表，書表編號 002）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt002_HR (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt002_hr PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt002_hr_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt002_HR             IS '用人費用原始資料表（書表編號 002：用人費用）';
COMMENT ON COLUMN RPT_tt002_HR.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt002_HR.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt002_HR.A           IS '預算數';
COMMENT ON COLUMN RPT_tt002_HR.B           IS '執行數';
COMMENT ON COLUMN RPT_tt002_HR.C           IS '執行率';
COMMENT ON COLUMN RPT_tt002_HR.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt002_HR.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt002_HR.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt002_HR.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt003_TD（年度旅運量原始資料表，書表編號 003）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt003_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt003_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt003_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt003_TD             IS '年度旅運量原始資料表（書表編號 003：年度旅運量）';
COMMENT ON COLUMN RPT_tt003_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt003_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt003_TD.A           IS '月運量';
COMMENT ON COLUMN RPT_tt003_TD.B           IS '平均平日運量';
COMMENT ON COLUMN RPT_tt003_TD.C           IS '平均假日運量';
COMMENT ON COLUMN RPT_tt003_TD.D           IS '平均日運量';
COMMENT ON COLUMN RPT_tt003_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt003_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt003_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt003_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt004_TD（國內捷運同業平均延人公里原始資料表，書表編號 004）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt004_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt004_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt004_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt004_TD             IS '國內捷運同業平均延人公里原始資料表（書表編號 004：國內捷運同業平均延人公里）';
COMMENT ON COLUMN RPT_tt004_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt004_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt004_TD.A           IS '台北捷運';
COMMENT ON COLUMN RPT_tt004_TD.B           IS '新北捷運';
COMMENT ON COLUMN RPT_tt004_TD.C           IS '桃園捷運';
COMMENT ON COLUMN RPT_tt004_TD.D           IS '高雄捷運(含輕軌)';
COMMENT ON COLUMN RPT_tt004_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt004_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt004_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt004_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt005_TD（台中捷運進出站原始資料表，書表編號 005）
-- 每列一筆進出站紀錄（交易明細），一個月多筆，因此以 Id 為 PK；DataDate 為資料所屬日期。
-- 進出站車站工程代碼邏輯參照 SYS_tcStation.EngineeringCode，不建立 FK。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt005_TD (
    Id           bigint      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DataDate     date        NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    G            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20)
);

COMMENT ON TABLE  RPT_tt005_TD             IS '台中捷運進出站原始資料表（書表編號 005：台中捷運進出站資料）；每列一筆進出站紀錄';
COMMENT ON COLUMN RPT_tt005_TD.Id          IS '流水號 (PK)';
COMMENT ON COLUMN RPT_tt005_TD.DataDate    IS '資料日期';
COMMENT ON COLUMN RPT_tt005_TD.A           IS '卡號內碼';
COMMENT ON COLUMN RPT_tt005_TD.B           IS '票證別';
COMMENT ON COLUMN RPT_tt005_TD.C           IS '進站車站工程代碼（邏輯參照 SYS_tcStation.EngineeringCode）';
COMMENT ON COLUMN RPT_tt005_TD.D           IS '進站時間';
COMMENT ON COLUMN RPT_tt005_TD.E           IS '出站車站工程代碼（邏輯參照 SYS_tcStation.EngineeringCode）';
COMMENT ON COLUMN RPT_tt005_TD.F           IS '出站時間';
COMMENT ON COLUMN RPT_tt005_TD.G           IS '交易金額';
COMMENT ON COLUMN RPT_tt005_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt005_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt005_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt005_TD.insert_user IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt005_td_datadate ON RPT_tt005_TD (DataDate);

-- ----------------------------------------------------------------------------
-- RPT_tt006_TD（台灣各捷運長度原始資料表，書表編號 006）
-- 查詢某年月無資料時，應用層取該年月之前最近一筆複製新增為該年月資料
-- （INSERT ... ON CONFLICT (DataYear, DataMonth) DO NOTHING）；之前完全無資料時不新增。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt006_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt006_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt006_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt006_TD             IS '台灣各捷運長度原始資料表（書表編號 006：台灣各捷運長度）；查詢某年月無資料時，由應用層以該年月之前最近一筆複製新增';
COMMENT ON COLUMN RPT_tt006_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt006_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt006_TD.A           IS '台中捷運';
COMMENT ON COLUMN RPT_tt006_TD.B           IS '台北捷運';
COMMENT ON COLUMN RPT_tt006_TD.C           IS '新北捷運(含輕軌)';
COMMENT ON COLUMN RPT_tt006_TD.D           IS '桃園捷運';
COMMENT ON COLUMN RPT_tt006_TD.E           IS '高雄捷運';
COMMENT ON COLUMN RPT_tt006_TD.F           IS '高雄捷運(含輕軌)';
COMMENT ON COLUMN RPT_tt006_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt006_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt006_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt006_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt007_TD（台中捷運票價結構表，書表編號 007）
-- 每列一個里程級距的現行票價，無年月欄位。
-- A（開始里程）、B（結束里程）需比對大小，因此使用 numeric 而非 varchar。
-- 級距規則：A < 里程 <= B；級距不得重疊，以 EXCLUDE 約束強制。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt007_TD (
    A            numeric(8,3) NOT NULL,
    B            numeric(8,3) NOT NULL,
    C            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt007_td PRIMARY KEY (A),
    CONSTRAINT ck_rpt_tt007_td_km CHECK (A >= 0 AND B > A),
    CONSTRAINT ex_rpt_tt007_td_overlap EXCLUDE USING gist (
        numrange(A, B, '(]') WITH &&
    )
);

COMMENT ON TABLE  RPT_tt007_TD             IS '台中捷運票價結構表（書表編號 007：台中捷運票價結構）；每列一個里程級距的現行票價，A < 里程 <= B';
COMMENT ON COLUMN RPT_tt007_TD.A           IS '開始里程（公里） (PK)，不含本值';
COMMENT ON COLUMN RPT_tt007_TD.B           IS '結束里程（公里），含本值；須大於 A';
COMMENT ON COLUMN RPT_tt007_TD.C           IS '現行票價';
COMMENT ON COLUMN RPT_tt007_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt007_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt007_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt007_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt008_TD（台中捷運運價率原始資料表，書表編號 008）
-- 每年一筆，PK 為 DataYear，無月份欄位。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt008_TD (
    DataYear     smallint    NOT NULL,
    A            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt008_td PRIMARY KEY (DataYear)
);

COMMENT ON TABLE  RPT_tt008_TD             IS '台中捷運運價率原始資料表（書表編號 008：台中捷運運價率）；每年一筆';
COMMENT ON COLUMN RPT_tt008_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt008_TD.A           IS '合理運價率（元／人公里）';
COMMENT ON COLUMN RPT_tt008_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt008_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt008_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt008_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt009_TD（行動支付每日明細原始資料表，書表編號 009）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt009_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    G            varchar(20),
    H            varchar(20),
    I            varchar(20),
    J            varchar(20),
    K            varchar(20),
    L            varchar(20),
    M            varchar(20),
    N            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt009_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt009_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt009_TD             IS '行動支付每日明細原始資料表（書表編號 009：行動支付每日明細）';
COMMENT ON COLUMN RPT_tt009_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt009_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt009_TD.A           IS '單程票使用率';
COMMENT ON COLUMN RPT_tt009_TD.B           IS '悠遊卡使用率';
COMMENT ON COLUMN RPT_tt009_TD.C           IS '一卡通使用率';
COMMENT ON COLUMN RPT_tt009_TD.D           IS '愛金卡使用率';
COMMENT ON COLUMN RPT_tt009_TD.E           IS '電子票證使用率小計';
COMMENT ON COLUMN RPT_tt009_TD.F           IS '行政院公共運輸定期票使用率';
COMMENT ON COLUMN RPT_tt009_TD.G           IS '旅遊票使用率';
COMMENT ON COLUMN RPT_tt009_TD.H           IS '團體票使用率';
COMMENT ON COLUMN RPT_tt009_TD.I           IS '攜帶自行車票使用率';
COMMENT ON COLUMN RPT_tt009_TD.J           IS '其他使用率';
COMMENT ON COLUMN RPT_tt009_TD.K           IS '信用卡使用率';
COMMENT ON COLUMN RPT_tt009_TD.L           IS '乘車碼使用率';
COMMENT ON COLUMN RPT_tt009_TD.M           IS 'MaaS使用率';
COMMENT ON COLUMN RPT_tt009_TD.N           IS '自發QR使用率';
COMMENT ON COLUMN RPT_tt009_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt009_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt009_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt009_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt010_TD（優惠補貼彙總原始資料表，書表編號 010）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt010_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    G            varchar(20),
    H            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt010_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt010_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt010_TD             IS '優惠補貼彙總原始資料表（書表編號 010：優惠補貼彙總表）';
COMMENT ON COLUMN RPT_tt010_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt010_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt010_TD.A           IS '敬老愛心卡人次';
COMMENT ON COLUMN RPT_tt010_TD.B           IS '敬老愛心卡金額';
COMMENT ON COLUMN RPT_tt010_TD.C           IS '敬老愛心卡點數';
COMMENT ON COLUMN RPT_tt010_TD.D           IS '敬老愛心卡補助金額';
COMMENT ON COLUMN RPT_tt010_TD.E           IS '臺中市兒童卡人次';
COMMENT ON COLUMN RPT_tt010_TD.F           IS '臺中市兒童卡補助金額';
COMMENT ON COLUMN RPT_tt010_TD.G           IS '社福卡人次小計';
COMMENT ON COLUMN RPT_tt010_TD.H           IS '補助金額小計';
COMMENT ON COLUMN RPT_tt010_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt010_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt010_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt010_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt011_PD（販賣店契約列表原始資料表，書表編號 011）
-- 每列一份契約，以 Id 為 PK；適用車站記錄在 RPT_tt012_PD（一對多）。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt011_PD (
    Id           bigint      GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    A            varchar(20),
    B            varchar(200),
    C            varchar(100),
    D            varchar(200),
    E            varchar(20),
    F            varchar(20),
    G            varchar(20),
    H            varchar(20),
    I            varchar(200),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20)
);

COMMENT ON TABLE  RPT_tt011_PD             IS '販賣店契約列表原始資料表（書表編號 011：販賣店契約列表）；每列一份契約';
COMMENT ON COLUMN RPT_tt011_PD.Id          IS '流水號 (PK)';
COMMENT ON COLUMN RPT_tt011_PD.A           IS '類型：店鋪長租、店鋪短租、場地租用';
COMMENT ON COLUMN RPT_tt011_PD.B           IS '標案名稱';
COMMENT ON COLUMN RPT_tt011_PD.C           IS '簽約廠商';
COMMENT ON COLUMN RPT_tt011_PD.D           IS '營業項目';
COMMENT ON COLUMN RPT_tt011_PD.E           IS '契約起日';
COMMENT ON COLUMN RPT_tt011_PD.F           IS '契約迄日';
COMMENT ON COLUMN RPT_tt011_PD.G           IS '租賃年限(月)';
COMMENT ON COLUMN RPT_tt011_PD.H           IS '續約年限(月)';
COMMENT ON COLUMN RPT_tt011_PD.I           IS '月租金';
COMMENT ON COLUMN RPT_tt011_PD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt011_PD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt011_PD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt011_PD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt012_PD（販賣店契約車站設定表，書表編號 012）
-- RPT_tt011_PD 的明細，每列一個契約車站。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt012_PD (
    Contract_Id  bigint      NOT NULL REFERENCES RPT_tt011_PD (Id) ON DELETE CASCADE,
    StationCode  varchar(10) NOT NULL REFERENCES SYS_tcStation (Code),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt012_pd PRIMARY KEY (Contract_Id, StationCode)
);

COMMENT ON TABLE  RPT_tt012_PD             IS '販賣店契約車站設定表（書表編號 012）；RPT_tt011_PD 的明細，一份契約可設定多個車站';
COMMENT ON COLUMN RPT_tt012_PD.Contract_Id IS '契約流水號 (PK, FK: RPT_tt011_PD.Id)';
COMMENT ON COLUMN RPT_tt012_PD.StationCode IS '車站代碼 (PK, FK: SYS_tcStation.Code)';
COMMENT ON COLUMN RPT_tt012_PD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt012_PD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt012_PD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt012_PD.insert_user IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt012_pd_station ON RPT_tt012_PD (StationCode);

-- ----------------------------------------------------------------------------
-- RPT_tt013_PD（社群媒體互動統計原始資料表，書表編號 013）
-- 每個月每種社群媒體類型一筆，因此 C（社群媒體類型）為 PK 的一部分。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt013_PD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20) NOT NULL,
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt013_pd PRIMARY KEY (DataYear, DataMonth, C),
    CONSTRAINT ck_rpt_tt013_pd_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt013_PD             IS '社群媒體互動統計原始資料表（書表編號 013：社群媒體互動統計）；每個月每種社群媒體類型一筆';
COMMENT ON COLUMN RPT_tt013_PD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt013_PD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt013_PD.A           IS '貼文數';
COMMENT ON COLUMN RPT_tt013_PD.B           IS '互動總數';
COMMENT ON COLUMN RPT_tt013_PD.C           IS '社群媒體類型：Facebook、Instagram、Threads (PK)';
COMMENT ON COLUMN RPT_tt013_PD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt013_PD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt013_PD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt013_PD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt014_PD（藝文廊及公益廣告統計原始資料表，書表編號 014）
-- 每年一筆，PK 為 DataYear，無月份欄位。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt014_PD (
    DataYear     smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt014_pd PRIMARY KEY (DataYear)
);

COMMENT ON TABLE  RPT_tt014_PD             IS '藝文廊及公益廣告統計原始資料表（書表編號 014：藝文廊及公益廣告統計）；每年一筆';
COMMENT ON COLUMN RPT_tt014_PD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt014_PD.A           IS '藝文廊展出統計(件)';
COMMENT ON COLUMN RPT_tt014_PD.B           IS '藝文廊展出天數(天)';
COMMENT ON COLUMN RPT_tt014_PD.C           IS '管理費收入(元)';
COMMENT ON COLUMN RPT_tt014_PD.D           IS '公益廣告展出統計(件)';
COMMENT ON COLUMN RPT_tt014_PD.E           IS '公益廣告收入(元)';
COMMENT ON COLUMN RPT_tt014_PD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt014_PD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt014_PD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt014_PD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt015_IT（APP使用人次統計原始資料表，書表編號 015）
-- 每天一筆，PK 為 DataDate（統計日期）。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt015_IT (
    DataDate     date        NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt015_it PRIMARY KEY (DataDate)
);

COMMENT ON TABLE  RPT_tt015_IT             IS 'APP使用人次統計原始資料表（書表編號 015：APP使用人次統計）；每天一筆';
COMMENT ON COLUMN RPT_tt015_IT.DataDate    IS '統計日期 (PK)';
COMMENT ON COLUMN RPT_tt015_IT.A           IS '時刻資訊人次';
COMMENT ON COLUMN RPT_tt015_IT.B           IS '車站資訊人次';
COMMENT ON COLUMN RPT_tt015_IT.C           IS '公告資訊人次';
COMMENT ON COLUMN RPT_tt015_IT.D           IS '轉乘資訊人次';
COMMENT ON COLUMN RPT_tt015_IT.E           IS '會員資訊人次';
COMMENT ON COLUMN RPT_tt015_IT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt015_IT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt015_IT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt015_IT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt016_PD（旅客滿意度原始資料表，書表編號 016）
-- 每年一筆，PK 為 DataYear，無月份欄位。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt016_PD (
    DataYear     smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt016_pd PRIMARY KEY (DataYear)
);

COMMENT ON TABLE  RPT_tt016_PD             IS '旅客滿意度原始資料表（書表編號 016：旅客滿意度資料）；每年一筆';
COMMENT ON COLUMN RPT_tt016_PD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt016_PD.A           IS '台中捷運';
COMMENT ON COLUMN RPT_tt016_PD.B           IS '台北捷運';
COMMENT ON COLUMN RPT_tt016_PD.C           IS '桃園捷運';
COMMENT ON COLUMN RPT_tt016_PD.D           IS '高雄捷運';
COMMENT ON COLUMN RPT_tt016_PD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt016_PD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt016_PD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt016_PD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt017_TD（每日行車運轉狀況原始資料表，書表編號 017）
-- 每列一筆列車在某車站月台的到離站紀錄，每天多筆，因此以 Id 為 PK；DataDate 為營運日。
-- DataDate 由應用層於匯入時計算：ArrivalTime_Scheduled 減 5 小時後取日期（05:00 至隔日 02:00 為同一天）；
-- ArrivalTime_Scheduled 為 NULL 時依序改用 DepartureTime_Scheduled、ArrivalTime_Realised，三者皆 NULL 則不寫入並記錄錯誤。
-- 資料欄位沿用來源系統的英文欄位名稱，不使用 A~Z。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt017_TD (
    Id                      bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DataDate                date         NOT NULL,
    TripKeyReference        varchar(20),
    TimeSlotId              varchar(20),
    StationName             varchar(20),
    PlatformId              varchar(30),
    ArrivalTime_Scheduled   varchar(30),
    ArrivalTime_Realised    varchar(30),
    ArrivalTimeDeviation    varchar(20),
    DwellTime_Scheduled     varchar(20),
    DwellTime_Realised      varchar(20),
    DwellTimeDeviation      varchar(20),
    DepartureTime_Scheduled varchar(30),
    DepartureTime_Realised  varchar(30),
    DepartureTimeDeviation  varchar(20),
    Headway_Scheduled       varchar(20),
    Headway_Realised        varchar(20),
    HeadwayDeviation        varchar(20),
    PlatformHold            varchar(20),
    PlatformSkip            varchar(20),
    TripPlan                varchar(20),
    ExitLink                varchar(50),
    update_dt               timestamp,
    update_user             varchar(20),
    insert_dt               timestamp    NOT NULL DEFAULT now(),
    insert_user             varchar(20)
);

COMMENT ON TABLE  RPT_tt017_TD                         IS '每日行車運轉狀況原始資料表（書表編號 017：每日行車運轉狀況）；每列一筆列車到離站紀錄';
COMMENT ON COLUMN RPT_tt017_TD.Id                      IS '流水號 (PK)';
COMMENT ON COLUMN RPT_tt017_TD.DataDate                IS '資料日期（營運日），依 ArrivalTime_Scheduled 決定：05:00 至隔日 02:00 為同一天';
COMMENT ON COLUMN RPT_tt017_TD.TripKeyReference        IS '車次識別碼';
COMMENT ON COLUMN RPT_tt017_TD.TimeSlotId              IS '時段代碼';
COMMENT ON COLUMN RPT_tt017_TD.StationName             IS '車站名稱';
COMMENT ON COLUMN RPT_tt017_TD.PlatformId              IS '月台代碼';
COMMENT ON COLUMN RPT_tt017_TD.ArrivalTime_Scheduled   IS '表定到站時間';
COMMENT ON COLUMN RPT_tt017_TD.ArrivalTime_Realised    IS '實際到站時間';
COMMENT ON COLUMN RPT_tt017_TD.ArrivalTimeDeviation    IS '到站時間偏差';
COMMENT ON COLUMN RPT_tt017_TD.DwellTime_Scheduled     IS '表定停站時間';
COMMENT ON COLUMN RPT_tt017_TD.DwellTime_Realised      IS '實際停站時間';
COMMENT ON COLUMN RPT_tt017_TD.DwellTimeDeviation      IS '停站時間偏差';
COMMENT ON COLUMN RPT_tt017_TD.DepartureTime_Scheduled IS '表定離站時間';
COMMENT ON COLUMN RPT_tt017_TD.DepartureTime_Realised  IS '實際離站時間';
COMMENT ON COLUMN RPT_tt017_TD.DepartureTimeDeviation  IS '離站時間偏差';
COMMENT ON COLUMN RPT_tt017_TD.Headway_Scheduled       IS '表定班距';
COMMENT ON COLUMN RPT_tt017_TD.Headway_Realised        IS '實際班距';
COMMENT ON COLUMN RPT_tt017_TD.HeadwayDeviation        IS '班距偏差';
COMMENT ON COLUMN RPT_tt017_TD.PlatformHold            IS '月台扣車（列車於月台延長停留）';
COMMENT ON COLUMN RPT_tt017_TD.PlatformSkip            IS '過站不停';
COMMENT ON COLUMN RPT_tt017_TD.TripPlan                IS '行車計畫';
COMMENT ON COLUMN RPT_tt017_TD.ExitLink                IS '離站路段';
COMMENT ON COLUMN RPT_tt017_TD.update_dt               IS '更新時間';
COMMENT ON COLUMN RPT_tt017_TD.update_user             IS '更新人員';
COMMENT ON COLUMN RPT_tt017_TD.insert_dt               IS '新增時間';
COMMENT ON COLUMN RPT_tt017_TD.insert_user             IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt017_td_datadate ON RPT_tt017_TD (DataDate);

-- ----------------------------------------------------------------------------
-- RPT_tt018_TD（每日行車運轉狀況結果表，書表編號 018）
-- 每列一個列車趟次從起點離站到終點到站的運轉結果，由 RPT_tt017_TD 整理而來（不建立 FK）。
-- Departure 前綴為起點、Arrival 前綴為終點；使用英文欄位名稱，不使用 A~Z。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt018_TD (
    Id                        bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    DataDate                  date         NOT NULL,
    Type                      varchar(20),
    DepartureTripKeyReference varchar(20),
    DeparturePlatformId       varchar(30),
    DepartureTime_Scheduled   varchar(30),
    DepartureTime_Realised    varchar(30),
    ArrivalTripKeyReference   varchar(20),
    ArrivalPlatformId         varchar(30),
    ArrivalTime_Scheduled     varchar(30),
    ArrivalTime_Realised      varchar(30),
    TerminalDelay             varchar(20),
    TripDelay                 varchar(20),
    TravelTime                varchar(20),
    update_dt                 timestamp,
    update_user               varchar(20),
    insert_dt                 timestamp    NOT NULL DEFAULT now(),
    insert_user               varchar(20)
);

COMMENT ON TABLE  RPT_tt018_TD                           IS '每日行車運轉狀況結果表（書表編號 018：每日行車運轉狀況結果）；每列一個列車趟次';
COMMENT ON COLUMN RPT_tt018_TD.Id                        IS '流水號 (PK)';
COMMENT ON COLUMN RPT_tt018_TD.DataDate                  IS '資料日期（營運日），沿用 RPT_tt017_TD.DataDate';
COMMENT ON COLUMN RPT_tt018_TD.Type                      IS '類型';
COMMENT ON COLUMN RPT_tt018_TD.DepartureTripKeyReference IS '起點車次識別碼';
COMMENT ON COLUMN RPT_tt018_TD.DeparturePlatformId       IS '起點月台代碼';
COMMENT ON COLUMN RPT_tt018_TD.DepartureTime_Scheduled   IS '起點表定離站時間';
COMMENT ON COLUMN RPT_tt018_TD.DepartureTime_Realised    IS '起點實際離站時間';
COMMENT ON COLUMN RPT_tt018_TD.ArrivalTripKeyReference   IS '終點車次識別碼';
COMMENT ON COLUMN RPT_tt018_TD.ArrivalPlatformId         IS '終點月台代碼';
COMMENT ON COLUMN RPT_tt018_TD.ArrivalTime_Scheduled     IS '終點表定到站時間';
COMMENT ON COLUMN RPT_tt018_TD.ArrivalTime_Realised      IS '終點實際到站時間';
COMMENT ON COLUMN RPT_tt018_TD.TerminalDelay             IS '終點延誤';
COMMENT ON COLUMN RPT_tt018_TD.TripDelay                 IS '趟次延滯';
COMMENT ON COLUMN RPT_tt018_TD.TravelTime                IS '行駛時間';
COMMENT ON COLUMN RPT_tt018_TD.update_dt                 IS '更新時間';
COMMENT ON COLUMN RPT_tt018_TD.update_user               IS '更新人員';
COMMENT ON COLUMN RPT_tt018_TD.insert_dt                 IS '新增時間';
COMMENT ON COLUMN RPT_tt018_TD.insert_user               IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt018_td_datadate ON RPT_tt018_TD (DataDate);

-- ----------------------------------------------------------------------------
-- RPT_tt019_TD（旅客受傷人數統計原始資料表，書表編號 019）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt019_TD (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt019_td PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt019_td_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt019_TD             IS '旅客受傷人數統計原始資料表（書表編號 019：旅客受傷人數統計）';
COMMENT ON COLUMN RPT_tt019_TD.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt019_TD.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt019_TD.A           IS '電扶梯（人數）';
COMMENT ON COLUMN RPT_tt019_TD.B           IS '列車（人數）';
COMMENT ON COLUMN RPT_tt019_TD.C           IS '車站（人數）';
COMMENT ON COLUMN RPT_tt019_TD.D           IS '路權外（人數）';
COMMENT ON COLUMN RPT_tt019_TD.E           IS '無須協助就醫同意書（件數）';
COMMENT ON COLUMN RPT_tt019_TD.F           IS '送診證明單（件數）';
COMMENT ON COLUMN RPT_tt019_TD.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt019_TD.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt019_TD.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt019_TD.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt020_IS（職災統計各單位設定表，書表編號 020）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt020_IS (
    DeptCode     varchar(20) NOT NULL,
    A            varchar(50) NOT NULL,
    B            varchar(50),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt020_is PRIMARY KEY (DeptCode)
);

COMMENT ON TABLE  RPT_tt020_IS             IS '職災統計各單位設定表（書表編號 020：職災統計各單位）';
COMMENT ON COLUMN RPT_tt020_IS.DeptCode    IS '部門代碼 (PK)，本表自訂，與 SYS_tbOrg.Code 無關';
COMMENT ON COLUMN RPT_tt020_IS.A           IS '處名';
COMMENT ON COLUMN RPT_tt020_IS.B           IS '部門名；沒有部門的單位為 NULL';
COMMENT ON COLUMN RPT_tt020_IS.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt020_IS.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt020_IS.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt020_IS.insert_user IS '新增人員';

-- 初始資料：前 2 碼為處、後 2 碼為部門，沒有部門者為 00
INSERT INTO RPT_tt020_IS (DeptCode, A, B, insert_user) VALUES
    ('0100', '高層辦公室(含稽核室)', NULL, 'SYSTEM'),
    ('0200', '行政處', NULL, 'SYSTEM'),
    ('0300', '企劃處', NULL, 'SYSTEM'),
    ('0400', '財會處', NULL, 'SYSTEM'),
    ('0500', '人力資源處', NULL, 'SYSTEM'),
    ('0600', '工安處', NULL, 'SYSTEM'),
    ('0700', '資訊處', NULL, 'SYSTEM'),
    ('0801', '運務處', '處本部', 'SYSTEM'),
    ('0802', '運務處', '行控中心', 'SYSTEM'),
    ('0803', '運務處', '站務中心', 'SYSTEM'),
    ('0804', '運務處', '票務中心', 'SYSTEM'),
    ('0901', '維修處', '處本部', 'SYSTEM'),
    ('0902', '維修處', '車輛廠', 'SYSTEM'),
    ('0903', '維修處', '電子廠', 'SYSTEM'),
    ('0904', '維修處', '電機廠', 'SYSTEM'),
    ('0905', '維修處', '軌土廠', 'SYSTEM');

-- ----------------------------------------------------------------------------
-- RPT_tt021_IS（職災統計原始資料表，書表編號 021）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt021_IS (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    DeptCode     varchar(20) NOT NULL REFERENCES RPT_tt020_IS (DeptCode),
    A            varchar(20),
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt021_is PRIMARY KEY (DataYear, DataMonth, DeptCode),
    CONSTRAINT ck_rpt_tt021_is_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt021_IS             IS '職災統計原始資料表（書表編號 021：職災統計）；每個單位每月一筆，單位見 RPT_tt020_IS';
COMMENT ON COLUMN RPT_tt021_IS.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt021_IS.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt021_IS.DeptCode    IS '部門代碼 (PK, FK: RPT_tt020_IS.DeptCode)';
COMMENT ON COLUMN RPT_tt021_IS.A           IS '通勤職災次數';
COMMENT ON COLUMN RPT_tt021_IS.B           IS '通勤職災損失日數';
COMMENT ON COLUMN RPT_tt021_IS.C           IS '工作中職災次數';
COMMENT ON COLUMN RPT_tt021_IS.D           IS '工作中職災損失日數';
COMMENT ON COLUMN RPT_tt021_IS.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt021_IS.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt021_IS.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt021_IS.insert_user IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt021_is_dept ON RPT_tt021_IS (DeptCode);

-- ----------------------------------------------------------------------------
-- RPT_tt022_IS（行車事件原始資料表，書表編號 022）
-- 只能新增六個月內的事件：與當日日期有關，由應用層驗證，不建立 CHECK。
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt022_IS (
    Id           bigint       GENERATED BY DEFAULT AS IDENTITY,
    DataDate     date         NOT NULL,
    A            varchar(20),
    B            varchar(200),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp    NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt022_is PRIMARY KEY (Id)
);

COMMENT ON TABLE  RPT_tt022_IS             IS '行車事件原始資料表（書表編號 022：行車事件）；每列一件行車事件';
COMMENT ON COLUMN RPT_tt022_IS.Id          IS '流水號 (PK)';
COMMENT ON COLUMN RPT_tt022_IS.DataDate    IS '事件日期；只能新增六個月內的資料，由應用層驗證';
COMMENT ON COLUMN RPT_tt022_IS.A           IS '事件類別：重大行車事故／一般行車事故／異常事件';
COMMENT ON COLUMN RPT_tt022_IS.B           IS '事件名稱';
COMMENT ON COLUMN RPT_tt022_IS.C           IS '輕傷（人數）';
COMMENT ON COLUMN RPT_tt022_IS.D           IS '重傷（人數）';
COMMENT ON COLUMN RPT_tt022_IS.E           IS '死亡（人數）';
COMMENT ON COLUMN RPT_tt022_IS.F           IS '是否為5分鐘以上延誤事件：是／否';
COMMENT ON COLUMN RPT_tt022_IS.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt022_IS.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt022_IS.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt022_IS.insert_user IS '新增人員';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_rpt_tt022_is_datadate ON RPT_tt022_IS (DataDate);

-- ----------------------------------------------------------------------------
-- RPT_tt023_IS（MKBF目標值原始資料表，書表編號 023）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt023_IS (
    DataYear     smallint    NOT NULL,
    A            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt023_is PRIMARY KEY (DataYear)
);

COMMENT ON TABLE  RPT_tt023_IS             IS 'MKBF目標值原始資料表（書表編號 023：MKBF目標值）';
COMMENT ON COLUMN RPT_tt023_IS.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt023_IS.A           IS 'MKBF目標值（萬車廂公里）';
COMMENT ON COLUMN RPT_tt023_IS.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt023_IS.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt023_IS.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt023_IS.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt024_MT（每日可用列車數原始資料表，書表編號 024）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt024_MT (
    DataDate     date        NOT NULL,
    A            varchar(20),
    B            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt024_mt PRIMARY KEY (DataDate)
);

COMMENT ON TABLE  RPT_tt024_MT             IS '每日可用列車數原始資料表（書表編號 024：每日可用列車數）';
COMMENT ON COLUMN RPT_tt024_MT.DataDate    IS '日期 (PK)';
COMMENT ON COLUMN RPT_tt024_MT.A           IS '可用列車數';
COMMENT ON COLUMN RPT_tt024_MT.B           IS '列車總數';
COMMENT ON COLUMN RPT_tt024_MT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt024_MT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt024_MT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt024_MT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt025_MT（號誌及通訊可用度原始資料表，書表編號 025）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt025_MT (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt025_mt PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt025_mt_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt025_MT             IS '號誌及通訊可用度原始資料表（書表編號 025：號誌及通訊可用度資料）';
COMMENT ON COLUMN RPT_tt025_MT.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt025_MT.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt025_MT.A           IS '號誌可用度（%），只存數字，如 99.95';
COMMENT ON COLUMN RPT_tt025_MT.B           IS '通訊可用度（%），只存數字，如 99.95';
COMMENT ON COLUMN RPT_tt025_MT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt025_MT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt025_MT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt025_MT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt026_MT（電梯及電扶梯系統可用度原始資料表，書表編號 026）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt026_MT (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt026_mt PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt026_mt_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt026_MT             IS '電梯及電扶梯系統可用度原始資料表（書表編號 026：電梯及電扶梯系統可用度）';
COMMENT ON COLUMN RPT_tt026_MT.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt026_MT.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt026_MT.A           IS '電梯可用度（%），只存數字，如 99.95';
COMMENT ON COLUMN RPT_tt026_MT.B           IS '電扶梯可用度（%），只存數字，如 99.95';
COMMENT ON COLUMN RPT_tt026_MT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt026_MT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt026_MT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt026_MT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt027_MT（系統故障工單數原始資料表，書表編號 027）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt027_MT (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20) NOT NULL,
    B            varchar(20),
    C            varchar(20),
    D            varchar(20),
    E            varchar(20),
    F            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt027_mt PRIMARY KEY (DataYear, DataMonth, A),
    CONSTRAINT ck_rpt_tt027_mt_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt027_MT             IS '系統故障工單數原始資料表（書表編號 027：系統故障工單數）；每條線每月一筆';
COMMENT ON COLUMN RPT_tt027_MT.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt027_MT.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt027_MT.A           IS '線別 (PK)';
COMMENT ON COLUMN RPT_tt027_MT.B           IS '號誌故障工單數';
COMMENT ON COLUMN RPT_tt027_MT.C           IS '通訊故障工單數';
COMMENT ON COLUMN RPT_tt027_MT.D           IS '電梯故障工單數';
COMMENT ON COLUMN RPT_tt027_MT.E           IS '電扶梯故障工單數';
COMMENT ON COLUMN RPT_tt027_MT.F           IS '電聯車故障工單數';
COMMENT ON COLUMN RPT_tt027_MT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt027_MT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt027_MT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt027_MT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- RPT_tt028_MT（台中捷運用電原始資料表，書表編號 028）
-- ----------------------------------------------------------------------------
CREATE TABLE RPT_tt028_MT (
    DataYear     smallint    NOT NULL,
    DataMonth    smallint    NOT NULL,
    A            varchar(20),
    B            varchar(20),
    update_dt    timestamp,
    update_user  varchar(20),
    insert_dt    timestamp   NOT NULL DEFAULT now(),
    insert_user  varchar(20),
    CONSTRAINT pk_rpt_tt028_mt PRIMARY KEY (DataYear, DataMonth),
    CONSTRAINT ck_rpt_tt028_mt_month CHECK (DataMonth BETWEEN 1 AND 12)
);

COMMENT ON TABLE  RPT_tt028_MT             IS '台中捷運用電原始資料表（書表編號 028：台中捷運用電資料）';
COMMENT ON COLUMN RPT_tt028_MT.DataYear    IS '年 (PK)，西元年';
COMMENT ON COLUMN RPT_tt028_MT.DataMonth   IS '月 (PK)，1~12';
COMMENT ON COLUMN RPT_tt028_MT.A           IS '用電金額總計（元）';
COMMENT ON COLUMN RPT_tt028_MT.B           IS '用電度數總計（度）';
COMMENT ON COLUMN RPT_tt028_MT.update_dt   IS '更新時間';
COMMENT ON COLUMN RPT_tt028_MT.update_user IS '更新人員';
COMMENT ON COLUMN RPT_tt028_MT.insert_dt   IS '新增時間';
COMMENT ON COLUMN RPT_tt028_MT.insert_user IS '新增人員';

-- ----------------------------------------------------------------------------
-- SYS_ttLog（操作日誌表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_ttLog (
    Id            bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    User_No       varchar(20),
    ActorUser_No  varchar(20),
    WebPage       varchar(100),
    Api           varchar(100),
    PostData      text,
    Token         text,
    ReturnNumber  varchar(5),
    ReturnMsg     text,
    SystemTime    timestamp    NOT NULL DEFAULT now(),
    -- 管理員切換帳號時才填寫，且不得與 User_No 相同
    CONSTRAINT ck_sys_ttlog_actor CHECK (ActorUser_No IS NULL OR ActorUser_No <> User_No)
);

COMMENT ON TABLE  SYS_ttLog               IS '操作日誌表';
COMMENT ON COLUMN SYS_ttLog.Id            IS '流水號 (PK)';
COMMENT ON COLUMN SYS_ttLog.User_No       IS '帳號 (邏輯上參照 SYS_tbUser.User_No；未登入時寫入空字串而非 NULL，若建立強制 FK 會導致匿名操作寫入失敗，故不建立 FK 約束)；管理員切換帳號時為被切換的帳號';
COMMENT ON COLUMN SYS_ttLog.ActorUser_No  IS '實際操作的管理員帳號；僅管理員切換帳號時填寫，取自切換 Token 的 ActorUser_No，一般操作為 NULL；邏輯參照 SYS_tbUser.User_No，不建立 FK';
COMMENT ON COLUMN SYS_ttLog.WebPage       IS '網頁路徑';
COMMENT ON COLUMN SYS_ttLog.Api           IS 'API';
COMMENT ON COLUMN SYS_ttLog.PostData      IS '傳送資料';
COMMENT ON COLUMN SYS_ttLog.Token         IS 'web token';
COMMENT ON COLUMN SYS_ttLog.ReturnNumber  IS '回傳狀態代碼';
COMMENT ON COLUMN SYS_ttLog.ReturnMsg     IS '回傳訊息';
COMMENT ON COLUMN SYS_ttLog.SystemTime    IS '系統時間';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_ttlog_userno     ON SYS_ttLog (User_No);
CREATE INDEX ix_sys_ttlog_systemtime ON SYS_ttLog (SystemTime);
CREATE INDEX ix_sys_ttlog_api        ON SYS_ttLog (Api);
CREATE INDEX ix_sys_ttlog_actor_time ON SYS_ttLog (ActorUser_No, SystemTime) WHERE ActorUser_No IS NOT NULL;

-- ----------------------------------------------------------------------------
-- SYS_ttMenuAccessLog（選單頁面進入紀錄表）
-- ----------------------------------------------------------------------------
-- 前端路由守衛每次切換頁面呼叫 CmpAuth，權限驗證通過且 path 比對到 SYS_tbMenu
-- 時寫入一列，供統計各功能使用狀況。append-only、不去重。
-- MenuId／User_No 為邏輯關聯，不建立實體 FK，選單或帳號刪除後紀錄仍保留。
CREATE TABLE SYS_ttMenuAccessLog (
    Id          bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    MenuId      integer      NOT NULL,
    Path        varchar(50)  NOT NULL,
    User_No     varchar(20)  NOT NULL,
    AccessTime  timestamptz  NOT NULL DEFAULT now()
);

COMMENT ON TABLE  SYS_ttMenuAccessLog             IS '選單頁面進入紀錄表';
COMMENT ON COLUMN SYS_ttMenuAccessLog.Id          IS '流水號 (PK)';
COMMENT ON COLUMN SYS_ttMenuAccessLog.MenuId      IS '選單id；邏輯參照 SYS_tbMenu.Id，未建立實體 FK';
COMMENT ON COLUMN SYS_ttMenuAccessLog.Path        IS '進入時的頁面路徑快照';
COMMENT ON COLUMN SYS_ttMenuAccessLog.User_No     IS '帳號；邏輯參照 SYS_tbUser.User_No，未建立實體 FK';
COMMENT ON COLUMN SYS_ttMenuAccessLog.AccessTime  IS '進入時間';

-- 索引建議（database_schema.md「索引建議」）
CREATE INDEX ix_sys_ttmenuaccesslog_menuid_time ON SYS_ttMenuAccessLog (MenuId, AccessTime);
CREATE INDEX ix_sys_ttmenuaccesslog_userno_time ON SYS_ttMenuAccessLog (User_No, AccessTime);
CREATE INDEX ix_sys_ttmenuaccesslog_time        ON SYS_ttMenuAccessLog (AccessTime);

-- ----------------------------------------------------------------------------
-- SYS_ttToken（Token管理表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_ttToken (
    TokenTime  varchar(20) PRIMARY KEY,
    Token      text,
    SignOut    timestamp
);

COMMENT ON TABLE  SYS_ttToken            IS 'Token管理表';
COMMENT ON COLUMN SYS_ttToken.TokenTime  IS '時間戳記 (PK)';
COMMENT ON COLUMN SYS_ttToken.Token      IS 'token';
COMMENT ON COLUMN SYS_ttToken.SignOut    IS '登出時間';

-- 索引建議（database_schema.md「索引建議」）：以 SignOut IS NULL 查詢有效 Token 時的部分索引
CREATE INDEX ix_sys_ttoken_active ON SYS_ttToken (TokenTime) WHERE SignOut IS NULL;

-- ----------------------------------------------------------------------------
-- SYS_ttImpersonation（管理員切換帳號紀錄表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_ttImpersonation (
    Id                     bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    AdminUser_No           varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    TargetUser_No          varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    AdminTokenTime         varchar(20)  NOT NULL,
    AdminTokenHash         varchar(64)  NOT NULL,
    ImpersonationTokenHash varchar(64)  NOT NULL UNIQUE,
    Reason                 varchar(500) NOT NULL,
    StartTime              timestamptz  NOT NULL DEFAULT now(),
    ExpiresAt              timestamptz  NOT NULL,
    EndTime                timestamptz,
    EndReason              varchar(20),
    ClientIp               inet,
    UserAgent              text,
    CONSTRAINT ck_sys_ttimpersonation_users CHECK (AdminUser_No <> TargetUser_No),
    CONSTRAINT ck_sys_ttimpersonation_hashes CHECK (
        AdminTokenHash ~ '^[0-9a-f]{64}$' AND ImpersonationTokenHash ~ '^[0-9a-f]{64}$'
    ),
    CONSTRAINT ck_sys_ttimpersonation_reason CHECK (Reason ~ '[^[:space:]]'),
    CONSTRAINT ck_sys_ttimpersonation_times CHECK (
        ExpiresAt > StartTime AND (EndTime IS NULL OR EndTime >= StartTime)
    ),
    CONSTRAINT ck_sys_ttimpersonation_end CHECK (
        (EndTime IS NULL AND EndReason IS NULL) OR
        (EndTime IS NOT NULL AND EndReason IS NOT NULL AND EndReason IN ('MANUAL', 'EXPIRED', 'REVOKED'))
    )
);

COMMENT ON TABLE  SYS_ttImpersonation                        IS '管理員切換帳號工作階段；尚未串接應用程式；切換期間唯讀，僅供瀏覽畫面，不得有任何資料異動，禁止下載檔案及匯出（應用層預設拒絕、只放行唯讀 API）';
COMMENT ON COLUMN SYS_ttImpersonation.Id                     IS '流水號 (PK)';
COMMENT ON COLUMN SYS_ttImpersonation.AdminUser_No           IS '實際操作的系統管理員帳號';
COMMENT ON COLUMN SYS_ttImpersonation.TargetUser_No          IS '被切換的帳號';
COMMENT ON COLUMN SYS_ttImpersonation.AdminTokenTime         IS '管理員原始 Token 的 session 識別碼；邏輯對應 SYS_ttToken.TokenTime';
COMMENT ON COLUMN SYS_ttImpersonation.AdminTokenHash         IS '管理員原始 access token 的 SHA-256 指紋，小寫十六進位';
COMMENT ON COLUMN SYS_ttImpersonation.ImpersonationTokenHash IS '專為此次切換簽發的 access token 的 SHA-256 指紋，小寫十六進位';
COMMENT ON COLUMN SYS_ttImpersonation.Reason                 IS '切換原因';
COMMENT ON COLUMN SYS_ttImpersonation.StartTime              IS '開始時間';
COMMENT ON COLUMN SYS_ttImpersonation.ExpiresAt              IS '切換工作階段失效時間';
COMMENT ON COLUMN SYS_ttImpersonation.EndTime                IS '結束時間';
COMMENT ON COLUMN SYS_ttImpersonation.EndReason              IS '結束原因：MANUAL、EXPIRED、REVOKED';
COMMENT ON COLUMN SYS_ttImpersonation.ClientIp               IS '發起切換的來源 IP';
COMMENT ON COLUMN SYS_ttImpersonation.UserAgent              IS '發起切換的 User-Agent';

CREATE INDEX ix_sys_ttimpersonation_admin ON SYS_ttImpersonation (AdminUser_No, StartTime);
CREATE INDEX ix_sys_ttimpersonation_target ON SYS_ttImpersonation (TargetUser_No, StartTime);
CREATE INDEX ix_sys_ttimpersonation_admintokenhash ON SYS_ttImpersonation (AdminTokenHash);

-- ----------------------------------------------------------------------------
-- SYS_tbSchedule（排程工作表）— 仿 Windows 工作排程器，供 BackgroundWorker 輪詢執行
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbSchedule (
    TaskName                   varchar(50)  PRIMARY KEY,
    Description                varchar(200),
    Enabled                    varchar(1)   NOT NULL DEFAULT 'Y',
    HandlerName                varchar(100) NOT NULL,
    Parameters                 text,
    MultipleInstancePolicy     varchar(15)  NOT NULL DEFAULT 'IGNORE_NEW',
    ExecutionTimeLimitMinutes  integer      DEFAULT 4320,
    RestartCount               integer      NOT NULL DEFAULT 0,
    RestartIntervalMinutes     integer,
    RunMissed                  varchar(1)   NOT NULL DEFAULT 'Y',
    ForceRun                   varchar(1)   NOT NULL DEFAULT 'N',
    LastRunTime                timestamp,
    LastRunResult              varchar(10),
    LastRunMessage             text,
    ConsecutiveFailCount       integer      NOT NULL DEFAULT 0,
    LockedBy                   varchar(100),
    LockedUntil                timestamp,
    CreateDate                 timestamp    NOT NULL DEFAULT now(),
    UpdateDate                 timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT ck_sys_tbschedule_enabled   CHECK (Enabled IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbschedule_runmissed CHECK (RunMissed IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbschedule_forcerun  CHECK (ForceRun IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbschedule_policy    CHECK (MultipleInstancePolicy IN ('IGNORE_NEW', 'PARALLEL')),
    CONSTRAINT ck_sys_tbschedule_timelimit CHECK (ExecutionTimeLimitMinutes IS NULL OR ExecutionTimeLimitMinutes > 0),
    CONSTRAINT ck_sys_tbschedule_restart   CHECK (RestartCount >= 0 AND (RestartCount = 0 OR RestartIntervalMinutes > 0)),
    CONSTRAINT ck_sys_tbschedule_result    CHECK (LastRunResult IS NULL OR LastRunResult IN ('RUNNING', 'SUCCESS', 'FAIL', 'TIMEOUT')),
    CONSTRAINT ck_sys_tbschedule_failcount CHECK (ConsecutiveFailCount >= 0)
);

COMMENT ON TABLE  SYS_tbSchedule                           IS '排程工作表（仿 Windows 工作排程器的工作）';
COMMENT ON COLUMN SYS_tbSchedule.TaskName                  IS '工作名稱 (PK)';
COMMENT ON COLUMN SYS_tbSchedule.Description               IS '工作說明';
COMMENT ON COLUMN SYS_tbSchedule.Enabled                   IS '是否啟用 (Y/N)；N 時所有觸發程序皆不執行';
COMMENT ON COLUMN SYS_tbSchedule.HandlerName               IS '動作：BackgroundWorker 以反射呼叫的方法名稱';
COMMENT ON COLUMN SYS_tbSchedule.Parameters                IS '動作參數（JSON）';
COMMENT ON COLUMN SYS_tbSchedule.MultipleInstancePolicy    IS '工作已在執行時再次觸發的處理：IGNORE_NEW（略過並記錄 SKIPPED）／PARALLEL（平行執行）';
COMMENT ON COLUMN SYS_tbSchedule.ExecutionTimeLimitMinutes IS '執行逾時（分鐘），超過視為 TIMEOUT；NULL 代表不限制，預設 4320（3 天）';
COMMENT ON COLUMN SYS_tbSchedule.RestartCount              IS '失敗時最多重試次數';
COMMENT ON COLUMN SYS_tbSchedule.RestartIntervalMinutes    IS '重試間隔（分鐘）；RestartCount > 0 時必填';
COMMENT ON COLUMN SYS_tbSchedule.RunMissed                 IS '錯過排程時，服務恢復後是否儘速補執行一次 (Y/N)';
COMMENT ON COLUMN SYS_tbSchedule.ForceRun                  IS '立即執行旗標 (Y/N)，Worker 領取後重設為 N';
COMMENT ON COLUMN SYS_tbSchedule.LastRunTime               IS '上次執行開始時間';
COMMENT ON COLUMN SYS_tbSchedule.LastRunResult             IS '上次執行結果：RUNNING／SUCCESS／FAIL／TIMEOUT';
COMMENT ON COLUMN SYS_tbSchedule.LastRunMessage            IS '上次執行訊息（失敗時為錯誤訊息）';
COMMENT ON COLUMN SYS_tbSchedule.ConsecutiveFailCount      IS '連續失敗次數：最終結果 FAIL／TIMEOUT 加一、SUCCESS 歸零，SKIPPED 與重試中失敗不計；供 SYS_tbScheduleNotify 判斷通知';
COMMENT ON COLUMN SYS_tbSchedule.LockedBy                  IS '目前執行中的主機／程序識別（IGNORE_NEW 避免重複執行）';
COMMENT ON COLUMN SYS_tbSchedule.LockedUntil               IS '執行鎖到期時間；逾時視為異常中斷，可被接手';
COMMENT ON COLUMN SYS_tbSchedule.CreateDate                IS '新增時間';
COMMENT ON COLUMN SYS_tbSchedule.UpdateDate                IS '最後異動時間';

-- ----------------------------------------------------------------------------
-- SYS_tbScheduleTrigger（排程觸發程序表）— 一個工作可有多個觸發程序
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_tbScheduleTrigger (
    TaskName               varchar(50)  NOT NULL REFERENCES SYS_tbSchedule (TaskName) ON DELETE CASCADE,
    TriggerSeq             smallint     NOT NULL,
    Enabled                varchar(1)   NOT NULL DEFAULT 'Y',
    TriggerType            varchar(10)  NOT NULL,
    StartBoundary          timestamp    NOT NULL,
    EndBoundary            timestamp,
    RecurEvery             integer      NOT NULL DEFAULT 1,
    DaysOfWeek             smallint,
    MonthsOfYear           smallint,
    DaysOfMonth            varchar(100),
    RepeatIntervalMinutes  integer,
    RepeatDurationMinutes  integer,
    RandomDelayMinutes     integer      NOT NULL DEFAULT 0,
    NextRunTime            timestamp,
    LastRunTime            timestamp,
    PRIMARY KEY (TaskName, TriggerSeq),
    CONSTRAINT ck_sys_tbscheduletrigger_enabled  CHECK (Enabled IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbscheduletrigger_type     CHECK (TriggerType IN ('ONCE', 'DAILY', 'WEEKLY', 'MONTHLY', 'STARTUP')),
    CONSTRAINT ck_sys_tbscheduletrigger_boundary CHECK (EndBoundary IS NULL OR EndBoundary >= StartBoundary),
    CONSTRAINT ck_sys_tbscheduletrigger_recur    CHECK (RecurEvery > 0),
    CONSTRAINT ck_sys_tbscheduletrigger_weekly   CHECK (TriggerType <> 'WEEKLY' OR (DaysOfWeek BETWEEN 1 AND 127)),
    CONSTRAINT ck_sys_tbscheduletrigger_monthly  CHECK (TriggerType <> 'MONTHLY' OR (MonthsOfYear BETWEEN 1 AND 4095 AND DaysOfMonth IS NOT NULL AND DaysOfMonth <> '')),
    CONSTRAINT ck_sys_tbscheduletrigger_repeat   CHECK (RepeatIntervalMinutes IS NULL OR RepeatIntervalMinutes > 0),
    CONSTRAINT ck_sys_tbscheduletrigger_duration CHECK (RepeatDurationMinutes IS NULL OR (RepeatIntervalMinutes IS NOT NULL AND RepeatDurationMinutes > RepeatIntervalMinutes)),
    CONSTRAINT ck_sys_tbscheduletrigger_delay    CHECK (RandomDelayMinutes >= 0)
);

COMMENT ON TABLE  SYS_tbScheduleTrigger                       IS '排程觸發程序表（仿 Windows 工作排程器的觸發程序）';
COMMENT ON COLUMN SYS_tbScheduleTrigger.TaskName              IS '工作名稱 (PK，FK: SYS_tbSchedule.TaskName)';
COMMENT ON COLUMN SYS_tbScheduleTrigger.TriggerSeq            IS '觸發程序序號 (PK)';
COMMENT ON COLUMN SYS_tbScheduleTrigger.Enabled               IS '此觸發程序是否啟用 (Y/N)';
COMMENT ON COLUMN SYS_tbScheduleTrigger.TriggerType           IS 'ONCE（一次）／DAILY（每天）／WEEKLY（每週）／MONTHLY（每月）／STARTUP（服務啟動時）';
COMMENT ON COLUMN SYS_tbScheduleTrigger.StartBoundary         IS '開始時間：首次生效日期與每次執行的時間點';
COMMENT ON COLUMN SYS_tbScheduleTrigger.EndBoundary           IS '到期時間；NULL 代表永不到期';
COMMENT ON COLUMN SYS_tbScheduleTrigger.RecurEvery            IS 'DAILY：每 N 天；WEEKLY：每 N 週；其他類型忽略';
COMMENT ON COLUMN SYS_tbScheduleTrigger.DaysOfWeek            IS 'WEEKLY 位元遮罩：週日=1、週一=2、週二=4、週三=8、週四=16、週五=32、週六=64';
COMMENT ON COLUMN SYS_tbScheduleTrigger.MonthsOfYear          IS 'MONTHLY 位元遮罩：1 月=1 … 12 月=2048；全選 4095';
COMMENT ON COLUMN SYS_tbScheduleTrigger.DaysOfMonth           IS 'MONTHLY 逗號分隔日期，L 代表當月最後一天，如 1,15,L';
COMMENT ON COLUMN SYS_tbScheduleTrigger.RepeatIntervalMinutes IS '重複工作間隔（分鐘）';
COMMENT ON COLUMN SYS_tbScheduleTrigger.RepeatDurationMinutes IS '重複持續時間（分鐘）；RepeatIntervalMinutes 有值而此欄 NULL 代表無限期重複';
COMMENT ON COLUMN SYS_tbScheduleTrigger.RandomDelayMinutes    IS '隨機延遲上限（分鐘）';
COMMENT ON COLUMN SYS_tbScheduleTrigger.NextRunTime           IS '下次預計執行時間；NULL 代表已無下次';
COMMENT ON COLUMN SYS_tbScheduleTrigger.LastRunTime           IS '此觸發程序上次觸發時間';

-- 供 Worker 輪詢到期觸發程序
CREATE INDEX ix_sys_tbscheduletrigger_nextrun ON SYS_tbScheduleTrigger (NextRunTime) WHERE Enabled = 'Y';

-- ----------------------------------------------------------------------------
-- SYS_ttScheduleLog（排程執行紀錄表）
-- ----------------------------------------------------------------------------
CREATE TABLE SYS_ttScheduleLog (
    Id           bigint       GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    TaskName     varchar(50)  NOT NULL REFERENCES SYS_tbSchedule (TaskName),
    TriggerSeq   smallint,
    TriggerType  varchar(10)  NOT NULL DEFAULT 'SCHEDULE',
    Attempt      integer      NOT NULL DEFAULT 1,
    HostName     varchar(100),
    StartTime    timestamp    NOT NULL DEFAULT now(),
    EndTime      timestamp,
    Status       varchar(10)  NOT NULL DEFAULT 'RUNNING',
    Message      text,
    CONSTRAINT ck_sys_ttschedulelog_trigger CHECK (TriggerType IN ('SCHEDULE', 'STARTUP', 'MISSED', 'MANUAL', 'RETRY')),
    CONSTRAINT ck_sys_ttschedulelog_attempt CHECK (Attempt >= 1),
    CONSTRAINT ck_sys_ttschedulelog_status  CHECK (Status IN ('RUNNING', 'SUCCESS', 'FAIL', 'TIMEOUT', 'SKIPPED'))
);

COMMENT ON TABLE  SYS_ttScheduleLog              IS '排程執行紀錄表';
COMMENT ON COLUMN SYS_ttScheduleLog.Id           IS '流水號 (PK)';
COMMENT ON COLUMN SYS_ttScheduleLog.TaskName     IS '工作名稱 (FK: SYS_tbSchedule.TaskName)';
COMMENT ON COLUMN SYS_ttScheduleLog.TriggerSeq   IS '觸發的觸發程序序號；MANUAL／RETRY 為 NULL（邏輯參照，不建立 FK）';
COMMENT ON COLUMN SYS_ttScheduleLog.TriggerType  IS '觸發來源：SCHEDULE／STARTUP／MISSED／MANUAL／RETRY';
COMMENT ON COLUMN SYS_ttScheduleLog.Attempt      IS '第幾次嘗試（含重試）';
COMMENT ON COLUMN SYS_ttScheduleLog.HostName     IS '執行的主機／程序識別';
COMMENT ON COLUMN SYS_ttScheduleLog.StartTime    IS '開始執行時間';
COMMENT ON COLUMN SYS_ttScheduleLog.EndTime      IS '結束時間；NULL 代表執行中或異常中斷';
COMMENT ON COLUMN SYS_ttScheduleLog.Status       IS 'RUNNING／SUCCESS／FAIL／TIMEOUT／SKIPPED';
COMMENT ON COLUMN SYS_ttScheduleLog.Message      IS '執行結果或錯誤訊息';

CREATE INDEX ix_sys_ttschedulelog_task_start ON SYS_ttScheduleLog (TaskName, StartTime);
CREATE INDEX ix_sys_ttschedulelog_starttime  ON SYS_ttScheduleLog (StartTime);

-- ----------------------------------------------------------------------------
-- SYS_tbScheduleNotify（排程失敗通知對象表）
-- ----------------------------------------------------------------------------
-- 一對多的單一人員（只限 SYS_tbUser）；連續失敗次數剛好等於 FailThreshold 時通知，
-- 同一段連續失敗對同一人只通知一次。通知管道由應用層決定，發送結果只寫實體 LOG。
CREATE TABLE SYS_tbScheduleNotify (
    TaskName       varchar(50)  NOT NULL REFERENCES SYS_tbSchedule (TaskName) ON DELETE CASCADE,
    User_No        varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    FailThreshold  integer      NOT NULL DEFAULT 3,
    NotifyRecovery varchar(1)   NOT NULL DEFAULT 'N',
    Enabled        varchar(1)   NOT NULL DEFAULT 'Y',
    CreateDate     timestamptz  NOT NULL DEFAULT now(),
    UpdateDate     timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (TaskName, User_No),
    CONSTRAINT ck_sys_tbschedulenotify_threshold CHECK (FailThreshold >= 1),
    CONSTRAINT ck_sys_tbschedulenotify_recovery  CHECK (NotifyRecovery IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbschedulenotify_enabled   CHECK (Enabled IN ('Y', 'N'))
);

COMMENT ON TABLE  SYS_tbScheduleNotify                IS '排程失敗通知對象表（連續失敗達門檻時通知的人員）';
COMMENT ON COLUMN SYS_tbScheduleNotify.TaskName       IS '工作名稱 (PK，FK: SYS_tbSchedule.TaskName)';
COMMENT ON COLUMN SYS_tbScheduleNotify.User_No        IS '通知對象帳號 (PK，FK: SYS_tbUser.User_No)；帳號停用時不發送';
COMMENT ON COLUMN SYS_tbScheduleNotify.FailThreshold  IS '連續失敗達幾次時通知（>= 1）；可依人員設定不同門檻逐級通報';
COMMENT ON COLUMN SYS_tbScheduleNotify.NotifyRecovery IS '已發過失敗通知後，恢復成功時是否再通知一次 (Y/N)';
COMMENT ON COLUMN SYS_tbScheduleNotify.Enabled        IS '是否啟用 (Y/N)';
COMMENT ON COLUMN SYS_tbScheduleNotify.CreateDate     IS '新增時間';
COMMENT ON COLUMN SYS_tbScheduleNotify.UpdateDate     IS '最後異動時間';

CREATE INDEX ix_sys_tbschedulenotify_userno ON SYS_tbScheduleNotify (User_No);

-- 由 BackGroundSettings.json 遷移的初始資料：每天 00:15 執行
INSERT INTO SYS_tbSchedule (TaskName, Description, Enabled, HandlerName)
VALUES ('TaskDeleteLog', '清理過期 log 檔', 'N', 'TaskDeleteLog');

INSERT INTO SYS_tbScheduleTrigger (TaskName, TriggerSeq, TriggerType, StartBoundary, EndBoundary, RecurEvery, NextRunTime)
VALUES ('TaskDeleteLog', 1, 'DAILY', '2026-01-01 00:15:00', '2050-10-01 18:00:00', 1, '2026-10-16 00:15:00');


-- ============================================================================
-- WEB API 監控資料表
-- ============================================================================
-- 監控本系統對外提供的 WEB API，只記錄實際呼叫結果（不做主動健康檢查）。
-- Request／Response body、Header、stack trace 只寫實體 LOG 檔
-- （log/yyyyMMdd/{Api}/yyyyMMddHHmmssffff.log），資料庫只存摘要與 LOG 檔路徑。

-- ----------------------------------------------------------------------------
-- SYS_tbApiMonitor（WEB API 監控主檔）
-- ----------------------------------------------------------------------------
-- 每支被監控的 API 一列；Last* 欄位為最後一次呼叫的快照，供平台列表直接顯示。
CREATE TABLE SYS_tbApiMonitor (
    Api                      varchar(100) NOT NULL PRIMARY KEY,
    ApiName                  varchar(100) NOT NULL,
    Description              varchar(200),
    ModuleCode               varchar(10),
    HttpMethod               varchar(10),
    Route                    varchar(200),
    Enabled                  varchar(1)   NOT NULL DEFAULT 'Y',
    Ord                      integer      NOT NULL DEFAULT 0,
    LastCallTime             timestamptz,
    LastStatus               varchar(10),
    LastHttpStatus           smallint,
    LastReturnNumber         varchar(5),
    LastDurationMs           integer,
    LastMessage              varchar(500),
    LastSuccessTime          timestamptz,
    ConsecutiveFailCount     integer      NOT NULL DEFAULT 0,
    CreateDate               timestamptz  NOT NULL DEFAULT now(),
    UpdateDate               timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_sys_tbapimonitor_enabled    CHECK (Enabled IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbapimonitor_method     CHECK (HttpMethod IS NULL OR HttpMethod IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')),
    CONSTRAINT ck_sys_tbapimonitor_laststatus CHECK (LastStatus IS NULL OR LastStatus IN ('SUCCESS', 'FAIL')),
    CONSTRAINT ck_sys_tbapimonitor_duration   CHECK (LastDurationMs IS NULL OR LastDurationMs >= 0),
    CONSTRAINT ck_sys_tbapimonitor_failcount  CHECK (ConsecutiveFailCount >= 0)
);

COMMENT ON TABLE  SYS_tbApiMonitor                         IS 'WEB API 監控主檔（本系統對外提供的 API）';
COMMENT ON COLUMN SYS_tbApiMonitor.Api                     IS 'API 識別名稱 (PK)；同程式記錄 LOG 使用的 api 名稱（SYS_ttLog.Api、實體 LOG 目錄名稱）';
COMMENT ON COLUMN SYS_tbApiMonitor.ApiName                 IS '顯示名稱';
COMMENT ON COLUMN SYS_tbApiMonitor.Description             IS '說明';
COMMENT ON COLUMN SYS_tbApiMonitor.ModuleCode              IS '所屬模組；邏輯參照 SYS_tcModule.Code，未建立實體 FK';
COMMENT ON COLUMN SYS_tbApiMonitor.HttpMethod              IS 'GET／POST／PUT／PATCH／DELETE，僅供顯示';
COMMENT ON COLUMN SYS_tbApiMonitor.Route                   IS 'API 路由，僅供顯示';
COMMENT ON COLUMN SYS_tbApiMonitor.Enabled                 IS '是否監控 (Y/N)；N 時不寫歷程、不更新快照';
COMMENT ON COLUMN SYS_tbApiMonitor.Ord                     IS '排序';
COMMENT ON COLUMN SYS_tbApiMonitor.LastCallTime            IS '最後呼叫時間（請求開始時間）';
COMMENT ON COLUMN SYS_tbApiMonitor.LastStatus              IS '最後狀態：SUCCESS／FAIL';
COMMENT ON COLUMN SYS_tbApiMonitor.LastHttpStatus          IS '最後回傳的 HTTP 狀態碼';
COMMENT ON COLUMN SYS_tbApiMonitor.LastReturnNumber        IS '最後回傳的業務狀態代碼（同 SYS_ttLog.ReturnNumber）';
COMMENT ON COLUMN SYS_tbApiMonitor.LastDurationMs          IS '最後一次處理耗時（毫秒）';
COMMENT ON COLUMN SYS_tbApiMonitor.LastMessage             IS '最後訊息摘要';
COMMENT ON COLUMN SYS_tbApiMonitor.LastSuccessTime         IS '最後成功時間';
COMMENT ON COLUMN SYS_tbApiMonitor.ConsecutiveFailCount    IS '連續失敗次數；成功時歸零';
COMMENT ON COLUMN SYS_tbApiMonitor.CreateDate              IS '新增時間';
COMMENT ON COLUMN SYS_tbApiMonitor.UpdateDate              IS '最後異動時間（設定異動或快照更新）';

-- ----------------------------------------------------------------------------
-- SYS_ttApiMonitorLog（WEB API 執行歷程表）
-- ----------------------------------------------------------------------------
-- 每次呼叫結束時寫入一列（append-only），與主檔快照更新在同一交易；
-- 寫入失敗不影響 API 回應。依 RequestTime 由排程定期清理。
CREATE TABLE SYS_ttApiMonitorLog (
    Id            bigint        GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    Api           varchar(100)  NOT NULL REFERENCES SYS_tbApiMonitor (Api),
    RequestTime   timestamptz   NOT NULL DEFAULT now(),
    DurationMs    integer,
    Status        varchar(10)   NOT NULL,
    HttpStatus    smallint,
    ReturnNumber  varchar(5),
    Message       varchar(500),
    ClientIp      inet,
    CallerId      varchar(50),
    HostName      varchar(100),
    TraceId       varchar(50),
    LogFile       varchar(260),
    CONSTRAINT ck_sys_ttapimonitorlog_status   CHECK (Status IN ('SUCCESS', 'FAIL')),
    CONSTRAINT ck_sys_ttapimonitorlog_duration CHECK (DurationMs IS NULL OR DurationMs >= 0)
);

COMMENT ON TABLE  SYS_ttApiMonitorLog              IS 'WEB API 執行歷程表（摘要；詳細內容存實體 LOG 檔）';
COMMENT ON COLUMN SYS_ttApiMonitorLog.Id           IS '流水號 (PK)';
COMMENT ON COLUMN SYS_ttApiMonitorLog.Api          IS 'API 識別名稱 (FK: SYS_tbApiMonitor.Api)';
COMMENT ON COLUMN SYS_ttApiMonitorLog.RequestTime  IS '請求開始時間';
COMMENT ON COLUMN SYS_ttApiMonitorLog.DurationMs   IS '處理耗時（毫秒）';
COMMENT ON COLUMN SYS_ttApiMonitorLog.Status       IS 'SUCCESS（HTTP 2xx 且業務代碼成功）／FAIL';
COMMENT ON COLUMN SYS_ttApiMonitorLog.HttpStatus   IS '回傳的 HTTP 狀態碼';
COMMENT ON COLUMN SYS_ttApiMonitorLog.ReturnNumber IS '回傳的業務狀態代碼（同 SYS_ttLog.ReturnNumber）';
COMMENT ON COLUMN SYS_ttApiMonitorLog.Message      IS '訊息摘要（超過長度截斷，完整內容見實體 LOG）';
COMMENT ON COLUMN SYS_ttApiMonitorLog.ClientIp     IS '呼叫端來源 IP';
COMMENT ON COLUMN SYS_ttApiMonitorLog.CallerId     IS '呼叫端識別（外部系統代碼、API Key 名稱或帳號）；不存金鑰或 Token';
COMMENT ON COLUMN SYS_ttApiMonitorLog.HostName     IS '處理請求的主機／程序識別';
COMMENT ON COLUMN SYS_ttApiMonitorLog.TraceId      IS '關聯識別碼，同一值寫入實體 LOG 供搜尋';
COMMENT ON COLUMN SYS_ttApiMonitorLog.LogFile      IS '實體 LOG 檔相對路徑；未寫實體 LOG 時為 NULL';

CREATE INDEX ix_sys_ttapimonitorlog_api_time  ON SYS_ttApiMonitorLog (Api, RequestTime);
CREATE INDEX ix_sys_ttapimonitorlog_time      ON SYS_ttApiMonitorLog (RequestTime);
CREATE INDEX ix_sys_ttapimonitorlog_fail_time ON SYS_ttApiMonitorLog (RequestTime) WHERE Status = 'FAIL';

-- ----------------------------------------------------------------------------
-- SYS_tbApiMonitorNotify（WEB API 失敗通知對象表）
-- ----------------------------------------------------------------------------
-- 一對多的單一人員（只限 SYS_tbUser）；連續失敗次數剛好等於 FailThreshold 時通知，
-- 同一段連續失敗對同一人只通知一次。通知管道由應用層決定，發送結果只寫實體 LOG。
CREATE TABLE SYS_tbApiMonitorNotify (
    Api            varchar(100) NOT NULL REFERENCES SYS_tbApiMonitor (Api) ON DELETE CASCADE,
    User_No        varchar(20)  NOT NULL REFERENCES SYS_tbUser (User_No),
    FailThreshold  integer      NOT NULL DEFAULT 3,
    NotifyRecovery varchar(1)   NOT NULL DEFAULT 'N',
    Enabled        varchar(1)   NOT NULL DEFAULT 'Y',
    CreateDate     timestamptz  NOT NULL DEFAULT now(),
    UpdateDate     timestamptz  NOT NULL DEFAULT now(),
    PRIMARY KEY (Api, User_No),
    CONSTRAINT ck_sys_tbapimonitornotify_threshold CHECK (FailThreshold >= 1),
    CONSTRAINT ck_sys_tbapimonitornotify_recovery  CHECK (NotifyRecovery IN ('Y', 'N')),
    CONSTRAINT ck_sys_tbapimonitornotify_enabled   CHECK (Enabled IN ('Y', 'N'))
);

COMMENT ON TABLE  SYS_tbApiMonitorNotify                IS 'WEB API 失敗通知對象表（連續失敗達門檻時通知的人員）';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.Api            IS 'API 識別名稱 (PK，FK: SYS_tbApiMonitor.Api)';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.User_No        IS '通知對象帳號 (PK，FK: SYS_tbUser.User_No)；帳號停用時不發送';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.FailThreshold  IS '連續失敗達幾次時通知（>= 1）；可依人員設定不同門檻逐級通報';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.NotifyRecovery IS '已發過失敗通知後，恢復成功時是否再通知一次 (Y/N)';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.Enabled        IS '是否啟用 (Y/N)';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.CreateDate     IS '新增時間';
COMMENT ON COLUMN SYS_tbApiMonitorNotify.UpdateDate     IS '最後異動時間';

CREATE INDEX ix_sys_tbapimonitornotify_userno ON SYS_tbApiMonitorNotify (User_No);

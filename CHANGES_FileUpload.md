# FileUpload 欄位類型支持新增 - 修改清單

## 概述
根據需求，在自訂表單（WF_tbDefineField）中新增了 `FileUpload` 欄位類型，使流程發起前的表單設計可以包含檔案上傳功能。上傳的檔案將儲存在書表/文件管理資料表（DOC_ttDocumentAttachment），與簽核發起前的檔案上傳機制一致。

## 修改內容

### 1. 資料庫 Schema 文檔 (`docs/schemas/database_schema.md`)
- **WF_tbDefineField 表說明**
  - FieldType 欄位說明更新，新增 `FileUpload` 類型
  - 更新前端對應章節，新增 `FileUpload` 元件對應規則
  - 更新表單資料保存章節，說明 FileUpload 的儲存方式
    - 格式：單檔案為 `{"DocumentId":"DOC-...-0001","VersionNo":1}`
    - 多檔案為 `[{...}, {...}]`
    - 關聯到 `DOC_ttDocumentAttachment` 表

### 2. PostgreSQL DDL (`docs/schemas/postgresql_create_tables.sql`)
- **WF_tbDefineField 表 CHECK 約束**
  - 更新 `ck_wf_tbdefinefield_type` 約束，新增 `'FileUpload'` 至允許的 FieldType 值
  - 更新表欄位註解，列出 FileUpload 型別

### 3. 資料庫關聯圖 (`docs/schemas/dbdiagram.dbml`)
- 更新 WF_tbDefineField 表的 FieldType 欄位說明，新增 FileUpload

### 4. 前端 TypeScript 型別定義 (`skyeyesweb_tmrteip.client/src/pages/WF/wfDemoService.ts`)
- **FieldType 聯合型別**
  - 新增 `'FileUpload'` 至 `FieldType` 型別
  ```typescript
  export type FieldType = 'InputText' | 'InputNumber' | 'Select' | 'MultiSelect' | 'Textarea' | 'DatePicker' | 'FileUpload';
  ```

- **欄位類型常數**
  - `FIELD_TYPES` 物件新增 FileUpload 映射
    ```typescript
    FileUpload: '檔案上傳'
    ```
  - `FIELD_TYPE_ICONS` 物件新增 FileUpload 圖標
    ```typescript
    FileUpload: 'pi pi-upload'
    ```

- **示例欄位**
  - `purchaseFields()` 函數新增示例 FileUpload 欄位
    - 欄位代碼：`Attachment`
    - 標籤：`採購附件`
    - 說明：引導使用者上傳採購相關文件

### 5. 前端表單預覽組件 (`skyeyesweb_tmrteip.client/src/components/wf/WfFormPreview.vue`)
- **初始值處理**
  - `initialValue()` 函數新增 FileUpload 型別處理，初始化為空陣列
  
- **表單渲染**
  - 新增 `<FileUpload>` 元件渲染邏輯
    ```vue
    <FileUpload 
      v-else-if="f.FieldType === 'FileUpload'" 
      :inputId="`wf-preview-${f.FieldCode}`" 
      v-model="values[f.FieldCode]" 
      mode="basic" 
      chooseLabel="選擇檔案" 
      uploadLabel="上傳" 
      customUpload 
      @uploader="() => {}" 
    />
    ```

## 自動支持 (無需修改)
以下元件已透過使用 `FIELD_TYPES` 和 `FIELD_TYPE_ICONS` 常數自動支持新類型，無需修改：

1. **欄位調色盤** (`WfFieldPalette.vue`)
   - 自動從 `FIELD_TYPES` 物件鍵列舉所有類型
   - 新增的 FileUpload 自動出現在拖曳調色盤中

2. **欄位屬性面板** (`WfFieldProperties.vue`)
   - 自動生成元件類型下拉選單
   - 新增的 FileUpload 自動可選

3. **欄位編輯對話框** (`WfFieldEditDialog.vue`)
   - 自動生成元件類型下拉選單
   - 欄位驗證邏輯已支持新類型（無特殊驗證需求）

4. **表單設計區** (`WfFormCanvas.vue`)
   - 已支持任意 FieldType 拖入設計區

## 驗證結果
✅ TypeScript 型別檢查：通過 (`vue-tsc --build`)
✅ 資料庫 Schema：所有文檔已更新
✅ 前端組件：所有必要修改已完成

## 後續工作 (應用層實現)
1. **後端 API**
   - 新增檔案上傳 API 端點，整合至檔案管理模組
   - 實現 `DOC_ttDocumentAttachment` 與流程實例的關聯邏輯

2. **表單提交驗證**
   - 驗證 FileUpload 欄位的 DocumentId 文件存在性
   - 驗證必填 FileUpload 欄位已上傳檔案

3. **表單渲染器**
   - 在流程簽核表單中實現 FileUpload 實際上傳功能
   - 實現檔案下載/檢視功能

## 相關資料表
- `WF_tbDefineField` - 流程定義動態表單欄位表
- `DOC_tbDocument` - 表單/文件主檔
- `DOC_ttDocumentVersion` - 檔案版本紀錄表
- `DOC_ttDocumentAttachment` - 文件附件關聯表
- `WF_ttProcessFormValue` - 流程實例表單資料表

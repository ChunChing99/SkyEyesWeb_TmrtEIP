<script setup lang="ts">
// 流程實例動態表單：依 WF_tbDefineField 呈現；可編輯（草稿、退件修改重送）或唯讀（WF_ttProcessFormValue 顯示文字）。
// 簽核模式（傳入 editableCodes）：以設計的元件呈現全部欄位，只有本關卡 WF_ttProcessNodeField 授權的欄位可編輯，
// 必填標記改依本關卡設定（requiredCodes），其餘欄位停用。
// 寬度規則同 WfFormPreview（手機 ColSpanSm ?? 12、平板 ColSpanMd ?? ColSpan、桌面 ColSpan）。
// 分割線（Divider）獨佔一整列，以 FieldLabel 作為標題，不收集資料。
import { fieldOptions, isDivider, type WfDefineField } from '@/pages/WF/wfDemoService';
import { displayFieldValue, type FormEditValues, type WfProcessFormValue } from '@/pages/WF/wfRuntimeDemoService';
import { computed } from 'vue';

const props = defineProps<{
    fields: WfDefineField[];
    /** 唯讀模式時顯示的已存值 */
    formValues?: WfProcessFormValue[];
    readonly?: boolean;
    errors?: Record<string, string>;
    /** 簽核模式：本關卡可編輯的欄位代碼；有傳入時其餘欄位停用（空陣列＝全部停用） */
    editableCodes?: string[];
    /** 簽核模式：本關卡必填的欄位代碼 */
    requiredCodes?: string[];
}>();

/** 編輯模式的值 */
const values = defineModel<FormEditValues>({ default: () => ({}) });

const SPAN = ['', 'col-span-1', 'col-span-2', 'col-span-3', 'col-span-4', 'col-span-5', 'col-span-6', 'col-span-7', 'col-span-8', 'col-span-9', 'col-span-10', 'col-span-11', 'col-span-12'];
const SPAN_MD = ['', 'md:col-span-1', 'md:col-span-2', 'md:col-span-3', 'md:col-span-4', 'md:col-span-5', 'md:col-span-6', 'md:col-span-7', 'md:col-span-8', 'md:col-span-9', 'md:col-span-10', 'md:col-span-11', 'md:col-span-12'];
const SPAN_LG = ['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4', 'lg:col-span-5', 'lg:col-span-6', 'lg:col-span-7', 'lg:col-span-8', 'lg:col-span-9', 'lg:col-span-10', 'lg:col-span-11', 'lg:col-span-12'];

const sorted = computed(() => [...props.fields].sort((a, b) => a.SortSeq - b.SortSeq));

function spanClass(f: WfDefineField): string[] {
    return [SPAN[f.ColSpanSm ?? 12]!, SPAN_MD[f.ColSpanMd ?? f.ColSpan]!, SPAN_LG[f.ColSpan]!];
}

function shown(f: WfDefineField): string {
    return displayFieldValue(
        f,
        props.formValues?.find((v) => v.FieldCode === f.FieldCode)
    );
}

const signMode = computed(() => props.editableCodes !== undefined);

/** 欄位是否停用（僅簽核模式） */
function locked(f: WfDefineField): boolean {
    return signMode.value && !props.editableCodes!.includes(f.FieldCode);
}

function required(f: WfDefineField): boolean {
    return signMode.value ? !!props.requiredCodes?.includes(f.FieldCode) : f.IsRequired;
}

function onFiles(f: WfDefineField, e: { files: File[] }) {
    values.value[f.FieldCode] = e.files.map((x) => x.name).join('、') || null;
}
</script>

<template>
    <div v-if="sorted.length === 0" class="text-center text-muted-color py-6"><i class="pi pi-inbox mr-2"></i>此流程沒有表單欄位</div>

    <!-- 唯讀 -->
    <div v-else-if="readonly" class="grid grid-cols-12 gap-x-4 gap-y-3">
        <template v-for="f in sorted" :key="f.FieldCode">
            <div v-if="isDivider(f)" class="col-span-12">
                <Divider align="left" class="my-1!"><span class="font-semibold text-sm">{{ f.FieldLabel }}</span></Divider>
            </div>
            <div v-else class="flex flex-col gap-1" :class="spanClass(f)">
                <span class="text-xs text-muted-color">{{ f.FieldLabel }}</span>
                <span v-if="!shown(f)" class="text-muted-color">-</span>
                <span v-else-if="f.FieldType === 'FileUpload'"><i class="pi pi-paperclip mr-1 text-muted-color"></i>{{ shown(f) }}</span>
                <span v-else class="whitespace-pre-line break-words">{{ shown(f) }}</span>
            </div>
        </template>
    </div>

    <!-- 編輯 -->
    <div v-else class="grid grid-cols-12 gap-4">
        <template v-for="f in sorted" :key="f.FieldCode">
        <div v-if="isDivider(f)" class="col-span-12">
            <Divider align="left" class="my-1!"><span class="font-semibold">{{ f.FieldLabel }}</span></Divider>
        </div>
        <div v-else class="flex flex-col gap-2" :class="[spanClass(f), signMode && !locked(f) ? 'rounded-border bg-primary-50 dark:bg-primary-400/10 -m-2 p-2' : '']">
            <label :for="`wf-form-${f.FieldCode}`" class="font-medium" :class="{ 'text-muted-color': locked(f) }">
                {{ f.FieldLabel }} <span v-if="required(f)" class="text-red-500">*</span>
                <i v-if="signMode && !locked(f)" v-tooltip.top="'本關卡可編輯，隨同意或會辦一併送出'" class="pi pi-pencil text-primary text-xs! ml-1"></i>
            </label>
            <InputText v-if="f.FieldType === 'InputText'" :disabled="locked(f)" :id="`wf-form-${f.FieldCode}`" v-model="values[f.FieldCode]" :placeholder="f.Placeholder ?? ''" :maxlength="f.MaxLength" :invalid="!!errors?.[f.FieldCode]" />
            <InputNumber
                v-else-if="f.FieldType === 'InputNumber'"
                :inputId="`wf-form-${f.FieldCode}`"
                :disabled="locked(f)"
                v-model="values[f.FieldCode]"
                :min="f.MinValue ?? undefined"
                :max="f.MaxValue ?? undefined"
                :maxFractionDigits="4"
                :placeholder="f.Placeholder ?? ''"
                :invalid="!!errors?.[f.FieldCode]"
            />
            <Select
                v-else-if="f.FieldType === 'Select'"
                :inputId="`wf-form-${f.FieldCode}`"
                :disabled="locked(f)"
                v-model="values[f.FieldCode]"
                :options="fieldOptions(f)"
                optionLabel="label"
                optionValue="value"
                showClear
                :placeholder="f.Placeholder ?? '請選擇'"
                :invalid="!!errors?.[f.FieldCode]"
            />
            <MultiSelect
                v-else-if="f.FieldType === 'MultiSelect'"
                :inputId="`wf-form-${f.FieldCode}`"
                :disabled="locked(f)"
                v-model="values[f.FieldCode]"
                :options="fieldOptions(f)"
                optionLabel="label"
                optionValue="value"
                display="chip"
                showClear
                :placeholder="f.Placeholder ?? '請選擇（可複選）'"
                :invalid="!!errors?.[f.FieldCode]"
            />
            <Textarea v-else-if="f.FieldType === 'Textarea'" :disabled="locked(f)" :id="`wf-form-${f.FieldCode}`" v-model="values[f.FieldCode]" :placeholder="f.Placeholder ?? ''" :maxlength="f.MaxLength" rows="3" autoResize :invalid="!!errors?.[f.FieldCode]" />
            <div v-else-if="f.FieldType === 'FileUpload'" class="flex flex-wrap items-center gap-3">
                <FileUpload v-if="!locked(f)" mode="basic" :inputId="`wf-form-${f.FieldCode}`" chooseLabel="選擇檔案" :multiple="true" :auto="false" customUpload @select="onFiles(f, $event)" />
                <span v-if="values[f.FieldCode]" class="text-sm"><i class="pi pi-paperclip mr-1 text-muted-color"></i>{{ values[f.FieldCode] }}</span>
                <span v-else class="text-sm text-muted-color">{{ locked(f) ? '-' : (f.Placeholder ?? '尚未選擇檔案') }}</span>
            </div>
            <DatePicker v-else-if="f.DateMode === 'Time'" :inputId="`wf-form-${f.FieldCode}`" :disabled="locked(f)" v-model="values[f.FieldCode]" timeOnly hourFormat="24" :placeholder="f.Placeholder ?? 'HH:mm'" :invalid="!!errors?.[f.FieldCode]" />
            <DatePicker v-else-if="f.DateMode === 'DateTime'" :inputId="`wf-form-${f.FieldCode}`" :disabled="locked(f)" v-model="values[f.FieldCode]" showTime hourFormat="24" dateFormat="yy/mm/dd" :placeholder="f.Placeholder ?? 'YYYY/MM/DD HH:mm'" :invalid="!!errors?.[f.FieldCode]" />
            <DatePicker v-else :inputId="`wf-form-${f.FieldCode}`" :disabled="locked(f)" v-model="values[f.FieldCode]" dateFormat="yy/mm/dd" :placeholder="f.Placeholder ?? 'YYYY/MM/DD'" :invalid="!!errors?.[f.FieldCode]" />
            <Message v-if="errors?.[f.FieldCode]" severity="error" size="small" variant="simple">{{ errors[f.FieldCode] }}</Message>
        </div>
        </template>
    </div>
</template>

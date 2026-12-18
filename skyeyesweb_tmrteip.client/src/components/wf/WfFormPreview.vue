<script setup lang="ts">
// 動態表單預覽：依 WF_tbDefineField 的 FieldType/DateMode 對應 PrimeVue 元件，
// 寬度以 grid-cols-12 + col-span 呈現（手機 ColSpanSm ?? 12、平板 ColSpanMd ?? ColSpan、桌面 ColSpan）。
import { fieldOptions, isDivider, parseMultiValue, type WfDefineField } from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';

const props = defineProps<{
    fields: WfDefineField[];
}>();

// Tailwind 只會產生原始碼中出現的完整 class，因此三種斷點都需逐一列出
const SPAN = ['', 'col-span-1', 'col-span-2', 'col-span-3', 'col-span-4', 'col-span-5', 'col-span-6', 'col-span-7', 'col-span-8', 'col-span-9', 'col-span-10', 'col-span-11', 'col-span-12'];
const SPAN_MD = ['', 'md:col-span-1', 'md:col-span-2', 'md:col-span-3', 'md:col-span-4', 'md:col-span-5', 'md:col-span-6', 'md:col-span-7', 'md:col-span-8', 'md:col-span-9', 'md:col-span-10', 'md:col-span-11', 'md:col-span-12'];
const SPAN_LG = ['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4', 'lg:col-span-5', 'lg:col-span-6', 'lg:col-span-7', 'lg:col-span-8', 'lg:col-span-9', 'lg:col-span-10', 'lg:col-span-11', 'lg:col-span-12'];

const sorted = computed(() => [...props.fields].sort((a, b) => a.SortSeq - b.SortSeq));

/** 預覽用的填寫值，欄位定義變動時以 DefaultValue 重設 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 各欄位元件的值型別不同
const values = ref<Record<string, any>>({});
watch(
    () => props.fields.map((f) => `${f.FieldCode}|${f.FieldType}|${f.DefaultValue}`).join(','),
    () => {
        values.value = Object.fromEntries(props.fields.map((f) => [f.FieldCode, initialValue(f)]));
    },
    { immediate: true }
);

function initialValue(f: WfDefineField) {
    if (f.FieldType === 'InputNumber') return f.DefaultValue ? Number(f.DefaultValue) : null;
    if (f.FieldType === 'MultiSelect') return parseMultiValue(f.DefaultValue) ?? [];
    if (f.FieldType === 'FileUpload') return [];
    return f.DefaultValue ?? null;
}

function spanClass(f: WfDefineField): string[] {
    return [SPAN[f.ColSpanSm ?? 12]!, SPAN_MD[f.ColSpanMd ?? f.ColSpan]!, SPAN_LG[f.ColSpan]!];
}
</script>

<template>
    <div v-if="sorted.length === 0" class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>尚未設計表單欄位</div>
    <div v-else class="grid grid-cols-12 gap-4">
        <template v-for="f in sorted" :key="f.FieldCode">
        <!-- 分割線（Divider）：以 FieldLabel 為標題，獨佔整列 -->
        <div v-if="isDivider(f)" class="col-span-12">
            <Divider align="left" class="my-1!"><span class="font-semibold">{{ f.FieldLabel }}</span></Divider>
        </div>
        <div v-else class="flex flex-col gap-2" :class="spanClass(f)">
            <label :for="`wf-preview-${f.FieldCode}`" class="font-medium">
                {{ f.FieldLabel }} <span v-if="f.IsRequired" class="text-red-500">*</span>
            </label>
            <InputText v-if="f.FieldType === 'InputText'" :id="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" :placeholder="f.Placeholder ?? ''" :maxlength="f.MaxLength" />
            <InputNumber
                v-else-if="f.FieldType === 'InputNumber'"
                :inputId="`wf-preview-${f.FieldCode}`"
                v-model="values[f.FieldCode]"
                :min="f.MinValue ?? undefined"
                :max="f.MaxValue ?? undefined"
                :maxFractionDigits="4"
                :placeholder="f.Placeholder ?? ''"
            />
            <Select
                v-else-if="f.FieldType === 'Select'"
                :inputId="`wf-preview-${f.FieldCode}`"
                v-model="values[f.FieldCode]"
                :options="fieldOptions(f)"
                optionLabel="label"
                optionValue="value"
                showClear
                :placeholder="f.Placeholder ?? '請選擇'"
            />
            <MultiSelect
                v-else-if="f.FieldType === 'MultiSelect'"
                :inputId="`wf-preview-${f.FieldCode}`"
                v-model="values[f.FieldCode]"
                :options="fieldOptions(f)"
                optionLabel="label"
                optionValue="value"
                display="chip"
                showClear
                :placeholder="f.Placeholder ?? '請選擇（可複選）'"
            />
            <Textarea v-else-if="f.FieldType === 'Textarea'" :id="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" :placeholder="f.Placeholder ?? ''" :maxlength="f.MaxLength" rows="3" autoResize />
            <FileUpload v-else-if="f.FieldType === 'FileUpload'" :inputId="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" mode="basic" chooseLabel="選擇檔案" uploadLabel="上傳" customUpload @uploader="() => {}" />
            <DatePicker v-else-if="f.DateMode === 'Time'" :inputId="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" timeOnly hourFormat="24" :placeholder="f.Placeholder ?? 'HH:mm'" />
            <DatePicker v-else-if="f.DateMode === 'DateTime'" :inputId="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" showTime hourFormat="24" dateFormat="yy/mm/dd" :placeholder="f.Placeholder ?? 'YYYY/MM/DD HH:mm'" />
            <DatePicker v-else :inputId="`wf-preview-${f.FieldCode}`" v-model="values[f.FieldCode]" dateFormat="yy/mm/dd" :placeholder="f.Placeholder ?? 'YYYY/MM/DD'" />
        </div>
        </template>
    </div>
</template>

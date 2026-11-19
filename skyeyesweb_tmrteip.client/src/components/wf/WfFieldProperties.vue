<script setup lang="ts">
// 表單欄位屬性面板：直接編輯選取中的 WF_tbDefineField（即時套用，不另按儲存），檢查規則見 fieldErrors。
// 欄位代碼另以暫存值編輯，通過檢查後才寫回（避免輸入過程中出現空白或重複代碼）。
// field 為版本資料中的 reactive 物件，面板刻意就地修改（屬性面板即時生效），因此關閉 no-mutating-props。
/* eslint-disable vue/no-mutating-props */
import { DATE_MODES, FIELD_TYPES, FIELD_TYPE_ICONS, applyFieldTypeChange, fieldErrors, isOptionField, type DateMode, type FieldType, type WfDefineField } from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';
import WfFieldDefaultValue from './WfFieldDefaultValue.vue';
import WfOptionSourceEditor from './WfOptionSourceEditor.vue';

const props = defineProps<{
    field: WfDefineField;
    fields: WfDefineField[];
    readonly: boolean;
}>();

const emit = defineEmits<{
    delete: [code: string];
}>();

const typeOptions = (Object.keys(FIELD_TYPES) as FieldType[]).map((k) => ({ label: `${FIELD_TYPES[k]}（${k}）`, value: k }));
const dateModeOptions = (Object.keys(DATE_MODES) as DateMode[]).map((k) => ({ label: DATE_MODES[k], value: k }));
const spanOptions = Array.from({ length: 12 }, (_, i) => ({ label: `${i + 1}`, value: i + 1 }));

const errors = computed(() => fieldErrors(props.field, props.fields));

//#region 欄位代碼（暫存值）

const code = ref('');
watch(
    () => props.field.FieldCode,
    (c) => (code.value = c),
    { immediate: true }
);

const codeError = computed(() => fieldErrors({ ...props.field, FieldCode: code.value }, props.fields.filter((f) => f !== props.field)).FieldCode);

function commitCode() {
    if (codeError.value) return;
    props.field.FieldCode = code.value;
}

//#endregion

function onTypeChange() {
    applyFieldTypeChange(props.field);
}
</script>

<template>
    <!-- eslint-disable vue/no-mutating-props -->
    <div class="flex flex-col gap-4">
        <div class="flex items-center gap-2">
            <i :class="FIELD_TYPE_ICONS[field.FieldType]" class="text-xl! text-primary"></i>
            <div class="font-semibold flex-1">欄位屬性</div>
            <Tag :value="`順序 ${field.SortSeq}`" severity="secondary" />
        </div>

        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">顯示名稱 <span class="text-red-500">*</span></label>
            <InputText v-model="field.FieldLabel" maxlength="100" :disabled="readonly" :invalid="!!errors.FieldLabel" />
            <Message v-if="errors.FieldLabel" severity="error" size="small" variant="simple">{{ errors.FieldLabel }}</Message>
        </div>
        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">欄位代碼 <span class="text-red-500">*</span></label>
            <InputText v-model="code" maxlength="30" class="font-mono" :disabled="readonly" :invalid="!!codeError" @blur="commitCode" @keyup.enter="commitCode" />
            <Message v-if="codeError" severity="error" size="small" variant="simple">{{ codeError }}（未套用）</Message>
            <small v-else class="text-muted-color">英數與底線，同版本內不可重複</small>
        </div>
        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">元件類型 <span class="text-red-500">*</span></label>
            <Select v-model="field.FieldType" :options="typeOptions" optionLabel="label" optionValue="value" :disabled="readonly" @change="onTypeChange" />
        </div>
        <div v-if="field.FieldType === 'DatePicker'" class="flex flex-col gap-2">
            <label class="font-medium text-sm">日期模式 <span class="text-red-500">*</span></label>
            <SelectButton v-model="field.DateMode" :options="dateModeOptions" optionLabel="label" optionValue="value" :allowEmpty="false" :disabled="readonly" size="small" />
        </div>
        <WfOptionSourceEditor v-if="isOptionField(field.FieldType)" :field="field" :readonly="readonly" :errors="errors" />
        <div v-if="field.FieldType === 'InputNumber'" class="grid grid-cols-2 gap-2">
            <div class="flex flex-col gap-2">
                <label class="font-medium text-sm">最小值</label>
                <InputNumber v-model="field.MinValue" :maxFractionDigits="4" :disabled="readonly" fluid />
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium text-sm">最大值</label>
                <InputNumber v-model="field.MaxValue" :maxFractionDigits="4" :disabled="readonly" :invalid="!!errors.MaxValue" fluid />
            </div>
            <Message v-if="errors.MaxValue" severity="error" size="small" variant="simple" class="col-span-2">{{ errors.MaxValue }}</Message>
        </div>

        <div class="flex items-center gap-2">
            <ToggleSwitch v-model="field.IsRequired" inputId="wf-field-required" :disabled="readonly" />
            <label for="wf-field-required" class="font-medium text-sm">必填</label>
        </div>

        <Divider align="left" class="my-0!"><span class="text-xs text-muted-color">寬度（12 分割格線）</span></Divider>
        <div class="grid grid-cols-3 gap-2">
            <div class="flex flex-col gap-1">
                <label class="text-xs font-medium"><i class="pi pi-desktop mr-1 text-muted-color"></i>桌面</label>
                <Select v-model="field.ColSpan" :options="spanOptions" optionLabel="label" optionValue="value" :disabled="readonly" fluid />
            </div>
            <div class="flex flex-col gap-1">
                <label class="text-xs font-medium"><i class="pi pi-tablet mr-1 text-muted-color"></i>平板</label>
                <Select v-model="field.ColSpanMd" :options="spanOptions" optionLabel="label" optionValue="value" showClear placeholder="同桌面" :disabled="readonly" fluid />
            </div>
            <div class="flex flex-col gap-1">
                <label class="text-xs font-medium"><i class="pi pi-mobile mr-1 text-muted-color"></i>手機</label>
                <Select v-model="field.ColSpanSm" :options="spanOptions" optionLabel="label" optionValue="value" showClear placeholder="12" :disabled="readonly" fluid />
            </div>
        </div>

        <Divider align="left" class="my-0!"><span class="text-xs text-muted-color">輸入設定</span></Divider>
        <div v-if="field.FieldType !== 'FileUpload'" class="flex flex-col gap-2">
            <label class="font-medium text-sm">長度上限</label>
            <InputNumber v-model="field.MaxLength" :min="1" :max="200" showButtons :disabled="readonly" fluid />
        </div>
        <div class="flex flex-col gap-2">
            <label class="font-medium text-sm">提示文字</label>
            <InputText v-model="field.Placeholder" maxlength="100" :disabled="readonly" />
        </div>
        <div v-if="field.FieldType !== 'FileUpload'" class="flex flex-col gap-2">
            <label class="font-medium text-sm">預設值</label>
            <WfFieldDefaultValue :field="field" :readonly="readonly" :invalid="!!errors.DefaultValue" />
            <Message v-if="errors.DefaultValue" severity="error" size="small" variant="simple">{{ errors.DefaultValue }}</Message>
        </div>

        <Button v-if="!readonly" label="刪除此欄位" icon="pi pi-trash" severity="danger" outlined size="small" @click="emit('delete', field.FieldCode)" />
    </div>
</template>

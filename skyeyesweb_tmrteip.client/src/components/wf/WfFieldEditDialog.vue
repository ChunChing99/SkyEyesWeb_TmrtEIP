<script setup lang="ts">
// 動態表單欄位（WF_tbDefineField）編輯視窗；前端先檢查與資料表 CHECK 約束相同的規則：
// FieldCode 僅限英數底線且同版本唯一、DateMode 僅限 DatePicker、Min/Max 僅限 InputNumber、
// Select／MultiSelect 的 OptionTable 與 OptionItems 恰好擇一、MinValue <= MaxValue（規則見 fieldErrors）。
import { DATE_MODES, FIELD_TYPES, applyFieldTypeChange, fieldErrors, isOptionField, type DateMode, type FieldType, type WfDefineField } from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';
import WfFieldDefaultValue from './WfFieldDefaultValue.vue';
import WfOptionSourceEditor from './WfOptionSourceEditor.vue';

const props = defineProps<{
    field: WfDefineField | null;
    fields: WfDefineField[];
    isNew: boolean;
    readonly: boolean;
}>();

const visible = defineModel<boolean>('visible', { required: true });

const emit = defineEmits<{
    save: [field: WfDefineField, originalCode: string];
}>();

const form = ref<WfDefineField | null>(null);
const originalCode = ref('');
const submitted = ref(false);

// 每次開啟都由 props.field 重新複製，取消後再開不會殘留上次未儲存的修改
watch(
    [() => props.field, visible],
    ([f]) => {
        // OptionItems 為陣列，需深複製，避免取消後仍改到原欄位
        form.value = f ? { ...f, OptionItems: f.OptionItems?.map((o) => ({ ...o })) ?? null } : null;
        originalCode.value = f?.FieldCode ?? '';
        submitted.value = false;
    },
    { immediate: true }
);

const typeOptions = (Object.keys(FIELD_TYPES) as FieldType[]).map((k) => ({ label: `${FIELD_TYPES[k]}（${k}）`, value: k }));
const dateModeOptions = (Object.keys(DATE_MODES) as DateMode[]).map((k) => ({ label: DATE_MODES[k], value: k }));
const spanOptions = Array.from({ length: 12 }, (_, i) => ({ label: `${i + 1} / 12`, value: i + 1 }));

// form 是複本，排除原欄位（以原代碼比對）後即可沿用 fieldErrors 的代碼重複檢查
const errors = computed(() => (form.value ? fieldErrors(form.value, props.fields.filter((x) => x.FieldCode !== originalCode.value)) : {}));

function onTypeChange() {
    applyFieldTypeChange(form.value!);
}

function doSave() {
    submitted.value = true;
    if (Object.keys(errors.value).length > 0) return;
    const f = form.value!;
    f.FieldLabel = f.FieldLabel.trim();
    emit('save', f, originalCode.value);
    visible.value = false;
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="isNew ? '新增欄位' : readonly ? '檢視欄位' : '編輯欄位'" modal :style="{ width: '42rem' }" :breakpoints="{ '960px': '92vw' }">
        <div v-if="form" class="grid grid-cols-12 gap-4">
            <div class="col-span-12 md:col-span-5 flex flex-col gap-2">
                <label class="font-medium">欄位代碼 <span class="text-red-500">*</span></label>
                <InputText v-model="form.FieldCode" :disabled="readonly" maxlength="30" placeholder="例：Amount" :invalid="submitted && !!errors.FieldCode" />
                <Message v-if="submitted && errors.FieldCode" severity="error" size="small" variant="simple">{{ errors.FieldCode }}</Message>
            </div>
            <div class="col-span-12 md:col-span-7 flex flex-col gap-2">
                <label class="font-medium">顯示名稱 <span class="text-red-500">*</span></label>
                <InputText v-model="form.FieldLabel" :disabled="readonly" maxlength="100" :invalid="submitted && !!errors.FieldLabel" />
                <Message v-if="submitted && errors.FieldLabel" severity="error" size="small" variant="simple">{{ errors.FieldLabel }}</Message>
            </div>

            <div class="col-span-12 md:col-span-6 flex flex-col gap-2">
                <label class="font-medium">元件類型 <span class="text-red-500">*</span></label>
                <Select v-model="form.FieldType" :options="typeOptions" optionLabel="label" optionValue="value" :disabled="readonly" @change="onTypeChange" />
            </div>
            <div v-if="form.FieldType === 'DatePicker'" class="col-span-12 md:col-span-6 flex flex-col gap-2">
                <label class="font-medium">日期模式 <span class="text-red-500">*</span></label>
                <Select v-model="form.DateMode" :options="dateModeOptions" optionLabel="label" optionValue="value" :disabled="readonly" :invalid="submitted && !!errors.DateMode" />
            </div>
            <div v-if="isOptionField(form.FieldType)" class="col-span-12">
                <WfOptionSourceEditor :field="form" :readonly="readonly" :errors="errors" :showErrors="submitted" />
            </div>
            <template v-if="form.FieldType === 'InputNumber'">
                <div class="col-span-6 md:col-span-3 flex flex-col gap-2">
                    <label class="font-medium">最小值</label>
                    <InputNumber v-model="form.MinValue" :maxFractionDigits="4" :disabled="readonly" />
                </div>
                <div class="col-span-6 md:col-span-3 flex flex-col gap-2">
                    <label class="font-medium">最大值</label>
                    <InputNumber v-model="form.MaxValue" :maxFractionDigits="4" :disabled="readonly" :invalid="submitted && !!errors.MaxValue" />
                </div>
                <div v-if="submitted && errors.MaxValue" class="col-span-12 -mt-2">
                    <Message severity="error" size="small" variant="simple">{{ errors.MaxValue }}</Message>
                </div>
            </template>

            <div class="col-span-12">
                <Divider align="left"><span class="text-sm text-muted-color">寬度（12 分割格線）</span></Divider>
            </div>
            <div class="col-span-4 flex flex-col gap-2">
                <label class="font-medium">桌面</label>
                <Select v-model="form.ColSpan" :options="spanOptions" optionLabel="label" optionValue="value" :disabled="readonly" />
            </div>
            <div class="col-span-4 flex flex-col gap-2">
                <label class="font-medium">平板</label>
                <Select v-model="form.ColSpanMd" :options="spanOptions" optionLabel="label" optionValue="value" showClear placeholder="同桌面" :disabled="readonly" />
            </div>
            <div class="col-span-4 flex flex-col gap-2">
                <label class="font-medium">手機</label>
                <Select v-model="form.ColSpanSm" :options="spanOptions" optionLabel="label" optionValue="value" showClear placeholder="12 / 12" :disabled="readonly" />
            </div>

            <div class="col-span-12">
                <Divider />
            </div>
            <div v-if="form.FieldType !== 'FileUpload'" class="col-span-12 md:col-span-4 flex flex-col gap-2">
                <label class="font-medium">長度上限</label>
                <InputNumber v-model="form.MaxLength" :min="1" :max="200" showButtons :disabled="readonly" />
            </div>
            <div class="col-span-12 md:col-span-8 flex flex-col gap-2">
                <label class="font-medium">提示文字</label>
                <InputText v-model="form.Placeholder" maxlength="100" :disabled="readonly" />
            </div>
            <div v-if="form.FieldType !== 'FileUpload'" class="col-span-12 md:col-span-8 flex flex-col gap-2">
                <label class="font-medium">預設值</label>
                <WfFieldDefaultValue :field="form" :readonly="readonly" :invalid="submitted && !!errors.DefaultValue" />
                <Message v-if="submitted && errors.DefaultValue" severity="error" size="small" variant="simple">{{ errors.DefaultValue }}</Message>
            </div>
            <div class="col-span-12 md:col-span-4 flex items-center gap-2 md:pt-7">
                <ToggleSwitch v-model="form.IsRequired" inputId="wf-field-required" :disabled="readonly" />
                <label for="wf-field-required" class="font-medium">必填</label>
            </div>
        </div>

        <template #footer>
            <Button :label="readonly ? '關閉' : '取消'" severity="secondary" text @click="visible = false" />
            <Button v-if="!readonly" label="確定" icon="pi pi-check" @click="doSave" />
        </template>
    </Dialog>
</template>

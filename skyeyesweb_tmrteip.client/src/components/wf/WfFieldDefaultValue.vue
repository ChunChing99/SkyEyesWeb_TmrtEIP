<script setup lang="ts">
// 欄位預設值（WF_tbDefineField.DefaultValue，一律以字串保存）輸入：
// Select 以下拉選擇選項值；MultiSelect 以多選選擇，存為 JSON 陣列字串（如 ["A","B"]）；其他類型直接輸入字串。
/* eslint-disable vue/no-mutating-props */
import { fieldOptions, formatMultiValue, parseMultiValue, type WfDefineField } from '@/pages/WF/wfDemoService';
import { computed } from 'vue';

const props = defineProps<{
    field: WfDefineField;
    readonly: boolean;
    invalid: boolean;
}>();

const options = computed(() => fieldOptions(props.field));

const multiValue = computed<string[]>({
    get: () => parseMultiValue(props.field.DefaultValue) ?? [],
    // 依選項順序保存，避免同樣的選擇因點選順序不同而存成不同字串
    set: (arr) => (props.field.DefaultValue = formatMultiValue(options.value.map((o) => o.value).filter((v) => arr.includes(v))))
});
</script>

<template>
    <!-- eslint-disable vue/no-mutating-props -->
    <Select
        v-if="field.FieldType === 'Select'"
        v-model="field.DefaultValue"
        :options="options"
        optionLabel="label"
        optionValue="value"
        showClear
        placeholder="（無）"
        :disabled="readonly"
        :invalid="invalid"
        fluid
    />
    <MultiSelect
        v-else-if="field.FieldType === 'MultiSelect'"
        v-model="multiValue"
        :options="options"
        optionLabel="label"
        optionValue="value"
        display="chip"
        showClear
        placeholder="（無）"
        :disabled="readonly"
        :invalid="invalid"
        fluid
    />
    <InputText v-else v-model="field.DefaultValue" maxlength="200" :disabled="readonly" placeholder="以字串保存，依元件類型解析" :invalid="invalid" fluid />
</template>

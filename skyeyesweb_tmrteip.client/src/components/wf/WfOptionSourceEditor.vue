<script setup lang="ts">
// Select／MultiSelect 選項來源編輯：OptionTable（白名單資料表）與 OptionItems（自訂 JSON 選項）擇一，
// 對應資料表 CHECK：num_nonnulls(OptionTable, OptionItems) = 1。field 為呼叫端的 reactive 物件，就地修改。
/* eslint-disable vue/no-mutating-props */
import { OPTION_TABLES, type WfDefineField } from '@/pages/WF/wfDemoService';
import { computed } from 'vue';

const props = defineProps<{
    field: WfDefineField;
    readonly: boolean;
    /** fieldErrors 的結果；showErrors 為 false 時不顯示（編輯視窗按確定前不顯示錯誤） */
    errors: Record<string, string>;
    showErrors?: boolean;
}>();

type Source = 'Table' | 'Items';
const sourceOptions = [
    { label: '資料表', value: 'Table', icon: 'pi pi-database' },
    { label: '自訂選項', value: 'Items', icon: 'pi pi-list' }
];
const optionTableOptions = Object.keys(OPTION_TABLES).map((k) => ({ label: k, value: k }));

const show = computed(() => props.showErrors !== false);

const source = computed<Source>({
    get: () => (props.field.OptionItems !== null ? 'Items' : 'Table'),
    set: (s) => {
        const f = props.field;
        if (s === 'Items') {
            // 由資料表切換為自訂時，帶入該資料表目前選項作為起點
            f.OptionItems = (OPTION_TABLES[f.OptionTable ?? ''] ?? []).map((o) => ({ ...o }));
            f.OptionTable = null;
        } else {
            f.OptionItems = null;
        }
        f.DefaultValue = null;
    }
});

function addItem() {
    const items = props.field.OptionItems!;
    let n = items.length + 1;
    while (items.some((o) => o.value === `OPT${n}`)) n++;
    items.push({ value: `OPT${n}`, label: `選項${n}` });
}

function moveItem(i: number, delta: number) {
    const items = props.field.OptionItems!;
    const [it] = items.splice(i, 1);
    items.splice(i + delta, 0, it!);
}
</script>

<template>
    <!-- eslint-disable vue/no-mutating-props -->
    <div class="flex flex-col gap-2">
        <label class="font-medium text-sm">選項來源 <span class="text-red-500">*</span></label>
        <SelectButton v-model="source" :options="sourceOptions" optionLabel="label" optionValue="value" :allowEmpty="false" :disabled="readonly" size="small">
            <template #option="{ option }">
                <i :class="option.icon"></i>
                <span>{{ option.label }}</span>
            </template>
        </SelectButton>

        <template v-if="source === 'Table'">
            <Select v-model="field.OptionTable" :options="optionTableOptions" optionLabel="label" optionValue="value" :disabled="readonly" placeholder="白名單資料表" :invalid="show && !!errors.OptionTable" />
            <Message v-if="show && errors.OptionTable" severity="error" size="small" variant="simple">{{ errors.OptionTable }}</Message>
        </template>

        <template v-else>
            <div class="flex text-xs text-muted-color gap-2 px-1">
                <span class="w-24 shrink-0">選項值</span>
                <span class="flex-1">顯示文字</span>
            </div>
            <div v-for="(o, i) in field.OptionItems" :key="i" class="flex items-center gap-2">
                <InputText v-model="o.value" maxlength="50" placeholder="值" class="w-24 shrink-0 font-mono" size="small" :disabled="readonly" />
                <InputText v-model="o.label" maxlength="100" placeholder="顯示文字" class="flex-1 min-w-0" size="small" :disabled="readonly" />
                <template v-if="!readonly">
                    <Button icon="pi pi-arrow-up" text rounded size="small" severity="secondary" :disabled="i === 0" aria-label="上移" @click="moveItem(i, -1)" />
                    <Button icon="pi pi-times" text rounded size="small" severity="danger" aria-label="刪除選項" @click="field.OptionItems!.splice(i, 1)" />
                </template>
            </div>
            <Button v-if="!readonly" label="新增選項" icon="pi pi-plus" text size="small" class="self-start" @click="addItem" />
            <Message v-if="show && (errors.OptionItems || errors.OptionTable)" severity="error" size="small" variant="simple">{{ errors.OptionItems ?? errors.OptionTable }}</Message>
        </template>
    </div>
</template>

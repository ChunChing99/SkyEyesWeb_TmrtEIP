<script setup lang="ts">
// 表單欄位屬性面板：直接編輯選取中的 WF_tbDefineField（即時套用，不另按儲存），檢查規則見 fieldErrors。
// 欄位代碼另以暫存值編輯，通過檢查後才寫回（避免輸入過程中出現空白或重複代碼）；改代碼時一併更新各關卡的可編輯欄位參照。
// 以 Tabs 分為「欄位屬性」與「關卡設定」；目前分頁由上層以 v-model:tab 保存，切換欄位時維持同一分頁。
// 關卡設定（WF_tbDefineNodeField）：以欄位為主設定哪些審核關卡可修改本欄位、是否本關必填（與關卡屬性面板編輯同一份資料）。
// 分割線（Divider）只設定標題與代碼：不收集資料，因此隱藏必填／寬度／輸入設定，並停用「關卡設定」分頁。
// field 為版本資料中的 reactive 物件，面板刻意就地修改（屬性面板即時生效），因此關閉 no-mutating-props。
/* eslint-disable vue/no-mutating-props */
import {
    APPROVE_MODES,
    DATE_MODES,
    FIELD_TYPES,
    FIELD_TYPE_ICONS,
    applyFieldTypeChange,
    fieldErrors,
    isDivider,
    isOptionField,
    nodeFieldParallelConflicts,
    setNodeFieldEditable,
    type DateMode,
    type FieldType,
    type WfDefineField,
    type WfDefineGatewayGroup,
    type WfDefineNode
} from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';
import WfFieldDefaultValue from './WfFieldDefaultValue.vue';
import WfOptionSourceEditor from './WfOptionSourceEditor.vue';

const props = defineProps<{
    field: WfDefineField;
    fields: WfDefineField[];
    /** 流程關卡：關卡設定（WF_tbDefineNodeField）以審核關卡為對象 */
    nodes: WfDefineNode[];
    gatewayGroups: WfDefineGatewayGroup[];
    readonly: boolean;
}>();

/** 目前分頁：props＝欄位屬性、nodes＝關卡設定 */
const tab = defineModel<'props' | 'nodes'>('tab', { default: 'props' });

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
    if (codeError.value || code.value === props.field.FieldCode) return;
    const old = props.field.FieldCode;
    // WF_tbDefineNodeField 以 FieldCode 參照本欄位，改代碼時一併更新
    props.nodes.forEach((n) => n.EditableFields.forEach((e) => e.FieldCode === old && (e.FieldCode = code.value)));
    props.field.FieldCode = code.value;
}

//#endregion

//#region 關卡設定（WF_tbDefineNodeField）

/** 可設定的關卡：僅審核（Approve），依流程順序 */
const approveNodes = computed(() => props.nodes.filter((n) => n.NodeType === 'Approve').sort((a, b) => a.NodeSeq - b.NodeSeq));

function nodeSetting(n: WfDefineNode) {
    return n.EditableFields.find((e) => e.FieldCode === props.field.FieldCode);
}

const editableCount = computed(() => approveNodes.value.filter((n) => nodeSetting(n)).length);
const conflicts = computed(() => nodeFieldParallelConflicts(props.nodes, props.gatewayGroups, props.field.FieldCode));

//#endregion

const divider = computed(() => isDivider(props.field));

function onTypeChange() {
    applyFieldTypeChange(props.field);
    // 分割線不可設為關卡可編輯欄位：移除各關卡的參照，並回到欄位屬性分頁
    if (divider.value) {
        props.nodes.forEach((n) => (n.EditableFields = n.EditableFields.filter((e) => e.FieldCode !== props.field.FieldCode)));
        tab.value = 'props';
    }
}

watch(
    divider,
    (v) => {
        if (v && tab.value === 'nodes') tab.value = 'props';
    },
    { immediate: true }
);
</script>

<template>
    <!-- eslint-disable vue/no-mutating-props -->
    <div class="flex flex-col gap-4">
        <div class="flex items-center gap-2">
            <i :class="FIELD_TYPE_ICONS[field.FieldType]" class="text-xl! text-primary"></i>
            <div class="font-semibold flex-1 min-w-0 truncate">{{ field.FieldLabel || '（未命名）' }}</div>
            <Tag :value="`順序 ${field.SortSeq}`" severity="secondary" />
        </div>

        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="props"><i class="pi pi-sliders-h mr-2"></i>欄位屬性</Tab>
                <Tab value="nodes" :disabled="divider">
                    <i class="pi pi-user-edit mr-2"></i>關卡設定
                    <Badge v-if="conflicts.length" :value="conflicts.length" severity="warn" class="ml-1" />
                    <Badge v-else-if="editableCount" :value="editableCount" severity="info" class="ml-1" />
                </Tab>
            </TabList>
            <TabPanels class="px-0! pb-0!">
                <TabPanel value="props">
                    <div class="flex flex-col gap-4">

                        <div class="flex flex-col gap-2">
                            <label class="font-medium text-sm">{{ divider ? '分割線標題' : '顯示名稱' }} <span class="text-red-500">*</span></label>
                            <InputText v-model="field.FieldLabel" maxlength="100" :disabled="readonly" :invalid="!!errors.FieldLabel" />
                            <small v-if="divider" class="text-muted-color">顯示在表單分割線上，用來區分表單段落</small>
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

                        <Message v-if="divider" severity="secondary" size="small" icon="pi pi-info-circle">分割線只用於表單分段，固定佔滿整列；不收集資料、不能作為條件分歧欄位，也不能設為關卡可編輯欄位。</Message>

                        <template v-if="!divider">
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
                        </template>
                    </div>
                </TabPanel>
                <TabPanel value="nodes">
                    <!-- 關卡設定（WF_tbDefineNodeField）：哪些審核關卡可修改本欄位 -->
                    <div class="flex flex-col gap-2">
                        <div class="text-xs text-muted-color">
                            勾選的審核關卡，簽核人可修改本欄位（隨同意或會辦送出），未勾選者唯讀；「本關必填」表示該關卡同意時本欄位須有值，與「欄位屬性」的「必填」（發起時）各自獨立。發起人於簽核發起／發起人處理關卡可修改全部欄位，不需設定。
                        </div>
                        <div v-if="approveNodes.length === 0" class="text-muted-color text-sm py-1"><i class="pi pi-info-circle mr-1"></i>流程尚無審核關卡</div>
                        <div v-else class="flex flex-col rounded-border border border-surface-200 dark:border-surface-700">
                            <div class="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 px-3 py-2 text-xs font-medium text-muted-color border-b border-surface-200 dark:border-surface-700">
                                <span>審核關卡（{{ editableCount }}／{{ approveNodes.length }} 可編輯）</span>
                                <span>可編輯</span>
                                <span>本關必填</span>
                            </div>
                            <div v-for="n in approveNodes" :key="n.NodeCode" class="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 px-3 py-2 border-b border-surface-200 dark:border-surface-700 last:border-0" :class="{ 'bg-primary-50 dark:bg-primary-400/10': nodeSetting(n) }">
                                <label :for="`wf-fn-${n.NodeCode}`" class="min-w-0 cursor-pointer">
                                    <div class="text-sm truncate">{{ n.NodeName }}</div>
                                    <div class="text-xs text-muted-color"><span class="font-mono">{{ n.NodeCode }}</span><template v-if="n.ApproveMode">・{{ APPROVE_MODES[n.ApproveMode] }}</template></div>
                                </label>
                                <Checkbox :inputId="`wf-fn-${n.NodeCode}`" :modelValue="!!nodeSetting(n)" binary :disabled="readonly" class="justify-self-center" @update:modelValue="(v: boolean) => setNodeFieldEditable(n, field.FieldCode, v)" />
                                <Checkbox v-if="nodeSetting(n)" v-model="nodeSetting(n)!.IsRequired" binary :disabled="readonly" class="justify-self-center" />
                                <span v-else class="justify-self-center text-muted-color">-</span>
                            </div>
                        </div>
                        <Message v-for="([x, y], i) in conflicts" :key="i" severity="warn" size="small" variant="simple">
                            「{{ x.NodeName }}」與「{{ y.NodeName }}」位於平行分支、可能同時待簽，兩邊同意時會互相覆蓋本欄位（以後同意者為準）
                        </Message>
                    </div>
                </TabPanel>
            </TabPanels>
        </Tabs>

        <Button v-if="!readonly" label="刪除此欄位" icon="pi pi-trash" severity="danger" outlined size="small" @click="emit('delete', field.FieldCode)" />
    </div>
</template>

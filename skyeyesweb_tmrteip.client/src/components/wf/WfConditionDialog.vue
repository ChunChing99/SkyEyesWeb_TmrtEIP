<script setup lang="ts">
// 條件分歧規則設定浮窗：以畫面設定 WF_tbDefineNode.ConditionJson（不直接編輯 JSON）。
// rules 依序判斷，第一個成立的規則決定走向，皆不成立走 default；每條規則由多個條件以 AND（全部成立）或 OR（任一成立）組合。
// 開啟時複製目前設定為草稿，按「套用」才寫回 node.ConditionJson；取消或關閉則捨棄。
// 運算子依欄位類型限制（conditionOpsFor），值的輸入元件依欄位類型與運算子切換（選項、數值、日期、文字，in／notIn 為多值）。
import {
    CONDITION_OPS,
    FIELD_TYPES,
    conditionBranches,
    conditionErrors,
    conditionOpsFor,
    conditionRuleText,
    dataFields,
    fieldOptions,
    isOptionField,
    type WfConditionClause,
    type WfConditionRule,
    type WfDefineField,
    type WfDefineGatewayGroup,
    type WfDefineNode,
    type WfNodeCondition
} from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';

const props = defineProps<{
    node: WfDefineNode;
    nodes: WfDefineNode[];
    fields: WfDefineField[];
    gatewayGroups: WfDefineGatewayGroup[];
    readonly: boolean;
}>();

const visible = defineModel<boolean>('visible', { required: true });
const emit = defineEmits<{ apply: [value: WfNodeCondition] }>();

const draft = ref<WfNodeCondition>({ rules: [], default: null });

/** 開啟時複製目前設定；結構不完整（例如舊資料）時補齊必要欄位，讓畫面可以編輯 */
watch(visible, (v) => {
    if (!v) return;
    const src = props.node.ConditionJson;
    const copy = src ? (JSON.parse(JSON.stringify(src)) as Partial<WfNodeCondition>) : {};
    draft.value = {
        rules: (Array.isArray(copy.rules) ? copy.rules : []).map((r) => ({
            name: r.name ?? '',
            to: r.to ?? '',
            logic: r.logic === 'OR' ? 'OR' : 'AND',
            conditions: Array.isArray(r.conditions) ? r.conditions : []
        })),
        default: copy.default ?? null
    };
});

const usableFields = computed(() => dataFields(props.fields).sort((a, b) => a.SortSeq - b.SortSeq));
const fieldOf = (code: string) => usableFields.value.find((f) => f.FieldCode === code);
const fieldOptionsList = computed(() => usableFields.value.map((f) => ({ label: `${f.FieldLabel}（${FIELD_TYPES[f.FieldType]}）`, value: f.FieldCode })));
const branchOptions = computed(() => conditionBranches(props.node, props.nodes, props.gatewayGroups).map((n) => ({ label: `${n.NodeCode}｜${n.NodeName}`, value: n.NodeCode })));
const logicOptions = [
    { label: '全部成立（AND）', value: 'AND' },
    { label: '任一成立（OR）', value: 'OR' }
];

function opOptions(c: WfConditionClause) {
    const f = fieldOf(c.field);
    return (f ? conditionOpsFor(f.FieldType) : []).map((op) => ({ label: CONDITION_OPS[op], value: op }));
}

//#region 值的輸入

type ValueKind = 'none' | 'option' | 'options' | 'number' | 'numbers' | 'date' | 'text' | 'texts';

function valueKind(c: WfConditionClause): ValueKind {
    const f = fieldOf(c.field);
    if (!f || c.op === 'empty' || c.op === 'notEmpty') return 'none';
    const multi = c.op === 'in' || c.op === 'notIn';
    if (isOptionField(f.FieldType)) return multi ? 'options' : 'option';
    if (f.FieldType === 'InputNumber') return multi ? 'numbers' : 'number';
    if (f.FieldType === 'DatePicker') return 'date';
    return multi ? 'texts' : 'text';
}

/** 依目前的欄位與運算子調整值的型別：單值↔陣列互轉，不需要值時移除 */
function coerceValue(c: WfConditionClause) {
    const kind = valueKind(c);
    const v = c.value;
    if (kind === 'none') delete c.value;
    else if (kind === 'options' || kind === 'numbers' || kind === 'texts') c.value = Array.isArray(v) ? v : v === undefined || v === '' ? [] : [v];
    else c.value = Array.isArray(v) ? v[0] : v;
    if (kind === 'number' && typeof c.value === 'string') c.value = Number.isNaN(Number(c.value)) ? undefined : Number(c.value);
}

function onFieldChange(c: WfConditionClause) {
    const ops = opOptions(c).map((o) => o.value);
    if (!ops.includes(c.op)) c.op = ops[0] ?? 'eq';
    delete c.value;
    coerceValue(c);
}

function onOpChange(c: WfConditionClause) {
    coerceValue(c);
}

/** 文字／數值多值以逗號分隔輸入 */
function listText(c: WfConditionClause): string {
    return Array.isArray(c.value) ? c.value.join(', ') : '';
}

function setListText(c: WfConditionClause, s: string | undefined) {
    const parts = (s ?? '')
        .split(/[,，、]/)
        .map((x) => x.trim())
        .filter(Boolean);
    c.value = valueKind(c) === 'numbers' ? parts.map(Number).filter((n) => !Number.isNaN(n)) : parts;
}

/** 日期值以字串保存，格式同表單值：Date＝YYYY-MM-DD、DateTime＝YYYY-MM-DD HH:mm、Time＝HH:mm */
const pad = (n: number) => String(n).padStart(2, '0');

function dateValue(c: WfConditionClause): Date | null {
    const s = typeof c.value === 'string' ? c.value : '';
    if (!s) return null;
    const mode = fieldOf(c.field)?.DateMode ?? 'Date';
    const [date, time] = mode === 'Time' ? ['2000-01-01', s] : s.split(' ');
    const [y, m, d] = (date ?? '').split('-').map(Number);
    const [h = 0, mi = 0] = (time ?? '00:00').split(':').map(Number);
    return y && m && d ? new Date(y, m - 1, d, h, mi) : null;
}

function setDateValue(c: WfConditionClause, v: Date | Date[] | (Date | null)[] | null | undefined) {
    const d = v instanceof Date ? v : null;
    if (!d) return void (c.value = undefined);
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const mode = fieldOf(c.field)?.DateMode ?? 'Date';
    c.value = mode === 'Date' ? date : mode === 'Time' ? time : `${date} ${time}`;
}

function valueMissing(c: WfConditionClause): boolean {
    const kind = valueKind(c);
    if (kind === 'none') return false;
    if (Array.isArray(c.value)) return c.value.length === 0;
    return c.value === undefined || c.value === null || c.value === '';
}

//#endregion

//#region 規則與條件

function newClause(): WfConditionClause {
    const f = usableFields.value[0];
    const c: WfConditionClause = { field: f?.FieldCode ?? '', op: 'eq' };
    if (f) onFieldChange(c);
    return c;
}

function addRule() {
    const used = new Set(draft.value.rules.map((r) => r.to));
    const to = branchOptions.value.find((b) => !used.has(b.value) && b.value !== draft.value.default)?.value ?? branchOptions.value[0]?.value ?? '';
    draft.value.rules.push({ name: '', to, logic: 'AND', conditions: [newClause()] });
}

function moveRule(i: number, d: -1 | 1) {
    const list = draft.value.rules;
    const [r] = list.splice(i, 1);
    list.splice(i + d, 0, r!);
}

function removeRule(i: number) {
    draft.value.rules.splice(i, 1);
}

function addClause(r: WfConditionRule) {
    r.conditions.push(newClause());
}

function removeClause(r: WfConditionRule, j: number) {
    r.conditions.splice(j, 1);
}

//#endregion

/** 寫回前整理：去掉空白名稱、不需要值的條件移除 value */
function normalized(): WfNodeCondition {
    return {
        rules: draft.value.rules.map((r) => {
            const rule: WfConditionRule = { to: r.to, logic: r.logic, conditions: r.conditions.map((c) => ({ ...c })) };
            if (r.name?.trim()) rule.name = r.name.trim();
            rule.conditions.forEach((c) => valueKind(c) === 'none' && delete c.value);
            return rule;
        }),
        default: draft.value.default
    };
}

/** 與發行前檢查相同的規則 */
const issues = computed(() => conditionErrors({ ...props.node, ConditionJson: normalized() }, props.nodes, props.fields, props.gatewayGroups));

function apply() {
    emit('apply', normalized());
    visible.value = false;
}

const autoName = (r: WfConditionRule) => conditionRuleText({ ...r, name: undefined }, props.fields);
</script>

<template>
    <Dialog v-model:visible="visible" :header="`條件分歧規則：${node.NodeCode}｜${node.NodeName}`" modal maximizable :style="{ width: '64rem' }" :breakpoints="{ '1100px': '96vw' }">
        <div class="flex flex-col gap-4">
            <div class="text-sm text-muted-color">規則由上而下依序判斷，第一個成立的規則決定流程走向；所有規則都不成立時，走「其他情況」的分支。</div>
            <Message v-if="branchOptions.length < 2" severity="warn" size="small">條件分歧至少需要兩個下一關分支，請先在流程圖上接好分支關卡。</Message>
            <Message v-if="!usableFields.length" severity="warn" size="small">表單尚無可判斷的欄位，請先在「表單欄位」設計欄位。</Message>

            <!-- 規則清單 -->
            <div v-for="(r, i) in draft.rules" :key="i" class="rounded-border border border-surface-200 dark:border-surface-700 p-3 flex flex-col gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <Tag :value="`規則 ${i + 1}`" severity="info" />
                    <InputText v-model="r.name" :placeholder="autoName(r)" :disabled="readonly" maxlength="50" class="flex-1 min-w-48" size="small" v-tooltip.top="'規則名稱（選填），顯示於流程圖連線；未填時以條件內容顯示'" />
                    <template v-if="!readonly">
                        <Button v-tooltip.top="'上移'" icon="pi pi-arrow-up" text rounded size="small" severity="secondary" :disabled="i === 0" @click="moveRule(i, -1)" />
                        <Button v-tooltip.top="'下移'" icon="pi pi-arrow-down" text rounded size="small" severity="secondary" :disabled="i === draft.rules.length - 1" @click="moveRule(i, 1)" />
                        <Button v-tooltip.top="'刪除規則'" icon="pi pi-trash" text rounded size="small" severity="danger" @click="removeRule(i)" />
                    </template>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-sm">
                    <span>當下列條件</span>
                    <SelectButton v-model="r.logic" :options="logicOptions" optionLabel="label" optionValue="value" :allowEmpty="false" :disabled="readonly" size="small" />
                    <span>時，前往</span>
                    <Select v-model="r.to" :options="branchOptions" optionLabel="label" optionValue="value" placeholder="選擇分支" :disabled="readonly" :invalid="!branchOptions.some((b) => b.value === r.to)" size="small" class="min-w-48" />
                </div>

                <div class="flex flex-col gap-2">
                    <div v-for="(c, j) in r.conditions" :key="j" class="grid grid-cols-12 gap-2 items-start">
                        <Select
                            v-model="c.field"
                            :options="fieldOptionsList"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="欄位"
                            filter
                            :disabled="readonly"
                            :invalid="!fieldOf(c.field)"
                            size="small"
                            class="col-span-12 md:col-span-4"
                            @change="onFieldChange(c)"
                        />
                        <Select v-model="c.op" :options="opOptions(c)" optionLabel="label" optionValue="value" :disabled="readonly || !fieldOf(c.field)" size="small" class="col-span-5 md:col-span-2" @change="onOpChange(c)" />
                        <div class="col-span-6 md:col-span-5">
                            <template v-if="valueKind(c) === 'none'">
                                <span class="text-sm text-muted-color leading-8">（不需輸入值）</span>
                            </template>
                            <Select
                                v-else-if="valueKind(c) === 'option'"
                                v-model="c.value as string"
                                :options="fieldOptions(fieldOf(c.field)!)"
                                optionLabel="label"
                                optionValue="value"
                                placeholder="選擇值"
                                :disabled="readonly"
                                :invalid="valueMissing(c)"
                                size="small"
                                fluid
                            />
                            <MultiSelect
                                v-else-if="valueKind(c) === 'options'"
                                v-model="c.value as string[]"
                                :options="fieldOptions(fieldOf(c.field)!)"
                                optionLabel="label"
                                optionValue="value"
                                placeholder="選擇一或多個值"
                                display="chip"
                                :disabled="readonly"
                                :invalid="valueMissing(c)"
                                size="small"
                                fluid
                            />
                            <InputNumber v-else-if="valueKind(c) === 'number'" v-model="c.value as number" placeholder="數值" :disabled="readonly" :invalid="valueMissing(c)" :maxFractionDigits="4" size="small" fluid />
                            <DatePicker
                                v-else-if="valueKind(c) === 'date'"
                                :modelValue="dateValue(c)"
                                :timeOnly="fieldOf(c.field)?.DateMode === 'Time'"
                                :showTime="fieldOf(c.field)?.DateMode === 'DateTime'"
                                hourFormat="24"
                                dateFormat="yy/mm/dd"
                                placeholder="選擇日期／時間"
                                :disabled="readonly"
                                :invalid="valueMissing(c)"
                                size="small"
                                fluid
                                @update:modelValue="(v) => setDateValue(c, v)"
                            />
                            <InputText
                                v-else-if="valueKind(c) === 'numbers' || valueKind(c) === 'texts'"
                                :modelValue="listText(c)"
                                :placeholder="valueKind(c) === 'numbers' ? '多個數值以逗號分隔，例如 1, 2, 3' : '多個值以逗號分隔'"
                                :disabled="readonly"
                                :invalid="valueMissing(c)"
                                size="small"
                                fluid
                                @change="(e: Event) => setListText(c, (e.target as HTMLInputElement).value)"
                            />
                            <InputText v-else v-model="c.value as string" placeholder="文字" :disabled="readonly" :invalid="valueMissing(c)" size="small" fluid />
                        </div>
                        <div class="col-span-1 flex justify-end">
                            <Button v-if="!readonly" v-tooltip.top="'刪除條件'" icon="pi pi-times" text rounded size="small" severity="secondary" @click="removeClause(r, j)" />
                        </div>
                    </div>
                    <div v-if="!r.conditions.length" class="text-sm text-muted-color">沒有條件：此規則一定成立（之後的規則不會被判斷）</div>
                    <div v-if="!readonly">
                        <Button label="新增條件" icon="pi pi-plus" size="small" text :disabled="!usableFields.length" @click="addClause(r)" />
                    </div>
                </div>
            </div>
            <div v-if="!draft.rules.length" class="text-sm text-muted-color">尚未設定規則；所有申請都會走「其他情況」的分支。</div>
            <div v-if="!readonly">
                <Button label="新增規則" icon="pi pi-plus" size="small" outlined :disabled="!branchOptions.length" @click="addRule" />
            </div>

            <!-- 預設分支 -->
            <div class="flex flex-wrap items-center gap-2 text-sm rounded-border bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 p-3">
                <span class="font-medium">其他情況（以上規則都不成立）前往</span>
                <Select v-model="draft.default" :options="branchOptions" optionLabel="label" optionValue="value" placeholder="選擇分支" :disabled="readonly" :invalid="!draft.default" size="small" class="min-w-48" />
            </div>

            <!-- 判斷順序預覽與檢查 -->
            <div class="rounded-border border border-surface-200 dark:border-surface-700 p-3 text-sm flex flex-col gap-1">
                <div class="font-semibold">判斷順序</div>
                <div v-for="(r, i) in draft.rules" :key="i">
                    {{ i + 1 }}. {{ r.name?.trim() || autoName(r) }} → {{ branchOptions.find((b) => b.value === r.to)?.label ?? '（未指定）' }}
                </div>
                <div>否則 → {{ branchOptions.find((b) => b.value === draft.default)?.label ?? '（未指定）' }}</div>
            </div>
            <div class="flex flex-col gap-1">
                <Message v-for="(msg, i) in issues" :key="i" severity="error" size="small" variant="simple">{{ msg }}</Message>
                <Message v-if="!issues.length" severity="success" size="small" variant="simple">設定檢查通過</Message>
            </div>
        </div>

        <template #footer>
            <template v-if="!readonly">
                <Button label="取消" severity="secondary" text @click="visible = false" />
                <Button label="套用" icon="pi pi-check" @click="apply" />
            </template>
            <Button v-else label="關閉" severity="secondary" text @click="visible = false" />
        </template>
    </Dialog>
</template>

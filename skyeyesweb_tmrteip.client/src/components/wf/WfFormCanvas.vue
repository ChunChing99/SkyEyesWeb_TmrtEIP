<script setup lang="ts">
// 表單設計區（拖曳設計）：依 SortSeq 由左至右、由上而下排列欄位，寬度以 12 分割格線呈現，
// 可切換桌面／平板／手機檢視各斷點寬度（ColSpan、ColSpanMd ?? ColSpan、ColSpanSm ?? 12）。
// 拖曳放置目標：
// - 放在欄位左半／右半：新欄位或被拖曳的欄位插入到該欄位之前／之後（重排 SortSeq）
// - 放在最後的放置區：加到表單最後
// 欄位外觀只是示意（不可輸入），實際填寫效果請切換「預覽」。
import { FIELD_TYPE_ICONS, fieldErrors, fieldOptions, isDivider, isOptionField, parseMultiValue, type WfDefineField, type WfDefineNode } from '@/pages/WF/wfDemoService';
import { computed, ref } from 'vue';
import { endWfFieldDrag, startWfFieldDrag, wfFieldDragging, type WfFieldDragPayload } from './wfFieldDrag';

const props = defineProps<{
    /** 已依 SortSeq 排序的欄位 */
    fields: WfDefineField[];
    selectedCode: string | null;
    /** 流程關卡：標示有審核關卡可編輯（WF_tbDefineNodeField）的欄位 */
    nodes?: WfDefineNode[];
    readonly: boolean;
}>();

/** 各欄位可編輯的關卡名稱 */
const editableBy = computed(() => {
    const map = new Map<string, string[]>();
    for (const n of props.nodes ?? []) for (const e of n.EditableFields) map.set(e.FieldCode, [...(map.get(e.FieldCode) ?? []), `${n.NodeName}${e.IsRequired ? '（必填）' : ''}`]);
    return map;
});

const emit = defineEmits<{
    select: [code: string | null];
    /** index 為插入位置（0 ~ fields.length） */
    drop: [payload: WfFieldDragPayload, index: number];
}>();

type Device = 'lg' | 'md' | 'sm';
const device = ref<Device>('lg');
const deviceOptions = [
    { label: '桌面', value: 'lg', icon: 'pi pi-desktop' },
    { label: '平板', value: 'md', icon: 'pi pi-tablet' },
    { label: '手機', value: 'sm', icon: 'pi pi-mobile' }
];
const deviceWidth: Record<Device, string> = { lg: '100%', md: '48rem', sm: '24rem' };

function span(f: WfDefineField): number {
    if (device.value === 'sm') return f.ColSpanSm ?? 12;
    if (device.value === 'md') return f.ColSpanMd ?? f.ColSpan;
    return f.ColSpan;
}

const invalidCodes = computed(() => new Set(props.fields.filter((f) => Object.keys(fieldErrors(f, props.fields)).length).map((f) => f.FieldCode)));

function mockText(f: WfDefineField): string {
    if (f.DefaultValue) {
        if (!isOptionField(f.FieldType)) return f.DefaultValue;
        const label = (v: string) => fieldOptions(f).find((o) => o.value === v)?.label ?? v;
        return f.FieldType === 'MultiSelect' ? (parseMultiValue(f.DefaultValue)?.map(label).join('、') ?? f.DefaultValue) : label(f.DefaultValue);
    }
    if (f.Placeholder) return f.Placeholder;
    if (isOptionField(f.FieldType)) {
        const hint = f.FieldType === 'MultiSelect' ? '請選擇（可複選）' : '請選擇';
        if (f.OptionTable) return `${hint}（${f.OptionTable}）`;
        return f.OptionItems ? `${hint}（自訂 ${f.OptionItems.length} 項）` : hint;
    }
    if (f.FieldType === 'DatePicker') return f.DateMode === 'Time' ? 'HH:mm' : f.DateMode === 'DateTime' ? 'YYYY/MM/DD HH:mm' : 'YYYY/MM/DD';
    if (f.FieldType === 'InputNumber') return f.MinValue !== null || f.MaxValue !== null ? `${f.MinValue ?? ''} ~ ${f.MaxValue ?? ''}` : '0';
    return '';
}

//#region 拖曳

/** 目前的插入位置與指示線位置（欄位前／後，或最後的放置區） */
const hover = ref<{ index: number; code: string | null; side: 'before' | 'after' | 'end' } | null>(null);

const canDrag = computed(() => !props.readonly);
const isDragging = computed(() => !!wfFieldDragging.value && !props.readonly);

function onFieldDragOver(e: DragEvent, f: WfDefineField, i: number) {
    const p = wfFieldDragging.value;
    if (!p || props.readonly || (p.kind === 'field' && p.code === f.FieldCode)) return;
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientX < rect.left + rect.width / 2;
    hover.value = { index: before ? i : i + 1, code: f.FieldCode, side: before ? 'before' : 'after' };
}

function onEndDragOver(e: DragEvent) {
    if (!isDragging.value) return;
    e.preventDefault();
    hover.value = { index: props.fields.length, code: null, side: 'end' };
}

function onDrop() {
    const p = wfFieldDragging.value;
    const h = hover.value;
    hover.value = null;
    endWfFieldDrag();
    if (p && h) emit('drop', p, h.index);
}

function onDragEnd() {
    hover.value = null;
    endWfFieldDrag();
}

//#endregion
</script>

<template>
    <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs text-muted-color">拖曳欄位左／右半邊插入其前／後；每個欄位值以字串保存，上限 200 字元。</span>
            <SelectButton v-model="device" :options="deviceOptions" optionValue="value" dataKey="value" :allowEmpty="false" size="small">
                <template #option="{ option }">
                    <i :class="option.icon"></i><span class="hidden xl:inline">{{ option.label }}</span>
                </template>
            </SelectButton>
        </div>

        <div class="border border-surface-200 dark:border-surface-700 rounded-border bg-surface-50 dark:bg-surface-950 p-4 min-h-[32rem] overflow-auto" @click.self="emit('select', null)">
            <div class="mx-auto max-w-full transition-all bg-surface-0 dark:bg-surface-900 rounded-border p-4 shadow-sm" :style="{ width: deviceWidth[device] }" @click.self="emit('select', null)">
                <div class="grid grid-cols-12 gap-3" @click.self="emit('select', null)">
                    <div
                        v-for="(f, i) in fields"
                        :key="f.FieldCode"
                        class="relative flex flex-col gap-1.5 p-2 rounded-lg border-2 select-none transition-all"
                        :class="[
                            selectedCode === f.FieldCode ? 'border-primary bg-primary-50 dark:bg-primary-400/10' : 'border-transparent hover:border-surface-300 dark:hover:border-surface-600',
                            canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                            wfFieldDragging?.kind === 'field' && wfFieldDragging.code === f.FieldCode ? 'opacity-40' : ''
                        ]"
                        :style="{ gridColumn: `span ${span(f)} / span ${span(f)}` }"
                        :draggable="canDrag"
                        @dragstart="startWfFieldDrag($event, { kind: 'field', code: f.FieldCode })"
                        @dragend="onDragEnd"
                        @dragover="onFieldDragOver($event, f, i)"
                        @dragleave="hover = null"
                        @drop.prevent="onDrop"
                        @click="emit('select', f.FieldCode)"
                    >
                        <!-- 插入位置指示線 -->
                        <span v-if="hover?.code === f.FieldCode" class="absolute top-0 bottom-0 w-1 rounded bg-primary pointer-events-none" :class="hover.side === 'before' ? '-left-2' : '-right-2'"></span>

                        <!-- 分割線：以 FieldLabel 為標題，獨佔整列 -->
                        <div v-if="isDivider(f)" class="flex items-center gap-2 py-2 pointer-events-none min-w-0">
                            <i class="pi pi-minus text-muted-color text-xs!"></i>
                            <span class="font-semibold text-sm truncate">{{ f.FieldLabel || '（未命名分割線）' }}</span>
                            <span class="flex-1 border-t-2 border-surface-300 dark:border-surface-600"></span>
                            <i v-if="invalidCodes.has(f.FieldCode)" v-tooltip.top="'欄位設定未完成'" class="pi pi-exclamation-triangle text-orange-500 text-xs! pointer-events-auto"></i>
                        </div>
                        <div v-if="!isDivider(f)" class="flex items-center gap-1 text-sm font-medium pointer-events-none min-w-0">
                            <span class="truncate">{{ f.FieldLabel || '（未命名）' }}</span>
                            <span v-if="f.IsRequired" class="text-red-500">*</span>
                            <i v-if="editableBy.has(f.FieldCode)" v-tooltip.top="`可編輯關卡：${editableBy.get(f.FieldCode)!.join('、')}`" class="pi pi-user-edit text-primary text-xs! pointer-events-auto"></i>
                            <i v-if="invalidCodes.has(f.FieldCode)" v-tooltip.top="'欄位設定未完成'" class="pi pi-exclamation-triangle text-orange-500 text-xs! ml-auto pointer-events-auto"></i>
                        </div>
                        <div
                            v-if="!isDivider(f)"
                            class="flex items-start gap-2 px-3 py-2 rounded-border border border-surface-300 dark:border-surface-600 bg-surface-0 dark:bg-surface-950 text-sm pointer-events-none"
                            :class="f.FieldType === 'Textarea' ? 'min-h-20' : ''"
                        >
                            <span class="flex-1 truncate" :class="f.DefaultValue ? '' : 'text-muted-color'">{{ mockText(f) || '&nbsp;' }}</span>
                            <i :class="isOptionField(f.FieldType) ? 'pi pi-chevron-down' : FIELD_TYPE_ICONS[f.FieldType]" class="text-muted-color text-xs! mt-1"></i>
                        </div>
                        <div class="text-xs text-muted-color font-mono truncate pointer-events-none">{{ f.FieldCode }}</div>
                    </div>

                    <!-- 最後的放置區：拖曳中或尚無欄位時顯示 -->
                    <div
                        v-if="isDragging || fields.length === 0"
                        class="col-span-12 flex items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm transition-colors"
                        :class="[
                            fields.length === 0 ? 'h-40' : 'h-14',
                            hover?.side === 'end' ? 'border-primary bg-primary/10 text-primary' : 'border-surface-300 dark:border-surface-600 text-muted-color'
                        ]"
                        @dragover="onEndDragOver"
                        @dragleave="hover = null"
                        @drop.prevent="onDrop"
                    >
                        <i class="pi pi-plus"></i>{{ readonly ? '尚未設計表單欄位' : fields.length === 0 ? '從左側拖曳欄位元件到此開始設計表單' : '放到這裡加到表單最後' }}
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

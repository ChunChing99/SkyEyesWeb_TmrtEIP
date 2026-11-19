<script setup lang="ts">
// 表單欄位元件盤：拖曳元件類型到設計區新增欄位；下方刪除區可放入既有欄位刪除。
import { FIELD_TYPES, FIELD_TYPE_ICONS, type FieldType } from '@/pages/WF/wfDemoService';
import { ref } from 'vue';
import { endWfFieldDrag, startWfFieldDrag, wfFieldDragging } from './wfFieldDrag';

defineProps<{
    readonly: boolean;
}>();

const emit = defineEmits<{
    delete: [code: string];
}>();

const PALETTE = Object.keys(FIELD_TYPES) as FieldType[];

const trashHover = ref(false);

function onTrashDragOver(e: DragEvent) {
    if (wfFieldDragging.value?.kind !== 'field') return;
    e.preventDefault();
    trashHover.value = true;
}

function onTrashDrop() {
    const p = wfFieldDragging.value;
    trashHover.value = false;
    endWfFieldDrag();
    if (p?.kind === 'field') emit('delete', p.code);
}
</script>

<template>
    <div class="flex flex-col gap-2">
        <div class="font-semibold">欄位元件</div>
        <div class="text-muted-color text-xs mb-1">{{ readonly ? '已發行版本不可修改' : '拖曳到設計區新增欄位' }}</div>
        <div
            v-for="t in PALETTE"
            :key="t"
            class="flex items-center gap-2 px-3 py-2 border-2 rounded-lg select-none border-surface-300 dark:border-surface-600 bg-surface-0 dark:bg-surface-900"
            :class="readonly ? 'opacity-50 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary'"
            :draggable="!readonly"
            @dragstart="startWfFieldDrag($event, { kind: 'new', type: t })"
            @dragend="endWfFieldDrag"
        >
            <i :class="FIELD_TYPE_ICONS[t]" class="text-primary"></i>
            <div class="min-w-0">
                <div class="text-sm font-medium text-surface-900 dark:text-surface-0">{{ FIELD_TYPES[t] }}</div>
                <div class="text-xs text-muted-color truncate font-mono">{{ t }}</div>
            </div>
        </div>

        <div
            v-if="!readonly"
            class="mt-3 flex flex-col items-center justify-center gap-1 h-20 rounded-lg border-2 border-dashed text-sm transition-colors"
            :class="trashHover ? 'border-red-500 bg-red-50 dark:bg-red-400/10 text-red-600' : wfFieldDragging?.kind === 'field' ? 'border-red-300 text-red-500' : 'border-surface-300 dark:border-surface-600 text-muted-color'"
            @dragover="onTrashDragOver"
            @dragleave="trashHover = false"
            @drop.prevent="onTrashDrop"
        >
            <i class="pi pi-trash text-lg!"></i>
            <span>拖曳欄位到此刪除</span>
        </div>
    </div>
</template>

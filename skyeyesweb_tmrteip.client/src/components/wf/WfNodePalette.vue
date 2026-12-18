<script setup lang="ts">
// 節點元件盤：拖曳節點類型到流程圖新增關卡；下方刪除區可放入既有關卡刪除。
// 簽核發起（Start）每個流程只有一個，不提供拖曳新增。
import { NODE_TYPES, NODE_TYPE_DESC, type NodeType } from '@/pages/WF/wfDemoService';
import { ref } from 'vue';
import { endWfDrag, startWfDrag, wfDragging } from './wfDrag';

defineProps<{
    readonly: boolean;
}>();

const emit = defineEmits<{
    delete: [code: string];
}>();

const PALETTE: NodeType[] = ['Approve', 'Notify', 'RejectNotify', 'Gateway', 'Condition', 'Initiator', 'End'];

const trashHover = ref(false);

function onTrashDragOver(e: DragEvent) {
    if (wfDragging.value?.kind !== 'node') return;
    e.preventDefault();
    trashHover.value = true;
}

function onTrashDrop() {
    const p = wfDragging.value;
    trashHover.value = false;
    endWfDrag();
    if (p?.kind === 'node') emit('delete', p.code);
}
</script>

<template>
    <div class="flex flex-col gap-2">
        <div class="font-semibold">節點元件</div>
        <div class="text-muted-color text-xs mb-1">{{ readonly ? '已發行版本不可修改' : '拖曳到流程圖上新增關卡' }}</div>
        <div
            v-for="t in PALETTE"
            :key="t"
            class="flex items-center gap-2 px-3 py-2 border-2 rounded-lg select-none"
            :class="[NODE_TYPES[t].boxClass, readonly ? 'opacity-50 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing hover:shadow-md']"
            :draggable="!readonly"
            :title="NODE_TYPE_DESC[t]"
            @dragstart="startWfDrag($event, { kind: 'new', type: t })"
            @dragend="endWfDrag"
        >
            <i :class="[NODE_TYPES[t].icon, NODE_TYPES[t].iconClass]"></i>
            <div class="min-w-0">
                <div class="text-sm font-medium text-surface-900 dark:text-surface-0">{{ NODE_TYPES[t].label }}</div>
                <div class="text-xs text-muted-color truncate">{{ NODE_TYPE_DESC[t] }}</div>
            </div>
        </div>

        <div
            v-if="!readonly"
            class="mt-3 flex flex-col items-center justify-center gap-1 h-20 rounded-lg border-2 border-dashed text-sm transition-colors"
            :class="trashHover ? 'border-red-500 bg-red-50 dark:bg-red-400/10 text-red-600' : wfDragging?.kind === 'node' ? 'border-red-300 text-red-500' : 'border-surface-300 dark:border-surface-600 text-muted-color'"
            @dragover="onTrashDragOver"
            @dragleave="trashHover = false"
            @drop.prevent="onTrashDrop"
        >
            <i class="pi pi-trash text-lg!"></i>
            <span>拖曳關卡到此刪除</span>
        </div>
    </div>
</template>

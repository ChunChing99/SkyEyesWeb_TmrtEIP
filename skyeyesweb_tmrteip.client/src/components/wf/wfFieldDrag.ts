// 表單欄位設計的拖曳狀態（欄位元件盤、設計區、刪除區共用），做法同 wfDrag.ts：
// 使用原生 HTML5 Drag and Drop；實際拖曳內容放在這裡的 ref，dataTransfer 只是為了讓 Firefox 啟動拖曳。
import type { FieldType } from '@/pages/WF/wfDemoService';
import { ref } from 'vue';

export type WfFieldDragPayload =
    /** 從元件盤拖出新欄位 */
    | { kind: 'new'; type: FieldType }
    /** 拖曳既有欄位（調整順序） */
    | { kind: 'field'; code: string };

export const wfFieldDragging = ref<WfFieldDragPayload | null>(null);

export function startWfFieldDrag(e: DragEvent, payload: WfFieldDragPayload) {
    wfFieldDragging.value = payload;
    if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        e.dataTransfer.effectAllowed = payload.kind === 'new' ? 'copy' : 'move';
    }
}

export function endWfFieldDrag() {
    wfFieldDragging.value = null;
}

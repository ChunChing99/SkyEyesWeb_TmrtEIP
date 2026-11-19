// 簽核流程設計的拖曳狀態（元件盤、流程圖、刪除區共用）。
// 使用原生 HTML5 Drag and Drop；實際拖曳內容放在這裡的 ref，dataTransfer 只是為了讓 Firefox 啟動拖曳。
import type { NodeType } from '@/pages/WF/wfDemoService';
import { ref } from 'vue';

export type WfDragPayload =
    /** 從元件盤拖出新節點 */
    | { kind: 'new'; type: NodeType }
    /** 拖曳既有節點（移動位置） */
    | { kind: 'node'; code: string }
    /** 從節點的退回把手拖出，設定 RejectNodeCode */
    | { kind: 'reject'; code: string };

export const wfDragging = ref<WfDragPayload | null>(null);

export function startWfDrag(e: DragEvent, payload: WfDragPayload) {
    wfDragging.value = payload;
    if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        e.dataTransfer.effectAllowed = payload.kind === 'new' ? 'copy' : 'move';
    }
}

export function endWfDrag() {
    wfDragging.value = null;
}

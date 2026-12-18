<script setup lang="ts">
// 流程圖畫布（拖曳設計）：依 WF_tbDefineNode.PrevNodeCode 的父子關係以樹狀版面自動排版
// （資料表不存座標，位置完全由流程關係決定）。
// - 實線：上一關 → 下一關（同一父節點多個子節點即為平行分支）
// - 灰色虛線：由 Gateway 群組明確設定的分支完成端點至合流 Gateway
//   （合流 Gateway 的 PrevNodeCode 指向分流 Gateway，但畫面上排在所有分支下方，不畫分流 → 合流的實線）
// - 紅色虛線：退回路徑（RejectNodeCode）；Gateway 為純邏輯節點，沒有退回關卡也不可作為退回目標
// - 條件分歧（Condition）→ 各分支的連線標示對應規則（ConditionJson 的 rules／default），執行時只走其中一條；
//   條件分歧可作為擇一合流（XOR）群組的分流點，各分支完成端點以虛線接到合流 Gateway（群組框為紫色）
// 拖曳放置目標：
// - 放在節點上：新節點／被拖曳的節點（連同其下游）成為該節點的下一關；已有下一關時即形成平行分支
// - 放在連線中間的「＋」：插入兩關之間（拖曳既有節點時只移動該節點，其下游改接回原上一關）
// - 從審核節點右側的紅色把手拖到另一節點：設定退回關卡
// - 審核放在網關上或網關群組框內：加入該群組成為平行分支（單一網關由父層自動拆成分流＋合流並建立群組）；
//   擇一合流群組的分支由條件規則決定，不接受直接放入
// 唯讀檢視（簽核進度）時可傳入 nodeOverlay，依節點狀態覆寫外觀與說明文字。
import { JOIN_MODES, NODE_TYPES, approverText, conditionRuleText, isDescendantOrSelf, isNotifyType, type WfDefineField, type WfDefineGatewayGroup, type WfDefineNode, type WfNodeOverlay } from '@/pages/WF/wfDemoService';
import { computed, ref } from 'vue';
import { endWfDrag, startWfDrag, wfDragging, type WfDragPayload } from './wfDrag';

const props = defineProps<{
    nodes: WfDefineNode[];
    gatewayGroups: WfDefineGatewayGroup[];
    /** 表單欄位：條件分歧連線標籤顯示欄位名稱 */
    fields?: WfDefineField[];
    selectedCode: string | null;
    showReject: boolean;
    /** 有檢查問題的節點代碼（顯示警示圖示） */
    issueCodes: Set<string>;
    readonly: boolean;
    /** 依 NodeCode 覆寫節點外觀（執行期簽核進度） */
    nodeOverlay?: Record<string, WfNodeOverlay>;
}>();

const emit = defineEmits<{
    select: [code: string | null];
    dropOnNode: [payload: WfDragPayload, target: string];
    dropOnEdge: [payload: WfDragPayload, from: string, to: string];
    /** 審核拖入網關（gatewayCode 為分流、合流或尚未配對的網關） */
    dropIntoGateway: [payload: WfDragPayload, gatewayCode: string];
}>();

const UNIT_W = 190;
const UNIT_H = 116;
const BOX_W = 160;
const BOX_H = 64;
const PAD = 28;

interface Pos {
    x: number;
    y: number;
}

const byCode = computed(() => new Map(props.nodes.map((n) => [n.NodeCode, n])));

/** 分流 Gateway → 合流 Gateway（合流的 PrevNodeCode 指向分流，但畫面上應排在所有分支下方） */
const joinBySplit = computed(() => {
    const map = new Map<string, string>();
    for (const group of props.gatewayGroups) {
        const { SplitNodeCode: split, GatewayNodeCode: join } = group;
        if (split && join && split !== join && byCode.value.get(join)?.PrevNodeCode === split) map.set(split, join);
    }
    return map;
});

const layout = computed(() => {
    const nodes = props.nodes;
    const joins = joinBySplit.value;
    // 分支子節點：不含該分流群組的合流 Gateway（合流另外排在分支下方）
    const children = (code: string) => nodes.filter((n) => n.PrevNodeCode === code && joins.get(code) !== n.NodeCode).sort((a, b) => a.NodeSeq - b.NodeSeq);

    // 子樹寬度與層數（單位數），visiting 防止循環造成無窮遞迴
    const sizeMemo = new Map<string, { w: number; h: number }>();
    const visiting = new Set<string>();
    function size(code: string): { w: number; h: number } {
        if (sizeMemo.has(code)) return sizeMemo.get(code)!;
        if (visiting.has(code)) return { w: 1, h: 1 };
        visiting.add(code);
        const kids = children(code);
        const join = joins.get(code);
        const joinSize = join ? size(join) : { w: 0, h: 0 };
        const s = {
            w: Math.max(1, kids.reduce((sum, c) => sum + size(c.NodeCode).w, 0), joinSize.w),
            h: 1 + Math.max(0, ...kids.map((c) => size(c.NodeCode).h)) + joinSize.h
        };
        visiting.delete(code);
        sizeMemo.set(code, s);
        return s;
    }

    const pos = new Map<string, Pos>();
    function place(code: string, left: number, depth: number) {
        if (pos.has(code)) return;
        const w = size(code).w;
        pos.set(code, { x: PAD + (left + w / 2) * UNIT_W - BOX_W / 2, y: PAD + depth * UNIT_H });
        const kids = children(code);
        let cursor = left + (w - kids.reduce((sum, c) => sum + size(c.NodeCode).w, 0)) / 2;
        for (const c of kids) {
            place(c.NodeCode, cursor, depth + 1);
            cursor += size(c.NodeCode).w;
        }
        // 合流 Gateway 置中排在最深分支的下一層
        const join = joins.get(code);
        if (join) place(join, left + (w - size(join).w) / 2, depth + 1 + Math.max(0, ...kids.map((c) => size(c.NodeCode).h)));
    }

    // 根節點：沒有上一關、或上一關不存在的節點；仍未放置的（循環）最後補在右側
    let left = 0;
    for (const r of nodes.filter((n) => !n.PrevNodeCode || !byCode.value.has(n.PrevNodeCode))) {
        place(r.NodeCode, left, 0);
        left += size(r.NodeCode).w;
    }
    for (const n of nodes) {
        if (!pos.has(n.NodeCode)) {
            place(n.NodeCode, left, 0);
            left += size(n.NodeCode).w;
        }
    }

    const maxX = Math.max(0, ...[...pos.values()].map((p) => p.x));
    const maxY = Math.max(0, ...[...pos.values()].map((p) => p.y));

    return { pos, width: maxX + BOX_W + PAD * 2 + (props.showReject ? 60 : 0), height: maxY + BOX_H + PAD * 2 };
});

/** 上一關 → 下一關：由父節點底部中央連到子節點頂部中央；mid 為「＋」插入點位置 */
const flowEdges = computed(() => {
    const { pos } = layout.value;
    // 分流 → 合流的 PrevNodeCode 只是資料結構上的關係，畫面改以等待端點 → 合流的虛線表示
    return props.nodes
        .filter((n) => n.PrevNodeCode && pos.has(n.PrevNodeCode) && joinBySplit.value.get(n.PrevNodeCode) !== n.NodeCode)
        .map((n) => {
            const a = pos.get(n.PrevNodeCode!)!;
            const b = pos.get(n.NodeCode)!;
            return {
                key: `${n.PrevNodeCode}-${n.NodeCode}`,
                from: n.PrevNodeCode!,
                to: n.NodeCode,
                d: curveDown(a, b),
                notify: n.NodeType === 'Notify',
                label: conditionEdgeLabel(byCode.value.get(n.PrevNodeCode!), n.NodeCode),
                mid: { x: (a.x + b.x + BOX_W) / 2, y: (a.y + BOX_H + b.y) / 2 }
            };
        });
});

/** 條件分歧 → 分支的連線標籤：列出指到此分支的規則（依判斷順序），預設分支標示「其他」 */
function conditionEdgeLabel(parent: WfDefineNode | undefined, child: string): string | null {
    const cond = parent?.NodeType === 'Condition' ? parent.ConditionJson : null;
    if (!cond || !Array.isArray(cond.rules)) return null;
    const parts = cond.rules.filter((r) => r.to === child).map((r) => conditionRuleText(r, props.fields ?? []));
    if (cond.default === child) parts.push('其他');
    return parts.length ? parts.join('｜') : '（未設定條件）';
}

/** 合流等待端點 → 合流 Gateway（WF_tbDefineGatewayGroupNode）；「＋」插入時新節點成為該分支新的完成端點 */
const joinEdges = computed(() => {
    const { pos } = layout.value;
    return props.gatewayGroups.flatMap((group) => {
        const gatewayCode = group.GatewayNodeCode;
        if (!gatewayCode || !pos.has(gatewayCode)) return [];
        return group.WaitNodes.flatMap((waitNode) => {
            if (!pos.has(waitNode.NodeCode)) return [];
            const a = pos.get(waitNode.NodeCode)!;
            const b = pos.get(gatewayCode)!;
            return [{
                key: `${group.GatewayGroupCode}:${waitNode.NodeCode}`,
                from: waitNode.NodeCode,
                to: gatewayCode,
                d: curveDown(a, b),
                mid: { x: (a.x + b.x + BOX_W) / 2, y: (a.y + BOX_H + b.y) / 2 }
            }];
        });
    });
});

const insertEdges = computed(() => [...flowEdges.value, ...joinEdges.value]);

/** 網關群組框：包住分流、各分支與合流；拖曳審核時作為放置目標 */
const groupFrames = computed(() => {
    const { pos } = layout.value;
    const M = 12;
    return props.gatewayGroups.flatMap((group) => {
        const { SplitNodeCode: split, GatewayNodeCode: join } = group;
        if (!split || !join || joinBySplit.value.get(split) !== join) return [];
        const inside = props.nodes
            .filter((n) => n.NodeCode === join || (isDescendantOrSelf(props.nodes, n.NodeCode, split) && !isDescendantOrSelf(props.nodes, n.NodeCode, join)))
            .flatMap((n) => pos.get(n.NodeCode) ?? []);
        if (!inside.length) return [];
        const x1 = Math.min(...inside.map((p) => p.x)) - M;
        const y1 = Math.min(...inside.map((p) => p.y)) - M;
        const x2 = Math.max(...inside.map((p) => p.x)) + BOX_W + M;
        const y2 = Math.max(...inside.map((p) => p.y)) + BOX_H + M;
        return [{ key: `g-${group.GatewayGroupCode}`, groupCode: group.GatewayGroupCode, split, xor: group.JoinMode === 'XOR', style: { left: `${x1}px`, top: `${y1}px`, width: `${x2 - x1}px`, height: `${y2 - y1}px` } }];
    });
});

/** 退回：由節點右側繞回目標節點右側 */
const rejectEdges = computed(() => {
    if (!props.showReject) return [];
    const { pos } = layout.value;
    return props.nodes
        .filter((n) => n.RejectNodeCode && pos.has(n.RejectNodeCode))
        .map((n) => {
            const a = pos.get(n.NodeCode)!;
            const b = pos.get(n.RejectNodeCode!)!;
            const x1 = a.x + BOX_W;
            const y1 = a.y + BOX_H / 2;
            const x2 = b.x + BOX_W;
            const y2 = b.y + BOX_H / 2;
            const bulge = Math.max(x1, x2) + 40 + Math.abs(y1 - y2) * 0.08;
            return { key: `r-${n.NodeCode}`, d: `M ${x1} ${y1} C ${bulge} ${y1}, ${bulge} ${y2}, ${x2 + 4} ${y2}` };
        });
});

function curveDown(a: Pos, b: Pos): string {
    const x1 = a.x + BOX_W / 2;
    const y1 = a.y + BOX_H;
    const x2 = b.x + BOX_W / 2;
    const y2 = b.y - 4;
    const my = (y1 + y2) / 2;
    return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
}

function nodeStyle(code: string) {
    const p = layout.value.pos.get(code)!;
    return { left: `${p.x}px`, top: `${p.y}px`, width: `${BOX_W}px`, height: `${BOX_H}px` };
}

function subText(n: WfDefineNode): string {
    if (n.NodeType === 'Gateway') {
        const group = props.gatewayGroups.find((item) => item.SplitNodeCode === n.NodeCode || item.GatewayNodeCode === n.NodeCode);
        if (group) return `${group.SplitNodeCode === n.NodeCode ? '分流' : JOIN_MODES[group.JoinMode].short} · ${group.GatewayGroupCode}`;
    }
    if (n.NodeType === 'Condition') {
        const xor = props.gatewayGroups.find((g) => g.SplitNodeCode === n.NodeCode);
        return `條件 ${Array.isArray(n.ConditionJson?.rules) ? n.ConditionJson.rules.length : 0} 條＋預設${xor ? ` · ${xor.GatewayGroupCode}` : ''}`;
    }
    if (n.Approvers.length === 0) return NODE_TYPES[n.NodeType].hasApprover ? `尚未設定${isNotifyType(n.NodeType) ? '知會對象' : '簽核人'}` : NODE_TYPES[n.NodeType].label;
    const first = approverText(n.Approvers[0]!);
    const text = n.Approvers.length > 1 ? `${first} 等 ${n.Approvers.length} 筆` : first;
    // 退回知會只在退件時知會
    return n.NodeType === 'RejectNotify' ? `退件時知會：${text}` : text;
}

//#region 拖曳

/** 目前滑鼠所在的有效放置目標（節點代碼或連線 key），用於高亮 */
const hoverTarget = ref<string | null>(null);

const canMove = (n: WfDefineNode) => !props.readonly && n.NodeType !== 'Start' && !props.gatewayGroups.some((group) => group.GatewayNodeCode === n.NodeCode);
const canReject = (n: WfDefineNode) => !props.readonly && NODE_TYPES[n.NodeType].hasApproveMode;

/** 拖曳中的是否為審核（元件盤新節點或既有關卡） */
const isApproveDrag = computed(() => {
    const p = wfDragging.value;
    if (!p || props.readonly) return false;
    if (p.kind === 'new') return p.type === 'Approve';
    return p.kind === 'node' && byCode.value.get(p.code)?.NodeType === 'Approve';
});

/** 審核可否拖入此網關：已是該分流的直接分支時不需再放入；擇一合流群組的分支由條件規則決定，不可直接放入 */
function canEnterGateway(gatewayCode: string): boolean {
    const p = wfDragging.value;
    if (!p || !isApproveDrag.value) return false;
    const group = props.gatewayGroups.find((g) => g.SplitNodeCode === gatewayCode || g.GatewayNodeCode === gatewayCode);
    if (group?.JoinMode === 'XOR') return false;
    if (p.kind !== 'node') return true;
    return byCode.value.get(p.code)!.PrevNodeCode !== (group?.SplitNodeCode ?? gatewayCode);
}

/** 審核放到網關上＝加入群組；擇一合流的合流 Gateway 則視為一般「接在其後」 */
function entersGateway(target: WfDefineNode): boolean {
    if (target.NodeType !== 'Gateway' || !isApproveDrag.value) return false;
    return props.gatewayGroups.find((g) => g.GatewayNodeCode === target.NodeCode)?.JoinMode !== 'XOR';
}

function canDropOnNode(target: WfDefineNode): boolean {
    const p = wfDragging.value;
    if (!p || props.readonly) return false;
    if (entersGateway(target)) return canEnterGateway(target.NodeCode);
    // 簽核發起兼具發起人處理的性質（退件至此由發起人修改重送或取消），因此也可作為退回目標；
    // 退回知會（RejectNotify）作為退回目標時知會其對象後從下一關重走
    if (p.kind === 'reject') return p.code !== target.NodeCode && ['Start', 'Initiator', 'Approve', 'RejectNotify'].includes(target.NodeType);
    // 結案之後不能再接關卡
    if (target.NodeType === 'End') return false;
    if (p.kind === 'new') return true;
    const moving = byCode.value.get(p.code);
    return !!moving && moving.PrevNodeCode !== target.NodeCode && !isDescendantOrSelf(props.nodes, target.NodeCode, p.code);
}

function canDropOnEdge(from: string, to: string): boolean {
    const p = wfDragging.value;
    if (!p || props.readonly || p.kind === 'reject') return false;
    return p.kind === 'new' || (p.code !== from && p.code !== to);
}

const showEdgeZones = computed(() => !!wfDragging.value && wfDragging.value.kind !== 'reject' && !props.readonly);

function onNodeDragOver(e: DragEvent, n: WfDefineNode) {
    if (!canDropOnNode(n)) return;
    e.preventDefault();
    hoverTarget.value = n.NodeCode;
}

function onNodeDrop(n: WfDefineNode) {
    const p = wfDragging.value;
    const ok = canDropOnNode(n);
    const enter = entersGateway(n);
    hoverTarget.value = null;
    endWfDrag();
    if (!p || !ok) return;
    if (enter) emit('dropIntoGateway', p, n.NodeCode);
    else emit('dropOnNode', p, n.NodeCode);
}

function onFrameDragOver(e: DragEvent, frame: { key: string; split: string }) {
    if (!canEnterGateway(frame.split)) return;
    e.preventDefault();
    hoverTarget.value = frame.key;
}

function onFrameDrop(frame: { split: string }) {
    const p = wfDragging.value;
    const ok = canEnterGateway(frame.split);
    hoverTarget.value = null;
    endWfDrag();
    if (p && ok) emit('dropIntoGateway', p, frame.split);
}

function onEdgeDragOver(e: DragEvent, edge: { key: string; from: string; to: string }) {
    if (!canDropOnEdge(edge.from, edge.to)) return;
    e.preventDefault();
    hoverTarget.value = edge.key;
}

function onEdgeDrop(edge: { from: string; to: string }) {
    const p = wfDragging.value;
    hoverTarget.value = null;
    endWfDrag();
    if (p) emit('dropOnEdge', p, edge.from, edge.to);
}

function onDragEnd() {
    hoverTarget.value = null;
    endWfDrag();
}

const dragHint = computed(() => {
    const p = wfDragging.value;
    if (!p) return '';
    if (p.kind === 'reject') return '放到要退回的關卡上（簽核發起、發起人處理或審核）';
    if (isApproveDrag.value) return '放到網關或網關群組框內＝加入群組成為平行審核分支（單一網關自動拆成分流與合流）；放到其他關卡＝接在其後；放到「＋」＝插入兩關之間';
    return p.kind === 'new' ? '放到關卡上＝接在其後（已有下一關則成為平行分支）；放到「＋」＝插入兩關之間' : '放到關卡上＝連同下游移到其後；放到「＋」＝只移動此關卡並插入；放到刪除區＝刪除';
});

//#endregion
</script>

<template>
    <div class="relative border border-surface-200 dark:border-surface-700 rounded-border bg-surface-50 dark:bg-surface-950 overflow-auto min-h-[32rem]" @click.self="emit('select', null)">
        <div v-if="dragHint" class="sticky top-2 left-0 z-10 mx-2 mt-2 px-3 py-2 rounded-border bg-primary text-primary-contrast text-sm shadow pointer-events-none">
            <i class="pi pi-arrows-alt mr-2"></i>{{ dragHint }}
        </div>
        <div class="relative mx-auto" :style="{ width: `${layout.width}px`, height: `${layout.height}px` }" @click.self="emit('select', null)">
            <!-- 網關群組框（拖曳審核時可直接放入） -->
            <div
                v-for="f in groupFrames"
                :key="f.key"
                class="absolute rounded-xl border-2 border-dashed transition-colors"
                :class="
                    hoverTarget === f.key
                        ? 'border-primary bg-primary/10'
                        : isApproveDrag && canEnterGateway(f.split)
                          ? 'border-primary/60 bg-primary/5'
                          : f.xor
                            ? 'border-purple-300 dark:border-purple-700'
                            : 'border-surface-300 dark:border-surface-600'
                "
                :style="f.style"
                @click.self="emit('select', f.split)"
                @dragover="onFrameDragOver($event, f)"
                @dragleave="hoverTarget = null"
                @drop.prevent="onFrameDrop(f)"
            >
                <span class="absolute -top-2.5 right-3 text-xs px-1 bg-surface-50 dark:bg-surface-950 pointer-events-none" :class="isApproveDrag ? 'text-primary' : 'text-muted-color'">
                    {{ f.groupCode }}{{ f.xor ? `｜${JOIN_MODES.XOR.label}` : '' }}{{ isApproveDrag && canEnterGateway(f.split) ? '｜放入審核＝新增平行分支' : '' }}
                </span>
            </div>

            <svg class="absolute inset-0 pointer-events-none" :width="layout.width" :height="layout.height">
                <defs>
                    <marker id="wf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--p-surface-400)" />
                    </marker>
                    <marker id="wf-arrow-reject" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--p-red-400)" />
                    </marker>
                </defs>
                <path v-for="e in flowEdges" :key="e.key" :d="e.d" fill="none" stroke="var(--p-surface-400)" stroke-width="2" :stroke-dasharray="e.notify ? '2 4' : undefined" marker-end="url(#wf-arrow)" />
                <path v-for="e in joinEdges" :key="e.key" :d="e.d" fill="none" stroke="var(--p-surface-400)" stroke-width="1.5" stroke-dasharray="6 4" marker-end="url(#wf-arrow)" />
                <path v-for="e in rejectEdges" :key="e.key" :d="e.d" fill="none" stroke="var(--p-red-400)" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#wf-arrow-reject)" />
            </svg>

            <!-- 條件分歧連線標籤（拖曳時隱藏，避免遮住插入點） -->
            <template v-if="!showEdgeZones">
                <div
                    v-for="e in flowEdges.filter((x) => x.label)"
                    :key="`l-${e.key}`"
                    class="absolute z-[1] -translate-x-1/2 -translate-y-1/2 max-w-40 truncate px-1.5 py-0.5 rounded text-xs border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 pointer-events-none"
                    :style="{ left: `${e.mid.x}px`, top: `${e.mid.y}px` }"
                    :title="e.label!"
                >
                    {{ e.label }}
                </div>
            </template>

            <!-- 連線插入點（拖曳時才顯示） -->
            <template v-if="showEdgeZones">
                <div
                    v-for="e in insertEdges.filter((x) => canDropOnEdge(x.from, x.to))"
                    :key="`z-${e.key}`"
                    class="absolute z-[1] flex items-center justify-center w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-2 border-dashed transition-all"
                    :class="hoverTarget === e.key ? 'border-primary bg-primary text-primary-contrast scale-125' : 'border-primary bg-surface-0 dark:bg-surface-900 text-primary'"
                    :style="{ left: `${e.mid.x}px`, top: `${e.mid.y}px` }"
                    @dragover="onEdgeDragOver($event, e)"
                    @dragleave="hoverTarget = null"
                    @drop.prevent="onEdgeDrop(e)"
                >
                    <i class="pi pi-plus text-xs!"></i>
                </div>
            </template>

            <div
                v-for="n in nodes"
                :key="n.NodeCode"
                class="absolute flex items-center gap-2 px-3 border-2 rounded-lg select-none transition-all hover:shadow-md"
                :class="[
                    nodeOverlay?.[n.NodeCode]?.boxClass ?? NODE_TYPES[n.NodeType].boxClass,
                    canMove(n) ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                    selectedCode === n.NodeCode ? 'ring-2 ring-primary ring-offset-2 dark:ring-offset-surface-950' : '',
                    hoverTarget === n.NodeCode ? 'scale-105 shadow-lg outline-2 outline-dashed outline-offset-4 outline-primary' : '',
                    wfDragging?.kind === 'node' && wfDragging.code === n.NodeCode ? 'opacity-40' : ''
                ]"
                :style="nodeStyle(n.NodeCode)"
                :title="`${n.NodeCode}｜${n.NodeName}（${NODE_TYPES[n.NodeType].label}）`"
                :draggable="canMove(n)"
                @dragstart="startWfDrag($event, { kind: 'node', code: n.NodeCode })"
                @dragend="onDragEnd"
                @dragover="onNodeDragOver($event, n)"
                @dragleave="hoverTarget = null"
                @drop.prevent="onNodeDrop(n)"
                @click="emit('select', n.NodeCode)"
            >
                <i :class="[NODE_TYPES[n.NodeType].icon, nodeOverlay?.[n.NodeCode]?.iconClass ?? NODE_TYPES[n.NodeType].iconClass]" class="text-xl!"></i>
                <div class="min-w-0 flex-1 pointer-events-none">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="shrink-0 text-xs font-mono font-semibold px-1 rounded bg-surface-0/80 dark:bg-surface-900/80 border border-surface-300 dark:border-surface-600 text-surface-700 dark:text-surface-200">{{ n.NodeCode }}</span>
                        <span class="font-medium text-surface-900 dark:text-surface-0 truncate text-sm">{{ n.NodeName }}</span>
                    </div>
                    <div v-if="nodeOverlay?.[n.NodeCode]" class="text-xs truncate text-muted-color">{{ nodeOverlay[n.NodeCode]!.text }}</div>
                    <div v-else class="text-xs truncate" :class="NODE_TYPES[n.NodeType].hasApprover && !n.Approvers.length ? 'text-red-500' : 'text-muted-color'">{{ subText(n) }}</div>
                </div>
                <span
                    v-if="nodeOverlay?.[n.NodeCode]"
                    class="absolute -top-2.5 -right-2.5 w-6 h-6 flex items-center justify-center rounded-full text-white shadow pointer-events-none"
                    :class="nodeOverlay[n.NodeCode]!.badgeClass"
                    :title="nodeOverlay[n.NodeCode]!.badgeTitle"
                >
                    <i :class="nodeOverlay[n.NodeCode]!.badgeIcon" class="text-xs!"></i>
                </span>
                <i v-if="issueCodes.has(n.NodeCode)" class="pi pi-exclamation-triangle text-orange-500 absolute -top-2 -right-2 bg-surface-0 dark:bg-surface-900 rounded-full pointer-events-none"></i>
                <!-- 退回把手：拖到另一個關卡即設定 RejectNodeCode -->
                <span
                    v-if="canReject(n)"
                    v-tooltip.right="'拖曳到要退回的關卡'"
                    class="absolute -right-3 top-1/2 -mt-3 w-6 h-6 flex items-center justify-center rounded-full bg-red-500 text-white cursor-crosshair shadow"
                    draggable="true"
                    @dragstart.stop="startWfDrag($event, { kind: 'reject', code: n.NodeCode })"
                    @dragend.stop="onDragEnd"
                    @click.stop
                >
                    <i class="pi pi-reply text-xs!"></i>
                </span>
            </div>
        </div>
    </div>
</template>

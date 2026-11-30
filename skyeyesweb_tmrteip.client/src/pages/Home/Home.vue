<script setup lang="ts">
// 首頁（DEMO）：版面比照 Sakai Dashboard（src/sakai/views/Dashboard.vue），並提供「自訂首頁」。
// 版面資料依 docs/schemas/database_schema.md「自訂首頁資料表」設計（見 customHomepageDemoService.ts）：
//   版型（SYS_tbCustomHomepageLayout）決定欄數與欄寬，
//   版塊位置（SYS_tbCustomHomepageLayoutBlock）決定每個版塊（SYS_tbCustomHomepageBlock）放在哪一欄、第幾個。
//   所有版型最上方固定有一個寬 12 的頂部滿版區（ColumnIndex = 0），版型只決定其下方的欄位分割。
// 自訂模式：拖曳版塊（HTML5 Drag and Drop）調整欄位與順序、從「可加入的版塊」拖入或移出、切換版型。
// 觸控裝置不支援 HTML5 拖曳，因此每個版塊另提供上移/下移/左右欄/移除按鈕。
// DEMO 僅存於 localStorage，不串接後端。
import HomeAnnouncementWidget from '@/components/home/HomeAnnouncementWidget.vue';
import HomePendingSignWidget from '@/components/home/HomePendingSignWidget.vue';
import HomeQuickLinksWidget from '@/components/home/HomeQuickLinksWidget.vue';
import HomeResourceWidget from '@/components/home/HomeResourceWidget.vue';
import HomeScheduleWidget from '@/components/home/HomeScheduleWidget.vue';
import HomeSignTrendWidget from '@/components/home/HomeSignTrendWidget.vue';
import HomeStatsWidget from '@/components/home/HomeStatsWidget.vue';
import HomeWelcomeWidget from '@/components/home/HomeWelcomeWidget.vue';
import {
    CustomHomepageDemoService,
    DEMO_USER,
    SYSTEM_USER,
    type HomepageBlock,
    type HomepageLayout,
    type HomepageLayoutBlock
} from '@/pages/Home/customHomepageDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { useHomeCustomize } from '@/pages/Home/useHomeCustomize';
import { computed, onMounted, onUnmounted, ref, watch, type Component } from 'vue';

type LayoutTemplate = Omit<HomepageLayout, 'User_No' | 'Enabled' | 'Ord'>;

const toast = useToast();
const confirm = useConfirm();

// BlockCode → Vue 元件。schema 約定為 components/homepage/{BlockCode}.vue 動態載入；
// DEMO 沿用既有的 components/home/ 元件，以對照表代替。
const blockComponents: Record<string, Component> = {
    welcome: HomeWelcomeWidget,
    stats: HomeStatsWidget,
    'workflow-pending': HomePendingSignWidget,
    announcement: HomeAnnouncementWidget,
    'quick-links': HomeQuickLinksWidget,
    schedule: HomeScheduleWidget,
    'sign-trend': HomeSignTrendWidget,
    'resource-request': HomeResourceWidget
};

// 版塊圖示僅供自訂模式顯示用（資料表無此欄位）
const blockIcons: Record<string, string> = {
    welcome: 'pi pi-sun',
    stats: 'pi pi-chart-bar',
    'workflow-pending': 'pi pi-pen-to-square',
    announcement: 'pi pi-megaphone',
    'quick-links': 'pi pi-bolt',
    schedule: 'pi pi-calendar',
    'sign-trend': 'pi pi-chart-line',
    'resource-request': 'pi pi-calendar-plus'
};

// Tailwind 需看到完整 class 字串才會產生樣式，故以對照表列出
const xlColSpan: Record<number, string> = {
    1: 'xl:col-span-1',
    2: 'xl:col-span-2',
    3: 'xl:col-span-3',
    4: 'xl:col-span-4',
    5: 'xl:col-span-5',
    6: 'xl:col-span-6',
    7: 'xl:col-span-7',
    8: 'xl:col-span-8',
    9: 'xl:col-span-9',
    10: 'xl:col-span-10',
    11: 'xl:col-span-11',
    12: 'xl:col-span-12'
};

// ---------- 資料 ----------
const blocks = ref<HomepageBlock[]>([]);
const templates = ref<LayoutTemplate[]>([]);
const source = ref(SYSTEM_USER);

/** 頂部滿版區的 ColumnIndex */
const TOP = 0;

/**
 * 目前套用中的版型與各欄版塊（BlockCode 陣列，依 Ord 排序）。
 * 陣列索引即 ColumnIndex：[0] 為頂部滿版區，[1]～[columnCount] 為下方欄位。
 */
const layout = ref<LayoutTemplate | null>(null);
const columns = ref<string[][]>([]);

// ---------- 自訂模式（編輯中的草稿；取消時直接丟棄） ----------
const editing = ref(false);
const collapsed = ref(false);
const draftLayout = ref<LayoutTemplate | null>(null);
const draftColumns = ref<string[][]>([]);

const viewLayout = computed(() => (editing.value ? draftLayout.value : layout.value));
const viewColumns = computed(() => (editing.value ? draftColumns.value : columns.value));

const blockMap = computed(() => new Map(blocks.value.map((b) => [b.BlockCode, b])));

/** 尚未放到首頁上的版塊 */
const unplacedBlocks = computed(() => {
    const placed = new Set(draftColumns.value.flat());
    return blocks.value.filter((b) => !placed.has(b.BlockCode) && blockComponents[b.BlockCode]);
});

const isDirty = computed(
    () => editing.value && (draftLayout.value?.LayoutCode !== layout.value?.LayoutCode || JSON.stringify(draftColumns.value) !== JSON.stringify(columns.value))
);

function columnWidth(col: number): number {
    return col === TOP ? 12 : (viewLayout.value?.LayoutStructure.columnWidths[col - 1] ?? 12);
}

function columnClass(col: number): string {
    return xlColSpan[columnWidth(col)] ?? 'xl:col-span-12';
}

function isSelectedLayout(t: LayoutTemplate): boolean {
    return t.LayoutCode === draftLayout.value?.LayoutCode;
}

// ---------- 載入 / 儲存 ----------
async function load() {
    const [visibleBlocks, layoutTemplates, homepage] = await Promise.all([
        CustomHomepageDemoService.getBlocks(),
        CustomHomepageDemoService.getLayoutTemplates(),
        CustomHomepageDemoService.getUserHomepage()
    ]);
    blocks.value = visibleBlocks;
    templates.value = layoutTemplates;
    source.value = homepage.source;

    // 目前套用的版型：啟用中且 Ord 最小者
    const active = homepage.layouts.filter((l) => l.Enabled).sort((a, b) => a.Ord - b.Ord)[0] ?? homepage.layouts[0];
    if (!active) return;

    const count = active.LayoutStructure.columnCount;
    const visible = new Set(visibleBlocks.map((b) => b.BlockCode));
    const cols: string[][] = Array.from({ length: count + 1 }, () => []);
    homepage.layoutBlocks
        .filter((lb) => lb.LayoutCode === active.LayoutCode && visible.has(lb.BlockCode))
        .sort((a, b) => a.ColumnIndex - b.ColumnIndex || a.Ord - b.Ord)
        // ColumnIndex 超出欄數（例如資料異常）時放到最後一欄
        .forEach((lb) => cols[Math.min(Math.max(lb.ColumnIndex, TOP), count)]!.push(lb.BlockCode));

    layout.value = { LayoutCode: active.LayoutCode, LayoutName: active.LayoutName, LayoutStructure: active.LayoutStructure };
    columns.value = cols;
}

/** 深拷貝版型。不可用 structuredClone：ref 內的物件是 Vue reactive Proxy，structuredClone 會拋 DataCloneError */
function cloneLayout(value: LayoutTemplate): LayoutTemplate {
    return JSON.parse(JSON.stringify(value)) as LayoutTemplate;
}

function enterEdit() {
    draftLayout.value = layout.value ? cloneLayout(layout.value) : null;
    draftColumns.value = columns.value.map((c) => [...c]);
    collapsed.value = false;
    editing.value = true;
}

function cancelEdit() {
    editing.value = false;
    clearDrag();
}

async function saveEdit() {
    if (!draftLayout.value) return;
    const code = draftLayout.value.LayoutCode;
    // DEMO 僅保存目前選用的這一個版型（Ord = 1 即為套用中）；
    // schema 允許同一使用者保存多個版型，後續可擴充成版型清單管理。
    const layoutRows: HomepageLayout[] = [{ User_No: DEMO_USER, ...draftLayout.value, Enabled: true, Ord: 1 }];
    const blockRows: HomepageLayoutBlock[] = draftColumns.value.flatMap((col, ci) =>
        col.map((BlockCode, i) => ({ User_No: DEMO_USER, LayoutCode: code, BlockCode, ColumnIndex: ci, Ord: i + 1 }))
    );
    await CustomHomepageDemoService.saveUserHomepage(layoutRows, blockRows);
    await load();
    editing.value = false;
    toast.add({ severity: 'success', summary: '已儲存', detail: '首頁版面已更新', life: 2500 });
}

function confirmReset() {
    confirm.require({
        header: '還原預設版面',
        message: '將刪除您的自訂設定，並套用系統預設首頁。確定要還原嗎？',
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: '取消', severity: 'secondary', outlined: true },
        acceptProps: { label: '還原', severity: 'danger' },
        accept: async () => {
            await CustomHomepageDemoService.resetUserHomepage();
            await load();
            editing.value = false;
            toast.add({ severity: 'info', summary: '已還原', detail: '已套用系統預設首頁', life: 2500 });
        }
    });
}

/** 切換版型：頂部滿版區不變；下方欄位保留原本的排列，欄數變少時多出來的欄位版塊依序併入最後一欄 */
function changeLayout(template: LayoutTemplate) {
    if (template.LayoutCode === draftLayout.value?.LayoutCode) return;
    const count = template.LayoutStructure.columnCount;
    const next: string[][] = Array.from({ length: count + 1 }, (_, i) => [...(draftColumns.value[i] ?? [])]);
    draftColumns.value.slice(count + 1).forEach((col) => next[count]!.push(...col));
    draftLayout.value = cloneLayout(template);
    draftColumns.value = next;
}

// ---------- 按鈕操作（觸控 / 鍵盤可用） ----------
function locate(code: string): { col: number; index: number } | null {
    for (let col = 0; col < draftColumns.value.length; col++) {
        const index = draftColumns.value[col]!.indexOf(code);
        if (index >= 0) return { col, index };
    }
    return null;
}

function removeFromColumns(code: string) {
    draftColumns.value.forEach((col) => {
        const i = col.indexOf(code);
        if (i >= 0) col.splice(i, 1);
    });
}

function moveBlock(code: string, col: number, index: number) {
    removeFromColumns(code);
    const target = draftColumns.value[col]!;
    target.splice(Math.min(index, target.length), 0, code);
}

function moveVertical(code: string, delta: -1 | 1) {
    const pos = locate(code);
    if (pos) moveBlock(code, pos.col, Math.max(pos.index + delta, 0));
}

/** 下方欄位之間左右移動（頂部滿版區不參與） */
function moveHorizontal(code: string, delta: -1 | 1) {
    const pos = locate(code);
    if (!pos || pos.col === TOP) return;
    const col = pos.col + delta;
    if (col <= TOP || col >= draftColumns.value.length) return;
    moveBlock(code, col, pos.index);
}

/** 在頂部滿版區與下方欄位之間移動：移到頂部時放最下面；移出頂部時放到第 1 欄最上面 */
function toggleTop(code: string) {
    const pos = locate(code);
    if (!pos) return;
    if (pos.col === TOP) moveBlock(code, 1, 0);
    else moveBlock(code, TOP, Number.MAX_SAFE_INTEGER);
}

function addBlock(code: string) {
    // 加到下方欄位中版塊最少的那一欄底部
    const counts = draftColumns.value.slice(1).map((c) => c.length);
    moveBlock(code, counts.indexOf(Math.min(...counts)) + 1, Number.MAX_SAFE_INTEGER);
}

// ---------- 拖曳 ----------
const draggingCode = ref<string | null>(null);
/** 放置位置：col = -1 代表拖回「可加入的版塊」區（即移除）；index 為排除被拖曳版塊後的插入位置 */
const dropTarget = ref<{ col: number; index: number } | null>(null);

function onDragStart(event: DragEvent, code: string) {
    draggingCode.value = code;
    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', code);
    }
}

function onColumnDragOver(event: DragEvent, col: number) {
    if (!draggingCode.value) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';

    // 依滑鼠 Y 座標與各版塊垂直中線比較，決定插入位置
    const container = event.currentTarget as HTMLElement;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-block-code]')).filter((el) => el.dataset.blockCode !== draggingCode.value);
    let index = items.length;
    for (let i = 0; i < items.length; i++) {
        const rect = items[i]!.getBoundingClientRect();
        if (event.clientY < rect.top + rect.height / 2) {
            index = i;
            break;
        }
    }
    if (dropTarget.value?.col !== col || dropTarget.value.index !== index) {
        dropTarget.value = { col, index };
    }
}

function onTrayDragOver(event: DragEvent) {
    // 只有已在首頁上的版塊才能拖回來移除
    if (!draggingCode.value || !locate(draggingCode.value)) return;
    event.preventDefault();
    dropTarget.value = { col: -1, index: 0 };
}

function onDragLeave(event: DragEvent) {
    const container = event.currentTarget as HTMLElement;
    if (!container.contains(event.relatedTarget as Node | null)) dropTarget.value = null;
}

function onDrop(event: DragEvent) {
    event.preventDefault();
    const code = draggingCode.value;
    const target = dropTarget.value;
    if (code && target) {
        if (target.col === -1) removeFromColumns(code);
        else moveBlock(code, target.col, target.index);
    }
    clearDrag();
}

function clearDrag() {
    draggingCode.value = null;
    dropTarget.value = null;
}

/** 欄位內要顯示「放在這裡」提示的位置（換算成含被拖曳版塊時的陣列索引） */
function placeholderIndex(col: number): number {
    const target = dropTarget.value;
    if (!target || target.col !== col) return -1;
    const list = draftColumns.value[col] ?? [];
    const draggedAt = draggingCode.value ? list.indexOf(draggingCode.value) : -1;
    // 拖曳中的版塊仍留在原位（半透明），插入點若在它之後需 +1
    const index = draggedAt >= 0 && target.index >= draggedAt ? target.index + 1 : target.index;
    // 放回原位不需要提示
    if (draggedAt >= 0 && (index === draggedAt || index === draggedAt + 1)) return -1;
    return index;
}

function showDemo(label: string) {
    toast.add({ severity: 'info', summary: label, detail: 'DEMO 版：此功能尚在開發中', life: 2500 });
}

// 帳號選單（AppTopbar）的「自訂首頁」→ 進入自訂模式；並回報目前狀態讓選單決定是否顯示入口
const homeCustomize = useHomeCustomize();
watch(homeCustomize.enterRequest, () => {
    if (!editing.value) enterEdit();
});
watch(editing, (value) => homeCustomize.setEditing(value));

onMounted(load);
onUnmounted(() => homeCustomize.setEditing(false));
</script>

<template>
    <ConfirmDialog />

    <!-- 自訂模式工具列（入口在 AppTopbar 帳號選單的「自訂首頁」） -->
    <div v-if="editing" class="card mb-8! sticky top-24 z-10 shadow-md flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
                <div class="text-lg font-semibold text-surface-900 dark:text-surface-0 flex items-center gap-2">
                    <i class="pi pi-objects-column text-primary"></i>自訂首頁
                    <Tag v-if="isDirty" value="尚未儲存" severity="warn" />
                </div>
                <div class="text-sm text-muted-color mt-1">拖曳版塊標題列即可調整位置；拖到下方「可加入的版塊」區即可移除。</div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <label class="flex items-center gap-2 text-sm text-muted-color mr-2 cursor-pointer">
                    <ToggleSwitch v-model="collapsed" />收合內容
                </label>
                <Button label="還原預設" icon="pi pi-replay" severity="secondary" text @click="confirmReset" />
                <Button label="取消" severity="secondary" outlined @click="cancelEdit" />
                <Button label="儲存" icon="pi pi-check" :disabled="!isDirty" @click="saveEdit" />
            </div>
        </div>

        <!-- 版型選擇：以小縮圖呈現各欄寬度比例 -->
        <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="版型">
            <button
                v-for="t in templates"
                :key="t.LayoutCode"
                type="button"
                role="radio"
                :aria-checked="isSelectedLayout(t)"
                :title="'頂部滿版區 + ' + t.LayoutStructure.description"
                class="flex items-center gap-2 rounded-border border px-3 py-2 text-sm transition-colors"
                :class="
                    isSelectedLayout(t)
                        ? 'border-primary bg-primary-50 dark:bg-primary-400/10 text-primary'
                        : 'border-surface-200 dark:border-surface-700 text-muted-color hover:border-primary'
                "
                @click="changeLayout(t)"
            >
                <!-- 縮圖：上方細條為頂部滿版區，下方為欄位分割 -->
                <span class="flex flex-col gap-0.5 w-12 h-7">
                    <span class="h-1.5 rounded-sm" :class="isSelectedLayout(t) ? 'bg-primary/60' : 'bg-surface-200 dark:bg-surface-700'"></span>
                    <span class="flex gap-0.5 flex-1">
                        <span
                            v-for="(w, i) in t.LayoutStructure.columnWidths"
                            :key="i"
                            class="rounded-sm"
                            :class="isSelectedLayout(t) ? 'bg-primary' : 'bg-surface-300 dark:bg-surface-600'"
                            :style="{ flex: w }"
                        ></span>
                    </span>
                </span>
                {{ t.LayoutName }}
            </button>
        </div>

        <!-- 可加入的版塊（亦為移除區） -->
        <div
            class="rounded-border border-2 border-dashed p-3 transition-colors"
            :class="dropTarget?.col === -1 ? 'border-red-400 bg-red-50 dark:bg-red-400/10' : 'border-surface-200 dark:border-surface-700'"
            @dragover="onTrayDragOver"
            @dragleave="onDragLeave"
            @drop="onDrop"
        >
            <div class="text-sm font-medium text-muted-color mb-2">
                <template v-if="dropTarget?.col === -1"><i class="pi pi-trash mr-1 text-red-500"></i>放開以從首頁移除</template>
                <template v-else>可加入的版塊（點擊或拖曳到欄位中）</template>
            </div>
            <div class="flex flex-wrap gap-2">
                <!-- 用 div 而非 button：Firefox 無法拖曳 <button> -->
                <div
                    v-for="b in unplacedBlocks"
                    :key="b.BlockCode"
                    role="button"
                    tabindex="0"
                    draggable="true"
                    :title="b.Description ?? ''"
                    class="flex items-center gap-2 rounded-border border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-900 px-3 py-1.5 text-sm cursor-grab hover:border-primary transition-colors"
                    :class="{ 'opacity-40': draggingCode === b.BlockCode }"
                    @dragstart="onDragStart($event, b.BlockCode)"
                    @dragend="clearDrag"
                    @click="addBlock(b.BlockCode)"
                    @keydown.enter.prevent="addBlock(b.BlockCode)"
                    @keydown.space.prevent="addBlock(b.BlockCode)"
                >
                    <i :class="blockIcons[b.BlockCode] ?? 'pi pi-box'" class="text-primary"></i>{{ b.BlockName }}<i class="pi pi-plus text-xs text-muted-color"></i>
                </div>
                <span v-if="unplacedBlocks.length === 0" class="text-sm text-muted-color">所有版塊都已在首頁上</span>
            </div>
        </div>
    </div>

    <!-- 首頁內容 -->
    <div class="grid grid-cols-12 gap-8">
        <!-- [0] 為頂部滿版區；非自訂模式下沒有版塊就不顯示 -->
        <template v-for="(column, col) in viewColumns" :key="col">
            <div
                v-if="editing || col !== TOP || column.length > 0"
                class="col-span-12 min-w-0 flex flex-col gap-8"
                :class="[
                    columnClass(col),
                    editing && 'rounded-xl border-2 border-dashed p-3 gap-4! transition-colors',
                    editing && (col === TOP ? 'min-h-24' : 'min-h-48'),
                    editing && (dropTarget?.col === col ? 'border-primary bg-primary-50/40 dark:bg-primary-400/5' : 'border-surface-300 dark:border-surface-600')
                ]"
                @dragover="editing && onColumnDragOver($event, col)"
                @dragleave="editing && onDragLeave($event)"
                @drop="editing && onDrop($event)"
            >
                <div v-if="editing" class="text-xs text-muted-color px-1">
                    <template v-if="col === TOP"><i class="pi pi-window-maximize mr-1"></i>頂部滿版區 · 寬 12/12（所有版型固定）</template>
                    <template v-else>第 {{ col }} 欄 · 寬 {{ columnWidth(col) }}/12</template>
                </div>

                <template v-for="(code, index) in column" :key="code">
                    <div v-if="editing && placeholderIndex(col) === index" class="drop-placeholder">放在這裡</div>

                    <div
                        :data-block-code="editing ? code : undefined"
                        class="home-block min-w-0"
                        :class="editing && ['rounded-xl ring-1 ring-surface-200 dark:ring-surface-700 bg-surface-50 dark:bg-surface-950', draggingCode === code && 'opacity-40']"
                    >
                        <!-- 自訂模式：標題列（拖曳把手 + 操作按鈕） -->
                        <div
                            v-if="editing"
                            draggable="true"
                            class="flex items-center gap-2 px-3 py-2 cursor-grab active:cursor-grabbing select-none"
                            @dragstart="onDragStart($event, code)"
                            @dragend="clearDrag"
                        >
                            <i class="pi pi-bars text-muted-color"></i>
                            <i :class="blockIcons[code] ?? 'pi pi-box'" class="text-primary"></i>
                            <span class="font-medium text-surface-900 dark:text-surface-0 truncate flex-1">{{ blockMap.get(code)?.BlockName ?? code }}</span>
                            <span class="flex shrink-0">
                                <Button icon="pi pi-arrow-up" text rounded size="small" severity="secondary" aria-label="上移" :disabled="index === 0" @click="moveVertical(code, -1)" />
                                <Button icon="pi pi-arrow-down" text rounded size="small" severity="secondary" aria-label="下移" :disabled="index === column.length - 1" @click="moveVertical(code, 1)" />
                                <template v-if="col !== TOP">
                                    <Button icon="pi pi-arrow-left" text rounded size="small" severity="secondary" aria-label="移到左欄" :disabled="col <= 1" @click="moveHorizontal(code, -1)" />
                                    <Button icon="pi pi-arrow-right" text rounded size="small" severity="secondary" aria-label="移到右欄" :disabled="col === viewColumns.length - 1" @click="moveHorizontal(code, 1)" />
                                </template>
                                <Button
                                    :icon="col === TOP ? 'pi pi-arrow-circle-down' : 'pi pi-arrow-circle-up'"
                                    text
                                    rounded
                                    size="small"
                                    severity="secondary"
                                    :aria-label="col === TOP ? '移到下方欄位' : '移到頂部滿版區'"
                                    :title="col === TOP ? '移到下方欄位' : '移到頂部滿版區'"
                                    @click="toggleTop(code)"
                                />
                                <Button icon="pi pi-eye-slash" text rounded size="small" severity="danger" aria-label="從首頁移除" @click="removeFromColumns(code)" />
                            </span>
                        </div>

                        <div v-if="editing && collapsed" class="px-3 pb-3 text-sm text-muted-color">{{ blockMap.get(code)?.Description }}</div>
                        <!-- 自訂模式下以 inert 停用版塊內的互動，避免誤觸按鈕或圖表攔截拖曳 -->
                        <div v-else :inert="editing" :class="editing && 'px-3 pb-3 pointer-events-none'">
                            <component :is="blockComponents[code]" @demo="showDemo" />
                        </div>
                    </div>
                </template>

                <div v-if="editing && placeholderIndex(col) === column.length" class="drop-placeholder">放在這裡</div>
                <div v-if="editing && column.length === 0 && placeholderIndex(col) < 0" class="flex-1 flex items-center justify-center text-sm text-muted-color py-8">
                    <i class="pi pi-inbox mr-2"></i>將版塊拖曳到此
                </div>
            </div>
        </template>
    </div>

    <div v-if="editing" class="text-xs text-muted-color mt-6">
        DEMO：設定儲存於瀏覽器 localStorage（目前來源：{{ source === SYSTEM_USER ? '系統預設' : '個人自訂' }}）。正式版將寫入 SYS_tbCustomHomepageLayout / SYS_tbCustomHomepageLayoutBlock。
    </div>
</template>

<style scoped>
/* Sakai 的 .card 自帶 margin-bottom，版塊間距改由欄位的 gap 控制 */
.home-block :deep(.card) {
    margin-bottom: 0;
}

.drop-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 4.5rem;
    border: 2px dashed var(--p-primary-color);
    border-radius: var(--content-border-radius);
    background: color-mix(in srgb, var(--p-primary-color) 8%, transparent);
    color: var(--p-primary-color);
    font-size: 0.875rem;
    pointer-events: none;
}
</style>

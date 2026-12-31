<script setup lang="ts">
// 行事曆（DEMO）：依 docs/schemas/database_schema.md「行事曆資料表」建置。
//   CAL_tbCalendar：個人／自訂群組／組織／權限群組／全公司／資源行事曆，依存取規則決定可見與可編輯。
//   CAL_tbCustomGroup／CAL_tbCustomGroupMember：使用者自訂群組（可有多本 CUSTOM 行事曆）與成員（READ／EDIT），
//   由群組擁有者於「管理群組」維護。
//   CAL_tbCalendarUserSetting：側欄的顯示／隱藏、自訂顏色、排序（變更時才 upsert）。
// 事件資料表尚未定案，事件欄位為 DEMO 暫定；資源行事曆事件由資源申請 DEMO 的預約與暫停借用推導（唯讀）。
// DEMO 可切換身分；資料來自 calDemoService.ts，不串接後端，重新整理頁面即還原。
import CalCalendarList from '@/components/cal/CalCalendarList.vue';
import CalCustomDialog from '@/components/cal/CalCustomDialog.vue';
import CalEventDialog from '@/components/cal/CalEventDialog.vue';
import CalTableViewer from '@/components/cal/CalTableViewer.vue';
import { CAL_PERSONAS, CalDemoService, dayText, parseDay, shiftDay, userName, type CalViewEvent } from '@/pages/CAL/calDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const toast = useToast();

//#region DEMO 身分（首次進入自動建立預設個人行事曆）

const persona = computed({
    get: () => CalDemoService.currentUser,
    set: (v: string) => (CalDemoService.currentUser = v)
});
const personaOptions = CAL_PERSONAS.map((p) => ({ ...p, label: `${userName(p.User_No)}－${p.role}` }));

watch(
    persona,
    (user) => {
        const created = CalDemoService.ensureDefaultCalendar(user);
        if (created) toast.add({ severity: 'info', summary: '已建立預設個人行事曆', detail: `${userName(user)} 首次進入行事曆，系統自動建立「${created.Name}」（IsDefault = true）`, life: 5000 });
    },
    { immediate: true }
);

//#endregion

//#region 檢視與導覽（月／週／日／清單皆以 selectedDay 為基準）

type ViewMode = 'month' | 'week' | 'day' | 'list';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const VIEW_OPTIONS: { label: string; value: ViewMode }[] = [
    { label: '月', value: 'month' },
    { label: '週', value: 'week' },
    { label: '日', value: 'day' },
    { label: '清單', value: 'list' }
];
const today = dayText();
const selectedDay = ref(today);
const month = computed(() => selectedDay.value.slice(0, 7)); // yyyy-MM
const view = ref<ViewMode>('month');

function startOfWeek(day: string): string {
    return shiftDay(day, -parseDay(day).getDay());
}

/** 月曆格：當月 1 日所在週的週日起 6 週 */
const gridDays = computed(() => {
    const start = startOfWeek(`${month.value}-01`);
    return Array.from({ length: 42 }, (_, i) => shiftDay(start, i));
});

/** 週／日檢視的日期欄 */
const columnDays = computed(() => {
    if (view.value === 'day') return [selectedDay.value];
    const start = startOfWeek(selectedDay.value);
    return Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
});

const title = computed(() => {
    const ymd = (d: string) => `${d.slice(0, 4)} 年 ${Number(d.slice(5, 7))} 月 ${Number(d.slice(8, 10))} 日`;
    if (view.value === 'day') return `${ymd(selectedDay.value)}（${WEEKDAYS[parseDay(selectedDay.value).getDay()]}）`;
    if (view.value === 'week') {
        const s = columnDays.value[0]!;
        const e = columnDays.value[6]!;
        return s.slice(0, 7) === e.slice(0, 7) ? `${ymd(s)} – ${Number(e.slice(8, 10))} 日` : `${ymd(s)} – ${e.slice(0, 4) === s.slice(0, 4) ? '' : `${e.slice(0, 4)} 年 `}${Number(e.slice(5, 7))} 月 ${Number(e.slice(8, 10))} 日`;
    }
    return `${month.value.slice(0, 4)} 年 ${Number(month.value.slice(5, 7))} 月`;
});

const events = computed(() => {
    const days = view.value === 'week' || view.value === 'day' ? columnDays.value : gridDays.value;
    return CalDemoService.getEvents(days[0]!, days[days.length - 1]!);
});

function eventsOn(day: string): CalViewEvent[] {
    return events.value.filter((e) => e.start.slice(0, 10) <= day && e.end.slice(0, 10) >= day);
}

/** 上一個／下一個：依檢視移動一個月、一週或一天 */
function shift(n: number) {
    if (view.value === 'week') selectedDay.value = shiftDay(selectedDay.value, 7 * n);
    else if (view.value === 'day') selectedDay.value = shiftDay(selectedDay.value, n);
    else {
        const d = parseDay(`${month.value}-01`);
        d.setMonth(d.getMonth() + n);
        const m = d.format('yyyy-MM');
        selectedDay.value = today.slice(0, 7) === m ? today : `${m}-01`;
    }
}

const PREV_NEXT_LABEL: Record<ViewMode, string> = { month: '個月', week: '週', day: '天', list: '個月' };

function goToday() {
    selectedDay.value = today;
}

/** 點選月曆日期：以置中浮窗顯示當日行程 */
const dayVisible = ref(false);

function selectDay(day: string) {
    selectedDay.value = day;
    dayVisible.value = true;
}

/** 週檢視點選日期標題：切換到日檢視 */
function openDayView(day: string) {
    selectedDay.value = day;
    view.value = 'day';
}

//#endregion

//#region 週／日時間軸

const HOUR_HEIGHT = 48; // px／小時
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const timeGrid = ref<HTMLElement | null>(null);

function minutesOf(t: string): number {
    return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16));
}

interface TimedSeg {
    e: CalViewEvent;
    startMin: number;
    endMin: number;
    col: number;
    cols: number;
}

/** 當日計時行程（跨日者裁切到當日），重疊者並排：同一重疊群組內依序找第一個空欄 */
function timedSegments(day: string): TimedSeg[] {
    const segs: TimedSeg[] = eventsOn(day)
        // 前一天開始、剛好於當日 00:00 結束者不屬於當日
        .filter((e) => !e.allDay && !(e.start.slice(0, 10) < day && e.end === `${day} 00:00`))
        .map((e) => {
            const s = e.start.slice(0, 10) < day ? 0 : minutesOf(e.start);
            const t = e.end.slice(0, 10) > day ? 24 * 60 : minutesOf(e.end);
            return { e, startMin: s, endMin: Math.max(t, s + 20), col: 0, cols: 1 };
        })
        .filter((x) => x.startMin < 24 * 60)
        .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
    let cluster: TimedSeg[] = [];
    let clusterEnd = -1;
    const colEnds: number[] = [];
    const flush = () => {
        const n = Math.max(1, ...cluster.map((s) => s.col + 1));
        cluster.forEach((s) => (s.cols = n));
        cluster = [];
        clusterEnd = -1;
        colEnds.length = 0;
    };
    for (const s of segs) {
        if (cluster.length && s.startMin >= clusterEnd) flush();
        let c = colEnds.findIndex((end) => end <= s.startMin);
        if (c < 0) {
            c = colEnds.length;
            colEnds.push(s.endMin);
        } else colEnds[c] = s.endMin;
        s.col = c;
        cluster.push(s);
        clusterEnd = Math.max(clusterEnd, s.endMin);
    }
    flush();
    return segs;
}

function segStyle(s: TimedSeg): Record<string, string> {
    return {
        top: `${(s.startMin / 60) * HOUR_HEIGHT}px`,
        height: `${Math.max(((s.endMin - s.startMin) / 60) * HOUR_HEIGHT - 2, 18)}px`,
        left: `calc(${(s.col / s.cols) * 100}% + 2px)`,
        width: `calc(${100 / s.cols}% - 4px)`,
        ...blockStyle(s.e)
    };
}

function segTime(s: TimedSeg): string {
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    return `${fmt(s.startMin)}～${fmt(Math.min(s.endMin, 24 * 60))}`;
}

function allDayEvents(day: string): CalViewEvent[] {
    return eventsOn(day).filter((e) => e.allDay);
}

/** 點選時間軸空白處：以該小時新增行程 */
function clickSlot(day: string, ev: MouseEvent) {
    if (!canCreate.value) return;
    const hour = Math.min(23, Math.max(0, Math.floor(ev.offsetY / HOUR_HEIGHT)));
    newEvent(day, hour);
}

// 目前時間指示線
const nowMinutes = ref(new Date().getHours() * 60 + new Date().getMinutes());
const timer = setInterval(() => (nowMinutes.value = new Date().getHours() * 60 + new Date().getMinutes()), 60_000);
onBeforeUnmount(() => clearInterval(timer));

// 時間軸高度：延伸到視窗下緣（扣除卡片下方留白），不足時至少 24rem
const gridHeight = ref(0);

function fitGridHeight() {
    const el = timeGrid.value;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const card = el.closest('.card');
    const padBottom = card ? parseFloat(getComputedStyle(card).paddingBottom) || 0 : 0;
    gridHeight.value = Math.max(384, Math.floor(window.innerHeight - top - padBottom - 16));
}

window.addEventListener('resize', fitGridHeight);
onBeforeUnmount(() => window.removeEventListener('resize', fitGridHeight));

// 切換到週／日檢視時，調整高度並捲動到 07:00
async function enterTimeGrid() {
    if (view.value !== 'week' && view.value !== 'day') return;
    await nextTick();
    fitGridHeight();
    if (timeGrid.value) timeGrid.value.scrollTop = 7 * HOUR_HEIGHT;
}

watch(view, enterTimeGrid);
onMounted(enterTimeGrid);

//#endregion

//#region 月／清單與共用顯示

const MAX_CHIPS = 3;

/** 跨日或全天以色塊顯示；單日計時事件以圓點＋時間顯示 */
function isBlock(e: CalViewEvent): boolean {
    return e.allDay || e.start.slice(0, 10) !== e.end.slice(0, 10);
}

function chipTime(e: CalViewEvent, day: string): string {
    if (e.allDay) return '';
    if (e.start.slice(0, 10) === day) return e.start.slice(11);
    return '';
}

function chipStyle(e: CalViewEvent): Record<string, string> {
    if (e.source === 'RES_REVIEWING') return { border: `1px dashed ${e.color}`, color: e.color, backgroundColor: 'transparent' };
    if (e.source === 'RES_UNAVAILABLE') return { backgroundImage: 'repeating-linear-gradient(45deg, #94A3B833 0 6px, transparent 6px 12px)', color: 'var(--p-text-muted-color)' };
    return isBlock(e) ? { backgroundColor: e.color, color: '#fff' } : {};
}

/** 週／日時間軸與全天列：一律以色塊顯示 */
function blockStyle(e: CalViewEvent): Record<string, string> {
    if (e.source === 'RES_REVIEWING') return { border: `1px dashed ${e.color}`, color: e.color, backgroundColor: 'var(--p-content-background)' };
    if (e.source === 'RES_UNAVAILABLE') return { backgroundImage: 'repeating-linear-gradient(45deg, #94A3B833 0 6px, transparent 6px 12px)', backgroundColor: 'var(--p-content-background)', color: 'var(--p-text-muted-color)', border: '1px solid #94A3B866' };
    return { backgroundColor: e.color, color: '#fff' };
}

// 清單檢視：本月有行程的日期
const listDays = computed(() =>
    gridDays.value
        .filter((d) => d.slice(0, 7) === month.value)
        .map((d) => ({ day: d, events: eventsOn(d) }))
        .filter((x) => x.events.length)
);

const selectedEvents = computed(() => eventsOn(selectedDay.value));

function dayLabel(day: string): string {
    return `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}（${WEEKDAYS[parseDay(day).getDay()]}）`;
}

function timeRange(e: CalViewEvent, day: string): string {
    if (e.allDay) return '全天';
    const s = e.start.slice(0, 10) === day ? e.start.slice(11) : '00:00';
    const t = e.end.slice(0, 10) === day ? e.end.slice(11) : '24:00';
    return `${s}～${t}`;
}

function calendarName(id: number): string {
    return CalDemoService.getCalendar(id)?.Name ?? '';
}

//#endregion

//#region 對話框

const eventDialog = ref({ visible: false, event: null as CalViewEvent | null, day: today, hour: 9 });

function newEvent(day = selectedDay.value, hour = 9) {
    eventDialog.value = { visible: true, event: null, day, hour };
}

function openEvent(e: CalViewEvent) {
    eventDialog.value = { visible: true, event: e, day: e.start.slice(0, 10), hour: 9 };
}

const customDialog = ref({ visible: false, groupId: null as number | null });

function manage(groupId: number | null) {
    customDialog.value = { visible: true, groupId };
}

const tableViewer = ref(false);

const canCreate = computed(() => CalDemoService.writableCalendars().length > 0);

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">行事曆</div>
                <div class="text-muted-color mt-1">個人、自訂群組、組織、權限群組、全公司與資源行事曆；資源行事曆即時反映資源申請的占用時段（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <div class="flex flex-wrap items-end gap-3">
                <Button label="資料表檢視" icon="pi pi-table" severity="secondary" outlined @click="tableViewer = true" />
                <div class="flex flex-col gap-1">
                    <label class="text-xs text-muted-color"><i class="pi pi-user-edit mr-1"></i>DEMO 切換身分</label>
                    <Select v-model="persona" :options="personaOptions" optionLabel="label" optionValue="User_No" class="w-full sm:w-80">
                        <template #option="{ option }">
                            <i :class="option.icon" class="mr-2 text-muted-color"></i>
                            <span>{{ userName(option.User_No) }}</span>
                            <span class="text-muted-color text-sm ml-2">{{ option.role }}</span>
                        </template>
                    </Select>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-6">
            <!-- 側欄 -->
            <aside class="flex flex-col gap-4">
                <Button label="新增行程" icon="pi pi-plus" :disabled="!canCreate" @click="newEvent()" />
                <CalCalendarList :key="persona" @manage="manage" />
                <div class="text-xs text-muted-color border-t border-surface pt-3 flex flex-col gap-1">
                    <div class="font-medium mb-1">資源行事曆圖例</div>
                    <div class="flex items-center gap-2"><span class="w-6 h-3 rounded-sm bg-surface-400"></span>已核准</div>
                    <div class="flex items-center gap-2"><span class="w-6 h-3 rounded-sm border border-dashed border-surface-500"></span>審核中（已鎖定時段）</div>
                    <div class="flex items-center gap-2">
                        <span class="w-6 h-3 rounded-sm" style="background-image: repeating-linear-gradient(45deg, #94a3b866 0 4px, transparent 4px 8px)"></span>暫停借用
                    </div>
                </div>
            </aside>

            <!-- 主畫面 -->
            <section class="min-w-0">
                <div class="flex flex-wrap items-center gap-2 mb-4">
                    <Button icon="pi pi-chevron-left" text rounded :aria-label="`上一${PREV_NEXT_LABEL[view]}`" :title="`上一${PREV_NEXT_LABEL[view]}`" @click="shift(-1)" />
                    <Button icon="pi pi-chevron-right" text rounded :aria-label="`下一${PREV_NEXT_LABEL[view]}`" :title="`下一${PREV_NEXT_LABEL[view]}`" @click="shift(1)" />
                    <Button label="今天" size="small" outlined @click="goToday" />
                    <div class="text-xl font-semibold ml-2 grow">{{ title }}</div>
                    <SelectButton v-model="view" :options="VIEW_OPTIONS" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
                </div>

                <!-- 週／日檢視（時間軸） -->
                <template v-if="view === 'week' || view === 'day'">
                    <div ref="timeGrid" class="border border-surface rounded-border overflow-y-auto" :style="{ height: gridHeight ? `${gridHeight}px` : '38rem' }">
                        <!-- 日期標題與全天列（捲動時固定在上方） -->
                        <div class="sticky top-0 z-20 bg-surface-0 dark:bg-surface-900 border-b border-surface">
                            <div class="grid" :style="{ gridTemplateColumns: `3.5rem repeat(${columnDays.length}, minmax(0, 1fr))` }">
                                <div></div>
                                <button
                                    v-for="d in columnDays"
                                    :key="d"
                                    type="button"
                                    class="border-l border-surface py-2 flex flex-col items-center"
                                    :class="view === 'week' ? 'cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800' : 'cursor-default'"
                                    :title="view === 'week' ? '切換到日檢視' : undefined"
                                    @click="view === 'week' && openDayView(d)"
                                >
                                    <span class="text-xs" :class="[0, 6].includes(parseDay(d).getDay()) ? 'text-red-500' : 'text-muted-color'">週{{ WEEKDAYS[parseDay(d).getDay()] }}</span>
                                    <span class="text-lg w-9 h-9 flex items-center justify-center rounded-full" :class="d === today ? 'bg-primary text-primary-contrast font-semibold' : ''">{{ Number(d.slice(8)) }}</span>
                                </button>
                            </div>
                            <div class="grid border-t border-surface" :style="{ gridTemplateColumns: `3.5rem repeat(${columnDays.length}, minmax(0, 1fr))` }">
                                <div class="text-xs text-muted-color text-right pr-2 py-1">全天</div>
                                <div v-for="d in columnDays" :key="d" class="border-l border-surface p-0.5 flex flex-col gap-0.5 min-h-7">
                                    <button
                                        v-for="e in allDayEvents(d)"
                                        :key="e.key"
                                        type="button"
                                        class="text-xs text-left truncate rounded-sm px-1 py-0.5 cursor-pointer hover:opacity-80"
                                        :style="blockStyle(e)"
                                        :title="`${e.title}（${calendarName(e.Calendar_id)}）`"
                                        @click="openEvent(e)"
                                    >
                                        {{ e.title }}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- 時間軸 -->
                        <div class="grid" :style="{ gridTemplateColumns: `3.5rem repeat(${columnDays.length}, minmax(0, 1fr))` }">
                            <div class="relative" :style="{ height: `${24 * HOUR_HEIGHT}px` }">
                                <span v-for="h in HOURS.slice(1)" :key="h" class="absolute right-2 text-xs text-muted-color -translate-y-1/2" :style="{ top: `${h * HOUR_HEIGHT}px` }">{{ String(h).padStart(2, '0') }}:00</span>
                            </div>
                            <div
                                v-for="d in columnDays"
                                :key="d"
                                class="relative border-l border-surface"
                                :class="{ 'cursor-pointer': canCreate, 'bg-primary-50/40 dark:bg-primary-400/5': d === today }"
                                :style="{ height: `${24 * HOUR_HEIGHT}px`, backgroundImage: `repeating-linear-gradient(to bottom, var(--p-content-border-color) 0 1px, transparent 1px ${HOUR_HEIGHT}px)` }"
                                :title="canCreate ? '點選空白時段新增行程' : undefined"
                                @click.self="clickSlot(d, $event)"
                            >
                                <button
                                    v-for="s in timedSegments(d)"
                                    :key="s.e.key"
                                    type="button"
                                    class="absolute z-10 rounded-sm px-1.5 py-0.5 text-left overflow-hidden cursor-pointer hover:opacity-85 shadow-sm"
                                    :style="segStyle(s)"
                                    :title="`${segTime(s)} ${s.e.title}（${calendarName(s.e.Calendar_id)}）`"
                                    @click="openEvent(s.e)"
                                >
                                    <div class="text-xs font-medium truncate">{{ s.e.title }}</div>
                                    <div class="text-xs opacity-80 truncate">{{ segTime(s) }}</div>
                                    <div v-if="view === 'day' && s.e.location" class="text-xs opacity-80 truncate"><i class="pi pi-map-marker text-xs!"></i> {{ s.e.location }}</div>
                                </button>
                                <!-- 目前時間 -->
                                <div v-if="d === today" class="absolute left-0 right-0 z-10 pointer-events-none" :style="{ top: `${(nowMinutes / 60) * HOUR_HEIGHT}px` }">
                                    <div class="h-0.5 bg-red-500 relative"><span class="absolute -left-1 -top-1 w-2.5 h-2.5 rounded-full bg-red-500"></span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="text-xs text-muted-color mt-2">點選空白時段以該小時新增行程；{{ view === 'week' ? '點選日期標題切換到日檢視；' : '' }}點選行程檢視或編輯。</div>
                </template>

                <!-- 月檢視 -->
                <template v-else-if="view === 'month'">
                    <div class="grid grid-cols-7 border-t border-l border-surface rounded-border overflow-hidden">
                        <div v-for="(w, i) in WEEKDAYS" :key="w" class="border-r border-b border-surface text-center text-sm py-2 bg-surface-50 dark:bg-surface-800" :class="{ 'text-red-500': i === 0 || i === 6 }">{{ w }}</div>
                        <div
                            v-for="d in gridDays"
                            :key="d"
                            class="border-r border-b border-surface min-h-28 p-1 cursor-pointer transition-colors"
                            :class="[d.slice(0, 7) !== month ? 'bg-surface-50 dark:bg-surface-900 text-muted-color' : '', d === selectedDay ? 'bg-primary-50! dark:bg-primary-400/10!' : 'hover:bg-surface-50 dark:hover:bg-surface-800']"
                            @click="selectDay(d)"
                        >
                            <div class="flex justify-between items-center mb-1">
                                <span class="text-sm w-7 h-7 flex items-center justify-center rounded-full" :class="d === today ? 'bg-primary text-primary-contrast font-semibold' : ''">{{ Number(d.slice(8)) }}</span>
                            </div>
                            <div class="flex flex-col gap-0.5">
                                <button
                                    v-for="e in eventsOn(d).slice(0, MAX_CHIPS)"
                                    :key="e.key"
                                    type="button"
                                    class="text-xs text-left truncate rounded-sm px-1 py-0.5 flex items-center gap-1 cursor-pointer hover:opacity-80"
                                    :style="chipStyle(e)"
                                    :title="`${e.title}（${calendarName(e.Calendar_id)}）`"
                                    @click.stop="openEvent(e)"
                                >
                                    <span v-if="!isBlock(e) && e.source === 'EVENT'" class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: e.color }"></span>
                                    <span v-if="chipTime(e, d)" class="shrink-0 opacity-80">{{ chipTime(e, d) }}</span>
                                    <span class="truncate">{{ e.title }}</span>
                                </button>
                                <span v-if="eventsOn(d).length > MAX_CHIPS" class="text-xs text-muted-color px-1">+{{ eventsOn(d).length - MAX_CHIPS }} 更多</span>
                            </div>
                        </div>
                    </div>
                    <div class="text-xs text-muted-color mt-2">點選日期檢視當日行程並可新增行程；點選行程檢視或編輯。</div>
                </template>

                <!-- 清單檢視 -->
                <template v-else>
                    <div v-if="!listDays.length" class="text-muted-color text-center py-10">本月沒有顯示中的行程</div>
                    <div v-for="x in listDays" :key="x.day" class="mb-4">
                        <div class="font-semibold text-sm mb-2 pb-1 border-b border-surface" :class="{ 'text-primary': x.day === today }">{{ dayLabel(x.day) }}<span v-if="x.day === today" class="ml-2 text-xs">今天</span></div>
                        <button
                            v-for="e in x.events"
                            :key="e.key"
                            type="button"
                            class="w-full flex items-center gap-3 px-2 py-2 rounded-border hover:bg-surface-100 dark:hover:bg-surface-800 text-left cursor-pointer"
                            @click="openEvent(e)"
                        >
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: e.color }"></span>
                            <span class="w-24 shrink-0 text-sm text-muted-color">{{ timeRange(e, x.day) }}</span>
                            <span class="grow truncate">{{ e.title }}</span>
                            <span class="text-xs text-muted-color truncate hidden sm:inline">{{ calendarName(e.Calendar_id) }}</span>
                            <i v-if="!e.editable" class="pi pi-lock text-muted-color text-xs" title="唯讀"></i>
                        </button>
                    </div>
                </template>
            </section>
        </div>
    </div>

    <!-- 當日行程（點選日期時開啟；最小高度避免切換日期時視窗忽大忽小） -->
    <Dialog v-model:visible="dayVisible" modal maximizable dismissableMask :header="`${dayLabel(selectedDay)} 行程`" :style="{ width: '40rem' }" :breakpoints="{ '767px': '96vw' }" :contentStyle="{ minHeight: '18rem', maxHeight: '75vh' }">
        <div class="flex flex-col gap-4">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1">
                    <Button icon="pi pi-chevron-left" text rounded size="small" aria-label="前一天" @click="selectDay(shiftDay(selectedDay, -1))" />
                    <Button icon="pi pi-chevron-right" text rounded size="small" aria-label="後一天" @click="selectDay(shiftDay(selectedDay, 1))" />
                    <span class="text-sm text-muted-color">{{ selectedEvents.length }} 項行程</span>
                </div>
                <Button v-if="canCreate" label="在這天新增" icon="pi pi-plus" size="small" @click="newEvent(selectedDay)" />
            </div>
            <div v-if="!selectedEvents.length" class="text-muted-color text-sm py-8 text-center border border-dashed border-surface rounded-border">這天沒有行程</div>
            <div v-else class="flex flex-col gap-2">
                <button
                    v-for="e in selectedEvents"
                    :key="e.key"
                    type="button"
                    class="flex items-start gap-3 p-3 rounded-border border border-surface hover:border-primary transition-colors text-left cursor-pointer"
                    @click="openEvent(e)"
                >
                    <span class="w-1.5 self-stretch rounded-full shrink-0" :style="{ backgroundColor: e.color }"></span>
                    <div class="grow min-w-0">
                        <div class="text-xs text-muted-color">{{ timeRange(e, selectedDay) }}</div>
                        <div class="font-medium truncate">{{ e.title }}</div>
                        <div class="text-xs text-muted-color truncate">
                            {{ calendarName(e.Calendar_id) }}<template v-if="e.location">・<i class="pi pi-map-marker text-xs!"></i> {{ e.location }}</template>
                        </div>
                    </div>
                    <i v-if="!e.editable" class="pi pi-lock text-muted-color text-sm" title="唯讀"></i>
                </button>
            </div>
        </div>
        <template #footer>
            <Button label="關閉" severity="secondary" text @click="dayVisible = false" />
        </template>
    </Dialog>

    <CalEventDialog v-model:visible="eventDialog.visible" :event="eventDialog.event" :day="eventDialog.day" :hour="eventDialog.hour" />
    <CalCustomDialog v-model:visible="customDialog.visible" :groupId="customDialog.groupId" />
    <CalTableViewer v-model:visible="tableViewer" />
    <ConfirmDialog />
</template>

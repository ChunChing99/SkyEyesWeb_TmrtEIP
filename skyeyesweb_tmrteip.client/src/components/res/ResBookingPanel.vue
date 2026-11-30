<script setup lang="ts">
// 資源預約（UsageMode = BOOKING）：依類別與日期列出資源的時段占用，點空白時段即可申請。
// 時段占用 = 審核中＋已核准的預約（RES_ttResourceRequest，EXCLUDE 約束）＋有效的暫停借用（RES_tbResourceUnavailable）。
import {
    BOOKING_TYPES,
    dayText,
    nowText,
    RESOURCE_TYPES,
    ResDemoService,
    ResRuleError,
    TIME_SLOTS,
    userLabel,
    type OccupancySegment,
    type ResourceType,
    type ResResource
} from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ initialType?: ResourceType }>();
const emit = defineEmits<{ (e: 'submitted', id: number): void }>();

const toast = useToast();

const type = ref<ResourceType>(props.initialType && BOOKING_TYPES.includes(props.initialType) ? props.initialType : 'ROOM');
watch(
    () => props.initialType,
    (t) => {
        if (t && BOOKING_TYPES.includes(t)) type.value = t;
    }
);
const typeOptions = BOOKING_TYPES.map((t) => ({ label: RESOURCE_TYPES[t].label, value: t, icon: RESOURCE_TYPES[t].icon }));

const date = ref<Date>(new Date());
const dateText = computed(() => date.value.format('yyyy-MM-dd'));
const isToday = computed(() => dateText.value === dayText(0));

function shiftDate(n: number) {
    date.value = new Date(date.value.getTime()).addDays(n);
}

// 包含停用資源（顯示為停用、不可預約），示範 Enabled 的效果
const resources = computed(() => ResDemoService.getResources(type.value, true));

//#region 時段軸（07:00～21:00）

const AXIS_START = 7 * 60;
const AXIS_END = 21 * 60;
const AXIS_SPAN = AXIS_END - AXIS_START;
const hours = Array.from({ length: 15 }, (_, i) => 7 + i);

/** 時間字串在當日軸上的分鐘數（跨日的區段截斷在當日 00:00／24:00） */
function minutesOn(ts: string): number {
    const d = ts.slice(0, 10);
    if (d < dateText.value) return 0;
    if (d > dateText.value) return 24 * 60;
    return Number(ts.slice(11, 13)) * 60 + Number(ts.slice(14, 16));
}

function pct(min: number): number {
    return ((Math.min(Math.max(min, AXIS_START), AXIS_END) - AXIS_START) / AXIS_SPAN) * 100;
}

function segStyle(s: OccupancySegment) {
    const l = pct(minutesOn(s.start));
    const r = pct(minutesOn(s.end));
    return { left: `${l}%`, width: `${Math.max(r - l, 0)}%` };
}

function segVisible(s: OccupancySegment): boolean {
    return minutesOn(s.end) > AXIS_START && minutesOn(s.start) < AXIS_END;
}

function segLabel(s: OccupancySegment): string {
    const time = `${s.start.slice(0, 10) === dateText.value ? s.start.slice(11) : '00:00'}–${s.end.slice(0, 10) === dateText.value ? s.end.slice(11) : '24:00'}`;
    return s.kind === 'UNAVAILABLE' ? `${time} 暫停借用` : `${time} ${s.kind === 'APPROVED' ? '已核准' : '審核中'}`;
}

/** 今天已過去的部分（不可預約） */
const pastPct = computed(() => {
    if (dateText.value < dayText(0)) return 100;
    if (!isToday.value) return 0;
    const now = new Date();
    return pct(now.getHours() * 60 + now.getMinutes());
});

const occupancy = computed(() => Object.fromEntries(resources.value.map((r) => [r.Id, ResDemoService.dayOccupancy(r.Id, dateText.value).filter(segVisible)])));

/** 點時段軸空白處：以點擊位置（取整至 30 分）為開始時間，預設 1 小時 */
function onTrackClick(event: MouseEvent, res: ResResource) {
    if (!res.Enabled) return;
    const el = event.currentTarget as HTMLElement;
    const ratio = (event.clientX - el.getBoundingClientRect().left) / el.clientWidth;
    const min = Math.floor((AXIS_START + ratio * AXIS_SPAN) / 30) * 30;
    const start = Math.min(min, AXIS_END - 60);
    openApply(res, toTime(start), toTime(start + 60));
}

function toTime(min: number): string {
    return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

//#endregion

//#region 申請對話框

const positions = computed(() => ResDemoService.positionsOf());

const form = ref({
    visible: false,
    submitted: false,
    Resource_id: null as number | null,
    Applicant_Org_id: null as number | null,
    date: new Date(),
    start: '09:00',
    end: '10:00',
    Headcount: null as number | null,
    Purpose: '',
    Remark: ''
});

const formResource = computed(() => ResDemoService.getResource(form.value.Resource_id));
const resourceOptions = computed(() => ResDemoService.getResources(type.value).map((r) => ({ label: `${r.Name}${r.Capacity ? `（${r.Capacity} 人）` : ''}`, value: r.Id })));
const startTime = computed(() => `${form.value.date.format('yyyy-MM-dd')} ${form.value.start}`);
const endTime = computed(() => `${form.value.date.format('yyyy-MM-dd')} ${form.value.end}`);
const reviewer = computed(() => ResDemoService.previewReviewer(form.value.Applicant_Org_id));
const timeError = computed(() => (form.value.end <= form.value.start ? '結束時間須晚於開始時間' : startTime.value < nowText() ? '不可預約已經過去的時段' : ''));
const conflicts = computed(() => (form.value.Resource_id && !timeError.value ? ResDemoService.bookingConflicts(form.value.Resource_id, startTime.value, endTime.value) : []));
const overCapacity = computed(() => !!formResource.value?.Capacity && !!form.value.Headcount && form.value.Headcount > formResource.value.Capacity);

function openApply(res?: ResResource, start?: string, end?: string) {
    const nextSlot = TIME_SLOTS.find((t) => `${dateText.value} ${t}` > nowText()) ?? '09:00';
    const s = start ?? (isToday.value ? nextSlot : '09:00');
    form.value = {
        visible: true,
        submitted: false,
        Resource_id: res?.Id ?? null,
        Applicant_Org_id: positions.value[0]?.Org_id ?? null,
        date: new Date(date.value.getTime()),
        start: s,
        end: end ?? TIME_SLOTS[Math.min(TIME_SLOTS.indexOf(s) + 2, TIME_SLOTS.length - 1)]!,
        Headcount: null,
        Purpose: '',
        Remark: ''
    };
}

function submit() {
    const f = form.value;
    f.submitted = true;
    if (!f.Resource_id || !f.Purpose.trim() || !f.Applicant_Org_id) return;
    try {
        const req = ResDemoService.submitBooking({
            Resource_id: f.Resource_id,
            Applicant_Org_id: f.Applicant_Org_id,
            Purpose: f.Purpose,
            StartTime: startTime.value,
            EndTime: endTime.value,
            Headcount: f.Headcount,
            Remark: f.Remark
        });
        f.visible = false;
        date.value = new Date(f.date.getTime());
        toast.add({ severity: 'success', summary: '已送出預約申請', detail: `#${req.Id} ${req.ResourceName}，已鎖定時段，待 ${userLabel(req.Reviewer_User_No)} 審核`, life: 4000 });
        emit('submitted', req.Id);
    } catch (e) {
        if (e instanceof ResRuleError) toast.add({ severity: 'error', summary: '無法送出', detail: e.message, life: 5000 });
        else throw e;
    }
}

//#endregion
</script>

<template>
    <div class="flex flex-col gap-4">
        <!-- 篩選 -->
        <div class="flex flex-wrap items-center justify-between gap-3">
            <SelectButton v-model="type" :options="typeOptions" optionLabel="label" optionValue="value" :allowEmpty="false">
                <template #option="{ option }"><i :class="option.icon"></i>{{ option.label }}</template>
            </SelectButton>
            <div class="flex items-center gap-2">
                <Button icon="pi pi-chevron-left" text rounded severity="secondary" aria-label="前一天" @click="shiftDate(-1)" />
                <DatePicker v-model="date" dateFormat="yy-mm-dd" showIcon iconDisplay="input" class="w-40" />
                <Button icon="pi pi-chevron-right" text rounded severity="secondary" aria-label="後一天" @click="shiftDate(1)" />
                <Button label="今天" size="small" outlined :disabled="isToday" @click="date = new Date()" />
                <Button label="我要預約" icon="pi pi-plus" @click="openApply()" />
            </div>
        </div>

        <!-- 圖例 -->
        <div class="flex flex-wrap items-center gap-4 text-xs text-muted-color">
            <span class="flex items-center gap-1"><span class="seg-legend seg-REVIEWING"></span>審核中（已鎖定）</span>
            <span class="flex items-center gap-1"><span class="seg-legend seg-APPROVED"></span>已核准</span>
            <span class="flex items-center gap-1"><span class="seg-legend seg-UNAVAILABLE"></span>暫停借用</span>
            <span class="ml-auto">點時段軸空白處即可預約該時段</span>
        </div>

        <!-- 時段軸 -->
        <div class="overflow-x-auto">
            <div class="min-w-[52rem]">
                <div class="grid grid-cols-[14rem_1fr] text-xs text-muted-color">
                    <div></div>
                    <div class="relative h-5">
                        <span v-for="h in hours" :key="h" class="absolute" :class="h === 21 ? '-translate-x-full' : '-translate-x-1/2'" :style="{ left: `${pct(h * 60)}%` }">{{ String(h).padStart(2, '0') }}</span>
                    </div>
                </div>
                <div v-for="res in resources" :key="res.Id" class="grid grid-cols-[14rem_1fr] items-center border-t border-surface-200 dark:border-surface-700 py-2">
                    <div class="pr-3 min-w-0">
                        <div class="font-medium truncate" :class="{ 'text-muted-color line-through': !res.Enabled }">{{ res.Name }}</div>
                        <div class="text-xs text-muted-color truncate">
                            <template v-if="!res.Enabled"><Tag value="停用" severity="secondary" class="text-xs! py-0! mr-1" /></template>
                            {{ res.Location }}<template v-if="res.Capacity"> · {{ res.Capacity }} 人</template>
                        </div>
                    </div>
                    <div
                        class="relative h-10 rounded-border bg-surface-50 dark:bg-surface-800 overflow-hidden"
                        :class="res.Enabled ? 'cursor-pointer hover:ring-1 hover:ring-primary' : 'opacity-50 cursor-not-allowed'"
                        :title="res.Enabled ? '點選空白時段以預約' : '資源已停用，不可預約'"
                        @click="onTrackClick($event, res)"
                    >
                        <span v-for="h in hours" :key="h" class="absolute top-0 bottom-0 border-l border-surface-200 dark:border-surface-700" :style="{ left: `${pct(h * 60)}%` }"></span>
                        <span v-if="pastPct > 0" class="absolute top-0 bottom-0 left-0 past-overlay" :style="{ width: `${pastPct}%` }"></span>
                        <span
                            v-for="(s, i) in occupancy[res.Id]"
                            :key="i"
                            class="seg absolute top-1 bottom-1 rounded-md px-2 text-xs flex items-center overflow-hidden whitespace-nowrap"
                            :class="`seg-${s.kind}`"
                            :style="segStyle(s)"
                            :title="s.title"
                            @click.stop
                        >
                            {{ segLabel(s) }}
                        </span>
                    </div>
                </div>
                <div v-if="resources.length === 0" class="text-center text-muted-color py-8">此類別尚無資源</div>
            </div>
        </div>
    </div>

    <Dialog v-model:visible="form.visible" header="資源預約申請" modal :style="{ width: '36rem' }" :breakpoints="{ '640px': '94vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">{{ RESOURCE_TYPES[type].label }} <span class="text-red-500">*</span></label>
                <Select v-model="form.Resource_id" :options="resourceOptions" optionLabel="label" optionValue="value" placeholder="請選擇資源" :invalid="form.submitted && !form.Resource_id" />
                <small v-if="formResource" class="text-muted-color">{{ formResource.ResourceCode }}<template v-if="formResource.Location"> · {{ formResource.Location }}</template><template v-if="formResource.Description"> · {{ formResource.Description }}</template></small>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">日期 <span class="text-red-500">*</span></label>
                    <DatePicker v-model="form.date" dateFormat="yy-mm-dd" :minDate="new Date(new Date().setHours(0, 0, 0, 0))" showIcon iconDisplay="input" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">開始</label>
                    <Select v-model="form.start" :options="TIME_SLOTS.slice(0, -1)" class="w-28" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">結束</label>
                    <Select v-model="form.end" :options="TIME_SLOTS.slice(1)" class="w-28" :invalid="form.end <= form.start" />
                </div>
            </div>
            <Message v-if="timeError" severity="error" size="small" variant="simple">{{ timeError }}</Message>
            <Message v-else-if="conflicts.length" severity="error" size="small">
                <div class="font-medium mb-1">該時段已被占用，請改選其他時段：</div>
                <div v-for="(c, i) in conflicts" :key="i" class="text-sm"><i :class="c.kind === 'UNAVAILABLE' ? 'pi pi-wrench' : 'pi pi-lock'" class="text-xs! mr-1"></i>{{ c.text }}</div>
            </Message>
            <Message v-else-if="form.Resource_id" severity="success" size="small" variant="simple"><i class="pi pi-check-circle mr-1"></i>此時段可預約；送出後即鎖定，待審核結果</Message>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">申請單位 <span class="text-red-500">*</span></label>
                    <Select v-model="form.Applicant_Org_id" :options="positions" optionLabel="label" optionValue="Org_id" />
                    <small class="text-muted-color">審核主管：<span class="text-color">{{ reviewer ? userLabel(reviewer) : '（找不到主管）' }}</span></small>
                </div>
                <div v-if="formResource?.Capacity" class="flex flex-col gap-2">
                    <label class="font-medium">使用人數</label>
                    <InputNumber v-model="form.Headcount" :min="1" suffix=" 人" :invalid="overCapacity" />
                    <small :class="overCapacity ? 'text-red-500' : 'text-muted-color'">容量 {{ formResource.Capacity }} 人</small>
                </div>
            </div>

            <div class="flex flex-col gap-2">
                <label class="font-medium">申請事由 <span class="text-red-500">*</span></label>
                <InputText v-model="form.Purpose" maxlength="200" placeholder="例如：專案週會、廠商拜訪" :invalid="form.submitted && !form.Purpose.trim()" />
                <Message v-if="form.submitted && !form.Purpose.trim()" severity="error" size="small" variant="simple">請填寫申請事由</Message>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">備註</label>
                <Textarea v-model="form.Remark" rows="2" maxlength="500" autoResize placeholder="選填，例如：需駕駛支援、需視訊設備" />
            </div>
            <div class="text-xs text-muted-color">流程：送出 → 申請單位主管審核 → 總務辦理 → 核准。送出後不可修改，需變更請取消後重新申請。</div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="form.visible = false" />
            <Button label="送出申請" icon="pi pi-send" :disabled="!!timeError || conflicts.length > 0 || overCapacity" @click="submit" />
        </template>
    </Dialog>
</template>

<style scoped>
.seg,
.seg-legend {
    border: 1px solid transparent;
}
.seg-legend {
    display: inline-block;
    width: 1rem;
    height: 0.75rem;
    border-radius: 3px;
}
/* 狀態以底色／框線區分，文字沿用主題文字色，深淺色模式皆可讀 */
.seg {
    color: var(--p-text-color);
}
.seg-REVIEWING {
    background: color-mix(in srgb, #f59e0b 30%, var(--p-content-background));
    border-color: #f59e0b;
}
.seg-APPROVED {
    background: color-mix(in srgb, #22c55e 30%, var(--p-content-background));
    border-color: #22c55e;
}
.seg-UNAVAILABLE {
    background: repeating-linear-gradient(45deg, color-mix(in srgb, #64748b 35%, var(--p-content-background)) 0 6px, color-mix(in srgb, #64748b 15%, var(--p-content-background)) 6px 12px);
    border-color: #94a3b8;
}
.past-overlay {
    background: repeating-linear-gradient(-45deg, transparent 0 5px, color-mix(in srgb, var(--p-text-muted-color) 12%, transparent) 5px 7px);
    pointer-events: none;
}
</style>

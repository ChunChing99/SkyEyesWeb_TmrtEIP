<script setup lang="ts">
// 觸發程序編輯（SYS_tbScheduleTrigger），仿 Windows 工作排程器「新增觸發程序」對話框。
// 欄位依 TriggerType 切換：ONCE 只用 StartBoundary；DAILY 用 RecurEvery；WEEKLY 用 RecurEvery＋DaysOfWeek；
// MONTHLY 用 MonthsOfYear＋DaysOfMonth；STARTUP 於服務啟動時觸發。下方即時預覽接下來的執行時間。
import { ALL_MONTHS, describeTrigger, fmtDateTime, fmtMinutes, parseDateTime, parseDaysOfMonth, previewRuns, TRIGGER_TYPES, validateTrigger, WEEKDAYS, type TriggerDraft, type TriggerType } from '@/pages/SYS/sysScheduleDemoService';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ trigger: TriggerDraft | null; clock: number }>();
const visible = defineModel<boolean>('visible', { required: true });
const emit = defineEmits<{ save: [draft: TriggerDraft] }>();

const typeOptions = (Object.keys(TRIGGER_TYPES) as TriggerType[]).map((k) => ({ value: k, label: TRIGGER_TYPES[k].label, icon: TRIGGER_TYPES[k].icon }));
const intervalOptions = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720].map((m) => ({ value: m, label: fmtMinutes(m) }));
const durationOptions = [{ value: null as number | null, label: '無限期' }, ...[15, 30, 60, 120, 240, 480, 600, 720, 1440].map((m) => ({ value: m as number | null, label: fmtMinutes(m) }))];
const delayOptions = [0, 1, 2, 5, 10, 15, 30, 60, 120, 480, 1440].map((m) => ({ value: m, label: m ? fmtMinutes(m) : '不延遲' }));
const MONTHS = Array.from({ length: 12 }, (_, i) => i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

interface Form {
    TriggerSeq: number | null;
    Enabled: boolean;
    TriggerType: TriggerType;
    Start: Date | null;
    HasEnd: boolean;
    End: Date | null;
    RecurEvery: number;
    DaysOfWeek: number;
    MonthsOfYear: number;
    Days: number[];
    LastDay: boolean;
    Repeat: boolean;
    RepeatIntervalMinutes: number;
    RepeatDurationMinutes: number | null;
    RandomDelayMinutes: number;
}

const form = ref<Form>(blank());
const submitted = ref(false);

function blank(): Form {
    const start = new Date(props.clock);
    start.setHours(start.getHours() + 1, 0, 0, 0);
    return { TriggerSeq: null, Enabled: true, TriggerType: 'DAILY', Start: start, HasEnd: false, End: null, RecurEvery: 1, DaysOfWeek: 2, MonthsOfYear: ALL_MONTHS, Days: [1], LastDay: false, Repeat: false, RepeatIntervalMinutes: 60, RepeatDurationMinutes: null, RandomDelayMinutes: 0 };
}

watch(visible, (v) => {
    if (!v) return;
    submitted.value = false;
    const t = props.trigger;
    if (!t) {
        form.value = blank();
        return;
    }
    const { days, last } = parseDaysOfMonth(t.DaysOfMonth);
    form.value = {
        TriggerSeq: t.TriggerSeq,
        Enabled: t.Enabled === 'Y',
        TriggerType: t.TriggerType,
        Start: parseDateTime(t.StartBoundary),
        HasEnd: !!t.EndBoundary,
        End: parseDateTime(t.EndBoundary),
        RecurEvery: t.RecurEvery,
        DaysOfWeek: t.DaysOfWeek ?? 2,
        MonthsOfYear: t.MonthsOfYear ?? ALL_MONTHS,
        Days: days.length || last ? days : [1],
        LastDay: last,
        Repeat: !!t.RepeatIntervalMinutes,
        RepeatIntervalMinutes: t.RepeatIntervalMinutes ?? 60,
        RepeatDurationMinutes: t.RepeatDurationMinutes,
        RandomDelayMinutes: t.RandomDelayMinutes
    };
});

/** 表單 → 資料表欄位（不適用的欄位由服務層依類型清空） */
const draft = computed<TriggerDraft>(() => {
    const f = form.value;
    const type = f.TriggerType;
    return {
        TriggerSeq: f.TriggerSeq,
        Enabled: f.Enabled ? 'Y' : 'N',
        TriggerType: type,
        StartBoundary: f.Start ? fmtDateTime(f.Start) : '',
        EndBoundary: f.HasEnd && f.End && type !== 'ONCE' ? fmtDateTime(f.End) : null,
        RecurEvery: f.RecurEvery,
        DaysOfWeek: type === 'WEEKLY' ? f.DaysOfWeek : null,
        MonthsOfYear: type === 'MONTHLY' ? f.MonthsOfYear : null,
        DaysOfMonth: type === 'MONTHLY' ? [...[...f.Days].sort((a, b) => a - b).map(String), ...(f.LastDay ? ['L'] : [])].join(',') : null,
        RepeatIntervalMinutes: f.Repeat && type !== 'STARTUP' ? f.RepeatIntervalMinutes : null,
        RepeatDurationMinutes: f.Repeat && type !== 'STARTUP' ? f.RepeatDurationMinutes : null,
        RandomDelayMinutes: f.RandomDelayMinutes
    };
});

const errors = computed(() => validateTrigger(draft.value));
const preview = computed(() => (Object.keys(errors.value).length || form.value.TriggerType === 'STARTUP' ? [] : previewRuns(draft.value, props.clock, 6)));
const summary = computed(() => (draft.value.StartBoundary || form.value.TriggerType === 'STARTUP' ? describeTrigger(draft.value) : ''));

function toggleBit(field: 'DaysOfWeek' | 'MonthsOfYear', bit: number) {
    form.value[field] ^= 1 << bit;
}

function hasBit(mask: number, bit: number): boolean {
    return (mask & (1 << bit)) !== 0;
}

function toggleDay(d: number) {
    const days = form.value.Days;
    form.value.Days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
}

function save() {
    submitted.value = true;
    if (Object.keys(errors.value).length) return;
    emit('save', draft.value);
    visible.value = false;
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="trigger?.TriggerSeq ? `編輯觸發程序 #${trigger.TriggerSeq}` : '新增觸發程序'" modal :style="{ width: '44rem' }" :breakpoints="{ '768px': '96vw' }">
        <div class="flex flex-col gap-5">
            <div class="flex flex-col gap-2">
                <label class="font-medium">開始工作</label>
                <SelectButton v-model="form.TriggerType" :options="typeOptions" optionLabel="label" optionValue="value" :allowEmpty="false">
                    <template #option="{ option }"><i :class="option.icon" class="mr-1"></i>{{ option.label }}</template>
                </SelectButton>
            </div>

            <div v-if="form.TriggerType === 'STARTUP'">
                <Message severity="info" icon="pi pi-info-circle">BackgroundWorker（IHostedService）啟動時直接觸發一次，不計算 NextRunTime。適合啟動時需要先同步的資料，可搭配隨機延遲避免多台主機同時啟動。</Message>
            </div>

            <template v-else>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">{{ form.TriggerType === 'ONCE' ? '執行時間' : '開始時間' }} <span class="text-red-500">*</span></label>
                        <DatePicker v-model="form.Start" showTime hourFormat="24" dateFormat="yy/mm/dd" showIcon :invalid="submitted && !!errors.StartBoundary" />
                        <small class="text-muted-color">{{ form.TriggerType === 'ONCE' ? '只執行這一次' : '首次生效日期，時分即為每次執行的時間點' }}</small>
                    </div>
                    <div v-if="form.TriggerType === 'DAILY' || form.TriggerType === 'WEEKLY'" class="flex flex-col gap-2">
                        <label class="font-medium">間隔</label>
                        <InputGroup>
                            <InputGroupAddon>每</InputGroupAddon>
                            <InputNumber v-model="form.RecurEvery" :min="1" :max="365" showButtons :invalid="submitted && !!errors.RecurEvery" />
                            <InputGroupAddon>{{ form.TriggerType === 'DAILY' ? '天' : '週' }}</InputGroupAddon>
                        </InputGroup>
                    </div>
                </div>

                <div v-if="form.TriggerType === 'WEEKLY'" class="flex flex-col gap-2">
                    <label class="font-medium">星期 <span class="text-red-500">*</span></label>
                    <div class="flex flex-wrap gap-2">
                        <Button v-for="(w, i) in WEEKDAYS" :key="i" :label="`週${w}`" size="small" :outlined="!hasBit(form.DaysOfWeek, i)" @click="toggleBit('DaysOfWeek', i)" />
                    </div>
                    <Message v-if="submitted && errors.DaysOfWeek" severity="error" size="small" variant="simple">{{ errors.DaysOfWeek }}</Message>
                </div>

                <template v-if="form.TriggerType === 'MONTHLY'">
                    <div class="flex flex-col gap-2">
                        <div class="flex items-center gap-3">
                            <label class="font-medium">月份 <span class="text-red-500">*</span></label>
                            <Button label="全選" size="small" text @click="form.MonthsOfYear = ALL_MONTHS" />
                            <Button label="季末" size="small" text @click="form.MonthsOfYear = (1 << 2) | (1 << 5) | (1 << 8) | (1 << 11)" />
                            <Button label="清除" size="small" text severity="secondary" @click="form.MonthsOfYear = 0" />
                        </div>
                        <div class="grid grid-cols-6 gap-2">
                            <Button v-for="m in MONTHS" :key="m" :label="`${m + 1} 月`" size="small" :outlined="!hasBit(form.MonthsOfYear, m)" @click="toggleBit('MonthsOfYear', m)" />
                        </div>
                        <Message v-if="submitted && errors.MonthsOfYear" severity="error" size="small" variant="simple">{{ errors.MonthsOfYear }}</Message>
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">日期 <span class="text-red-500">*</span></label>
                        <div class="grid grid-cols-8 gap-1">
                            <Button v-for="d in DAYS" :key="d" :label="String(d)" size="small" :outlined="!form.Days.includes(d)" @click="toggleDay(d)" />
                            <Button label="最後一天" size="small" class="col-span-2" :outlined="!form.LastDay" @click="form.LastDay = !form.LastDay" />
                        </div>
                        <small class="text-muted-color">當月沒有的日期（如 2 月 30 日）不會執行；月底請用「最後一天」（DaysOfMonth 存為 L）。目前值：<span class="font-mono">{{ draft.DaysOfMonth || '-' }}</span></small>
                        <Message v-if="submitted && errors.DaysOfMonth" severity="error" size="small" variant="simple">{{ errors.DaysOfMonth }}</Message>
                    </div>
                </template>

                <Fieldset legend="進階設定" :toggleable="true">
                    <div class="flex flex-col gap-4">
                        <div class="flex flex-wrap items-center gap-3">
                            <Checkbox v-model="form.Repeat" binary inputId="trg-repeat" />
                            <label for="trg-repeat">重複工作間隔</label>
                            <Select v-model="form.RepeatIntervalMinutes" :options="intervalOptions" optionLabel="label" optionValue="value" :disabled="!form.Repeat" class="w-36" />
                            <span>持續時間</span>
                            <Select v-model="form.RepeatDurationMinutes" :options="durationOptions" optionLabel="label" optionValue="value" :disabled="!form.Repeat" class="w-36" />
                        </div>
                        <Message v-if="submitted && errors.Repeat" severity="error" size="small" variant="simple">{{ errors.Repeat }}</Message>
                        <div class="flex flex-wrap items-center gap-3">
                            <label class="w-40">隨機延遲工作最多</label>
                            <Select v-model="form.RandomDelayMinutes" :options="delayOptions" optionLabel="label" optionValue="value" class="w-36" />
                        </div>
                        <div v-if="form.TriggerType !== 'ONCE'" class="flex flex-wrap items-center gap-3">
                            <Checkbox v-model="form.HasEnd" binary inputId="trg-end" />
                            <label for="trg-end" class="w-[8.5rem]">到期</label>
                            <DatePicker v-model="form.End" showTime hourFormat="24" dateFormat="yy/mm/dd" showIcon :disabled="!form.HasEnd" :minDate="form.Start ?? undefined" :invalid="submitted && !!errors.EndBoundary" />
                        </div>
                        <Message v-if="submitted && errors.EndBoundary" severity="error" size="small" variant="simple">{{ errors.EndBoundary }}</Message>
                    </div>
                </Fieldset>
            </template>

            <div v-if="form.TriggerType === 'STARTUP'" class="flex flex-wrap items-center gap-3">
                <label class="w-40">隨機延遲工作最多</label>
                <Select v-model="form.RandomDelayMinutes" :options="delayOptions" optionLabel="label" optionValue="value" class="w-36" />
            </div>

            <div class="flex items-center gap-3">
                <ToggleSwitch v-model="form.Enabled" inputId="trg-enabled" />
                <label for="trg-enabled">啟用此觸發程序</label>
            </div>

            <div class="rounded-border bg-surface-50 dark:bg-surface-800 p-4 text-sm">
                <div class="font-medium mb-1"><i class="pi pi-info-circle mr-1"></i>{{ summary || '請選擇開始時間' }}</div>
                <template v-if="form.TriggerType !== 'STARTUP' && !Object.keys(errors).length">
                    <div class="text-muted-color mb-1">接下來的執行時間（依模擬時鐘 {{ fmtDateTime(clock) }}）：</div>
                    <div v-if="preview.length" class="flex flex-wrap gap-2">
                        <Tag v-for="p in preview" :key="p" :value="fmtDateTime(p)" severity="secondary" />
                    </div>
                    <div v-else class="text-orange-500">已無下次執行時間（NextRunTime 將為 NULL）</div>
                </template>
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button label="確定" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>
</template>

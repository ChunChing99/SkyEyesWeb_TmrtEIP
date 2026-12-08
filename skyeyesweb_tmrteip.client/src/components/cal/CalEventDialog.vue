<script setup lang="ts">
// 事件新增／編輯／檢視。事件資料表尚未定案，欄位為 DEMO 暫定（CalEventDraft）。
// 新增時預設寫入使用者的預設個人行事曆（CAL_tbCalendar.IsDefault）；只能選擇有編輯權的行事曆。
// 資源行事曆的事件由資源管理模組推導，僅能檢視，並可連到資源申請單。
import { ACCESS_LABELS, CALENDAR_TYPES, CalDemoService, CalRuleError, parseDay, type CalViewEvent } from '@/pages/CAL/calDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

/** hour：新增時的開始小時（週／日檢視點選時段帶入），預設 9 點 */
const props = withDefaults(defineProps<{ event: CalViewEvent | null; day: string; hour?: number }>(), { hour: 9 });
const visible = defineModel<boolean>('visible', { required: true });

const toast = useToast();
const confirm = useConfirm();
const router = useRouter();

const isNew = computed(() => !props.event);
const readonly = computed(() => !!props.event && !props.event.editable);
const calendar = computed(() => CalDemoService.getCalendar(props.event?.Calendar_id ?? null));

const calendarOptions = computed(() =>
    CalDemoService.writableCalendars().map((c) => ({ label: `${c.Name}（${CALENDAR_TYPES[c.CalendarType].label}）`, value: c.Id, color: CalDemoService.colorOf(c) }))
);

function withTime(day: string, h: number, m = 0): Date {
    const d = parseDay(day);
    d.setHours(h, m, 0, 0);
    return d;
}

function fromText(t: string): Date {
    const d = parseDay(t.slice(0, 10));
    d.setHours(Number(t.slice(11, 13)), Number(t.slice(14, 16)), 0, 0);
    return d;
}

const form = ref({ submitted: false, Calendar_id: null as number | null, Title: '', AllDay: false, start: new Date(), end: new Date(), Location: '', Description: '' });

watch(visible, (v) => {
    if (!v) return;
    const e = props.event;
    if (e?.eventId != null) {
        const raw = CalDemoService.getEvent(e.eventId)!;
        form.value = { submitted: false, Calendar_id: raw.Calendar_id, Title: raw.Title, AllDay: raw.AllDay, start: fromText(raw.StartTime), end: fromText(raw.EndTime), Location: raw.Location ?? '', Description: raw.Description ?? '' };
    } else {
        const def = CalDemoService.defaultCalendar();
        const writable = calendarOptions.value;
        const calId = def && writable.some((o) => o.value === def.Id) ? def.Id : (writable[0]?.value ?? null);
        form.value = { submitted: false, Calendar_id: calId, Title: '', AllDay: false, start: withTime(props.day, props.hour), end: props.hour >= 23 ? withTime(props.day, 23, 59) : withTime(props.day, props.hour + 1), Location: '', Description: '' };
    }
});

function save() {
    const f = form.value;
    f.submitted = true;
    if (!f.Calendar_id || !f.Title.trim()) return;
    const StartTime = f.AllDay ? `${f.start.format('yyyy-MM-dd')} 00:00` : f.start.format('yyyy-MM-dd hh:mm');
    const EndTime = f.AllDay ? `${f.end.format('yyyy-MM-dd')} 23:59` : f.end.format('yyyy-MM-dd hh:mm');
    try {
        CalDemoService.saveEvent(props.event?.eventId ?? null, { Calendar_id: f.Calendar_id, Title: f.Title, StartTime, EndTime, AllDay: f.AllDay, Location: f.Location, Description: f.Description });
        visible.value = false;
        toast.add({ severity: 'success', summary: isNew.value ? '已新增行程' : '已更新行程', life: 2500 });
    } catch (e) {
        if (e instanceof CalRuleError) toast.add({ severity: 'error', summary: '無法儲存', detail: e.message, life: 5000 });
        else throw e;
    }
}

function remove() {
    const id = props.event?.eventId;
    if (id == null) return;
    confirm.require({
        header: '刪除行程',
        message: `確定刪除「${props.event!.title}」？`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: '返回', severity: 'secondary', outlined: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            try {
                CalDemoService.deleteEvent(id);
                visible.value = false;
                toast.add({ severity: 'info', summary: '已刪除行程', life: 2500 });
            } catch (e) {
                if (e instanceof CalRuleError) toast.add({ severity: 'error', summary: '無法刪除', detail: e.message, life: 5000 });
                else throw e;
            }
        }
    });
}

function openRequest() {
    visible.value = false;
    router.push({ path: '/RES/ResourceRequest', query: { tab: 'booking', id: String(props.event!.requestId) } });
}

const timeText = computed(() => {
    const e = props.event;
    if (!e) return '';
    if (e.allDay) return e.start.slice(0, 10) === e.end.slice(0, 10) ? `${e.start.slice(0, 10)}（全天）` : `${e.start.slice(0, 10)} ～ ${e.end.slice(0, 10)}（全天）`;
    return e.start.slice(0, 10) === e.end.slice(0, 10) ? `${e.start} ～ ${e.end.slice(11)}` : `${e.start} ～ ${e.end}`;
});

const sourceTag = computed(() => {
    switch (props.event?.source) {
        case 'RES_REVIEWING':
            return { label: '審核中（已鎖定時段）', severity: 'warn' };
        case 'RES_APPROVED':
            return { label: '已核准', severity: 'success' };
        case 'RES_UNAVAILABLE':
            return { label: '暫停借用', severity: 'secondary' };
        default:
            return null;
    }
});
</script>

<template>
    <Dialog v-model:visible="visible" :header="isNew ? '新增行程' : readonly ? '行程內容' : '編輯行程'" modal :style="{ width: '34rem' }" :breakpoints="{ '640px': '94vw' }">
        <!-- 檢視（唯讀） -->
        <div v-if="readonly && event" class="flex flex-col gap-3">
            <div class="flex items-start gap-3">
                <span class="w-3 h-3 rounded-full mt-2 shrink-0" :style="{ backgroundColor: event.color }"></span>
                <div>
                    <div class="text-xl font-semibold">{{ event.title }}</div>
                    <div class="text-muted-color">{{ timeText }}</div>
                </div>
            </div>
            <div class="flex flex-wrap gap-2">
                <Tag v-if="calendar" :value="calendar.Name" severity="secondary" :icon="CALENDAR_TYPES[calendar.CalendarType].icon" />
                <Tag v-if="calendar" :value="ACCESS_LABELS[CalDemoService.accessOf(calendar)]" severity="secondary" />
                <Tag v-if="sourceTag" :value="sourceTag.label" :severity="sourceTag.severity" />
            </div>
            <div v-if="event.location" class="text-sm"><i class="pi pi-map-marker mr-2 text-muted-color"></i>{{ event.location }}</div>
            <div v-if="event.description" class="text-sm whitespace-pre-line"><i class="pi pi-align-left mr-2 text-muted-color"></i>{{ event.description }}</div>
            <Message v-if="calendar?.CalendarType === 'RESOURCE'" severity="secondary" size="small">資源行事曆的行程由資源管理模組依預約申請與暫停借用設定自動寫入，無法在行事曆上修改；審核中即鎖定時段。</Message>
            <Message v-else severity="secondary" size="small">您對此行事曆只有讀取權限。</Message>
        </div>

        <!-- 新增／編輯 -->
        <div v-else class="flex flex-col gap-4">
            <Message v-if="!calendarOptions.length" severity="warn" size="small">目前沒有可編輯的行事曆。</Message>
            <div class="flex flex-col gap-2">
                <label class="font-medium">行事曆 <span class="text-red-500">*</span></label>
                <Select v-model="form.Calendar_id" :options="calendarOptions" optionLabel="label" optionValue="value" placeholder="請選擇行事曆" :invalid="form.submitted && !form.Calendar_id">
                    <template #option="{ option }">
                        <span class="w-3 h-3 rounded-full mr-2 inline-block" :style="{ backgroundColor: option.color }"></span>{{ option.label }}
                    </template>
                </Select>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">標題 <span class="text-red-500">*</span></label>
                <InputText v-model="form.Title" maxlength="100" :invalid="form.submitted && !form.Title.trim()" autofocus />
            </div>
            <div class="flex items-center gap-2">
                <ToggleSwitch v-model="form.AllDay" inputId="cal-allday" />
                <label for="cal-allday">全天</label>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">開始</label>
                    <DatePicker v-model="form.start" :showTime="!form.AllDay" hourFormat="24" :stepMinute="15" dateFormat="yy-mm-dd" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">結束</label>
                    <DatePicker v-model="form.end" :showTime="!form.AllDay" hourFormat="24" :stepMinute="15" dateFormat="yy-mm-dd" />
                </div>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">地點</label>
                <InputText v-model="form.Location" maxlength="100" />
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">說明</label>
                <Textarea v-model="form.Description" rows="3" autoResize maxlength="500" />
            </div>
            <div class="text-xs text-muted-color">行程、與會者、提醒等資料表尚待規格確認，此處欄位為 DEMO 暫定；需預約會議室請至「資源申請」，核准流程中的時段會自動顯示於資源行事曆。</div>
        </div>

        <template #footer>
            <template v-if="readonly">
                <Button v-if="event?.requestId" label="開啟資源申請單" icon="pi pi-external-link" severity="secondary" outlined @click="openRequest" />
                <Button label="關閉" @click="visible = false" />
            </template>
            <template v-else>
                <Button v-if="!isNew" label="刪除" icon="pi pi-trash" severity="danger" text class="mr-auto" @click="remove" />
                <Button label="取消" severity="secondary" text @click="visible = false" />
                <Button label="儲存" icon="pi pi-check" :disabled="!calendarOptions.length" @click="save" />
            </template>
        </template>
    </Dialog>
</template>

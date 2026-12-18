<script setup lang="ts">
// 排程工作內容（SYS_tbSchedule＋SYS_tbScheduleTrigger），仿 Windows 工作排程器「內容」對話框的頁籤：
// 一般／觸發程序／動作／設定／失敗通知／歷程記錄。觸發程序在對話框內編輯，按「儲存」時與工作一起寫入（NextRunTime 由服務層計算）。
// LastRun*、ConsecutiveFailCount、LockedBy／LockedUntil、ForceRun 等由 BackgroundWorker 維護，畫面只顯示不編輯。
// 失敗通知對象（SYS_tbScheduleNotify）在對話框內編輯，按「儲存」時與工作一起寫入。
import SysFailNotifyTable from '@/components/sys/SysFailNotifyTable.vue';
import SysScheduleLogTable from '@/components/sys/SysScheduleLogTable.vue';
import SysTriggerDialog from '@/components/sys/SysTriggerDialog.vue';
import { computeNextRun, describeTrigger, fmtDateTime, fmtMinutes, handlerOf, INSTANCE_POLICIES, RUN_RESULTS, ScheduleDemoService, ScheduleRuleError, TRIGGER_TYPES, validateSchedule, type InstancePolicy, type ScheduleDraft, type TriggerDraft } from '@/pages/SYS/sysScheduleDemoService';
import { toFormRows, toRules, validateFailNotifies, type FailNotifyFormRow } from '@/pages/SYS/sysFailNotifyDemo';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ taskName: string | null; initialTab?: string }>();
const visible = defineModel<boolean>('visible', { required: true });

const toast = useToast();
const clock = computed(() => ScheduleDemoService.clock());
const isNew = computed(() => !props.taskName);
const current = computed(() => (props.taskName ? ScheduleDemoService.get(props.taskName) : undefined));

const tab = ref('general');
const submitted = ref(false);

interface Form {
    TaskName: string;
    Description: string;
    Enabled: boolean;
    HandlerName: string;
    Parameters: string;
    MultipleInstancePolicy: InstancePolicy;
    HasTimeLimit: boolean;
    ExecutionTimeLimitMinutes: number;
    RestartCount: number;
    RestartIntervalMinutes: number;
    RunMissed: boolean;
}

const form = ref<Form>(blankForm());
/** 對話框內編輯中的觸發程序（儲存時才寫入）；_key 供列表識別，新增者 TriggerSeq 為 null */
const triggers = ref<(TriggerDraft & { _key: number })[]>([]);
const removedSeqs = ref<number[]>([]);
/** 對話框內編輯中的失敗通知對象（儲存時整批寫入） */
const notifies = ref<FailNotifyFormRow[]>([]);
/** 開啟時各觸發程序的原值，儲存時只寫入有異動者（未異動的不重算 NextRunTime，以免吃掉尚未領取的排程） */
const originals = new Map<number, string>();
let keySeq = 0;

function blankForm(): Form {
    return { TaskName: '', Description: '', Enabled: true, HandlerName: '', Parameters: '', MultipleInstancePolicy: 'IGNORE_NEW', HasTimeLimit: true, ExecutionTimeLimitMinutes: 4320, RestartCount: 0, RestartIntervalMinutes: 10, RunMissed: true };
}

watch(visible, (v) => {
    if (!v) return;
    submitted.value = false;
    tab.value = props.initialTab ?? 'general';
    removedSeqs.value = [];
    const s = current.value;
    if (!s) {
        form.value = blankForm();
        triggers.value = [];
        notifies.value = [];
        return;
    }
    form.value = {
        TaskName: s.TaskName,
        Description: s.Description ?? '',
        Enabled: s.Enabled === 'Y',
        HandlerName: s.HandlerName,
        Parameters: s.Parameters ?? '',
        MultipleInstancePolicy: s.MultipleInstancePolicy,
        HasTimeLimit: s.ExecutionTimeLimitMinutes !== null,
        ExecutionTimeLimitMinutes: s.ExecutionTimeLimitMinutes ?? 4320,
        RestartCount: s.RestartCount,
        RestartIntervalMinutes: s.RestartIntervalMinutes ?? 10,
        RunMissed: s.RunMissed === 'Y'
    };
    notifies.value = toFormRows(ScheduleDemoService.notifies(s.TaskName));
    originals.clear();
    triggers.value = s.triggers.map((t) => {
        const rest: TriggerDraft = { TriggerSeq: t.TriggerSeq, Enabled: t.Enabled, TriggerType: t.TriggerType, StartBoundary: t.StartBoundary, EndBoundary: t.EndBoundary, RecurEvery: t.RecurEvery, DaysOfWeek: t.DaysOfWeek, MonthsOfYear: t.MonthsOfYear, DaysOfMonth: t.DaysOfMonth, RepeatIntervalMinutes: t.RepeatIntervalMinutes, RepeatDurationMinutes: t.RepeatDurationMinutes, RandomDelayMinutes: t.RandomDelayMinutes };
        const key = ++keySeq;
        originals.set(key, JSON.stringify(rest));
        return { ...rest, _key: key };
    });
});

const draft = computed<ScheduleDraft>(() => {
    const f = form.value;
    return {
        TaskName: f.TaskName.trim(),
        Description: f.Description,
        Enabled: f.Enabled ? 'Y' : 'N',
        HandlerName: f.HandlerName,
        Parameters: f.Parameters,
        MultipleInstancePolicy: f.MultipleInstancePolicy,
        ExecutionTimeLimitMinutes: f.HasTimeLimit ? f.ExecutionTimeLimitMinutes : null,
        RestartCount: f.RestartCount,
        RestartIntervalMinutes: f.RestartCount > 0 ? f.RestartIntervalMinutes : null,
        RunMissed: f.RunMissed ? 'Y' : 'N'
    };
});

const errors = computed(() =>
    validateSchedule(
        draft.value,
        isNew.value,
        ScheduleDemoService.list().map((s) => s.TaskName)
    )
);

/** 錯誤欄位所在頁籤 */
const ERROR_TAB: Record<string, string> = { TaskName: 'general', Description: 'general', HandlerName: 'action', Parameters: 'action', ExecutionTimeLimitMinutes: 'settings', RestartCount: 'settings', RestartIntervalMinutes: 'settings' };
const notifyError = computed(() => validateFailNotifies(toRules(notifies.value)));
const tabHasError = (t: string) => submitted.value && Object.keys(errors.value).some((k) => ERROR_TAB[k] === t);

const timeLimitOptions = [10, 30, 60, 120, 180, 240, 480, 720, 1440, 4320].map((m) => ({ value: m, label: fmtMinutes(m) }));
const restartIntervalOptions = [1, 2, 5, 10, 15, 30, 60, 120].map((m) => ({ value: m, label: fmtMinutes(m) }));
const policyOptions = (Object.keys(INSTANCE_POLICIES) as InstancePolicy[]).map((k) => ({ value: k, ...INSTANCE_POLICIES[k] }));

/** 輸入的 Handler 為 DEMO 已知方法時，參數空白則帶入其預設參數 */
function onHandlerBlur() {
    form.value.HandlerName = form.value.HandlerName.trim();
    if (!form.value.Parameters.trim()) form.value.Parameters = handlerOf(form.value.HandlerName)?.defaultParameters ?? '';
}

function formatJson() {
    try {
        form.value.Parameters = JSON.stringify(JSON.parse(form.value.Parameters), null, 2);
    } catch {
        toast.add({ severity: 'warn', summary: '無法格式化', detail: '參數不是合法的 JSON', life: 2500 });
    }
}

//#region 觸發程序

const triggerVisible = ref(false);
const editingTrigger = ref<TriggerDraft | null>(null);
let editingKey: number | null = null;

function nextRunOf(t: TriggerDraft): string {
    if (t.Enabled !== 'Y') return '已停用';
    if (t.TriggerType === 'STARTUP') return '服務啟動時';
    const n = computeNextRun(t, clock.value);
    return n === null ? '無' : fmtDateTime(n);
}

function addTrigger() {
    editingTrigger.value = null;
    editingKey = null;
    triggerVisible.value = true;
}

function editTrigger(t: TriggerDraft & { _key: number }) {
    editingTrigger.value = { ...t };
    editingKey = t._key;
    triggerVisible.value = true;
}

function onTriggerSaved(d: TriggerDraft) {
    if (editingKey === null) triggers.value.push({ ...d, _key: ++keySeq });
    else triggers.value = triggers.value.map((t) => (t._key === editingKey ? { ...d, _key: t._key } : t));
}

function removeTrigger(t: TriggerDraft & { _key: number }) {
    if (t.TriggerSeq !== null) removedSeqs.value.push(t.TriggerSeq);
    triggers.value = triggers.value.filter((x) => x._key !== t._key);
}

//#endregion

function save() {
    submitted.value = true;
    const firstKey = Object.keys(errors.value)[0];
    if (firstKey) {
        tab.value = ERROR_TAB[firstKey] ?? 'general';
        return;
    }
    if (notifyError.value) {
        tab.value = 'notify';
        return;
    }
    try {
        ScheduleDemoService.saveSchedule(draft.value, isNew.value);
        const name = draft.value.TaskName;
        ScheduleDemoService.saveNotifies(name, toRules(notifies.value));
        for (const seq of removedSeqs.value) ScheduleDemoService.deleteTrigger(name, seq);
        for (const { _key, ...t } of triggers.value) {
            if (originals.get(_key) !== JSON.stringify(t)) ScheduleDemoService.saveTrigger(name, t);
        }
        visible.value = false;
        toast.add({ severity: 'success', summary: isNew.value ? '已新增工作' : '已更新工作', detail: `${name}：設定已寫入資料表，Worker 下一次輪詢即套用（不需重啟服務）`, life: 3500 });
    } catch (e) {
        toast.add({ severity: 'error', summary: '無法儲存', detail: e instanceof ScheduleRuleError ? e.message : String(e), life: 4000 });
    }
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="isNew ? '建立工作' : `${taskName} 內容`" modal :style="{ width: '60rem' }" :breakpoints="{ '1024px': '96vw' }" :contentStyle="{ minHeight: '28rem' }">
        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="general" :class="{ 'text-red-500!': tabHasError('general') }">一般</Tab>
                <Tab value="triggers">觸發程序（{{ triggers.length }}）</Tab>
                <Tab value="action" :class="{ 'text-red-500!': tabHasError('action') }">動作</Tab>
                <Tab value="settings" :class="{ 'text-red-500!': tabHasError('settings') }">設定</Tab>
                <Tab value="notify" :class="{ 'text-red-500!': submitted && notifyError }">失敗通知（{{ notifies.length }}）</Tab>
                <Tab v-if="!isNew" value="history">歷程記錄</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <!-- 一般 -->
                <TabPanel value="general">
                    <div class="flex flex-col gap-4">
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">工作名稱 <span class="text-red-500">*</span></label>
                            <InputText v-model="form.TaskName" :disabled="!isNew" maxlength="50" class="font-mono" placeholder="例如 TaskDeleteLog" :invalid="submitted && !!errors.TaskName" />
                            <small v-if="!isNew" class="text-muted-color">工作名稱為主鍵，且被執行紀錄參照，建立後不可修改。</small>
                            <Message v-if="submitted && errors.TaskName" severity="error" size="small" variant="simple">{{ errors.TaskName }}</Message>
                        </div>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">描述</label>
                            <Textarea v-model="form.Description" rows="2" autoResize maxlength="200" />
                        </div>
                        <div class="flex items-center gap-3">
                            <ToggleSwitch v-model="form.Enabled" inputId="sch-enabled" />
                            <label for="sch-enabled">啟用（停用時所有觸發程序皆不執行，仍可「立即執行」）</label>
                        </div>
                        <div v-if="current" class="rounded-border border border-surface-200 dark:border-surface-700 p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                            <div><span class="text-muted-color">上次執行時間：</span>{{ current.LastRunTime ?? '尚未執行' }}</div>
                            <div>
                                <span class="text-muted-color">上次執行結果：</span>
                                <Tag v-if="current.LastRunResult" :value="RUN_RESULTS[current.LastRunResult].label" :severity="RUN_RESULTS[current.LastRunResult].severity" />
                                <span v-else>-</span>
                            </div>
                            <div class="md:col-span-2"><span class="text-muted-color">上次執行訊息：</span>{{ current.LastRunMessage ?? '-' }}</div>
                            <div><span class="text-muted-color">連續失敗次數：</span><span :class="{ 'text-red-500 font-semibold': current.ConsecutiveFailCount }">{{ current.ConsecutiveFailCount }}</span></div>
                            <div><span class="text-muted-color">失敗通知：</span>{{ current.notifyCount ? `${current.notifyCount} 人` : '未設定' }}</div>
                            <div><span class="text-muted-color">下次執行時間：</span>{{ current.nextRunTime ?? '-' }}</div>
                            <div><span class="text-muted-color">執行鎖：</span>{{ current.LockedBy ? `${current.LockedBy}（至 ${current.LockedUntil}）` : '無' }}</div>
                            <div><span class="text-muted-color">建立時間：</span>{{ current.CreateDate }}</div>
                            <div><span class="text-muted-color">最後異動：</span>{{ current.UpdateDate }}</div>
                        </div>
                    </div>
                </TabPanel>

                <!-- 觸發程序 -->
                <TabPanel value="triggers">
                    <div class="flex items-center justify-between mb-3">
                        <div class="text-sm text-muted-color">一個工作可有多個觸發程序，任一個到期即執行工作。</div>
                        <Button label="新增" icon="pi pi-plus" size="small" @click="addTrigger" />
                    </div>
                    <DataTable :value="triggers" dataKey="_key" size="small" stripedRows>
                        <template #empty>
                            <div class="text-center text-muted-color py-6"><i class="pi pi-inbox mr-2"></i>尚無觸發程序，工作只能以「立即執行」啟動</div>
                        </template>
                        <Column header="#" style="width: 3rem">
                            <template #body="{ data }"><span class="font-mono">{{ data.TriggerSeq ?? '新' }}</span></template>
                        </Column>
                        <Column header="觸發程序" style="width: 8rem">
                            <template #body="{ data }"><i :class="TRIGGER_TYPES[data.TriggerType as keyof typeof TRIGGER_TYPES].icon" class="mr-1 text-muted-color"></i>{{ TRIGGER_TYPES[data.TriggerType as keyof typeof TRIGGER_TYPES].label }}</template>
                        </Column>
                        <Column header="詳細資料">
                            <template #body="{ data }">
                                <div class="text-sm">{{ describeTrigger(data) }}</div>
                                <div v-if="data.EndBoundary || data.RandomDelayMinutes" class="text-xs text-muted-color">
                                    <span v-if="data.EndBoundary">到期 {{ data.EndBoundary }}</span>
                                    <span v-if="data.RandomDelayMinutes"> 隨機延遲 ≤ {{ fmtMinutes(data.RandomDelayMinutes) }}</span>
                                </div>
                            </template>
                        </Column>
                        <Column header="下次執行" style="width: 9rem">
                            <template #body="{ data }"><span class="text-sm">{{ nextRunOf(data) }}</span></template>
                        </Column>
                        <Column header="狀態" style="width: 5rem">
                            <template #body="{ data }"><Tag :value="data.Enabled === 'Y' ? '啟用' : '停用'" :severity="data.Enabled === 'Y' ? 'success' : 'secondary'" /></template>
                        </Column>
                        <Column style="width: 6rem">
                            <template #body="{ data }">
                                <Button v-tooltip.top="'編輯'" icon="pi pi-pencil" text rounded size="small" @click="editTrigger(data)" />
                                <Button v-tooltip.top="'刪除（執行紀錄保留）'" icon="pi pi-trash" text rounded size="small" severity="danger" @click="removeTrigger(data)" />
                            </template>
                        </Column>
                    </DataTable>
                </TabPanel>

                <!-- 動作 -->
                <TabPanel value="action">
                    <div class="flex flex-col gap-4">
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">動作（Handler） <span class="text-red-500">*</span></label>
                            <InputText v-model="form.HandlerName" class="font-mono" maxlength="100" placeholder="BackgroundWorker 的方法名稱，例如 TaskDeleteLog" :invalid="submitted && !!errors.HandlerName" @blur="onHandlerBlur" />
                            <small class="text-muted-color">
                                BackgroundWorker 以反射呼叫同名方法，Handler 由程式碼實作、沒有對應資料表；儲存時後端檢查方法是否存在。
                                <template v-if="form.HandlerName && handlerOf(form.HandlerName)"><br /><i class="pi pi-check-circle text-green-500 text-xs! mr-1"></i>{{ handlerOf(form.HandlerName)?.label }}</template>
                            </small>
                            <Message v-if="submitted && errors.HandlerName" severity="error" size="small" variant="simple">{{ errors.HandlerName }}</Message>
                        </div>
                        <div class="flex flex-col gap-2">
                            <div class="flex items-center gap-2">
                                <label class="font-medium">參數（JSON）</label>
                                <Button label="格式化" size="small" text @click="formatJson" />
                                <Button v-if="handlerOf(form.HandlerName)?.defaultParameters" label="套用預設值" size="small" text severity="secondary" @click="form.Parameters = handlerOf(form.HandlerName)?.defaultParameters ?? ''" />
                            </div>
                            <Textarea v-model="form.Parameters" rows="6" class="font-mono text-sm" placeholder='{ "KeepDays": 180 }' :invalid="submitted && !!errors.Parameters" />
                            <Message v-if="submitted && errors.Parameters" severity="error" size="small" variant="simple">{{ errors.Parameters }}</Message>
                        </div>
                    </div>
                </TabPanel>

                <!-- 設定 -->
                <TabPanel value="settings">
                    <div class="flex flex-col gap-5">
                        <div class="flex items-center gap-3">
                            <Checkbox v-model="form.RunMissed" binary inputId="sch-missed" />
                            <label for="sch-missed">錯過排程時儘速啟動工作（服務停機期間錯過的排程，恢復後只補執行一次）</label>
                        </div>
                        <div class="flex flex-col gap-2">
                            <div class="flex flex-wrap items-center gap-3">
                                <label class="w-48">失敗時，最多重新啟動</label>
                                <InputNumber v-model="form.RestartCount" :min="0" :max="10" showButtons class="w-32" inputClass="w-full" :invalid="submitted && !!errors.RestartCount" />
                                <span>次，每隔</span>
                                <Select v-model="form.RestartIntervalMinutes" :options="restartIntervalOptions" optionLabel="label" optionValue="value" :disabled="form.RestartCount === 0" class="w-32" :invalid="submitted && !!errors.RestartIntervalMinutes" />
                            </div>
                            <Message v-if="submitted && (errors.RestartCount || errors.RestartIntervalMinutes)" severity="error" size="small" variant="simple">{{ errors.RestartCount || errors.RestartIntervalMinutes }}</Message>
                        </div>
                        <div class="flex flex-wrap items-center gap-3">
                            <Checkbox v-model="form.HasTimeLimit" binary inputId="sch-limit" />
                            <label for="sch-limit" class="w-44">如果工作執行超過</label>
                            <Select v-model="form.ExecutionTimeLimitMinutes" :options="timeLimitOptions" optionLabel="label" optionValue="value" :disabled="!form.HasTimeLimit" class="w-32" />
                            <span>就停止（記錄 TIMEOUT）</span>
                        </div>
                        <small v-if="!form.HasTimeLimit" class="text-muted-color -mt-3">不限制時，執行鎖以 Worker 心跳延長，心跳中斷超過 5 分鐘視為異常中斷、可被接手。</small>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">如果工作已在執行，則適用下列規則</label>
                            <div v-for="p in policyOptions" :key="p.value" class="flex items-start gap-2">
                                <RadioButton v-model="form.MultipleInstancePolicy" :inputId="`policy-${p.value}`" :value="p.value" />
                                <label :for="`policy-${p.value}`">
                                    <div>{{ p.label }} <span class="font-mono text-xs text-muted-color">{{ p.value }}</span></div>
                                    <div class="text-xs text-muted-color">{{ p.hint }}</div>
                                </label>
                            </div>
                        </div>
                    </div>
                </TabPanel>

                <!-- 失敗通知 -->
                <TabPanel value="notify">
                    <SysFailNotifyTable
                        v-model:rows="notifies"
                        :failCount="current ? current.ConsecutiveFailCount : null"
                        countRule="每次排程執行的最終結果（重試用盡後）為失敗或逾時時，連續失敗次數加一，成功時歸零，略過與重試中的失敗不計；"
                        :submitted="submitted"
                        :error="notifyError"
                    />
                </TabPanel>

                <!-- 歷程記錄 -->
                <TabPanel v-if="!isNew" value="history">
                    <SysScheduleLogTable :taskName="taskName" :rows="8" />
                </TabPanel>
            </TabPanels>
        </Tabs>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>

    <SysTriggerDialog v-model:visible="triggerVisible" :trigger="editingTrigger" :clock="clock" @save="onTriggerSaved" />
</template>

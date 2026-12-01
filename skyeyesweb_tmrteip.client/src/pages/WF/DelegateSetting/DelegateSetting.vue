<script setup lang="ts">
// 代理人設定（DEMO）：維護 SYS_tbDelegate。
//   「目前是否代理中」＝ Enabled = true AND now() BETWEEN StartDate AND EndDate；ModuleCode 為 NULL 代表全模組代理。
//   約束：不能代理自己、EndDate >= StartDate；提前結束直接更新 EndDate；停用以 Enabled 整組關閉。
//   同一被代理人可對不同模組設定不同代理人，重疊時段與多層代理鏈只做提示（應用層判斷）。
// 代理中的設定會讓代理人在「待我簽核」看到被代理人的待簽，代為簽核時 WF_ttProcessSign 同時記錄代理人與被代理人。
// 資料來自 wfRuntimeDemoService.ts，不串接後端。
import WfPersonaSwitch from '@/components/wf/WfPersonaSwitch.vue';
import { USER_OPTIONS } from '@/pages/WF/wfDemoService';
import { DELEGATE_REASONS, DELEGATE_STATE, fmtDateTime, MODULE_OPTIONS, moduleLabel, parseDateTime, userName, WfRuleError, WfRuntimeDemoService, type DelegateState, type WfDelegate } from '@/pages/WF/wfRuntimeDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();
const confirm = useConfirm();

const user = computed(() => WfRuntimeDemoService.currentUser);
const view = ref<'mine' | 'toMe'>('mine');

const all = computed(() => WfRuntimeDemoService.delegates());
const mine = computed(() => all.value.filter((d) => d.Delegator_User_No === user.value));
const toMe = computed(() => all.value.filter((d) => d.Delegate_User_No === user.value));

const STATE_ORDER: DelegateState[] = ['ACTIVE', 'UPCOMING', 'DISABLED', 'ENDED'];
const rows = computed(() => [...(view.value === 'mine' ? mine.value : toMe.value)].sort((a, b) => STATE_ORDER.indexOf(state(a)) - STATE_ORDER.indexOf(state(b)) || b.StartDate.localeCompare(a.StartDate)));

function state(d: WfDelegate): DelegateState {
    return WfRuntimeDemoService.delegateState(d);
}

/** 目前代理中（我被代理、我代理他人） */
const activeMine = computed(() => mine.value.filter((d) => state(d) === 'ACTIVE'));
const activeToMe = computed(() => toMe.value.filter((d) => state(d) === 'ACTIVE'));
const pendingDelegated = computed(() => WfRuntimeDemoService.todos(user.value).filter((t) => t.delegatedFrom).length);

//#region 編輯對話框

/** ModuleCode 的 NULL（全模組）在 Select 中以空字串表示 */
const moduleOptions = MODULE_OPTIONS.map((m) => ({ label: m.label, value: m.value ?? '' }));

const editVisible = ref(false);
const submitted = ref(false);
const form = ref({ Id: null as number | null, Delegate_User_No: '', ModuleCode: 'WF', Start: null as Date | null, End: null as Date | null, Reason: '', Enabled: true });

const delegateOptions = computed(() => USER_OPTIONS.filter((o) => o.value !== user.value));

function openNew() {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start);
    end.addDays(1);
    end.setHours(18, 0, 0, 0);
    form.value = { Id: null, Delegate_User_No: '', ModuleCode: 'WF', Start: start, End: end, Reason: '請假', Enabled: true };
    submitted.value = false;
    editVisible.value = true;
}

function openEdit(d: WfDelegate) {
    form.value = { Id: d.Id, Delegate_User_No: d.Delegate_User_No, ModuleCode: d.ModuleCode ?? '', Start: parseDateTime(d.StartDate), End: parseDateTime(d.EndDate), Reason: d.Reason ?? '', Enabled: d.Enabled };
    submitted.value = false;
    editVisible.value = true;
}

const draft = computed(() => {
    const f = form.value;
    return {
        Id: f.Id,
        Delegator_User_No: user.value,
        Delegate_User_No: f.Delegate_User_No,
        ModuleCode: f.ModuleCode || null,
        StartDate: f.Start ? fmtDateTime(f.Start) : '',
        EndDate: f.End ? fmtDateTime(f.End) : '',
        Reason: f.Reason.trim() || null,
        Enabled: f.Enabled
    };
});

const errors = computed(() => {
    const e: Record<string, string> = {};
    const d = draft.value;
    if (!d.Delegate_User_No) e.Delegate = '請選擇代理人';
    if (!d.StartDate) e.Start = '請選擇生效時間';
    if (!d.EndDate) e.End = '請選擇結束時間';
    else if (d.StartDate && d.EndDate < d.StartDate) e.End = '結束時間不可早於生效時間';
    return e;
});

const overlaps = computed(() => (draft.value.StartDate && draft.value.EndDate ? WfRuntimeDemoService.overlaps(draft.value) : []));
const chained = computed(() => (draft.value.Delegate_User_No && draft.value.StartDate && draft.value.EndDate ? WfRuntimeDemoService.chained(draft.value) : []));

function save() {
    submitted.value = true;
    if (Object.keys(errors.value).length) return;
    try {
        WfRuntimeDemoService.saveDelegate(draft.value, user.value);
        editVisible.value = false;
        toast.add({ severity: 'success', summary: form.value.Id ? '已更新代理設定' : '已新增代理設定', detail: `${userName(draft.value.Delegate_User_No)}（${moduleLabel(draft.value.ModuleCode)}）`, life: 3000 });
    } catch (e) {
        toast.add({ severity: 'error', summary: '無法儲存', detail: e instanceof WfRuleError ? e.message : String(e), life: 4000 });
    }
}

//#endregion

function endNow(d: WfDelegate) {
    confirm.require({
        header: '提前結束代理',
        message: `確定立即結束 ${userName(d.Delegate_User_No)} 的代理？結束時間將更新為現在。`,
        icon: 'pi pi-stop-circle',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '結束代理', severity: 'warn' },
        accept: () => {
            WfRuntimeDemoService.endDelegateNow(d.Id, user.value);
            toast.add({ severity: 'info', summary: '已結束代理', detail: userName(d.Delegate_User_No), life: 2500 });
        }
    });
}

function toggleEnabled(d: WfDelegate) {
    WfRuntimeDemoService.setDelegateEnabled(d.Id, !d.Enabled, user.value);
    toast.add({ severity: 'info', summary: d.Enabled ? '已啟用' : '已停用', detail: `${userName(d.Delegate_User_No)}（${moduleLabel(d.ModuleCode)}）`, life: 2500 });
}

function remove(d: WfDelegate) {
    confirm.require({
        header: '刪除代理設定',
        message: `確定刪除 ${userName(d.Delegate_User_No)} 的代理設定？（僅限尚未生效的設定）`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            WfRuntimeDemoService.deleteDelegate(d.Id);
            toast.add({ severity: 'info', summary: '已刪除', life: 2500 });
        }
    });
}
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">代理人設定</div>
                <div class="text-muted-color mt-1">請假、出差期間指定代理人代為處理待辦與簽核；可依模組分別指定（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <div class="flex flex-wrap items-end gap-3">
                <WfPersonaSwitch />
                <Button label="新增代理" icon="pi pi-plus" @click="openNew" />
            </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div class="rounded-border border border-surface-200 dark:border-surface-700 p-4">
                <div class="flex items-center gap-2 font-medium mb-2"><i class="pi pi-user-minus text-orange-500"></i>我目前由他人代理</div>
                <div v-if="activeMine.length" class="flex flex-col gap-1 text-sm">
                    <div v-for="d in activeMine" :key="d.Id">
                        <span class="font-medium">{{ userName(d.Delegate_User_No) }}</span>
                        <span class="text-muted-color"> · {{ moduleLabel(d.ModuleCode) }} · 至 {{ d.EndDate }}</span>
                    </div>
                </div>
                <div v-else class="text-sm text-muted-color">目前沒有生效中的代理</div>
            </div>
            <div class="rounded-border border border-surface-200 dark:border-surface-700 p-4">
                <div class="flex items-center gap-2 font-medium mb-2"><i class="pi pi-user-plus text-blue-500"></i>我目前代理他人</div>
                <div v-if="activeToMe.length" class="flex flex-col gap-1 text-sm">
                    <div v-for="d in activeToMe" :key="d.Id">
                        <span class="font-medium">{{ userName(d.Delegator_User_No) }}</span>
                        <span class="text-muted-color"> · {{ moduleLabel(d.ModuleCode) }} · 至 {{ d.EndDate }}</span>
                    </div>
                    <router-link v-if="pendingDelegated" to="/WF/MyTodo" class="text-primary hover:underline mt-1"><i class="pi pi-arrow-right mr-1 text-xs!"></i>有 {{ pendingDelegated }} 筆代理待簽，前往待我簽核</router-link>
                </div>
                <div v-else class="text-sm text-muted-color">目前沒有代理他人</div>
            </div>
        </div>

        <SelectButton
            v-model="view"
            :options="[
                { label: `我的代理人（${mine.length}）`, value: 'mine' },
                { label: `我代理的人（${toMe.length}）`, value: 'toMe' }
            ]"
            optionLabel="label"
            optionValue="value"
            :allowEmpty="false"
            class="mb-4"
        />

        <DataTable :value="rows" dataKey="Id" stripedRows scrollable :rows="10" paginator>
            <template #empty>
                <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>{{ view === 'mine' ? '尚未設定代理人' : '目前沒有人指定您為代理人' }}</div>
            </template>
            <Column :header="view === 'mine' ? '代理人' : '被代理人'" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="font-medium">{{ userName(view === 'mine' ? data.Delegate_User_No : data.Delegator_User_No) }}</div>
                    <div class="text-muted-color text-xs font-mono">{{ view === 'mine' ? data.Delegate_User_No : data.Delegator_User_No }}</div>
                </template>
            </Column>
            <Column header="代理範圍" style="min-width: 9rem">
                <template #body="{ data }">
                    <Tag :value="moduleLabel(data.ModuleCode)" :severity="data.ModuleCode ? 'secondary' : 'info'" />
                </template>
            </Column>
            <Column header="代理期間" style="min-width: 12rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.StartDate }}</div>
                    <div class="text-sm text-muted-color">～ {{ data.EndDate }}</div>
                </template>
            </Column>
            <Column field="Reason" header="原因" style="min-width: 6rem" />
            <Column header="狀態" style="min-width: 6rem">
                <template #body="{ data }">
                    <Tag :value="DELEGATE_STATE[state(data)].label" :severity="DELEGATE_STATE[state(data)].severity" />
                </template>
            </Column>
            <Column header="最後異動" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.update_dt ?? data.insert_dt }}</div>
                    <div class="text-muted-color text-xs">{{ userName(data.update_user ?? data.insert_user) }}</div>
                </template>
            </Column>
            <Column v-if="view === 'mine'" style="width: 12rem">
                <template #body="{ data }">
                    <Button v-tooltip.top="'編輯'" icon="pi pi-pencil" text rounded size="small" :disabled="state(data) === 'ENDED'" @click="openEdit(data)" />
                    <Button v-if="state(data) === 'ACTIVE'" v-tooltip.top="'提前結束'" icon="pi pi-stop-circle" text rounded size="small" severity="warn" @click="endNow(data)" />
                    <Button v-if="state(data) !== 'ENDED'" v-tooltip.top="data.Enabled ? '停用' : '啟用'" :icon="data.Enabled ? 'pi pi-pause-circle' : 'pi pi-play-circle'" text rounded size="small" severity="secondary" @click="toggleEnabled(data)" />
                    <Button v-if="state(data) === 'UPCOMING'" v-tooltip.top="'刪除（僅限尚未生效）'" icon="pi pi-trash" text rounded size="small" severity="danger" @click="remove(data)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <Dialog v-model:visible="editVisible" :header="form.Id ? '編輯代理設定' : '新增代理設定'" modal :style="{ width: '34rem' }" :breakpoints="{ '640px': '94vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">代理人 <span class="text-red-500">*</span></label>
                <Select v-model="form.Delegate_User_No" :options="delegateOptions" optionLabel="label" optionValue="value" filter placeholder="請選擇代理人" :invalid="submitted && !!errors.Delegate" />
                <Message v-if="submitted && errors.Delegate" severity="error" size="small" variant="simple">{{ errors.Delegate }}</Message>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">代理範圍 <span class="text-red-500">*</span></label>
                <Select v-model="form.ModuleCode" :options="moduleOptions" optionLabel="label" optionValue="value" />
                <small class="text-muted-color">「全部模組」代表所有模組的待辦皆由此代理人處理；可再針對個別模組指定不同代理人。</small>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">生效時間 <span class="text-red-500">*</span></label>
                    <DatePicker v-model="form.Start" showTime hourFormat="24" dateFormat="yy/mm/dd" :stepMinute="30" showIcon :invalid="submitted && !!errors.Start" />
                    <Message v-if="submitted && errors.Start" severity="error" size="small" variant="simple">{{ errors.Start }}</Message>
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">結束時間 <span class="text-red-500">*</span></label>
                    <DatePicker v-model="form.End" showTime hourFormat="24" dateFormat="yy/mm/dd" :stepMinute="30" showIcon :minDate="form.Start ?? undefined" :invalid="submitted && !!errors.End" />
                    <Message v-if="submitted && errors.End" severity="error" size="small" variant="simple">{{ errors.End }}</Message>
                </div>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">代理原因</label>
                <div class="flex flex-wrap gap-2">
                    <Button v-for="r in DELEGATE_REASONS" :key="r" :label="r" size="small" :outlined="form.Reason !== r" @click="form.Reason = r" />
                </div>
                <InputText v-model="form.Reason" maxlength="100" placeholder="或自行輸入" />
            </div>
            <div class="flex items-center gap-3">
                <ToggleSwitch v-model="form.Enabled" inputId="delegate-enabled" />
                <label for="delegate-enabled">啟用</label>
            </div>

            <Message v-if="overlaps.length" severity="warn" icon="pi pi-exclamation-triangle">
                <div>與以下設定的時段重疊，同一筆待辦可能由多位代理人處理（第一位處理者生效）：</div>
                <ul class="list-disc ml-5 mt-1">
                    <li v-for="o in overlaps" :key="o.Id">{{ userName(o.Delegate_User_No) }}（{{ moduleLabel(o.ModuleCode) }}，{{ o.StartDate }}～{{ o.EndDate }}）</li>
                </ul>
            </Message>
            <Message v-if="chained.length" severity="info" icon="pi pi-info-circle">
                {{ userName(draft.Delegate_User_No) }} 在此期間也設定了代理人（{{ chained.map((c) => userName(c.Delegate_User_No)).join('、') }}）；系統不會再往下轉派，請確認代理人能實際處理。
            </Message>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="editVisible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>

    <ConfirmDialog />
</template>

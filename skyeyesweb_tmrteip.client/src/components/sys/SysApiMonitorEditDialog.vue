<script setup lang="ts">
// WEB API 監控設定（SYS_tbApiMonitor＋SYS_tbApiMonitorNotify）：一般／失敗通知／執行歷程。
// 通知對象在對話框內編輯，按「儲存」時與主檔一起寫入（同一交易）。
// Last*、ConsecutiveFailCount 由呼叫結果維護，畫面只顯示不編輯。
import SysApiMonitorLogTable from '@/components/sys/SysApiMonitorLogTable.vue';
import SysFailNotifyTable from '@/components/sys/SysFailNotifyTable.vue';
import { ApiMonitorDemoService, ApiMonitorRuleError, CALL_STATUS, fmtMs, HTTP_METHODS, MODULE_OPTIONS, validateMonitor, validateNotifies, type ApiMonitorDraft, type HttpMethod } from '@/pages/SYS/sysApiMonitorDemoService';
import { toFormRows, toRules, type FailNotifyFormRow } from '@/pages/SYS/sysFailNotifyDemo';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ api: string | null; initialTab?: string }>();
const visible = defineModel<boolean>('visible', { required: true });

const toast = useToast();
const isNew = computed(() => !props.api);
const current = computed(() => (props.api ? ApiMonitorDemoService.get(props.api) : undefined));

const tab = ref('general');
const submitted = ref(false);

interface Form {
    Api: string;
    ApiName: string;
    Description: string;
    ModuleCode: string | null;
    HttpMethod: HttpMethod | null;
    Route: string;
    Enabled: boolean;
    Ord: number;
}

const form = ref<Form>(blankForm());
const notifies = ref<FailNotifyFormRow[]>([]);

function blankForm(): Form {
    return { Api: '', ApiName: '', Description: '', ModuleCode: null, HttpMethod: 'POST', Route: '/api/', Enabled: true, Ord: 0 };
}

watch(visible, (v) => {
    if (!v) return;
    submitted.value = false;
    tab.value = props.initialTab ?? 'general';
    const m = current.value;
    if (!m) {
        form.value = blankForm();
        notifies.value = [];
        return;
    }
    form.value = {
        Api: m.Api,
        ApiName: m.ApiName,
        Description: m.Description ?? '',
        ModuleCode: m.ModuleCode,
        HttpMethod: m.HttpMethod,
        Route: m.Route ?? '',
        Enabled: m.Enabled === 'Y',
        Ord: m.Ord
    };
    notifies.value = toFormRows(ApiMonitorDemoService.notifies(m.Api));
});

const draft = computed<ApiMonitorDraft>(() => ({
    Api: form.value.Api.trim(),
    ApiName: form.value.ApiName.trim(),
    Description: form.value.Description,
    ModuleCode: form.value.ModuleCode,
    HttpMethod: form.value.HttpMethod,
    Route: form.value.Route.trim() === '/api/' ? '' : form.value.Route,
    Enabled: form.value.Enabled ? 'Y' : 'N',
    Ord: form.value.Ord
}));

const notifyDrafts = computed(() => toRules(notifies.value));

const errors = computed(() =>
    validateMonitor(
        draft.value,
        isNew.value,
        ApiMonitorDemoService.list().map((m) => m.Api)
    )
);
const notifyError = computed(() => validateNotifies(notifyDrafts.value));

function save() {
    submitted.value = true;
    if (Object.keys(errors.value).length) {
        tab.value = 'general';
        return;
    }
    if (notifyError.value) {
        tab.value = 'notify';
        return;
    }
    try {
        ApiMonitorDemoService.save(draft.value, isNew.value, notifyDrafts.value);
        visible.value = false;
        toast.add({ severity: 'success', summary: isNew.value ? '已新增監控 API' : '已更新監控設定', detail: `${draft.value.Api}：通知對象 ${notifies.value.length} 人`, life: 3000 });
    } catch (e) {
        toast.add({ severity: 'error', summary: '無法儲存', detail: e instanceof ApiMonitorRuleError ? e.message : String(e), life: 4000 });
    }
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="isNew ? '新增監控 API' : `${api} 監控設定`" modal :style="{ width: '60rem' }" :breakpoints="{ '1024px': '96vw' }" :contentStyle="{ minHeight: '28rem' }">
        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="general" :class="{ 'text-red-500!': submitted && Object.keys(errors).length }">一般</Tab>
                <Tab value="notify" :class="{ 'text-red-500!': submitted && notifyError }">失敗通知（{{ notifies.length }}）</Tab>
                <Tab v-if="!isNew" value="history">執行歷程</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <!-- 一般 -->
                <TabPanel value="general">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">API 識別名稱 <span class="text-red-500">*</span></label>
                            <InputText v-model="form.Api" :disabled="!isNew" maxlength="100" class="font-mono" placeholder="例如 HrSyncEmployee" :invalid="submitted && !!errors.Api" />
                            <small class="text-muted-color">與程式記錄 LOG 使用的 api 名稱相同（SYS_ttLog.Api、實體 LOG 目錄）；為主鍵且被歷程參照，建立後不可修改。</small>
                            <Message v-if="submitted && errors.Api" severity="error" size="small" variant="simple">{{ errors.Api }}</Message>
                        </div>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">顯示名稱 <span class="text-red-500">*</span></label>
                            <InputText v-model="form.ApiName" maxlength="100" :invalid="submitted && !!errors.ApiName" />
                            <Message v-if="submitted && errors.ApiName" severity="error" size="small" variant="simple">{{ errors.ApiName }}</Message>
                        </div>
                        <div class="flex flex-col gap-2 md:col-span-2">
                            <label class="font-medium">說明</label>
                            <Textarea v-model="form.Description" rows="2" autoResize maxlength="200" placeholder="提供給哪個外部系統、用途" />
                        </div>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">路由</label>
                            <InputGroup>
                                <Select v-model="form.HttpMethod" :options="HTTP_METHODS" placeholder="方法" showClear class="max-w-32" />
                                <InputText v-model="form.Route" maxlength="200" class="font-mono" :invalid="submitted && !!errors.Route" />
                            </InputGroup>
                            <small class="text-muted-color">僅供顯示。</small>
                            <Message v-if="submitted && errors.Route" severity="error" size="small" variant="simple">{{ errors.Route }}</Message>
                        </div>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">所屬模組</label>
                            <Select v-model="form.ModuleCode" :options="MODULE_OPTIONS" optionLabel="label" optionValue="value" placeholder="無" showClear />
                            <small class="text-muted-color">邏輯參照 SYS_tcModule.Code，不建立 FK。</small>
                        </div>
                        <div class="flex flex-col gap-2">
                            <label class="font-medium">排序</label>
                            <InputNumber v-model="form.Ord" :min="0" class="w-32" inputClass="w-full" />
                        </div>
                        <div class="flex items-center gap-3 md:col-span-2">
                            <ToggleSwitch v-model="form.Enabled" inputId="am-enabled" />
                            <label for="am-enabled">監控（停用時不寫歷程、不更新快照、不發通知）</label>
                        </div>
                        <div v-if="current" class="md:col-span-2 rounded-border border border-surface-200 dark:border-surface-700 p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                            <div><span class="text-muted-color">連續失敗次數：</span><span :class="{ 'text-red-500 font-semibold': current.ConsecutiveFailCount }">{{ current.ConsecutiveFailCount }}</span></div>
                            <div><span class="text-muted-color">最後呼叫：</span>{{ current.LastCallTime ?? '-' }}</div>
                            <div>
                                <span class="text-muted-color">最後狀態：</span>
                                <template v-if="current.LastStatus">
                                    <Tag :value="CALL_STATUS[current.LastStatus].label" :severity="CALL_STATUS[current.LastStatus].severity" />
                                    <span class="font-mono text-xs ml-2">HTTP {{ current.LastHttpStatus }} / {{ current.LastReturnNumber }} · {{ fmtMs(current.LastDurationMs) }}</span>
                                </template>
                                <span v-else>-</span>
                            </div>
                            <div class="md:col-span-2"><span class="text-muted-color">最後訊息：</span><span class="break-all">{{ current.LastMessage ?? '-' }}</span></div>
                            <div><span class="text-muted-color">最後成功：</span>{{ current.LastSuccessTime ?? '-' }}</div>
                            <div><span class="text-muted-color">最後異動：</span>{{ current.UpdateDate }}</div>
                        </div>
                    </div>
                </TabPanel>

                <!-- 失敗通知 -->
                <TabPanel value="notify">
                    <SysFailNotifyTable v-model:rows="notifies" :failCount="current ? current.ConsecutiveFailCount : null" countRule="每次呼叫結束時更新連續失敗次數（成功歸零）；" :submitted="submitted" :error="notifyError" />
                </TabPanel>

                <!-- 執行歷程 -->
                <TabPanel v-if="!isNew" value="history">
                    <SysApiMonitorLogTable :api="api" :rows="8" />
                </TabPanel>
            </TabPanels>
        </Tabs>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>
</template>

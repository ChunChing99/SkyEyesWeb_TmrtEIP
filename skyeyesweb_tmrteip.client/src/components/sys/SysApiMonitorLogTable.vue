<script setup lang="ts">
// WEB API 執行歷程（SYS_ttApiMonitorLog）。指定 api 時只顯示該 API（編輯對話框的「執行歷程」頁籤），否則可依 API 篩選。
// 資料庫只存摘要；點「LOG」以 LogFile 開啟實體 LOG 檔內容，超過 TaskDeleteLog 保留天數者顯示「檔案已清除」。
import { ApiMonitorDemoService, CALL_STATUS, fmtMs, LOG_KEEP_DAYS, type CallStatus, type SysApiMonitorLog } from '@/pages/SYS/sysApiMonitorDemoService';
import { computed, ref, watch } from 'vue';

const props = withDefaults(defineProps<{ api?: string | null; rows?: number }>(), { api: null, rows: 15 });
/** 頁面層的 API 篩選（可由 API 清單的「歷程」按鈕帶入） */
const apiFilter = defineModel<string | null>('apiFilter', { default: null });

const statusFilter = ref<CallStatus | null>(null);
const callerFilter = ref<string | null>(null);
const keyword = ref('');

watch(
    () => props.api,
    () => {
        statusFilter.value = null;
        callerFilter.value = null;
        keyword.value = '';
    }
);

const all = computed(() => ApiMonitorDemoService.logs());
const apiOptions = computed(() => ApiMonitorDemoService.list().map((m) => ({ label: `${m.Api}　${m.ApiName}`, value: m.Api })));
const statusOptions = (Object.keys(CALL_STATUS) as CallStatus[]).map((k) => ({ label: CALL_STATUS[k].label, value: k }));
const callerOptions = computed(() => [...new Set(all.value.map((l) => l.CallerId).filter((x): x is string => !!x))].sort().map((x) => ({ label: x, value: x })));

const logs = computed(() => {
    const api = props.api ?? apiFilter.value;
    const kw = keyword.value.trim().toLowerCase();
    return all.value.filter((l) => {
        if (api && l.Api !== api) return false;
        if (statusFilter.value && l.Status !== statusFilter.value) return false;
        if (callerFilter.value && l.CallerId !== callerFilter.value) return false;
        if (kw && !`${l.Message ?? ''} ${l.TraceId ?? ''} ${l.ReturnNumber ?? ''}`.toLowerCase().includes(kw)) return false;
        return true;
    });
});

const failCount = computed(() => logs.value.filter((l) => l.Status === 'FAIL').length);

//#region 實體 LOG 檢視

const detail = ref<SysApiMonitorLog | null>(null);
const detailVisible = computed({
    get: () => detail.value !== null,
    set: (v) => {
        if (!v) detail.value = null;
    }
});
const fileExists = computed(() => (detail.value ? ApiMonitorDemoService.logFileExists(detail.value) : false));
const fileContent = computed(() => (detail.value && fileExists.value ? ApiMonitorDemoService.logFileContent(detail.value) : ''));

//#endregion
</script>

<template>
    <div class="flex flex-wrap items-center gap-3 mb-4">
        <Select v-if="!api" v-model="apiFilter" :options="apiOptions" optionLabel="label" optionValue="value" placeholder="全部 API" showClear filter class="w-64" />
        <Select v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" placeholder="全部結果" showClear class="w-32" />
        <Select v-model="callerFilter" :options="callerOptions" optionLabel="label" optionValue="value" placeholder="全部呼叫端" showClear class="w-36" />
        <IconField class="w-full md:w-64">
            <InputIcon class="pi pi-search" />
            <InputText v-model="keyword" placeholder="訊息／TraceId／代碼" class="w-full" />
        </IconField>
        <span class="text-sm text-muted-color ml-auto">
            共 {{ logs.length }} 筆<span v-if="failCount" class="text-red-500">，失敗 {{ failCount }} 筆</span>
        </span>
    </div>

    <DataTable :value="logs" dataKey="Id" size="small" stripedRows scrollable :rows="rows" paginator :rowsPerPageOptions="[rows, 50, 100]">
        <template #empty>
            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>沒有執行歷程</div>
        </template>
        <Column field="Id" header="Id" style="width: 4.5rem">
            <template #body="{ data }"><span class="font-mono text-xs text-muted-color">{{ data.Id }}</span></template>
        </Column>
        <Column v-if="!api" header="API" style="min-width: 9rem">
            <template #body="{ data }"><span class="font-mono text-sm">{{ data.Api }}</span></template>
        </Column>
        <Column header="呼叫時間" style="min-width: 10rem">
            <template #body="{ data }"><span class="text-sm">{{ data.RequestTime }}</span></template>
        </Column>
        <Column header="結果" style="min-width: 6rem">
            <template #body="{ data }"><Tag :value="CALL_STATUS[data.Status as CallStatus].label" :severity="CALL_STATUS[data.Status as CallStatus].severity" :icon="CALL_STATUS[data.Status as CallStatus].icon" /></template>
        </Column>
        <Column header="HTTP／代碼" style="min-width: 7rem">
            <template #body="{ data }">
                <span class="font-mono text-sm" :class="{ 'text-red-500': data.Status === 'FAIL' }">{{ data.HttpStatus ?? '-' }}</span>
                <span class="font-mono text-xs text-muted-color ml-2">{{ data.ReturnNumber }}</span>
            </template>
        </Column>
        <Column header="耗時" style="min-width: 5.5rem">
            <template #body="{ data }">
                <span class="text-sm" :class="{ 'text-orange-500': (data.DurationMs ?? 0) >= 10000 }">{{ fmtMs(data.DurationMs) }}</span>
            </template>
        </Column>
        <Column header="訊息" style="min-width: 16rem">
            <template #body="{ data }">
                <div v-if="data.Message" v-tooltip.top="data.Message" class="text-sm text-red-500 truncate max-w-96">{{ data.Message }}</div>
                <span v-else class="text-muted-color">-</span>
            </template>
        </Column>
        <Column header="呼叫端" style="min-width: 8rem">
            <template #body="{ data }">
                <div class="text-sm">{{ data.CallerId ?? '-' }}</div>
                <div class="font-mono text-xs text-muted-color">{{ data.ClientIp }}</div>
            </template>
        </Column>
        <Column style="width: 4rem">
            <template #body="{ data }">
                <Button v-tooltip.left="ApiMonitorDemoService.logFileExists(data) ? '檢視實體 LOG' : '實體 LOG 已清除'" icon="pi pi-file" text rounded size="small" :severity="ApiMonitorDemoService.logFileExists(data) ? 'secondary' : 'contrast'" @click="detail = data" />
            </template>
        </Column>
    </DataTable>

    <Dialog v-model:visible="detailVisible" modal :header="detail ? `執行歷程 #${detail.Id}　${detail.Api}` : ''" :style="{ width: '52rem' }" :breakpoints="{ '960px': '95vw' }">
        <template v-if="detail">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 text-sm mb-5">
                <div>
                    <div class="text-xs text-muted-color">呼叫時間</div>
                    <div>{{ detail.RequestTime }}</div>
                </div>
                <div>
                    <div class="text-xs text-muted-color">結果</div>
                    <Tag :value="CALL_STATUS[detail.Status].label" :severity="CALL_STATUS[detail.Status].severity" />
                </div>
                <div>
                    <div class="text-xs text-muted-color">HTTP／業務代碼</div>
                    <div class="font-mono">{{ detail.HttpStatus ?? '-' }} / {{ detail.ReturnNumber ?? '-' }}</div>
                </div>
                <div>
                    <div class="text-xs text-muted-color">耗時</div>
                    <div>{{ fmtMs(detail.DurationMs) }}</div>
                </div>
                <div>
                    <div class="text-xs text-muted-color">呼叫端</div>
                    <div>{{ detail.CallerId ?? '-' }} <span class="font-mono text-xs text-muted-color">{{ detail.ClientIp }}</span></div>
                </div>
                <div>
                    <div class="text-xs text-muted-color">處理主機</div>
                    <div class="font-mono text-xs">{{ detail.HostName ?? '-' }}</div>
                </div>
                <div class="col-span-2">
                    <div class="text-xs text-muted-color">TraceId</div>
                    <div class="font-mono text-xs">{{ detail.TraceId ?? '-' }}</div>
                </div>
                <div v-if="detail.Message" class="col-span-2 md:col-span-4">
                    <div class="text-xs text-muted-color">訊息摘要（資料庫，最多 500 字）</div>
                    <div class="text-red-500 break-all">{{ detail.Message }}</div>
                </div>
            </div>

            <div class="flex items-center gap-2 mb-2">
                <i class="pi pi-file text-muted-color"></i>
                <span class="font-mono text-xs break-all">{{ detail.LogFile ?? '（未寫入實體 LOG）' }}</span>
            </div>
            <pre v-if="fileExists" class="m-0 p-4 rounded-border bg-surface-100 dark:bg-surface-800 text-xs leading-relaxed overflow-auto max-h-80 whitespace-pre-wrap break-all">{{ fileContent }}</pre>
            <Message v-else severity="warn" icon="pi pi-exclamation-triangle">實體 LOG 檔已由 TaskDeleteLog 清除（保留 {{ LOG_KEEP_DAYS }} 天）；資料庫歷程摘要仍保留。</Message>
            <div class="text-xs text-muted-color mt-3">
                <i class="pi pi-info-circle mr-1"></i>Request／Response 全文、Header 與 stack trace 只寫實體 LOG，不存資料庫；DEMO 內容依歷程摘要產生，API Key 等敏感資訊於 LOG 中遮蔽。
            </div>
        </template>
    </Dialog>
</template>

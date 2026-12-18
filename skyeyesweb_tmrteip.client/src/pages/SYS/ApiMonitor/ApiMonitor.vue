<script setup lang="ts">
// WEB API 監控（DEMO）：維護 SYS_tbApiMonitor／SYS_tbApiMonitorNotify，檢視 SYS_ttApiMonitorLog。
// 只監控本系統對外提供的 API，被動記錄實際呼叫結果；詳細內容存實體 LOG，資料庫只存摘要。
// 設計見 docs/schemas/database_schema.md「WEB API 監控資料表」。
// 頁面只呈現資料與維護設定，不提供模擬呼叫；正式系統由外部系統實際呼叫時被動記錄。
// API 為被動被呼叫，狀態只有「正常／失敗」（依最後一次呼叫）；停用監控另以「監控」開關欄呈現。
// 資料來自 sysApiMonitorDemoService.ts，不串接後端。
import SysApiMonitorEditDialog from '@/components/sys/SysApiMonitorEditDialog.vue';
import SysApiMonitorLogTable from '@/components/sys/SysApiMonitorLogTable.vue';
import { ApiMonitorDemoService, ApiMonitorRuleError, CALL_STATUS, fmtAgo, fmtDateTime, fmtMs, MONITOR_STATES, userLabel, type ApiMonitorRow, type MonitorState } from '@/pages/SYS/sysApiMonitorDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();
const confirm = useConfirm();

const tab = ref('apis');
const rows = computed(() => ApiMonitorDemoService.list());
const clock = computed(() => ApiMonitorDemoService.clock());
const sent = computed(() => ApiMonitorDemoService.sent());
const logApiFilter = ref<string | null>(null);
const stateFilter = ref<MonitorState | null>(null);

const filteredRows = computed(() => (stateFilter.value ? rows.value.filter((r) => r.Enabled === 'Y' && r.state === stateFilter.value) : rows.value));

const stats = computed(() => {
    const since = fmtDateTime(clock.value - 24 * 60 * 60_000);
    const recent = ApiMonitorDemoService.logs().filter((l) => l.RequestTime >= since);
    const fail = recent.filter((l) => l.Status === 'FAIL').length;
    const count = (s: MonitorState) => rows.value.filter((r) => r.Enabled === 'Y' && r.state === s).length;
    return [
        { key: null, label: '監控中／全部', value: `${rows.value.filter((r) => r.Enabled === 'Y').length} / ${rows.value.length}`, icon: 'pi pi-server', color: 'text-blue-500' },
        { key: 'OK' as MonitorState, label: '正常', value: String(count('OK')), icon: MONITOR_STATES.OK.icon, color: 'text-green-500' },
        { key: 'FAIL' as MonitorState, label: '失敗', value: String(count('FAIL')), icon: MONITOR_STATES.FAIL.icon, color: 'text-red-500' },
        { key: null, label: '近 24 小時呼叫／失敗率', value: `${recent.length} / ${recent.length ? ((fail / recent.length) * 100).toFixed(1) : '0'}%`, icon: 'pi pi-chart-line', color: 'text-cyan-500' }
    ];
});

function filterByState(key: MonitorState | null) {
    stateFilter.value = key === null || stateFilter.value === key ? null : key;
    tab.value = 'apis';
}

//#region API 操作

const editVisible = ref(false);
const editApi = ref<string | null>(null);
const editTab = ref('general');

function openNew() {
    editApi.value = null;
    editTab.value = 'general';
    editVisible.value = true;
}

function openEdit(r: ApiMonitorRow, initialTab = 'general') {
    editApi.value = r.Api;
    editTab.value = initialTab;
    editVisible.value = true;
}

function showLogs(r: ApiMonitorRow) {
    logApiFilter.value = r.Api;
    tab.value = 'logs';
}

function toggleEnabled(r: ApiMonitorRow) {
    ApiMonitorDemoService.setEnabled(r.Api, r.Enabled !== 'Y');
    toast.add({ severity: 'info', summary: r.Enabled === 'Y' ? '已停用監控' : '已啟用監控', detail: r.Api, life: 2500 });
}

function remove(r: ApiMonitorRow) {
    confirm.require({
        header: '刪除監控 API',
        message: `確定刪除 ${r.Api}？通知對象會一併刪除（ON DELETE CASCADE）。`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            try {
                ApiMonitorDemoService.remove(r.Api);
                toast.add({ severity: 'info', summary: '已刪除', detail: r.Api, life: 2500 });
            } catch (e) {
                toast.add({ severity: 'error', summary: '無法刪除', detail: e instanceof ApiMonitorRuleError ? e.message : String(e), life: 5000 });
            }
        }
    });
}

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">WEB API 監控</div>
                <div class="text-muted-color mt-1">本系統對外提供的 API 最後執行狀態與執行歷程；只記錄實際呼叫結果，詳細內容存實體 LOG 檔（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <Button label="新增監控 API" icon="pi pi-plus" @click="openNew" />
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div
                v-for="s in stats"
                :key="s.label"
                class="flex items-center gap-3 rounded-border border p-3"
                :class="[s.key ? 'cursor-pointer hover:bg-emphasis' : '', s.key && stateFilter === s.key ? 'border-primary' : 'border-surface-200 dark:border-surface-700']"
                @click="s.key && filterByState(s.key)"
            >
                <i :class="[s.icon, s.color]" class="text-2xl"></i>
                <div class="min-w-0">
                    <div class="text-lg font-semibold leading-tight truncate">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </div>
        </div>

        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="apis"><i class="pi pi-list mr-2"></i>API 清單</Tab>
                <Tab value="logs"><i class="pi pi-history mr-2"></i>執行歷程</Tab>
                <Tab value="sent"><i class="pi pi-bell mr-2"></i>通知發送（{{ sent.length }}）</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <TabPanel value="apis">
                    <div v-if="stateFilter" class="mb-3 flex items-center gap-2 text-sm">
                        <span class="text-muted-color">篩選：</span>
                        <Tag :value="MONITOR_STATES[stateFilter].label" :severity="MONITOR_STATES[stateFilter].severity" />
                        <Button label="清除" icon="pi pi-times" text size="small" @click="stateFilter = null" />
                    </div>
                    <DataTable :value="filteredRows" dataKey="Api" stripedRows scrollable :rowClass="(r: ApiMonitorRow) => (r.Enabled === 'Y' ? '' : 'opacity-50')" @rowDblclick="(e: { data: ApiMonitorRow }) => openEdit(e.data)">
                        <template #empty>
                            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>沒有監控中的 API</div>
                        </template>
                        <Column header="監控" style="width: 5rem">
                            <template #body="{ data }">
                                <ToggleSwitch v-tooltip.top="data.Enabled === 'Y' ? '停用監控' : '啟用監控'" :modelValue="data.Enabled === 'Y'" @update:modelValue="toggleEnabled(data)" />
                            </template>
                        </Column>
                        <Column header="狀態" style="width: 8rem">
                            <template #body="{ data }">
                                <Tag v-if="data.state" :value="MONITOR_STATES[data.state as MonitorState].label" :severity="MONITOR_STATES[data.state as MonitorState].severity" :icon="MONITOR_STATES[data.state as MonitorState].icon" />
                                <span v-else class="text-muted-color">－</span>
                            </template>
                        </Column>
                        <Column header="API" style="min-width: 17rem">
                            <template #body="{ data }">
                                <a class="font-mono font-medium text-primary cursor-pointer hover:underline" @click="openEdit(data)">{{ data.Api }}</a>
                                <span class="ml-2 font-medium">{{ data.ApiName }}</span>
                                <div class="text-xs text-muted-color mt-1 font-mono">
                                    <span v-if="data.HttpMethod" class="font-semibold mr-1">{{ data.HttpMethod }}</span>{{ data.Route }}
                                    <Tag v-if="data.ModuleCode" :value="data.ModuleCode" severity="secondary" class="ml-2 text-xs! py-0!" />
                                </div>
                                <div v-if="data.Description" class="text-xs text-muted-color mt-1">{{ data.Description }}</div>
                            </template>
                        </Column>
                        <Column header="最後呼叫" style="min-width: 15rem">
                            <template #body="{ data }">
                                <template v-if="data.LastCallTime">
                                    <div class="flex items-center gap-2">
                                        <span class="text-sm">{{ data.LastCallTime }}</span>
                                        <Tag v-if="data.LastStatus" :value="CALL_STATUS[data.LastStatus as 'SUCCESS' | 'FAIL'].label" :severity="CALL_STATUS[data.LastStatus as 'SUCCESS' | 'FAIL'].severity" />
                                    </div>
                                    <div class="text-xs text-muted-color mt-1">
                                        {{ fmtAgo(data.LastCallTime, clock) }} · HTTP {{ data.LastHttpStatus }} · {{ fmtMs(data.LastDurationMs) }}
                                    </div>
                                    <div v-if="data.LastMessage" v-tooltip.top="data.LastMessage" class="text-xs text-red-500 truncate max-w-72 mt-1">{{ data.LastMessage }}</div>
                                </template>
                                <span v-else class="text-sm text-muted-color">尚未呼叫</span>
                            </template>
                        </Column>
                        <Column header="連續失敗" style="width: 6rem">
                            <template #body="{ data }">
                                <span v-if="data.ConsecutiveFailCount" class="font-semibold text-red-500">{{ data.ConsecutiveFailCount }} 次</span>
                                <span v-else class="text-muted-color">0</span>
                                <div v-if="data.ConsecutiveFailCount && data.LastSuccessTime" class="text-xs text-muted-color mt-1">最後成功 {{ fmtAgo(data.LastSuccessTime, clock) }}</div>
                            </template>
                        </Column>
                        <Column header="通知" style="width: 5rem">
                            <template #body="{ data }">
                                <a class="cursor-pointer text-sm" :class="data.notifyCount ? 'text-primary' : 'text-muted-color'" @click="openEdit(data, 'notify')">
                                    <i class="pi text-xs! mr-1" :class="data.notifyCount ? 'pi-bell' : 'pi-bell-slash'"></i>{{ data.notifyCount }} 人
                                </a>
                            </template>
                        </Column>
                        <Column style="width: 8rem">
                            <template #body="{ data }">
                                <Button v-tooltip.top="'設定'" icon="pi pi-pencil" text rounded size="small" @click="openEdit(data)" />
                                <Button v-tooltip.top="`執行歷程（${data.logCount}）`" icon="pi pi-history" text rounded size="small" severity="secondary" @click="showLogs(data)" />
                                <Button v-tooltip.top="'刪除'" icon="pi pi-trash" text rounded size="small" severity="danger" @click="remove(data)" />
                            </template>
                        </Column>
                    </DataTable>
                    <div class="text-xs text-muted-color mt-3 leading-relaxed">
                        <i class="pi pi-info-circle mr-1"></i>API 為被動被呼叫，狀態只依最後一次呼叫顯示「正常／失敗」，尚未被呼叫顯示「－」；多久沒被呼叫請看「最後呼叫」時間（呼叫頻率由外部系統決定，不判斷逾期）。停用監控的 API 以淡色顯示，不計入正常／失敗統計，呼叫也不寫入歷程。每次呼叫結束時，同一交易寫入一筆歷程並更新最後狀態與連續失敗次數（成功歸零），連續失敗次數剛好等於通知門檻時通知該人員。
                    </div>
                </TabPanel>

                <TabPanel value="logs">
                    <SysApiMonitorLogTable v-model:apiFilter="logApiFilter" />
                </TabPanel>

                <TabPanel value="sent">
                    <Message severity="info" icon="pi pi-info-circle" class="mb-4">通知發送結果不存資料庫，實際系統只寫實體 LOG；此頁籤為 DEMO 方便觀察而保留在記憶體。</Message>
                    <DataTable :value="sent" dataKey="Id" size="small" stripedRows :rows="15" paginator>
                        <template #empty>
                            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>尚無通知</div>
                        </template>
                        <Column header="時間" style="min-width: 10rem">
                            <template #body="{ data }"><span class="text-sm">{{ data.Time }}</span></template>
                        </Column>
                        <Column header="API" style="min-width: 9rem">
                            <template #body="{ data }"><span class="font-mono text-sm">{{ data.Api }}</span></template>
                        </Column>
                        <Column header="類型" style="min-width: 6rem">
                            <template #body="{ data }"><Tag :value="data.Kind === 'FAIL' ? '失敗通知' : '恢復通知'" :severity="data.Kind === 'FAIL' ? 'danger' : 'success'" /></template>
                        </Column>
                        <Column header="通知對象" style="min-width: 14rem">
                            <template #body="{ data }"><span class="text-sm">{{ userLabel(data.User_No) }}</span></template>
                        </Column>
                        <Column header="連續失敗／門檻" style="min-width: 8rem">
                            <template #body="{ data }"><span class="text-sm">{{ data.FailCount }} / {{ data.FailThreshold }}</span></template>
                        </Column>
                        <Column header="結果" style="min-width: 12rem">
                            <template #body="{ data }">
                                <Tag :value="data.Result === 'SENT' ? '已發送' : '略過'" :severity="data.Result === 'SENT' ? 'info' : 'secondary'" />
                                <div v-if="data.Reason" class="text-xs text-muted-color mt-1">{{ data.Reason }}</div>
                            </template>
                        </Column>
                    </DataTable>
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <SysApiMonitorEditDialog v-model:visible="editVisible" :api="editApi" :initialTab="editTab" />
    <ConfirmDialog />
</template>

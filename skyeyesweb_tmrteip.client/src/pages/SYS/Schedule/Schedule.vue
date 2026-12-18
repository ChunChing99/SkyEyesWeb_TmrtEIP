<script setup lang="ts">
// 排程管理（DEMO）：維護 SYS_tbSchedule／SYS_tbScheduleTrigger，檢視 SYS_ttScheduleLog，
// 仿 Windows 工作排程器，取代 BackGroundSettings.json。設計見 docs/schemas/database_schema.md「排程資料表」。
// 頁面只呈現資料與維護設定，不提供模擬時鐘、快轉或模擬故障；BackgroundWorker 依伺服器時間每分鐘輪詢執行。
// BackgroundWorker 為 IHostedService，隨應用程式啟動／停止，無法由頁面啟停，故頁面不提供服務控制。
// 失敗通知（SYS_tbScheduleNotify）：連續失敗達門檻時通知，發送結果見「通知發送」頁籤。
// 資料來自 sysScheduleDemoService.ts，不串接後端。
import SysScheduleEditDialog from '@/components/sys/SysScheduleEditDialog.vue';
import SysScheduleLogTable from '@/components/sys/SysScheduleLogTable.vue';
import { userLabel } from '@/pages/SYS/sysFailNotifyDemo';
import { describeTrigger, fmtDateTime, HEARTBEAT_MINUTES, POLL_MINUTES, RUN_RESULTS, ScheduleDemoService, ScheduleRuleError, TRIGGER_TYPES, type ScheduleRow, type TriggerType } from '@/pages/SYS/sysScheduleDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();
const confirm = useConfirm();

const tab = ref('tasks');
const rows = computed(() => ScheduleDemoService.list());
const clock = computed(() => ScheduleDemoService.clock());
const worker = computed(() => ScheduleDemoService.worker());
const logTaskFilter = ref<string | null>(null);
const sent = computed(() => ScheduleDemoService.sent());

const stats = computed(() => {
    const since = fmtDateTime(clock.value - 24 * 60 * 60_000);
    const recent = ScheduleDemoService.logs().filter((l) => l.StartTime >= since);
    const next = rows.value
        .filter((r) => r.nextRunTime)
        .sort((a, b) => (a.nextRunTime as string).localeCompare(b.nextRunTime as string))[0];
    return [
        { label: '工作（啟用／全部）', value: `${rows.value.filter((r) => r.Enabled === 'Y').length} / ${rows.value.length}`, icon: 'pi pi-list-check', color: 'text-blue-500' },
        { label: '執行中', value: String(worker.value.activeRuns), icon: 'pi pi-spin pi-cog', color: 'text-cyan-500' },
        { label: '近 24 小時失敗／逾時', value: String(recent.filter((l) => l.Status === 'FAIL' || l.Status === 'TIMEOUT').length), icon: 'pi pi-exclamation-circle', color: 'text-red-500' },
        { label: '下一個排程', value: next ? `${next.nextRunTime?.slice(11)} ${next.TaskName}` : '-', icon: 'pi pi-forward', color: 'text-green-500' }
    ];
});

//#region 工作操作

const editVisible = ref(false);
const editName = ref<string | null>(null);
const editTab = ref('general');

function openNew() {
    editName.value = null;
    editTab.value = 'general';
    editVisible.value = true;
}

function openEdit(r: ScheduleRow, initialTab = 'general') {
    editName.value = r.TaskName;
    editTab.value = initialTab;
    editVisible.value = true;
}

function showLogs(r: ScheduleRow) {
    logTaskFilter.value = r.TaskName;
    tab.value = 'logs';
}

function runNow(r: ScheduleRow) {
    ScheduleDemoService.forceRun(r.TaskName);
    toast.add({
        severity: 'info',
        summary: '已設定立即執行',
        detail: `${r.TaskName}：ForceRun='Y'，Worker 下一次輪詢（${POLL_MINUTES} 分鐘內）領取執行`,
        life: 4000
    });
}

function toggleEnabled(r: ScheduleRow) {
    ScheduleDemoService.setEnabled(r.TaskName, r.Enabled !== 'Y');
    toast.add({ severity: 'info', summary: r.Enabled === 'Y' ? '已停用' : '已啟用', detail: r.TaskName, life: 2500 });
}

function remove(r: ScheduleRow) {
    confirm.require({
        header: '刪除工作',
        message: `確定刪除工作 ${r.TaskName}？觸發程序會一併刪除（ON DELETE CASCADE）。`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            try {
                ScheduleDemoService.deleteSchedule(r.TaskName);
                toast.add({ severity: 'info', summary: '已刪除', detail: r.TaskName, life: 2500 });
            } catch (e) {
                toast.add({ severity: 'error', summary: '無法刪除', detail: e instanceof ScheduleRuleError ? e.message : String(e), life: 5000 });
            }
        }
    });
}

function triggerIcon(type: string): string {
    return TRIGGER_TYPES[type as TriggerType].icon;
}

/** 狀態欄：停用／執行中／等待立即執行／就緒 */
function statusOf(r: ScheduleRow): { label: string; severity: 'secondary' | 'info' | 'success' | 'warn' | 'contrast'; icon?: string } {
    if (r.runningCount) return { label: r.runningCount > 1 ? `執行中 ×${r.runningCount}` : '執行中', severity: 'info', icon: 'pi pi-spin pi-spinner' };
    if (r.forcePending) return { label: '等待執行', severity: 'contrast', icon: 'pi pi-hourglass' };
    if (r.Enabled !== 'Y') return { label: '已停用', severity: 'secondary' };
    return { label: '就緒', severity: 'success' };
}

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">排程管理</div>
                <div class="text-muted-color mt-1">仿 Windows 工作排程器管理 BackgroundWorker 的排程工作；設定改存資料表，修改後不需重啟服務（DEMO：資料存於前端記憶體，重新整理即還原）</div>
                <div class="text-xs text-muted-color mt-2">
                    <i class="pi pi-server text-xs! mr-1"></i>BackgroundWorker（IHostedService）· <span class="font-mono">{{ worker.hostName }}</span> · 每 {{ POLL_MINUTES }} 分鐘輪詢 · 隨應用程式啟動／停止
                </div>
            </div>
            <Button label="建立工作" icon="pi pi-plus" @click="openNew" />
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div v-for="s in stats" :key="s.label" class="flex items-center gap-3 rounded-border border border-surface-200 dark:border-surface-700 p-3">
                <i :class="[s.icon, s.color]" class="text-2xl"></i>
                <div class="min-w-0">
                    <div class="text-lg font-semibold leading-tight truncate">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </div>
        </div>

        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="tasks"><i class="pi pi-list mr-2"></i>工作清單</Tab>
                <Tab value="logs"><i class="pi pi-history mr-2"></i>執行紀錄</Tab>
                <Tab value="sent"><i class="pi pi-bell mr-2"></i>通知發送（{{ sent.length }}）</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <TabPanel value="tasks">
                    <DataTable :value="rows" dataKey="TaskName" stripedRows scrollable @rowDblclick="(e: { data: ScheduleRow }) => openEdit(e.data)">
                        <template #empty>
                            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>尚未建立排程工作</div>
                        </template>
                        <Column header="狀態" style="width: 7rem">
                            <template #body="{ data }"><Tag :value="statusOf(data).label" :severity="statusOf(data).severity" :icon="statusOf(data).icon" /></template>
                        </Column>
                        <Column header="工作" style="min-width: 16rem">
                            <template #body="{ data }">
                                <a class="font-mono font-medium text-primary cursor-pointer hover:underline" @click="openEdit(data)">{{ data.TaskName }}</a>
                                <div class="text-xs text-muted-color mt-1">{{ data.Description }}</div>
                                <div class="text-xs text-muted-color mt-1"><i class="pi pi-code text-xs! mr-1"></i>{{ data.HandlerName }}</div>
                            </template>
                        </Column>
                        <Column header="觸發程序" style="min-width: 18rem">
                            <template #body="{ data }">
                                <div v-if="!data.triggers.length" class="text-sm text-muted-color">無（僅能立即執行）</div>
                                <div v-for="t in data.triggers" :key="t.TriggerSeq" class="text-sm flex items-start gap-1" :class="{ 'text-muted-color line-through': t.Enabled !== 'Y' }">
                                    <i :class="triggerIcon(t.TriggerType)" class="text-xs! mt-1 text-muted-color"></i>
                                    <span>{{ describeTrigger(t) }}</span>
                                </div>
                            </template>
                        </Column>
                        <Column header="下次執行時間" style="min-width: 9rem">
                            <template #body="{ data }">
                                <span v-if="data.nextRunTime" class="text-sm">{{ data.nextRunTime }}</span>
                                <span v-else class="text-sm text-muted-color">{{ data.Enabled === 'Y' ? '無' : '-' }}</span>
                            </template>
                        </Column>
                        <Column header="上次執行" style="min-width: 13rem">
                            <template #body="{ data }">
                                <template v-if="data.LastRunTime">
                                    <div class="flex items-center gap-2">
                                        <span class="text-sm">{{ data.LastRunTime }}</span>
                                        <Tag v-if="data.LastRunResult" :value="RUN_RESULTS[data.LastRunResult as keyof typeof RUN_RESULTS].label" :severity="RUN_RESULTS[data.LastRunResult as keyof typeof RUN_RESULTS].severity" />
                                    </div>
                                    <div v-if="data.LastRunMessage" v-tooltip.top="data.LastRunMessage" class="text-xs text-muted-color truncate max-w-64" :class="{ 'text-red-500!': data.LastRunResult === 'FAIL' }">{{ data.LastRunMessage }}</div>
                                </template>
                                <span v-else class="text-sm text-muted-color">尚未執行</span>
                                <div v-if="data.ConsecutiveFailCount" class="text-xs text-red-500 font-semibold mt-1"><i class="pi pi-exclamation-circle text-xs! mr-1"></i>連續失敗 {{ data.ConsecutiveFailCount }} 次</div>
                            </template>
                        </Column>
                        <Column header="失敗通知" style="width: 6rem">
                            <template #body="{ data }">
                                <a class="cursor-pointer text-sm" :class="data.notifyCount ? 'text-primary' : 'text-muted-color'" @click="openEdit(data, 'notify')">
                                    <i class="pi text-xs! mr-1" :class="data.notifyCount ? 'pi-bell' : 'pi-bell-slash'"></i>{{ data.notifyCount }} 人
                                </a>
                            </template>
                        </Column>
                        <Column style="width: 13rem">
                            <template #body="{ data }">
                                <Button v-tooltip.top="'立即執行'" icon="pi pi-play" text rounded size="small" severity="success" :disabled="data.forcePending" @click="runNow(data)" />
                                <Button v-tooltip.top="'內容'" icon="pi pi-pencil" text rounded size="small" @click="openEdit(data)" />
                                <Button v-tooltip.top="'觸發程序'" icon="pi pi-clock" text rounded size="small" severity="secondary" @click="openEdit(data, 'triggers')" />
                                <Button v-tooltip.top="`執行紀錄（${data.logCount}）`" icon="pi pi-history" text rounded size="small" severity="secondary" @click="showLogs(data)" />
                                <Button v-tooltip.top="data.Enabled === 'Y' ? '停用' : '啟用'" :icon="data.Enabled === 'Y' ? 'pi pi-pause-circle' : 'pi pi-play-circle'" text rounded size="small" severity="secondary" @click="toggleEnabled(data)" />
                                <Button v-tooltip.top="'刪除'" icon="pi pi-trash" text rounded size="small" severity="danger" @click="remove(data)" />
                            </template>
                        </Column>
                    </DataTable>
                    <div class="text-xs text-muted-color mt-3 leading-relaxed">
                        <i class="pi pi-info-circle mr-1"></i>Worker 每次輪詢：領取 NextRunTime 已到的觸發程序（以 NextRunTime 樂觀更新避免多台重複領取）→「不要啟動新執行個體」的工作以 LockedBy／LockedUntil 搶鎖，搶不到記錄「略過」→ 執行後回填結果；失敗依重試設定以「失敗重試」再執行；重試用盡後的最終結果計入連續失敗次數，達通知門檻時通知設定的人員。 不限制執行時間的工作以心跳延長執行鎖（{{ HEARTBEAT_MINUTES }} 分鐘）。
                    </div>
                </TabPanel>

                <TabPanel value="logs">
                    <SysScheduleLogTable v-model:taskFilter="logTaskFilter" />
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
                        <Column header="工作" style="min-width: 9rem">
                            <template #body="{ data }"><span class="font-mono text-sm">{{ data.TaskName }}</span></template>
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

    <SysScheduleEditDialog v-model:visible="editVisible" :taskName="editName" :initialTab="editTab" />
    <ConfirmDialog />
</template>

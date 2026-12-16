<script setup lang="ts">
// 排程執行紀錄（SYS_ttScheduleLog）。指定 taskName 時只顯示該工作（工作內容的「歷程記錄」頁籤），否則可依工作篩選。
// EndTime 為 NULL 而 Worker 已無此執行個體者（停止服務時中斷）顯示為「異常中斷」。
import { ABORTED_RESULT, fmtDuration, LOG_TRIGGER_TYPES, RUN_RESULTS, ScheduleDemoService, type LogStatus, type LogTriggerType, type SysScheduleLog } from '@/pages/SYS/sysScheduleDemoService';
import { computed, ref, watch } from 'vue';

const props = withDefaults(defineProps<{ taskName?: string | null; rows?: number }>(), { taskName: null, rows: 15 });
/** 頁面層的工作篩選（可由工作清單的「歷程」按鈕帶入） */
const taskFilter = defineModel<string | null>('taskFilter', { default: null });

const clock = computed(() => ScheduleDemoService.clock());
const statusFilter = ref<LogStatus | 'ABORTED' | null>(null);
const typeFilter = ref<LogTriggerType | null>(null);
const keyword = ref('');

watch(
    () => props.taskName,
    () => {
        statusFilter.value = null;
        typeFilter.value = null;
    }
);

const taskOptions = computed(() => ScheduleDemoService.list().map((s) => ({ label: s.TaskName, value: s.TaskName })));
const statusOptions = [...(Object.keys(RUN_RESULTS) as LogStatus[]).map((k) => ({ label: RUN_RESULTS[k].label, value: k as LogStatus | 'ABORTED' })), { label: ABORTED_RESULT.label, value: 'ABORTED' as const }];
const typeOptions = (Object.keys(LOG_TRIGGER_TYPES) as LogTriggerType[]).map((k) => ({ label: LOG_TRIGGER_TYPES[k].label, value: k }));

function display(l: SysScheduleLog) {
    return ScheduleDemoService.isAborted(l) ? ABORTED_RESULT : RUN_RESULTS[l.Status];
}

const logs = computed(() => {
    const task = props.taskName ?? taskFilter.value;
    const kw = keyword.value.trim().toLowerCase();
    return ScheduleDemoService.logs().filter((l) => {
        if (task && l.TaskName !== task) return false;
        if (typeFilter.value && l.TriggerType !== typeFilter.value) return false;
        if (statusFilter.value === 'ABORTED') {
            if (!ScheduleDemoService.isAborted(l)) return false;
        } else if (statusFilter.value && (l.Status !== statusFilter.value || ScheduleDemoService.isAborted(l))) return false;
        if (kw && !(l.Message ?? '').toLowerCase().includes(kw)) return false;
        return true;
    });
});
</script>

<template>
    <div class="flex flex-wrap items-center gap-3 mb-4">
        <Select v-if="!taskName" v-model="taskFilter" :options="taskOptions" optionLabel="label" optionValue="value" placeholder="全部工作" showClear class="w-52" />
        <Select v-model="typeFilter" :options="typeOptions" optionLabel="label" optionValue="value" placeholder="全部觸發來源" showClear class="w-40" />
        <Select v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" placeholder="全部結果" showClear class="w-36" />
        <IconField class="w-full md:w-60">
            <InputIcon class="pi pi-search" />
            <InputText v-model="keyword" placeholder="訊息關鍵字" class="w-full" />
        </IconField>
        <span class="text-sm text-muted-color ml-auto">共 {{ logs.length }} 筆</span>
    </div>

    <DataTable :value="logs" dataKey="Id" size="small" stripedRows scrollable :rows="rows" paginator :rowsPerPageOptions="[rows, 50, 100]">
        <template #empty>
            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>沒有執行紀錄</div>
        </template>
        <Column field="Id" header="Id" style="width: 4.5rem">
            <template #body="{ data }"><span class="font-mono text-xs text-muted-color">{{ data.Id }}</span></template>
        </Column>
        <Column v-if="!taskName" header="工作" style="min-width: 9rem">
            <template #body="{ data }"><span class="font-mono text-sm">{{ data.TaskName }}</span></template>
        </Column>
        <Column header="觸發來源" style="min-width: 7rem">
            <template #body="{ data }">
                <Tag :value="LOG_TRIGGER_TYPES[data.TriggerType as LogTriggerType].label" :severity="LOG_TRIGGER_TYPES[data.TriggerType as LogTriggerType].severity" />
                <span v-if="data.TriggerSeq !== null" class="text-xs text-muted-color ml-1">#{{ data.TriggerSeq }}</span>
                <span v-if="data.Attempt > 1" class="text-xs text-muted-color ml-1">第 {{ data.Attempt }} 次</span>
            </template>
        </Column>
        <Column header="開始時間" style="min-width: 10rem">
            <template #body="{ data }"><span class="text-sm">{{ data.StartTime }}</span></template>
        </Column>
        <Column header="結束時間" style="min-width: 10rem">
            <template #body="{ data }"><span class="text-sm">{{ data.EndTime ?? '-' }}</span></template>
        </Column>
        <Column header="執行時間" style="min-width: 6rem">
            <template #body="{ data }">
                <span v-if="data.Status !== 'SKIPPED' && !ScheduleDemoService.isAborted(data)" class="text-sm">{{ fmtDuration(data.StartTime, data.EndTime, clock) }}</span>
                <span v-else class="text-muted-color">-</span>
            </template>
        </Column>
        <Column header="結果" style="min-width: 6.5rem">
            <template #body="{ data }"><Tag :value="display(data).label" :severity="display(data).severity" :icon="display(data).icon" /></template>
        </Column>
        <Column header="訊息" style="min-width: 18rem">
            <template #body="{ data }">
                <span class="text-sm" :class="{ 'text-red-500': data.Status === 'FAIL' }">{{ data.Message ?? (ScheduleDemoService.isAborted(data) ? '服務停止時中斷，EndTime 為 NULL' : '') }}</span>
            </template>
        </Column>
        <Column header="主機" style="min-width: 8rem">
            <template #body="{ data }"><span class="font-mono text-xs text-muted-color">{{ data.HostName }}</span></template>
        </Column>
    </DataTable>
</template>

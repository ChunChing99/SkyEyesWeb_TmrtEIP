<script setup lang="ts">
// 資源申請清單（我的申請／待我審核／總務辦理共用）；點選列開啟詳細抽屜
import { orgName, REQUEST_STATUS, RESOURCE_TYPES, ResDemoService, USAGE_MODES, userName, type ResRequest } from '@/pages/RES/resDemoService';

withDefaults(
    defineProps<{
        rows: ResRequest[];
        /** 是否顯示申請人欄（審核、總務清單用） */
        showApplicant?: boolean;
        emptyText?: string;
        actionLabel?: string;
    }>(),
    { showApplicant: false, emptyText: '目前沒有申請', actionLabel: '檢視' }
);

const emit = defineEmits<{ (e: 'open', id: number): void }>();
</script>

<template>
    <DataTable :value="rows" dataKey="Id" stripedRows scrollable :rows="8" :paginator="rows.length > 8" @rowDblclick="(e: { data: ResRequest }) => emit('open', e.data.Id)">
        <template #empty>
            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>{{ emptyText }}</div>
        </template>
        <Column header="申請單" style="min-width: 15rem">
            <template #body="{ data }">
                <div class="flex items-center gap-2">
                    <i :class="RESOURCE_TYPES[data.ResourceType as ResRequest['ResourceType']].icon" class="text-primary"></i>
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="emit('open', data.Id)">{{ ResDemoService.subject(data) }}</a>
                </div>
                <div class="text-xs text-muted-color mt-1">
                    <span class="font-mono">#{{ data.Id }}</span> · {{ RESOURCE_TYPES[data.ResourceType as ResRequest['ResourceType']].label }}／{{ USAGE_MODES[data.UsageMode as ResRequest['UsageMode']] }} · {{ data.Purpose }}
                </div>
            </template>
        </Column>
        <Column v-if="showApplicant" header="申請人" style="min-width: 8rem">
            <template #body="{ data }">
                <div>{{ userName(data.Applicant_User_No) }}</div>
                <div class="text-xs text-muted-color">{{ orgName(data.Applicant_Org_id) }}</div>
            </template>
        </Column>
        <Column header="使用時段" style="min-width: 10rem">
            <template #body="{ data }">
                <template v-if="data.StartTime">
                    <div class="text-sm">{{ data.StartTime.slice(0, 10) }}</div>
                    <div class="text-sm text-muted-color">{{ data.StartTime.slice(11) }}～{{ data.EndTime.slice(0, 10) === data.StartTime.slice(0, 10) ? data.EndTime.slice(11) : data.EndTime }}</div>
                </template>
                <span v-else class="text-muted-color text-sm">領用（無時段）</span>
            </template>
        </Column>
        <Column header="審核主管" style="min-width: 6rem">
            <template #body="{ data }"><span class="text-sm">{{ userName(data.Reviewer_User_No) }}</span></template>
        </Column>
        <Column header="狀態" style="min-width: 7rem">
            <template #body="{ data }">
                <Tag :value="REQUEST_STATUS[data.Status as ResRequest['Status']].label" :severity="REQUEST_STATUS[data.Status as ResRequest['Status']].severity" />
            </template>
        </Column>
        <Column header="送出時間" style="min-width: 8rem">
            <template #body="{ data }"><span class="text-sm text-muted-color">{{ data.insert_dt }}</span></template>
        </Column>
        <Column style="width: 6rem">
            <template #body="{ data }"><Button :label="actionLabel" size="small" outlined @click="emit('open', data.Id)" /></template>
        </Column>
    </DataTable>
</template>

<script setup lang="ts">
// 公告清單（公告管理）；點選主旨開啟詳細浮窗
import { AnnDemoService, DISPLAY_STATUS, displayStatus, TARGET_TYPES, type Announcement } from '@/pages/ANN/annDemoService';
import { orgName, userName } from '@/pages/RES/resDemoService';

withDefaults(defineProps<{ rows: Announcement[]; emptyText?: string }>(), { emptyText: '目前沒有公告' });
const emit = defineEmits<{ (e: 'open', id: string): void }>();

const isActive = (a: Announcement) => ['SCHEDULED', 'ONLINE'].includes(displayStatus(a));
</script>

<template>
    <DataTable :value="rows" dataKey="AnnouncementId" stripedRows scrollable :rows="10" :paginator="rows.length > 10" @rowDblclick="(e: { data: Announcement }) => emit('open', e.data.AnnouncementId)">
        <template #empty>
            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>{{ emptyText }}</div>
        </template>
        <Column header="公告" style="min-width: 20rem">
            <template #body="{ data }">
                <div>
                    <i v-if="data.IsTop && isActive(data)" v-tooltip.top="'置頂'" class="pi pi-thumbtack text-red-500 mr-1"></i>
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="emit('open', data.AnnouncementId)">{{ data.Subject }}</a>
                </div>
                <div class="text-xs text-muted-color mt-1">
                    <span class="font-mono">{{ data.AnnouncementId }}</span> · {{ AnnDemoService.categoryName(data.Category_id) }}
                </div>
            </template>
        </Column>
        <Column header="發布單位／發布者" style="min-width: 9rem">
            <template #body="{ data }">
                <div>{{ orgName(data.PublishOrg_id) }}</div>
                <div class="text-xs text-muted-color">{{ userName(data.Publisher_User_No) }}</div>
            </template>
        </Column>
        <Column header="對象" style="min-width: 9rem">
            <template #body="{ data }">
                <div v-for="t in AnnDemoService.getTargets(data.AnnouncementId)" :key="t.Id" class="text-sm">
                    <i :class="TARGET_TYPES[t.TargetType].icon" class="text-xs! text-muted-color mr-1"></i>{{ AnnDemoService.targetLabel(t) }}
                </div>
            </template>
        </Column>
        <Column header="上架／下架時間" style="min-width: 10rem">
            <template #body="{ data }">
                <div class="text-sm">{{ data.StartTime }}</div>
                <div class="text-sm text-muted-color">{{ data.EndTime ?? '持續上架' }}</div>
            </template>
        </Column>
        <Column header="審核主管" style="min-width: 6rem">
            <template #body="{ data }"><span class="text-sm">{{ userName(data.Reviewer_User_No) }}</span></template>
        </Column>
        <Column header="狀態" style="min-width: 6rem">
            <template #body="{ data }"><Tag :value="DISPLAY_STATUS[displayStatus(data)].label" :severity="DISPLAY_STATUS[displayStatus(data)].severity" /></template>
        </Column>
        <Column style="width: 6rem">
            <template #body="{ data }"><Button label="檢視" size="small" outlined @click="emit('open', data.AnnouncementId)" /></template>
        </Column>
    </DataTable>
</template>

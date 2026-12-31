<script setup lang="ts">
// 公告審核（公告管理頁籤）：直屬主管或其代理人審核 ANN_tbAnnouncement，結果寫入 ANN_ttAnnouncementReview。
// 按「審核」開啟詳細浮窗（AnnDetail），看過內容後核准或退回。
import { ANN_PERSONAS, AnnDemoService, DISPLAY_STATUS, displayStatus, REVIEW_ACTIONS, type Announcement } from '@/pages/ANN/annDemoService';
import { orgName, userName } from '@/pages/RES/resDemoService';
import { computed, ref, watch } from 'vue';

const emit = defineEmits<{ (e: 'open', id: string): void }>();

const pending = computed(() => AnnDemoService.pendingReview());
const reviewed = computed(() =>
    AnnDemoService.reviewedBy().map((a) => ({
        ...a,
        // 同一則可能退回後再次審核，顯示本人最後一次的決定
        decision: AnnDemoService.getReviews(a.AnnouncementId)
            .filter((r) => r.Actor_User_No === AnnDemoService.currentUser && (r.Action === 'APPROVE' || r.Action === 'RETURN'))
            .at(-1)!
    }))
);

const filter = ref<'pending' | 'done'>('pending');
const filterOptions = computed(() => [
    { label: `待審核（${pending.value.length}）`, value: 'pending' },
    { label: `我審核過的（${reviewed.value.length}）`, value: 'done' }
]);
watch(
    () => AnnDemoService.currentUser,
    () => (filter.value = 'pending')
);

/** 審核中已錯過預定時間的提醒 */
function lateNote(a: Announcement): string | null {
    if (a.EndTime && a.EndTime <= AnnDemoService.now) return '已過下架時間，核准後不會顯示';
    return a.StartTime <= AnnDemoService.now ? '已過上架時間，核准後立即上架' : null;
}

/** DEMO：目前身分沒有待審核公告時，提示可切換的審核人 */
const reviewers = computed(() =>
    ANN_PERSONAS.map((p) => ({ user: p.User_No, count: AnnDemoService.pendingReview(p.User_No).length })).filter((p) => p.count && p.user !== AnnDemoService.currentUser)
);

function switchTo(user: string) {
    AnnDemoService.currentUser = user;
}
</script>

<template>
    <div class="flex flex-wrap items-center gap-3 mb-4">
        <SelectButton v-model="filter" :options="filterOptions" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
        <span class="text-sm text-muted-color">由發布單位的直屬主管或其代理人審核；退回須填寫原因</span>
    </div>

    <DataTable v-if="filter === 'pending'" :value="pending" dataKey="AnnouncementId" stripedRows scrollable :rows="10" :paginator="pending.length > 10" @rowDblclick="(e: { data: Announcement }) => emit('open', e.data.AnnouncementId)">
        <template #empty>
            <div class="flex flex-col items-center gap-3 text-center text-muted-color py-8">
                <span><i class="pi pi-check-circle mr-2"></i>{{ userName(AnnDemoService.currentUser) }}目前沒有待審核的公告</span>
                <div v-if="reviewers.length" class="flex flex-wrap items-center justify-center gap-2">
                    <span class="text-sm">DEMO 可切換為審核人：</span>
                    <Button v-for="r in reviewers" :key="r.user" :label="`${userName(r.user)}（${r.count}）`" icon="pi pi-user-edit" size="small" outlined @click="switchTo(r.user)" />
                </div>
            </div>
        </template>
        <Column header="公告" style="min-width: 18rem">
            <template #body="{ data }">
                <a class="font-medium text-primary cursor-pointer hover:underline" @click="emit('open', data.AnnouncementId)">{{ data.Subject }}</a>
                <div class="text-xs text-muted-color mt-1"><span class="font-mono">{{ data.AnnouncementId }}</span> · {{ AnnDemoService.categoryName(data.Category_id) }}</div>
            </template>
        </Column>
        <Column header="發布單位／發布者" style="min-width: 9rem">
            <template #body="{ data }">
                <div>{{ orgName(data.PublishOrg_id) }}</div>
                <div class="text-xs text-muted-color">{{ userName(data.Publisher_User_No) }}</div>
            </template>
        </Column>
        <Column header="送審時間" style="min-width: 9rem">
            <template #body="{ data }"><span class="text-sm">{{ data.Submitted_dt }}</span></template>
        </Column>
        <Column header="預定上架" style="min-width: 11rem">
            <template #body="{ data }">
                <div class="text-sm">{{ data.StartTime }}</div>
                <div v-if="lateNote(data)" class="text-xs text-orange-500">{{ lateNote(data) }}</div>
            </template>
        </Column>
        <Column header="審核主管" style="min-width: 8rem">
            <template #body="{ data }">
                <div class="text-sm">{{ userName(data.Reviewer_User_No) }}</div>
                <Tag v-if="AnnDemoService.reviewIdentity(data)" value="由您代理" severity="info" icon="pi pi-user-edit" class="mt-1" />
            </template>
        </Column>
        <Column style="width: 7rem">
            <template #body="{ data }"><Button label="審核" icon="pi pi-pen-to-square" size="small" outlined @click="emit('open', data.AnnouncementId)" /></template>
        </Column>
    </DataTable>

    <DataTable v-else :value="reviewed" dataKey="AnnouncementId" stripedRows scrollable :rows="10" :paginator="reviewed.length > 10" @rowDblclick="(e: { data: Announcement }) => emit('open', e.data.AnnouncementId)">
        <template #empty>
            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>還沒有審核過公告</div>
        </template>
        <Column header="公告" style="min-width: 18rem">
            <template #body="{ data }">
                <a class="font-medium text-primary cursor-pointer hover:underline" @click="emit('open', data.AnnouncementId)">{{ data.Subject }}</a>
                <div class="text-xs text-muted-color mt-1"><span class="font-mono">{{ data.AnnouncementId }}</span> · {{ orgName(data.PublishOrg_id) }} {{ userName(data.Publisher_User_No) }}</div>
            </template>
        </Column>
        <Column header="我的審核" style="min-width: 14rem">
            <template #body="{ data }">
                <Tag :value="REVIEW_ACTIONS[data.decision.Action as keyof typeof REVIEW_ACTIONS].label" :severity="data.decision.Action === 'APPROVE' ? 'success' : 'danger'" />
                <span v-if="data.decision.OnBehalfOf_User_No" class="text-xs text-muted-color ml-2">代理 {{ userName(data.decision.OnBehalfOf_User_No) }}</span>
                <div v-if="data.decision.Comment" class="text-sm mt-1">{{ data.decision.Comment }}</div>
            </template>
        </Column>
        <Column header="審核時間" style="min-width: 9rem">
            <template #body="{ data }"><span class="text-sm">{{ data.decision.Action_dt }}</span></template>
        </Column>
        <Column header="目前狀態" style="min-width: 6rem">
            <template #body="{ data }"><Tag :value="DISPLAY_STATUS[displayStatus(data)].label" :severity="DISPLAY_STATUS[displayStatus(data)].severity" /></template>
        </Column>
        <Column style="width: 6rem">
            <template #body="{ data }"><Button label="檢視" size="small" outlined @click="emit('open', data.AnnouncementId)" /></template>
        </Column>
    </DataTable>
</template>

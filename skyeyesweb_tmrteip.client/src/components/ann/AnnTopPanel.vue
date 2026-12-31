<script setup lang="ts">
// 置頂與排序（ANN_tbAnnouncement.IsTop／TopOrd）：資訊處管理者可直接輸入排序數字，或拖曳調整後自動重編。
import { AnnDemoService, AnnRuleError, DISPLAY_STATUS, displayStatus, type Announcement } from '@/pages/ANN/annDemoService';
import { orgName } from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const emit = defineEmits<{ (e: 'open', id: string): void }>();
const toast = useToast();

const pinned = computed(() => AnnDemoService.toppable().filter((a) => a.IsTop));
const candidates = computed(() =>
    AnnDemoService.toppable()
        .filter((a) => !a.IsTop)
        .map((a) => ({ label: `${a.Subject}（${DISPLAY_STATUS[displayStatus(a)].label}）`, value: a.AnnouncementId }))
);
const selected = ref<string | null>(null);

/** 公告可能在畫面開啟期間到達下架時間，因此仍需處理規則錯誤 */
function run(action: () => void) {
    try {
        action();
    } catch (e) {
        if (!(e instanceof AnnRuleError)) throw e;
        toast.add({ severity: 'error', summary: '無法設定置頂', detail: e.message, life: 4000 });
    }
}

function add() {
    const id = selected.value;
    if (!id) return;
    run(() => AnnDemoService.setTop(id, true));
    selected.value = null;
}
</script>

<template>
    <div class="flex flex-wrap items-center gap-3 mb-4">
        <Select v-model="selected" :options="candidates" optionLabel="label" optionValue="value" placeholder="選擇排程中或上架的公告" aria-label="選擇要置頂的公告" class="w-full sm:w-96" />
        <Button label="加入置頂" icon="pi pi-thumbtack" :disabled="!selected" @click="add" />
        <span class="text-sm text-muted-color">拖曳或輸入數字調整，數字小的在前；未設定排序者排在後面</span>
    </div>

    <DataTable :value="pinned" dataKey="AnnouncementId" @rowReorder="(e: { value: Announcement[] }) => run(() => AnnDemoService.reorderTop(e.value.map((a) => a.AnnouncementId)))">
        <template #empty><div class="text-center text-muted-color py-8">目前沒有置頂公告</div></template>
        <Column rowReorder style="width: 3rem" />
        <Column header="排序" style="width: 9rem">
            <template #body="{ data }">
                <InputNumber :modelValue="data.TopOrd" :min="1" :max="9999" placeholder="未設定" size="small" :inputStyle="{ width: '6rem' }" :aria-label="`${data.Subject} 的排序`" @update:modelValue="(v: number | null) => run(() => AnnDemoService.setTop(data.AnnouncementId, true, v))" />
            </template>
        </Column>
        <Column header="公告" style="min-width: 18rem">
            <template #body="{ data }">
                <a class="font-medium text-primary cursor-pointer hover:underline" @click="emit('open', data.AnnouncementId)">{{ data.Subject }}</a>
                <div class="text-xs text-muted-color mt-1"><span class="font-mono">{{ data.AnnouncementId }}</span> · {{ orgName(data.PublishOrg_id) }}</div>
            </template>
        </Column>
        <Column field="StartTime" header="上架時間" style="min-width: 9rem" />
        <Column header="狀態" style="width: 6rem">
            <template #body="{ data }"><Tag :value="DISPLAY_STATUS[displayStatus(data)].label" :severity="DISPLAY_STATUS[displayStatus(data)].severity" /></template>
        </Column>
        <Column style="width: 8rem">
            <template #body="{ data }"><Button label="取消置頂" size="small" severity="secondary" outlined @click="run(() => AnnDemoService.setTop(data.AnnouncementId, false))" /></template>
        </Column>
    </DataTable>
</template>

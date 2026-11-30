<script setup lang="ts">
// 知識管理操作紀錄（KM_ttKnowledgeLog，append-only）。傳入 knowledgeId 時只顯示該知識的紀錄（知識詳細頁使用）。
import { KM_ACTIONS, KM_RESULTS, KmDemoService, userLabel, type KmAction, type KmKnowledgeLog, type KmResult } from '@/pages/KM/kmDemoService';
import { computed, ref } from 'vue';

const props = defineProps<{ knowledgeId?: string | null }>();

const keyword = ref('');
const actionFilter = ref<KmAction[]>([]);
const resultFilter = ref<KmResult | null>(null);
const expandedRows = ref<Record<number, boolean>>({});

const actionOptions = Object.entries(KM_ACTIONS).map(([value, label]) => ({ value, label: `${value}　${label}` }));
const resultOptions = Object.entries(KM_RESULTS).map(([value, r]) => ({ value, label: r.label }));

const logs = computed<KmKnowledgeLog[]>(() => {
    const k = keyword.value.trim().toLowerCase();
    return KmDemoService.getLogs()
        .filter((l) => {
            if (props.knowledgeId && l.KnowledgeId !== props.knowledgeId) return false;
            if (actionFilter.value.length && !actionFilter.value.includes(l.Action)) return false;
            if (resultFilter.value && l.Result !== resultFilter.value) return false;
            if (k && ![l.KnowledgeId, l.DocumentId, l.ActorUser_No, l.RequestId].some((x) => x?.toLowerCase().includes(k))) return false;
            return true;
        })
        .slice()
        .sort((a, b) => b.Id - a.Id);
});
</script>

<template>
    <div class="flex flex-wrap items-center gap-3 mb-4">
        <IconField v-if="!knowledgeId" class="w-full md:w-72">
            <InputIcon class="pi pi-search" />
            <InputText v-model="keyword" placeholder="知識代碼、文件編號、帳號、RequestId" class="w-full" />
        </IconField>
        <MultiSelect v-model="actionFilter" :options="actionOptions" optionLabel="label" optionValue="value" placeholder="操作類型" :maxSelectedLabels="2" selectedItemsLabel="已選 {0} 種" class="w-full md:w-60" showClear />
        <Select v-model="resultFilter" :options="resultOptions" optionLabel="label" optionValue="value" placeholder="結果" class="w-full md:w-36" showClear />
        <span class="text-sm text-muted-color ml-auto">共 {{ logs.length }} 筆 · 本表為 append-only，不可修改或刪除</span>
    </div>

    <DataTable v-model:expandedRows="expandedRows" :value="logs" dataKey="Id" size="small" stripedRows :rows="knowledgeId ? 8 : 15" paginator scrollable>
        <template #empty>
            <div class="text-center text-muted-color py-6"><i class="pi pi-inbox mr-2"></i>查無紀錄</div>
        </template>
        <Column expander style="width: 3rem" />
        <Column field="EventTime" header="時間" style="min-width: 10rem">
            <template #body="{ data }"><span class="font-mono text-sm">{{ data.EventTime }}</span></template>
        </Column>
        <Column header="操作" style="min-width: 8rem">
            <template #body="{ data }">
                <span class="font-medium">{{ KM_ACTIONS[data.Action as KmAction] }}</span>
                <div class="text-xs text-muted-color font-mono">{{ data.Action }}</div>
            </template>
        </Column>
        <Column header="結果" style="width: 6rem">
            <template #body="{ data }"><Tag :value="KM_RESULTS[data.Result as KmResult].label" :severity="KM_RESULTS[data.Result as KmResult].severity" /></template>
        </Column>
        <Column v-if="!knowledgeId" header="知識" style="min-width: 12rem">
            <template #body="{ data }">
                <span class="font-mono text-sm">{{ data.KnowledgeId ?? '-' }}</span>
                <span v-if="data.VersionNo" class="text-muted-color text-sm"> v{{ data.VersionNo }}</span>
            </template>
        </Column>
        <Column v-else header="版本" style="width: 5rem">
            <template #body="{ data }">{{ data.VersionNo ? `v${data.VersionNo}` : '-' }}</template>
        </Column>
        <Column header="附檔文件" style="min-width: 10rem">
            <template #body="{ data }"><span class="font-mono text-sm">{{ data.DocumentId ?? '-' }}</span></template>
        </Column>
        <Column header="操作者" style="min-width: 10rem">
            <template #body="{ data }">
                <span v-if="data.ActorType === 'SYSTEM'" class="text-muted-color"><i class="pi pi-cog mr-1 text-xs!"></i>系統</span>
                <span v-else class="text-sm">{{ userLabel(data.ActorUser_No) }}</span>
            </template>
        </Column>
        <Column header="來源 IP" style="min-width: 7rem">
            <template #body="{ data }"><span class="font-mono text-xs text-muted-color">{{ data.ClientIp ?? '-' }}</span></template>
        </Column>
        <template #expansion="{ data }">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm p-2">
                <div><span class="text-muted-color">ActorType：</span>{{ data.ActorType }}</div>
                <div><span class="text-muted-color">EffectiveUser_No：</span>{{ data.EffectiveUser_No ?? '-' }}</div>
                <div><span class="text-muted-color">ImpersonationId：</span>{{ data.ImpersonationId ?? '-' }}</div>
                <div><span class="text-muted-color">RequestId：</span><span class="font-mono">{{ data.RequestId ?? '-' }}</span></div>
                <div class="md:col-span-2 truncate"><span class="text-muted-color">UserAgent：</span>{{ data.UserAgent ?? '-' }}</div>
                <div class="md:col-span-2">
                    <span class="text-muted-color">Detail：</span>
                    <code v-if="data.Detail" class="font-mono text-xs bg-surface-100 dark:bg-surface-800 rounded px-2 py-1">{{ JSON.stringify(data.Detail) }}</code>
                    <span v-else>-</span>
                </div>
            </div>
        </template>
    </DataTable>
</template>

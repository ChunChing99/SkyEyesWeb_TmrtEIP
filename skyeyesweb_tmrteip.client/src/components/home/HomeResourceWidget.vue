<script setup lang="ts">
// 首頁版塊「資源申請」：快速預約入口＋我進行中的資源申請（資料來自 RES 模組 DEMO，見 pages/RES/resDemoService.ts）
import { FINAL_STATUSES, HOME_USER, REQUEST_STATUS, RESOURCE_TYPES, ResDemoService, type ResRequest } from '@/pages/RES/resDemoService';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const shortcuts: { label: string; icon: string; query: Record<string, string>; cls: string }[] = [
    { label: '會議室', icon: 'pi pi-users', query: { tab: 'booking', type: 'ROOM' }, cls: 'bg-blue-100 dark:bg-blue-400/10 text-blue-500' },
    { label: '公務車', icon: 'pi pi-car', query: { tab: 'booking', type: 'VEHICLE' }, cls: 'bg-green-100 dark:bg-green-400/10 text-green-500' },
    { label: '設備', icon: 'pi pi-desktop', query: { tab: 'booking', type: 'EQUIPMENT' }, cls: 'bg-purple-100 dark:bg-purple-400/10 text-purple-500' },
    { label: '用品領用', icon: 'pi pi-box', query: { tab: 'supply' }, cls: 'bg-orange-100 dark:bg-orange-400/10 text-orange-500' }
];

const open = computed(() =>
    ResDemoService.myRequests(HOME_USER)
        .filter((r) => !FINAL_STATUSES.includes(r.Status))
        .sort((a, b) => (a.StartTime ?? a.insert_dt).localeCompare(b.StartTime ?? b.insert_dt))
);

function when(r: ResRequest): string {
    if (!r.StartTime) return `送出 ${r.insert_dt.slice(5)}`;
    return `${r.StartTime.slice(5)}～${r.EndTime!.slice(11)}`;
}

function go(query: Record<string, string>) {
    router.push({ path: '/RES/ResourceRequest', query });
}
</script>

<template>
    <div class="card">
        <div class="flex items-center justify-between mb-4">
            <div class="font-semibold text-xl">資源申請</div>
            <Button label="全部" icon="pi pi-angle-right" iconPos="right" text size="small" @click="go({ tab: 'mine' })" />
        </div>

        <div class="grid grid-cols-4 gap-2 mb-4">
            <button
                v-for="s in shortcuts"
                :key="s.label"
                type="button"
                class="flex flex-col items-center gap-1 p-2 rounded-border cursor-pointer text-color hover:bg-emphasis transition-colors"
                @click="go(s.query)"
            >
                <span class="flex items-center justify-center w-10 h-10 rounded-full" :class="s.cls"><i :class="s.icon"></i></span>
                <span class="text-xs">{{ s.label }}</span>
            </button>
        </div>

        <div class="text-sm text-muted-color mb-2">進行中（{{ open.length }}）</div>
        <ul class="list-none p-0 m-0 flex flex-col">
            <li
                v-for="r in open.slice(0, 4)"
                :key="r.Id"
                class="flex items-center gap-3 py-2 border-t border-surface-200 dark:border-surface-700 cursor-pointer hover:bg-emphasis rounded-border px-1"
                @click="go({ tab: 'mine', id: String(r.Id) })"
            >
                <i :class="RESOURCE_TYPES[r.ResourceType].icon" class="text-primary"></i>
                <div class="flex-1 min-w-0">
                    <div class="text-sm font-medium truncate">{{ ResDemoService.subject(r) }}</div>
                    <div class="text-xs text-muted-color truncate">{{ when(r) }} · {{ r.Purpose }}</div>
                </div>
                <Tag :value="REQUEST_STATUS[r.Status].label" :severity="REQUEST_STATUS[r.Status].severity" class="shrink-0 text-xs!" />
            </li>
            <li v-if="open.length === 0" class="text-sm text-muted-color py-4 text-center border-t border-surface-200 dark:border-surface-700">目前沒有進行中的申請</li>
        </ul>
    </div>
</template>

<script setup lang="ts">
// 資源申請（DEMO）：依 docs/schemas/database_schema.md「資源管理資料表」建置。
//   資源預約：RES_tbResource（BOOKING 類）＋ 時段占用（RES_ttResourceRequest 審核中／已核准、RES_tbResourceUnavailable）。
//   用品領用：客戶 API 品項 → RES_ttResourceRequest（REQUISITION）＋ RES_ttResourceRequestItem。
//   我的申請／待我審核／總務辦理：依狀態推進「主管審核 → 總務辦理」，每次異動寫入 RES_ttResourceRequestReview。
//   暫停借用：RES_tbResourceUnavailable（總務維護）。
// 本流程不走電子簽核。DEMO 可切換身分（申請人／主管／總務）體驗完整流程；
// 資料來自 resDemoService.ts，不串接後端，重新整理頁面即還原。
// 支援 ?tab=booking|supply|mine|review|ga|unavailable、?type=ROOM|VENUE|VEHICLE|EQUIPMENT、?id={申請單號}。
import ResBookingPanel from '@/components/res/ResBookingPanel.vue';
import ResRequestDetail from '@/components/res/ResRequestDetail.vue';
import ResRequestTable from '@/components/res/ResRequestTable.vue';
import ResSupplyPanel from '@/components/res/ResSupplyPanel.vue';
import ResUnavailablePanel from '@/components/res/ResUnavailablePanel.vue';
import { FINAL_STATUSES, PERSONAS, ResDemoService, userName, type ResourceType } from '@/pages/RES/resDemoService';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

//#region DEMO 身分

const persona = computed({
    get: () => ResDemoService.currentUser,
    set: (v: string) => (ResDemoService.currentUser = v)
});
const personaOptions = PERSONAS.map((p) => ({ ...p, label: `${userName(p.User_No)}－${p.role}` }));
const isGA = computed(() => ResDemoService.isGA(persona.value));
const isManager = computed(() => ResDemoService.isManager(persona.value));

//#endregion

//#region 清單

const mine = computed(() => ResDemoService.myRequests(persona.value));
const mineFilter = ref<'open' | 'all'>('open');
const mineRows = computed(() => (mineFilter.value === 'open' ? mine.value.filter((r) => !FINAL_STATUSES.includes(r.Status)) : mine.value));

const pending = computed(() => ResDemoService.pendingReview(persona.value));
const reviewed = computed(() => ResDemoService.reviewedBy(persona.value));
const reviewFilter = ref<'pending' | 'done'>('pending');

const gaQueue = computed(() => ResDemoService.gaQueue());
const upcoming = computed(() => ResDemoService.upcomingApproved());
const gaFilter = ref<'queue' | 'upcoming'>('queue');

const summary = computed(() => [
    { label: '我的進行中申請', value: mine.value.filter((r) => !FINAL_STATUSES.includes(r.Status)).length, icon: 'pi pi-send', cls: 'text-blue-500 bg-blue-100 dark:bg-blue-400/10', tab: 'mine' },
    { label: '我的已核准預約', value: mine.value.filter((r) => r.Status === 'APPROVED').length, icon: 'pi pi-calendar-plus', cls: 'text-green-500 bg-green-100 dark:bg-green-400/10', tab: 'mine' },
    ...(isManager.value || pending.value.length ? [{ label: '待我審核', value: pending.value.length, icon: 'pi pi-pen-to-square', cls: 'text-orange-500 bg-orange-100 dark:bg-orange-400/10', tab: 'review' }] : []),
    ...(isGA.value ? [{ label: '總務待辦', value: gaQueue.value.length, icon: 'pi pi-briefcase', cls: 'text-purple-500 bg-purple-100 dark:bg-purple-400/10', tab: 'ga' }] : [])
]);

//#endregion

//#region 頁籤

const tabs = computed(() => [
    { value: 'booking', label: '資源預約', icon: 'pi pi-calendar-plus' },
    { value: 'supply', label: '用品領用', icon: 'pi pi-box' },
    { value: 'mine', label: '我的申請', icon: 'pi pi-send' },
    ...(isManager.value || pending.value.length ? [{ value: 'review', label: '待我審核', icon: 'pi pi-pen-to-square', badge: pending.value.length }] : []),
    ...(isGA.value
        ? [
              { value: 'ga', label: '總務辦理', icon: 'pi pi-briefcase', badge: gaQueue.value.length },
              { value: 'unavailable', label: '暫停借用', icon: 'pi pi-wrench' }
          ]
        : [])
]);

const queryTab = typeof route.query.tab === 'string' ? route.query.tab : '';
const tab = ref(tabs.value.some((t) => t.value === queryTab) ? queryTab : 'booking');
const bookingType = ref<ResourceType | undefined>(typeof route.query.type === 'string' ? (route.query.type as ResourceType) : undefined);

// 切換身分後，目前頁籤若不可見則回到資源預約
watch(tabs, (list) => {
    if (!list.some((t) => t.value === tab.value)) tab.value = 'booking';
});

// 從首頁等處以 query 進入（同一頁面再次導頁時也要反應）
watch(
    () => route.query,
    (q) => {
        if (typeof q.tab === 'string' && tabs.value.some((t) => t.value === q.tab)) tab.value = q.tab;
        if (typeof q.type === 'string') bookingType.value = q.type as ResourceType;
        if (typeof q.id === 'string' && ResDemoService.getRequest(Number(q.id))) openDetail(Number(q.id));
    }
);

//#endregion

//#region 詳細抽屜

const detailVisible = ref(false);
const detailId = ref<number | null>(null);

function openDetail(id: number) {
    detailId.value = id;
    detailVisible.value = true;
}

function onSubmitted(id: number) {
    openDetail(id);
}

if (typeof route.query.id === 'string' && ResDemoService.getRequest(Number(route.query.id))) openDetail(Number(route.query.id));

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">資源申請</div>
                <div class="text-muted-color mt-1">會議室、場地、公務車、設備預約與辦公用品領用；流程為「申請單位主管審核 → 總務辦理」（DEMO：資料存於前端記憶體，重新整理即還原）</div>
            </div>
            <div class="flex flex-col gap-1">
                <label class="text-xs text-muted-color"><i class="pi pi-user-edit mr-1"></i>DEMO 切換身分</label>
                <Select v-model="persona" :options="personaOptions" optionLabel="label" optionValue="User_No" class="w-full sm:w-80">
                    <template #option="{ option }">
                        <i :class="option.icon" class="mr-2 text-muted-color"></i>
                        <span>{{ userName(option.User_No) }}</span>
                        <span class="text-muted-color text-sm ml-2">{{ option.role }}</span>
                    </template>
                </Select>
            </div>
        </div>

        <!-- 統計 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <button
                v-for="s in summary"
                :key="s.label"
                type="button"
                class="flex items-center gap-3 rounded-border border border-surface-200 dark:border-surface-700 p-3 text-left hover:border-primary transition-colors cursor-pointer"
                @click="tab = s.tab"
            >
                <span class="flex items-center justify-center w-10 h-10 rounded-full shrink-0" :class="s.cls"><i :class="s.icon"></i></span>
                <div>
                    <div class="text-xl font-semibold leading-tight">{{ s.value }}</div>
                    <div class="text-xs text-muted-color">{{ s.label }}</div>
                </div>
            </button>
        </div>

        <Tabs v-model:value="tab" scrollable>
            <TabList>
                <Tab v-for="t in tabs" :key="t.value" :value="t.value">
                    <i :class="t.icon" class="mr-2"></i>{{ t.label }}
                    <Badge v-if="'badge' in t && t.badge" :value="t.badge" severity="danger" size="small" class="ml-2" />
                </Tab>
            </TabList>
            <TabPanels class="px-0!">
                <TabPanel value="booking">
                    <ResBookingPanel :key="persona" :initialType="bookingType" @submitted="onSubmitted" />
                </TabPanel>

                <TabPanel value="supply">
                    <ResSupplyPanel :key="persona" @submitted="onSubmitted" />
                </TabPanel>

                <TabPanel value="mine">
                    <div class="flex items-center justify-between gap-3 mb-4">
                        <SelectButton
                            v-model="mineFilter"
                            :options="[
                                { label: '進行中', value: 'open' },
                                { label: '全部', value: 'all' }
                            ]"
                            optionLabel="label"
                            optionValue="value"
                            :allowEmpty="false"
                            size="small"
                        />
                        <span class="text-xs text-muted-color">審核中與已核准（使用開始前）的申請可取消</span>
                    </div>
                    <ResRequestTable :rows="mineRows" emptyText="目前沒有申請" @open="openDetail" />
                </TabPanel>

                <TabPanel value="review">
                    <div class="flex items-center justify-between gap-3 mb-4">
                        <SelectButton
                            v-model="reviewFilter"
                            :options="[
                                { label: `待審核（${pending.length}）`, value: 'pending' },
                                { label: '我審核過的', value: 'done' }
                            ]"
                            optionLabel="label"
                            optionValue="value"
                            :allowEmpty="false"
                            size="small"
                        />
                        <span class="text-xs text-muted-color">申請人選定任職單位的主管審核；申請人即主管或單位未設主管時，由上層組織主管審核</span>
                    </div>
                    <ResRequestTable :rows="reviewFilter === 'pending' ? pending : reviewed" showApplicant :actionLabel="reviewFilter === 'pending' ? '審核' : '檢視'" emptyText="沒有待審核的申請" @open="openDetail" />
                </TabPanel>

                <TabPanel value="ga">
                    <div class="flex items-center justify-between gap-3 mb-4">
                        <SelectButton
                            v-model="gaFilter"
                            :options="[
                                { label: `待辦理（${gaQueue.length}）`, value: 'queue' },
                                { label: `已核准待使用（${upcoming.length}）`, value: 'upcoming' }
                            ]"
                            optionLabel="label"
                            optionValue="value"
                            :allowEmpty="false"
                            size="small"
                        />
                        <span class="text-xs text-muted-color">預約：核准安排；領用：填寫實發數量後完成發放</span>
                    </div>
                    <ResRequestTable :rows="gaFilter === 'queue' ? gaQueue : upcoming" showApplicant :actionLabel="gaFilter === 'queue' ? '辦理' : '檢視'" emptyText="沒有待辦理的申請" @open="openDetail" />
                </TabPanel>

                <TabPanel value="unavailable">
                    <ResUnavailablePanel />
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <ResRequestDetail v-model:visible="detailVisible" :requestId="detailId" />
    <ConfirmDialog />
</template>

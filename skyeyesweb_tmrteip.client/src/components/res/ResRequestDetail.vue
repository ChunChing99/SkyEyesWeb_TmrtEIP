<script setup lang="ts">
// 資源申請詳細浮窗（版面比照電子簽核 WfProcessDetail）：申請內容（RES_ttResourceRequest）、領用明細（RES_ttResourceRequestItem）、
// 審核歷程（RES_ttResourceRequestReview），以及依目前身分可執行的動作（同意／不同意／辦理完成／取消）。
import {
    orgName,
    REQUEST_STATUS,
    RESOURCE_TYPES,
    ResDemoService,
    ResRuleError,
    REVIEW_ACTIONS,
    REVIEW_STAGES,
    USAGE_MODES,
    userLabel,
    userName,
    type ResRequestReview
} from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const props = defineProps<{ requestId: number | null }>();
const visible = defineModel<boolean>('visible', { default: false });

const toast = useToast();

const req = computed(() => ResDemoService.getRequest(props.requestId));
const resource = computed(() => ResDemoService.getResource(req.value?.Resource_id ?? null));
const items = computed(() => (req.value ? ResDemoService.getItems(req.value.Id) : []));
const reviews = computed(() => (req.value ? ResDemoService.getReviews(req.value.Id) : []));
const actions = computed(() => (req.value ? ResDemoService.actionsFor(req.value) : null));

// 進度：送出 → 主管審核 → 總務辦理 → 核准／發放
const steps = computed(() => {
    const r = req.value;
    if (!r) return [];
    const finished = r.Status === 'APPROVED' || r.Status === 'ISSUED';
    const stopped = r.Status === 'REJECTED' || r.Status === 'CANCELLED';
    // 結案於中途（不同意／取消）：以最後一筆紀錄的 FromStatus 判斷停在哪一關
    const from = stopped ? reviews.value[reviews.value.length - 1]?.FromStatus : r.Status;
    const reached = from === 'GA_PROCESS' ? 2 : from === 'APPROVED' || from === 'ISSUED' ? 3 : 1;
    return ['送出申請', '主管審核', '總務辦理', r.UsageMode === 'BOOKING' ? '已核准' : '已領取'].map((label, i) => ({
        key: i,
        label,
        state: i < reached || (i === reached && finished) ? 'done' : i === reached ? (stopped ? 'stopped' : 'active') : 'todo'
    }));
});

function actionText(v: ResRequestReview): string {
    if (v.Action === 'COMPLETE') return req.value?.UsageMode === 'BOOKING' ? '總務核准預約' : '總務完成發放';
    if (v.Action === 'APPROVE') return '主管同意';
    return REVIEW_ACTIONS[v.Action];
}

function actionColor(v: ResRequestReview): string {
    return { SUBMIT: '#3b82f6', APPROVE: '#06b6d4', COMPLETE: '#22c55e', REJECT: '#ef4444', CANCEL: '#94a3b8' }[v.Action];
}

function actionIcon(v: ResRequestReview): string {
    return { SUBMIT: 'pi pi-send', APPROVE: 'pi pi-thumbs-up', COMPLETE: 'pi pi-check', REJECT: 'pi pi-times', CANCEL: 'pi pi-ban' }[v.Action];
}

//#region 動作對話框

type Mode = 'approve' | 'reject' | 'complete' | 'cancel';
const dialog = ref<{ visible: boolean; mode: Mode; comment: string; issued: Record<number, number> }>({ visible: false, mode: 'approve', comment: '', issued: {} });

const dialogTitle = computed(() => {
    const r = req.value;
    switch (dialog.value.mode) {
        case 'approve':
            return '主管同意';
        case 'reject':
            return '不同意';
        case 'complete':
            return r?.UsageMode === 'BOOKING' ? '核准預約' : '完成發放';
        case 'cancel':
            return '取消申請';
    }
    return '';
});

function openDialog(mode: Mode) {
    dialog.value = { visible: true, mode, comment: '', issued: Object.fromEntries(items.value.map((i) => [i.Id, i.Quantity])) };
}

function doAction() {
    const r = req.value;
    if (!r) return;
    const d = dialog.value;
    try {
        if (d.mode === 'approve') ResDemoService.approve(r.Id, d.comment);
        else if (d.mode === 'reject') ResDemoService.reject(r.Id, d.comment);
        else if (d.mode === 'complete') ResDemoService.complete(r.Id, d.comment, d.issued);
        else ResDemoService.cancel(r.Id, d.comment);
        d.visible = false;
        toast.add({ severity: 'success', summary: dialogTitle.value, detail: `申請單 #${r.Id}：${REQUEST_STATUS[r.Status].label}`, life: 3000 });
    } catch (e) {
        if (e instanceof ResRuleError) toast.add({ severity: 'error', summary: '無法執行', detail: e.message, life: 5000 });
        else throw e;
    }
}

//#endregion
</script>

<template>
    <Dialog v-model:visible="visible" modal maximizable dismissableMask :header="req ? `申請單 #${req.Id}` : '申請單'" :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }" :contentStyle="{ maxHeight: '75vh' }">
        <div v-if="req" class="flex flex-col gap-6">
            <!-- 標題與狀態 -->
            <div class="flex items-start gap-3">
                <span class="flex items-center justify-center w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-400/10 shrink-0">
                    <i :class="RESOURCE_TYPES[req.ResourceType].icon" class="text-primary text-xl!"></i>
                </span>
                <div class="flex-1 min-w-0">
                    <div class="text-lg font-semibold text-surface-900 dark:text-surface-0">{{ ResDemoService.subject(req) }}</div>
                    <div class="text-sm text-muted-color">{{ RESOURCE_TYPES[req.ResourceType].label }}／{{ USAGE_MODES[req.UsageMode] }} · {{ req.Purpose }}</div>
                </div>
                <Tag :value="REQUEST_STATUS[req.Status].label" :severity="REQUEST_STATUS[req.Status].severity" class="shrink-0" />
            </div>

            <!-- 進度 -->
            <div class="flex items-center">
                <template v-for="(s, i) in steps" :key="s.key">
                    <div class="flex flex-col items-center gap-1 w-16 shrink-0">
                        <span
                            class="flex items-center justify-center w-8 h-8 rounded-full text-sm border-2"
                            :class="{
                                'bg-green-500 border-green-500 text-white': s.state === 'done',
                                'border-primary text-primary bg-primary-50 dark:bg-primary-400/10': s.state === 'active',
                                'bg-red-500 border-red-500 text-white': s.state === 'stopped',
                                'border-surface-300 dark:border-surface-600 text-muted-color': s.state === 'todo'
                            }"
                        >
                            <i v-if="s.state === 'done'" class="pi pi-check text-xs!"></i>
                            <i v-else-if="s.state === 'stopped'" class="pi pi-times text-xs!"></i>
                            <template v-else>{{ i + 1 }}</template>
                        </span>
                        <span class="text-xs text-center" :class="s.state === 'todo' ? 'text-muted-color' : ''">{{ s.label }}</span>
                    </div>
                    <div v-if="i < steps.length - 1" class="flex-1 h-0.5 mb-5" :class="s.state === 'done' ? 'bg-green-500' : 'bg-surface-200 dark:bg-surface-700'"></div>
                </template>
            </div>

            <!-- 申請內容 -->
            <div class="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-sm">
                <span class="text-muted-color">申請人</span><span>{{ userLabel(req.Applicant_User_No) }}（{{ orgName(req.Applicant_Org_id) }}）</span>
                <span class="text-muted-color">審核主管</span><span>{{ userLabel(req.Reviewer_User_No) }}</span>
                <template v-if="req.UsageMode === 'BOOKING'">
                    <span class="text-muted-color">資源</span>
                    <span>
                        {{ req.ResourceName }}
                        <span v-if="resource" class="text-muted-color">· {{ resource.ResourceCode }}<template v-if="resource.Location"> · {{ resource.Location }}</template></span>
                    </span>
                    <span class="text-muted-color">使用時段</span><span class="font-medium">{{ req.StartTime }}～{{ req.EndTime?.slice(0, 10) === req.StartTime?.slice(0, 10) ? req.EndTime?.slice(11) : req.EndTime }}</span>
                    <template v-if="req.Headcount">
                        <span class="text-muted-color">使用人數</span><span>{{ req.Headcount }} 人<span v-if="resource?.Capacity" class="text-muted-color">（容量 {{ resource.Capacity }} 人）</span></span>
                    </template>
                </template>
                <span class="text-muted-color">申請事由</span><span>{{ req.Purpose }}</span>
                <template v-if="req.Remark"><span class="text-muted-color">備註</span><span class="whitespace-pre-line">{{ req.Remark }}</span></template>
                <span class="text-muted-color">送出時間</span><span>{{ req.insert_dt }}</span>
            </div>

            <!-- 領用明細 -->
            <div v-if="req.UsageMode === 'REQUISITION'">
                <div class="font-semibold mb-3"><i class="pi pi-list mr-2 text-muted-color"></i>領用明細</div>
                <DataTable :value="items" dataKey="Id" size="small">
                    <Column field="ResourceName" header="品項" />
                    <Column header="申請" style="width: 6rem">
                        <template #body="{ data }">{{ data.Quantity }} {{ data.Unit }}</template>
                    </Column>
                    <Column header="實發" style="width: 6rem">
                        <template #body="{ data }">
                            <span v-if="data.IssuedQuantity == null" class="text-muted-color">-</span>
                            <span v-else :class="{ 'text-orange-500 font-medium': data.IssuedQuantity < data.Quantity }">{{ data.IssuedQuantity }} {{ data.Unit }}</span>
                        </template>
                    </Column>
                </DataTable>
            </div>

            <!-- 審核歷程 -->
            <div>
                <div class="font-semibold mb-3"><i class="pi pi-history mr-2 text-muted-color"></i>審核歷程</div>
                <Timeline :value="reviews" class="res-timeline">
                    <template #marker="{ item }">
                        <span class="flex w-7 h-7 items-center justify-center text-white rounded-full" :style="{ backgroundColor: actionColor(item) }">
                            <i :class="actionIcon(item)" class="text-xs!"></i>
                        </span>
                    </template>
                    <template #content="{ item }">
                        <div class="mb-4">
                            <div class="font-medium">
                                {{ actionText(item) }}
                                <span class="text-muted-color font-normal text-sm">· {{ REVIEW_STAGES[item.Stage as ResRequestReview['Stage']] }} {{ userName(item.Actor_User_No) }}</span>
                            </div>
                            <div class="text-xs text-muted-color">{{ item.Action_dt }}</div>
                            <div v-if="item.Comment" class="text-sm mt-1 rounded-border bg-surface-50 dark:bg-surface-800 px-3 py-2">{{ item.Comment }}</div>
                        </div>
                    </template>
                </Timeline>
                <div v-if="req.Status === 'GA_PROCESS'" class="text-xs text-muted-color">總務辦理階段不指派個人，由具總務承辦權限者任一人處理。</div>
            </div>
        </div>

        <template v-if="req" #footer>
            <div class="flex flex-wrap justify-end gap-2 w-full">
                <Button v-if="actions?.cancel" label="取消申請" icon="pi pi-ban" severity="secondary" outlined @click="openDialog('cancel')" />
                <Button v-if="actions?.reject" label="不同意" icon="pi pi-times" severity="danger" outlined @click="openDialog('reject')" />
                <Button v-if="actions?.approve" label="同意" icon="pi pi-thumbs-up" @click="openDialog('approve')" />
                <Button v-if="actions?.complete" :label="req.UsageMode === 'BOOKING' ? '核准預約' : '完成發放'" icon="pi pi-check" severity="success" @click="openDialog('complete')" />
                <Button label="關閉" severity="secondary" text @click="visible = false" />
            </div>
        </template>
    </Dialog>

    <Dialog v-model:visible="dialog.visible" :header="dialogTitle" modal :style="{ width: '30rem' }" :breakpoints="{ '640px': '92vw' }">
        <div v-if="req" class="flex flex-col gap-4">
            <div class="text-sm text-muted-color">
                申請單 #{{ req.Id }}：{{ ResDemoService.subject(req) }}
                <template v-if="req.StartTime">（{{ req.StartTime }}～{{ req.EndTime?.slice(11) }}）</template>
            </div>

            <Message v-if="dialog.mode === 'cancel'" severity="warn" size="small">取消後即結案{{ req.UsageMode === 'BOOKING' ? '並釋放時段' : '' }}，無法復原；需要時請重新申請。</Message>
            <Message v-if="dialog.mode === 'reject'" severity="warn" size="small">不同意即結案，申請人須重新送出新申請。</Message>

            <!-- 發放：填寫實發數量 -->
            <div v-if="dialog.mode === 'complete' && req.UsageMode === 'REQUISITION'" class="flex flex-col gap-2">
                <label class="font-medium">實發數量</label>
                <div v-for="it in items" :key="it.Id" class="flex items-center gap-3">
                    <span class="flex-1 text-sm">{{ it.ResourceName }}<span class="text-muted-color">（申請 {{ it.Quantity }} {{ it.Unit }}）</span></span>
                    <InputNumber v-model="dialog.issued[it.Id]" :min="0" :max="it.Quantity" showButtons buttonLayout="horizontal" :inputStyle="{ width: '3.5rem', textAlign: 'center' }" size="small">
                        <template #incrementbuttonicon><span class="pi pi-plus" /></template>
                        <template #decrementbuttonicon><span class="pi pi-minus" /></template>
                    </InputNumber>
                </div>
                <small class="text-muted-color">缺貨可少發或填 0，並於意見說明原因；整張單都無法發放時請改用「不同意」。</small>
            </div>
            <Message v-if="dialog.mode === 'complete' && req.UsageMode === 'BOOKING'" severity="info" size="small">核准後資源行事曆上的時段將由「審核中」改為「已核准」。</Message>

            <div class="flex flex-col gap-2">
                <label class="font-medium">意見<span v-if="dialog.mode === 'reject'" class="text-red-500"> *</span></label>
                <Textarea v-model="dialog.comment" rows="3" maxlength="500" autoResize :placeholder="dialog.mode === 'reject' ? '請說明不同意的原因' : '選填'" />
            </div>
        </div>
        <template #footer>
            <Button label="返回" severity="secondary" text @click="dialog.visible = false" />
            <Button :label="'確定' + dialogTitle" :severity="dialog.mode === 'reject' ? 'danger' : dialog.mode === 'cancel' ? 'secondary' : undefined" @click="doAction" />
        </template>
    </Dialog>
</template>

<style scoped>
.res-timeline :deep(.p-timeline-event-opposite) {
    display: none;
}
</style>

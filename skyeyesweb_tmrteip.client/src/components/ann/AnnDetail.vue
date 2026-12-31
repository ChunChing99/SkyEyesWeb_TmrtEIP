<script setup lang="ts">
// 公告詳細浮窗（版面比照電子簽核 WfProcessDetail）：公告內容（ANN_tbAnnouncement）、對象（ANN_tbAnnouncementTarget）、附件、
// 點閱統計（ANN_ttAnnouncementRead）、審核歷程（ANN_ttAnnouncementReview），以及依目前身分可執行的動作。
// 在管理或審核畫面檢視不計入已讀與點閱。
import AnnContent from '@/components/ann/AnnContent.vue';
import {
    AnnDemoService,
    AnnRuleError,
    DISPLAY_STATUS,
    displayStatus,
    REVIEW_ACTIONS,
    TARGET_TYPES,
    type AnnReview
} from '@/pages/ANN/annDemoService';
import { orgName, userLabel, userName } from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ announcementId: string | null }>();
const visible = defineModel<boolean>('visible', { default: false });
const emit = defineEmits<{ (e: 'edit', id: string): void }>();

const toast = useToast();

const ann = computed(() => AnnDemoService.get(props.announcementId));
const status = computed(() => (ann.value ? displayStatus(ann.value) : null));
const targets = computed(() => (ann.value ? AnnDemoService.getTargets(ann.value.AnnouncementId) : []));
const attachments = computed(() => (ann.value ? AnnDemoService.getAttachments(ann.value.AnnouncementId) : []));
const reviews = computed(() => (ann.value ? AnnDemoService.getReviews(ann.value.AnnouncementId) : []));
const actions = computed(() => (ann.value ? AnnDemoService.actionsFor(ann.value) : null));
const onBehalfOf = computed(() => (ann.value ? AnnDemoService.reviewIdentity(ann.value) : undefined));

//#region 點閱統計

const reads = computed(() => (ann.value ? AnnDemoService.getReads(ann.value.AnnouncementId) : []));
const readStats = computed(() => {
    const audience = AnnDemoService.audience(targets.value);
    const readers = new Set(reads.value.map((r) => r.User_No));
    return [
        { label: '目前對象', value: `${audience.length} 人` },
        { label: '已讀', value: `${readers.size} 人` },
        { label: '未讀', value: `${audience.filter((u) => !readers.has(u)).length} 人` },
        { label: '總點閱', value: `${reads.value.reduce((sum, r) => sum + r.ReadCount, 0)} 次` }
    ];
});
/** 曾經核准上架才有點閱資料可看 */
const showReads = computed(() => status.value === 'ONLINE' || status.value === 'OFFLINE');

/** 下方頁籤：有點閱資料時預設「點閱統計」，否則只有「審核歷程」；每次開啟或切換公告時回到預設 */
const tab = ref<'reads' | 'reviews'>('reviews');
watch([visible, () => props.announcementId, showReads], () => (tab.value = showReads.value ? 'reads' : 'reviews'), { immediate: true });

//#endregion

function fileSize(bytes: number): string {
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const actionInfo = (r: AnnReview) => REVIEW_ACTIONS[r.Action];

//#region 動作對話框

type Mode = 'approve' | 'return' | 'reassign' | 'revoke' | 'void';
const DIALOGS: Record<Mode, { title: string; note: string; noteSeverity: 'info' | 'warn'; label: string; required?: boolean; danger?: boolean }> = {
    approve: { title: '核准公告', note: '核准後依上架時間自動顯示，內容不可再修改。', noteSeverity: 'info', label: '審核意見' },
    return: { title: '退回公告', note: '退回後由發起人修改重送，或自行作廢。', noteSeverity: 'info', label: '退回原因', required: true, danger: true },
    reassign: { title: '改派審核人', note: '原審核人無法審核時使用，改派會留下紀錄。', noteSeverity: 'info', label: '改派原因' },
    revoke: { title: '手動下架', note: '確認後立即下架，且不能重新上架；需更正時請新增一則公告重新送審。', noteSeverity: 'warn', label: '下架原因', danger: true },
    void: { title: '刪除作廢', note: '作廢後不再顯示於管理清單，也不能復原；資料與審核歷程仍會保留。', noteSeverity: 'warn', label: '作廢原因', danger: true }
};
const dialog = ref<{ visible: boolean; mode: Mode; comment: string; reviewer: string | null }>({ visible: false, mode: 'approve', comment: '', reviewer: null });
const dialogInfo = computed(() => DIALOGS[dialog.value.mode]);

function openDialog(mode: Mode) {
    dialog.value = { visible: true, mode, comment: '', reviewer: null };
}

/** 執行服務動作；違反業務規則時顯示原因並回傳 false */
function run(title: string, action: () => void): boolean {
    try {
        action();
        toast.add({ severity: 'success', summary: title, detail: ann.value?.Subject, life: 3000 });
        return true;
    } catch (e) {
        if (!(e instanceof AnnRuleError)) throw e;
        toast.add({ severity: 'error', summary: '無法執行', detail: e.message, life: 5000 });
        return false;
    }
}

function doAction() {
    const id = ann.value?.AnnouncementId;
    if (!id) return;
    const { mode, comment, reviewer } = dialog.value;
    const handlers: Record<Mode, () => void> = {
        approve: () => AnnDemoService.review(id, true, comment),
        return: () => AnnDemoService.review(id, false, comment),
        reassign: () => AnnDemoService.reassign(id, reviewer, comment),
        revoke: () => AnnDemoService.revoke(id, comment),
        void: () => AnnDemoService.voidAnnouncement(id, comment)
    };
    if (!run(`已${dialogInfo.value.title}`, handlers[mode])) return;
    dialog.value.visible = false;
    if (mode === 'void') visible.value = false;
}

function toggleTop() {
    const a = ann.value;
    if (a) run(a.IsTop ? '已取消置頂' : '已設為置頂', () => AnnDemoService.setTop(a.AnnouncementId, !a.IsTop));
}

//#endregion
</script>

<template>
    <Dialog v-model:visible="visible" modal maximizable dismissableMask :header="ann?.AnnouncementId ?? '公告'" :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }" :contentStyle="{ maxHeight: '75vh' }">
        <div v-if="ann && status" class="flex flex-col gap-6">
            <div class="flex items-start gap-3">
                <span class="flex items-center justify-center w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-400/10 shrink-0">
                    <i class="pi pi-megaphone text-primary text-xl!"></i>
                </span>
                <div class="flex-1 min-w-0">
                    <div class="text-lg font-semibold text-surface-900 dark:text-surface-0">
                        <i v-if="ann.IsTop && actions && (status === 'ONLINE' || status === 'SCHEDULED')" class="pi pi-thumbtack text-red-500 mr-1" title="置頂"></i>{{ ann.Subject }}
                    </div>
                    <div class="text-sm text-muted-color">{{ AnnDemoService.categoryName(ann.Category_id) }} · {{ orgName(ann.PublishOrg_id) }} · {{ userName(ann.Publisher_User_No) }}</div>
                </div>
                <Tag :value="DISPLAY_STATUS[status].label" :severity="DISPLAY_STATUS[status].severity" class="shrink-0" />
            </div>

            <Message v-if="ann.Status === 'RETURNED'" severity="warn"><span class="font-medium">退回原因：</span>{{ ann.ReviewComment }}</Message>
            <Message v-if="ann.Status === 'REVOKED'" severity="secondary">
                {{ ann.Revoked_dt }} 由 {{ userName(ann.Revoked_user) }} 手動下架<template v-if="ann.RevokeReason">：{{ ann.RevokeReason }}</template>
            </Message>
            <Message v-if="onBehalfOf" severity="info">您正在代理 {{ userName(onBehalfOf) }} 審核此公告</Message>

            <div class="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-sm">
                <span class="text-muted-color">公告對象</span>
                <span class="flex flex-wrap gap-2">
                    <Tag v-for="t in targets" :key="t.Id" severity="secondary" :icon="TARGET_TYPES[t.TargetType].icon" :value="AnnDemoService.targetLabel(t)" />
                </span>
                <span class="text-muted-color">上架時間</span><span>{{ ann.StartTime }}</span>
                <span class="text-muted-color">下架時間</span><span>{{ ann.EndTime ?? '持續上架' }}</span>
                <span class="text-muted-color">上架通知</span>
                <span>{{ !ann.IsNotify ? '不通知' : ann.Notified_dt ? `已於 ${ann.Notified_dt} 發送` : '上架時發送' }}</span>
                <span class="text-muted-color">審核主管</span><span>{{ userLabel(ann.Reviewer_User_No) }}</span>
                <span class="text-muted-color">送審時間</span><span>{{ ann.Submitted_dt }}</span>
            </div>

            <div>
                <div class="font-semibold mb-3"><i class="pi pi-list mr-2 text-muted-color"></i>公告內容</div>
                <AnnContent :html="ann.ContentHtml" class="rounded-border border border-surface-200 dark:border-surface-700 p-4 overflow-auto" />
            </div>

            <div v-if="attachments.length">
                <div class="font-semibold mb-3"><i class="pi pi-paperclip mr-2 text-muted-color"></i>附件</div>
                <div v-for="f in attachments" :key="f.FileName" class="flex items-center gap-2 text-sm py-1">
                    <i class="pi pi-paperclip text-muted-color"></i><span>{{ f.FileName }}</span><span class="text-muted-color">{{ fileSize(f.Size) }}</span>
                </div>
            </div>

            <Tabs v-model:value="tab">
                <TabList>
                    <Tab v-if="showReads" value="reads"><i class="pi pi-chart-bar mr-2"></i>點閱統計</Tab>
                    <Tab value="reviews"><i class="pi pi-history mr-2"></i>審核歷程</Tab>
                </TabList>
                <TabPanels class="px-0!">
                    <TabPanel v-if="showReads" value="reads">
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                            <div v-for="s in readStats" :key="s.label" class="rounded-border border border-surface-200 dark:border-surface-700 px-3 py-2">
                                <div class="font-semibold">{{ s.value }}</div>
                                <div class="text-xs text-muted-color">{{ s.label }}</div>
                            </div>
                        </div>
                        <DataTable v-if="reads.length" :value="reads" dataKey="User_No" size="small">
                            <Column header="閱讀者"><template #body="{ data }">{{ userLabel(data.User_No) }}</template></Column>
                            <Column field="ReadCount" header="次數" />
                            <Column field="FirstRead_dt" header="首次閱讀" />
                            <Column field="LastRead_dt" header="最近閱讀" />
                        </DataTable>
                    </TabPanel>
                    <TabPanel value="reviews">
                        <Timeline :value="reviews" class="ann-timeline">
                            <template #marker="{ item }">
                                <span class="flex w-7 h-7 items-center justify-center text-white rounded-full" :style="{ backgroundColor: actionInfo(item).color }"><i :class="actionInfo(item).icon" class="text-xs!"></i></span>
                            </template>
                            <template #content="{ item }">
                                <div class="mb-4">
                                    <div class="font-medium">
                                        {{ item.Action === 'SUBMIT' && item.FromStatus ? '重新送審' : actionInfo(item).label }}
                                        <span class="text-muted-color font-normal text-sm">
                                            · {{ userName(item.Actor_User_No) }}<template v-if="item.OnBehalfOf_User_No">（代理 {{ userName(item.OnBehalfOf_User_No) }}）</template>
                                            <template v-if="item.Action === 'SUBMIT' || item.Action === 'REASSIGN'"> → {{ userName(item.Reviewer_User_No) }}</template>
                                        </span>
                                    </div>
                                    <div class="text-xs text-muted-color">{{ item.Action_dt }}</div>
                                    <div v-if="item.Comment" class="text-sm mt-1 rounded-border bg-surface-50 dark:bg-surface-800 px-3 py-2">{{ item.Comment }}</div>
                                </div>
                            </template>
                        </Timeline>
                    </TabPanel>
                </TabPanels>
            </Tabs>
        </div>

        <template v-if="ann" #footer>
            <div class="flex flex-wrap justify-end gap-2 w-full">
                <Button v-if="actions?.top" :label="ann.IsTop ? '取消置頂' : '設為置頂'" icon="pi pi-thumbtack" severity="secondary" outlined @click="toggleTop" />
                <Button v-if="actions?.reassign" label="改派審核人" icon="pi pi-user-edit" severity="secondary" outlined @click="openDialog('reassign')" />
                <Button v-if="actions?.revoke" label="手動下架" icon="pi pi-eye-slash" severity="danger" outlined @click="openDialog('revoke')" />
                <Button v-if="actions?.void" label="刪除作廢" icon="pi pi-trash" severity="danger" outlined @click="openDialog('void')" />
                <Button v-if="actions?.edit" label="修改重送" icon="pi pi-pencil" @click="emit('edit', ann.AnnouncementId)" />
                <template v-if="actions?.review">
                    <Button label="退回" icon="pi pi-undo" severity="danger" outlined @click="openDialog('return')" />
                    <Button label="核准" icon="pi pi-check" @click="openDialog('approve')" />
                </template>
                <Button label="關閉" severity="secondary" text @click="visible = false" />
            </div>
        </template>
    </Dialog>

    <Dialog v-model:visible="dialog.visible" :header="dialogInfo.title" modal :style="{ width: '30rem' }" :breakpoints="{ '640px': '92vw' }">
        <div v-if="ann" class="flex flex-col gap-4">
            <div class="text-sm text-muted-color">{{ ann.AnnouncementId }}：{{ ann.Subject }}</div>
            <Message :severity="dialogInfo.noteSeverity" size="small">{{ dialogInfo.note }}</Message>
            <div v-if="dialog.mode === 'reassign'" class="flex flex-col gap-2">
                <label for="annNewReviewer" class="font-medium">新審核人 <span class="text-red-500">*</span></label>
                <Select v-model="dialog.reviewer" inputId="annNewReviewer" :options="AnnDemoService.reviewerCandidates(ann)" optionLabel="label" optionValue="value" placeholder="請選擇" />
            </div>
            <div class="flex flex-col gap-2">
                <label for="annComment" class="font-medium">{{ dialogInfo.label }}<span v-if="dialogInfo.required" class="text-red-500"> *</span></label>
                <Textarea id="annComment" v-model="dialog.comment" rows="3" :maxlength="dialog.mode === 'revoke' ? 200 : 500" autoResize :placeholder="dialogInfo.required ? '必填' : '選填'" />
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="dialog.visible = false" />
            <Button :label="`確定${dialogInfo.title}`" :severity="dialogInfo.danger ? 'danger' : undefined" @click="doAction" />
        </template>
    </Dialog>
</template>

<style scoped>
.ann-timeline :deep(.p-timeline-event-opposite) {
    display: none;
}
</style>

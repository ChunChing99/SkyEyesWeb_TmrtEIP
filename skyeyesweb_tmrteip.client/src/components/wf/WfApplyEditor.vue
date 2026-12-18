<script setup lang="ts">
// 申請單編輯對話框：
//   draft    ─ 草稿（WF_ttProcess.ProcessStatus = DRAFT）：可儲存草稿或正式送出。
//   resubmit ─ 停在發起人關卡（Initiator 正常到達，或退件至 Start／Initiator，節點為 PENDING）：修改後送出（同一交易，不支援暫存），或取消流程（WITHDRAW）。
import WfProcessForm from '@/components/wf/WfProcessForm.vue';
import { NODE_TYPES } from '@/pages/WF/wfDemoService';
import { demoUser, initiatorTask, orgName, toEditValues, userName, validateForm, WfRuleError, WfRuntimeDemoService, type FormEditValues } from '@/pages/WF/wfRuntimeDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ processId: string | null }>();
const visible = defineModel<boolean>('visible', { default: false });
const emit = defineEmits<{ (e: 'changed', id: string): void }>();

const toast = useToast();
const confirm = useConfirm();

const process = computed(() => (props.processId ? WfRuntimeDemoService.getProcess(props.processId) : undefined));
const mode = computed<'draft' | 'resubmit'>(() => (process.value?.ProcessStatus === 'DRAFT' ? 'draft' : 'resubmit'));
const version = computed(() => (process.value ? WfRuntimeDemoService.versionOf(process.value) : undefined));
/** 草稿送出時會改用目前發行版本；版本不同時提示 */
const currentVersionNo = computed(() => (process.value ? WfRuntimeDemoService.defineOf(process.value)?.VersionNo : null));
const fields = computed(() => (process.value ? WfRuntimeDemoService.fieldsOf(process.value) : []));
const user = computed(() => WfRuntimeDemoService.currentUser);

/** 目前待發起人處理的關卡；byReject=false 為「發起人處理」正常到達（非退件） */
const task = computed(() => (process.value ? initiatorTask(process.value) : null));
const byReject = computed(() => task.value?.byReject ?? false);
/** 最近一次退件事件（僅退件時顯示退件意見） */
const lastReject = computed(() => (byReject.value ? [...(process.value?.Signs ?? [])].reverse().find((s) => s.SignStatus === 'REJECT') : undefined));

const form = ref({ Subject: '', Content: '', InitiatorOrg_id: null as number | null, comment: '' });
const values = ref<FormEditValues>({});
const errors = ref<Record<string, string>>({});
const submitted = ref(false);

const orgOptions = computed(() => {
    const u = demoUser(process.value?.InitiatorUser_No ?? null);
    return u ? [{ label: orgName(u.Org_id), value: u.Org_id }] : [];
});

watch(
    () => [visible.value, props.processId],
    () => {
        const p = process.value;
        if (!visible.value || !p) return;
        form.value = { Subject: p.Subject, Content: p.Content ?? '', InitiatorOrg_id: p.InitiatorOrg_id ?? orgOptions.value[0]?.value ?? null, comment: '' };
        values.value = toEditValues(fields.value, p.FormValues);
        errors.value = {};
        submitted.value = false;
    },
    { immediate: true }
);

const flowPath = computed(() =>
    (version.value?.Nodes ?? [])
        .filter((n) => n.NodeType === 'Approve' || n.NodeType === 'Notify' || n.NodeType === 'Condition')
        .map((n) => ({ code: n.NodeCode, name: n.NodeName, icon: NODE_TYPES[n.NodeType].icon }))
);

function validate(): boolean {
    submitted.value = true;
    errors.value = validateForm(fields.value, values.value);
    return !!form.value.Subject.trim() && form.value.InitiatorOrg_id !== null && Object.keys(errors.value).length === 0;
}

function run(fn: () => void, ok: { summary: string; detail?: string; severity?: 'success' | 'info' | 'warn' }) {
    try {
        fn();
        toast.add({ severity: ok.severity ?? 'success', summary: ok.summary, detail: ok.detail ?? process.value?.Id, life: 3000 });
        emit('changed', props.processId!);
        visible.value = false;
    } catch (e) {
        toast.add({ severity: 'error', summary: '無法執行', detail: e instanceof WfRuleError ? e.message : String(e), life: 4000 });
    }
}

function saveDraft() {
    submitted.value = true;
    if (!form.value.Subject.trim()) return;
    run(() => WfRuntimeDemoService.saveDraft(props.processId!, user.value, { Subject: form.value.Subject.trim(), Content: form.value.Content.trim() || null, InitiatorOrg_id: form.value.InitiatorOrg_id, values: values.value }), { summary: '已儲存草稿', severity: 'info' });
}

function submit() {
    if (!validate()) return;
    run(
        () => {
            WfRuntimeDemoService.saveDraft(props.processId!, user.value, { Subject: form.value.Subject.trim(), Content: form.value.Content.trim() || null, InitiatorOrg_id: form.value.InitiatorOrg_id, values: values.value });
            WfRuntimeDemoService.submit(props.processId!, user.value);
        },
        { summary: '已送出簽核' }
    );
}

function resubmit() {
    if (!validate()) return;
    run(() => WfRuntimeDemoService.resubmit(props.processId!, user.value, values.value, form.value.comment.trim() || null, form.value.Subject.trim(), form.value.Content.trim() || null), { summary: byReject.value ? '已修改並重新送出' : '已送出' });
}

function cancelProcess() {
    confirm.require({
        header: '取消流程',
        message: `確定取消「${process.value?.Subject}」？取消後流程結束（已撤回），無法再重送。`,
        icon: 'pi pi-ban',
        rejectProps: { label: '返回', severity: 'secondary', text: true },
        acceptProps: { label: '取消流程', severity: 'danger' },
        accept: () => run(() => WfRuntimeDemoService.withdraw(props.processId!, user.value, form.value.comment.trim() || null), { summary: '已取消流程', severity: 'info' })
    });
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="mode === 'draft' ? '編輯申請單' : byReject ? '修改後重送' : `發起人處理：${task?.node.NodeName ?? ''}`" modal maximizable :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }">
        <div v-if="process && version" class="flex flex-col gap-5">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span class="font-semibold text-base">{{ version.ProcessName }}</span>
                <Tag :value="`v${process.DefineVersionNo}`" severity="secondary" />
                <span class="font-mono text-muted-color">{{ process.Id }}</span>
                <span class="text-muted-color">發起人：{{ userName(process.InitiatorUser_No) }}</span>
            </div>

            <Message v-if="mode === 'draft' && currentVersionNo && currentVersionNo !== process.DefineVersionNo" severity="info" icon="pi pi-info-circle">
                此流程已發行新版本 v{{ currentVersionNo }}，送出時將改用新版本的關卡與表單欄位。
            </Message>

            <Message v-if="mode === 'resubmit' && task && !byReject" severity="info" icon="pi pi-user-edit">
                流程已到達「{{ task.node.NodeName }}」，請確認或修改表單內容後送出，流程才會進入下一關；也可取消流程。
            </Message>
            <Message v-if="mode === 'resubmit' && lastReject" severity="warn" icon="pi pi-replay">
                <div class="font-medium">{{ lastReject.ActorNameSnapshot }} 於 {{ lastReject.SignTime.slice(0, 16) }} 退件</div>
                <div class="mt-1">{{ lastReject.SignComment }}</div>
            </Message>

            <div class="grid grid-cols-12 gap-4">
                <div class="col-span-12 md:col-span-8 flex flex-col gap-2">
                    <label class="font-medium">簽核主旨 <span class="text-red-500">*</span></label>
                    <InputText v-model="form.Subject" maxlength="200" :invalid="submitted && !form.Subject.trim()" />
                    <Message v-if="submitted && !form.Subject.trim()" severity="error" size="small" variant="simple">請輸入簽核主旨</Message>
                </div>
                <div class="col-span-12 md:col-span-4 flex flex-col gap-2">
                    <label class="font-medium">發起部門 <span class="text-red-500">*</span></label>
                    <Select v-model="form.InitiatorOrg_id" :options="orgOptions" optionLabel="label" optionValue="value" placeholder="請選擇任職單位" :disabled="mode === 'resubmit'" :invalid="submitted && form.InitiatorOrg_id === null" />
                    <small class="text-muted-color">主管類簽核對象以此部門解析；送出後不得變更</small>
                </div>
                <div class="col-span-12 flex flex-col gap-2">
                    <label class="font-medium">申請說明</label>
                    <Textarea v-model="form.Content" rows="2" autoResize />
                </div>
            </div>

            <div>
                <div class="font-semibold mb-3"><i class="pi pi-list mr-2 text-muted-color"></i>表單內容</div>
                <WfProcessForm v-model="values" :fields="fields" :errors="submitted ? errors : {}" />
            </div>

            <div v-if="mode === 'draft' && flowPath.length" class="rounded-border bg-surface-50 dark:bg-surface-800 px-4 py-3 text-sm">
                <div class="text-muted-color mb-2">簽核路徑（依 v{{ currentVersionNo ?? process.DefineVersionNo }} 流程設計；條件分歧依表單內容決定）</div>
                <div class="flex flex-wrap items-center gap-2">
                    <span><i class="pi pi-play-circle mr-1 text-green-600"></i>送出</span>
                    <template v-for="n in flowPath" :key="n.code">
                        <i class="pi pi-angle-right text-muted-color"></i>
                        <span><i :class="n.icon" class="mr-1 text-muted-color"></i>{{ n.name }}</span>
                    </template>
                    <i class="pi pi-angle-right text-muted-color"></i>
                    <span><i class="pi pi-flag-fill mr-1 text-red-500"></i>結案</span>
                </div>
            </div>

            <div v-if="mode === 'resubmit'" class="flex flex-col gap-2">
                <label class="font-medium">{{ byReject ? '重送說明' : '送出說明' }}</label>
                <Textarea v-model="form.comment" rows="2" maxlength="500" placeholder="說明本次修改內容（選填）" />
            </div>
        </div>

        <template #footer>
            <template v-if="mode === 'draft'">
                <Button label="關閉" severity="secondary" text @click="visible = false" />
                <Button label="儲存草稿" icon="pi pi-save" severity="secondary" outlined @click="saveDraft" />
                <Button label="送出簽核" icon="pi pi-send" @click="submit" />
            </template>
            <template v-else>
                <Button label="取消流程" icon="pi pi-ban" severity="danger" text class="mr-auto" @click="cancelProcess" />
                <Button label="關閉" severity="secondary" text @click="visible = false" />
                <Button :label="byReject ? '修改後重送' : '送出'" icon="pi pi-send" @click="resubmit" />
            </template>
        </template>
    </Dialog>
</template>

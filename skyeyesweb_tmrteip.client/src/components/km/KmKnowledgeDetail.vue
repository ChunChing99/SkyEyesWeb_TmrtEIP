<script setup lang="ts">
// 知識詳細浮窗（版面比照電子簽核 WfProcessDetail；編輯草稿時點遮罩不關閉，避免誤關）：版本歷程、草稿編輯（內容／標籤／權限／附檔）、送審，以及模擬電子簽核回寫。
// 版本內容全部掛在 KM_ttKnowledgeVersion 底下，只有 DRAFT 可編輯；其他狀態唯讀（對應 trigger 鎖定）。
import KmLogTable from '@/components/km/KmLogTable.vue';
import {
    GROUP_OPTIONS,
    KM_TARGET_TYPES,
    KmDemoService,
    KmRuleError,
    ORG_CODE_OPTIONS,
    ORG_OPTIONS,
    PERMISSION_LEVELS,
    USER_OPTIONS,
    VERSION_STATUS,
    bizDataId,
    formatFileSize,
    permissionTargetText,
    today,
    userLabel,
    type KmDraftForm,
    type KmTargetType,
    type PermissionLevel
} from '@/pages/KM/kmDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ knowledgeId: string | null }>();
const visible = defineModel<boolean>('visible', { required: true });

const toast = useToast();
const confirm = useConfirm();

const knowledge = computed(() => KmDemoService.getRows().find((r) => r.knowledge.KnowledgeId === props.knowledgeId) ?? null);
const versions = computed(() => (props.knowledgeId ? KmDemoService.getVersions(props.knowledgeId) : []));
const selectedNo = ref<number | null>(null);
const selected = computed(() => versions.value.find((v) => v.VersionNo === selectedNo.value) ?? null);
const isDraft = computed(() => selected.value?.VersionStatus === 'DRAFT');
const tab = ref('content');

// 開啟其他知識時，預設選進行中版本，否則上架版本
watch(
    () => props.knowledgeId,
    () => {
        const r = knowledge.value;
        selectedNo.value = (r?.working ?? r?.published ?? r?.shown)?.VersionNo ?? null;
        tab.value = 'content';
    },
    { immediate: true }
);

const tags = computed(() => (selected.value ? KmDemoService.getTags(selected.value.KnowledgeId, selected.value.VersionNo) : []));
const permissions = computed(() => (selected.value ? KmDemoService.getPermissions(selected.value.KnowledgeId, selected.value.VersionNo) : []));
const attachments = computed(() => (selected.value ? KmDemoService.getAttachments(selected.value.KnowledgeId, selected.value.VersionNo) : []));
const processes = computed(() => (selected.value ? KmDemoService.getProcessesOf(selected.value.KnowledgeId, selected.value.VersionNo) : []));
const submitIssues = computed(() => (selected.value && isDraft.value ? KmDemoService.submitIssues(selected.value.KnowledgeId, selected.value.VersionNo) : []));

const canCreateVersion = computed(() => !!knowledge.value?.published && !knowledge.value.working);

function orgCodeLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? (code || '不分部門');
}

//#region 草稿編輯表單

const form = ref<KmDraftForm>(emptyForm());
const snapshot = ref('');
const tagInput = ref('');

function emptyForm(): KmDraftForm {
    return { Category_id: null, TmrtProjectCode: '', Subject: '', Summary: '', VersionNote: '', StartDate: null, EndDate: null, Tags: [], Permissions: [] };
}

function loadForm() {
    const v = selected.value;
    if (!v) {
        form.value = emptyForm();
    } else {
        form.value = {
            Category_id: v.Category_id,
            TmrtProjectCode: v.TmrtProjectCode ?? '',
            Subject: v.Subject,
            Summary: v.Summary ?? '',
            VersionNote: v.VersionNote ?? '',
            StartDate: v.StartDate,
            EndDate: v.EndDate,
            Tags: [...tags.value],
            Permissions: permissions.value.map((p) => ({ TargetType: p.TargetType, User_No: p.User_No, UserGroup_id: p.UserGroup_id, Org_id: p.Org_id, PermissionLevel: p.PermissionLevel }))
        };
    }
    snapshot.value = JSON.stringify(form.value);
    tagInput.value = '';
}

watch(() => [props.knowledgeId, selectedNo.value, selected.value?.VersionStatus], loadForm, { immediate: true });

const dirty = computed(() => isDraft.value && JSON.stringify(form.value) !== snapshot.value);

const categoryOptions = computed(() =>
    KmDemoService.getCategories()
        .map((c) => ({ label: KmDemoService.categoryPath(c.Id), value: c.Id, disabled: !KmDemoService.isCategoryUsable(c.Id) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'zh-Hant'))
);

function toDate(s: string | null): Date | null {
    return s ? new Date(`${s}T00:00:00`) : null;
}

const startDate = computed<Date | null>({
    get: () => toDate(form.value.StartDate),
    set: (d) => (form.value.StartDate = d ? d.format('yyyy-MM-dd') : null)
});

const endDate = computed<Date | null>({
    get: () => toDate(form.value.EndDate),
    set: (d) => (form.value.EndDate = d ? d.format('yyyy-MM-dd') : null)
});

/** 改版且開始日期晚於今天：發行時舊版即封存，開始日期前前台不顯示 */
const startGapWarning = computed(() => !!knowledge.value?.published && !!form.value.StartDate && form.value.StartDate > today());

function addTag() {
    const t = tagInput.value.trim();
    if (t && !form.value.Tags.includes(t)) form.value.Tags.push(t.slice(0, 50));
    tagInput.value = '';
}

const targetTypeOptions = Object.entries(KM_TARGET_TYPES).map(([value, label]) => ({ value, label }));
const levelOptions = Object.entries(PERMISSION_LEVELS).map(([value, label]) => ({ value, label: `${value}　${label}` }));

function addPermission() {
    form.value.Permissions.push({ TargetType: 'ORG', User_No: null, UserGroup_id: null, Org_id: null, PermissionLevel: 'READ' });
}

function onTargetTypeChange(p: KmDraftForm['Permissions'][number], type: KmTargetType) {
    Object.assign(p, { TargetType: type, User_No: null, UserGroup_id: null, Org_id: null });
    // ALL 只可 READ
    if (type === 'ALL') p.PermissionLevel = 'READ';
}

//#endregion

//#region 動作

function run(action: () => void, summary: string, detail?: string): boolean {
    try {
        action();
        toast.add({ severity: 'success', summary, detail, life: 2500 });
        return true;
    } catch (e) {
        if (e instanceof KmRuleError) {
            toast.add({ severity: 'error', summary: '操作失敗', detail: e.message, life: 5000 });
            return false;
        }
        throw e;
    }
}

function saveDraft(): boolean {
    const v = selected.value!;
    const ok = run(() => KmDemoService.updateDraft(v.KnowledgeId, v.VersionNo, form.value), '已儲存草稿', `${v.KnowledgeId} v${v.VersionNo}`);
    if (ok) loadForm();
    return ok;
}

function submit() {
    const v = selected.value!;
    if (dirty.value && !saveDraft()) return;
    confirm.require({
        header: '送電子簽核',
        message: `送審後版本內容（含標籤、權限、附檔）將鎖定不可修改，簽核通過後才發行上架。確定送審 v${v.VersionNo}？`,
        icon: 'pi pi-send',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '送審' },
        accept: () => {
            let pid = '';
            run(() => (pid = KmDemoService.submit(v.KnowledgeId, v.VersionNo).Id), '已送審', '已建立電子簽核流程');
            if (pid) toast.add({ severity: 'info', summary: '簽核流程', detail: pid, life: 3000 });
        }
    });
}

function removeDraft() {
    const v = selected.value!;
    const neverSubmitted = !v.Process_Id;
    const onlyVersion = versions.value.length === 1;
    confirm.require({
        header: neverSubmitted ? '刪除草稿' : '放棄草稿',
        message: neverSubmitted
            ? `確定刪除 v${v.VersionNo} 草稿？標籤、權限與附檔關聯一併刪除${onlyVersion ? '；此知識僅有這個版本，知識主檔也會一併移除（DEMO）' : ''}。`
            : `此草稿曾送審（${v.Process_Id}），不可刪除；放棄後狀態改為「已放棄」（終態），保留供追溯。確定放棄？`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: neverSubmitted ? '刪除' : '放棄', severity: 'danger' },
        accept: () => {
            if (neverSubmitted) {
                const ok = run(() => KmDemoService.deleteDraft(v.KnowledgeId, v.VersionNo), '已刪除草稿');
                if (ok && onlyVersion) visible.value = false;
                else if (ok) selectedNo.value = knowledge.value?.shown.VersionNo ?? null;
            } else {
                run(() => KmDemoService.cancelDraft(v.KnowledgeId, v.VersionNo), '已放棄草稿');
            }
        }
    });
}

function createVersion() {
    const kid = props.knowledgeId!;
    let no = 0;
    if (run(() => (no = KmDemoService.createVersion(kid).VersionNo), '已建立新版本草稿', '已複製上架版本的內容、標籤、權限與附檔關聯')) selectedNo.value = no;
}

function approve() {
    const v = selected.value!;
    run(() => KmDemoService.simulateApprove(v.KnowledgeId, v.VersionNo), '簽核通過，已發行', `v${v.VersionNo} 上架；原上架版本已封存`);
}

function withdraw() {
    const v = selected.value!;
    run(() => KmDemoService.simulateWithdraw(v.KnowledgeId, v.VersionNo), '簽核已撤回', `v${v.VersionNo} 退回草稿，可修改後重新送審`);
}

function toggleEnabled() {
    const k = knowledge.value!.knowledge;
    if (!k.Enabled) {
        run(() => KmDemoService.setKnowledgeEnabled(k.KnowledgeId, true, null), '已啟用', k.KnowledgeId);
        return;
    }
    confirm.require({
        header: '停用（下架）知識',
        message: '停用後前台不可見，已發行版本與專案編碼保留；之後可再啟用。確定停用？',
        icon: 'pi pi-ban',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '停用', severity: 'danger' },
        accept: () => run(() => KmDemoService.setKnowledgeEnabled(k.KnowledgeId, false, '管理員下架'), '已停用（下架）', k.KnowledgeId)
    });
}

// 附檔上傳（DEMO：只取檔名、大小、型別，不實際上傳）
const fileInput = ref<HTMLInputElement | null>(null);
const uploadAsMain = ref(false);

function pickFile(asMain: boolean) {
    uploadAsMain.value = asMain;
    fileInput.value?.click();
}

function onFilePicked(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const v = selected.value!;
    run(() => KmDemoService.attachFile(v.KnowledgeId, v.VersionNo, { name: file.name, size: file.size, type: file.type }, uploadAsMain.value), '已加入附檔', file.name);
}

function setMain(documentId: string) {
    const v = selected.value!;
    run(() => KmDemoService.setMainDocument(v.KnowledgeId, v.VersionNo, documentId), '已設為主要文件', documentId);
}

function detach(documentId: string) {
    const v = selected.value!;
    run(() => KmDemoService.detachFile(v.KnowledgeId, v.VersionNo, documentId), '已移除附檔關聯', `${documentId}（文件本身保留）`);
}

function access(documentId: string, action: 'VIEW' | 'DOWNLOAD') {
    const v = selected.value!;
    KmDemoService.simulateAccess(v.KnowledgeId, v.VersionNo, documentId, action);
    toast.add({
        severity: 'info',
        summary: action === 'VIEW' ? '線上瀏覽（DEMO）' : '下載原始檔（DEMO）',
        detail: action === 'VIEW' ? '正式版以 Canvas 逐頁渲染並疊加閱讀者浮水印；已寫入操作紀錄 VIEW' : '已寫入操作紀錄 DOWNLOAD',
        life: 3500
    });
}

function canPreview(contentType: string | undefined): boolean {
    return !!contentType && (contentType === 'application/pdf' || contentType.startsWith('image/'));
}

//#endregion
</script>

<template>
    <Dialog v-model:visible="visible" modal maximizable :dismissableMask="!isDraft" :header="knowledge?.knowledge.KnowledgeId ?? '知識'" :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }" :contentStyle="{ maxHeight: '75vh' }">
        <template v-if="knowledge && selected">
            <!-- 標題 -->
            <div class="flex items-start gap-3 mb-4">
                <span class="flex items-center justify-center w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-400/10 shrink-0">
                    <i class="pi pi-book text-primary text-xl!"></i>
                </span>
                <div class="flex-1 min-w-0">
                    <div class="text-lg font-semibold text-surface-900 dark:text-surface-0">{{ knowledge.shown.Subject }}</div>
                    <div class="text-sm text-muted-color">{{ orgCodeLabel(knowledge.knowledge.OrgCode) }} · {{ userLabel(knowledge.knowledge.insert_user) }} · {{ knowledge.knowledge.insert_dt }} 建立</div>
                </div>
                <Tag :value="knowledge.knowledge.Enabled ? '啟用' : '已停用（下架）'" :severity="knowledge.knowledge.Enabled ? 'success' : 'danger'" class="shrink-0" />
            </div>

            <!-- 主檔資訊與知識層級操作 -->
            <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm mb-4">
                <span>
                    <span class="text-muted-color">上架版本：</span>
                    <template v-if="knowledge.knowledge.PublishedVersionNo">v{{ knowledge.knowledge.PublishedVersionNo }}</template>
                    <template v-else>尚未發行</template>
                </span>
                <span class="flex gap-2 ml-auto">
                    <Button v-if="canCreateVersion" label="建立新版本" icon="pi pi-copy" size="small" @click="createVersion" />
                    <Button
                        :label="knowledge.knowledge.Enabled ? '停用' : '啟用'"
                        :icon="knowledge.knowledge.Enabled ? 'pi pi-ban' : 'pi pi-check-circle'"
                        :severity="knowledge.knowledge.Enabled ? 'danger' : 'success'"
                        size="small"
                        outlined
                        @click="toggleEnabled"
                    />
                </span>
            </div>

            <!-- 版本歷程 -->
            <div class="flex gap-2 overflow-x-auto pb-2 mb-4">
                <button
                    v-for="v in versions"
                    :key="v.VersionNo"
                    type="button"
                    class="shrink-0 text-left rounded-border border px-3 py-2 transition-colors"
                    :class="v.VersionNo === selectedNo ? 'border-primary bg-primary-50 dark:bg-primary-400/10' : 'border-surface-200 dark:border-surface-700 hover:border-primary'"
                    @click="selectedNo = v.VersionNo"
                >
                    <div class="flex items-center gap-2">
                        <span class="font-semibold">v{{ v.VersionNo }}</span>
                        <Tag :value="VERSION_STATUS[v.VersionStatus].label" :severity="VERSION_STATUS[v.VersionStatus].severity" />
                    </div>
                    <div class="text-xs text-muted-color mt-1">{{ v.Published_dt ? `${v.Published_dt} 發行` : `${v.insert_dt} 建立` }}</div>
                </button>
            </div>

            <Tabs v-model:value="tab">
                <TabList>
                    <Tab value="content">版本內容</Tab>
                    <Tab value="process">電子簽核 <Badge v-if="processes.length" :value="processes.length" severity="secondary" class="ml-1" /></Tab>
                    <Tab value="log">操作紀錄</Tab>
                </TabList>
                <TabPanels class="px-0!">
                    <!-- 版本內容 -->
                    <TabPanel value="content">
                        <Message v-if="!isDraft" severity="secondary" icon="pi pi-lock" class="mb-4">
                            版本狀態為「{{ VERSION_STATUS[selected.VersionStatus].label }}」，內容已由資料庫 trigger 鎖定。要修改請
                            <template v-if="canCreateVersion">按「建立新版本」複製上架版本為新草稿。</template>
                            <template v-else-if="knowledge.working">至進行中的 v{{ knowledge.working.VersionNo }} 處理。</template>
                            <template v-else>先完成發行。</template>
                        </Message>
                        <Message v-else-if="selected.Process_Id" severity="warn" icon="pi pi-replay" class="mb-4">
                            此草稿曾送審（{{ selected.Process_Id }}）後被撤回，可修改後重新送審（會建立新的流程），或放棄此草稿；曾送審的草稿不可刪除。
                        </Message>

                        <!-- 草稿：可編輯 -->
                        <div v-if="isDraft" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div class="flex flex-col gap-2 md:col-span-2">
                                <label class="font-medium">主題 <span class="text-red-500">*</span></label>
                                <InputText v-model="form.Subject" maxlength="200" :invalid="!form.Subject.trim()" />
                            </div>
                            <div class="flex flex-col gap-2">
                                <label class="font-medium">分類 <span class="text-red-500">*</span></label>
                                <Select v-model="form.Category_id" :options="categoryOptions" optionLabel="label" optionValue="value" optionDisabled="disabled" filter placeholder="請選擇分類" />
                            </div>
                            <div class="flex flex-col gap-2">
                                <label class="font-medium">中捷公司專案編碼</label>
                                <InputText v-model="form.TmrtProjectCode" maxlength="30" class="font-mono uppercase" placeholder="如 TMRT-HRD-GEN-0-2045" />
                                <small class="text-muted-color">儲存時轉大寫並去除空白；同一編碼只能屬於一則知識，一經使用不再釋出。</small>
                            </div>
                            <div class="flex flex-col gap-2 md:col-span-2">
                                <label class="font-medium">主題描述</label>
                                <Textarea v-model="form.Summary" maxlength="1000" rows="3" />
                            </div>
                            <div class="flex flex-col gap-2">
                                <label class="font-medium">開始日期</label>
                                <DatePicker v-model="startDate" dateFormat="yy-mm-dd" showIcon showButtonBar :maxDate="endDate ?? undefined" placeholder="簽核通過即上架" />
                                <small class="text-muted-color">含當日起上架；空白表示簽核通過即上架。</small>
                                <small v-if="startGapWarning" class="text-orange-500">
                                    <i class="pi pi-exclamation-triangle mr-1 text-xs!"></i>本版簽核通過時，目前的上架版本即失效（封存）；本版到開始日期才在前台顯示，期間此知識前台不顯示。
                                </small>
                            </div>
                            <div class="flex flex-col gap-2">
                                <label class="font-medium">結束日期</label>
                                <DatePicker v-model="endDate" dateFormat="yy-mm-dd" showIcon showButtonBar :minDate="startDate && startDate > toDate(today())! ? startDate : toDate(today())!" placeholder="不限期" />
                                <small class="text-muted-color">含當日仍有效，隔日起前台不顯示；空白表示不限期。</small>
                            </div>
                            <div class="flex flex-col gap-2 md:col-span-2">
                                <label class="font-medium">標籤</label>
                                <InputGroup>
                                    <InputText v-model="tagInput" maxlength="50" placeholder="輸入後按 Enter" @keydown.enter.prevent="addTag" />
                                    <Button icon="pi pi-plus" severity="secondary" aria-label="加入標籤" @click="addTag" />
                                </InputGroup>
                                <div class="flex flex-wrap gap-1">
                                    <Chip v-for="(t, i) in form.Tags" :key="t" :label="t" removable @remove="form.Tags.splice(i, 1)" />
                                </div>
                            </div>
                            <div class="flex flex-col gap-2 md:col-span-2">
                                <label class="font-medium">改版說明</label>
                                <Textarea v-model="form.VersionNote" maxlength="500" rows="2" placeholder="供簽核人與讀者了解本版差異" />
                            </div>
                        </div>

                        <!-- 非草稿：唯讀 -->
                        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                            <div class="md:col-span-2"><div class="text-muted-color">主題</div><div class="font-medium text-base">{{ selected.Subject }}</div></div>
                            <div><div class="text-muted-color">分類</div>{{ KmDemoService.categoryPath(selected.Category_id) }}</div>
                            <div><div class="text-muted-color">中捷公司專案編碼</div><span class="font-mono">{{ selected.TmrtProjectCode ?? '-' }}</span></div>
                            <div class="md:col-span-2"><div class="text-muted-color">主題描述</div>{{ selected.Summary ?? '-' }}</div>
                            <div>
                                <div class="text-muted-color">上架期間</div>
                                {{ selected.StartDate ?? '簽核通過即上架' }} ～ {{ selected.EndDate ?? '不限期' }}
                                <Tag v-if="selected.StartDate && selected.StartDate > today()" value="尚未開始，前台不顯示" severity="info" class="ml-1" />
                                <Tag v-if="selected.EndDate && selected.EndDate < today()" value="已過期，前台不顯示" severity="warn" class="ml-1" />
                            </div>
                            <div>
                                <div class="text-muted-color">標籤</div>
                                <div class="flex flex-wrap gap-1 mt-1">
                                    <Chip v-for="t in tags" :key="t" :label="t" />
                                    <span v-if="!tags.length">-</span>
                                </div>
                            </div>
                            <div class="md:col-span-2"><div class="text-muted-color">改版說明</div>{{ selected.VersionNote ?? '-' }}</div>
                            <div><div class="text-muted-color">版本作者</div>{{ userLabel(selected.insert_user) }}（{{ selected.insert_dt }}）</div>
                            <div v-if="selected.Submitted_dt"><div class="text-muted-color">送審</div>{{ userLabel(selected.Submitted_user) }}（{{ selected.Submitted_dt }}）</div>
                            <div v-if="selected.Published_dt"><div class="text-muted-color">發行時間</div>{{ selected.Published_dt }}</div>
                            <div v-if="selected.Archived_dt"><div class="text-muted-color">封存時間</div>{{ selected.Archived_dt }}</div>
                        </div>

                        <!-- 附檔（DOC_ttDocumentAttachment） -->
                        <Divider />
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <div class="font-semibold"><i class="pi pi-paperclip mr-2 text-muted-color"></i>知識內容（附檔）</div>
                                <div class="text-xs text-muted-color">BizDataId：<span class="font-mono">{{ bizDataId(selected.KnowledgeId, selected.VersionNo) }}</span> · 附檔文件不做版本控制，更換內容請上傳新文件</div>
                            </div>
                            <span v-if="isDraft" class="flex gap-2">
                                <Button label="上傳主要文件" icon="pi pi-upload" size="small" @click="pickFile(true)" />
                                <Button label="上傳補充附檔" icon="pi pi-paperclip" size="small" outlined @click="pickFile(false)" />
                                <input ref="fileInput" type="file" class="hidden" @change="onFilePicked" />
                            </span>
                        </div>
                        <div class="flex flex-col gap-2">
                            <div
                                v-for="a in attachments"
                                :key="a.DocumentId"
                                class="flex flex-wrap items-center gap-3 rounded-border border px-3 py-2"
                                :class="a.DocumentId === selected.DocumentId ? 'border-primary' : 'border-surface-200 dark:border-surface-700'"
                            >
                                <i class="text-2xl!" :class="a.document?.ContentType === 'application/pdf' ? 'pi pi-file-pdf text-red-500' : a.document?.ContentType.startsWith('image/') ? 'pi pi-image text-blue-500' : 'pi pi-file text-muted-color'"></i>
                                <div class="min-w-0 flex-1">
                                    <div class="font-medium truncate">
                                        {{ a.document?.FileName ?? a.DocumentId }}
                                        <Tag v-if="a.DocumentId === selected.DocumentId" value="主要文件" class="ml-1" />
                                    </div>
                                    <div class="text-xs text-muted-color">
                                        <span class="font-mono">{{ a.DocumentId }}</span> · {{ formatFileSize(a.document?.FileSize ?? 0) }} · {{ a.Attached_dt }} {{ userLabel(a.Attached_user) }}
                                    </div>
                                </div>
                                <span class="flex gap-1">
                                    <template v-if="isDraft">
                                        <Button v-if="a.DocumentId !== selected.DocumentId" label="設為主要" size="small" text @click="setMain(a.DocumentId)" />
                                        <Button v-tooltip.top="'移除附檔關聯'" icon="pi pi-times" severity="danger" text rounded size="small" @click="detach(a.DocumentId)" />
                                    </template>
                                    <template v-else-if="selected.VersionStatus === 'PUBLISHED'">
                                        <Button v-tooltip.top="canPreview(a.document?.ContentType) ? '線上瀏覽（浮水印）' : '僅支援圖檔與 PDF 線上瀏覽'" icon="pi pi-eye" text rounded size="small" :disabled="!canPreview(a.document?.ContentType)" @click="access(a.DocumentId, 'VIEW')" />
                                        <Button v-tooltip.top="'下載原始檔（DOWNLOAD／EDIT 權限）'" icon="pi pi-download" text rounded size="small" @click="access(a.DocumentId, 'DOWNLOAD')" />
                                    </template>
                                </span>
                            </div>
                            <div v-if="!attachments.length" class="text-sm text-muted-color py-4 text-center rounded-border border border-dashed border-surface-300 dark:border-surface-600">
                                <i class="pi pi-inbox mr-2"></i>尚無附檔；送審前須上傳主要文件
                            </div>
                        </div>

                        <!-- 權限（KM_ttKnowledgeVersionPermission） -->
                        <Divider />
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div>
                                <div class="font-semibold"><i class="pi pi-lock mr-2 text-muted-color"></i>存取權限</div>
                                <div class="text-xs text-muted-color">多筆規則採 OR，無符合規則時預設拒絕；READ &lt; DOWNLOAD &lt; EDIT，高階隱含低階。{{ selected.VersionStatus === 'PUBLISHED' ? '本版已發行，權限生效中。' : '隨版本簽核，發行後才生效。' }}</div>
                            </div>
                            <Button v-if="isDraft" label="新增規則" icon="pi pi-plus" size="small" outlined @click="addPermission" />
                        </div>
                        <div v-if="isDraft" class="flex flex-col gap-2">
                            <div v-for="(p, i) in form.Permissions" :key="i" class="grid grid-cols-12 gap-2 items-center">
                                <Select :modelValue="p.TargetType" :options="targetTypeOptions" optionLabel="label" optionValue="value" class="col-span-12 sm:col-span-3" @update:modelValue="(t: KmTargetType) => onTargetTypeChange(p, t)" />
                                <div class="col-span-12 sm:col-span-5">
                                    <Select v-if="p.TargetType === 'USER'" v-model="p.User_No" :options="USER_OPTIONS" optionLabel="label" optionValue="value" filter placeholder="選擇人員" class="w-full" :invalid="!p.User_No" />
                                    <Select v-else-if="p.TargetType === 'GROUP'" v-model="p.UserGroup_id" :options="GROUP_OPTIONS" optionLabel="label" optionValue="value" placeholder="選擇群組" class="w-full" :invalid="!p.UserGroup_id" />
                                    <Select v-else-if="p.TargetType === 'ORG'" v-model="p.Org_id" :options="ORG_OPTIONS" optionLabel="label" optionValue="value" placeholder="選擇組織（含下層）" class="w-full" :invalid="!p.Org_id" />
                                    <span v-else class="text-sm text-muted-color px-2">不需指定對象（只可線上瀏覽）</span>
                                </div>
                                <Select
                                    v-model="p.PermissionLevel"
                                    :options="levelOptions.map((o) => ({ ...o, disabled: p.TargetType === 'ALL' && o.value !== 'READ' }))"
                                    optionLabel="label"
                                    optionValue="value"
                                    optionDisabled="disabled"
                                    class="col-span-10 sm:col-span-3"
                                />
                                <Button icon="pi pi-trash" severity="danger" text rounded class="col-span-2 sm:col-span-1" aria-label="刪除規則" @click="form.Permissions.splice(i, 1)" />
                            </div>
                            <div v-if="!form.Permissions.length" class="text-sm text-orange-500"><i class="pi pi-exclamation-triangle mr-1"></i>尚未設定任何權限，發行後除知識管理員外無人可見</div>
                        </div>
                        <DataTable v-else :value="permissions" size="small" dataKey="Id">
                            <template #empty><span class="text-muted-color">未設定權限</span></template>
                            <Column header="授權對象類型"><template #body="{ data }">{{ KM_TARGET_TYPES[data.TargetType as KmTargetType] }}</template></Column>
                            <Column header="對象"><template #body="{ data }">{{ permissionTargetText(data) }}</template></Column>
                            <Column header="權限層級">
                                <template #body="{ data }"><span class="font-mono text-sm mr-2">{{ data.PermissionLevel }}</span><span class="text-muted-color text-sm">{{ PERMISSION_LEVELS[data.PermissionLevel as PermissionLevel] }}</span></template>
                            </Column>
                        </DataTable>
                    </TabPanel>

                    <!-- 電子簽核 -->
                    <TabPanel value="process">
                        <div v-if="selected.VersionStatus === 'REVIEWING'" class="rounded-border border border-blue-300 bg-blue-50 dark:bg-blue-400/10 p-4 mb-4">
                            <div class="font-medium mb-1"><i class="pi pi-info-circle mr-1"></i>模擬電子簽核回寫（DEMO）</div>
                            <div class="text-sm text-muted-color mb-3">正式版由電子簽核狀態變更時，在同一交易內回寫知識版本；簽核進行中內容不可解鎖。</div>
                            <div class="flex flex-wrap gap-2">
                                <Button label="簽核通過 → 發行" icon="pi pi-check" severity="success" size="small" @click="approve" />
                                <Button label="簽核撤回 → 退回草稿" icon="pi pi-undo" severity="secondary" size="small" outlined @click="withdraw" />
                            </div>
                        </div>
                        <DataTable :value="processes" size="small" dataKey="Id">
                            <template #empty><div class="text-muted-color py-4 text-center">此版本尚未送審</div></template>
                            <Column header="流程編號">
                                <template #body="{ data }">
                                    <span class="font-mono text-sm">{{ data.Id }}</span>
                                    <Tag v-if="data.Id === selected.Process_Id" value="最後一次" severity="secondary" class="ml-2" />
                                </template>
                            </Column>
                            <Column field="Subject" header="簽核主旨" />
                            <Column header="狀態">
                                <template #body="{ data }">
                                    <Tag
                                        :value="data.ProcessStatus"
                                        :severity="data.ProcessStatus === 'APPROVED' ? 'success' : data.ProcessStatus === 'WITHDRAWN' ? 'secondary' : data.ProcessStatus === 'IN_PROGRESS' ? 'info' : 'warn'"
                                    />
                                </template>
                            </Column>
                            <Column header="送審人"><template #body="{ data }">{{ userLabel(data.InitiatorUser_No) }}</template></Column>
                            <Column field="StartTime" header="開始" />
                            <Column header="結束"><template #body="{ data }">{{ data.EndTime ?? '-' }}</template></Column>
                        </DataTable>
                        <div class="text-xs text-muted-color mt-3">
                            綁定方式：WF_ttProcess.BizTableName = 'KM_ttKnowledgeVersion'、BizDataId = '{{ bizDataId(selected.KnowledgeId, selected.VersionNo) }}'；歷次送審流程皆可依此查得。
                        </div>
                    </TabPanel>

                    <!-- 操作紀錄 -->
                    <TabPanel value="log">
                        <KmLogTable :knowledgeId="knowledge.knowledge.KnowledgeId" />
                    </TabPanel>
                </TabPanels>
            </Tabs>
        </template>

        <template v-if="knowledge && selected" #footer>
            <div class="flex flex-col gap-3 w-full">
                <div v-if="isDraft && submitIssues.length" class="text-sm text-orange-500"><i class="pi pi-exclamation-triangle mr-1"></i>送審前尚需處理：{{ submitIssues.join('、') }}</div>
                <div class="flex flex-wrap items-center justify-end gap-2">
                    <Button v-if="isDraft" :label="selected.Process_Id ? '放棄草稿' : '刪除草稿'" icon="pi pi-trash" severity="danger" text class="mr-auto" @click="removeDraft" />
                    <Tag v-if="dirty" value="尚未儲存" severity="warn" />
                    <Button label="關閉" severity="secondary" text @click="visible = false" />
                    <template v-if="isDraft">
                        <Button label="儲存草稿" icon="pi pi-save" severity="secondary" outlined :disabled="!dirty" @click="saveDraft" />
                        <Button label="送審" icon="pi pi-send" :disabled="submitIssues.length > 0 && !dirty" @click="submit" />
                    </template>
                </div>
            </div>
        </template>
    </Dialog>
</template>

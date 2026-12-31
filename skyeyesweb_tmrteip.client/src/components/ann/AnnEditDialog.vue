<script setup lang="ts">
// 公告新增／退回修改：不提供草稿，按「送出審核」才取號並寫入；關閉視窗不保留內容。
import RptHtmlEditor from '@/components/rpt/RptHtmlEditor.vue';
import {
    AnnDemoService,
    AnnRuleError,
    ATTACHMENT_EXTENSIONS,
    ATTACHMENT_MAX_MB,
    CONTENT_MAX_BYTES,
    CONTENT_MAX_MB,
    contentBytes,
    groupTargetOptions,
    ORG_TARGET_OPTIONS,
    PDF_MAX_MB,
    simulatePdfToHtml,
    TARGET_TYPES,
    USER_TARGET_OPTIONS,
    type AnnForm,
    type ContentType,
    type TargetInput,
    type TargetType
} from '@/pages/ANN/annDemoService';
import { userName } from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ announcementId: string | null }>();
const visible = defineModel<boolean>('visible', { default: false });
const emit = defineEmits<{ (e: 'submitted', id: string): void }>();

const toast = useToast();

const isNew = computed(() => !props.announcementId);
const existing = computed(() => AnnDemoService.get(props.announcementId));

const form = ref(blankForm());
const submitted = ref(false);

function blankTarget(TargetType: TargetType): TargetInput {
    return { TargetType, User_No: null, UserGroup_id: null, Org_id: null };
}

function blankForm() {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    return {
        Category_id: null as number | null,
        PublishOrg_id: AnnDemoService.publishOrgs()[0]?.value ?? null,
        Subject: '',
        ContentType: 'EDITOR' as ContentType,
        // 兩種內文方式分開保存，切換時不互相覆蓋
        editorHtml: '',
        pdfHtml: '',
        pdfName: '',
        start: start as Date | null,
        end: null as Date | null,
        IsNotify: false,
        targets: [blankTarget('ALL')],
        attachments: [] as AnnForm['attachments']
    };
}

function toDate(s: string | null): Date | null {
    return s ? new Date(s.replace(' ', 'T')) : null;
}

function toText(d: Date | null): string | null {
    return d ? d.format('yyyy-MM-dd hh:mm') : null;
}

watch(visible, (v) => {
    if (!v) return;
    submitted.value = false;
    form.value = blankForm();
    const a = existing.value;
    if (!a) return;
    Object.assign(form.value, {
        Category_id: a.Category_id,
        PublishOrg_id: a.PublishOrg_id,
        Subject: a.Subject,
        ContentType: a.ContentType,
        editorHtml: a.ContentType === 'EDITOR' ? a.ContentHtml : '',
        pdfHtml: a.ContentType === 'PDF' ? a.ContentHtml : '',
        pdfName: a.ContentType === 'PDF' ? '原內文（已轉為圖片）' : '',
        start: toDate(a.StartTime),
        end: toDate(a.EndTime),
        IsNotify: a.IsNotify,
        targets: AnnDemoService.getTargets(a.AnnouncementId).map(({ TargetType, User_No, UserGroup_id, Org_id }) => ({ TargetType, User_No, UserGroup_id, Org_id })),
        attachments: AnnDemoService.getAttachments(a.AnnouncementId).map(({ FileName, Size }) => ({ FileName, Size }))
    });
});

const orgOptions = computed(() => AnnDemoService.publishOrgs());
const reviewer = computed(() => AnnDemoService.previewReviewer(form.value.PublishOrg_id));

/** 停用的分類不可選；退回公告原本的分類若已停用，仍列出讓使用者知道需改選 */
const categoryOptions = computed(() =>
    AnnDemoService.getCategories()
        .filter((c) => c.Enabled || c.Id === existing.value?.Category_id)
        .map((c) => ({ label: c.Enabled ? c.Name : `${c.Name}（已停用）`, value: c.Id, disabled: !c.Enabled }))
);
const groupOptions = computed(() => groupTargetOptions(form.value.targets.flatMap((t) => t.UserGroup_id ?? [])));

const targetTypeOptions = Object.entries(TARGET_TYPES).map(([value, { label }]) => ({ value, label }));

function addTarget() {
    form.value.targets.push(blankTarget('ORG'));
}

const audienceCount = computed(() => AnnDemoService.audience(form.value.targets).length);

const contentHtml = computed(() => (form.value.ContentType === 'PDF' ? form.value.pdfHtml : form.value.editorHtml));
/** 內文已使用的大小：80% 起提醒，超過上限不可送審 */
const contentUsage = computed(() => {
    const bytes = contentBytes(contentHtml.value);
    const percent = (bytes / CONTENT_MAX_BYTES) * 100;
    return {
        text: bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`,
        percent,
        level: percent > 100 ? 'over' : percent >= 80 ? 'near' : 'ok'
    };
});
const periodInvalid = computed(() => !!form.value.start && !!form.value.end && form.value.end <= form.value.start);

//#region 檔案（DEMO 只取檔名與大小，不上傳）

const pdfInput = ref<HTMLInputElement | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

function pickPdf(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        toast.add({ severity: 'error', summary: '無法使用此檔案', detail: '內文只能上傳 PDF 檔', life: 4000 });
        return;
    }
    if (file.size > PDF_MAX_MB * 1024 * 1024) {
        toast.add({ severity: 'error', summary: '無法使用此檔案', detail: `「${file.name}」為 ${(file.size / 1024 / 1024).toFixed(2)} MB，PDF 不得超過 ${PDF_MAX_MB} MB`, life: 5000 });
        return;
    }
    form.value.pdfName = file.name;
    form.value.pdfHtml = simulatePdfToHtml(file.name);
}

function pickFiles(e: Event) {
    const input = e.target as HTMLInputElement;
    for (const file of input.files ?? []) {
        const item = { FileName: file.name, Size: file.size };
        const problem = form.value.attachments.some((f) => f.FileName === file.name) ? `「${file.name}」已在清單中` : AnnDemoService.checkAttachment(item);
        if (problem) toast.add({ severity: 'error', summary: '無法加入附件', detail: problem, life: 5000 });
        else form.value.attachments.push(item);
    }
    input.value = '';
}

//#endregion

function submit() {
    submitted.value = true;
    const f = form.value;
    try {
        const a = AnnDemoService.submit(
            {
                Category_id: f.Category_id,
                PublishOrg_id: f.PublishOrg_id,
                Subject: f.Subject,
                ContentType: f.ContentType,
                ContentHtml: contentHtml.value,
                StartTime: toText(f.start),
                EndTime: toText(f.end),
                IsNotify: f.IsNotify,
                targets: f.targets,
                attachments: f.attachments
            },
            props.announcementId
        );
        visible.value = false;
        toast.add({ severity: 'success', summary: '已送出審核', detail: `${a.AnnouncementId}，由 ${userName(a.Reviewer_User_No)} 審核`, life: 4000 });
        emit('submitted', a.AnnouncementId);
    } catch (e) {
        if (e instanceof AnnRuleError) toast.add({ severity: 'error', summary: '無法送出審核', detail: e.message, life: 5000 });
        else throw e;
    }
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="isNew ? '新增公告' : `修改公告 ${announcementId}`" modal maximizable :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }">
        <div class="flex flex-col gap-5">
            <Message v-if="existing?.ReviewComment" severity="warn">
                <span class="font-medium">退回原因：</span>{{ existing.ReviewComment }}
            </Message>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="flex flex-col gap-2">
                    <label for="annCategory" class="font-medium">公告分類 <span class="text-red-500">*</span></label>
                    <Select v-model="form.Category_id" inputId="annCategory" :options="categoryOptions" optionLabel="label" optionValue="value" optionDisabled="disabled" placeholder="請選擇" :invalid="submitted && !form.Category_id" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="annOrg" class="font-medium">發布單位 <span class="text-red-500">*</span></label>
                    <Select v-model="form.PublishOrg_id" inputId="annOrg" :options="orgOptions" optionLabel="label" optionValue="value" :disabled="!isNew" />
                    <small v-if="reviewer" class="text-muted-color">審核主管：{{ userName(reviewer) }}</small>
                    <small v-else class="text-red-500">找不到可審核的直屬主管，不可送審</small>
                </div>
            </div>

            <div class="flex flex-col gap-2">
                <label for="annSubject" class="font-medium">主旨 <span class="text-red-500">*</span></label>
                <InputText id="annSubject" v-model="form.Subject" maxlength="200" :invalid="submitted && !form.Subject.trim()" />
            </div>

            <!-- 對象（逐列設定，操作方式同知識管理的存取權限） -->
            <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                        <div class="font-medium">公告對象 <span class="text-red-500">*</span></div>
                        <div class="text-xs text-muted-color">可設定多筆，符合任一筆即可閱讀；目前共 {{ audienceCount }} 人看得到</div>
                    </div>
                    <Button label="新增對象" icon="pi pi-plus" size="small" outlined @click="addTarget" />
                </div>
                <div class="flex flex-col gap-2">
                    <div v-for="(t, i) in form.targets" :key="i" class="ann-target grid grid-cols-12 gap-2 items-center">
                        <Select
                            :modelValue="t.TargetType"
                            :options="targetTypeOptions"
                            optionLabel="label"
                            optionValue="value"
                            aria-label="對象類型"
                            class="col-span-12 sm:col-span-4"
                            @update:modelValue="(type: TargetType) => (form.targets[i] = blankTarget(type))"
                        />
                        <div class="col-span-10 sm:col-span-7">
                            <Select v-if="t.TargetType === 'USER'" v-model="t.User_No" :options="USER_TARGET_OPTIONS" optionLabel="label" optionValue="value" filter placeholder="選擇人員" class="w-full" :invalid="!t.User_No" />
                            <Select v-else-if="t.TargetType === 'GROUP'" v-model="t.UserGroup_id" :options="groupOptions" optionLabel="label" optionValue="value" optionDisabled="disabled" placeholder="選擇群組" class="w-full" :invalid="!t.UserGroup_id" />
                            <Select v-else-if="t.TargetType === 'ORG'" v-model="t.Org_id" :options="ORG_TARGET_OPTIONS" optionLabel="label" optionValue="value" placeholder="選擇組織（含下層）" class="w-full" :invalid="!t.Org_id" />
                            <span v-else class="text-sm text-muted-color px-2">不需指定對象</span>
                        </div>
                        <Button icon="pi pi-trash" severity="danger" text rounded class="col-span-2 sm:col-span-1" aria-label="刪除對象" @click="form.targets.splice(i, 1)" />
                    </div>
                    <div v-if="!form.targets.length" class="text-sm text-orange-500"><i class="pi pi-exclamation-triangle mr-1"></i>尚未設定公告對象，無法送審</div>
                    <div v-else-if="form.targets.length > 1 && form.targets.some((t) => t.TargetType === 'ALL')" class="text-sm text-muted-color">
                        <i class="pi pi-info-circle mr-1"></i>已包含所有登入使用者，其他對象不會再增加閱讀的人
                    </div>
                </div>
            </div>

            <!-- 期間與通知 -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="flex flex-col gap-2">
                    <label for="annStart" class="font-medium">上架時間 <span class="text-red-500">*</span></label>
                    <DatePicker v-model="form.start" inputId="annStart" showTime hourFormat="24" dateFormat="yy-mm-dd" showIcon :invalid="submitted && !form.start" />
                </div>
                <div class="flex flex-col gap-2">
                    <label for="annEnd" class="font-medium">下架時間</label>
                    <DatePicker v-model="form.end" inputId="annEnd" showTime hourFormat="24" dateFormat="yy-mm-dd" showIcon showButtonBar placeholder="持續上架" :invalid="periodInvalid" />
                    <small v-if="periodInvalid" class="text-red-500">下架時間必須晚於上架時間</small>
                </div>
                <div class="flex flex-col gap-2">
                    <label for="annNotify" class="font-medium">上架時通知</label>
                    <div class="flex items-center gap-2 h-10">
                        <ToggleSwitch v-model="form.IsNotify" inputId="annNotify" />
                        <span class="text-sm text-muted-color">{{ form.IsNotify ? '通知全部對象' : '不通知' }}</span>
                    </div>
                </div>
            </div>

            <!-- 內文 -->
            <div class="flex flex-col gap-3">
                <div class="flex flex-wrap items-center gap-3">
                    <span class="font-medium">公告內容 <span class="text-red-500">*</span></span>
                    <SelectButton
                        v-model="form.ContentType"
                        :options="[
                            { label: '文字編輯器', value: 'EDITOR' },
                            { label: '上傳 PDF', value: 'PDF' }
                        ]"
                        optionLabel="label"
                        optionValue="value"
                        :allowEmpty="false"
                        size="small"
                    />
                </div>
                <RptHtmlEditor v-if="form.ContentType === 'EDITOR'" v-model="form.editorHtml" minHeight="14rem" :maxBytes="CONTENT_MAX_BYTES" />
                <div v-else class="flex flex-col gap-3">
                    <div class="flex flex-wrap items-center gap-3">
                        <input ref="pdfInput" type="file" accept=".pdf" class="hidden" @change="pickPdf" />
                        <Button label="選擇 PDF" icon="pi pi-file-pdf" severity="secondary" outlined @click="pdfInput?.click()" />
                        <span class="text-sm">{{ form.pdfName }}</span>
                    </div>
                    <small class="text-muted-color">PDF 檔案不得超過 {{ PDF_MAX_MB }} MB；由系統轉成圖片並壓縮後顯示，不保留原檔。DEMO 不解析檔案，以示意圖呈現。</small>
                    <!-- eslint-disable-next-line vue/no-v-html -- 內容由 simulatePdfToHtml 產生或已經 sanitizeHtml 清理 -->
                    <div v-if="form.pdfHtml" class="max-h-80 overflow-auto rounded-border border border-surface-200 dark:border-surface-700 p-3" v-html="form.pdfHtml"></div>
                </div>
                <!-- PDF 轉換後的大小由後端壓縮決定，前端無法預估，因此只在文字編輯器顯示 -->
                <div v-if="form.ContentType === 'EDITOR'" id="annContentUsage" class="flex flex-col gap-1">
                    <div class="flex flex-wrap items-center justify-between gap-x-4 text-xs" :class="{ 'text-muted-color': contentUsage.level === 'ok', 'text-orange-500': contentUsage.level === 'near', 'text-red-500': contentUsage.level === 'over' }">
                        <span>已使用 {{ contentUsage.text }}／{{ CONTENT_MAX_MB }} MB</span>
                        <span v-if="contentUsage.level === 'over'"><i class="pi pi-exclamation-circle mr-1 text-xs!"></i>已超過上限，請縮小或移除圖片後再送審</span>
                        <span v-else-if="contentUsage.level === 'near'"><i class="pi pi-exclamation-triangle mr-1 text-xs!"></i>即將達到上限</span>
                        <span v-else>內文中的圖片一併計入，附件不計入</span>
                    </div>
                    <div class="h-1.5 rounded-full overflow-hidden bg-surface-200 dark:bg-surface-700" role="progressbar" aria-label="公告內容已使用大小" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.min(100, Math.round(contentUsage.percent))">
                        <div
                            class="h-full rounded-full transition-all"
                            :class="{ 'bg-primary': contentUsage.level === 'ok', 'bg-orange-500': contentUsage.level === 'near', 'bg-red-500': contentUsage.level === 'over' }"
                            :style="{ width: `${Math.min(100, contentUsage.percent)}%` }"
                        ></div>
                    </div>
                </div>
            </div>

            <!-- 附件 -->
            <div class="flex flex-col gap-2">
                <div class="flex flex-wrap items-center gap-3">
                    <span class="font-medium">附件</span>
                    <input ref="fileInput" type="file" multiple :accept="ATTACHMENT_EXTENSIONS.map((x) => `.${x}`).join(',')" class="hidden" @change="pickFiles" />
                    <Button label="加入附件" icon="pi pi-paperclip" severity="secondary" outlined size="small" @click="fileInput?.click()" />
                    <small class="text-muted-color">{{ ATTACHMENT_EXTENSIONS.join('、') }}，單檔 {{ ATTACHMENT_MAX_MB }} MB 以內</small>
                </div>
                <div v-for="(f, i) in form.attachments" :key="f.FileName" class="flex items-center gap-2 text-sm">
                    <i class="pi pi-file text-muted-color"></i>
                    <span>{{ f.FileName }}</span>
                    <Button v-tooltip.top="'移除'" icon="pi pi-times" text rounded severity="danger" size="small" :aria-label="`移除 ${f.FileName}`" @click="form.attachments.splice(i, 1)" />
                </div>
            </div>
        </div>

        <template #footer>
            <span class="text-sm text-muted-color mr-auto">送出後審核中不可撤回或修改；未送出不保留內容</span>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button :label="isNew ? '送出審核' : '重新送審'" icon="pi pi-send" :disabled="!reviewer" @click="submit" />
        </template>
    </Dialog>
</template>

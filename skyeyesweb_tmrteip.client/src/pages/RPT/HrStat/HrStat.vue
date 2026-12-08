<script setup lang="ts">
// 書表管理 → 3-1 人力統計（DEMO）：依 docs/schemas/database_schema.md「書表報表資料表」建置。
//   資料維護：查詢／修改 RPT_tt001_HR（依起迄年月列出每個月，一次編輯一列）。
//   書表編輯：由 RPT_tt001_HR 客製產生 HTML 書表，可再以 HTML 編輯器調整；儲存為草稿或送出簽核（RPT_tbReport）。
//   送簽歷史：RPT_tbReport 清單，可瀏覽內容、編輯草稿、將草稿送簽；簽核中者可模擬簽核完成／撤回。
// 規則：同一書表類型＋年月同時只能有一份簽核中；送簽後內容不得修改；書表編號 OrgCode 為專責單位代碼。
// 資料來自 rptDemoService.ts，不串接後端，重新整理頁面即還原。
import RptHtmlEditor from '@/components/rpt/RptHtmlEditor.vue';
import {
    CURRENT_USER,
    HR_FIELD_LABELS,
    HR_FIELDS,
    REPORT_TYPE_31,
    RptDemoService,
    RptRuleError,
    SIGN_STATUS,
    generateHr31Html,
    responsibleOrgCode,
    responsibleOrgName,
    rocYm,
    userLabel,
    ymKey,
    type RptHrRow,
    type RptReport,
    type SignStatus
} from '@/pages/RPT/rptDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const toast = useToast();
const confirm = useConfirm();

const tab = ref<'raw' | 'editor' | 'history'>('raw');
const reportType = RptDemoService.getReportType(REPORT_TYPE_31)!;

function handle(fn: () => void, failTitle: string): boolean {
    try {
        fn();
        return true;
    } catch (e) {
        if (e instanceof RptRuleError) {
            toast.add({ severity: 'error', summary: failTitle, detail: e.message, life: 5000 });
            return false;
        }
        throw e;
    }
}

function monthStart(y: number, m: number): Date {
    return new Date(y, m - 1, 1);
}

//#region 資料維護（RPT_tt001_HR）

const today = new Date();
const rawFrom = ref<Date>(monthStart(today.getFullYear(), 1));
const rawTo = ref<Date>(monthStart(today.getFullYear(), today.getMonth() + 1));
const rawRows = ref<RptHrRow[]>([]);

const rowKey = (r: Pick<RptHrRow, 'DataYear' | 'DataMonth'>) => ymKey(r.DataYear, r.DataMonth);

function queryRaw() {
    if (rawFrom.value > rawTo.value) {
        toast.add({ severity: 'warn', summary: '查詢條件', detail: '起始年月不可晚於結束年月', life: 3000 });
        return;
    }
    cancelEdit();
    rawRows.value = RptDemoService.getHrRows(rawFrom.value.getFullYear(), rawFrom.value.getMonth() + 1, rawTo.value.getFullYear(), rawTo.value.getMonth() + 1);
}

// 一次只編輯一列：editKey 為編輯中的年月，editBuf 為該列暫存
const editKey = ref<string | null>(null);
const editBuf = ref<RptHrRow | null>(null);

function startEdit(r: RptHrRow) {
    editKey.value = rowKey(r);
    editBuf.value = { ...r };
}

function cancelEdit() {
    editKey.value = null;
    editBuf.value = null;
}

function saveEdit() {
    const buf = editBuf.value;
    if (!buf) return;
    let saved: RptHrRow | null = null;
    if (!handle(() => (saved = RptDemoService.saveHrRow(buf)), '儲存失敗')) return;
    const i = rawRows.value.findIndex((r) => rowKey(r) === rowKey(buf));
    if (i >= 0 && saved) rawRows.value[i] = saved;
    toast.add({ severity: 'success', summary: '已儲存', detail: `${rocYm(buf.DataYear, buf.DataMonth)} 人力統計資料`, life: 2500 });
    cancelEdit();
}

queryRaw();

//#endregion

//#region 書表編輯（RPT_tbReport 草稿／送簽）

const edMonth = ref<Date>(monthStart(today.getFullYear(), today.getMonth() === 0 ? 12 : today.getMonth()));
const edReportId = ref<string | null>(null);
const edHtml = ref('');
const edSavedHtml = ref('');
/** 新書表自動產生的內容與其年月；未修改過時切換年月會自動重新產生 */
const edGenerated = ref('');
const edGeneratedFor = ref('');

const edY = computed(() => edMonth.value.getFullYear());
const edM = computed(() => edMonth.value.getMonth() + 1);
const edReport = computed(() => (edReportId.value ? RptDemoService.getReport(edReportId.value) : undefined));
const edBusy = computed(() => RptDemoService.inProgressOf(edY.value, edM.value));
const edHasData = computed(() => RptDemoService.hasHrData(edY.value, edM.value));
const edDirty = computed(() => edHtml.value !== edSavedHtml.value);
/** 使用者是否動過內容（新書表與自動產生的內容比較，既有草稿與已儲存內容比較） */
const edTouched = computed(() => edHtml.value !== (edReportId.value ? edSavedHtml.value : edGenerated.value));
const edNewIdPreview = computed(() => ['RPT', responsibleOrgCode(REPORT_TYPE_31), new Date().format('yyyyMMdd'), '流水號'].join('-'));

/** 開新書表：有原始資料時直接帶入自動產生的 DEMO 內容，可立即編輯 */
function newReport(y = edY.value, m = edM.value) {
    edReportId.value = null;
    edMonth.value = monthStart(y, m);
    edSavedHtml.value = '';
    let html = '';
    if (RptDemoService.hasHrData(y, m)) handle(() => (html = generateHr31Html(y, m)), '無法產生書表');
    edHtml.value = html;
    edGenerated.value = html;
    edGeneratedFor.value = ymKey(y, m);
}

// 新書表切換年月：內容未修改過時自動依新年月重新產生
watch(edMonth, (d) => {
    const key = ymKey(d.getFullYear(), d.getMonth() + 1);
    if (edReportId.value || key === edGeneratedFor.value || edTouched.value) return;
    newReport(d.getFullYear(), d.getMonth() + 1);
});

function confirmDiscard(next: () => void) {
    if (!edTouched.value) return next();
    confirm.require({
        header: '尚未儲存',
        message: '書表內容尚未儲存，確定要放棄修改嗎？',
        icon: 'pi pi-exclamation-triangle',
        acceptProps: { label: '放棄修改', severity: 'danger' },
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        accept: next
    });
}

function openDraft(r: RptReport) {
    confirmDiscard(() => {
        edReportId.value = r.ReportId;
        edMonth.value = monthStart(r.DataYear, r.DataMonth);
        edHtml.value = r.ContentHtml;
        edSavedHtml.value = r.ContentHtml;
        tab.value = 'editor';
        viewVisible.value = false;
    });
}

function generate(silent = false) {
    const run = () =>
        handle(() => {
            edHtml.value = generateHr31Html(edY.value, edM.value);
            if (!edReportId.value) {
                edGenerated.value = edHtml.value;
                edGeneratedFor.value = ymKey(edY.value, edM.value);
            }
        }, '無法產生書表') &&
        !silent &&
        toast.add({ severity: 'success', summary: '已產生書表內容', detail: `${rocYm(edY.value, edM.value)}，可再於編輯器調整`, life: 2500 });
    if (!edHtml.value.trim() || silent) return run();
    confirm.require({
        header: '重新產生書表',
        message: '將以目前的人力統計資料重新產生，編輯器中的內容會被覆蓋，確定嗎？',
        icon: 'pi pi-refresh',
        acceptProps: { label: '重新產生' },
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        accept: run
    });
}

function saveDraft() {
    let r: RptReport | null = null;
    if (!handle(() => (r = RptDemoService.saveDraft(edReportId.value, edY.value, edM.value, edHtml.value)), '儲存失敗') || !r) return;
    const saved = r as RptReport;
    const isNew = !edReportId.value;
    edReportId.value = saved.ReportId;
    edSavedHtml.value = edHtml.value;
    toast.add({ severity: 'success', summary: isNew ? '已建立草稿' : '已更新草稿', detail: saved.ReportId, life: 3000 });
}

function submitFromEditor() {
    if (!edHtml.value.trim()) {
        toast.add({ severity: 'warn', summary: '無法送簽', detail: '書表內容不可為空白', life: 3000 });
        return;
    }
    if (!handle(() => RptDemoService.assertCanSubmit(edY.value, edM.value), '無法送簽')) return;
    confirm.require({
        header: '送出簽核',
        message: `確定將 ${rocYm(edY.value, edM.value)} 的 3-1 人力統計表送出簽核？送出後內容不得再修改。`,
        icon: 'pi pi-send',
        acceptProps: { label: '送出簽核' },
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        accept: () => {
            let r: RptReport | null = null;
            if (!handle(() => (r = RptDemoService.saveAndSubmit(edReportId.value, edY.value, edM.value, edHtml.value)), '送簽失敗') || !r) return;
            const saved = r as RptReport;
            toast.add({ severity: 'success', summary: '已送出簽核', detail: `${saved.ReportId}（流程 ${saved.Process_Id}）`, life: 4000 });
            newReport();
            tab.value = 'history';
        }
    });
}

newReport();

//#endregion

//#region 送簽歷史

const statusFilter = ref<'all' | SignStatus>('all');
const statusOptions = [{ label: '全部', value: 'all' }, ...(Object.keys(SIGN_STATUS) as SignStatus[]).map((k) => ({ label: SIGN_STATUS[k].label, value: k }))];
const reports = computed(() => RptDemoService.getReports());
const filteredReports = computed(() => reports.value.filter((r) => statusFilter.value === 'all' || r.SignStatus === statusFilter.value));

const viewVisible = ref(false);
const viewId = ref<string | null>(null);
const viewReport = computed(() => (viewId.value ? RptDemoService.getReport(viewId.value) : undefined));

function openView(r: RptReport) {
    viewId.value = r.ReportId;
    viewVisible.value = true;
}

function canSubmit(r: RptReport): boolean {
    return r.SignStatus === 'DRAFT' && !RptDemoService.inProgressOf(r.DataYear, r.DataMonth);
}

function submitDraft(r: RptReport) {
    if (!handle(() => RptDemoService.assertCanSubmit(r.DataYear, r.DataMonth), '無法送簽')) return;
    confirm.require({
        header: '送出簽核',
        message: `確定將草稿 ${r.ReportId}（${rocYm(r.DataYear, r.DataMonth)}）送出簽核？送出後內容不得再修改。`,
        icon: 'pi pi-send',
        acceptProps: { label: '送出簽核' },
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        accept: () => {
            if (!handle(() => RptDemoService.submit(r.ReportId), '送簽失敗')) return;
            if (edReportId.value === r.ReportId) newReport();
            toast.add({ severity: 'success', summary: '已送出簽核', detail: `${r.ReportId}（流程 ${r.Process_Id}）`, life: 4000 });
        }
    });
}

function simulate(r: RptReport, action: 'approve' | 'withdraw') {
    const ok = handle(() => (action === 'approve' ? RptDemoService.simulateApprove(r.ReportId) : RptDemoService.simulateWithdraw(r.ReportId)), '操作失敗');
    if (ok) toast.add({ severity: action === 'approve' ? 'success' : 'info', summary: action === 'approve' ? '簽核完成' : '已撤回', detail: `${r.ReportId}（DEMO 模擬電子簽核回寫）`, life: 3000 });
}

//#endregion
</script>

<template>
    <div class="card">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
                <div class="font-semibold text-2xl">3-1 人力統計</div>
                <div class="text-muted-color mt-1">
                    書表類型 {{ reportType.ReportType }} {{ reportType.Name }} · 專責單位 {{ responsibleOrgName(REPORT_TYPE_31) }} · 目前登入 {{ userLabel(CURRENT_USER) }}
                    <span class="ml-1">（DEMO：資料存於前端記憶體，重新整理即還原）</span>
                </div>
            </div>
        </div>

        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="raw"><i class="pi pi-table mr-2"></i>資料維護</Tab>
                <Tab value="editor"><i class="pi pi-file-edit mr-2"></i>書表編輯</Tab>
                <Tab value="history"><i class="pi pi-history mr-2"></i>送簽歷史</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <!-- 資料維護：RPT_tt001_HR -->
                <TabPanel value="raw">
                    <div class="flex flex-wrap items-end gap-3 mb-4">
                        <div class="flex flex-col gap-1">
                            <label class="text-sm text-muted-color">起始年月</label>
                            <DatePicker v-model="rawFrom" view="month" dateFormat="yy/mm" showIcon :manualInput="false" class="w-40" />
                        </div>
                        <div class="flex flex-col gap-1">
                            <label class="text-sm text-muted-color">結束年月</label>
                            <DatePicker v-model="rawTo" view="month" dateFormat="yy/mm" showIcon :manualInput="false" :minDate="rawFrom" class="w-40" />
                        </div>
                        <Button label="查詢" icon="pi pi-search" @click="queryRaw" />
                        <span class="text-xs text-muted-color ml-auto">尚無資料的月份顯示為空白列，編輯儲存後即新增；一次只能編輯一列。</span>
                    </div>

                    <DataTable :value="rawRows" :dataKey="rowKey" scrollable scrollHeight="60vh" stripedRows size="small" :rowClass="(r: RptHrRow) => (rowKey(r) === editKey ? 'rpt-editing' : '')">
                        <template #empty>
                            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>請選擇查詢年月</div>
                        </template>
                        <Column header="年月" frozen style="min-width: 7rem">
                            <template #body="{ data }">
                                <div class="font-medium">{{ data.DataYear }}/{{ String(data.DataMonth).padStart(2, '0') }}</div>
                                <div class="text-xs text-muted-color">{{ rocYm(data.DataYear, data.DataMonth) }}</div>
                            </template>
                        </Column>
                        <Column v-for="f in HR_FIELDS" :key="f" style="min-width: 8.5rem">
                            <template #header>
                                <div class="leading-tight">
                                    <div class="text-sm">{{ HR_FIELD_LABELS[f] }}</div>
                                    <div class="text-xs text-muted-color font-mono font-normal">{{ f }}</div>
                                </div>
                            </template>
                            <template #body="{ data }">
                                <InputText v-if="editBuf && rowKey(data) === editKey" v-model="editBuf[f]" size="small" maxlength="20" class="w-full" @keyup.enter="saveEdit" @keyup.esc="cancelEdit" />
                                <span v-else-if="data[f]" class="font-mono text-sm">{{ data[f] }}</span>
                                <span v-else class="text-muted-color">-</span>
                            </template>
                        </Column>
                        <Column header="操作" frozen alignFrozen="right" style="min-width: 6rem">
                            <template #body="{ data }">
                                <div v-if="rowKey(data) === editKey" class="flex gap-1">
                                    <Button v-tooltip.top="'儲存'" icon="pi pi-check" size="small" rounded @click="saveEdit" />
                                    <Button v-tooltip.top="'取消'" icon="pi pi-times" size="small" rounded severity="secondary" outlined @click="cancelEdit" />
                                </div>
                                <div v-else class="flex gap-1">
                                    <Button v-tooltip.top="'編輯此列'" icon="pi pi-pencil" size="small" rounded text :disabled="!!editKey" @click="startEdit(data)" />
                                </div>
                            </template>
                        </Column>
                    </DataTable>
                </TabPanel>

                <!-- 書表編輯：RPT_tbReport 草稿／送簽 -->
                <TabPanel value="editor">
                    <div class="flex flex-wrap items-end gap-3 mb-4">
                        <div class="flex flex-col gap-1">
                            <label class="text-sm text-muted-color">資料年月</label>
                            <DatePicker v-model="edMonth" view="month" dateFormat="yy/mm" showIcon :manualInput="false" :disabled="!!edReportId" class="w-40" />
                        </div>
                        <div class="flex flex-col gap-1">
                            <label class="text-sm text-muted-color">書表編號</label>
                            <div class="flex items-center gap-2 h-10">
                                <span class="font-mono">{{ edReportId ?? edNewIdPreview }}</span>
                                <Tag v-if="edReport" :value="SIGN_STATUS[edReport.SignStatus].label" :severity="SIGN_STATUS[edReport.SignStatus].severity" />
                                <Tag v-else value="新書表" severity="secondary" />
                                <Tag v-if="edHtml.trim() && edDirty" value="未儲存" severity="danger" />
                            </div>
                        </div>
                        <div class="flex flex-wrap gap-2 ml-auto">
                            <Button label="新書表" icon="pi pi-plus" severity="secondary" outlined @click="confirmDiscard(() => newReport())" />
                            <Button label="從資料產生" icon="pi pi-bolt" severity="secondary" :disabled="!edHasData" @click="generate()" />
                            <Button label="儲存草稿" icon="pi pi-save" severity="secondary" :disabled="!edHtml.trim() || (!!edReportId && !edDirty)" @click="saveDraft" />
                            <Button label="送出簽核" icon="pi pi-send" :disabled="!edHtml.trim() || !!edBusy" @click="submitFromEditor" />
                        </div>
                    </div>

                    <Message v-if="edBusy" severity="warn" class="mb-3">
                        {{ rocYm(edY, edM) }} 已有一份簽核中的書表（<span class="font-mono">{{ edBusy.ReportId }}</span>），需待簽核完成後才能再送簽；仍可先儲存為草稿。
                    </Message>
                    <Message v-if="!edHasData" severity="info" class="mb-3">
                        {{ rocYm(edY, edM) }} 尚無人力統計資料，請先至「資料維護」輸入後再產生書表。
                    </Message>
                    <Message v-if="edReportId" severity="secondary" class="mb-3">編輯既有草稿時不可變更資料年月；如需其他月份，請按「新書表」。</Message>

                    <RptHtmlEditor v-model="edHtml" />
                    <div class="text-xs text-muted-color mt-2">
                        「從資料產生」會依 RPT_tt001_HR 客製產生 HTML 書表；可再以編輯器或 HTML 模式調整。不送簽則儲存為草稿，日後可於「送簽歷史」繼續編輯或送簽。
                    </div>
                </TabPanel>

                <!-- 送簽歷史：RPT_tbReport -->
                <TabPanel value="history">
                    <div class="flex flex-wrap items-center gap-3 mb-4">
                        <SelectButton v-model="statusFilter" :options="statusOptions" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" />
                        <span class="text-xs text-muted-color ml-auto">同一年月同一書表類型只能有一份簽核中；撤回後需重送時請另產生新書表。</span>
                    </div>

                    <DataTable :value="filteredReports" dataKey="ReportId" stripedRows paginator :rows="10" scrollable @rowDblclick="(e: { data: RptReport }) => openView(e.data)">
                        <template #empty>
                            <div class="text-center text-muted-color py-8"><i class="pi pi-inbox mr-2"></i>查無書表</div>
                        </template>
                        <Column header="書表編號" style="min-width: 13rem">
                            <template #body="{ data }">
                                <a class="font-mono text-primary cursor-pointer hover:underline" @click="openView(data)">{{ data.ReportId }}</a>
                            </template>
                        </Column>
                        <Column header="資料年月" style="min-width: 7rem">
                            <template #body="{ data }">{{ rocYm(data.DataYear, data.DataMonth) }}</template>
                        </Column>
                        <Column header="書表類型" style="min-width: 7rem">
                            <template #body="{ data }">{{ data.ReportType }} {{ RptDemoService.getReportType(data.ReportType)?.Name }}</template>
                        </Column>
                        <Column header="簽核狀態" style="min-width: 6rem">
                            <template #body="{ data }"><Tag :value="SIGN_STATUS[data.SignStatus as SignStatus].label" :severity="SIGN_STATUS[data.SignStatus as SignStatus].severity" /></template>
                        </Column>
                        <Column header="簽核流程" style="min-width: 12rem">
                            <template #body="{ data }">
                                <span v-if="data.Process_Id" class="font-mono text-sm">{{ data.Process_Id }}</span>
                                <span v-else class="text-muted-color">-</span>
                                <div v-if="RptDemoService.getProcess(data.Process_Id)?.EndTime" class="text-xs text-muted-color">結束 {{ RptDemoService.getProcess(data.Process_Id)?.EndTime }}</div>
                            </template>
                        </Column>
                        <Column header="生成" style="min-width: 11rem">
                            <template #body="{ data }">
                                <div class="text-sm">{{ userLabel(data.GenerateUser_No) }}</div>
                                <div class="text-xs text-muted-color">{{ data.Generate_dt }}</div>
                            </template>
                        </Column>
                        <Column header="操作" style="min-width: 15rem">
                            <template #body="{ data }">
                                <div class="flex flex-wrap gap-1">
                                    <Button label="瀏覽" icon="pi pi-eye" size="small" text @click="openView(data)" />
                                    <template v-if="data.SignStatus === 'DRAFT'">
                                        <Button label="編輯" icon="pi pi-pencil" size="small" text severity="secondary" @click="openDraft(data)" />
                                        <Button
                                            v-tooltip.top="canSubmit(data) ? '' : '該年月已有簽核中書表'"
                                            label="送簽"
                                            icon="pi pi-send"
                                            size="small"
                                            text
                                            :disabled="!canSubmit(data)"
                                            @click="submitDraft(data)"
                                        />
                                    </template>
                                    <template v-if="data.SignStatus === 'IN_PROGRESS'">
                                        <Button v-tooltip.top="'DEMO：模擬電子簽核完成'" label="模擬完成" icon="pi pi-check" size="small" text severity="success" @click="simulate(data, 'approve')" />
                                        <Button v-tooltip.top="'DEMO：模擬撤回'" label="模擬撤回" icon="pi pi-undo" size="small" text severity="secondary" @click="simulate(data, 'withdraw')" />
                                    </template>
                                </div>
                            </template>
                        </Column>
                    </DataTable>
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>

    <!-- 書表瀏覽 -->
    <Dialog v-model:visible="viewVisible" modal maximizable :style="{ width: '60rem' }" :breakpoints="{ '960px': '95vw' }">
        <template #header>
            <div v-if="viewReport" class="flex flex-wrap items-center gap-2">
                <span class="font-semibold text-lg">{{ viewReport.ReportType }} {{ RptDemoService.getReportType(viewReport.ReportType)?.Name }}（{{ rocYm(viewReport.DataYear, viewReport.DataMonth) }}）</span>
                <Tag :value="SIGN_STATUS[viewReport.SignStatus].label" :severity="SIGN_STATUS[viewReport.SignStatus].severity" />
            </div>
        </template>
        <template v-if="viewReport">
            <div class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-color mb-3">
                <span>書表編號 <span class="font-mono text-color">{{ viewReport.ReportId }}</span></span>
                <span>簽核流程 <span class="font-mono text-color">{{ viewReport.Process_Id ?? '-' }}</span></span>
                <span>生成 {{ userLabel(viewReport.GenerateUser_No) }} · {{ viewReport.Generate_dt }}</span>
            </div>
            <!-- DEMO：內容由本系統產生；正式版須由後端清理 HTML 後再輸出 -->
            <div class="rpt-paper rounded-border border border-surface-200 dark:border-surface-700 p-4 overflow-auto" v-html="viewReport.ContentHtml"></div>
        </template>
        <template #footer>
            <template v-if="viewReport?.SignStatus === 'DRAFT'">
                <Button label="編輯" icon="pi pi-pencil" severity="secondary" outlined @click="openDraft(viewReport)" />
                <Button label="送出簽核" icon="pi pi-send" :disabled="!canSubmit(viewReport)" @click="submitDraft(viewReport)" />
            </template>
            <Button label="關閉" severity="secondary" text @click="viewVisible = false" />
        </template>
    </Dialog>

    <ConfirmDialog />
</template>

<style scoped>
.rpt-paper {
    background: #fff;
    color: #000;
    color-scheme: light;
}
/* 主題的全域標題／文字顏色在深色模式為淺色，書表內一律沿用紙面黑字 */
.rpt-paper :deep(:is(h1, h2, h3, h4, h5, h6, p, li, td, th, span, strong, b)) {
    color: inherit;
}
:deep(.rpt-editing > td) {
    background: color-mix(in srgb, var(--p-primary-color) 8%, transparent) !important;
}
</style>

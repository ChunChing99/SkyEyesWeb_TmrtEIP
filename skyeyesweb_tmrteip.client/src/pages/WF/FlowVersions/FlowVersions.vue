<script setup lang="ts">
// 簽核流程版本清單（DEMO）：由簽核流程清單（WF/FlowList）進入，網址帶 ?id={DefineId}；
// 列出該流程定義（WF_tbDefine）的所有版本（WF_tbDefineProcess），點「設計／檢視」進入 WF/FlowDesign?id={DefineId}&v={VersionNo}。
// 版本規則：Published_dt 為 NULL 的草稿才可編輯；同一流程同時只能有一個草稿；WF_tbDefine.VersionNo 只能指向已發行版本。
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FlowDesignDemoService, ORG_CODE_OPTIONS, analyzeFlow, userLabel, type WfDefineDetail, type WfVersion } from '../wfDemoService';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const confirm = useConfirm();

const define = ref<WfDefineDetail | null>(null);
const loaded = ref(false);

watch(
    () => route.query.id,
    async (id) => {
        loaded.value = false;
        define.value = typeof id === 'string' ? await FlowDesignDemoService.getDefine(id) : null;
        loaded.value = true;
    },
    { immediate: true }
);

/** 清單顯示用的版本資料列（新版本在前） */
interface Row {
    version: WfVersion;
    VersionNo: number;
    status: { text: string; severity: string };
    issueCount: number;
}

const rows = computed<Row[]>(() =>
    (define.value?.Versions ?? [])
        .slice()
        .reverse()
        .map((v) => ({
            version: v,
            VersionNo: v.VersionNo,
            status: versionStatus(v),
            issueCount: v.Published_dt ? 0 : analyzeFlow(v.Nodes, v.GatewayGroups).length
        }))
);

const current = computed(() => define.value?.Versions.find((v) => v.VersionNo === define.value?.VersionNo) ?? null);
const hasDraft = computed(() => !!define.value?.Versions.some((v) => !v.Published_dt));

function versionStatus(v: WfVersion): { text: string; severity: string } {
    if (!v.Published_dt) return { text: '草稿', severity: 'warn' };
    if (define.value?.VersionNo === v.VersionNo) return { text: '使用中', severity: 'success' };
    return { text: '已發行', severity: 'secondary' };
}

function orgLabel(code: string): string {
    return ORG_CODE_OPTIONS.find((x) => x.value === code)?.label ?? code;
}

function backToList() {
    router.push('/WF/FlowList');
}

function openDesign(versionNo: number) {
    router.push({ path: '/WF/FlowDesign', query: { id: define.value!.DefineId, v: versionNo } });
}

function doCreateVersion(src: WfVersion) {
    const copy = FlowDesignDemoService.createVersion(define.value!, src.VersionNo);
    toast.add({ severity: 'success', summary: '已建立新版本', detail: `由版本 ${src.VersionNo} 複製為版本 ${copy.VersionNo}（草稿）`, life: 3000 });
    openDesign(copy.VersionNo);
}

/** WF_tbDefine.VersionNo 只能指向已發行版本；切換後僅影響之後新發起的流程 */
function doSwitchVersion(v: WfVersion) {
    const d = define.value!;
    confirm.require({
        header: '切換使用中版本',
        message: `確定將使用中版本由 ${d.VersionNo ?? '（無）'} 切換為版本 ${v.VersionNo}？已發起的流程仍依原版本完成。`,
        icon: 'pi pi-sync',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '切換' },
        accept: () => {
            d.VersionNo = v.VersionNo;
            toast.add({ severity: 'success', summary: '已切換使用中版本', detail: `版本 ${v.VersionNo}`, life: 3000 });
        }
    });
}

function doDeleteDraft(v: WfVersion) {
    confirm.require({
        header: '刪除草稿',
        message: `確定刪除版本 ${v.VersionNo} 草稿？`,
        icon: 'pi pi-trash',
        rejectProps: { label: '取消', severity: 'secondary', text: true },
        acceptProps: { label: '刪除', severity: 'danger' },
        accept: () => {
            FlowDesignDemoService.deleteDraft(define.value!, v.VersionNo);
            toast.add({ severity: 'info', summary: '已刪除草稿', detail: `版本 ${v.VersionNo}`, life: 2500 });
        }
    });
}
</script>

<template>
    <div v-if="loaded && !define" class="card text-center py-12">
        <i class="pi pi-exclamation-circle text-4xl! text-muted-color mb-4 block"></i>
        <div class="mb-4">找不到指定的簽核流程</div>
        <Button label="回簽核流程清單" icon="pi pi-arrow-left" @click="backToList" />
    </div>

    <div v-else-if="define" class="card">
        <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div class="flex items-start gap-2 min-w-0">
                <Button v-tooltip.bottom="'回簽核流程清單'" icon="pi pi-arrow-left" text rounded @click="backToList" />
                <div class="min-w-0">
                    <div class="font-semibold text-2xl">{{ (current ?? define.Versions[define.Versions.length - 1]!).ProcessName }}</div>
                    <div class="text-muted-color text-sm mt-1">
                        <span class="font-mono">{{ define.DefineId }}</span>｜{{ orgLabel(define.OrgCode) }}｜共 {{ define.Versions.length }} 個版本，使用中：{{ define.VersionNo ? `版本 ${define.VersionNo}` : '尚未發行' }}
                    </div>
                </div>
            </div>
            <Button
                v-if="current"
                v-tooltip.bottom="hasDraft ? '已有草稿版本，請先發行或刪除' : `複製使用中版本 ${current.VersionNo} 為新的草稿版本`"
                label="建立新版本"
                icon="pi pi-copy"
                :disabled="hasDraft"
                @click="doCreateVersion(current)"
            />
        </div>

        <DataTable :value="rows" dataKey="VersionNo" stripedRows scrollable @rowDblclick="(e: { data: Row }) => openDesign(e.data.VersionNo)">
            <Column header="版本" style="width: 7rem">
                <template #body="{ data }">
                    <a class="font-medium text-primary cursor-pointer hover:underline" @click="openDesign(data.VersionNo)">版本 {{ data.VersionNo }}</a>
                </template>
            </Column>
            <Column header="狀態" style="width: 7rem">
                <template #body="{ data }"><Tag :value="data.status.text" :severity="data.status.severity" /></template>
            </Column>
            <Column header="流程名稱" style="min-width: 14rem">
                <template #body="{ data }">
                    <div>{{ data.version.ProcessName }}</div>
                    <div v-if="data.version.ProcessDesc" class="text-muted-color text-xs mt-1 line-clamp-1">{{ data.version.ProcessDesc }}</div>
                </template>
            </Column>
            <Column header="關卡數" style="width: 6rem">
                <template #body="{ data }">{{ data.version.Nodes.length }}</template>
            </Column>
            <Column header="欄位數" style="width: 6rem">
                <template #body="{ data }">{{ data.version.Fields.length }}</template>
            </Column>
            <Column header="檢查" style="min-width: 8rem">
                <template #body="{ data }">
                    <span v-if="data.issueCount" class="text-orange-500 text-sm"><i class="pi pi-exclamation-triangle mr-1 text-xs!"></i>{{ data.issueCount }} 項待檢查</span>
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>
            <Column header="建立" style="min-width: 9rem">
                <template #body="{ data }">
                    <div class="text-sm">{{ data.version.insert_dt }}</div>
                    <div class="text-muted-color text-xs">{{ userLabel(data.version.insert_user) }}</div>
                </template>
            </Column>
            <Column header="發行" style="min-width: 9rem">
                <template #body="{ data }">
                    <template v-if="data.version.Published_dt">
                        <div class="text-sm">{{ data.version.Published_dt }}</div>
                        <div class="text-muted-color text-xs">{{ userLabel(data.version.Published_user) }}</div>
                    </template>
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>
            <Column style="width: 13rem">
                <template #body="{ data }">
                    <Button
                        :label="data.version.Published_dt ? '檢視' : '設計'"
                        :icon="data.version.Published_dt ? 'pi pi-eye' : 'pi pi-sitemap'"
                        size="small"
                        outlined
                        @click="openDesign(data.VersionNo)"
                    />
                    <Button
                        v-if="data.version.Published_dt"
                        v-tooltip.top="hasDraft ? '已有草稿版本，請先發行或刪除' : '複製此版本為新的草稿版本'"
                        icon="pi pi-copy"
                        text
                        rounded
                        size="small"
                        class="ml-1"
                        :disabled="hasDraft"
                        @click="doCreateVersion(data.version)"
                    />
                    <Button v-if="data.version.Published_dt && define.VersionNo !== data.VersionNo" v-tooltip.top="'設為使用中'" icon="pi pi-sync" text rounded size="small" class="ml-1" @click="doSwitchVersion(data.version)" />
                    <Button v-if="!data.version.Published_dt && define.Versions.length > 1" v-tooltip.top="'刪除草稿'" icon="pi pi-trash" severity="danger" text rounded size="small" class="ml-1" @click="doDeleteDraft(data.version)" />
                </template>
            </Column>
        </DataTable>
    </div>

    <ConfirmDialog />
</template>

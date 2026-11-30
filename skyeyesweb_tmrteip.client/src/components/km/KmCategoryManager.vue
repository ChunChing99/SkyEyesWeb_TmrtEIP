<script setup lang="ts">
// 知識分類維護（KM_tbCategory）：樹狀多層級，ParentId=0 為頂層；停用代替刪除；分類不做權限管控。
import { KmDemoService, KmRuleError, type KmCategory } from '@/pages/KM/kmDemoService';
import type { TreeNode } from 'primevue/treenode';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();

const usage = computed(() => KmDemoService.categoryUsage());

function buildNodes(parentId: number): TreeNode[] {
    return KmDemoService.getCategories()
        .filter((c) => c.ParentId === parentId)
        .sort((a, b) => a.Ord - b.Ord || a.Id - b.Id)
        .map((c) => ({ key: String(c.Id), data: c, children: buildNodes(c.Id) }));
}

const nodes = computed(() => buildNodes(0));

/** 預設全部展開 */
const expandedKeys = ref<Record<string, boolean>>(Object.fromEntries(KmDemoService.getCategories().map((c) => [String(c.Id), true])));

//#region 編輯對話框

const visible = ref(false);
const submitted = ref(false);
const form = ref<{ Id: number | null; Code: string; Name: string; ParentId: number; Description: string; Ord: number }>({ Id: null, Code: '', Name: '', ParentId: 0, Description: '', Ord: 1 });

/** 上層分類選項：排除自己與自己的子孫（避免循環），停用的分類不可選 */
const parentOptions = computed(() => {
    const all = KmDemoService.getCategories();
    const excluded = new Set<number>();
    if (form.value.Id !== null) {
        const walk = (id: number) => {
            excluded.add(id);
            all.filter((c) => c.ParentId === id).forEach((c) => walk(c.Id));
        };
        walk(form.value.Id);
    }
    return [
        { label: '（頂層分類）', value: 0, disabled: false },
        ...all
            .filter((c) => !excluded.has(c.Id))
            .map((c) => ({ label: KmDemoService.categoryPath(c.Id), value: c.Id, disabled: !KmDemoService.isCategoryUsable(c.Id) }))
            .sort((a, b) => a.label.localeCompare(b.label, 'zh-Hant'))
    ];
});

function openNew(parentId = 0) {
    const siblings = KmDemoService.getCategories().filter((c) => c.ParentId === parentId);
    form.value = { Id: null, Code: '', Name: '', ParentId: parentId, Description: '', Ord: Math.max(0, ...siblings.map((c) => c.Ord)) + 1 };
    submitted.value = false;
    visible.value = true;
    if (parentId) expandedKeys.value = { ...expandedKeys.value, [String(parentId)]: true };
}

function openEdit(c: KmCategory) {
    form.value = { Id: c.Id, Code: c.Code ?? '', Name: c.Name, ParentId: c.ParentId, Description: c.Description ?? '', Ord: c.Ord };
    submitted.value = false;
    visible.value = true;
}

function save() {
    submitted.value = true;
    if (!form.value.Name.trim()) return;
    try {
        const c = KmDemoService.saveCategory({ ...form.value });
        expandedKeys.value = { ...expandedKeys.value, [String(c.Id)]: true };
        visible.value = false;
        toast.add({ severity: 'success', summary: '已儲存分類', detail: KmDemoService.categoryPath(c.Id), life: 2500 });
    } catch (e) {
        if (e instanceof KmRuleError) toast.add({ severity: 'error', summary: '無法儲存', detail: e.message, life: 4000 });
        else throw e;
    }
}

//#endregion

function toggleEnabled(c: KmCategory) {
    KmDemoService.setCategoryEnabled(c.Id, !c.Enabled);
    toast.add({
        severity: c.Enabled ? 'success' : 'warn',
        summary: c.Enabled ? '已啟用分類' : '已停用分類',
        detail: c.Enabled ? c.Name : `${c.Name}：其下子分類在前台一併視為不可見，既有知識保留`,
        life: 3000
    });
}
</script>

<template>
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div class="text-sm text-muted-color">
            分類不做權限管控：所有登入使用者皆可看到分類樹，分類下能看到哪些知識由各知識的權限設定決定。停用代替刪除，上層停用時子分類一併不可見（子分類本身的狀態保留）。
        </div>
        <Button label="新增頂層分類" icon="pi pi-plus" @click="openNew(0)" />
    </div>

    <TreeTable v-model:expandedKeys="expandedKeys" :value="nodes" size="small" scrollable>
        <Column field="Name" header="分類名稱" expander style="min-width: 16rem">
            <template #body="{ node }">
                <span :class="{ 'line-through text-muted-color': !node.data.Enabled }" class="font-medium">{{ node.data.Name }}</span>
                <Tag v-if="node.data.Enabled && !KmDemoService.isCategoryUsable(node.data.Id)" value="上層已停用" severity="secondary" class="ml-2" />
            </template>
        </Column>
        <Column header="代碼" style="width: 9rem">
            <template #body="{ node }"><span class="font-mono text-sm">{{ node.data.Code ?? '-' }}</span></template>
        </Column>
        <Column header="說明" style="min-width: 14rem">
            <template #body="{ node }"><span class="text-sm text-muted-color">{{ node.data.Description ?? '' }}</span></template>
        </Column>
        <Column header="排序" style="width: 5rem">
            <template #body="{ node }">{{ node.data.Ord }}</template>
        </Column>
        <Column header="知識數" style="width: 6rem">
            <template #body="{ node }">{{ usage.get(node.data.Id) ?? 0 }}</template>
        </Column>
        <Column header="狀態" style="width: 6rem">
            <template #body="{ node }"><Tag :value="node.data.Enabled ? '啟用' : '停用'" :severity="node.data.Enabled ? 'success' : 'secondary'" /></template>
        </Column>
        <Column style="width: 10rem">
            <template #body="{ node }">
                <Button v-tooltip.top="'新增子分類'" icon="pi pi-plus" text rounded size="small" :disabled="!KmDemoService.isCategoryUsable(node.data.Id)" @click="openNew(node.data.Id)" />
                <Button v-tooltip.top="'編輯'" icon="pi pi-pencil" text rounded size="small" @click="openEdit(node.data)" />
                <Button
                    v-tooltip.top="node.data.Enabled ? '停用' : '啟用'"
                    :icon="node.data.Enabled ? 'pi pi-ban' : 'pi pi-check-circle'"
                    :severity="node.data.Enabled ? 'danger' : 'success'"
                    text
                    rounded
                    size="small"
                    @click="toggleEnabled(node.data)"
                />
            </template>
        </Column>
    </TreeTable>

    <Dialog v-model:visible="visible" :header="form.Id === null ? '新增分類' : '編輯分類'" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">上層分類</label>
                <Select v-model="form.ParentId" :options="parentOptions" optionLabel="label" optionValue="value" optionDisabled="disabled" filter />
                <small class="text-muted-color">不可移到自己或自己的子分類底下；已停用的分類不可作為上層。</small>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">分類名稱 <span class="text-red-500">*</span></label>
                <InputText v-model="form.Name" maxlength="50" :invalid="submitted && !form.Name.trim()" />
                <Message v-if="submitted && !form.Name.trim()" severity="error" size="small" variant="simple">請輸入分類名稱</Message>
                <small class="text-muted-color">同一層名稱不可重複，不同層可同名。</small>
            </div>
            <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">分類代碼</label>
                    <InputText v-model="form.Code" maxlength="30" class="font-mono" placeholder="選填，全表唯一" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">同層排序</label>
                    <InputNumber v-model="form.Ord" :min="0" showButtons />
                </div>
            </div>
            <div class="flex flex-col gap-2">
                <label class="font-medium">分類說明</label>
                <Textarea v-model="form.Description" maxlength="500" rows="3" />
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>
</template>

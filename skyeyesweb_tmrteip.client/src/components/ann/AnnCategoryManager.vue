<script setup lang="ts">
// 公告分類維護（ANN_tcCategory）：由資訊處管理者維護；只能停用，不提供刪除。
import { AnnDemoService, AnnRuleError, type AnnCategory } from '@/pages/ANN/annDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();
const categories = computed(() => AnnDemoService.getCategories());

const visible = ref(false);
const submitted = ref(false);
const form = ref<{ Id: number | null; Name: string; Purpose: string; Ord: number }>({ Id: null, Name: '', Purpose: '', Ord: 10 });

function open(c?: AnnCategory) {
    form.value = c ? { Id: c.Id, Name: c.Name, Purpose: c.Purpose ?? '', Ord: c.Ord } : { Id: null, Name: '', Purpose: '', Ord: Math.max(0, ...categories.value.map((x) => x.Ord)) + 10 };
    submitted.value = false;
    visible.value = true;
}

function save() {
    submitted.value = true;
    try {
        const c = AnnDemoService.saveCategory({ ...form.value, Ord: form.value.Ord ?? 0 });
        visible.value = false;
        toast.add({ severity: 'success', summary: '已儲存分類', detail: c.Name, life: 2500 });
    } catch (e) {
        if (!(e instanceof AnnRuleError)) throw e;
        toast.add({ severity: 'error', summary: '無法儲存', detail: e.message, life: 4000 });
    }
}

function toggle(c: AnnCategory) {
    AnnDemoService.setCategoryEnabled(c.Id, !c.Enabled);
    toast.add({ severity: 'success', summary: c.Enabled ? '已啟用分類' : '已停用分類', detail: c.Enabled ? c.Name : `${c.Name}：新增公告時不可再選，既有公告不受影響`, life: 3000 });
}
</script>

<template>
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <span class="text-sm text-muted-color">分類只能停用，不能刪除；停用後既有公告不受影響</span>
        <Button label="新增分類" icon="pi pi-plus" @click="open()" />
    </div>

    <DataTable :value="categories" dataKey="Id" stripedRows>
        <Column field="Ord" header="排序" style="width: 5rem" />
        <Column field="Name" header="分類名稱" style="min-width: 8rem" />
        <Column header="用途" style="min-width: 14rem">
            <template #body="{ data }"><span class="text-sm text-muted-color">{{ data.Purpose }}</span></template>
        </Column>
        <Column header="公告數" style="width: 6rem">
            <template #body="{ data }">{{ AnnDemoService.categoryUsage(data.Id) }}</template>
        </Column>
        <Column header="狀態" style="width: 6rem">
            <template #body="{ data }"><Tag :value="data.Enabled ? '啟用' : '停用'" :severity="data.Enabled ? 'success' : 'secondary'" /></template>
        </Column>
        <Column style="width: 11rem">
            <template #body="{ data }">
                <Button label="編輯" size="small" text @click="open(data)" />
                <Button :label="data.Enabled ? '停用' : '啟用'" size="small" text :severity="data.Enabled ? 'danger' : 'success'" @click="toggle(data)" />
            </template>
        </Column>
    </DataTable>

    <Dialog v-model:visible="visible" :header="form.Id === null ? '新增分類' : '編輯分類'" modal :style="{ width: '28rem' }" :breakpoints="{ '640px': '92vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label for="annCatName" class="font-medium">分類名稱 <span class="text-red-500">*</span></label>
                <InputText id="annCatName" v-model="form.Name" maxlength="50" :invalid="submitted && !form.Name.trim()" />
            </div>
            <div class="flex flex-col gap-2">
                <label for="annCatPurpose" class="font-medium">用途</label>
                <InputText id="annCatPurpose" v-model="form.Purpose" maxlength="200" />
            </div>
            <div class="flex flex-col gap-2">
                <label for="annCatOrd" class="font-medium">排序</label>
                <InputNumber v-model="form.Ord" inputId="annCatOrd" :min="0" showButtons />
            </div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>
</template>

<script setup lang="ts">
// 辦公用品領用（UsageMode = REQUISITION）：品項由客戶 API 查詢（不主動建檔、不保存庫存），
// 一張領用單可申請多個品項（RES_ttResourceRequestItem），送出時才建立。
import { ResDemoService, ResRuleError, userLabel, type SupplyCatalogItem } from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const emit = defineEmits<{ (e: 'submitted', id: number): void }>();
const toast = useToast();

const keyword = ref('');
const catalog = computed(() => ResDemoService.searchSupplyCatalog(keyword.value));

interface CartLine extends SupplyCatalogItem {
    Quantity: number;
}
const cart = ref<CartLine[]>([]);

const positions = computed(() => ResDemoService.positionsOf());
const form = ref({ submitted: false, Applicant_Org_id: positions.value[0]?.Org_id ?? null, Purpose: '', Remark: '' });
const reviewer = computed(() => ResDemoService.previewReviewer(form.value.Applicant_Org_id));

function inCart(code: string): CartLine | undefined {
    return cart.value.find((c) => c.ResourceCode === code);
}

/** 同一品項在同一張單只出現一次（UNIQUE (Request_id, Resource_id)），重複加入改為加數量 */
function add(item: SupplyCatalogItem) {
    const line = inCart(item.ResourceCode);
    if (line) line.Quantity++;
    else cart.value.push({ ...item, Quantity: 1 });
}

function remove(code: string) {
    cart.value = cart.value.filter((c) => c.ResourceCode !== code);
}

function submit() {
    const f = form.value;
    f.submitted = true;
    if (!f.Purpose.trim() || !f.Applicant_Org_id || cart.value.length === 0) return;
    try {
        const req = ResDemoService.submitRequisition({
            Applicant_Org_id: f.Applicant_Org_id,
            Purpose: f.Purpose,
            Remark: f.Remark,
            items: cart.value.map((c) => ({ ResourceCode: c.ResourceCode, Quantity: c.Quantity }))
        });
        toast.add({ severity: 'success', summary: '已送出領用申請', detail: `#${req.Id} 共 ${cart.value.length} 項，待 ${userLabel(req.Reviewer_User_No)} 審核`, life: 4000 });
        cart.value = [];
        form.value = { submitted: false, Applicant_Org_id: positions.value[0]?.Org_id ?? null, Purpose: '', Remark: '' };
        emit('submitted', req.Id);
    } catch (e) {
        if (e instanceof ResRuleError) toast.add({ severity: 'error', summary: '無法送出', detail: e.message, life: 5000 });
        else throw e;
    }
}
</script>

<template>
    <div class="grid grid-cols-12 gap-6">
        <!-- 品項查詢（客戶 API） -->
        <div class="col-span-12 lg:col-span-7 min-w-0">
            <div class="flex flex-wrap items-center gap-3 mb-3">
                <IconField class="w-full md:w-80">
                    <InputIcon class="pi pi-search" />
                    <InputText v-model="keyword" placeholder="品名、料號、分類" class="w-full" />
                </IconField>
                <span class="text-xs text-muted-color"><i class="pi pi-cloud mr-1"></i>品項與庫存來自客戶系統 API（模擬）</span>
            </div>
            <DataTable :value="catalog" dataKey="ResourceCode" size="small" stripedRows scrollable scrollHeight="26rem">
                <template #empty><div class="text-center text-muted-color py-6">查無品項</div></template>
                <Column header="品項" style="min-width: 12rem">
                    <template #body="{ data }">
                        <div class="font-medium">{{ data.Name }}</div>
                        <div class="text-xs text-muted-color"><span class="font-mono">{{ data.ResourceCode }}</span> · {{ data.Category }}</div>
                    </template>
                </Column>
                <Column header="庫存" style="width: 7rem">
                    <template #body="{ data }">
                        <Tag v-if="data.Stock === 0" value="缺貨" severity="danger" />
                        <span v-else :class="{ 'text-orange-500': data.Stock < 10 }">{{ data.Stock }} {{ data.Unit }}</span>
                    </template>
                </Column>
                <Column style="width: 7rem">
                    <template #body="{ data }">
                        <Button :label="inCart(data.ResourceCode) ? `+1（${inCart(data.ResourceCode)!.Quantity}）` : '加入'" icon="pi pi-plus" size="small" :outlined="!inCart(data.ResourceCode)" @click="add(data)" />
                    </template>
                </Column>
            </DataTable>
            <div class="text-xs text-muted-color mt-2">本系統不保存庫存，庫存以客戶系統為準；缺貨品項仍可申請，由總務視實際情況少發或不發。</div>
        </div>

        <!-- 領用單 -->
        <div class="col-span-12 lg:col-span-5">
            <div class="rounded-border border border-surface-200 dark:border-surface-700 p-4 flex flex-col gap-4">
                <div class="font-semibold text-lg flex items-center gap-2"><i class="pi pi-shopping-bag text-primary"></i>領用單<Badge v-if="cart.length" :value="cart.length" /></div>

                <div v-if="cart.length === 0" class="text-center text-muted-color py-6 rounded-border border border-dashed border-surface-300 dark:border-surface-600">
                    <i class="pi pi-inbox mr-2"></i>從左側加入要領用的品項
                </div>
                <div v-else class="flex flex-col gap-2">
                    <div v-for="c in cart" :key="c.ResourceCode" class="flex items-center gap-2">
                        <div class="flex-1 min-w-0">
                            <div class="text-sm truncate">{{ c.Name }}</div>
                            <div v-if="c.Quantity > c.Stock" class="text-xs text-orange-500">超過客戶系統庫存（{{ c.Stock }} {{ c.Unit }}）</div>
                        </div>
                        <InputNumber v-model="c.Quantity" :min="1" :max="999" showButtons buttonLayout="horizontal" :inputStyle="{ width: '3rem', textAlign: 'center' }" size="small">
                            <template #incrementbuttonicon><span class="pi pi-plus" /></template>
                            <template #decrementbuttonicon><span class="pi pi-minus" /></template>
                        </InputNumber>
                        <span class="text-sm text-muted-color w-6">{{ c.Unit }}</span>
                        <Button icon="pi pi-trash" text rounded severity="danger" size="small" aria-label="移除" @click="remove(c.ResourceCode)" />
                    </div>
                </div>
                <Message v-if="form.submitted && cart.length === 0" severity="error" size="small" variant="simple">請至少加入一項用品</Message>

                <div class="flex flex-col gap-2">
                    <label class="font-medium">申請單位 <span class="text-red-500">*</span></label>
                    <Select v-model="form.Applicant_Org_id" :options="positions" optionLabel="label" optionValue="Org_id" />
                    <small class="text-muted-color">審核主管：<span class="text-color">{{ reviewer ? userLabel(reviewer) : '（找不到主管）' }}</span></small>
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">申請事由 <span class="text-red-500">*</span></label>
                    <InputText v-model="form.Purpose" maxlength="200" placeholder="例如：部門文具補充" :invalid="form.submitted && !form.Purpose.trim()" />
                    <Message v-if="form.submitted && !form.Purpose.trim()" severity="error" size="small" variant="simple">請填寫申請事由</Message>
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">備註</label>
                    <Textarea v-model="form.Remark" rows="2" maxlength="500" autoResize />
                </div>
                <Button label="送出領用申請" icon="pi pi-send" @click="submit" />
                <div class="text-xs text-muted-color">送出後品項與數量不可修改；整張單一起審核、一起發放。</div>
            </div>
        </div>
    </div>
</template>

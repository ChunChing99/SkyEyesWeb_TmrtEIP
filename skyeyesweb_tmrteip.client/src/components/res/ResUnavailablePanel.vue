<script setup lang="ts">
// 暫停借用設定（RES_tbResourceUnavailable，總務維護）：保養、維修、驗車、內部保留等期間鎖定時段。
// 與審核中／已核准的預約衝突時不可儲存，須先聯繫申請人取消或改期；取消設定以 Enabled = false 表示，紀錄保留。
import { BOOKING_TYPES, nowText, REASON_TYPES, RESOURCE_TYPES, ResDemoService, ResRuleError, userName, type ReasonType, type ResUnavailable } from '@/pages/RES/resDemoService';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const toast = useToast();
const confirm = useConfirm();

const rows = computed(() => ResDemoService.getUnavailable());

function statusOf(u: ResUnavailable): { label: string; severity: 'success' | 'info' | 'secondary' | 'warn' } {
    if (!u.Enabled) return { label: '已取消', severity: 'secondary' };
    const now = nowText();
    if (now >= u.StartTime && now < u.EndTime) return { label: '暫停中', severity: 'warn' };
    if (now < u.StartTime) return { label: '尚未開始', severity: 'info' };
    return { label: '已結束', severity: 'secondary' };
}

const resourceOptions = computed(() =>
    BOOKING_TYPES.map((t) => ({
        label: RESOURCE_TYPES[t].label,
        items: ResDemoService.getResources(t).map((r) => ({ label: r.Name, value: r.Id }))
    }))
);
const reasonOptions = Object.entries(REASON_TYPES).map(([value, label]) => ({ label, value }));

function at(offset: number, h: number): Date {
    const d = new Date().addDays(offset);
    d.setHours(h, 0, 0, 0);
    return d;
}

const form = ref({ visible: false, submitted: false, Resource_id: null as number | null, ReasonType: 'MAINTENANCE' as ReasonType, Reason: '', start: at(1, 8), end: at(1, 18) });

function openNew() {
    form.value = { visible: true, submitted: false, Resource_id: null, ReasonType: 'MAINTENANCE', Reason: '', start: at(1, 8), end: at(1, 18) };
}

function save() {
    const f = form.value;
    f.submitted = true;
    if (!f.Resource_id) return;
    try {
        ResDemoService.addUnavailable({ Resource_id: f.Resource_id, ReasonType: f.ReasonType, Reason: f.Reason, StartTime: f.start.format('yyyy-MM-dd hh:mm'), EndTime: f.end.format('yyyy-MM-dd hh:mm') });
        f.visible = false;
        toast.add({ severity: 'success', summary: '已設定暫停借用', detail: '已同步鎖定資源行事曆時段', life: 3000 });
    } catch (e) {
        if (e instanceof ResRuleError) toast.add({ severity: 'error', summary: '無法儲存', detail: e.message, life: 6000 });
        else throw e;
    }
}

function cancelRow(u: ResUnavailable) {
    confirm.require({
        header: '取消暫停借用',
        message: `確定取消「${ResDemoService.getResource(u.Resource_id)?.Name}」${u.StartTime}～${u.EndTime} 的暫停設定？時段將立即釋放。`,
        icon: 'pi pi-exclamation-triangle',
        rejectProps: { label: '返回', severity: 'secondary', outlined: true },
        acceptProps: { label: '取消設定', severity: 'danger' },
        accept: () => {
            ResDemoService.cancelUnavailable(u.Id);
            toast.add({ severity: 'info', summary: '已取消暫停借用', life: 2500 });
        }
    });
}
</script>

<template>
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div class="text-sm text-muted-color">預約類資源的保養、維修、檢驗或內部保留期間；設定後顯示於資源行事曆並鎖定時段。長期不可使用（報廢、移撥）請改為停用資源。</div>
        <Button label="新增暫停借用" icon="pi pi-plus" @click="openNew" />
    </div>

    <DataTable :value="rows" dataKey="Id" stripedRows scrollable>
        <template #empty><div class="text-center text-muted-color py-6">尚無暫停借用設定</div></template>
        <Column header="資源" style="min-width: 12rem">
            <template #body="{ data }">
                <div class="font-medium" :class="{ 'text-muted-color line-through': !data.Enabled }">{{ ResDemoService.getResource(data.Resource_id)?.Name }}</div>
                <div class="text-xs text-muted-color">{{ RESOURCE_TYPES[ResDemoService.getResource(data.Resource_id)!.ResourceType].label }}</div>
            </template>
        </Column>
        <Column header="原因" style="min-width: 12rem">
            <template #body="{ data }">
                <Tag :value="REASON_TYPES[data.ReasonType as ReasonType]" severity="secondary" class="mr-2" />
                <span class="text-sm">{{ data.Reason }}</span>
            </template>
        </Column>
        <Column header="期間" style="min-width: 12rem">
            <template #body="{ data }">
                <div class="text-sm">{{ data.StartTime }}</div>
                <div class="text-sm text-muted-color">～ {{ data.EndTime }}</div>
            </template>
        </Column>
        <Column header="狀態" style="width: 7rem">
            <template #body="{ data }"><Tag :value="statusOf(data).label" :severity="statusOf(data).severity" /></template>
        </Column>
        <Column header="設定人" style="width: 8rem">
            <template #body="{ data }">
                <div class="text-sm">{{ userName(data.insert_user) }}</div>
                <div class="text-xs text-muted-color">{{ data.insert_dt }}</div>
            </template>
        </Column>
        <Column style="width: 7rem">
            <template #body="{ data }">
                <Button v-if="data.Enabled && data.EndTime > nowText()" label="取消" icon="pi pi-times" size="small" severity="danger" outlined @click="cancelRow(data)" />
            </template>
        </Column>
    </DataTable>

    <Dialog v-model:visible="form.visible" header="新增暫停借用" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label class="font-medium">資源 <span class="text-red-500">*</span></label>
                <Select v-model="form.Resource_id" :options="resourceOptions" optionLabel="label" optionValue="value" optionGroupLabel="label" optionGroupChildren="items" placeholder="請選擇預約類資源" :invalid="form.submitted && !form.Resource_id" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-3">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">原因類別</label>
                    <Select v-model="form.ReasonType" :options="reasonOptions" optionLabel="label" optionValue="value" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">原因說明</label>
                    <InputText v-model="form.Reason" maxlength="200" placeholder="例如：5 萬公里定期保養" />
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="flex flex-col gap-2">
                    <label class="font-medium">開始</label>
                    <DatePicker v-model="form.start" showTime hourFormat="24" :stepMinute="30" dateFormat="yy-mm-dd" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-medium">結束</label>
                    <DatePicker v-model="form.end" showTime hourFormat="24" :stepMinute="30" dateFormat="yy-mm-dd" :invalid="form.end <= form.start" />
                </div>
            </div>
            <div class="text-xs text-muted-color">若與審核中或已核准的預約重疊，系統會列出衝突的預約且不允許儲存；請先聯繫申請人取消或改期（系統不自動取消既有預約）。</div>
        </div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="form.visible = false" />
            <Button label="儲存" icon="pi pi-check" @click="save" />
        </template>
    </Dialog>
</template>

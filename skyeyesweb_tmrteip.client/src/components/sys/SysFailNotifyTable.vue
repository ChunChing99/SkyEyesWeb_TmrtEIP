<script setup lang="ts">
// 失敗通知對象編輯（SYS_tbScheduleNotify／SYS_tbApiMonitorNotify 共用）：每人一列，設定連續失敗門檻、恢復通知與啟用。
// 只在對話框內編輯，由上層按「儲存」時與主檔一起寫入。
import { INACTIVE_USERS, newFormRow, USERS, userLabel, type FailNotifyFormRow } from '@/pages/SYS/sysFailNotifyDemo';
import { computed } from 'vue';

const props = withDefaults(
    defineProps<{
        /** 目前連續失敗次數；新增時為 null（不顯示「目前狀況」） */
        failCount: number | null;
        /** 連續失敗如何計算的說明 */
        countRule: string;
        submitted?: boolean;
        error?: string | null;
    }>(),
    { submitted: false, error: null }
);
const rows = defineModel<FailNotifyFormRow[]>('rows', { required: true });

const usedUsers = computed(() => new Set(rows.value.map((n) => n.User_No)));

function userOptionsFor(n: FailNotifyFormRow) {
    return USERS.map((u) => ({ ...u, disabled: u.value !== n.User_No && usedUsers.value.has(u.value) }));
}

function add() {
    rows.value = [...rows.value, newFormRow(USERS.find((u) => !usedUsers.value.has(u.value))?.value ?? '')];
}

function remove(n: FailNotifyFormRow) {
    rows.value = rows.value.filter((x) => x._key !== n._key);
}

/** 依目前連續失敗次數說明此列下一次何時通知 */
function hint(n: FailNotifyFormRow): string {
    const count = props.failCount ?? 0;
    if (!n.Enabled) return '停用，不發送';
    if (INACTIVE_USERS.includes(n.User_No)) return '帳號已停用，發送時略過';
    if (count >= n.FailThreshold) return `已通知（目前連續失敗 ${count} 次）${n.NotifyRecovery ? '，恢復時通知' : ''}`;
    return `再失敗 ${n.FailThreshold - count} 次通知`;
}
</script>

<template>
    <div class="flex items-start justify-between gap-4 mb-3">
        <div class="text-sm text-muted-color leading-relaxed">
            {{ countRule }}連續失敗次數<b>剛好等於</b>門檻時通知該人員，同一段連續失敗只通知一次；可依人員設定不同門檻逐級通報。<br />
            已收到失敗通知者，勾選「恢復通知」時於恢復成功後再通知一次。通知對象限系統帳號（SYS_tbUser），每人一列。
        </div>
        <Button label="新增" icon="pi pi-plus" size="small" :disabled="usedUsers.size >= USERS.length" @click="add" />
    </div>
    <DataTable :value="rows" dataKey="_key" size="small" stripedRows>
        <template #empty>
            <div class="text-center text-muted-color py-6"><i class="pi pi-bell-slash mr-2"></i>尚未設定通知對象，失敗時只在平台顯示</div>
        </template>
        <Column header="通知對象" style="min-width: 16rem">
            <template #body="{ data }">
                <Select v-model="data.User_No" :options="userOptionsFor(data)" optionLabel="label" optionValue="value" optionDisabled="disabled" placeholder="選擇人員" filter class="w-full" :invalid="submitted && !data.User_No" />
            </template>
        </Column>
        <Column header="連續失敗門檻" style="width: 10rem">
            <template #body="{ data }">
                <InputNumber v-model="data.FailThreshold" :min="1" :max="999" suffix=" 次" showButtons buttonLayout="horizontal" :step="1" inputClass="w-14 text-center" class="w-36" />
            </template>
        </Column>
        <Column header="恢復通知" style="width: 6rem">
            <template #body="{ data }"><Checkbox v-model="data.NotifyRecovery" binary /></template>
        </Column>
        <Column header="啟用" style="width: 5rem">
            <template #body="{ data }"><ToggleSwitch v-model="data.Enabled" /></template>
        </Column>
        <Column v-if="failCount !== null" header="目前狀況" style="min-width: 12rem">
            <template #body="{ data }"><span class="text-xs text-muted-color">{{ data.User_No ? hint(data) : '' }}</span></template>
        </Column>
        <Column style="width: 3.5rem">
            <template #body="{ data }">
                <Button v-tooltip.left="`移除 ${data.User_No ? userLabel(data.User_No) : ''}`" icon="pi pi-trash" text rounded size="small" severity="danger" @click="remove(data)" />
            </template>
        </Column>
    </DataTable>
    <Message v-if="submitted && error" severity="error" size="small" class="mt-3">{{ error }}</Message>
    <div class="text-xs text-muted-color mt-3">
        <i class="pi pi-info-circle mr-1"></i>通知管道（Email／站內通知）由應用層決定；發送結果只寫實體 LOG，不另建發送紀錄表。帳號停用（SYS_tbUser.IsActive = false）者發送時略過。
    </div>
</template>

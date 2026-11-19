<script setup lang="ts">
// 簽核對象選擇視窗：以浮窗列出角色或人員清單，可依代碼／名稱搜尋，點選一筆即帶回並關閉。
// 角色與人員分開挑選（WF_tbDefineNodeApprover 每筆 ApproveRole／ApproveUser_No 擇一）。
// 正式版清單由程式碼定義的角色清單與 SYS_tbUser 提供。
import { ROLE_OPTIONS, USER_OPTIONS } from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';

export type ApproverPickKind = 'ROLE' | 'USER';

const props = defineProps<{
    kind: ApproverPickKind;
    /** 目前已選的代碼（清單中標示） */
    value: string | null;
}>();

const visible = defineModel<boolean>('visible', { required: true });

const emit = defineEmits<{
    pick: [value: string];
}>();

const keyword = ref('');

// 每次開啟都清空搜尋條件
watch(visible, (v) => {
    if (v) keyword.value = '';
});

// 人員選項的 label 以帳號開頭（例如「E10021 王小明（資訊處）」），清單中拆成代碼與名稱兩欄
const rows = computed(() =>
    (props.kind === 'ROLE' ? ROLE_OPTIONS : USER_OPTIONS).map((o) => ({
        code: o.value,
        name: o.label.startsWith(o.value) ? o.label.slice(o.value.length).trim() : o.label
    }))
);

const filtered = computed(() => {
    const k = keyword.value.trim().toLowerCase();
    if (!k) return rows.value;
    return rows.value.filter((r) => r.code.toLowerCase().includes(k) || r.name.toLowerCase().includes(k));
});

function pick(code: string) {
    emit('pick', code);
    visible.value = false;
}

/** 搜尋結果只剩一筆時，按 Enter 直接選取 */
function onEnter() {
    if (filtered.value.length === 1) pick(filtered.value[0]!.code);
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="kind === 'ROLE' ? '選擇角色' : '選擇人員'" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <IconField class="mb-3">
            <InputIcon class="pi pi-search" />
            <InputText v-model="keyword" :placeholder="kind === 'ROLE' ? '搜尋角色代碼或名稱' : '搜尋帳號、姓名或單位'" class="w-full" autofocus @keydown.enter="onEnter" />
        </IconField>
        <DataTable :value="filtered" dataKey="code" size="small" scrollable scrollHeight="20rem" :rowClass="() => 'cursor-pointer'" @rowClick="pick($event.data.code)">
            <template #empty><div class="text-center text-muted-color py-4">查無符合的{{ kind === 'ROLE' ? '角色' : '人員' }}</div></template>
            <Column field="code" :header="kind === 'ROLE' ? '角色代碼' : '帳號'" style="width: 9rem">
                <template #body="{ data }"><span class="font-mono">{{ data.code }}</span></template>
            </Column>
            <Column field="name" :header="kind === 'ROLE' ? '角色名稱' : '姓名（單位）'" />
            <Column style="width: 3rem">
                <template #body="{ data }"><i v-if="data.code === value" class="pi pi-check text-primary"></i></template>
            </Column>
        </DataTable>
        <div class="text-xs text-muted-color mt-2">共 {{ filtered.length }} 筆；點選一筆即帶入</div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
        </template>
    </Dialog>
</template>

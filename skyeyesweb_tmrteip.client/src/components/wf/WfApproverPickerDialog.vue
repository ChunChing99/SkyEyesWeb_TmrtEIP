<script setup lang="ts">
// 簽核對象選擇視窗：以浮窗列出人員或部門清單，可依代碼／名稱搜尋，點選一筆即帶回並關閉。
// USER 類型挑選 ApproveUser_No；ORG_RANK／ORG_MGR／ORG_ALL 類型挑選 ApproveOrg_id（部門本身，不含下層單位）。
// 正式版清單由 SYS_tbUser／SYS_tbOrg 提供。
import { ORG_OPTIONS, USER_OPTIONS } from '@/pages/WF/wfDemoService';
import { computed, ref, watch } from 'vue';

export type ApproverPickKind = 'USER' | 'ORG';

const props = defineProps<{
    kind: ApproverPickKind;
    /** 目前已選的代碼（清單中標示；部門為 Id 字串） */
    value: string | null;
}>();

const visible = defineModel<boolean>('visible', { required: true });

const emit = defineEmits<{
    pick: [value: string];
}>();

const keyword = ref('');
const isUser = computed(() => props.kind === 'USER');

// 每次開啟都清空搜尋條件
watch(visible, (v) => {
    if (v) keyword.value = '';
});

// 人員選項的 label 以帳號開頭（例如「E10021 王小明（資訊處）」），清單中拆成代碼與名稱兩欄
const rows = computed(() =>
    isUser.value
        ? USER_OPTIONS.map((o) => ({ code: o.value, name: o.label.startsWith(o.value) ? o.label.slice(o.value.length).trim() : o.label }))
        : ORG_OPTIONS.map((o) => ({ code: String(o.value), name: o.label }))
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
    <Dialog v-model:visible="visible" :header="isUser ? '選擇人員' : '選擇部門'" modal :style="{ width: '32rem' }" :breakpoints="{ '640px': '92vw' }">
        <IconField class="mb-3">
            <InputIcon class="pi pi-search" />
            <InputText v-model="keyword" :placeholder="isUser ? '搜尋帳號、姓名或單位' : '搜尋部門代碼或名稱'" class="w-full" autofocus @keydown.enter="onEnter" />
        </IconField>
        <DataTable :value="filtered" dataKey="code" size="small" scrollable scrollHeight="20rem" :rowClass="() => 'cursor-pointer'" @rowClick="pick($event.data.code)">
            <template #empty><div class="text-center text-muted-color py-4">查無符合的{{ isUser ? '人員' : '部門' }}</div></template>
            <Column field="code" :header="isUser ? '帳號' : '部門代碼'" style="width: 9rem">
                <template #body="{ data }"><span class="font-mono">{{ data.code }}</span></template>
            </Column>
            <Column field="name" :header="isUser ? '姓名（單位）' : '部門名稱'" />
            <Column style="width: 3rem">
                <template #body="{ data }"><i v-if="data.code === value" class="pi pi-check text-primary"></i></template>
            </Column>
        </DataTable>
        <div class="text-xs text-muted-color mt-2">共 {{ filtered.length }} 筆；點選一筆即帶入{{ isUser ? '' : '（僅該部門本身，不含下層單位）' }}</div>
        <template #footer>
            <Button label="取消" severity="secondary" text @click="visible = false" />
        </template>
    </Dialog>
</template>

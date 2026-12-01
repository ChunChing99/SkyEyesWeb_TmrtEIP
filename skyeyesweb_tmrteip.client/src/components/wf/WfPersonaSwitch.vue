<script setup lang="ts">
// DEMO 切換身分：電子簽核執行期頁面（待我簽核／我的申請／簽核歷程／代理人設定）共用同一個目前登入者，
// 切換後各頁面即以該人員視角呈現；正式版由登入資訊決定，不提供此元件。
import { DEMO_USERS, WfRuntimeDemoService } from '@/pages/WF/wfRuntimeDemoService';
import { computed } from 'vue';

const persona = computed({
    get: () => WfRuntimeDemoService.currentUser,
    set: (v: string) => (WfRuntimeDemoService.currentUser = v)
});
</script>

<template>
    <div class="flex flex-col gap-1">
        <label class="text-xs text-muted-color"><i class="pi pi-user-edit mr-1"></i>DEMO 切換身分</label>
        <Select v-model="persona" :options="DEMO_USERS" optionLabel="Name" optionValue="User_No" class="w-full sm:w-72">
            <template #value="{ value }">
                <span>{{ DEMO_USERS.find((u) => u.User_No === value)?.Name }}</span>
                <span class="text-muted-color text-sm ml-2">{{ DEMO_USERS.find((u) => u.User_No === value)?.Title }}</span>
            </template>
            <template #option="{ option }">
                <span class="font-mono text-xs text-muted-color mr-2">{{ option.User_No }}</span>
                <span>{{ option.Name }}</span>
                <span class="text-muted-color text-sm ml-2">{{ option.Title }}</span>
            </template>
        </Select>
    </div>
</template>

<script setup lang="ts">
// DEMO 選單：先以靜態資料呈現 EIP 預計的功能模組（對應 docs/schemas/database_schema.md 規劃的資料表）。
// 正式版會改由 SYS_tbMenu（POST /api/Base/GetRouterData）動態產生。
// 尚未開發的功能點擊時只跳提示，不做導頁。
import AppMenuItem from '@/sakai/layout/AppMenuItem.vue';
import type { MenuItem } from 'primevue/menuitem';
import { useToast } from 'primevue/usetoast';
import { ref } from 'vue';

const toast = useToast();

function demoItem(label: string, icon: string): MenuItem {
    return {
        label,
        icon: `pi pi-fw ${icon}`,
        command: () => toast.add({ severity: 'info', summary: label, detail: 'DEMO 版：此功能尚在開發中', life: 2500 })
    };
}

const model = ref<MenuItem[]>([
    {
        label: '首頁',
        items: [{ label: '首頁', icon: 'pi pi-fw pi-home', to: '/home' }]
    },
    {
        label: '行事曆',
        items: [
            // 行事曆：個人／自訂群組／組織／權限群組／全公司／資源行事曆（DEMO，可切換身分）
            { label: '行事曆', icon: 'pi pi-fw pi-calendar', to: '/CAL/Calendar' }
        ]
    },
    {
        label: '電子簽核',
        items: [
            // 簽核流程清單為電子簽核樣板的入口；設計頁由清單進入，不另列選單
            { label: '簽核流程設計', icon: 'pi pi-fw pi-sitemap', to: '/WF/FlowList' },
            { label: '待我簽核', icon: 'pi pi-fw pi-pen-to-square', to: '/WF/MyTodo' },
            { label: '我的申請', icon: 'pi pi-fw pi-send', to: '/WF/MyApply' },
            { label: '簽核歷程', icon: 'pi pi-fw pi-history', to: '/WF/SignHistory' },
            // 代理人設定維護 SYS_tbDelegate（跨模組共用），目前放在電子簽核選單下
            { label: '代理人設定', icon: 'pi pi-fw pi-user-edit', to: '/WF/DelegateSetting' }
        ]
    },
    {
        label: '公告管理',
        items: [
            // 公告管理：公告清單／公告審核／置頂排序／分類維護（DEMO，可切換身分）；由直屬主管審核，不走電子簽核
            { label: '公告管理', icon: 'pi pi-fw pi-megaphone', to: '/ANN/AnnouncementAdmin' }
        ]
    },
    {
        label: '知識管理',
        items: [
            // 知識管理後台：知識清單／分類維護／操作紀錄（DEMO）；前台知識查詢尚未建置
            { label: '知識管理', icon: 'pi pi-fw pi-book', to: '/KM/KnowledgeAdmin' },
            demoItem('知識查詢', 'pi-search')
        ]
    },
    {
        label: '資源管理',
        items: [
            // 資源申請：預約／領用／我的申請／待我審核／總務辦理／暫停借用（DEMO，可切換身分）
            { label: '資源申請', icon: 'pi pi-fw pi-calendar-plus', to: '/RES/ResourceRequest' },
            { label: '用品領用', icon: 'pi pi-fw pi-box', to: '/RES/ResourceRequest?tab=supply' }
        ]
    },
    {
        label: '書表管理',
        items: [
            // 書表：raw data 維護 → HTML 書表產生 → 電子簽核送審（DEMO）
            { label: '3-1人力統計', icon: 'pi pi-fw pi-users', to: '/RPT/HrStat' }
        ]
    },
    {
        label: '文件管理',
        items: [demoItem('表單／文件', 'pi-file'), demoItem('文件版本', 'pi-copy')]
    },
    {
        label: '人事組織',
        items: [demoItem('組織架構', 'pi-sitemap'), demoItem('員工資料', 'pi-id-card')]
    },
    {
        label: '系統管理',
        path: '/system',
        items: [
            {
                label: '系統設定',
                icon: 'pi pi-fw pi-cog',
                path: '/setting',
                items: [demoItem('選單管理', 'pi-bars'), demoItem('權限群組', 'pi-lock'), demoItem('密碼規則', 'pi-key')]
            },
            // 排程管理：SYS_tbSchedule／SYS_tbScheduleTrigger／SYS_ttScheduleLog（DEMO，含模擬 BackgroundWorker）
            { label: '排程管理', icon: 'pi pi-fw pi-stopwatch', to: '/SYS/Schedule' },
            // WEB API 監控：SYS_tbApiMonitor／SYS_ttApiMonitorLog／SYS_tbApiMonitorNotify（DEMO，含模擬外部呼叫）
            { label: 'WEB API 監控', icon: 'pi pi-fw pi-wave-pulse', to: '/SYS/ApiMonitor' },
            demoItem('操作日誌', 'pi-list')
        ]
    }
]);
</script>

<template>
    <ul class="layout-menu">
        <template v-for="(item, i) in model" :key="i">
            <!-- collapsibleRoot：點擊群組標題可收折其下的第二層選單 -->
            <AppMenuItem v-if="!item.separator" :item="item" :index="i" collapsibleRoot />
            <li v-if="item.separator" class="menu-separator"></li>
        </template>
    </ul>
</template>

<script setup lang="ts">
// 比照 src/sakai/layout/AppTopbar.vue：左側選單收合鈕 + Logo，右側深色模式、通知、使用者選單。
// 通知中的公告讀取公告管理 DEMO（pages/ANN/annDemoService.ts）：有勾選通知、已上架且對象包含本人者。
// DEMO 版：簽核通知與使用者資訊為假資料，登出只回到登入頁（/），不清除 token。
// 帳號選單的「自訂首頁」只在首頁（route name = 'home'）且尚未進入自訂模式時出現。
import AnnReadDialog from '@/components/ann/AnnReadDialog.vue';
import { AnnDemoService, type Announcement } from '@/pages/ANN/annDemoService';
import { useHomeCustomize } from '@/pages/Home/useHomeCustomize';
import { dayText, HOME_USER, orgName } from '@/pages/RES/resDemoService';
import { useLayout } from '@/sakai/layout/composables/layout';
import type Menu from 'primevue/menu';
import type { MenuItem } from 'primevue/menuitem';
import type Popover from 'primevue/popover';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const { toggleMenu, toggleDarkMode, isDarkTheme } = useLayout();
const router = useRouter();
const route = useRoute();
const homeCustomize = useHomeCustomize();
const toast = useToast();

// 深色主題改用白字版 Logo（同 system_web 設計稿：淺色 sys_logo.svg／深色 sys_logo_w.svg）
const logoSrc = computed(() => `${import.meta.env.BASE_URL}images/${isDarkTheme.value ? 'sys_logo_w.svg' : 'sys_logo.svg'}`);

const notifyPanel = ref<InstanceType<typeof Popover> | null>(null);
const userMenu = ref<InstanceType<typeof Menu> | null>(null);

const annReader = ref<InstanceType<typeof AnnReadDialog> | null>(null);

interface Notification {
    key: string;
    icon: string;
    color: string;
    text: string;
    /** YYYY-MM-DD HH:mm */
    at: string;
    unread: boolean;
    announcement?: Announcement;
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).format('yyyy-MM-dd hh:mm');

/** 簽核通知尚無來源資料，沿用假資料；打開通知面板即視為看過 */
const signSeen = ref(false);
const signNotices: Omit<Notification, 'unread'>[] = [
    { key: 'sign-1', icon: 'pi pi-pen-to-square', color: 'text-orange-500', text: '陳怡君 送出「採購申請單」待您簽核', at: minutesAgo(10) },
    { key: 'sign-2', icon: 'pi pi-check-circle', color: 'text-green-500', text: '您的「請假單」已核准', at: minutesAgo(60) }
];

const notifications = computed<Notification[]>(() =>
    [
        ...signNotices.map((n) => ({ ...n, unread: !signSeen.value })),
        ...AnnDemoService.notices(HOME_USER).map((a) => ({
            key: a.AnnouncementId,
            icon: 'pi pi-megaphone',
            color: 'text-cyan-500',
            text: `${orgName(a.PublishOrg_id)}發布新公告：${a.Subject}`,
            at: a.Notified_dt!,
            unread: !AnnDemoService.isRead(a.AnnouncementId, HOME_USER),
            announcement: a
        }))
    ].sort((a, b) => b.at.localeCompare(a.at))
);
const hasUnread = computed(() => notifications.value.some((n) => n.unread));

function timeLabel(at: string): string {
    const [day = '', time = ''] = at.split(' ');
    if (day === AnnDemoService.now.slice(0, 10)) return `今天 ${time}`;
    return day === dayText(-1) ? `昨天 ${time}` : `${day.slice(5)} ${time}`;
}

function openNotice(a: Announcement) {
    notifyPanel.value?.hide();
    annReader.value?.open(a);
}

// 每個頁面都有頂列，由此定時更新目前時間，讓公告到點上架時通知自動出現
let timer: number | undefined;
onMounted(() => {
    AnnDemoService.tick();
    timer = window.setInterval(() => AnnDemoService.tick(), 15_000);
});
onUnmounted(() => window.clearInterval(timer));

const userMenuItems = computed<MenuItem[]>(() => [
    { label: '王小明', items: [
        { label: '個人資料', icon: 'pi pi-user', command: () => showDemo('個人資料') },
        { label: '變更密碼', icon: 'pi pi-key', command: () => showDemo('變更密碼') },
        {
            label: '自訂首頁',
            icon: 'pi pi-objects-column',
            visible: route.name === 'home' && !homeCustomize.editing.value,
            command: () => homeCustomize.requestEnter()
        },
        { separator: true },
        { label: '登出', icon: 'pi pi-sign-out', command: () => router.push('/') }
    ] }
]);

function showDemo(label: string) {
    toast.add({ severity: 'info', summary: label, detail: 'DEMO 版：此功能尚在開發中', life: 2500 });
}
</script>

<template>
    <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" @click="toggleMenu">
                <i class="pi pi-bars"></i>
            </button>
            <router-link to="/home" class="layout-topbar-logo">
                <!-- 圖檔放在 public/images；正式環境部署於子路徑，需加上 BASE_URL -->
                <!-- 高度比照 system_web 設計稿（60px Banner 配 47px Logo）；Header 4rem，扣掉底部 3px 品牌線後仍有上下留白 -->
                <img :src="logoSrc" alt="台中捷運 EIP" class="h-20 w-auto" />
            </router-link>
        </div>

        <div class="layout-topbar-actions">
            <div class="layout-config-menu">
                <button type="button" class="layout-topbar-action" title="切換深色模式" @click="toggleDarkMode">
                    <i :class="['pi', { 'pi-moon': isDarkTheme, 'pi-sun': !isDarkTheme }]"></i>
                </button>
                <button type="button" class="layout-topbar-action relative" :class="{ 'notify-dot': hasUnread }" title="通知" @click="notifyPanel?.toggle($event)">
                    <i class="pi pi-bell"></i>
                </button>
                <Popover ref="notifyPanel" @show="signSeen = true">
                    <div class="w-80">
                        <div class="font-semibold mb-3">通知</div>
                        <ul class="list-none p-0 m-0 max-h-96 overflow-y-auto">
                            <li v-for="n in notifications" :key="n.key" class="border-b border-surface last:border-b-0">
                                <component
                                    :is="n.announcement ? 'button' : 'div'"
                                    :type="n.announcement ? 'button' : undefined"
                                    class="flex items-start gap-3 w-full text-left py-2"
                                    :class="{ 'cursor-pointer rounded-border hover:bg-emphasis transition-colors': n.announcement }"
                                    @click="n.announcement && openNotice(n.announcement)"
                                >
                                    <i :class="[n.icon, n.color, 'mt-1']"></i>
                                    <span class="flex-1 min-w-0">
                                        <span class="block text-surface-900 dark:text-surface-0 leading-normal" :class="{ 'font-semibold': n.announcement && n.unread }">{{ n.text }}</span>
                                        <span class="block text-muted-color text-sm">{{ timeLabel(n.at) }}</span>
                                    </span>
                                    <Badge v-if="n.announcement && n.unread" value="未讀" severity="danger" class="shrink-0" />
                                </component>
                            </li>
                        </ul>
                    </div>
                </Popover>
            </div>

            <!-- 不套 layout-topbar-action：Sakai 會把該 class 內的 span 隱藏，且固定為 2.5rem 圓形按鈕 -->
            <button type="button" class="flex items-center gap-2 rounded-full p-1 lg:pr-3 cursor-pointer text-color hover:bg-emphasis transition-colors" @click="userMenu?.toggle($event)">
                <Avatar label="王" shape="circle" class="bg-primary! text-primary-contrast!" />
                <span class="hidden lg:inline">王小明</span>
                <i class="pi pi-angle-down hidden lg:inline"></i>
            </button>
            <Menu ref="userMenu" :model="userMenuItems" popup />
        </div>
        <AnnReadDialog ref="annReader" :user="HOME_USER" />
    </div>
</template>

<style scoped>
.notify-dot::after {
    content: '';
    position: absolute;
    top: 0.45rem;
    right: 0.45rem;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background-color: var(--p-red-500);
}
</style>

<script setup lang="ts">
import { useLayout } from '@/sakai/layout/composables/layout';
import type { MenuItem } from 'primevue/menuitem';
import { computed, ref, watch, type PropType } from 'vue';
import { useRoute } from 'vue-router';

const { layoutState, isDesktop } = useLayout();

const props = defineProps({
    item: {
        type: Object as PropType<MenuItem>,
        default: () => ({})
    },
    root: {
        type: Boolean,
        default: true
    },
    parentPath: {
        type: String,
        default: null
    },
    /** 第一層群組標題可點擊收折其下的第二層選單，預設只展開目前頁面所在的群組（Sakai 原版群組固定展開，預設 false 維持原行為） */
    collapsibleRoot: {
        type: Boolean,
        default: false
    }
});

const route = useRoute();
const isRootCollapsible = computed(() => props.root && props.collapsibleRoot && !!props.item.items?.length);
const rootExpanded = ref(true);

/** 子孫選單是否包含目前頁面（比對 to 的路徑部分，忽略 query） */
function containsRoute(items: MenuItem[] | undefined, path: string): boolean {
    return (items ?? []).some((child) => (typeof child.to === 'string' && child.to.split('?')[0] === path) || containsRoute(child.items, path));
}

// 只展開目前頁面所在的群組：載入及每次導頁時，含目前頁面的群組展開、其餘收折（之後仍可手動點標題切換）
watch(
    () => route.path,
    (path) => {
        if (isRootCollapsible.value) {
            rootExpanded.value = containsRoute(props.item.items, path);
        }
    },
    { immediate: true }
);

function toggleRoot() {
    rootExpanded.value = !rootExpanded.value;
}

const fullPath = computed(() => (props.item.path ? (props.parentPath ? props.parentPath + props.item.path : props.item.path) : null));

const isActive = computed(() => {
    return props.item.path ? layoutState.activePath?.startsWith(fullPath.value) : layoutState.activePath === props.item.to;
});

const itemClick = (event: Event, item: MenuItem) => {
    if (item.disabled) {
        event.preventDefault();
        return;
    }

    if (item.command) {
        item.command({ originalEvent: event, item: item });
    }

    if (item.items) {
        if (isActive.value) {
            layoutState.activePath = (layoutState.activePath ?? '').replace(item.path, '');
        } else {
            layoutState.activePath = fullPath.value;
            layoutState.menuHoverActive = true;
        }
    } else {
        layoutState.overlayMenuActive = false;
        layoutState.mobileMenuActive = false;
        layoutState.menuHoverActive = false;
    }
};

const onMouseEnter = () => {
    if (isDesktop() && props.root && props.item.items && layoutState.menuHoverActive) {
        layoutState.activePath = fullPath.value;
    }
};
</script>

<template>
    <li :class="{ 'layout-root-menuitem': root, 'active-menuitem': isActive }">
        <button
            v-if="isRootCollapsible && item.visible !== false"
            type="button"
            class="layout-menuitem-root-text layout-menuitem-root-toggle"
            :class="{ 'layout-menuitem-root-collapsed': !rootExpanded }"
            :aria-expanded="rootExpanded"
            @click="toggleRoot"
        >
            <span>{{ item.label }}</span>
            <i class="pi pi-fw pi-angle-down layout-submenu-toggler" />
        </button>
        <div v-else-if="root && item.visible !== false" class="layout-menuitem-root-text">{{ item.label }}</div>
        <a v-if="(!item.to || item.items) && item.visible !== false" :href="item.url" @click="itemClick($event, item)" :class="item.class" :target="item.target" tabindex="0" @mouseenter="onMouseEnter">
            <i :class="item.icon" class="layout-menuitem-icon" />
            <span class="layout-menuitem-text">{{ item.label }}</span>
            <i class="pi pi-fw pi-angle-down layout-submenu-toggler" v-if="item.items" />
        </a>
        <router-link v-if="item.to && !item.items && item.visible !== false" @click="itemClick($event, item)" exactActiveClass="active-route" :class="item.class" tabindex="0" :to="item.to" @mouseenter="onMouseEnter">
            <i :class="item.icon" class="layout-menuitem-icon" />
            <span class="layout-menuitem-text">{{ item.label }}</span>
            <i class="pi pi-fw pi-angle-down layout-submenu-toggler" v-if="item.items" />
        </router-link>
        <Transition v-if="item.items && item.visible !== false" name="layout-submenu">
            <ul v-show="root ? !isRootCollapsible || rootExpanded : isActive" class="layout-submenu">
                <app-menu-item v-for="child in item.items" :key="child.label + '_' + (child.to || child.path)" :item="child" :root="false" :parentPath="fullPath" />
            </ul>
        </Transition>
    </li>
</template>

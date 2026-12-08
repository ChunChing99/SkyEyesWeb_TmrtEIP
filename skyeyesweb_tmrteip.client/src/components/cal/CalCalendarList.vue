<script setup lang="ts">
// 行事曆清單（側欄）：列出目前使用者可見的行事曆（依 CAL_tbCalendar 存取規則），
// 勾選顯示、自訂顏色、同類型內排序皆寫入 CAL_tbCalendarUserSetting（變更時才 upsert）。
import { ACCESS_LABELS, CALENDAR_TYPES, CalDemoService, CalRuleError, COLOR_SWATCHES, TYPE_ORDER, type CalendarListItem, type CalendarType } from '@/pages/CAL/calDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

/** manage：開啟自訂群組管理（null = 新增群組） */
const emit = defineEmits<{ manage: [groupId: number | null] }>();
const toast = useToast();

const items = computed(() => CalDemoService.visibleCalendars());
const groups = computed(() =>
    TYPE_ORDER.map((t) => ({ type: t, items: items.value.filter((x) => x.calendar.CalendarType === t) })).filter((g) => g.items.length || g.type === 'CUSTOM')
);
const collapsed = ref<Partial<Record<CalendarType, boolean>>>({ RESOURCE: true });

function run(fn: () => void) {
    try {
        fn();
    } catch (e) {
        if (e instanceof CalRuleError) toast.add({ severity: 'error', summary: '無法變更', detail: e.message, life: 5000 });
        else throw e;
    }
}

function toggleVisible(item: CalendarListItem) {
    run(() => CalDemoService.upsertSetting(item.calendar.Id, { IsVisible: !item.visible }));
}

function showOnly(type: CalendarType, on: boolean) {
    run(() => items.value.filter((x) => x.calendar.CalendarType === type && x.visible !== on).forEach((x) => CalDemoService.upsertSetting(x.calendar.Id, { IsVisible: on })));
}

// 顏色／排序選單
const menu = ref();
const menuItem = ref<CalendarListItem | null>(null);

function openMenu(e: Event, item: CalendarListItem) {
    menuItem.value = item;
    menu.value?.toggle(e);
}

function pickColor(color: string) {
    const item = menuItem.value;
    if (!item) return;
    run(() => CalDemoService.upsertSetting(item.calendar.Id, { Color: color }));
    menu.value?.hide();
}

function move(dir: -1 | 1) {
    const item = menuItem.value;
    if (item) run(() => CalDemoService.move(item.calendar.Id, dir));
}

function reset() {
    const item = menuItem.value;
    if (item) run(() => CalDemoService.resetSetting(item.calendar.Id));
    menu.value?.hide();
}

const menuSetting = computed(() => (menuItem.value ? CalDemoService.getSetting(menuItem.value.calendar.Id) : undefined));
</script>

<template>
    <div class="flex flex-col gap-4">
        <div v-for="g in groups" :key="g.type">
            <div class="flex items-center gap-2 mb-1">
                <button type="button" class="flex items-center gap-2 font-semibold text-sm cursor-pointer grow text-left" @click="collapsed[g.type] = !collapsed[g.type]">
                    <i class="pi text-xs text-muted-color" :class="collapsed[g.type] ? 'pi-chevron-right' : 'pi-chevron-down'"></i>
                    <i :class="CALENDAR_TYPES[g.type].icon" class="text-muted-color"></i>
                    {{ CALENDAR_TYPES[g.type].label }}
                    <span class="text-xs text-muted-color font-normal">{{ g.items.filter((x) => x.visible).length }}/{{ g.items.length }}</span>
                </button>
                <template v-if="g.items.length > 1">
                    <Button title="全部顯示" aria-label="全部顯示" icon="pi pi-eye" text rounded size="small" severity="secondary" @click="showOnly(g.type, true)" />
                    <Button title="全部隱藏" aria-label="全部隱藏" icon="pi pi-eye-slash" text rounded size="small" severity="secondary" @click="showOnly(g.type, false)" />
                </template>
                <Button v-if="g.type === 'CUSTOM'" title="新增自訂群組" aria-label="新增自訂群組" icon="pi pi-plus" text rounded size="small" @click="emit('manage', null)" />
            </div>
            <div v-show="!collapsed[g.type]" class="flex flex-col">
                <div v-if="!g.items.length" class="text-xs text-muted-color pl-6 py-1">尚未建立或加入自訂群組</div>
                <div v-for="item in g.items" :key="item.calendar.Id" class="group flex items-center gap-2 rounded-border px-2 py-1 hover:bg-surface-100 dark:hover:bg-surface-800">
                    <button
                        type="button"
                        class="w-4 h-4 rounded-sm border-2 shrink-0 flex items-center justify-center cursor-pointer"
                        :style="{ borderColor: item.color, backgroundColor: item.visible ? item.color : 'transparent' }"
                        :aria-label="item.visible ? '隱藏' : '顯示'"
                        @click="toggleVisible(item)"
                    >
                        <i v-if="item.visible" class="pi pi-check text-white" style="font-size: 0.6rem"></i>
                    </button>
                    <div class="grow min-w-0 cursor-pointer" @click="toggleVisible(item)">
                        <div class="text-sm truncate" :class="{ 'text-muted-color': !item.visible }">{{ item.calendar.Name }}</div>
                        <div v-if="item.note" class="text-xs text-muted-color truncate">{{ item.note }}</div>
                    </div>
                    <Tag v-if="item.access !== 'READ'" :value="ACCESS_LABELS[item.access]" :severity="item.access === 'OWNER' ? 'info' : 'success'" class="text-xs! py-0! px-1.5! shrink-0" />
                    <Button v-if="item.calendar.CalendarType === 'CUSTOM' && item.access === 'OWNER'" title="管理群組" aria-label="管理群組" icon="pi pi-users" text rounded size="small" severity="secondary" class="shrink-0" @click="emit('manage', item.calendar.CustomGroup_id)" />
                    <Button icon="pi pi-ellipsis-v" text rounded size="small" severity="secondary" class="shrink-0" aria-label="顯示設定" @click="openMenu($event, item)" />
                </div>
            </div>
        </div>
    </div>

    <Popover ref="menu">
        <div v-if="menuItem" class="flex flex-col gap-3 w-60">
            <div>
                <div class="font-medium">{{ menuItem.calendar.Name }}</div>
                <div class="text-xs text-muted-color">{{ CALENDAR_TYPES[menuItem.calendar.CalendarType].hint }}</div>
            </div>
            <div>
                <div class="text-xs text-muted-color mb-2">我的顯示顏色</div>
                <div class="grid grid-cols-6 gap-2">
                    <button
                        v-for="c in COLOR_SWATCHES"
                        :key="c"
                        type="button"
                        class="w-7 h-7 rounded-full cursor-pointer flex items-center justify-center"
                        :style="{ backgroundColor: c }"
                        :aria-label="c"
                        @click="pickColor(c)"
                    >
                        <i v-if="menuItem.color.toUpperCase() === c" class="pi pi-check text-white text-xs"></i>
                    </button>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="text-xs text-muted-color grow">同類型內排序</span>
                <Button icon="pi pi-arrow-up" size="small" text @click="move(-1)" />
                <Button icon="pi pi-arrow-down" size="small" text @click="move(1)" />
            </div>
            <div class="text-xs text-muted-color border-t border-surface pt-2">
                <template v-if="menuSetting">
                    已有個人設定列：顏色 {{ menuSetting.Color ?? 'NULL（沿用行事曆）' }}、排序 {{ menuSetting.Ord ?? 'NULL（沿用行事曆）' }}
                </template>
                <template v-else>尚無個人設定列：顯示並沿用行事曆的顏色與排序</template>
            </div>
            <Button label="還原為行事曆預設" icon="pi pi-refresh" size="small" severity="secondary" outlined :disabled="!menuSetting || (menuSetting.Color == null && menuSetting.Ord == null)" @click="reset" />
        </div>
    </Popover>
</template>

<script setup lang="ts">
// 資料表檢視：直接列出 DEMO 記憶體中的 CAL_* 資料列，方便對照 docs/schemas/database_schema.md 規格。
import { CalDemoService, CALENDAR_TYPES, groupName, orgName, userName } from '@/pages/CAL/calDemoService';
import { ResDemoService } from '@/pages/RES/resDemoService';
import { computed, ref } from 'vue';

const visible = defineModel<boolean>('visible', { required: true });
const tab = ref('calendar');
const raw = computed(() => CalDemoService.rawTables());
const onlyMine = ref(false);
const settings = computed(() => (onlyMine.value ? raw.value.settings.filter((s) => s.User_No === CalDemoService.currentUser) : raw.value.settings));

function owner(c: (typeof raw.value.calendars)[number]): string {
    if (c.User_No) return `User_No=${c.User_No} ${userName(c.User_No)}`;
    if (c.CustomGroup_id != null) return `CustomGroup_id=${c.CustomGroup_id} ${CalDemoService.getGroup(c.CustomGroup_id)?.Name ?? ''}`;
    if (c.Org_id != null) return `Org_id=${c.Org_id} ${orgName(c.Org_id)}`;
    if (c.UserGroup_id != null) return `UserGroup_id=${c.UserGroup_id} ${groupName(c.UserGroup_id)}`;
    if (c.Resource_id != null) return `Resource_id=${c.Resource_id} ${ResDemoService.getResource(c.Resource_id)?.ResourceCode ?? ''}`;
    return '（皆 NULL）';
}

function calName(id: number): string {
    return CalDemoService.getCalendar(id)?.Name ?? String(id);
}

function customGroupName(id: number): string {
    return CalDemoService.getGroup(id)?.Name ?? String(id);
}
</script>

<template>
    <Dialog v-model:visible="visible" header="資料表檢視（DEMO 記憶體資料）" modal maximizable :style="{ width: '72rem' }" :breakpoints="{ '1200px': '96vw' }">
        <Tabs v-model:value="tab">
            <TabList>
                <Tab value="calendar">CAL_tbCalendar（{{ raw.calendars.length }}）</Tab>
                <Tab value="group">CAL_tbCustomGroup（{{ raw.customGroups.length }}）</Tab>
                <Tab value="member">CAL_tbCustomGroupMember（{{ raw.members.length }}）</Tab>
                <Tab value="setting">CAL_tbCalendarUserSetting（{{ raw.settings.length }}）</Tab>
                <Tab value="event">行程（暫定，{{ raw.events.length }}）</Tab>
            </TabList>
            <TabPanels class="px-0!">
                <TabPanel value="calendar">
                    <DataTable :value="raw.calendars" dataKey="Id" size="small" stripedRows scrollable scrollHeight="55vh">
                        <Column field="Id" header="Id" style="width: 4rem" />
                        <Column field="Name" header="Name" style="min-width: 12rem" />
                        <Column header="CalendarType" style="width: 9rem">
                            <template #body="{ data }"><Tag :value="data.CalendarType" :icon="CALENDAR_TYPES[data.CalendarType as keyof typeof CALENDAR_TYPES].icon" severity="secondary" /></template>
                        </Column>
                        <Column header="歸屬欄位" style="min-width: 14rem">
                            <template #body="{ data }"><span class="text-sm">{{ owner(data) }}</span></template>
                        </Column>
                        <Column header="Color" style="width: 7rem">
                            <template #body="{ data }">
                                <span v-if="data.Color" class="inline-flex items-center gap-1 text-xs"><span class="w-3 h-3 rounded-full" :style="{ backgroundColor: data.Color }"></span>{{ data.Color }}</span>
                                <span v-else class="text-xs text-muted-color">NULL</span>
                            </template>
                        </Column>
                        <Column header="IsDefault" style="width: 6rem">
                            <template #body="{ data }"><i v-if="data.IsDefault" class="pi pi-check text-green-500"></i></template>
                        </Column>
                        <Column field="Ord" header="Ord" style="width: 4rem" />
                        <Column header="Enabled" style="width: 6rem">
                            <template #body="{ data }"><Tag :value="String(data.Enabled)" :severity="data.Enabled ? 'success' : 'secondary'" /></template>
                        </Column>
                        <Column header="insert" style="width: 10rem">
                            <template #body="{ data }"><span class="text-xs text-muted-color">{{ data.insert_user }}<br />{{ data.insert_dt }}</span></template>
                        </Column>
                    </DataTable>
                </TabPanel>
                <TabPanel value="group">
                    <DataTable :value="raw.customGroups" dataKey="Id" size="small" stripedRows scrollable scrollHeight="55vh">
                        <Column field="Id" header="Id" style="width: 4rem" />
                        <Column field="Name" header="Name" />
                        <Column field="Description" header="Description" />
                        <Column header="Owner_User_No">
                            <template #body="{ data }">{{ data.Owner_User_No }} <span class="text-muted-color text-sm">{{ userName(data.Owner_User_No) }}</span></template>
                        </Column>
                        <Column header="行事曆數">
                            <template #body="{ data }">{{ CalDemoService.calendarsOfGroup(data.Id).length }}</template>
                        </Column>
                        <Column header="Enabled" style="width: 6rem">
                            <template #body="{ data }"><Tag :value="String(data.Enabled)" :severity="data.Enabled ? 'success' : 'secondary'" /></template>
                        </Column>
                        <Column header="insert"><template #body="{ data }"><span class="text-xs text-muted-color">{{ data.insert_user }} {{ data.insert_dt }}</span></template></Column>
                    </DataTable>
                </TabPanel>
                <TabPanel value="member">
                    <DataTable :value="raw.members" size="small" stripedRows scrollable scrollHeight="55vh">
                        <Column header="CustomGroup_id">
                            <template #body="{ data }">{{ data.CustomGroup_id }} <span class="text-muted-color text-sm">{{ customGroupName(data.CustomGroup_id) }}</span></template>
                        </Column>
                        <Column header="User_No">
                            <template #body="{ data }">{{ data.User_No }} <span class="text-muted-color text-sm">{{ userName(data.User_No) }}</span></template>
                        </Column>
                        <Column field="Permission" header="Permission" />
                        <Column header="insert"><template #body="{ data }"><span class="text-xs text-muted-color">{{ data.insert_user }} {{ data.insert_dt }}</span></template></Column>
                        <Column header="update"><template #body="{ data }"><span class="text-xs text-muted-color">{{ data.update_user }} {{ data.update_dt }}</span></template></Column>
                    </DataTable>
                </TabPanel>
                <TabPanel value="setting">
                    <div class="flex items-center gap-2 mb-3">
                        <ToggleSwitch v-model="onlyMine" inputId="cal-only-mine" />
                        <label for="cal-only-mine" class="text-sm">只看目前身分（{{ userName(CalDemoService.currentUser) }}）</label>
                        <span class="text-xs text-muted-color ml-auto">設定列只在使用者變更顯示設定時建立；無設定列＝顯示並沿用行事曆的 Color／Ord</span>
                    </div>
                    <DataTable :value="settings" size="small" stripedRows scrollable scrollHeight="50vh">
                        <Column header="User_No">
                            <template #body="{ data }">{{ data.User_No }} <span class="text-muted-color text-sm">{{ userName(data.User_No) }}</span></template>
                        </Column>
                        <Column header="Calendar_id">
                            <template #body="{ data }">{{ data.Calendar_id }} <span class="text-muted-color text-sm">{{ calName(data.Calendar_id) }}</span></template>
                        </Column>
                        <Column header="IsVisible"><template #body="{ data }">{{ data.IsVisible }}</template></Column>
                        <Column header="Color">
                            <template #body="{ data }">
                                <span v-if="data.Color" class="inline-flex items-center gap-1 text-xs"><span class="w-3 h-3 rounded-full" :style="{ backgroundColor: data.Color }"></span>{{ data.Color }}</span>
                                <span v-else class="text-xs text-muted-color">NULL</span>
                            </template>
                        </Column>
                        <Column header="Ord"><template #body="{ data }">{{ data.Ord ?? 'NULL' }}</template></Column>
                        <Column header="update"><template #body="{ data }"><span class="text-xs text-muted-color">{{ data.update_dt ?? data.insert_dt }}</span></template></Column>
                    </DataTable>
                </TabPanel>
                <TabPanel value="event">
                    <Message severity="warn" size="small" class="mb-3">行程（事件）資料表尚未定案（規格待補），以下為 DEMO 暫定欄位；資源行事曆的行程不在此表，由資源管理資料推導。</Message>
                    <DataTable :value="raw.events" dataKey="Id" size="small" stripedRows scrollable scrollHeight="50vh">
                        <Column field="Id" header="Id" style="width: 4rem" />
                        <Column header="Calendar_id">
                            <template #body="{ data }">{{ data.Calendar_id }} <span class="text-muted-color text-sm">{{ calName(data.Calendar_id) }}</span></template>
                        </Column>
                        <Column field="Title" header="Title" />
                        <Column field="StartTime" header="StartTime" />
                        <Column field="EndTime" header="EndTime" />
                        <Column header="AllDay"><template #body="{ data }">{{ data.AllDay }}</template></Column>
                        <Column field="insert_user" header="insert_user" />
                    </DataTable>
                </TabPanel>
            </TabPanels>
        </Tabs>
    </Dialog>
</template>

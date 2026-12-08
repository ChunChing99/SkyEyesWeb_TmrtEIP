<script setup lang="ts">
// 使用者自訂群組管理：CAL_tbCustomGroup（群組）→ 群組內多本 CUSTOM 行事曆（CAL_tbCalendar.CustomGroup_id）
// → 成員 CAL_tbCustomGroupMember（READ／EDIT，套用於群組內所有行事曆）。
// 僅群組擁有者可管理；擁有者不列為成員；移出成員直接刪除該列；群組與行事曆皆以停用代替刪除。
import { CalDemoService, CalRuleError, CALENDAR_TYPES, COLOR_SWATCHES, MEMBER_CANDIDATES, MEMBER_PERMISSIONS, userName, type CalCalendar, type MemberPermission } from '@/pages/CAL/calDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps<{ groupId: number | null }>();
const visible = defineModel<boolean>('visible', { required: true });
const toast = useToast();

/** 新建後切換為編輯模式，可直接加入行事曆與成員 */
const currentId = ref<number | null>(null);
const group = computed(() => CalDemoService.getGroup(currentId.value));
const calendars = computed(() => (currentId.value ? CalDemoService.calendarsOfGroup(currentId.value) : []));
const members = computed(() => (currentId.value ? CalDemoService.getMembers(currentId.value) : []));
const owned = computed(() => CalDemoService.ownedGroups());

const form = ref({ submitted: false, Name: '', Description: '', Color: '#8B5CF6' as string | null });
const newCal = ref({ Name: '', Color: '#6366F1' as string | null });
const newMember = ref<{ User_No: string | null; Permission: MemberPermission }>({ User_No: null, Permission: 'READ' });

function load(id: number | null) {
    currentId.value = id;
    const g = CalDemoService.getGroup(id);
    form.value = { submitted: false, Name: g?.Name ?? '', Description: g?.Description ?? '', Color: '#8B5CF6' };
    newCal.value = { Name: '', Color: '#6366F1' };
    newMember.value = { User_No: null, Permission: 'READ' };
}

watch(visible, (v) => v && load(props.groupId));

const candidateOptions = computed(() =>
    MEMBER_CANDIDATES.filter((no) => no !== group.value?.Owner_User_No && !members.value.some((m) => m.User_No === no)).map((no) => ({ label: `${no} ${userName(no)}`, value: no }))
);
const permissionOptions = Object.entries(MEMBER_PERMISSIONS).map(([value, label]) => ({ label: `${value}－${label}`, value }));

function run(fn: () => void, ok?: string) {
    try {
        fn();
        if (ok) toast.add({ severity: 'success', summary: ok, life: 2500 });
    } catch (e) {
        if (e instanceof CalRuleError) toast.add({ severity: 'error', summary: '無法儲存', detail: e.message, life: 5000 });
        else throw e;
    }
}

//#region 群組

function saveGroup() {
    form.value.submitted = true;
    if (!form.value.Name.trim()) return;
    const f = form.value;
    if (currentId.value == null) {
        run(() => load(CalDemoService.createGroup({ Name: f.Name, Description: f.Description, Color: f.Color }).Id), '已建立自訂群組與第一本行事曆，可繼續新增行事曆或加入成員');
    } else {
        run(() => CalDemoService.updateGroup(currentId.value!, { Name: f.Name, Description: f.Description }), '已更新群組設定');
    }
}

function toggleGroup() {
    const g = group.value;
    if (g) run(() => CalDemoService.setGroupEnabled(g.Id, !g.Enabled), g.Enabled ? '已停用群組（群組內行事曆皆不顯示）' : '已重新啟用群組');
}

//#endregion

//#region 群組內行事曆

function addCalendar() {
    const n = newCal.value;
    if (!currentId.value || !n.Name.trim()) return;
    run(() => {
        CalDemoService.addGroupCalendar(currentId.value!, { Name: n.Name, Description: null, Color: n.Color });
        newCal.value = { Name: '', Color: n.Color };
    }, '已新增行事曆，成員自動可見');
}

const editing = ref<{ Id: number; Name: string; Color: string | null } | null>(null);

function startEdit(c: CalCalendar) {
    editing.value = { Id: c.Id, Name: c.Name, Color: c.Color };
}

function saveEdit(c: CalCalendar) {
    const e = editing.value;
    if (!e) return;
    run(() => {
        CalDemoService.updateCalendar(c.Id, { Name: e.Name, Description: c.Description, Color: e.Color });
        editing.value = null;
    });
}

function toggleCalendar(c: CalCalendar) {
    run(() => CalDemoService.setCalendarEnabled(c.Id, !c.Enabled), c.Enabled ? `已停用「${c.Name}」（行程保留）` : `已重新啟用「${c.Name}」`);
}

//#endregion

//#region 成員

function addMember() {
    const m = newMember.value;
    if (!currentId.value || !m.User_No) return;
    run(() => {
        CalDemoService.addMember(currentId.value!, m.User_No!, m.Permission);
        newMember.value = { User_No: null, Permission: 'READ' };
    });
}

function setPermission(userNo: string, p: MemberPermission) {
    run(() => CalDemoService.setMemberPermission(currentId.value!, userNo, p));
}

function removeMember(userNo: string) {
    run(() => CalDemoService.removeMember(currentId.value!, userNo), `已移出 ${userName(userNo)}`);
}

//#endregion
</script>

<template>
    <Dialog v-model:visible="visible" :header="currentId == null ? '新增自訂群組' : '管理自訂群組'" modal :style="{ width: '48rem' }" :breakpoints="{ '820px': '96vw' }">
        <div class="flex flex-col gap-5">
            <!-- 我擁有的自訂群組（含停用） -->
            <div v-if="owned.length" class="flex flex-wrap items-center gap-2">
                <span class="text-sm text-muted-color">我建立的群組：</span>
                <Button
                    v-for="g in owned"
                    :key="g.Id"
                    :label="g.Name + (g.Enabled ? '' : '（已停用）')"
                    size="small"
                    :outlined="g.Id !== currentId"
                    :severity="g.Enabled ? 'primary' : 'secondary'"
                    @click="load(g.Id)"
                />
                <Button label="新增群組" icon="pi pi-plus" size="small" text @click="load(null)" />
            </div>

            <Message v-if="group && !group.Enabled" severity="warn" size="small">此群組已停用：群組內所有行事曆對您與成員皆不顯示；行事曆、行程與成員資料保留，可重新啟用。</Message>

            <!-- 群組（CAL_tbCustomGroup） -->
            <div class="flex flex-col gap-4">
                <div class="font-semibold"><i :class="CALENDAR_TYPES.CUSTOM.icon" class="mr-2 text-muted-color"></i>群組（CAL_tbCustomGroup）</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">群組名稱 <span class="text-red-500">*</span></label>
                        <InputText v-model="form.Name" maxlength="50" :invalid="form.submitted && !form.Name.trim()" placeholder="例如：EIP 專案小組" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">群組說明</label>
                        <InputText v-model="form.Description" maxlength="200" />
                    </div>
                </div>
                <div v-if="currentId == null" class="flex flex-col gap-2">
                    <label class="font-medium">第一本行事曆顏色</label>
                    <div class="flex flex-wrap gap-2">
                        <button v-for="c in COLOR_SWATCHES" :key="c" type="button" class="w-6 h-6 rounded-full cursor-pointer flex items-center justify-center" :style="{ backgroundColor: c }" :aria-label="c" @click="form.Color = c">
                            <i v-if="form.Color === c" class="pi pi-check text-white text-xs"></i>
                        </button>
                    </div>
                    <div class="text-xs text-muted-color">建立群組時會同時建立第一本行事曆（名稱預設為群組名稱），之後可在群組下新增更多本。</div>
                </div>
                <div class="flex justify-end gap-2">
                    <Button v-if="group" :label="group.Enabled ? '停用群組' : '重新啟用群組'" :icon="group.Enabled ? 'pi pi-ban' : 'pi pi-replay'" severity="secondary" outlined @click="toggleGroup" />
                    <Button :label="currentId == null ? '建立群組' : '儲存群組設定'" icon="pi pi-check" @click="saveGroup" />
                </div>
            </div>

            <template v-if="group">
                <!-- 群組內行事曆（CAL_tbCalendar.CustomGroup_id） -->
                <div class="border-t border-surface pt-4">
                    <div class="flex items-center justify-between mb-3">
                        <div class="font-semibold"><i class="pi pi-calendar mr-2 text-muted-color"></i>群組內的行事曆（{{ calendars.length }}）</div>
                        <span class="text-xs text-muted-color">成員權限套用於所有行事曆</span>
                    </div>
                    <div class="flex flex-col gap-2 mb-3">
                        <div v-for="c in calendars" :key="c.Id" class="flex flex-wrap items-center gap-2 rounded-border border border-surface px-3 py-2">
                            <template v-if="editing?.Id === c.Id">
                                <InputText v-model="editing.Name" maxlength="50" size="small" class="grow min-w-40" />
                                <div class="flex gap-1">
                                    <button v-for="col in COLOR_SWATCHES" :key="col" type="button" class="w-5 h-5 rounded-full cursor-pointer flex items-center justify-center" :style="{ backgroundColor: col }" :aria-label="col" @click="editing.Color = col">
                                        <i v-if="editing.Color === col" class="pi pi-check text-white" style="font-size: 0.55rem"></i>
                                    </button>
                                </div>
                                <Button icon="pi pi-check" size="small" text aria-label="儲存" @click="saveEdit(c)" />
                                <Button icon="pi pi-times" size="small" text severity="secondary" aria-label="取消" @click="editing = null" />
                            </template>
                            <template v-else>
                                <span class="w-3 h-3 rounded-full shrink-0" :style="{ backgroundColor: c.Color ?? CALENDAR_TYPES.CUSTOM.color }"></span>
                                <span class="grow" :class="{ 'text-muted-color line-through': !c.Enabled }">{{ c.Name }}</span>
                                <Tag v-if="!c.Enabled" value="已停用" severity="secondary" />
                                <Button icon="pi pi-pencil" size="small" text severity="secondary" title="修改名稱／顏色" aria-label="修改" @click="startEdit(c)" />
                                <Button :label="c.Enabled ? '停用' : '啟用'" size="small" text :severity="c.Enabled ? 'danger' : 'success'" @click="toggleCalendar(c)" />
                            </template>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <InputText v-model="newCal.Name" maxlength="50" placeholder="新行事曆名稱，例如：專案里程碑" class="grow min-w-48" @keyup.enter="addCalendar" />
                        <div class="flex gap-1">
                            <button v-for="col in COLOR_SWATCHES" :key="col" type="button" class="w-5 h-5 rounded-full cursor-pointer flex items-center justify-center" :style="{ backgroundColor: col }" :aria-label="col" @click="newCal.Color = col">
                                <i v-if="newCal.Color === col" class="pi pi-check text-white" style="font-size: 0.55rem"></i>
                            </button>
                        </div>
                        <Button label="新增行事曆" icon="pi pi-plus" :disabled="!newCal.Name.trim()" @click="addCalendar" />
                    </div>
                </div>

                <!-- 成員（CAL_tbCustomGroupMember） -->
                <div class="border-t border-surface pt-4">
                    <div class="flex items-center justify-between mb-3">
                        <div class="font-semibold"><i class="pi pi-users mr-2 text-muted-color"></i>成員（CAL_tbCustomGroupMember）</div>
                        <span class="text-xs text-muted-color">擁有者：{{ userName(group.Owner_User_No) }}（不列入成員）</span>
                    </div>
                    <div class="flex flex-wrap gap-2 mb-3">
                        <Select v-model="newMember.User_No" :options="candidateOptions" optionLabel="label" optionValue="value" placeholder="選擇人員" filter class="grow min-w-48" />
                        <Select v-model="newMember.Permission" :options="permissionOptions" optionLabel="label" optionValue="value" class="w-56" />
                        <Button label="加入" icon="pi pi-user-plus" :disabled="!newMember.User_No" @click="addMember" />
                    </div>
                    <DataTable :value="members" dataKey="User_No" size="small" stripedRows>
                        <template #empty><div class="text-center text-muted-color py-4">尚無成員，目前只有擁有者看得到</div></template>
                        <Column header="成員">
                            <template #body="{ data }">{{ data.User_No }} {{ userName(data.User_No) }}</template>
                        </Column>
                        <Column header="權限" style="width: 14rem">
                            <template #body="{ data }">
                                <SelectButton :modelValue="data.Permission" :options="['READ', 'EDIT']" :allowEmpty="false" size="small" @update:modelValue="setPermission(data.User_No, $event)" />
                            </template>
                        </Column>
                        <Column header="加入時間" style="width: 10rem">
                            <template #body="{ data }"><span class="text-xs text-muted-color">{{ data.insert_dt }}</span></template>
                        </Column>
                        <Column style="width: 4rem">
                            <template #body="{ data }">
                                <Button icon="pi pi-times" text rounded severity="danger" size="small" aria-label="移出" title="移出（直接刪除成員列）" @click="removeMember(data.User_No)" />
                            </template>
                        </Column>
                    </DataTable>
                    <div class="text-xs text-muted-color mt-2">READ：僅瀏覽；EDIT：可新增、修改群組內所有行事曆的行程（不可新增或停用行事曆）。自訂群組不屬於權限群組（SYS_tbGroup），不會出現在其他模組的群組授權對象中。</div>
                </div>
            </template>
        </div>
    </Dialog>
</template>

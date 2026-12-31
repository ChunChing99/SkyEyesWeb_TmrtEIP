<script setup lang="ts">
// 公告閱讀視窗（首頁最新公告／右上角通知共用）：以 open() 開啟，開啟即算已讀並累計點閱次數
import AnnContent from '@/components/ann/AnnContent.vue';
import { AnnDemoService, AnnRuleError, categorySeverity, type Announcement } from '@/pages/ANN/annDemoService';
import { orgName } from '@/pages/RES/resDemoService';
import { useToast } from 'primevue/usetoast';
import { computed, ref } from 'vue';

const props = defineProps<{ user: string }>();
const toast = useToast();

const selected = ref<Announcement | null>(null);
const visible = ref(false);
const categoryName = computed(() => (selected.value ? AnnDemoService.categoryName(selected.value.Category_id) : ''));
const attachments = computed(() => (selected.value ? AnnDemoService.getAttachments(selected.value.AnnouncementId) : []));

function open(a: Announcement) {
    try {
        AnnDemoService.read(a.AnnouncementId, props.user);
    } catch (e) {
        if (!(e instanceof AnnRuleError)) throw e;
        toast.add({ severity: 'warn', summary: '無法開啟公告', detail: e.message, life: 4000 });
        return;
    }
    selected.value = a;
    visible.value = true;
}

defineExpose({ open });
</script>

<template>
    <Dialog v-model:visible="visible" modal maximizable dismissableMask :header="selected?.Subject" :style="{ width: '56rem' }" :breakpoints="{ '960px': '96vw' }" :contentStyle="{ maxHeight: '75vh' }">
        <div v-if="selected">
            <div class="flex flex-wrap items-center gap-2 mb-4 text-muted-color">
                <Tag :value="categoryName" :severity="categorySeverity(categoryName)" />
                <span>{{ orgName(selected.PublishOrg_id) }} · {{ selected.StartTime.slice(0, 10) }}</span>
            </div>
            <AnnContent :html="selected.ContentHtml" />
            <div v-if="attachments.length" class="mt-4 pt-4 border-t border-surface">
                <div class="font-semibold mb-2">附件</div>
                <div v-for="f in attachments" :key="f.FileName" class="flex items-center gap-2 text-sm py-1"><i class="pi pi-paperclip text-muted-color"></i>{{ f.FileName }}</div>
            </div>
        </div>
        <template #footer>
            <Button label="關閉" severity="secondary" text @click="visible = false" />
        </template>
    </Dialog>
</template>

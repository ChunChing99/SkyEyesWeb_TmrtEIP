<script setup lang="ts">
// 書表 HTML 編輯器（DEMO）：以 contenteditable 搭配工具列編輯，另可切換「HTML 原始碼」直接修改標記。
// 不引入額外套件（PrimeVue Editor 需另裝 quill，且 quill 會改寫表格等標記，不適合從 raw data 產生的書表）。
// 正式版儲存前須由後端以白名單清理 HTML（防 XSS），此處僅供 DEMO。
import { nextTick, onMounted, ref, watch } from 'vue';

const props = withDefaults(defineProps<{ readonly?: boolean; minHeight?: string }>(), { readonly: false, minHeight: '28rem' });
const model = defineModel<string>({ default: '' });

const mode = ref<'visual' | 'source'>('visual');
const editorEl = ref<HTMLDivElement | null>(null);

function syncFromModel() {
    if (editorEl.value && editorEl.value.innerHTML !== model.value) editorEl.value.innerHTML = model.value;
}

onMounted(syncFromModel);
// 外部改變內容（例如重新產生）時才覆寫畫面，避免輸入時游標跳動
watch(model, () => {
    if (mode.value === 'visual') syncFromModel();
});
watch(mode, async (m) => {
    if (m === 'visual') {
        await nextTick();
        syncFromModel();
    }
});

function onInput() {
    if (editorEl.value) model.value = editorEl.value.innerHTML;
}

function exec(command: string, value?: string) {
    if (props.readonly) return;
    editorEl.value?.focus();
    // execCommand 雖已標示為 deprecated，各瀏覽器仍支援，DEMO 足夠使用
    document.execCommand(command, false, value);
    onInput();
}

const tools: ({ icon: string; title: string; cmd: string; value?: string } | 'sep')[] = [
    { icon: 'pi pi-undo', title: '復原', cmd: 'undo' },
    { icon: 'pi pi-refresh', title: '重做', cmd: 'redo' },
    'sep',
    { icon: 'B', title: '粗體', cmd: 'bold' },
    { icon: 'I', title: '斜體', cmd: 'italic' },
    { icon: 'U', title: '底線', cmd: 'underline' },
    'sep',
    { icon: 'H2', title: '標題', cmd: 'formatBlock', value: 'h2' },
    { icon: 'H3', title: '小標題', cmd: 'formatBlock', value: 'h3' },
    { icon: 'P', title: '段落', cmd: 'formatBlock', value: 'p' },
    'sep',
    { icon: 'pi pi-list', title: '項目清單', cmd: 'insertUnorderedList' },
    { icon: 'pi pi-sort-numeric-down', title: '編號清單', cmd: 'insertOrderedList' },
    'sep',
    { icon: 'pi pi-align-left', title: '靠左', cmd: 'justifyLeft' },
    { icon: 'pi pi-align-center', title: '置中', cmd: 'justifyCenter' },
    { icon: 'pi pi-align-right', title: '靠右', cmd: 'justifyRight' },
    'sep',
    { icon: 'pi pi-eraser', title: '清除格式', cmd: 'removeFormat' }
];
</script>

<template>
    <div class="rpt-editor rounded-border border border-surface-300 dark:border-surface-600 overflow-hidden">
        <div class="flex flex-wrap items-center gap-1 px-2 py-1 border-b border-surface-300 dark:border-surface-600 bg-surface-50 dark:bg-surface-800">
            <template v-if="mode === 'visual'">
                <template v-for="(t, i) in tools" :key="i">
                    <span v-if="t === 'sep'" class="w-px h-5 bg-surface-300 dark:bg-surface-600 mx-1"></span>
                    <Button
                        v-else
                        v-tooltip.bottom="t.title"
                        :icon="t.icon.startsWith('pi') ? t.icon : undefined"
                        :label="t.icon.startsWith('pi') ? undefined : t.icon"
                        text
                        severity="secondary"
                        size="small"
                        class="min-w-8! px-2! font-semibold"
                        :disabled="readonly"
                        @mousedown.prevent
                        @click="exec(t.cmd, t.value)"
                    />
                </template>
            </template>
            <span v-else class="text-sm text-muted-color px-1"><i class="pi pi-code mr-1"></i>HTML 原始碼模式</span>
            <SelectButton v-model="mode" :options="[
                { label: '編輯', value: 'visual' },
                { label: 'HTML', value: 'source' }
            ]" optionLabel="label" optionValue="value" :allowEmpty="false" size="small" class="ml-auto" />
        </div>

        <div
            v-show="mode === 'visual'"
            ref="editorEl"
            class="rpt-paper rpt-editor-content p-4 overflow-auto"
            :style="{ minHeight: props.minHeight, maxHeight: '70vh' }"
            :contenteditable="!readonly"
            @input="onInput"
        ></div>
        <Textarea v-if="mode === 'source'" v-model="model" :readonly="readonly" class="w-full font-mono text-xs border-0! rounded-none!" :style="{ minHeight: props.minHeight }" autoResize />
    </div>
</template>

<style scoped>
.rpt-editor-content:focus {
    outline: none;
}
/* 書表一律以白紙黑字呈現（與列印／送簽內容一致），不隨深色主題變色 */
.rpt-paper {
    background: #fff;
    color: #000;
    color-scheme: light;
}
/* 主題的全域標題／文字顏色在深色模式為淺色，書表內一律沿用紙面黑字 */
.rpt-paper :deep(:is(h1, h2, h3, h4, h5, h6, p, li, td, th, span, strong, b)) {
    color: inherit;
}
.rpt-editor-content :deep(table) {
    border-collapse: collapse;
}
</style>

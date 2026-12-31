<script setup lang="ts">
// 書表 HTML 編輯器（DEMO）：以 contenteditable 搭配工具列編輯，另可切換「HTML 原始碼」直接修改標記。
// 不引入額外套件（PrimeVue Editor 需另裝 quill，且 quill 會改寫表格等標記，不適合從 raw data 產生的書表）。
// 圖片（工具列選檔、貼上、拖放）一律轉成 base64 直接寫入 HTML，不另外上傳檔案。
// 點選圖片後可拖曳四角或以下方按鈕調整寬度，高度依原比例。
// 正式版儲存前須由後端以白名單清理 HTML（防 XSS），此處僅供 DEMO。
import { useToast } from 'primevue/usetoast';
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';

const props = withDefaults(
    defineProps<{
        readonly?: boolean;
        minHeight?: string;
        /** 內容（含 base64 圖片）的 UTF-8 位元組上限；插入圖片後會超過時不插入。未指定則不限制 */
        maxBytes?: number;
    }>(),
    { readonly: false, minHeight: '28rem', maxBytes: undefined }
);
const model = defineModel<string>({ default: '' });

const toast = useToast();

const mode = ref<'visual' | 'source'>('visual');
const editorEl = ref<HTMLDivElement | null>(null);

function syncFromModel() {
    if (editorEl.value && editorEl.value.innerHTML !== model.value) editorEl.value.innerHTML = model.value;
    refreshImage();
}

onMounted(syncFromModel);
// 外部改變內容（例如重新產生）時才覆寫畫面，避免輸入時游標跳動
watch(model, () => {
    if (mode.value === 'visual') syncFromModel();
});
watch(mode, async (m) => {
    clearImage();
    if (m === 'visual') {
        await nextTick();
        syncFromModel();
    }
});

function onInput() {
    if (editorEl.value) model.value = editorEl.value.innerHTML;
    refreshImage();
}

function exec(command: string, value?: string) {
    const el = editorEl.value;
    if (props.readonly || !el) return;
    const before = [...el.querySelectorAll('img')];
    const index = selectedImage.value ? before.indexOf(selectedImage.value) : -1;
    el.focus();
    // execCommand 雖已標示為 deprecated，各瀏覽器仍支援，DEMO 足夠使用
    document.execCommand(command, false, value);
    onInput();
    // 對齊、復原等指令會重建圖片節點，圖片數量不變時重新選取同一張
    const after = el.querySelectorAll('img');
    const same = after[index];
    if (same && after.length === before.length && same !== selectedImage.value) selectImage(same);
}

//#region 插入圖片（轉 base64）

/** 不含 SVG：可夾帶 script，且公告內容的清理規則也不允許 */
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

const imageInput = ref<HTMLInputElement | null>(null);
const inserting = ref(false);
/** 開啟選檔視窗前的游標位置 */
let savedRange: Range | null = null;
/** 拖曳來源是編輯器內的既有內容（搬移位置），不當成插入新檔案 */
let draggingInside = false;
function setDraggingInside(value: boolean) {
    draggingInside = value;
}

function currentRange(): Range | null {
    const sel = window.getSelection();
    if (!sel?.rangeCount) return null;
    const range = sel.getRangeAt(0).cloneRange();
    if (!editorEl.value?.contains(range.commonAncestorContainer)) return null;
    if (selectedImage.value) range.collapse(false); // 新圖片接在選取的圖片後面，不取代它
    return range;
}

/** 將游標移到指定位置；沒有位置時移到內容最後 */
function placeCaret(range: Range | null) {
    const el = editorEl.value;
    const sel = window.getSelection();
    if (!el || !sel) return;
    el.focus();
    let target = range;
    if (!target) {
        target = document.createRange();
        target.selectNodeContents(el);
        target.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(target);
}

function chooseImage() {
    savedRange = currentRange();
    imageInput.value?.click();
}

function onImagePicked(e: Event) {
    const input = e.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = ''; // 可再次選擇同一檔案
    void insertImages(files, savedRange);
}

function readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function imageTag(src: string, name: string): string {
    const img = document.createElement('img');
    img.src = src;
    img.alt = name;
    return img.outerHTML;
}

async function insertImages(files: File[], range: Range | null) {
    if (props.readonly || inserting.value || !files.length) return;
    const wrongType: string[] = [];
    const broken: string[] = [];
    const tooLarge: string[] = [];
    const tags: string[] = [];
    const encoder = new TextEncoder();
    let used = props.maxBytes === undefined ? 0 : encoder.encode(model.value).length;

    inserting.value = true;
    try {
        for (const file of files) {
            if (!IMAGE_TYPES.includes(file.type)) {
                wrongType.push(file.name);
                continue;
            }
            // base64 約為原檔的 4/3 倍，讀檔前即可判斷是否超過上限
            if (props.maxBytes !== undefined && used + Math.ceil(file.size / 3) * 4 > props.maxBytes) {
                tooLarge.push(file.name);
                continue;
            }
            try {
                const src = await readAsDataUrl(file);
                const probe = new Image();
                probe.src = src;
                await probe.decode(); // 副檔名是圖片但內容損毀時會失敗
                const tag = imageTag(src, file.name);
                const size = props.maxBytes === undefined ? 0 : encoder.encode(tag).length;
                if (props.maxBytes !== undefined && used + size > props.maxBytes) {
                    tooLarge.push(file.name);
                    continue;
                }
                used += size;
                tags.push(tag);
            } catch {
                broken.push(file.name);
            }
        }
    } finally {
        inserting.value = false;
    }

    // 讀檔期間視窗可能已關閉
    if (tags.length && editorEl.value) {
        placeCaret(range);
        exec('insertHTML', tags.join(''));
    }
    if (wrongType.length) toast.add({ severity: 'warn', summary: '僅支援 PNG、JPG、GIF、WebP 圖片', detail: wrongType.join('、'), life: 5000 });
    if (broken.length) toast.add({ severity: 'error', summary: '圖片無法讀取', detail: broken.join('、'), life: 5000 });
    if (tooLarge.length) {
        const limit = Math.round((props.maxBytes ?? 0) / 1024 / 1024);
        toast.add({ severity: 'warn', summary: `插入後內容將超過 ${limit} MB，未插入圖片`, detail: tooLarge.join('、'), life: 6000 });
    }
}

function onPaste(e: ClipboardEvent) {
    const files = [...(e.clipboardData?.files ?? [])];
    if (props.readonly || !files.length) return;
    // 從 Word／Excel 複製時，剪貼簿會同時附上整段內容的圖片；有文字或表格時維持一般貼上
    const html = e.clipboardData?.getData('text/html') ?? '';
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    if (body.textContent?.trim() || body.querySelector('table')) return;
    e.preventDefault();
    void insertImages(files, currentRange());
}

function onDragOver(e: DragEvent) {
    if (!draggingInside && e.dataTransfer?.types.includes('Files')) e.preventDefault();
}

function onDrop(e: DragEvent) {
    const files = [...(e.dataTransfer?.files ?? [])];
    const isMove = draggingInside;
    draggingInside = false; // 搬移後來源節點已移除，dragend 不一定會傳到編輯器
    if (isMove || !files.length) return;
    e.preventDefault(); // 避免瀏覽器直接開啟檔案而離開頁面
    const range = document.caretRangeFromPoint?.(e.clientX, e.clientY) ?? null;
    void insertImages(files, range && editorEl.value?.contains(range.startContainer) ? range : null);
}

//#endregion

//#region 調整圖片大小

/** 寬度記在 img 的 style：一般為內容寬度的百分比（各種畫面寬度下比例一致），表格儲存格內改用 px（百分比會讓欄寬縮小） */
const WIDTH_PRESETS = [25, 50, 75, 100];
const MIN_IMAGE_WIDTH = 24;
const HANDLES = [
    { key: 'nw', side: -1, style: 'left:-6px;top:-6px;cursor:nwse-resize' },
    { key: 'ne', side: 1, style: 'right:-6px;top:-6px;cursor:nesw-resize' },
    { key: 'sw', side: -1, style: 'left:-6px;bottom:-6px;cursor:nesw-resize' },
    { key: 'se', side: 1, style: 'right:-6px;bottom:-6px;cursor:nwse-resize' }
];

const rootEl = ref<HTMLDivElement | null>(null);
const selectedImage = shallowRef<HTMLImageElement | null>(null);
/** 選取框（畫在編輯區之外，不會寫入內容） */
const imageBox = ref({ left: 0, top: 0, width: 0, height: 0 });
const imagePercent = ref(0);
let drag: { x: number; side: number; startWidth: number; style: string | null; moved: boolean } | null = null;

const resizeObserver = new ResizeObserver(() => refreshImage());

function availableWidth(img: HTMLImageElement): number {
    let block = img.parentElement!;
    while (block !== editorEl.value && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement!;
    const css = getComputedStyle(block);
    return block.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
}

/** 重算選取框；圖片已不在編輯區（刪除、復原、內容重設）時取消選取 */
function refreshImage() {
    const img = selectedImage.value;
    const el = editorEl.value;
    if (!img || !el) return;
    if (!el.contains(img)) {
        clearImage();
        return;
    }
    const rect = img.getBoundingClientRect();
    const base = el.getBoundingClientRect();
    imageBox.value = { left: rect.left - base.left, top: rect.top - base.top, width: rect.width, height: rect.height };
    imagePercent.value = Math.round((rect.width / availableWidth(img)) * 100);
}

function clearImage() {
    if (selectedImage.value) resizeObserver.unobserve(selectedImage.value);
    selectedImage.value = null;
    drag = null;
}

function selectNode(img: HTMLImageElement) {
    const range = document.createRange();
    range.selectNode(img);
    placeCaret(range);
}

function selectImage(img: HTMLImageElement) {
    clearImage();
    selectedImage.value = img;
    resizeObserver.observe(img);
    selectNode(img); // 一併選取節點，對齊與 Delete 才會作用在圖片上
    refreshImage();
}

function onEditorClick(e: MouseEvent) {
    if (!props.readonly && e.target instanceof HTMLImageElement) selectImage(e.target);
    else clearImage();
}

function onEditorKeydown(e: KeyboardEvent) {
    if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) clearImage();
}

function onDocumentPointerDown(e: PointerEvent) {
    if (!rootEl.value?.contains(e.target as Node)) clearImage();
}

/** width 為 null 表示恢復原始大小 */
function setWidth(img: HTMLImageElement, width: string | null) {
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.style.removeProperty('height');
    if (width) img.style.width = width;
    else img.style.removeProperty('width');
    if (!img.getAttribute('style')) img.removeAttribute('style');
}

function widthFor(img: HTMLImageElement, px: number): string {
    if (img.closest('td,th')) return `${Math.round(px)}px`;
    return `${Math.min(100, Math.round((px / availableWidth(img)) * 1000) / 10)}%`;
}

/** 以 execCommand 換掉圖片，讓「復原」可以還原大小 */
function commitWidth(img: HTMLImageElement, width: string | null) {
    const el = editorEl.value;
    if (!el || props.readonly) return;
    const next = img.cloneNode() as HTMLImageElement;
    setWidth(next, width);
    if (next.outerHTML === img.outerHTML) return;
    selectNode(img);
    exec('insertHTML', next.outerHTML);
}

function applyPreset(percent: number | null) {
    const img = selectedImage.value;
    if (img) commitWidth(img, percent === null ? null : widthFor(img, (availableWidth(img) * percent) / 100));
}

function startResize(e: PointerEvent, side: number) {
    const img = selectedImage.value;
    if (!img || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag = { x: e.clientX, side, startWidth: img.getBoundingClientRect().width, style: img.getAttribute('style'), moved: false };
}

function draggedWidth(img: HTMLImageElement, clientX: number): string {
    const width = drag!.startWidth + (clientX - drag!.x) * drag!.side;
    return widthFor(img, Math.min(availableWidth(img), Math.max(MIN_IMAGE_WIDTH, width)));
}

function moveResize(e: PointerEvent) {
    const img = selectedImage.value;
    if (!drag || !img || (!drag.moved && Math.abs(e.clientX - drag.x) < 3)) return;
    drag.moved = true;
    // 拖曳中只改畫面，放開後才寫入內容
    img.style.width = draggedWidth(img, e.clientX);
    img.style.height = 'auto';
    refreshImage();
}

function endResize(e: PointerEvent, cancelled = false) {
    const img = selectedImage.value;
    if (!drag || !img) return;
    const { moved, style } = drag;
    const width = moved ? draggedWidth(img, e.clientX) : null;
    drag = null;
    if (!moved) return;
    if (style === null) img.removeAttribute('style');
    else img.setAttribute('style', style);
    if (!cancelled) commitWidth(img, width);
    refreshImage();
}

onMounted(() => {
    if (editorEl.value) resizeObserver.observe(editorEl.value);
    document.addEventListener('pointerdown', onDocumentPointerDown);
});
onBeforeUnmount(() => {
    resizeObserver.disconnect();
    document.removeEventListener('pointerdown', onDocumentPointerDown);
});

//#endregion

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
    <div ref="rootEl" class="rpt-editor rounded-border border border-surface-300 dark:border-surface-600 overflow-hidden">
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
                <span class="w-px h-5 bg-surface-300 dark:bg-surface-600 mx-1"></span>
                <input ref="imageInput" type="file" multiple :accept="IMAGE_TYPES.join(',')" class="hidden" @change="onImagePicked" />
                <Button
                    v-tooltip.bottom="'插入圖片'"
                    icon="pi pi-image"
                    aria-label="插入圖片"
                    text
                    severity="secondary"
                    size="small"
                    class="min-w-8! px-2!"
                    :disabled="readonly"
                    :loading="inserting"
                    @mousedown.prevent
                    @click="chooseImage"
                />
            </template>
            <span v-else class="text-sm text-muted-color px-1"><i class="pi pi-code mr-1"></i>HTML 原始碼模式</span>
            <SelectButton v-model="mode" :options="[
                { label: '編輯', value: 'visual' },
                { label: 'HTML', value: 'source' }
            ]" optionLabel="label" optionValue="value" :allowEmpty="false" :disabled="inserting" size="small" class="ml-auto" />
        </div>

        <div v-show="mode === 'visual'" class="relative overflow-hidden">
            <div
                ref="editorEl"
                class="rpt-paper rpt-editor-content p-4 overflow-auto"
                :style="{ minHeight: props.minHeight, maxHeight: '70vh' }"
                :contenteditable="!readonly"
                @input="onInput"
                @click="onEditorClick"
                @keydown="onEditorKeydown"
                @scroll="refreshImage"
                @paste="onPaste"
                @dragstart="setDraggingInside(true)"
                @dragend="setDraggingInside(false)"
                @dragover="onDragOver"
                @drop="onDrop"
            ></div>
            <div
                v-if="selectedImage"
                class="rpt-image-box absolute pointer-events-none border-2 border-primary"
                :style="{ left: `${imageBox.left}px`, top: `${imageBox.top}px`, width: `${imageBox.width}px`, height: `${imageBox.height}px` }"
            >
                <span
                    v-for="h in HANDLES"
                    :key="h.key"
                    :data-handle="h.key"
                    class="absolute w-3 h-3 rounded-full bg-primary border-2 border-white pointer-events-auto touch-none"
                    :style="h.style"
                    @mousedown.prevent
                    @pointerdown="startResize($event, h.side)"
                    @pointermove="moveResize"
                    @pointerup="endResize($event)"
                    @pointercancel="endResize($event, true)"
                ></span>
            </div>
        </div>
        <div v-if="selectedImage" class="rpt-image-bar flex flex-wrap items-center gap-1 px-2 py-1 border-t border-surface-300 dark:border-surface-600 bg-surface-50 dark:bg-surface-800">
            <span class="text-sm text-muted-color px-1">圖片寬度 {{ imagePercent }}%</span>
            <Button v-for="w in WIDTH_PRESETS" :key="w" :label="`${w}%`" text severity="secondary" size="small" class="px-2!" @mousedown.prevent @click="applyPreset(w)" />
            <Button label="原始大小" text severity="secondary" size="small" class="px-2!" @mousedown.prevent @click="applyPreset(null)" />
        </div>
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
/* inline-block：讓靠左／置中／靠右對圖片也有效 */
.rpt-editor-content :deep(img) {
    display: inline-block;
    max-width: 100%;
    height: auto;
}
</style>

// 首頁「自訂首頁」模式的共用狀態。
// 入口按鈕在 AppTopbar 的帳號選單中，而編輯邏輯在 Home.vue，兩者不是父子元件，
// 因此以模組層級的 ref 共用狀態（整個 App 只有一份）。
import { readonly, ref } from 'vue';

/** 首頁是否正在自訂模式（由 Home.vue 維護，帳號選單據此隱藏入口） */
const editing = ref(false);
/** 每次請求進入自訂模式就 +1，Home.vue 以 watch 監聽 */
const enterRequest = ref(0);

export function useHomeCustomize() {
    return {
        editing: readonly(editing),
        enterRequest: readonly(enterRequest),
        /** 帳號選單呼叫：請首頁進入自訂模式 */
        requestEnter() {
            enterRequest.value++;
        },
        /** Home.vue 呼叫：同步目前是否在自訂模式 */
        setEditing(value: boolean) {
            editing.value = value;
        }
    };
}

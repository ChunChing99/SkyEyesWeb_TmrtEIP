<script setup lang="ts">
// DEMO 登入頁：以 Sakai 範本 src/sakai/views/pages/auth/Login.vue（PrimeVue 表單元件）為基礎，
// 視覺比照 system_web 設計稿 login.html／css/login.css：three.js 動態背景（天空 → 城市 → 高架捷運）+ 毛玻璃卡片。
//
// DEMO 行為：帳號、密碼、驗證碼皆有填寫即進入 /home，不驗證內容、不寫入 token。
// TODO: 後端 LoginController.DoSignIn 目前因 SYS_tbUser/SYS_ttLoginLog 尚未建立而未實作，
// 待資料表就緒後，改為呼叫 DoSignIn（含伺服器端驗證碼）、寫入 localStorage token、呼叫 main.ts 的 CmpSignStatus。
//
// 深淺色：依背景時段自動切換（夜晚 19:30～04:59 為深色），只改 <html> 的 .app-dark、不寫入使用者偏好；
// 離開登入頁時還原成進入前的狀態。
// 網址參數（檢視用，同設計稿）：?time=dawn|day|dusk|night 或 HH:MM、?weather=clear|cloudy|rain、?seq=秒數
import { initLoginScene, type LoginScene, type SceneWeather } from './login-scene/index.js';
import { useToast } from 'primevue/usetoast';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const router = useRouter();
const route = useRoute();
const toast = useToast();

const base = import.meta.env.BASE_URL;
const logoLight = `${base}images/sys_logo.svg`;
const logoDark = `${base}images/sys_logo_w.svg`;
const year = new Date().getFullYear();

/* ---------- 網址參數 ---------- */
const queryText = (key: string) => {
    const v = route.query[key];
    return typeof v === 'string' ? v : '';
};
const TIME_OPTIONS = [
    { value: '', label: '自動' },
    { value: 'dawn', label: '清晨' },
    { value: 'day', label: '白天' },
    { value: 'dusk', label: '傍晚' },
    { value: 'night', label: '夜晚' }
] as const;
const WEATHER_OPTIONS = [
    { value: 'clear', label: '晴天(預設)' },
    { value: 'cloudy', label: '陰天' },
    { value: 'rain', label: '雨天' }
] as const;
const PHASE_LABEL: Record<string, string> = { dawn: '清晨', day: '白天', dusk: '傍晚', night: '夜晚' };

const initialTime = queryText('time');
const initialWeather = queryText('weather');

/* ---------- 深淺色 ---------- */
const html = document.documentElement;
const wasDark = html.classList.contains('app-dark');
const isDark = ref(wasDark);

function setDark(dark: boolean) {
    isDark.value = dark;
    html.classList.toggle('app-dark', dark);
}

/** 背景尚未載入前先依時間決定（同設計稿 login.html 開頭的判斷） */
function initialDark() {
    if (initialTime) return initialTime === 'night';
    const now = new Date();
    const minute = now.getHours() * 60 + now.getMinutes();
    return minute < 5 * 60 || minute >= 19 * 60 + 30;
}

/* ---------- 動態背景 ---------- */
const sceneEl = ref<HTMLElement | null>(null);
const glassEl = ref<HTMLElement | null>(null);
const webglOk = ref(true);
let scene: LoginScene | null = null;

const sceneSel = reactive({
    time: TIME_OPTIONS.some((o) => o.value === initialTime) ? initialTime : '',
    weather: (['cloudy', 'rain'].includes(initialWeather) ? initialWeather : 'clear') as SceneWeather
});
const sceneNow = ref('目前：—');
const sceneCtlOpen = ref(false);

function selectTime(v: string) {
    sceneSel.time = v;
    scene?.setTime(v);
}

function selectWeather(v: SceneWeather) {
    sceneSel.weather = v;
    scene?.setWeather(v);
}

onMounted(() => {
    setDark(initialDark());
    if (!sceneEl.value) return;

    scene = initLoginScene(sceneEl.value, {
        time: initialTime || null,
        weather: sceneSel.weather, // 已過濾成 clear／cloudy／rain
        seq: queryText('seq') || null,
        assetBase: null, // 素材已隨程式打包，不另外 fetch
        avoid: glassEl.value, // 車站避開登入卡片
        onPhase: ({ dark }) => {
            if (isDark.value !== dark) setDark(dark);
        },
        onStatus: ({ label, weatherName }) => {
            sceneNow.value = `目前：${PHASE_LABEL[label] ?? '—'}・${weatherName || '—'}${sceneSel.time ? '' : '（時段自動）'}`;
        }
    });
    webglOk.value = !!scene;
});

onBeforeUnmount(() => {
    scene?.destroy();
    scene = null;
    html.style.removeProperty('--scene-reserve'); // 背景程式寫在 <html> 上，給卡片預留下方空間
    setDark(wasDark);
});

/* ---------- 圖形驗證碼（示意，前端產生；正式版改由後端產生並驗證） ---------- */
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_COLORS = ['#004A75', '#0077B6', '#3F6E06', '#7A5AF8', '#B54708'];
const captchaSvg = ref(drawCaptcha());
const captchaSpin = ref(false);

function drawCaptcha() {
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const color = () => CAPTCHA_COLORS[Math.floor(Math.random() * CAPTCHA_COLORS.length)];
    let s = '<svg viewBox="0 0 128 46" xmlns="http://www.w3.org/2000/svg">';
    for (let i = 0; i < 5; i++) {
        s += `<path d="M${rnd(0, 20)} ${rnd(5, 41)} Q ${rnd(40, 90)} ${rnd(0, 46)} ${rnd(108, 128)} ${rnd(5, 41)}" stroke="${CAPTCHA_COLORS[i % 5]}" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
    }
    for (let i = 0; i < 4; i++) {
        const ch = CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
        s += `<text x="${16 + i * 27}" y="${rnd(30, 36)}" font-family="Segoe UI, Arial" font-size="${rnd(22, 27)}" font-weight="700" fill="${color()}" transform="rotate(${rnd(-18, 18)} ${24 + i * 27} 24)">${ch}</text>`;
    }
    for (let i = 0; i < 24; i++) {
        s += `<circle cx="${rnd(0, 128)}" cy="${rnd(0, 46)}" r="${rnd(0.6, 1.4)}" fill="#475467" fill-opacity=".4"/>`;
    }
    return s + '</svg>';
}

function refreshCaptcha() {
    captchaSpin.value = false;
    requestAnimationFrame(() => (captchaSpin.value = true));
    captchaSvg.value = drawCaptcha();
}

/* ---------- 表單 ---------- */
const form = reactive({ account: '', password: '', captcha: '', remember: false });
const errors = reactive({ account: false, password: false, captcha: false });
const showPassword = ref(false);
const submitting = ref(false);
const hasError = computed(() => errors.account || errors.password || errors.captcha);

function clearError(field: keyof typeof errors) {
    errors[field] = false;
}

function onSubmit() {
    errors.account = !form.account.trim();
    errors.password = !form.password.trim();
    errors.captcha = !form.captcha.trim();
    if (hasError.value) return;

    submitting.value = true;
    setTimeout(() => router.push('/home'), 900);
}

function onForgotPassword() {
    toast.add({ severity: 'info', summary: '忘記密碼', detail: 'DEMO 版：此功能尚在開發中', life: 2500 });
}
</script>

<template>
    <Toast />
    <div class="login" :class="{ 'no-webgl': !webglOk }">
        <!-- 動態背景：天空 → 城市 → 高架捷運（three.js，見 ./login-scene） -->
        <div ref="sceneEl" class="login__scene" aria-hidden="true"></div>

        <!-- 左下：背景設定（時段、天氣手動切換；預設關閉，不記住選擇；不支援 WebGL 時不顯示） -->
        <template v-if="webglOk">
            <button v-if="!sceneCtlOpen" type="button" class="scene-ctl__open" aria-label="開啟背景設定" title="背景設定" :aria-expanded="false" @click="sceneCtlOpen = true">
                <i class="pi pi-sliders-h"></i>
            </button>
            <aside v-else class="scene-ctl" aria-label="背景設定" @keydown.esc="sceneCtlOpen = false">
                <div class="scene-ctl__head">
                    <b>背景設定</b>
                    <button type="button" class="scene-ctl__close" aria-label="關閉背景設定" @click="sceneCtlOpen = false"><i class="pi pi-times"></i></button>
                </div>
                <div class="scene-ctl__label">時段</div>
                <div class="scene-ctl__group scene-ctl__group--time">
                    <button v-for="o in TIME_OPTIONS" :key="o.value" type="button" :aria-pressed="sceneSel.time === o.value" @click="selectTime(o.value)">{{ o.label }}</button>
                </div>
                <div class="scene-ctl__label">天氣</div>
                <div class="scene-ctl__group scene-ctl__group--weather">
                    <button v-for="o in WEATHER_OPTIONS" :key="o.value" type="button" :aria-pressed="sceneSel.weather === o.value" @click="selectWeather(o.value)">{{ o.label }}</button>
                </div>
                <div class="scene-ctl__now">{{ sceneNow }}</div>
            </aside>
        </template>

        <main class="login__center">
            <section ref="glassEl" class="glass" aria-labelledby="loginTitle">
                <h1 id="loginTitle" class="glass__logo">
                    <img :src="isDark ? logoDark : logoLight" alt="臺中捷運資訊整合平台 登入" />
                </h1>

                <form class="login-form" novalidate @submit.prevent="onSubmit">
                    <div v-if="hasError" class="login-form__error" role="alert">
                        <i class="pi pi-exclamation-triangle"></i><span>請輸入帳號、密碼與驗證碼</span>
                    </div>

                    <div class="field">
                        <label class="field__label" for="account">帳號</label>
                        <IconField>
                            <InputIcon class="pi pi-user" />
                            <InputText id="account" v-model="form.account" autocomplete="username" placeholder="請輸入員工編號或帳號" :invalid="errors.account" fluid @input="clearError('account')" />
                        </IconField>
                    </div>

                    <div class="field">
                        <label class="field__label" for="password">密碼</label>
                        <IconField>
                            <InputIcon class="pi pi-lock" />
                            <InputText
                                id="password"
                                v-model="form.password"
                                :type="showPassword ? 'text' : 'password'"
                                autocomplete="current-password"
                                placeholder="請輸入密碼"
                                :invalid="errors.password"
                                fluid
                                class="pw-input"
                                @input="clearError('password')"
                            />
                            <InputIcon>
                                <button type="button" class="pw-toggle" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'" @click="showPassword = !showPassword">
                                    <i :class="['pi', showPassword ? 'pi-eye-slash' : 'pi-eye']"></i>
                                </button>
                            </InputIcon>
                        </IconField>
                    </div>

                    <div class="field">
                        <label class="field__label" for="captcha">驗證碼</label>
                        <div class="captcha">
                            <IconField>
                                <InputIcon class="pi pi-shield" />
                                <InputText id="captcha" v-model="form.captcha" maxlength="4" autocomplete="off" placeholder="請輸入右側驗證碼" :invalid="errors.captcha" fluid @input="clearError('captcha')" />
                            </IconField>
                            <!-- 內容為上方 drawCaptcha 以固定字元表產生的 SVG，不含使用者輸入 -->
                            <div class="captcha__img" role="img" aria-label="圖形驗證碼" v-html="captchaSvg"></div>
                            <button type="button" class="captcha__refresh" :class="{ 'is-spinning': captchaSpin }" aria-label="重新產生驗證碼" title="重新產生驗證碼" @click="refreshCaptcha">
                                <i class="pi pi-refresh"></i>
                            </button>
                        </div>
                    </div>

                    <div class="login-form__row">
                        <div class="remember">
                            <Checkbox v-model="form.remember" inputId="remember" binary />
                            <label for="remember">記住我</label>
                        </div>
                        <a href="#" class="forgot" @click.prevent="onForgotPassword">忘記密碼？</a>
                    </div>

                    <Button type="submit" :label="submitting ? '登入中…' : '登入'" :loading="submitting" class="login-form__submit" fluid />
                </form>

                <footer class="glass__foot">
                    <span>© {{ year }} 臺中捷運資訊整合平台</span>
                    <span>版本 1.0.0</span>
                </footer>
            </section>
        </main>
    </div>
</template>

<style scoped>
/* 色彩比照設計稿 css/tokens.css（淺色）；深色在下方 :global(.app-dark .login) 覆寫 */
.login {
    --c-text: #344054;
    --c-text-muted: #667085;
    --c-text-faint: #98a2b3;
    --c-border: #e3e8ef;
    --c-border-strong: #cdd5df;
    --c-bg-surface: #ffffff;
    --c-bg-muted: #edf1f5;
    --c-danger-soft: #fef3f2;
    --c-danger-text: #b42318;
    --c-glass-bg: rgba(255, 255, 255, 0.62);
    --c-glass-border: rgba(255, 255, 255, 0.85);
    --c-glass-input: rgba(255, 255, 255, 0.78);
    --c-glass-control-border: var(--c-border-strong);
    --c-glass-divider: var(--c-border);
    --glass-shadow: 0 30px 60px -20px rgba(0, 40, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.5);

    position: relative;
    min-height: 100vh;
    overflow: hidden;
    display: grid;
    color: var(--c-text);
    /* WebGL 載入前／不支援時的備用背景（白天天空） */
    background: linear-gradient(180deg, #4c9be3 0%, #a9d3f0 62%, #dcebf4 100%);
}

/* 整段寫在 :global() 內：Vue 會把 `:global(.app-dark) .login` 編譯成只剩 .app-dark */
:global(.app-dark .login) {
    --c-text: #c9d4e1;
    --c-text-muted: #8d9baf;
    --c-text-faint: #63728a;
    --c-border: #223148;
    --c-border-strong: #2f4260;
    --c-bg-surface: #121c2c;
    --c-bg-muted: #1c2a3f;
    --c-danger-soft: rgba(240, 68, 56, 0.16);
    --c-danger-text: #fda29b;
    --c-glass-bg: rgba(16, 27, 44, 0.55);
    --c-glass-border: rgba(255, 255, 255, 0.1);
    --c-glass-input: rgba(8, 16, 28, 0.55);
    --c-glass-control-border: rgba(255, 255, 255, 0.12);
    --c-glass-divider: rgba(255, 255, 255, 0.08);
    --glass-shadow: 0 30px 70px -20px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    background: linear-gradient(180deg, #07102a 0%, #1c2b52 70%, #26365c 100%);
}

/* ---------- 動態背景 ---------- */
.login__scene {
    position: fixed;
    inset: 0;
    z-index: 0;
}

.login__scene :deep(canvas) {
    display: block;
    width: 100% !important;
    height: 100% !important;
}

/* ---------- 左下：背景設定 ---------- */
.scene-ctl__open,
.scene-ctl {
    position: fixed;
    left: 16px;
    bottom: 16px;
    z-index: 3;
    color: var(--c-text);
    background: var(--c-glass-bg);
    border: 1px solid var(--c-glass-border);
    box-shadow: 0 12px 30px -10px rgba(0, 40, 80, 0.3);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
}

.scene-ctl__open {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    font-size: 16px;
    cursor: pointer;
    color: var(--c-text-muted);
}

.scene-ctl__open:hover {
    color: var(--p-primary-color);
}

.scene-ctl {
    width: 248px;
    padding: 12px 14px;
    border-radius: 14px;
    font-size: 13px;
}

.scene-ctl__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.scene-ctl__head b {
    font-size: 15px;
}

.scene-ctl__close {
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--c-text-muted);
    cursor: pointer;
    display: grid;
    place-items: center;
}

.scene-ctl__close:hover {
    color: var(--c-text);
    background: var(--c-bg-muted);
}

.scene-ctl__label {
    margin: 10px 0 6px;
    font-size: 12px;
    color: var(--c-text-muted);
}

.scene-ctl__group {
    display: grid;
    gap: 4px;
}

.scene-ctl__group--time {
    grid-template-columns: repeat(5, 1fr);
}

.scene-ctl__group--weather {
    grid-template-columns: 1.4fr 1fr 1fr;
}

.scene-ctl__group button {
    height: 32px;
    padding: 0;
    border-radius: 8px;
    cursor: pointer;
    font: inherit;
    white-space: nowrap;
    border: 1px solid var(--c-glass-control-border);
    background: var(--c-glass-input);
    color: var(--c-text);
}

.scene-ctl__group button:hover {
    border-color: var(--p-primary-color);
}

.scene-ctl__group button[aria-pressed='true'] {
    background: var(--p-primary-color);
    border-color: var(--p-primary-color);
    color: var(--p-primary-contrast-color);
    font-weight: 700;
}

.scene-ctl__now {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--c-glass-divider);
    font-size: 12px;
    color: var(--c-text-muted);
}

/* ---------- 毛玻璃卡片 ---------- */
.login__center {
    position: relative;
    z-index: 2;
    display: grid;
    place-items: center;
    /* --scene-reserve：背景程式依車站高度寫入，卡片往上避開車站 */
    padding: 20px 20px max(16px, min(var(--scene-reserve, 33vh), calc(100vh - 600px)));
}

.glass {
    width: 420px;
    max-width: 100%;
    padding: 30px 36px 20px;
    border-radius: 24px;
    background: var(--c-glass-bg);
    border: 1px solid var(--c-glass-border);
    box-shadow: var(--glass-shadow);
    backdrop-filter: blur(22px) saturate(150%);
    -webkit-backdrop-filter: blur(22px) saturate(150%);

    /* 卡片內的 PrimeVue 輸入框改成半透明（設計稿 .login-form .input） */
    --p-inputtext-background: var(--c-glass-input);
    --p-inputtext-border-color: var(--c-glass-control-border);
    --p-inputtext-placeholder-color: var(--c-text-faint);
    --p-inputtext-color: var(--c-text);
    --p-checkbox-background: var(--c-bg-surface);
    --p-checkbox-border-color: var(--c-border-strong);
}

.glass__logo {
    display: flex;
    justify-content: center;
    margin: 6px 0 26px;
}

.glass__logo img {
    width: 336px; /* 約卡片寬 80% */
    max-width: 100%;
    height: auto;
}

.login-form {
    display: grid;
    gap: 14px;
}

.field {
    display: grid;
    gap: 6px;
}

.field__label {
    font-size: 13px;
    font-weight: 600;
    color: var(--c-text);
}

.login-form :deep(.p-inputtext) {
    height: 44px;
    font-size: 15px;
}

.login-form :deep(.p-inputtext:focus) {
    background: var(--c-bg-surface);
}

.login-form :deep(.p-inputicon) {
    color: var(--c-text-muted);
}

/* 密碼右側的顯示／隱藏按鈕 */
.login-form :deep(.pw-input) {
    padding-right: 46px;
}

.login-form :deep(.p-inputicon:has(.pw-toggle)) {
    /* InputIcon 預設只放圖示；按鈕比圖示大，置中對齊 */
    margin-top: -19px;
    right: 3px;
}

.pw-toggle {
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--c-text-muted);
    cursor: pointer;
    display: grid;
    place-items: center;
}

.pw-toggle:hover {
    color: var(--c-text);
    background: var(--c-bg-muted);
}

/* 驗證碼 */
.captcha {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 8px;
    align-items: center;
}

.captcha__img {
    width: 120px;
    height: 44px;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--c-glass-control-border);
    background: #ffffff;
}

:global(.app-dark .login .captcha__img) {
    background: #e9eef4; /* 驗證碼維持淺底，確保辨識 */
}

.captcha__img :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
}

.captcha__refresh {
    width: 40px;
    height: 44px;
    border-radius: 8px;
    border: 1px solid var(--c-glass-control-border);
    background: var(--c-glass-input);
    color: var(--c-text-muted);
    cursor: pointer;
}

.captcha__refresh:hover {
    color: var(--p-primary-color);
}

.captcha__refresh.is-spinning .pi {
    animation: login-spin 0.5s linear;
}

.login-form__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
}

.remember {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
}

.remember label {
    cursor: pointer;
}

.forgot {
    color: var(--p-primary-color);
    font-weight: 600;
    text-decoration: none;
}

.forgot:hover {
    text-decoration: underline;
}

.login-form__error {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--c-danger-soft);
    color: var(--c-danger-text);
    font-size: 13px;
    font-weight: 600;
}

.login-form__submit {
    height: 46px;
    margin-top: 4px;
    font-size: 15px;
    letter-spacing: 0.1em;
}

.glass__foot {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--c-glass-divider);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    font-size: 12px;
    color: var(--c-text-muted);
}

.glass__foot span:nth-child(2)::before {
    content: '·';
    margin: 0 7px;
    color: var(--c-text-faint);
}

@keyframes login-spin {
    to {
        transform: rotate(360deg);
    }
}

@media (max-width: 520px) {
    .glass {
        padding: 32px 22px 24px;
        border-radius: 20px;
    }

    .captcha__img {
        width: 104px;
    }

    .scene-ctl__open,
    .scene-ctl {
        left: 10px;
        bottom: 10px;
    }
}
</style>

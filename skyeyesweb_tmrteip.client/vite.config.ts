import { fileURLToPath, URL } from 'node:url';

import { defineConfig, loadEnv } from 'vite';
import plugin from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import Components from 'unplugin-vue-components/vite';
import { PrimeVueResolver } from '@primevue/auto-import-resolver';
import fs from 'fs';
import path from 'path';
import child_process from 'child_process';
import { env } from 'process';

const baseFolder =
    env.APPDATA !== undefined && env.APPDATA !== ''
        ? `${env.APPDATA}/ASP.NET/https`
        : `${env.HOME}/.aspnet/https`;

const certificateName = "skyeyesweb_tmrteip.client";
const certFilePath = path.join(baseFolder, `${certificateName}.pem`);
const keyFilePath = path.join(baseFolder, `${certificateName}.key`);

if (!fs.existsSync(baseFolder)) {
    fs.mkdirSync(baseFolder, { recursive: true });
}

if (!fs.existsSync(certFilePath) || !fs.existsSync(keyFilePath)) {
    if (0 !== child_process.spawnSync('dotnet', [
        'dev-certs',
        'https',
        '--export-path',
        certFilePath,
        '--format',
        'Pem',
        '--no-password',
    ], { stdio: 'inherit', }).status) {
        throw new Error("Could not create certificate.");
    }
}

const target = env.ASPNETCORE_HTTPS_PORT ? `https://localhost:${env.ASPNETCORE_HTTPS_PORT}` :
    env.ASPNETCORE_URLS ? env.ASPNETCORE_URLS.split(';')[0] : 'https://localhost:7249';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => ({
    // 部署在 IIS 子應用程式（如 http://localhost/SkyEyesWeb_TmrtEIP/）時，建置需指定基底路徑，見 .env.production
    // 開發伺服器維持 '/'，以配合 '^/api' proxy 設定
    base: command === 'build' ? (loadEnv(mode, process.cwd(), '').VITE_BASE_PATH || '/') : '/',
    plugins: [
        plugin(),
        tailwindcss(),
        Components({
            resolvers: [
                PrimeVueResolver()
            ]
        }),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    // PrimeVue 元件由 unplugin 自動匯入，只出現在延遲載入的頁面時，開發伺服器會在執行中才重新預打包，
    // 導致已開啟的頁面出現「Failed to fetch dynamically imported module」；在此預先宣告以避免中途重新打包
    optimizeDeps: {
        include: ['primevue/inputgroup']
    },
    server: {
        proxy: {
            '^/api': {
                target,
                secure: false
            }
        },
        port: parseInt(env.DEV_SERVER_PORT || '58488'),
        https: {
            key: fs.readFileSync(keyFilePath),
            cert: fs.readFileSync(certFilePath),
        }
    }
}))

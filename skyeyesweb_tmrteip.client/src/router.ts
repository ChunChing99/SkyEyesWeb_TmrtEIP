// src/router.ts
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import * as main from './main'
import sakaiRoutes from './sakai/router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'login',
    component: () => import('@/pages/Login/Login.vue'),
  },
  // 首頁（DEMO，暫以靜態路由註冊、不需登入；版型見 src/layout/AppLayout.vue）。
  // 待後端選單/登入就緒後，改由 SYS_tbMenu 動態註冊並開啟 requiresAuth。
  {
    path: '/home',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/pages/Home/Home.vue'),
        meta: { title: '首頁' },
      },
    ],
  },
  // 電子簽核樣板（DEMO，同上暫以靜態路由註冊）；路徑比照動態路由慣例 /WF/FlowList → pages/WF/FlowList。
  // 簽核流程清單為入口頁 → 版本清單（?id={DefineId}）→ 設計頁（?id={DefineId}&v={VersionNo}）。
  {
    path: '/WF/FlowList',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_FlowList',
        component: () => import('@/pages/WF/FlowList/FlowList.vue'),
        meta: { title: '簽核流程設計' },
      },
    ],
  },
  {
    path: '/WF/FlowVersions',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_FlowVersions',
        component: () => import('@/pages/WF/FlowVersions/FlowVersions.vue'),
        meta: { title: '簽核流程設計' },
      },
    ],
  },
  {
    path: '/WF/FlowDesign',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_FlowDesign',
        component: () => import('@/pages/WF/FlowDesign/FlowDesign.vue'),
        meta: { title: '簽核流程設計' },
      },
    ],
  },
  // 電子簽核執行期（DEMO，同上暫以靜態路由註冊）：待我簽核／我的申請（?id={流程單號} 直接開啟）、簽核歷程、代理人設定（SYS_tbDelegate）。
  {
    path: '/WF/MyTodo',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_MyTodo',
        component: () => import('@/pages/WF/MyTodo/MyTodo.vue'),
        meta: { title: '待我簽核' },
      },
    ],
  },
  {
    path: '/WF/MyApply',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_MyApply',
        component: () => import('@/pages/WF/MyApply/MyApply.vue'),
        meta: { title: '我的申請' },
      },
    ],
  },
  {
    path: '/WF/SignHistory',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_SignHistory',
        component: () => import('@/pages/WF/SignHistory/SignHistory.vue'),
        meta: { title: '簽核歷程' },
      },
    ],
  },
  {
    path: '/WF/DelegateSetting',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'WF_DelegateSetting',
        component: () => import('@/pages/WF/DelegateSetting/DelegateSetting.vue'),
        meta: { title: '代理人設定' },
      },
    ],
  },
  // 知識管理後台（DEMO，同上暫以靜態路由註冊）；?id={KnowledgeId} 可直接開啟該知識的詳細浮窗。
  {
    path: '/KM/KnowledgeAdmin',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'KM_KnowledgeAdmin',
        component: () => import('@/pages/KM/KnowledgeAdmin/KnowledgeAdmin.vue'),
        meta: { title: '知識管理' },
      },
    ],
  },
  // 公告管理（DEMO，同上暫以靜態路由註冊）；?tab= 指定頁籤、?id={公告編號} 直接開啟公告。
  {
    path: '/ANN/AnnouncementAdmin',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'ANN_AnnouncementAdmin',
        component: () => import('@/pages/ANN/AnnouncementAdmin/AnnouncementAdmin.vue'),
        meta: { title: '公告管理' },
      },
    ],
  },
  // 資源申請（DEMO，同上暫以靜態路由註冊）；?tab= 指定頁籤、?type= 指定預約類別、?id={申請單號} 直接開啟申請單。
  {
    path: '/RES/ResourceRequest',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'RES_ResourceRequest',
        component: () => import('@/pages/RES/ResourceRequest/ResourceRequest.vue'),
        meta: { title: '資源申請' },
      },
    ],
  },
  // 行事曆（DEMO，同上暫以靜態路由註冊）；CAL_tbCustomGroup／CAL_tbCustomGroupMember／CAL_tbCalendar／CAL_tbCalendarUserSetting。
  {
    path: '/CAL/Calendar',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'CAL_Calendar',
        component: () => import('@/pages/CAL/Calendar/Calendar.vue'),
        meta: { title: '行事曆' },
      },
    ],
  },
  // 書表管理 → 3-1 人力統計（DEMO，同上暫以靜態路由註冊）；RPT_tbReportType／RPT_tbReport／RPT_tt001_HR。
  {
    path: '/RPT/HrStat',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'RPT_HrStat',
        component: () => import('@/pages/RPT/HrStat/HrStat.vue'),
        meta: { title: '3-1人力統計' },
      },
    ],
  },
  // 系統管理 → 排程管理（DEMO，同上暫以靜態路由註冊）；SYS_tbSchedule／SYS_tbScheduleTrigger／SYS_ttScheduleLog。
  {
    path: '/SYS/Schedule',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'SYS_Schedule',
        component: () => import('@/pages/SYS/Schedule/Schedule.vue'),
        meta: { title: '排程管理' },
      },
    ],
  },
  // 系統管理 → WEB API 監控（DEMO，同上暫以靜態路由註冊）；SYS_tbApiMonitor／SYS_ttApiMonitorLog／SYS_tbApiMonitorNotify。
  {
    path: '/SYS/ApiMonitor',
    component: () => import('@/layout/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'SYS_ApiMonitor',
        component: () => import('@/pages/SYS/ApiMonitor/ApiMonitor.vue'),
        meta: { title: 'WEB API 監控' },
      },
    ],
  },
  // Sakai 前端範本/模版（僅供參考、開發時瀏覽用），見 docs/client/README.md
  ...sakaiRoutes,
  // 其他路由配置（依 Menu 動態註冊，見下方 fetchDynamicRoutes）
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 從 API 獲取動態路由資料並添加到路由配置中
async function fetchDynamicRoutes() {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}api/Base/GetRouterData`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: localStorage['token'],
      },
      body: JSON.stringify({ PostData: '' }),
    })
    const res = await response.json()

    if (res.Result) {
      const componentModules = import.meta.glob('@/pages/**/*.vue')
      const aliasComponentModules: Record<string, () => Promise<unknown>> = {}
      for (const key in componentModules) {
        let arrKey = key.split('/')
        //刪除陣列中有 'src' 和 'pages' 的元素
        arrKey.splice(0, 3)
        //刪除最後一個元素
        arrKey.pop()
        //將陣列轉換成字串
        const aliasKey = arrKey.join('_')
        const moduleLoader = componentModules[key]
        if (moduleLoader) aliasComponentModules[aliasKey] = moduleLoader
      }

      const addMenuRoute = (path: string, auth: boolean, title: string) => {
        const mName: string = path.split('/').slice(1, 3).join('_')
        const component = aliasComponentModules[mName]

        if (!component) {
          console.warn(`找不到選單對應的頁面元件：${mName}（路徑 ${path}）`)
          return
        }

        router.addRoute({
          path,
          name: mName,
          component,
          meta: {
            requiresAuth: auth,
            title,
          },
        })
      }

      res.Menu.forEach((mItem: any) => {
        if (mItem.Type == 'app') {
          addMenuRoute(mItem.Path, mItem.Auth, mItem.Name)
        } else {
          mItem.subItems.forEach((sItem: any) => {
            addMenuRoute(sItem.Path, sItem.Auth, sItem.Name)
          })
        }
      })

      // 獲取當前的 URL 路徑並重新導頁
      const currentPath = window.location.pathname
      router.push({ path: currentPath })
    } else {
      console.log(res)
    }
  } catch (error) {
    console.error('Error fetching dynamic routes:', error)
  }
}

// 在應用啟動時獲取動態路由
export async function initializeRouter() {
  await fetchDynamicRoutes()
}

// 動態設定標題
router.beforeEach((to, from, next) => {
  const title = (to.meta.title as string) || ''
  main.clsConfig.setTitle(title)
  next()
})

export default router

import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('src/layouts/MainLayout.vue'),
    children: [
      {
        path: '',
        component: () => import('src/pages/IndexPage.vue'),
      },
      {
        path: 'settings',
        component: () => import('src/pages/UserSettingsPage.vue'),
        name: 'settings',
      },
      {
        path: 'templates',
        component: () => import('src/pages/TemplatesPage.vue'),
        name: 'templates',
      },
      {
        path: 'templates/new',
        component: () => import('src/pages/TemplatePage.vue'),
        name: 'new-template',
      },
      {
        path: 'templates/:id',
        component: () => import('src/pages/TemplatePage.vue'),
        name: 'template',
      },
      {
        path: 'expenses',
        component: () => import('src/pages/ExpensesPage.vue'),
        name: 'expenses',
      },
      {
        path: 'plans',
        component: () => import('src/pages/PlansPage.vue'),
        name: 'plans',
      },
      {
        path: 'plans/new',
        component: () => import('src/pages/PlanPage.vue'),
        name: 'new-plan',
      },
      {
        path: 'plans/:id',
        component: () => import('src/pages/PlanPage.vue'),
        name: 'plan',
      },
    ],
    meta: {
      requiresAuth: true,
    },
  },
  {
    path: '/auth',
    component: () => import('src/layouts/AuthLayout.vue'),
    meta: {
      requiresAuth: false,
    },
    children: [
      {
        path: '',
        component: () => import('src/pages/AuthPage.vue'),
        name: 'auth',
      },
      {
        path: 'callback',
        component: () => import('src/pages/AuthCallbackPage.vue'),
        name: 'auth-callback',
        meta: {
          allowAuthenticated: true,
        },
      },
    ],
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('src/pages/ErrorNotFound.vue'),
    meta: {
      requiresAuth: false,
    },
  },
]

export default routes

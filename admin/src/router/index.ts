import {
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type RouteRecordRaw,
} from 'vue-router'

const sectionPage = () => import('../views/AdminSection.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('../layouts/AdminLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '数据统计' },
      },
      {
        path: 'profile',
        name: 'admin-profile',
        component: () => import('../views/Profile.vue'),
        meta: { title: '个人中心' },
      },
      {
        path: 'products',
        name: 'admin-products',
        component: () => import('../views/ProductList.vue'),
        meta: { title: '商品管理', description: '商品资料、库存与上下架管理' },
      },
      {
        path: 'products/new',
        name: 'admin-product-create',
        component: () => import('../views/ProductEdit.vue'),
        meta: { title: '新增商品', description: '创建新的商城商品' },
      },
      {
        path: 'products/:id/edit',
        name: 'admin-product-edit',
        component: () => import('../views/ProductEdit.vue'),
        meta: { title: '编辑商品', description: '维护商品信息与库存' },
      },
      {
        path: 'categories',
        name: 'admin-categories',
        component: sectionPage,
        meta: { title: '分类管理', description: '维护商城商品分类' },
      },
      {
        path: 'orders',
        name: 'admin-orders',
        component: sectionPage,
        meta: { title: '订单管理', description: '查看和处理商城订单' },
      },
      {
        path: 'customers',
        name: 'admin-customers',
        component: sectionPage,
        meta: { title: '用户管理', description: '查看商城用户信息' },
      },
      {
        path: 'settings',
        name: 'admin-settings',
        component: sectionPage,
        meta: { title: '系统设置', description: '管理后台基础设置' },
      },
      {
        path: ':pathMatch(.*)*',
        redirect: '/dashboard',
      },
    ],
  },
]

export default createRouter({
  history:
    import.meta.env.VITE_GITHUB_PAGES === 'true'
      ? createWebHashHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
  routes,
})

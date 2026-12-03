<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  DataBoard,
  Expand,
  Fold,
  Goods,
  List,
  Setting,
  User,
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useRoute } from 'vue-router'
import {
  adminProfileUpdatedEvent,
  readAdminProfile,
  type AdminProfile,
} from '../utils/profile'

const route = useRoute()
const collapsed = ref(false)
const profile = ref<AdminProfile>({ username: '管理员', avatarUrl: '' })

const menuItems = [
  { path: '/dashboard', label: '工作台', icon: DataBoard },
  { path: '/products', label: '商品管理', icon: Goods },
  { path: '/categories', label: '分类管理', icon: List },
  { path: '/orders', label: '订单管理', icon: List },
  { path: '/customers', label: '用户管理', icon: User },
  { path: '/settings', label: '系统设置', icon: Setting },
]

const activeMenu = computed(() => {
  const activeItem = menuItems.find(
    (item) => route.path === item.path || route.path.startsWith(`${item.path}/`),
  )
  return activeItem?.path ?? '/dashboard'
})

const pageTitle = computed(() => String(route.meta.title ?? '工作台'))

function refreshProfile() {
  try {
    profile.value = readAdminProfile()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '读取个人资料失败')
  }
}

onMounted(() => {
  refreshProfile()
  window.addEventListener(adminProfileUpdatedEvent, refreshProfile)
})

onBeforeUnmount(() => {
  window.removeEventListener(adminProfileUpdatedEvent, refreshProfile)
})
</script>

<template>
  <el-container class="admin-shell">
    <el-aside class="admin-sidebar" :width="collapsed ? '64px' : '220px'">
      <div class="brand">
        <span class="brand-mark">M</span>
        <div v-if="!collapsed" class="brand-copy">
          <strong>微商城</strong>
          <small>运营管理后台</small>
        </div>
      </div>

      <el-menu
        class="admin-menu"
        :default-active="activeMenu"
        :collapse="collapsed"
        :collapse-transition="false"
        :router="true"
      >
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <template #title>{{ item.label }}</template>
        </el-menu-item>
      </el-menu>

      <div v-if="!collapsed" class="sidebar-footer">MICRO MALL ADMIN</div>
    </el-aside>

    <el-container class="admin-workspace">
      <el-header class="admin-header" height="64px">
        <div class="header-left">
          <el-button
            class="collapse-button"
            text
            aria-label="折叠侧边菜单"
            @click="collapsed = !collapsed"
          >
            <el-icon><Expand v-if="collapsed" /><Fold v-else /></el-icon>
          </el-button>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ pageTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <RouterLink class="admin-profile" :to="{ name: 'admin-profile' }" aria-label="个人中心">
          <el-avatar :size="32" :src="profile.avatarUrl">
            {{ profile.username.slice(0, 1) }}
          </el-avatar>
          <span>{{ profile.username }}</span>
        </RouterLink>
      </el-header>

      <el-main class="admin-content">
        <RouterView />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: #f3f5f9;
}

.admin-sidebar {
  position: relative;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  overflow: hidden;
  background: #182338;
  transition: width 0.2s ease;
}

.brand {
  display: flex;
  height: 64px;
  flex: 0 0 64px;
  align-items: center;
  gap: 11px;
  padding: 0 18px;
  color: #fff;
  white-space: nowrap;
}

.brand-mark {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  place-items: center;
  border-radius: 9px;
  color: #182338;
  background: #7dd8b3;
  font-size: 15px;
  font-weight: 800;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-copy strong {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
}

.brand-copy small {
  color: #98a4b7;
  font-size: 10px;
}

.admin-menu {
  flex: 1;
  border-right: 0;
  background: transparent;
}

.admin-menu :deep(.el-menu-item) {
  height: 48px;
  margin: 4px 10px;
  border-radius: 8px;
  color: #aab5c7;
}

.admin-menu :deep(.el-menu-item:hover) {
  color: #fff;
  background: #24334b;
}

.admin-menu :deep(.el-menu-item.is-active) {
  color: #fff;
  background: #2c795e;
}

.admin-menu :deep(.el-menu-item .el-icon) {
  font-size: 17px;
}

.sidebar-footer {
  padding: 18px 20px;
  color: #627087;
  font-size: 9px;
  letter-spacing: 1.2px;
  white-space: nowrap;
}

.admin-workspace {
  min-width: 0;
  flex-direction: column;
}

.admin-header {
  position: sticky;
  z-index: 4;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 26px;
  background: #fff;
  box-shadow: 0 2px 10px rgb(26 39 61 / 5%);
}

.header-left,
.admin-profile {
  display: flex;
  align-items: center;
}

.header-left {
  gap: 16px;
}

.collapse-button {
  width: 34px;
  height: 34px;
  color: #566176;
  font-size: 18px;
}

.admin-profile {
  gap: 10px;
  color: #525a68;
  font-size: 13px;
  text-decoration: none;
}

.admin-profile :deep(.el-avatar) {
  color: #287353;
  background: #dff4e9;
}

.admin-content {
  padding: 26px;
}

@media (max-width: 680px) {
  .admin-header {
    padding: 0 14px;
  }

  .header-left {
    gap: 8px;
  }

  .admin-content {
    padding: 16px;
  }

  .admin-profile span {
    display: none;
  }
}
</style>
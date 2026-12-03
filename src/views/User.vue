<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Button as VanButton,
  Cell as VanCell,
  CellGroup as VanCellGroup,
  Dialog as VanDialog,
  Empty as VanEmpty,
  Icon as VanIcon,
  Image as VanImage,
  Popup as VanPopup,
  Switch as VanSwitch,
  showToast,
} from 'vant'
import { useRoute, useRouter } from 'vue-router'
import { useOrdersStore, type DemoOrder, type DemoOrderStatus } from '../stores/orders.store'
import { useProductsStore, type StoreProduct } from '../stores/products.store.js'
import { useUserStore } from '../stores/user.store'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const ordersStore = useOrdersStore()
const productsStore = useProductsStore()
const { user, isLoggedIn, addresses, favoriteProductIds, notificationsEnabled } =
  storeToRefs(userStore)
const { orders } = storeToRefs(ordersStore)
const products = computed<StoreProduct[]>(() => productsStore.products)

const authMode = ref<'login' | 'register'>('login')
const authEmail = ref('')
const authNickname = ref('')
const authPassword = ref('')
const authError = ref('')
const logoutVisible = ref(false)
const ordersVisible = ref(false)
const addressesVisible = ref(false)
const favoritesVisible = ref(false)
const settingsVisible = ref(false)
const addressEditingId = ref('')
const avatarInput = ref<HTMLInputElement | null>(null)
const orderFilter = ref<'all' | DemoOrderStatus>('all')
const nicknameDraft = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordError = ref('')

const addressDraft = reactive({
  name: '',
  phone: '',
  region: '',
  detail: '',
  isDefault: false,
})

const accountOrders = computed(() =>
  user.value ? orders.value.filter((order) => order.userId === user.value?.id) : [],
)
const visibleOrders = computed(() =>
  orderFilter.value === 'all'
    ? accountOrders.value
    : accountOrders.value.filter((order) => order.status === orderFilter.value),
)
const favoriteProducts = computed(() =>
  products.value.filter((product: StoreProduct) =>
    favoriteProductIds.value.includes(String(product.id ?? product.productId ?? '')),
  ),
)
const orderEntries: { title: string; status: 'all' | DemoOrderStatus }[] = [
  { title: '全部订单', status: 'all' },
  { title: '待付款', status: 'pending_payment' },
  { title: '待发货', status: 'pending_shipment' },
  { title: '待收货', status: 'pending_receipt' },
  { title: '待评价', status: 'pending_review' },
]

watch(
  () => route.query.auth,
  (mode) => {
    if (mode === 'register') authMode.value = 'register'
    else if (mode === 'login') authMode.value = 'login'
  },
  { immediate: true },
)

watch(
  user,
  (profile) => {
    nicknameDraft.value = profile?.nickname ?? ''
  },
  { immediate: true },
)

onMounted(() => {
  if (!products.value.length) void productsStore.fetchProducts()
})

function orderCount(status: 'all' | DemoOrderStatus): number {
  return status === 'all'
    ? accountOrders.value.length
    : accountOrders.value.filter((order) => order.status === status).length
}

function orderStatusLabel(status: DemoOrderStatus): string {
  const labels: Record<DemoOrderStatus, string> = {
    pending_payment: '待付款',
    pending_shipment: '待发货',
    pending_receipt: '待收货',
    pending_review: '待评价',
    completed: '已完成',
  }
  return labels[status]
}

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2)
}

function orderItemCount(order: DemoOrder): number {
  return order.items.reduce((total, item) => total + item.quantity, 0)
}

function productId(product: Record<string, unknown>): string {
  return String(product.id ?? product.productId ?? '')
}

function productImage(product: Record<string, unknown>): string {
  const image = product.image ?? product.cover ?? product.thumbnail
  if (typeof image === 'string') return image
  if (image && typeof image === 'object') {
    const imageRecord = image as Record<string, unknown>
    const url = imageRecord.url ?? imageRecord.src ?? imageRecord.image
    return typeof url === 'string' ? url : ''
  }
  return ''
}

function productPrice(product: Record<string, unknown>): string {
  const price = Number(product.price ?? product.salePrice)
  return Number.isFinite(price) ? price.toFixed(2) : '—'
}

function requireLogin(): boolean {
  if (isLoggedIn.value) return true
  authMode.value = 'login'
  router.push({ name: 'user', query: { auth: 'login' } })
  return false
}

async function submitAuth(): Promise<void> {
  authError.value = ''
  try {
    if (authMode.value === 'register') {
      await userStore.register(authEmail.value, authNickname.value, authPassword.value)
      showToast('注册成功，已自动登录')
    } else {
      await userStore.login(authEmail.value, authPassword.value)
      showToast('登录成功')
    }
    authPassword.value = ''
    await router.replace({ name: 'user' })
  } catch (error) {
    authError.value = error instanceof Error ? error.message : '账号操作失败，请重试'
  }
}

function signOut(): void {
  try {
    userStore.logout()
    logoutVisible.value = false
    showToast('已退出登录')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '退出登录失败')
  }
}

function openOrders(status: 'all' | DemoOrderStatus): void {
  if (!requireLogin()) return
  orderFilter.value = status
  ordersVisible.value = true
}

function openAddresses(): void {
  if (!requireLogin()) return
  addressesVisible.value = true
}

function openFavorites(): void {
  if (!requireLogin()) return
  favoritesVisible.value = true
}

function openSettings(): void {
  if (!requireLogin()) return
  settingsVisible.value = true
}

function resetAddressDraft(): void {
  addressEditingId.value = ''
  addressDraft.name = ''
  addressDraft.phone = ''
  addressDraft.region = ''
  addressDraft.detail = ''
  addressDraft.isDefault = addresses.value.length === 0
}

function editAddress(address: (typeof addresses.value)[number]): void {
  addressEditingId.value = address.id
  addressDraft.name = address.name
  addressDraft.phone = address.phone
  addressDraft.region = address.region
  addressDraft.detail = address.detail
  addressDraft.isDefault = address.isDefault
}

function saveAddress(): void {
  try {
    userStore.saveAddress({
      ...addressDraft,
      id: addressEditingId.value || undefined,
    })
    resetAddressDraft()
    showToast('地址已保存')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '保存地址失败')
  }
}

function deleteAddress(addressId: string): void {
  try {
    userStore.deleteAddress(addressId)
    if (addressEditingId.value === addressId) resetAddressDraft()
    showToast('地址已删除')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '删除地址失败')
  }
}

function removeFavorite(id: string): void {
  try {
    userStore.toggleFavorite(id)
    showToast('已取消收藏')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '取消收藏失败')
  }
}

function openProduct(product: Record<string, unknown>): void {
  const id = productId(product)
  if (!id) {
    showToast('商品信息无效')
    return
  }
  favoritesVisible.value = false
  router.push({ name: 'product-detail', params: { id } })
}

function saveNickname(): void {
  try {
    userStore.updateProfile(nicknameDraft.value)
    showToast('昵称已更新')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '更新昵称失败')
  }
}

function changeNotifications(enabled: boolean): void {
  try {
    userStore.setNotificationsEnabled(enabled)
    showToast(enabled ? '已开启通知' : '已关闭通知')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '设置保存失败')
  }
}

async function changePassword(): Promise<void> {
  passwordError.value = ''
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = '两次输入的新密码不一致'
    return
  }

  try {
    await userStore.changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    showToast('密码已更新')
  } catch (error) {
    passwordError.value = error instanceof Error ? error.message : '修改密码失败'
  }
}

function chooseAvatar(): void {
  avatarInput.value?.click()
}

async function handleAvatarChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''

  if (!file.type.startsWith('image/')) {
    showToast('请选择图片文件')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('图片不能超过 5 MB')
    return
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = objectUrl
    await image.decode()
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 320
    const context = canvas.getContext('2d')
    if (!context) throw new Error('浏览器无法处理该图片')
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      320,
      320,
    )
    userStore.updateAvatar(canvas.toDataURL('image/jpeg', 0.82))
    showToast('头像已更新')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '头像处理失败')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
</script>

<template>
  <main class="user-page">
    <header class="page-heading">
      <div>
        <p>ACCOUNT CENTER</p>
        <h1>个人中心</h1>
      </div>
      <span>账户、订单与收藏，一站管理</span>
    </header>

    <section v-if="!isLoggedIn" class="auth-layout">
      <div class="auth-intro">
        <span class="intro-eyebrow">WELCOME TO MICRO MALL</span>
        <h2>登录后，继续发现生活好物</h2>
        <p>管理你的订单、收货地址和商品收藏。</p>
        <div class="intro-benefits">
          <span>✓ 订单状态随时查看</span>
          <span>✓ 收藏好物方便回购</span>
          <span>✓ 地址信息本地保存</span>
        </div>
      </div>

      <form class="auth-card" @submit.prevent="submitAuth">
        <div class="auth-tabs">
          <button
            type="button"
            :class="{ active: authMode === 'login' }"
            @click="authMode = 'login'; authError = ''"
          >
            登录
          </button>
          <button
            type="button"
            :class="{ active: authMode === 'register' }"
            @click="authMode = 'register'; authError = ''"
          >
            注册
          </button>
        </div>
        <h2>{{ authMode === 'login' ? '欢迎回来' : '创建演示账号' }}</h2>
        <p class="form-note">演示账号仅保存在当前浏览器，不连接真实账户服务。</p>
        <label>
          邮箱
          <input
            v-model="authEmail"
            type="email"
            autocomplete="email"
            placeholder="name@example.com"
            required
          />
        </label>
        <label v-if="authMode === 'register'">
          昵称
          <input
            v-model="authNickname"
            type="text"
            autocomplete="nickname"
            placeholder="至少 2 个字符"
            minlength="2"
            maxlength="30"
            required
          />
        </label>
        <label>
          密码
          <input
            v-model="authPassword"
            type="password"
            :autocomplete="authMode === 'login' ? 'current-password' : 'new-password'"
            placeholder="至少 8 位"
            minlength="8"
            required
          />
        </label>
        <p v-if="authError" class="form-error" role="alert">{{ authError }}</p>
        <VanButton class="primary-button" block round native-type="submit">
          {{ authMode === 'login' ? '登录个人中心' : '注册并登录' }}
        </VanButton>
      </form>
    </section>

    <template v-else>
      <section class="account-banner">
        <button class="avatar-button" type="button" @click="chooseAvatar" aria-label="更换头像">
          <VanImage
            v-if="user?.avatarUrl"
            class="account-avatar"
            :src="user.avatarUrl"
            round
            fit="cover"
            alt="用户头像"
          >
            <template #error>
              <span class="avatar-placeholder">{{ user?.nickname.slice(0, 1) }}</span>
            </template>
          </VanImage>
          <span v-else class="account-avatar avatar-placeholder">
            {{ user?.nickname.slice(0, 1) }}
          </span>
          <span class="avatar-edit">更换头像</span>
        </button>
        <input
          ref="avatarInput"
          class="visually-hidden"
          type="file"
          accept="image/*"
          @change="handleAvatarChange"
        />
        <div class="account-identity">
          <span>欢迎回来</span>
          <h2>{{ user?.nickname }}</h2>
          <p>{{ user?.email }}</p>
        </div>
        <div class="account-stat">
          <strong>{{ accountOrders.length }}</strong>
          <span>我的订单</span>
        </div>
        <div class="account-stat">
          <strong>{{ favoriteProductIds.length }}</strong>
          <span>我的收藏</span>
        </div>
        <button
          type="button"
          class="account-logout-button"
          @click="logoutVisible = true"
        >
          退出当前账号
        </button>
      </section>

      <div class="user-dashboard">
        <aside class="account-sidebar">
          <div class="sidebar-title">账户菜单</div>
          <button type="button" class="sidebar-link active">个人概览</button>
          <button type="button" class="sidebar-link" @click="openOrders('all')">我的订单</button>
          <button type="button" class="sidebar-link" @click="openAddresses">收货地址</button>
          <button type="button" class="sidebar-link" @click="openFavorites">我的收藏</button>
          <button type="button" class="sidebar-link" @click="openSettings">账户设置</button>
          <button type="button" class="sidebar-link sign-out" @click="logoutVisible = true">
            退出登录
          </button>
        </aside>

        <div class="dashboard-content">
          <section class="dashboard-card orders-overview">
            <header class="section-heading">
              <div>
                <span>ORDER CENTER</span>
                <h2>我的订单</h2>
              </div>
              <button type="button" class="text-button" @click="openOrders('all')">
                查看全部 <VanIcon name="arrow" />
              </button>
            </header>
            <div class="order-shortcuts">
              <button
                v-for="entry in orderEntries"
                :key="entry.status"
                type="button"
                @click="openOrders(entry.status)"
              >
                <span class="shortcut-icon">
                  {{ entry.status === 'all' ? '全' : entry.title.slice(1, 2) }}
                </span>
                <strong>{{ orderCount(entry.status) }}</strong>
                <small>{{ entry.title }}</small>
              </button>
            </div>
          </section>

          <section class="dashboard-card">
            <header class="section-heading">
              <div>
                <span>ACCOUNT SERVICES</span>
                <h2>常用服务</h2>
              </div>
            </header>
            <div class="service-grid">
              <button type="button" @click="openAddresses">
                <span class="service-icon">址</span>
                <strong>收货地址</strong>
                <small>{{ addresses.length }} 个地址</small>
              </button>
              <button type="button" @click="openFavorites">
                <span class="service-icon">藏</span>
                <strong>我的收藏</strong>
                <small>{{ favoriteProductIds.length }} 件好物</small>
              </button>
              <button type="button" @click="openSettings">
                <span class="service-icon">设</span>
                <strong>账户设置</strong>
                <small>昵称、密码与通知</small>
              </button>
            </div>
          </section>

          <section class="dashboard-card demo-notice">
            <VanIcon name="info-o" />
            <p>
              这是本地演示账号中心。账号、地址、收藏和订单保存在当前浏览器，不包含真实支付、
              物流或云端同步。
            </p>
          </section>
        </div>
      </div>
    </template>

    <VanDialog
      v-model:show="logoutVisible"
      title="退出当前账号"
      message="确定要退出当前账号吗？"
      show-cancel-button
      confirm-button-text="退出当前账号"
      @confirm="signOut"
    />

    <VanPopup
      v-model:show="ordersVisible"
      class="panel-popup"
      position="bottom"
      round
      :style="{ height: 'min(78vh, 760px)' }"
    >
      <section class="panel-content">
        <header class="panel-header">
          <div>
            <span>ORDER CENTER</span>
            <h2>{{ orderEntries.find((entry) => entry.status === orderFilter)?.title }}</h2>
            <p>本地演示订单，不含真实支付和物流</p>
          </div>
          <button type="button" aria-label="关闭订单列表" @click="ordersVisible = false">
            <VanIcon name="cross" />
          </button>
        </header>
        <div v-if="visibleOrders.length" class="orders-list">
          <article v-for="order in visibleOrders" :key="order.id" class="order-card">
            <header class="order-card-header">
              <span>订单号 {{ order.id }}</span>
              <strong>{{ orderStatusLabel(order.status) }}</strong>
            </header>
            <div
              v-for="item in order.items"
              :key="item.productId + item.specifications"
              class="order-item"
            >
              <VanImage
                v-if="item.image"
                class="order-image"
                :src="item.image"
                fit="cover"
                :alt="item.name"
              >
                <template #loading>
                  <span class="order-image-placeholder">加载中</span>
                </template>
                <template #error>
                  <span class="order-image-placeholder">图片不可用</span>
                </template>
              </VanImage>
              <div v-else class="order-image order-image-placeholder">暂无图片</div>
              <div class="order-item-info">
                <strong>{{ item.name }}</strong>
                <span v-if="item.specifications">{{ item.specifications }}</span>
                <span>¥{{ formatPrice(item.unitPriceCents) }} × {{ item.quantity }}</span>
              </div>
            </div>
            <footer class="order-card-footer">
              <span>共 {{ orderItemCount(order) }} 件</span>
              <strong>合计 ¥{{ formatPrice(order.totalPriceCents) }}</strong>
            </footer>
          </article>
        </div>
        <VanEmpty v-else description="暂无订单" />
      </section>
    </VanPopup>

    <VanPopup
      v-model:show="addressesVisible"
      class="panel-popup"
      position="bottom"
      round
      :style="{ height: 'min(82vh, 800px)' }"
    >
      <section class="panel-content">
        <header class="panel-header">
          <div>
            <span>ADDRESS BOOK</span>
            <h2>收货地址</h2>
          </div>
          <button type="button" aria-label="关闭地址管理" @click="addressesVisible = false">
            <VanIcon name="cross" />
          </button>
        </header>
        <div class="address-list">
          <article v-for="address in addresses" :key="address.id" class="address-card">
            <div class="address-card-heading">
              <strong>{{ address.name }}</strong>
              <span>{{ address.phone }}</span>
              <em v-if="address.isDefault">默认</em>
            </div>
            <p>{{ address.region }} {{ address.detail }}</p>
            <div class="address-actions">
              <button type="button" @click="editAddress(address)">编辑</button>
              <button type="button" @click="deleteAddress(address.id)">删除</button>
            </div>
          </article>
          <VanEmpty v-if="!addresses.length" description="还没有收货地址" />
        </div>
        <form class="address-form" @submit.prevent="saveAddress">
          <h3>{{ addressEditingId ? '编辑地址' : '新增地址' }}</h3>
          <div class="form-grid">
            <label>
              收货人
              <input v-model="addressDraft.name" required maxlength="30" />
            </label>
            <label>
              手机号
              <input v-model="addressDraft.phone" type="tel" inputmode="numeric" required />
            </label>
            <label class="wide-field">
              所在地区
              <input v-model="addressDraft.region" placeholder="省 / 市 / 区" required />
            </label>
            <label class="wide-field">
              详细地址
              <input v-model="addressDraft.detail" required />
            </label>
          </div>
          <label class="default-address">
            <input v-model="addressDraft.isDefault" type="checkbox" />
            设为默认地址
          </label>
          <div class="form-actions">
            <VanButton
              v-if="addressEditingId"
              type="default"
              round
              @click="resetAddressDraft"
            >
              取消编辑
            </VanButton>
            <VanButton class="primary-button" round native-type="submit">保存地址</VanButton>
          </div>
        </form>
      </section>
    </VanPopup>

    <VanPopup
      v-model:show="favoritesVisible"
      class="panel-popup"
      position="bottom"
      round
      :style="{ height: 'min(78vh, 760px)' }"
    >
      <section class="panel-content">
        <header class="panel-header">
          <div>
            <span>MY FAVORITES</span>
            <h2>我的收藏</h2>
          </div>
          <button type="button" aria-label="关闭收藏列表" @click="favoritesVisible = false">
            <VanIcon name="cross" />
          </button>
        </header>
        <div v-if="favoriteProducts.length" class="favorites-grid">
          <article
            v-for="product in favoriteProducts"
            :key="productId(product)"
            class="favorite-card"
          >
            <button type="button" class="favorite-product" @click="openProduct(product)">
              <VanImage
                v-if="productImage(product)"
                class="favorite-image"
                :src="productImage(product)"
                fit="cover"
                :alt="String(product.name ?? product.title ?? '商品图片')"
              >
                <template #loading>
                  <span class="order-image-placeholder">加载中</span>
                </template>
                <template #error>
                  <span class="order-image-placeholder">图片不可用</span>
                </template>
              </VanImage>
              <div v-else class="favorite-image order-image-placeholder">暂无图片</div>
              <strong>{{ product.name ?? product.title ?? '精选商品' }}</strong>
              <span>¥{{ productPrice(product) }}</span>
            </button>
            <button
              type="button"
              class="remove-favorite"
              :aria-label="`取消收藏${String(product.name ?? product.title ?? '商品')}`"
              @click="removeFavorite(productId(product))"
            >
              <VanIcon name="delete-o" />
            </button>
          </article>
        </div>
        <div v-else-if="productsStore.loading" class="favorites-message" role="status">
          正在加载收藏商品…
        </div>
        <div v-else-if="productsStore.error" class="favorites-message" role="alert">
          <p>商品列表加载失败：{{ productsStore.error }}</p>
          <button type="button" @click="productsStore.fetchProducts()">重新加载</button>
        </div>
        <VanEmpty
          v-else
          :description="favoriteProductIds.length ? '部分收藏商品已无法找到' : '还没有收藏商品'"
        />
      </section>
    </VanPopup>

    <VanPopup
      v-model:show="settingsVisible"
      class="panel-popup"
      position="bottom"
      round
      :style="{ height: 'min(82vh, 800px)' }"
    >
      <section class="panel-content settings-content">
        <header class="panel-header">
          <div>
            <span>ACCOUNT SETTINGS</span>
            <h2>账户设置</h2>
          </div>
          <button type="button" aria-label="关闭账户设置" @click="settingsVisible = false">
            <VanIcon name="cross" />
          </button>
        </header>
        <VanCellGroup inset title="个人资料">
          <VanCell title="账号邮箱" :value="user?.email" />
          <VanCell title="消息通知">
            <template #value>
              <VanSwitch
                :model-value="notificationsEnabled"
                size="20"
                @update:model-value="changeNotifications"
              />
            </template>
          </VanCell>
        </VanCellGroup>
        <form class="settings-form" @submit.prevent="saveNickname">
          <h3>修改昵称</h3>
          <label>
            新昵称
            <input v-model="nicknameDraft" minlength="2" maxlength="30" required />
          </label>
          <VanButton class="primary-button" round native-type="submit">保存昵称</VanButton>
        </form>
        <form class="settings-form" @submit.prevent="changePassword">
          <h3>修改密码</h3>
          <label>
            当前密码
            <input v-model="currentPassword" type="password" autocomplete="current-password" required />
          </label>
          <label>
            新密码
            <input
              v-model="newPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            />
          </label>
          <label>
            确认新密码
            <input
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            />
          </label>
          <p v-if="passwordError" class="form-error" role="alert">{{ passwordError }}</p>
          <VanButton class="primary-button" round native-type="submit">更新密码</VanButton>
        </form>
        <p class="local-data-note">
          密码和个人资料只用于本地演示，不应填写真实账户或重复使用的密码。
        </p>
      </section>
    </VanPopup>
  </main>
</template>

<style scoped>
.user-page {
  width: min(100% - 40px, 1320px);
  min-height: calc(100vh - 170px);
  margin: 0 auto;
  padding: 30px 0 42px;
}

.page-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 20px;
}

.page-heading p,
.section-heading span,
.panel-header > div > span {
  margin: 0 0 5px;
  color: var(--mall-primary);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.4px;
}

.page-heading h1 {
  margin: 0;
  color: #26313e;
  font-size: 27px;
}

.page-heading > span {
  color: #838d98;
  font-size: 13px;
}

.auth-layout {
  display: grid;
  min-height: 490px;
  grid-template-columns: minmax(0, 1fr) minmax(340px, 430px);
  align-items: center;
  gap: 48px;
  padding: 50px clamp(28px, 6vw, 88px);
  border: 1px solid #f1e8e4;
  border-radius: var(--mall-radius);
  background:
    radial-gradient(circle at 15% 15%, rgb(255 227 212 / 70%), transparent 32%),
    linear-gradient(120deg, #fff8f4, #fff 58%);
}

.auth-intro {
  max-width: 520px;
}

.intro-eyebrow {
  color: var(--mall-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.auth-intro h2 {
  max-width: 440px;
  margin: 15px 0 12px;
  color: #273341;
  font-size: clamp(28px, 4vw, 46px);
  line-height: 1.18;
}

.auth-intro p,
.intro-benefits {
  color: #77828f;
  font-size: 14px;
}

.intro-benefits {
  display: grid;
  gap: 12px;
  margin-top: 32px;
  color: #596572;
  font-size: 13px;
}

.auth-card {
  padding: 28px;
  border: 1px solid #f0f1f3;
  border-radius: var(--mall-radius);
  background: #fff;
  box-shadow: var(--mall-shadow-card);
}

.auth-tabs {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid #edeef0;
}

.auth-tabs button {
  position: relative;
  padding: 0 0 12px;
  border: 0;
  color: #9299a3;
  background: transparent;
  font-size: 15px;
}

.auth-tabs button.active {
  color: var(--mall-primary);
  font-weight: 700;
}

.auth-tabs button.active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: var(--mall-primary);
  content: '';
}

.auth-card h2 {
  margin: 0;
  color: #293442;
  font-size: 22px;
}

.form-note {
  margin: 7px 0 22px;
  color: #9299a3;
  font-size: 12px;
  line-height: 1.6;
}

.auth-card label,
.settings-form label,
.address-form label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 15px;
  color: #485462;
  font-size: 12px;
  font-weight: 600;
}

.auth-card input,
.settings-form input,
.address-form input:not([type='checkbox']) {
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #e4e7eb;
  border-radius: 7px;
  outline: 0;
  color: #303b48;
  background: #fff;
  font-size: 13px;
}

.auth-card input:focus,
.settings-form input:focus,
.address-form input:focus {
  border-color: #e88b73;
  box-shadow: 0 0 0 3px rgb(230 108 84 / 10%);
}

.primary-button {
  border: 0;
  color: #fff;
  background: var(--mall-primary);
}

.auth-card .primary-button {
  height: 44px;
  margin-top: 20px;
}

.form-error {
  margin: 10px 0 0;
  color: #c94138;
  font-size: 12px;
}

.account-banner {
  display: flex;
  min-height: 150px;
  align-items: center;
  gap: 22px;
  padding: 24px 32px;
  border-radius: var(--mall-radius);
  background: linear-gradient(115deg, #fff1e9, #fffaf7 60%, #fff);
}

.avatar-button {
  position: relative;
  width: 86px;
  height: 86px;
  flex: 0 0 86px;
  overflow: hidden;
  padding: 0;
  border: 3px solid #fff;
  border-radius: 50%;
  background: #ffdfd1;
  box-shadow: 0 4px 14px rgb(161 89 65 / 12%);
}

.account-avatar {
  width: 100%;
  height: 100%;
}

.avatar-placeholder {
  display: grid;
  place-items: center;
  color: #bf634c;
  font-size: 32px;
  font-weight: 700;
}

.avatar-edit {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 4px 0;
  color: #fff;
  background: rgb(30 34 39 / 62%);
  font-size: 10px;
}

.account-identity {
  min-width: 0;
  flex: 1;
}

.account-identity > span {
  color: #858e98;
  font-size: 12px;
}

.account-identity h2 {
  overflow: hidden;
  margin: 5px 0;
  color: #283442;
  font-size: 23px;
  text-overflow: ellipsis;
}

.account-identity p {
  overflow: hidden;
  margin: 0;
  color: #8b949e;
  font-size: 12px;
  text-overflow: ellipsis;
}

.account-stat {
  display: flex;
  width: 100px;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  border-left: 1px solid #f0ddd5;
}

.account-stat strong {
  color: var(--mall-primary);
  font-size: 24px;
}

.account-stat span {
  color: #7f8994;
  font-size: 12px;
}

.account-logout-button {
  flex: 0 0 auto;
  margin-left: auto;
  padding: 9px 14px;
  border: 1px solid #efc3b4;
  border-radius: 8px;
  color: #c94c35;
  background: #fff;
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.account-logout-button:hover {
  border-color: #e8a38e;
  background: #fff5f1;
}

.account-logout-button:focus-visible {
  outline: 3px solid rgb(255 80 0 / 18%);
  outline-offset: 2px;
}

.user-dashboard {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 18px;
  margin-top: 18px;
}

.account-sidebar,
.dashboard-card {
  border: 1px solid #eceff2;
  border-radius: var(--mall-radius);
  background: #fff;
}

.account-sidebar {
  align-self: start;
  padding: 12px;
}

.sidebar-title {
  padding: 10px 12px 14px;
  color: #313c49;
  font-size: 14px;
  font-weight: 700;
}

.sidebar-link {
  display: flex;
  width: 100%;
  min-height: 42px;
  align-items: center;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  color: #687380;
  background: transparent;
  font-size: 13px;
  text-align: left;
}

.sidebar-link:hover,
.sidebar-link.active {
  color: var(--mall-primary);
  background: var(--mall-primary-soft);
}

.sidebar-link.sign-out {
  margin-top: 8px;
  border-top: 1px solid #f0f1f3;
  border-radius: 0;
  color: #c65e54;
}

.dashboard-content {
  display: grid;
  gap: 16px;
}

.dashboard-card {
  padding: 22px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-heading span {
  display: block;
  margin-bottom: 4px;
}

.section-heading h2 {
  margin: 0;
  color: #303b48;
  font-size: 17px;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  color: #929aa4;
  background: transparent;
  font-size: 12px;
}

.order-shortcuts {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin-top: 18px;
}

.order-shortcuts button {
  display: flex;
  min-height: 104px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 0;
  border-right: 1px solid #f0f1f3;
  color: #5c6773;
  background: transparent;
}

.order-shortcuts button:last-child {
  border-right: 0;
}

.shortcut-icon,
.service-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 11px;
  color: var(--mall-primary);
  background: var(--mall-primary-soft);
  font-size: 14px;
  font-weight: 700;
}

.order-shortcuts strong {
  color: #343e4a;
  font-size: 16px;
}

.order-shortcuts small,
.service-grid small {
  color: #929aa4;
  font-size: 11px;
}

.service-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 17px;
}

.service-grid button {
  display: grid;
  min-height: 98px;
  grid-template-columns: 40px 1fr;
  align-content: center;
  align-items: center;
  gap: 2px 10px;
  padding: 12px;
  border: 1px solid #f0f1f3;
  border-radius: 10px;
  background: #fff;
  text-align: left;
}

.service-grid button:hover {
  border-color: #f0c4b5;
  background: #fffaf7;
}

.service-icon {
  width: 38px;
  height: 38px;
  grid-row: span 2;
}

.service-grid strong {
  color: #46515e;
  font-size: 13px;
}

.demo-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #74808b;
  background: #fbfcfd;
  font-size: 12px;
}

.demo-notice :deep(.van-icon) {
  margin-top: 2px;
  color: #e89773;
  font-size: 16px;
}

.demo-notice p {
  margin: 0;
  line-height: 1.7;
}

.panel-popup {
  overflow: hidden;
}

.panel-content {
  display: flex;
  height: 100%;
  flex-direction: column;
  overflow-y: auto;
  background: #f6f7f9;
}

.panel-header {
  position: sticky;
  z-index: 1;
  top: 0;
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px max(22px, calc((100% - 1040px) / 2)) 15px;
  border-bottom: 1px solid #f0f1f3;
  background: #fff;
}

.panel-header h2 {
  margin: 2px 0 0;
  color: #303b48;
  font-size: 19px;
}

.panel-header p {
  margin: 5px 0 0;
  color: #8c959f;
  font-size: 11px;
}

.panel-header > button {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: #6f7882;
  background: #f4f5f6;
  font-size: 17px;
}

.orders-list,
.address-list,
.favorites-grid,
.address-form,
.settings-form,
.settings-content :deep(.van-cell-group) {
  width: min(100% - 40px, 1040px);
  margin: 14px auto 0;
}

.order-card,
.address-card {
  margin-bottom: 11px;
  padding: 15px;
  border: 1px solid #eceff2;
  border-radius: 11px;
  background: #fff;
}

.order-card-header,
.order-card-footer,
.address-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.order-card-header {
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f1f3;
  color: #808a95;
  font-size: 11px;
}

.order-card-header strong {
  color: var(--mall-primary);
  font-size: 12px;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 0;
}

.order-image {
  width: 62px;
  height: 62px;
  flex: 0 0 62px;
  overflow: hidden;
  border-radius: 8px;
  background: #f2f3f5;
}

.order-image-placeholder {
  display: grid;
  place-items: center;
  color: #9ba3ac;
  font-size: 10px;
}

.order-item-info {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
  color: #858e98;
  font-size: 11px;
}

.order-item-info strong {
  overflow: hidden;
  color: #3a4551;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-card-footer {
  padding-top: 10px;
  border-top: 1px solid #f0f1f3;
  color: #7d8792;
  font-size: 11px;
}

.order-card-footer strong {
  color: var(--mall-primary);
  font-size: 14px;
}

.address-card-heading {
  justify-content: flex-start;
  color: #78838e;
  font-size: 12px;
}

.address-card-heading strong {
  color: #34404d;
  font-size: 14px;
}

.address-card-heading em {
  padding: 2px 7px;
  border-radius: 10px;
  color: var(--mall-primary);
  background: var(--mall-primary-soft);
  font-size: 10px;
  font-style: normal;
}

.address-card p {
  margin: 9px 0;
  color: #616d79;
  font-size: 12px;
}

.address-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
}

.address-actions button {
  border: 0;
  color: #737e89;
  background: transparent;
  font-size: 12px;
}

.address-actions button:last-child {
  color: var(--mall-primary);
}

.address-form,
.settings-form {
  padding: 18px;
  border: 1px solid #eceff2;
  border-radius: 11px;
  background: #fff;
}

.address-form h3,
.settings-form h3 {
  margin: 0;
  color: #34404d;
  font-size: 15px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 14px;
}

.wide-field {
  grid-column: 1 / -1;
}

.address-form .default-address {
  display: flex;
  width: fit-content;
  flex-direction: row;
  align-items: center;
  gap: 7px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}

.form-actions .van-button {
  min-width: 100px;
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 14px;
}

.favorites-message {
  width: min(100% - 40px, 1040px);
  margin: 24px auto;
  color: #78838e;
  font-size: 13px;
  text-align: center;
}

.favorites-message p {
  margin: 0 0 10px;
}

.favorites-message button {
  padding: 8px 14px;
  border: 1px solid var(--mall-primary);
  border-radius: 18px;
  color: var(--mall-primary);
  background: #fff;
}

.favorite-card {
  position: relative;
  overflow: hidden;
  border: 1px solid #eceff2;
  border-radius: 11px;
  background: #fff;
}

.favorite-product {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
  padding: 10px;
  border: 0;
  color: #46515e;
  background: transparent;
  text-align: left;
}

.favorite-image {
  width: 100%;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: 8px;
  background: #f2f3f5;
}

.favorite-product strong {
  display: -webkit-box;
  overflow: hidden;
  width: 100%;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.favorite-product > span {
  color: var(--mall-primary);
  font-size: 14px;
  font-weight: 700;
}

.remove-favorite {
  position: absolute;
  top: 15px;
  right: 15px;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: #68727d;
  background: rgb(255 255 255 / 92%);
  font-size: 16px;
}

.settings-content :deep(.van-cell-group__title) {
  padding: 10px 0;
  color: #4a5662;
  font-size: 13px;
  font-weight: 700;
}

.settings-form {
  display: grid;
  gap: 2px;
}

.settings-form .van-button {
  width: fit-content;
  min-width: 115px;
  margin-top: 16px;
}

.local-data-note {
  width: min(100% - 40px, 1040px);
  margin: 14px auto 20px;
  color: #919aa4;
  font-size: 11px;
  line-height: 1.6;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 760px) {
  .user-page {
    width: calc(100% - 28px);
    min-height: 60vh;
    padding: 21px 0 28px;
  }

  .page-heading {
    margin-bottom: 14px;
  }

  .page-heading h1 {
    font-size: 22px;
  }

  .page-heading > span {
    max-width: 140px;
    font-size: 11px;
    text-align: right;
  }

  .auth-layout {
    min-height: auto;
    grid-template-columns: 1fr;
    gap: 22px;
    padding: 24px 16px;
    border-radius: 14px;
  }

  .auth-intro h2 {
    margin-top: 9px;
    font-size: 26px;
  }

  .auth-intro p {
    margin-bottom: 0;
    font-size: 12px;
  }

  .intro-benefits {
    display: none;
  }

  .auth-card {
    padding: 20px 16px;
  }

  .account-banner {
    min-height: 112px;
    flex-wrap: wrap;
    gap: 12px;
    padding: 16px;
    border-radius: 12px;
  }

  .avatar-button {
    width: 62px;
    height: 62px;
    flex-basis: 62px;
  }

  .avatar-placeholder {
    font-size: 24px;
  }

  .account-identity h2 {
    font-size: 18px;
  }

  .account-stat {
    width: calc(50% - 6px);
    flex-direction: row;
    justify-content: center;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid #f0ddd5;
    border-left: 0;
  }

  .account-logout-button {
    width: 100%;
    min-height: 40px;
    margin-left: 0;
  }

  .account-stat strong {
    font-size: 17px;
  }

  .user-dashboard {
    grid-template-columns: 1fr;
    gap: 12px;
    margin-top: 12px;
  }

  .account-sidebar {
    display: flex;
    overflow-x: auto;
    gap: 4px;
    padding: 8px;
  }

  .sidebar-title {
    display: none;
  }

  .sidebar-link {
    width: auto;
    min-width: max-content;
    min-height: 36px;
    padding: 0 10px;
    font-size: 11px;
  }

  .sidebar-link.sign-out {
    margin-top: 0;
    border-top: 0;
  }

  .dashboard-card {
    padding: 16px 12px;
  }

  .order-shortcuts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 8px;
  }

  .order-shortcuts button {
    min-height: 88px;
  }

  .order-shortcuts button:nth-child(3) {
    border-right: 0;
  }

  .service-grid {
    grid-template-columns: 1fr;
  }

  .service-grid button {
    min-height: 72px;
  }

  .panel-header {
    padding: 16px 18px 12px;
  }

  .orders-list,
  .address-list,
  .favorites-grid,
  .address-form,
  .settings-form,
  .settings-content :deep(.van-cell-group) {
    width: calc(100% - 28px);
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .wide-field {
    grid-column: auto;
  }

  .favorites-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart.store'
import { useUserStore } from '../stores/user.store'

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()
const { isLoggedIn, user } = storeToRefs(userStore)
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const cartCount = computed(() => cartStore.itemCount)

watch(
  () => route.query.q,
  (query) => {
    searchQuery.value = typeof query === 'string' ? query : ''
  },
)

function submitSearch() {
  const query = searchQuery.value.trim()
  router.push({
    name: 'category',
    query: query ? { q: query } : {},
  })
}
</script>

<template>
  <header class="store-header">
    <div class="store-utility">
      <div class="store-header-inner utility-inner">
        <span>欢迎来到微商城，发现每天的生活好物</span>
        <div class="utility-links">
          <RouterLink :to="{ name: 'category' }">全部商品</RouterLink>
          <RouterLink :to="{ name: 'user' }">我的订单</RouterLink>
          <RouterLink :to="{ name: 'user' }">个人中心</RouterLink>
        </div>
      </div>
    </div>

    <div class="store-header-inner store-mainbar">
      <RouterLink class="store-brand" :to="{ name: 'home' }" aria-label="微商城首页">
        <span class="brand-mark">微</span>
        <span class="brand-copy">
          <strong>微商城</strong>
          <small>把喜欢的好物带回家</small>
        </span>
      </RouterLink>

      <form class="store-search" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="store-search-input">搜索商品</label>
        <input
          id="store-search-input"
          v-model="searchQuery"
          type="search"
          placeholder="搜索商品、品牌或分类"
        />
        <button type="submit">搜索</button>
      </form>

      <div class="store-actions">
        <RouterLink class="store-action" :to="{ name: 'category' }">
          <span class="action-icon">分类</span>
          <span>逛商品</span>
        </RouterLink>
        <RouterLink class="store-action cart-action" :to="{ name: 'cart' }">
          <span class="action-icon">购物车</span>
          <span>购物车</span>
          <b v-if="cartCount" class="cart-badge">{{ cartCount }}</b>
        </RouterLink>
        <RouterLink
          v-if="isLoggedIn"
          class="store-action account-action"
          :to="{ name: 'user' }"
        >
          <span class="action-icon">账户</span>
          <span>{{ user?.nickname || '个人中心' }}</span>
        </RouterLink>
        <div v-else class="auth-links">
          <RouterLink :to="{ name: 'user', query: { auth: 'login' } }">登录</RouterLink>
          <RouterLink :to="{ name: 'user', query: { auth: 'register' } }">免费注册</RouterLink>
        </div>
      </div>
    </div>

    <nav class="store-navigation" aria-label="主导航">
      <div class="store-header-inner navigation-inner">
        <RouterLink :to="{ name: 'home' }">首页</RouterLink>
        <RouterLink :to="{ name: 'category' }">全部商品</RouterLink>
        <RouterLink :to="{ name: 'category', query: { category: '家居日用' } }">家居生活</RouterLink>
        <RouterLink :to="{ name: 'category', query: { category: '食品饮料' } }">食品饮料</RouterLink>
        <RouterLink :to="{ name: 'category', query: { category: '运动户外' } }">运动户外</RouterLink>
        <RouterLink :to="{ name: 'category', query: { category: '个护美妆' } }">个护美妆</RouterLink>
        <RouterLink :to="{ name: 'category', query: { sort: 'sales' } }">人气好物</RouterLink>
      </div>
    </nav>
  </header>
</template>

<style scoped>
.store-header {
  position: sticky;
  z-index: 20;
  top: 0;
  background: #fff;
  box-shadow: 0 2px 10px rgb(26 39 61 / 5%);
}

.store-header-inner {
  width: min(100% - 40px, 1440px);
  margin: 0 auto;
}

.store-utility {
  height: 34px;
  color: #707782;
  background: #f4f5f7;
  font-size: 12px;
}

.utility-inner,
.utility-links {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: space-between;
}

.utility-links {
  gap: 24px;
}

.utility-links a:hover,
.auth-links a:hover {
  color: var(--mall-primary-hover);
}

.store-mainbar {
  display: grid;
  min-height: 94px;
  grid-template-columns: 220px minmax(300px, 1fr) 340px;
  align-items: center;
  gap: 28px;
}

.store-brand {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 11px;
}

.brand-mark {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 15px;
  color: #fff;
  background: linear-gradient(140deg, #ff8a45, var(--mall-primary));
  font-size: 24px;
  font-weight: 800;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.brand-copy strong {
  color: #222b38;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 1px;
}

.brand-copy small {
  color: #9299a4;
  font-size: 11px;
}

.store-search {
  display: flex;
  height: 46px;
  overflow: hidden;
  border: 2px solid var(--mall-primary);
  border-radius: var(--mall-radius);
  background: #fff;
  box-shadow: 0 7px 22px rgb(255 80 0 / 13%);
  transition:
    box-shadow var(--mall-transition),
    border-color var(--mall-transition);
}

.store-search:focus-within {
  border-color: var(--mall-primary-hover);
  box-shadow: 0 8px 26px rgb(255 80 0 / 22%);
}

.store-search input {
  width: 100%;
  min-width: 0;
  padding: 0 16px;
  border: 0;
  outline: 0;
  color: #26313e;
  font-size: 14px;
}

.store-search input::placeholder {
  color: #aab0b9;
}

.store-search button {
  width: 96px;
  flex: 0 0 96px;
  border: 0;
  color: #fff;
  background: var(--mall-primary);
  font-weight: 700;
}

.store-search button:hover {
  background: var(--mall-primary-hover);
}

.store-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 22px;
}

.store-action {
  position: relative;
  display: flex;
  min-width: 58px;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: #66707c;
  font-size: 11px;
  white-space: nowrap;
}

.store-action:hover {
  color: var(--mall-primary-hover);
}

.action-icon {
  color: var(--mall-primary);
  font-size: 13px;
  font-weight: 700;
}

.cart-badge {
  position: absolute;
  top: -11px;
  right: 7px;
  display: grid;
  min-width: 17px;
  height: 17px;
  place-items: center;
  padding: 0 4px;
  border: 2px solid #fff;
  border-radius: 10px;
  color: #fff;
  background: var(--mall-primary);
  font-size: 10px;
}

.auth-links {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: var(--mall-primary);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.store-navigation {
  border-top: 1px solid #f1f2f4;
}

.navigation-inner {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 38px;
  overflow-x: auto;
  scrollbar-width: none;
}

.navigation-inner::-webkit-scrollbar {
  display: none;
}

.navigation-inner a {
  flex: 0 0 auto;
  color: #47515e;
  font-size: 13px;
  font-weight: 600;
}

.navigation-inner a:hover,
.navigation-inner a.router-link-exact-active {
  color: var(--mall-primary-hover);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

@media (max-width: 1000px) {
  .store-mainbar {
    grid-template-columns: 180px minmax(220px, 1fr) 245px;
    gap: 18px;
  }

  .store-actions {
    gap: 12px;
  }

  .account-action {
    display: none;
  }

  .navigation-inner {
    gap: 26px;
  }
}

@media (max-width: 700px) {
  .store-utility {
    display: none;
  }

  .store-header-inner {
    width: min(100% - 28px, 1440px);
  }

  .store-mainbar {
    min-height: 116px;
    grid-template-columns: 1fr auto;
    gap: 8px 14px;
    padding: 9px 0 10px;
  }

  .brand-mark {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    font-size: 20px;
  }

  .brand-copy strong {
    font-size: 19px;
  }

  .brand-copy small {
    font-size: 10px;
  }

  .store-search {
    height: 40px;
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .store-search button {
    width: 72px;
    flex-basis: 72px;
  }

  .store-actions {
    gap: 12px;
  }

  .store-action {
    min-width: 38px;
    font-size: 10px;
  }

  .store-action:first-child {
    display: none;
  }

  .navigation-inner {
    width: 100%;
    min-height: 39px;
    gap: 25px;
    padding: 0 14px;
  }

  .navigation-inner a {
    font-size: 12px;
  }
}
</style>

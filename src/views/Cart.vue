<script setup>
import { storeToRefs } from 'pinia'
import {
  Button as VanButton,
  Checkbox as VanCheckbox,
  Empty as VanEmpty,
  Icon as VanIcon,
  Image as VanImage,
  Stepper as VanStepper,
  showToast,
} from 'vant'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart.store'
import { useOrdersStore } from '../stores/orders.store'
import { useUserStore } from '../stores/user.store'

const router = useRouter()
const cartStore = useCartStore()
const ordersStore = useOrdersStore()
const userStore = useUserStore()
const { items, allSelected, selectedCount, totalPrice } = storeToRefs(cartStore)

function openUserCenter() {
  if (!userStore.isLoggedIn) showToast('请先登录')
  router.push({ name: 'user' })
}

function itemName(item) {
  return item.product.name || item.product.title || '精选商品'
}

function itemImage(item) {
  const image =
    item.product.image ??
    item.product.cover ??
    item.product.thumbnail ??
    (Array.isArray(item.product.images) ? item.product.images[0] : '')

  if (typeof image === 'string') return image
  if (image && typeof image === 'object') {
    const url = image.url ?? image.src ?? image.image
    return typeof url === 'string' ? url : ''
  }
  return ''
}

function itemPrice(item) {
  const price = Number(
    item.variant?.price ??
      item.variant?.salePrice ??
      item.product.price ??
      item.product.salePrice,
  )
  return Number.isFinite(price) ? price.toFixed(2) : '0.00'
}

function itemStock(item) {
  const stock = Number(
    item.variant?.stock ??
      item.variant?.inventory ??
      item.variant?.stockQuantity ??
      item.product.stock ??
      item.product.inventory ??
      item.product.stockQuantity,
  )
  return Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0
}

function itemSpecs(item) {
  if (!Array.isArray(item.selectedSpecs)) return ''
  return item.selectedSpecs
    .map((spec) => {
      if (typeof spec === 'string' || typeof spec === 'number') return String(spec)
      if (spec && typeof spec === 'object') {
        return String(spec.label ?? spec.name ?? spec.value ?? '')
      }
      return ''
    })
    .filter(Boolean)
    .join(' / ')
}

function updateQuantity(itemId, quantity) {
  try {
    cartStore.updateQuantity(itemId, Number(quantity))
  } catch (error) {
    showToast(error instanceof Error ? error.message : '更新商品数量失败')
  }
}

function toggleItem(itemId) {
  try {
    cartStore.toggleItemSelection(itemId)
  } catch (error) {
    showToast(error instanceof Error ? error.message : '更新商品选择状态失败')
  }
}

function setAllSelected(selected) {
  try {
    cartStore.setAllSelected(Boolean(selected))
  } catch (error) {
    showToast(error instanceof Error ? error.message : '更新全选状态失败')
  }
}

function removeItem(itemId) {
  try {
    cartStore.removeItem(itemId)
    showToast('商品已删除')
  } catch (error) {
    showToast(error instanceof Error ? error.message : '删除商品失败')
  }
}

function checkout() {
  if (!selectedCount.value) {
    showToast('请先选择要结算的商品')
    return
  }

  if (!userStore.isLoggedIn) {
    showToast('请先登录后再结算')
    router.push({ name: 'user', query: { auth: 'login' } })
    return
  }

  try {
    const userId = userStore.user?.id
    if (!userId) {
      showToast('请先登录后再结算')
      router.push({ name: 'user', query: { auth: 'login' } })
      return
    }

    ordersStore.createOrder(
      userId,
      cartStore.selectedItems.map((item) => ({
        productId: String(item.product.id ?? item.product.productId),
        name: itemName(item),
        image: itemImage(item),
        unitPriceCents: Math.round(Number(itemPrice(item)) * 100),
        quantity: item.quantity,
        specifications: itemSpecs(item),
      })),
    )
    cartStore.removeSelectedItems()
    showToast('演示订单已创建，请在个人中心查看')
    router.push({ name: 'user' })
  } catch (error) {
    showToast(error instanceof Error ? error.message : '创建订单失败')
  }
}
</script>

<template>
  <main class="cart-page">
    <header class="cart-header">
      <RouterLink class="back-button" :to="{ name: 'home' }" aria-label="返回首页">‹</RouterLink>
      <h1>购物车</h1>
      <button class="profile-shortcut" type="button" @click="openUserCenter">个人中心</button>
    </header>

    <VanEmpty
      v-if="!items.length"
      class="empty-cart"
      description="购物车还是空的"
    >
      <RouterLink class="shop-link" :to="{ name: 'home' }">去逛逛</RouterLink>
    </VanEmpty>

    <template v-else>
      <section class="cart-items" aria-label="购物车商品">
        <article v-for="item in items" :key="item.id" class="cart-item">
          <VanCheckbox
            :model-value="item.selected"
            class="item-checkbox"
            shape="round"
            aria-label="选择商品"
            @change="toggleItem(item.id)"
          />

          <VanImage
            v-if="itemImage(item)"
            class="item-image"
            :src="itemImage(item)"
            fit="cover"
            :alt="itemName(item)"
          >
            <template #loading>
              <span class="image-placeholder">图片加载中</span>
            </template>
            <template #error>
              <span class="image-placeholder">图片加载失败</span>
            </template>
          </VanImage>
          <div v-else class="item-image image-placeholder">暂无图片</div>

          <div class="item-info">
            <h2>{{ itemName(item) }}</h2>
            <p v-if="itemSpecs(item)" class="item-specs">{{ itemSpecs(item) }}</p>
            <strong class="item-price">¥{{ itemPrice(item) }}</strong>
            <VanStepper
              :model-value="item.quantity"
              :min="1"
              :max="Math.max(itemStock(item), item.quantity)"
              :disabled="itemStock(item) < 1"
              integer
              class="item-stepper"
              aria-label="商品数量"
              @change="updateQuantity(item.id, $event)"
            />
          </div>

          <button
            class="remove-button"
            type="button"
            :aria-label="`删除${itemName(item)}`"
            @click="removeItem(item.id)"
          >
            <VanIcon name="delete-o" />
          </button>
        </article>
      </section>

      <footer class="checkout-bar">
        <VanCheckbox
          :model-value="allSelected"
          class="select-all"
          shape="round"
          @change="setAllSelected"
        >
          全选
        </VanCheckbox>
        <div class="checkout-summary">
          <span class="selected-count">已选 {{ selectedCount }} 件</span>
          <span class="total-price">合计 <strong>¥{{ totalPrice.toFixed(2) }}</strong></span>
        </div>
        <VanButton class="checkout-button" round type="primary" @click="checkout">
          去结算
        </VanButton>
      </footer>
    </template>
  </main>
</template>

<style scoped>
.cart-page {
  width: min(100% - 40px, 1320px);
  min-height: 100vh;
  margin: 20px auto 0;
  padding-bottom: 120px;
  background: transparent;
}

.cart-header {
  display: grid;
  height: 56px;
  grid-template-columns: 58px 1fr 100px;
  align-items: center;
  border-bottom: 1px solid #e8ebef;
  background: transparent;
}

.cart-header h1 {
  margin: 0;
  color: #292a31;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.back-button {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  color: #555761;
  font-size: 32px;
  line-height: 1;
  text-decoration: none;
}

.profile-shortcut {
  height: 100%;
  border: 0;
  color: var(--mall-primary);
  background: transparent;
  font-size: 12px;
  text-align: center;
}

.empty-cart {
  padding-top: 20vh;
}

.shop-link {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  justify-content: center;
  padding: 0 20px;
  border: 1px solid var(--mall-primary);
  border-radius: 20px;
  color: var(--mall-primary);
  font-size: 13px;
  text-decoration: none;
}

.cart-items {
  padding: 16px 0;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 12px;
  padding: 18px;
  border: 1px solid #edf0f3;
  border-radius: var(--mall-radius);
  background: #fff;
  box-shadow: var(--mall-shadow-card);
}

.item-checkbox {
  flex: 0 0 auto;
}

.item-image {
  width: 104px;
  height: 104px;
  flex: 0 0 104px;
  overflow: hidden;
  border-radius: 8px;
  background: #f5f6f8;
}

.image-placeholder {
  display: grid;
  place-items: center;
  color: #a4a5ad;
  font-size: 11px;
}

.item-info {
  min-width: 0;
  flex: 1;
  align-self: stretch;
}

.item-info h2 {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: #292a31;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.item-specs {
  overflow: hidden;
  margin: 5px 0 0;
  color: #999aa2;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-price {
  display: block;
  margin-top: 7px;
  color: var(--mall-primary);
  font-size: 15px;
  font-weight: 600;
}

.item-stepper {
  margin-top: 8px;
}

.remove-button {
  display: grid;
  width: 26px;
  height: 32px;
  flex: 0 0 26px;
  place-items: center;
  border: 0;
  color: #a4a5ad;
  background: transparent;
  font-size: 18px;
}

.checkout-bar {
  position: fixed;
  z-index: 4;
  bottom: 16px;
  left: 50%;
  display: flex;
  width: min(100% - 40px, 1320px);
  min-height: 72px;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  padding: 12px 22px;
  border: 1px solid #eceff2;
  border-radius: var(--mall-radius);
  background: #fff;
  box-shadow: 0 5px 24px rgb(25 26 31 / 10%);
  transform: translateX(-50%);
}

.select-all {
  flex: 0 0 auto;
  color: #555761;
  font-size: 13px;
}

.checkout-summary {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.selected-count {
  color: #92939b;
  font-size: 11px;
}

.total-price {
  color: #555761;
  font-size: 12px;
  white-space: nowrap;
}

.total-price strong {
  color: var(--mall-primary);
  font-size: 17px;
}

.checkout-button {
  min-width: 128px;
  height: 46px;
  border: 0;
  background: var(--mall-primary);
  font-size: 14px;
}

@media (max-width: 760px) {
  .cart-page {
    width: 100%;
    margin: 0;
    padding-bottom: calc(92px + env(safe-area-inset-bottom));
    background: #f5f6f8;
  }

  .cart-header {
    position: static;
    height: 48px;
    grid-template-columns: 58px 1fr 76px;
    border-bottom: 0;
    background: #fff;
  }

  .cart-items {
    padding: 12px;
  }

  .cart-item {
    gap: 10px;
    margin-bottom: 10px;
    padding: 14px 10px;
    border: 0;
    border-radius: 12px;
  }

  .item-image {
    width: 82px;
    height: 82px;
    flex-basis: 82px;
  }

  .checkout-bar {
    bottom: 0;
    width: min(100%, 560px);
    min-height: 62px;
    padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
    border: 0;
    border-radius: 0;
    box-shadow: 0 -3px 14px rgb(25 26 31 / 6%);
  }

  .checkout-button {
    min-width: 90px;
    height: 40px;
  }
}

@media (max-width: 360px) {
  .cart-item {
    gap: 7px;
    padding: 12px 8px;
  }

  .item-image {
    width: 68px;
    height: 68px;
    flex-basis: 68px;
  }

  .checkout-bar {
    gap: 8px;
    padding-right: 10px;
    padding-left: 10px;
  }

  .checkout-button {
    min-width: 78px;
  }
}
</style>
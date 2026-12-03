<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Empty as VanEmpty,
  Image as VanImage,
  Stepper as VanStepper,
  Swipe as VanSwipe,
  SwipeItem as VanSwipeItem,
  showToast,
} from 'vant'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart.store'
import { useProductsStore } from '../stores/products.store'
import { useUserStore } from '../stores/user.store'

const route = useRoute()
const router = useRouter()
const productsStore = useProductsStore()
const cartStore = useCartStore()
const userStore = useUserStore()
const { products, loading, error } = storeToRefs(productsStore)
const selectedSpecs = ref([])
const quantity = ref(1)
const hasRequested = ref(false)

const routeProductId = computed(() => String(route.params.id ?? ''))
const product = computed(() =>
  products.value.find((item) => String(item.id ?? item.productId ?? '') === routeProductId.value),
)

function normalizeOptions(values) {
  if (!Array.isArray(values)) return []

  return values.map((option) => {
    if (option && typeof option === 'object') {
      const value = option.value ?? option.id ?? option.name ?? option.label ?? option.title
      return {
        value: String(value ?? ''),
        label: String(option.name ?? option.label ?? option.title ?? value ?? ''),
      }
    }

    return { value: String(option), label: String(option) }
  }).filter((option) => option.value)
}

const specGroups = computed(() => {
  const rawSpecs = product.value?.specifications ?? product.value?.specs
  if (!Array.isArray(rawSpecs)) return []

  return rawSpecs
    .map((spec, index) => ({
      name: String(spec.name ?? spec.label ?? spec.title ?? `规格${index + 1}`),
      options: normalizeOptions(spec.values ?? spec.options ?? spec.items),
    }))
    .filter((spec) => spec.options.length)
})

const variants = computed(() => {
  const productVariants = product.value?.skus ?? product.value?.variants ?? product.value?.skuList
  return Array.isArray(productVariants) ? productVariants : []
})

function stockOf(item, fallback = null) {
  const stock = Number(
    item?.stock ??
      item?.inventory ??
      item?.stockQuantity ??
      fallback?.stock ??
      fallback?.inventory ??
      fallback?.stockQuantity,
  )
  return Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0
}

function variantSpecValue(variant, index) {
  const spec = specGroups.value[index]
  const values = variant.specValues ?? variant.specs ?? variant.attributes ?? variant.options

  if (Array.isArray(values)) {
    const value = values[index]
    if (value && typeof value === 'object') {
      return value.value ?? value.id ?? value.name ?? value.label ?? value.title
    }
    return value
  }

  if (values && typeof values === 'object') {
    return (
      values[spec.name] ??
      values[`spec${index + 1}`] ??
      values[`spec_${index + 1}`]
    )
  }

  return variant[`spec${index + 1}`] ?? variant[`spec_${index + 1}`]
}

const specsComplete = computed(
  () => specGroups.value.every((_, index) => Boolean(selectedSpecs.value[index])),
)

const selectedVariant = computed(() => {
  if (!variants.value.length) return null
  if (!specGroups.value.length) return variants.value.length === 1 ? variants.value[0] : null
  if (!specsComplete.value) return null

  return (
    variants.value.find((variant) =>
      specGroups.value.every(
        (_, index) => String(variantSpecValue(variant, index) ?? '') === selectedSpecs.value[index],
      ),
    ) ?? null
  )
})

const matchingVariants = computed(() =>
  variants.value.filter((variant) =>
    specGroups.value.every(
      (_, index) =>
        !selectedSpecs.value[index] ||
        String(variantSpecValue(variant, index) ?? '') === selectedSpecs.value[index],
    ),
  ),
)

const currentStock = computed(() => {
  if (!product.value) return 0
  if (!variants.value.length) return stockOf(product.value)
  if (specsComplete.value) {
    return selectedVariant.value ? stockOf(selectedVariant.value, product.value) : 0
  }

  return matchingVariants.value.reduce(
    (total, variant) => total + stockOf(variant, product.value),
    0,
  )
})

const canAddToCart = computed(() => specsComplete.value && currentStock.value > 0)

function isOptionAvailable(groupIndex, optionValue, selection = selectedSpecs.value) {
  if (!variants.value.length) return stockOf(product.value) > 0

  return variants.value.some((variant) => {
    if (stockOf(variant, product.value) < 1) return false
    if (String(variantSpecValue(variant, groupIndex) ?? '') !== optionValue) return false

    return selection
      .slice(0, groupIndex)
      .every(
        (selected, index) =>
          !selected || String(variantSpecValue(variant, index) ?? '') === selected,
      )
  })
}

function chooseSpec(groupIndex, optionValue) {
  if (!isOptionAvailable(groupIndex, optionValue)) return

  const nextSelection = [...selectedSpecs.value]
  nextSelection[groupIndex] = optionValue

  nextSelection.forEach((value, index) => {
    if (
      index !== groupIndex &&
      value &&
      !isOptionAvailable(index, value, nextSelection)
    ) {
      nextSelection[index] = ''
    }
  })

  selectedSpecs.value = nextSelection
}

function selectedSpecLabel(groupIndex) {
  const selected = selectedSpecs.value[groupIndex]
  return specGroups.value[groupIndex]?.options.find((option) => option.value === selected)?.label ?? selected
}

const images = computed(() => {
  if (!product.value) return []

  const rawImages = product.value.images ?? product.value.imageList
  if (Array.isArray(rawImages)) {
    return rawImages
      .map((image) =>
        typeof image === 'string' ? image : image?.url ?? image?.src ?? image?.image,
      )
      .filter(Boolean)
  }

  const image = product.value.image ?? product.value.cover ?? product.value.thumbnail
  const imageUrl =
    typeof image === 'string' ? image : image?.url ?? image?.src ?? image?.image
  return imageUrl ? [imageUrl] : []
})

const displayPrice = computed(() => {
  if (selectedVariant.value) {
    return `¥${formatPrice(
      selectedVariant.value.price ??
        selectedVariant.value.salePrice ??
        product.value.price ??
        product.value.salePrice,
    )}`
  }

  const priceVariants = variants.value.length
    ? matchingVariants.value
    : []
  const availablePriceVariants = priceVariants.some(
    (variant) => stockOf(variant, product.value) > 0,
  )
    ? priceVariants.filter((variant) => stockOf(variant, product.value) > 0)
    : priceVariants
  const prices = availablePriceVariants
    .map((variant) =>
      Number(
        variant.price ??
          variant.salePrice ??
          product.value.price ??
          product.value.salePrice,
      ),
    )
    .filter((price) => Number.isFinite(price) && price >= 0)

  if (prices.length) {
    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)
    return minPrice === maxPrice
      ? `¥${minPrice.toFixed(2)}`
      : `¥${minPrice.toFixed(2)} - ¥${maxPrice.toFixed(2)}`
  }
  return `¥${formatPrice(product.value?.price ?? product.value?.salePrice)}`
})

const cartItemCount = computed(() => cartStore.itemCount)
const isFavorite = computed(() => userStore.favoriteProductIds.includes(routeProductId.value))
const loadError = computed(() => hasRequested.value && error.value && !product.value)
const isLoading = computed(
  () => !hasRequested.value || (loading.value && !products.value.length),
)

function formatPrice(value) {
  const price = Number(value)
  return Number.isFinite(price) ? price.toFixed(2) : '—'
}

function addToCart() {
  if (!specsComplete.value) {
    showToast('请先选择商品规格')
    return
  }

  if (!canAddToCart.value) {
    showToast('该规格暂时缺货')
    return
  }

  try {
    cartStore.addItem({
      product: product.value,
      variant: selectedVariant.value,
      quantity: quantity.value,
      selectedSpecs: selectedSpecs.value,
    })
    showToast('已加入购物车')
  } catch (addError) {
    showToast(addError instanceof Error ? addError.message : '加入购物车失败')
  }
}

function toggleFavorite() {
  if (!userStore.isLoggedIn) {
    router.push({ name: 'user', query: { auth: 'login' } })
    return
  }

  try {
    userStore.toggleFavorite(routeProductId.value)
    showToast(isFavorite.value ? '已加入收藏' : '已取消收藏')
  } catch (favoriteError) {
    showToast(favoriteError instanceof Error ? favoriteError.message : '收藏操作失败')
  }
}

watch(currentStock, (stock) => {
  quantity.value = stock > 0 ? Math.min(quantity.value, stock) : 1
})

watch(
  () => routeProductId.value,
  () => {
    selectedSpecs.value = []
    quantity.value = 1
  },
)

async function loadProduct() {
  hasRequested.value = true
  if (!products.value.length && !productsStore.loading) {
    await productsStore.fetchProducts()
  }
}

onMounted(loadProduct)
</script>

<template>
  <main class="detail-page">
    <header class="detail-header">
      <RouterLink class="header-button" :to="{ name: 'category' }" aria-label="返回商品分类">
        ‹
      </RouterLink>
      <h1>商品详情</h1>
      <RouterLink class="header-button cart-shortcut" :to="{ name: 'cart' }">
        购物车<span v-if="cartItemCount" class="cart-count">{{ cartItemCount }}</span>
      </RouterLink>
    </header>

    <div v-if="isLoading" class="page-state">商品信息加载中…</div>
    <div v-else-if="loadError" class="page-state error-state" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="loadProduct">重试</button>
    </div>
    <VanEmpty v-else-if="!product" description="没有找到该商品" />

    <template v-else>
      <div class="detail-layout">
        <section class="gallery-section" aria-label="商品图片">
          <VanSwipe class="product-gallery" :autoplay="0" indicator-color="var(--mall-primary)">
            <VanSwipeItem v-for="(image, index) in images" :key="`${image}-${index}`">
              <VanImage class="gallery-image" :src="image" fit="contain" :alt="product.name || '商品图片'">
                <template #loading>
                  <div class="gallery-placeholder">图片加载中</div>
                </template>
                <template #error>
                  <div class="gallery-placeholder">图片暂不可用</div>
                </template>
              </VanImage>
            </VanSwipeItem>
            <VanSwipeItem v-if="!images.length">
              <div class="gallery-placeholder">暂无商品图片</div>
            </VanSwipeItem>
          </VanSwipe>
        </section>

        <div class="detail-info">
          <section class="product-summary">
            <div class="price-line">
              <strong>{{ displayPrice }}</strong>
              <button
                type="button"
                class="favorite-toggle"
                :aria-pressed="isFavorite"
                @click="toggleFavorite"
              >
                {{ isFavorite ? '♥ 已收藏' : '♡ 收藏商品' }}
              </button>
            </div>
            <div class="stock-line">
              <span v-if="specsComplete && currentStock > 0">库存 {{ currentStock }} 件</span>
              <span v-else-if="!specsComplete && currentStock > 0">
                可选规格合计库存 {{ currentStock }} 件
              </span>
              <span v-else-if="specsComplete">暂时缺货</span>
              <span v-else-if="specGroups.length">请选择规格</span>
              <span v-else>现货速发</span>
            </div>
            <h2>{{ product.name || product.title || '精选商品' }}</h2>
            <p v-if="product.subtitle || product.description" class="product-description">
              {{ product.subtitle || product.description }}
            </p>
            <div class="service-points">
              <span>✓ 正品精选</span>
              <span>✓ 7 天无忧退换（演示）</span>
              <span>✓ 安心购物</span>
            </div>
          </section>

          <section v-if="specGroups.length" class="spec-section" aria-label="选择商品规格">
            <div v-for="(spec, groupIndex) in specGroups" :key="spec.name" class="spec-group">
              <h3>
                {{ spec.name }}
                <span v-if="selectedSpecs[groupIndex]">：{{ selectedSpecLabel(groupIndex) }}</span>
              </h3>
              <div class="spec-options">
                <button
                  v-for="option in spec.options"
                  :key="option.value"
                  type="button"
                  class="spec-option"
                  :class="{
                    selected: selectedSpecs[groupIndex] === option.value,
                    unavailable: !isOptionAvailable(groupIndex, option.value),
                  }"
                  :disabled="!isOptionAvailable(groupIndex, option.value)"
                  :aria-pressed="selectedSpecs[groupIndex] === option.value"
                  @click="chooseSpec(groupIndex, option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
          </section>

          <section class="quantity-section">
            <div>
              <h3>购买数量</h3>
              <p>
                {{
                  currentStock > 0
                    ? specsComplete
                      ? `最多可购买 ${currentStock} 件`
                      : `当前组合的规格合计库存 ${currentStock} 件`
                    : '选择有库存的规格后即可购买'
                }}
              </p>
            </div>
            <VanStepper
              v-model="quantity"
              integer
              min="1"
              :max="Math.max(currentStock, 1)"
              :disabled="currentStock < 1"
            />
          </section>
        </div>
      </div>

      <section v-if="product.description" class="description-section">
        <h3>商品详情</h3>
        <p>{{ product.description }}</p>
      </section>
    </template>

    <footer v-if="product" class="detail-actions">
      <RouterLink class="action-cart" :to="{ name: 'cart' }" aria-label="前往购物车">
        <span aria-hidden="true">🛒</span>
        <small>购物车</small>
      </RouterLink>
      <button
        class="add-cart-button"
        type="button"
        :disabled="specsComplete && currentStock < 1"
        @click="addToCart"
      >
        {{ !specsComplete ? '请选择规格' : currentStock < 1 ? '暂时缺货' : '加入购物车' }}
      </button>
    </footer>
  </main>
</template>

<style scoped>
.detail-page {
  min-height: 100vh;
  padding-bottom: calc(78px + env(safe-area-inset-bottom));
  background: #f5f6f8;
}

.detail-header {
  position: static;
  display: grid;
  height: 48px;
  grid-template-columns: 58px 1fr 76px;
  align-items: center;
  background: #fff;
}

.detail-header h1 {
  margin: 0;
  color: #292a31;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.header-button {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  border: 0;
  color: #555761;
  background: transparent;
  font: inherit;
}

button.header-button {
  font-size: 32px;
  line-height: 1;
}

.cart-shortcut {
  position: relative;
  font-size: 12px;
}

.cart-count {
  position: absolute;
  top: 4px;
  right: 3px;
  display: grid;
  min-width: 16px;
  height: 16px;
  place-items: center;
  padding: 0 4px;
  border-radius: 9px;
  color: #fff;
  background: var(--mall-primary);
  font-size: 10px;
}

.gallery-section {
  background: #fff;
}

.product-gallery {
  height: min(100vw, 430px);
  max-height: 430px;
}

.gallery-image {
  display: block;
  width: 100%;
  height: 100%;
}

.gallery-placeholder {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  color: #a3a5ac;
  background: linear-gradient(145deg, #f8f2ef, #eeeff4);
  font-size: 14px;
}

.product-summary,
.spec-section,
.quantity-section,
.description-section {
  margin-top: 10px;
  padding: 16px;
  background: #fff;
}

.price-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.stock-line {
  margin-top: 5px;
  color: #858e99;
  font-size: 13px;
}

.favorite-toggle {
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid #f1c8b9;
  border-radius: 18px;
  color: var(--mall-primary);
  background: #fff8f4;
  font-size: 12px;
}

.service-points {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #f0f1f3;
  color: #66717e;
  font-size: 12px;
}

.price-line strong {
  color: var(--mall-primary);
  font-size: 23px;
  font-weight: 700;
}

.price-line span {
  color: #999ba3;
  font-size: 12px;
}

.product-summary h2 {
  margin: 9px 0 0;
  color: #2e2f36;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.5;
}

.product-description,
.description-section p {
  margin: 7px 0 0;
  color: #8d8f97;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
}

.spec-group + .spec-group {
  margin-top: 20px;
}

.spec-group h3,
.quantity-section h3,
.description-section h3 {
  margin: 0;
  color: #36373e;
  font-size: 14px;
  font-weight: 600;
}

.spec-group h3 span {
  color: var(--mall-primary);
  font-weight: 400;
}

.spec-options {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 12px;
}

.spec-option {
  min-width: 64px;
  padding: 8px 13px;
  border: 1px solid #e8e9ec;
  border-radius: 18px;
  color: #555761;
  background: #fff;
  font: inherit;
  font-size: 12px;
}

.spec-option.selected {
  border-color: var(--mall-primary);
  color: var(--mall-primary);
  background: var(--mall-primary-soft);
}

.spec-option.unavailable {
  border-color: #f0f0f1;
  color: #c4c5ca;
  background: #f7f7f8;
  text-decoration: line-through;
}

.quantity-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.quantity-section p {
  margin: 5px 0 0;
  color: #999ba3;
  font-size: 11px;
}

.description-section {
  margin-bottom: 12px;
}

.page-state {
  padding: 54px 20px;
  color: #777983;
  font-size: 14px;
  text-align: center;
}

.error-state p {
  margin: 0;
}

.error-state button {
  margin-top: 14px;
  padding: 7px 20px;
  border: 0;
  border-radius: 20px;
  color: #fff;
  background: var(--mall-primary);
}

.detail-actions {
  position: fixed;
  z-index: 5;
  bottom: 0;
  left: 50%;
  display: flex;
  width: min(100%, 560px);
  min-height: 62px;
  align-items: center;
  gap: 14px;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  background: #fff;
  box-shadow: 0 -3px 14px rgb(34 35 40 / 7%);
}

.action-cart {
  display: flex;
  min-width: 48px;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #666871;
}

.action-cart span {
  font-size: 19px;
}

.action-cart small {
  font-size: 10px;
}

.add-cart-button {
  min-height: 42px;
  flex: 1;
  border: 0;
  border-radius: 23px;
  color: #fff;
  background: linear-gradient(100deg, #f2a04b, #e8664e);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
}

.add-cart-button:disabled {
  background: #c9cacf;
}

.detail-page {
  width: min(100% - 40px, 1320px);
  margin: 22px auto 0;
  padding-bottom: 20px;
  background: transparent;
}

.detail-header {
  position: static;
  height: 42px;
  grid-template-columns: 58px 1fr 100px;
  border-bottom: 1px solid #e7e9ed;
  background: transparent;
}

.detail-header h1 {
  font-size: 18px;
  text-align: left;
}

.header-button {
  justify-content: flex-start;
}

.cart-shortcut {
  justify-content: flex-end;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 24px;
  margin-top: 18px;
}

.gallery-section,
.product-summary,
.spec-section,
.quantity-section,
.description-section {
  border: 1px solid #eef0f3;
  border-radius: var(--mall-radius);
  background: #fff;
  box-shadow: var(--mall-shadow-card);
}

.gallery-section {
  display: flex;
  min-height: 540px;
  align-items: center;
  justify-content: center;
  padding: 22px;
}

.product-gallery {
  width: 100%;
  height: min(48vw, 500px);
  max-height: 500px;
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.product-summary,
.spec-section,
.quantity-section {
  margin-top: 0;
  padding: 22px;
}

.product-summary h2 {
  margin-top: 16px;
  font-size: 24px;
}

.product-description,
.description-section p {
  font-size: 14px;
}

.price-line strong {
  font-size: 30px;
}

.description-section {
  margin-top: 18px;
  padding: 22px;
}

.detail-actions {
  right: max(20px, calc((100% - 1320px) / 2));
  bottom: 18px;
  left: auto;
  width: min(420px, 36vw);
  padding: 10px 14px;
  border-radius: 32px;
  transform: none;
}

@media (max-width: 760px) {
  .detail-page {
    width: 100%;
    margin: 0;
    padding-bottom: calc(78px + env(safe-area-inset-bottom));
  }

  .detail-header {
    position: sticky;
    z-index: 3;
    top: 0;
    height: 48px;
    grid-template-columns: 58px 1fr 76px;
    border-bottom: 0;
    background: #fff;
  }

  .detail-header h1 {
    font-size: 16px;
    text-align: center;
  }

  .header-button {
    justify-content: center;
  }

  .cart-shortcut {
    justify-content: center;
  }

  .detail-layout {
    display: block;
    margin-top: 0;
  }

  .gallery-section {
    display: block;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
  }

  .product-gallery {
    height: min(100vw, 430px);
  }

  .product-summary,
  .spec-section,
  .quantity-section,
  .description-section {
    margin-top: 10px;
    padding: 16px;
    border: 0;
    border-radius: 0;
  }

  .product-summary h2 {
    margin-top: 9px;
    font-size: 17px;
  }

  .price-line strong {
    font-size: 23px;
  }

  .detail-actions {
    right: auto;
    bottom: 0;
    left: 50%;
    width: min(100%, 560px);
    padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
    border-radius: 0;
    transform: translateX(-50%);
  }
}
</style>
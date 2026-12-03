<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Empty as VanEmpty, Image as VanImage, List as VanList, Search as VanSearch } from 'vant'
import { useRoute, useRouter } from 'vue-router'
import { useProductsStore } from '../stores/products.store'

const PAGE_SIZE = 8
const ALL_CATEGORIES = '全部商品'
const route = useRoute()
const router = useRouter()
const productsStore = useProductsStore()
const { products, loading, error } = storeToRefs(productsStore)

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const selectedCategory = ref(
  typeof route.query.category === 'string' ? route.query.category : ALL_CATEGORIES,
)
const sortBy = ref(
  route.query.sort === 'new'
    ? 'newest'
    : route.query.sort === 'sales'
      ? 'sales'
      : 'recommended',
)
const page = ref(0)
const loadingMore = ref(false)
const listKey = ref(0)

const sortOptions = [
  { label: '推荐', value: 'recommended' },
  { label: '新品', value: 'newest' },
  { label: '销量', value: 'sales' },
  { label: '价格低到高', value: 'price-asc' },
  { label: '价格高到低', value: 'price-desc' },
]

function categoryName(product) {
  const category = product.categoryName ?? product.category
  if (typeof category === 'string') return category.trim()
  if (category && typeof category === 'object') {
    return String(category.name ?? category.title ?? '').trim()
  }
  return ''
}

function productId(product) {
  return product.id ?? product.productId
}

function productName(product) {
  return product.name || product.title || '精选商品'
}

function productImage(product) {
  return product.image || product.cover || product.thumbnail || ''
}

function priceOf(product) {
  const price = Number(product.price ?? product.salePrice)
  return Number.isFinite(price) ? price : Number.POSITIVE_INFINITY
}

function resetList() {
  page.value = 0
  loadingMore.value = false
  listKey.value += 1
}

function clearSearch() {
  searchQuery.value = ''
}

const categories = computed(() => {
  const names = new Set(products.value.map(categoryName).filter(Boolean))
  return [ALL_CATEGORIES, ...names]
})

const filteredProducts = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()
  const result = products.value.filter((product) => {
    const matchesCategory =
      selectedCategory.value === ALL_CATEGORIES ||
      categoryName(product) === selectedCategory.value
    const searchableName = String(product.name ?? product.title ?? '')
      .trim()
      .toLocaleLowerCase()

    return matchesCategory && (!query || searchableName.includes(query))
  })

  return result.sort((left, right) => {
    if (sortBy.value === 'price-asc') return priceOf(left) - priceOf(right)
    if (sortBy.value === 'price-desc') return priceOf(right) - priceOf(left)
    if (sortBy.value === 'sales') {
      return Number(right.sales ?? right.salesCount ?? 0) - Number(left.sales ?? left.salesCount ?? 0)
    }
    if (sortBy.value === 'newest') {
      const leftDate = Date.parse(left.createdAt ?? left.created_at ?? '') || 0
      const rightDate = Date.parse(right.createdAt ?? right.created_at ?? '') || 0
      if (leftDate || rightDate) return rightDate - leftDate
      return String(productId(right) ?? '').localeCompare(String(productId(left) ?? ''), undefined, {
        numeric: true,
      })
    }
    return 0
  })
})

const displayedProducts = computed(() =>
  filteredProducts.value.slice(0, page.value * PAGE_SIZE),
)
const finished = computed(() => displayedProducts.value.length >= filteredProducts.value.length)

async function loadMore() {
  if (finished.value) {
    loadingMore.value = false
    return
  }

  loadingMore.value = true
  await nextTick()
  page.value += 1
  loadingMore.value = false
}

function selectCategory(category) {
  if (selectedCategory.value === category) return
  selectedCategory.value = category
  window.scrollTo({ top: 0 })
}

function selectSort(option) {
  if (sortBy.value === option) return
  sortBy.value = option
  window.scrollTo({ top: 0 })
}

function openProduct(product) {
  const id = productId(product)
  if (id === undefined || id === null || id === '') return

  router.push({ name: 'product-detail', params: { id } })
}

function formatPrice(product) {
  const price = product.price ?? product.salePrice
  const number = Number(price)
  return Number.isFinite(number) ? number.toFixed(2) : '—'
}

watch([selectedCategory, sortBy, searchQuery], resetList)
watch(
  () => route.query.category,
  (category) => {
    if (typeof category === 'string' && categories.value.includes(category)) {
      selectedCategory.value = category
    } else {
      selectedCategory.value = ALL_CATEGORIES
    }
  },
)
watch(
  () => route.query.q,
  (query) => {
    searchQuery.value = typeof query === 'string' ? query : ''
  },
)
watch(
  () => route.query.sort,
  (sort) => {
    sortBy.value = sort === 'new' ? 'newest' : sort === 'sales' ? 'sales' : 'recommended'
  },
)
watch(categories, (items) => {
  if (!items.includes(selectedCategory.value)) {
    selectedCategory.value = ALL_CATEGORIES
  }
})

onMounted(() => {
  if (!products.value.length && !productsStore.loading) {
    productsStore.fetchProducts()
  }
})
</script>

<template>
  <main class="category-page">
    <header class="category-header">
      <h1>商品分类</h1>
      <RouterLink class="cart-link" :to="{ name: 'cart' }">购物车</RouterLink>
    </header>

    <VanSearch
      v-model="searchQuery"
      class="category-search"
      shape="round"
      :clearable="false"
      placeholder="搜索商品名称"
      aria-label="搜索商品名称"
    >
      <template #right-icon>
        <button
          v-if="searchQuery"
          class="clear-search-button"
          type="button"
          aria-label="清空搜索"
          @click.stop="clearSearch"
        >
          清空
        </button>
      </template>
    </VanSearch>

    <div class="category-layout">
      <aside class="category-sidebar" aria-label="商品分类">
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          class="category-choice"
          :class="{ active: selectedCategory === category }"
          :aria-pressed="selectedCategory === category"
          @click="selectCategory(category)"
        >
          {{ category }}
        </button>
      </aside>

      <section class="category-results" aria-label="商品列表">
        <div class="sort-bar" aria-label="排序方式">
          <button
            v-for="option in sortOptions"
            :key="option.value"
            type="button"
            :class="{ active: sortBy === option.value }"
            @click="selectSort(option.value)"
          >
            {{ option.label }}
          </button>
        </div>

        <div
          v-if="loading && !products.length"
          class="product-list skeleton-grid"
          aria-label="商品加载中"
          aria-busy="true"
        >
          <div v-for="item in 8" :key="item" class="product-skeleton">
            <div class="skeleton-image"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>
        </div>
        <div v-else-if="error && !products.length" class="error-state" role="alert">
          <p>{{ error }}</p>
          <button type="button" @click="productsStore.fetchProducts()">重试</button>
        </div>
        <VanEmpty
          v-else-if="!filteredProducts.length"
          :description="searchQuery.trim() ? '没有找到相关商品' : '该分类下暂无商品'"
        />
        <VanList
          v-else
          :key="listKey"
          v-model:loading="loadingMore"
          :finished="finished"
          finished-text="没有更多商品了"
          @load="loadMore"
        >
          <div class="product-list">
            <article
              v-for="(product, index) in displayedProducts"
              :key="productId(product) ?? `${productName(product)}-${index}`"
              class="product-card"
              :class="{ clickable: productId(product) !== undefined && productId(product) !== null }"
              :tabindex="productId(product) !== undefined && productId(product) !== null ? 0 : undefined"
              :role="productId(product) !== undefined && productId(product) !== null ? 'link' : undefined"
              @click="openProduct(product)"
              @keydown.enter="openProduct(product)"
            >
              <div class="product-image-wrap">
                <VanImage
                  v-if="productImage(product)"
                  class="product-image"
                  :src="productImage(product)"
                  fit="cover"
                  :alt="productName(product)"
                >
                  <template #loading>
                    <div class="image-placeholder">图片加载中</div>
                  </template>
                  <template #error>
                    <div class="image-placeholder">图片暂不可用</div>
                  </template>
                </VanImage>
                <div v-else class="image-placeholder" aria-hidden="true">精选好物</div>
              </div>
              <div class="product-info">
                <h2>{{ productName(product) }}</h2>
                <p v-if="categoryName(product)" class="product-category">{{ categoryName(product) }}</p>
                <div class="product-price">
                  <span>¥{{ formatPrice(product) }}</span>
                  <small v-if="product.sales ?? product.salesCount">
                    已售 {{ product.sales ?? product.salesCount }}
                  </small>
                </div>
              </div>
            </article>
          </div>
        </VanList>
      </section>
    </div>
  </main>
</template>

<style scoped>
.category-page {
  min-height: 100vh;
  background: #f5f6f8;
}

.category-header {
  position: sticky;
  z-index: 2;
  top: 0;
  display: grid;
  height: 52px;
  grid-template-columns: 56px 1fr 64px;
  align-items: center;
  background: #fff;
}

.category-header h1 {
  margin: 0;
  color: #292a31;
  font-size: 17px;
  font-weight: 600;
  text-align: center;
}

.back-button,
.cart-link {
  display: grid;
  height: 100%;
  place-items: center;
  border: 0;
  color: #555761;
  background: transparent;
  font: inherit;
}

.back-button {
  font-size: 32px;
  line-height: 1;
}

.cart-link {
  font-size: 12px;
}

.category-search {
  padding: 5px 12px 10px;
  background: #fff;
}

.category-search :deep(.van-search__content) {
  background: #f4f5f7;
}

.category-search :deep(.van-field__right-icon) {
  display: flex;
  align-items: center;
}

.clear-search-button {
  padding: 3px 4px;
  border: 0;
  color: var(--mall-primary);
  background: transparent;
  font-size: 12px;
  white-space: nowrap;
}

.category-layout {
  display: flex;
  min-height: calc(100vh - 112px);
}

.category-sidebar {
  position: sticky;
  top: 52px;
  display: flex;
  width: 88px;
  height: calc(100vh - 52px);
  flex: 0 0 88px;
  flex-direction: column;
  overflow-y: auto;
  background: #f0f1f3;
}

.category-choice {
  position: relative;
  min-height: 52px;
  padding: 8px 5px;
  border: 0;
  color: #777983;
  background: transparent;
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.category-choice.active {
  color: var(--mall-primary);
  background: #fff;
  font-weight: 600;
}

.category-choice.active::before {
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--mall-primary);
  content: '';
}

.category-results {
  min-width: 0;
  flex: 1;
  padding: 0 10px 24px;
  background: #fff;
}

.sort-bar {
  display: flex;
  gap: 12px;
  min-height: 44px;
  align-items: center;
  overflow-x: auto;
  border-bottom: 1px solid #f1f1f2;
  scrollbar-width: none;
}

.sort-bar::-webkit-scrollbar {
  display: none;
}

.sort-bar button {
  flex: 0 0 auto;
  padding: 5px 0;
  border: 0;
  color: #777983;
  background: transparent;
  font: inherit;
  font-size: 11px;
  white-space: nowrap;
}

.sort-bar button.active {
  color: var(--mall-primary);
  font-weight: 600;
}

.product-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  padding-top: 10px;
}

.product-card {
  min-width: 0;
  overflow: hidden;
  border-radius: var(--mall-radius);
  background: var(--mall-surface);
  outline-color: var(--mall-primary);
}

.product-card.clickable {
  cursor: pointer;
}

.product-image-wrap {
  aspect-ratio: 1 / 0.9;
  overflow: hidden;
  border-radius: var(--mall-radius) var(--mall-radius) 0 0;
  background: #f0f1f3;
}

.product-image {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.image-placeholder {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  color: #b0b2b9;
  background: linear-gradient(145deg, #f8f2ef, #eeeff4);
  font-size: 11px;
}

.product-info {
  padding: 8px;
}

.product-info h2 {
  display: -webkit-box;
  overflow: hidden;
  min-height: 34px;
  margin: 0;
  color: #393a42;
  font-size: 12px;
  font-weight: 500;
  line-height: 17px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.product-category {
  overflow: hidden;
  margin: 3px 0;
  color: #999ba3;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-price {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 3px;
  margin-top: 7px;
  color: var(--mall-primary);
  font-size: 14px;
  font-weight: 700;
}

.product-price small {
  overflow: hidden;
  color: #a0a2a9;
  font-size: 9px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading-state,
.error-state {
  padding: 32px 8px;
  color: #777983;
  font-size: 13px;
  text-align: center;
}

.error-state button {
  margin-top: 12px;
  padding: 6px 18px;
  border: 0;
  border-radius: 18px;
  color: #fff;
  background: var(--mall-primary);
}

.product-skeleton {
  overflow: hidden;
  padding-bottom: 14px;
  border-radius: var(--mall-radius);
  background: var(--mall-surface);
  box-shadow: var(--mall-shadow-card);
}

.skeleton-image {
  aspect-ratio: 1 / 0.9;
}

@media (max-width: 360px) {
  .category-sidebar {
    width: 76px;
    flex-basis: 76px;
  }

  .sort-bar {
    gap: 9px;
  }

  .sort-bar button {
    font-size: 10px;
  }
}

.category-page {
  width: min(100% - 40px, 1440px);
  min-height: calc(100vh - 180px);
  margin: 24px auto 0;
  background: transparent;
}

.category-header {
  position: static;
  display: flex;
  height: auto;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  background: transparent;
}

.category-header h1 {
  color: #242d39;
  font-size: 25px;
  text-align: left;
}

.cart-link {
  min-height: 36px;
  padding: 0 15px;
  border: 1px solid #e6e9ed;
  border-radius: 20px;
  background: #fff;
  font-size: 13px;
}

.category-search {
  max-width: 560px;
  padding: 0 0 16px;
  background: transparent;
}

.category-search :deep(.van-search__content) {
  background: #fff;
}

.category-layout {
  min-height: 65vh;
  gap: 16px;
}

.category-sidebar {
  position: sticky;
  top: 185px;
  width: 218px;
  height: calc(100vh - 205px);
  flex-basis: 218px;
  border-radius: var(--mall-radius);
  background: #fff;
}

.category-choice {
  min-height: 44px;
  padding: 9px 16px;
  font-size: 13px;
}

.category-results {
  padding: 0 18px 24px;
  border-radius: var(--mall-radius);
  background: #fff;
}

.sort-bar {
  min-height: 56px;
  gap: 25px;
}

.sort-bar button {
  font-size: 13px;
}

.product-list {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
  padding-top: 16px;
}

.product-card {
  border: 1px solid #eef0f3;
  border-radius: var(--mall-radius);
  background: var(--mall-surface);
  box-shadow: var(--mall-shadow-card);
  transition:
    box-shadow var(--mall-transition),
    transform var(--mall-transition);
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: var(--mall-shadow-card-hover);
}

.product-info {
  padding: 12px;
}

.product-info h2 {
  min-height: 40px;
  color: #343e4a;
  font-size: 14px;
  line-height: 20px;
}

.product-category {
  font-size: 11px;
}

.product-price {
  margin-top: 10px;
  color: var(--mall-primary);
  font-size: 18px;
}

.product-price small {
  font-size: 10px;
}

@media (max-width: 1100px) {
  .product-list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .category-page {
    width: 100%;
    min-height: calc(100vh - 190px);
    margin: 0;
    background: #fff;
  }

  .category-header {
    position: static;
    display: grid;
    height: 48px;
    grid-template-columns: 1fr auto;
    margin: 0;
    padding: 0 14px;
    background: #fff;
  }

  .category-header h1 {
    font-size: 17px;
  }

  .cart-link {
    min-height: 30px;
    padding: 0 10px;
    border: 0;
    background: transparent;
    font-size: 12px;
  }

  .category-search {
    padding: 4px 12px 10px;
  }

  .category-layout {
    min-height: calc(100vh - 180px);
    gap: 0;
  }

  .category-sidebar {
    position: sticky;
    top: 155px;
    width: 88px;
    height: calc(100vh - 155px);
    flex-basis: 88px;
    border-radius: 0;
    background: #f0f1f3;
  }

  .category-choice {
    min-height: 52px;
    padding: 8px 5px;
    font-size: 12px;
  }

  .category-results {
    padding: 0 10px 24px;
    border-radius: 0;
  }

  .sort-bar {
    min-height: 44px;
    gap: 12px;
  }

  .sort-bar button {
    font-size: 11px;
  }

  .product-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    padding-top: 10px;
  }

  .product-info {
    padding: 8px;
  }

  .product-info h2 {
    min-height: 34px;
    font-size: 12px;
    line-height: 17px;
  }

  .product-price {
    font-size: 14px;
  }
}
</style>
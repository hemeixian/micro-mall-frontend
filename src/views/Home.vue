<script setup>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Empty as VanEmpty,
  Grid as VanGrid,
  GridItem as VanGridItem,
  Image as VanImage,
  Swipe as VanSwipe,
  SwipeItem as VanSwipeItem,
} from 'vant'
import { useRouter } from 'vue-router'
import { useProductsStore } from '../stores/products.store'

const router = useRouter()
const productsStore = useProductsStore()
const { products, loading, error } = storeToRefs(productsStore)

const banners = [
  {
    eyebrow: '春日上新 · 家居灵感',
    title: '把喜欢的生活带回家',
    detail: '精选家居好物，为日常添一点新意',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85',
    theme: 'banner-peach',
  },
  {
    eyebrow: '本周精选 · 数码好物',
    title: '好物相伴，灵感在线',
    detail: '人气数码单品，开启高效每一天',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1800&q=85',
    theme: 'banner-lilac',
  },
  {
    eyebrow: '美味生活 · 每日上新',
    title: '认真生活，也认真享受',
    detail: '用一份新鲜美味，犒赏忙碌的自己',
    image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1800&q=85',
    theme: 'banner-mint',
  },
]

const quickLinks = [
  { label: '新品推荐', icon: '新', query: { sort: 'new' } },
  { label: '全部分类', icon: '类', query: {} },
  { label: '购物车', icon: '购', route: 'cart' },
  { label: '个人中心', icon: '我', route: 'user' },
  { label: '优惠专区', icon: '惠', query: { tag: 'promotion' } },
]

const categories = computed(() => [
  ...new Set(
    products.value
      .map((product) => product.categoryName ?? product.category)
      .filter((category) => typeof category === 'string' && category.trim()),
  ),
])
const showcaseCategories = computed(() => categories.value.slice(0, 9))

function quickLinkTarget(link) {
  if (link.route) return { name: link.route }
  return { name: 'category', query: link.query }
}

function productId(product) {
  return product.id ?? product.productId
}

function openProduct(product) {
  const id = productId(product)
  if (id === undefined || id === null || id === '') return

  router.push({ name: 'product-detail', params: { id } })
}

function productImage(product) {
  return product.image || product.cover || product.thumbnail || ''
}

function productName(product) {
  return product.name || product.title || '精选商品'
}

function formatPrice(value) {
  const price = Number(value)
  return Number.isFinite(price) ? price.toFixed(2) : '—'
}

onMounted(() => {
  productsStore.fetchProducts()
})
</script>

<template>
  <main class="home-page">
    <section class="showcase-layout" aria-label="商城精选">
      <aside class="category-menu">
        <div class="category-menu-title">
          <strong>精选分类</strong>
          <span>FIND YOUR FAVORITES</span>
        </div>
        <RouterLink
          v-for="category in showcaseCategories"
          :key="category"
          :to="{ name: 'category', query: { category } }"
        >
          <span>{{ category }}</span>
          <span aria-hidden="true">›</span>
        </RouterLink>
        <RouterLink class="all-categories" :to="{ name: 'category' }">
          浏览全部分类 <span aria-hidden="true">→</span>
        </RouterLink>
      </aside>

      <div class="banner-section">
        <VanSwipe class="hero-carousel" :autoplay="4500" indicator-color="#ffffff" lazy-render>
          <VanSwipeItem v-for="banner in banners" :key="banner.title">
            <div class="hero-banner" :class="banner.theme">
              <img
                class="hero-image"
                :src="banner.image"
                alt=""
                aria-hidden="true"
                :loading="banner === banners[0] ? 'eager' : 'lazy'"
                decoding="async"
                draggable="false"
              />
              <div class="hero-copy">
                <span class="hero-eyebrow">{{ banner.eyebrow }}</span>
                <h2>{{ banner.title }}</h2>
                <p>{{ banner.detail }}</p>
                <RouterLink class="hero-link" :to="{ name: 'category' }">
                  立即选购 <span aria-hidden="true">→</span>
                </RouterLink>
              </div>
            </div>
          </VanSwipeItem>
        </VanSwipe>
      </div>

      <aside class="promotion-panel" aria-label="精选活动">
        <RouterLink
          v-for="(promo, index) in [
            { title: '居家灵感', detail: '让空间更舒适', category: '家居日用' },
            { title: '认真吃饭', detail: '日常美味精选', category: '食品饮料' },
            { title: '活力出发', detail: '运动户外好物', category: '运动户外' },
          ]"
          :key="promo.title"
          class="promotion-card"
          :class="`promotion-card-${index + 1}`"
          :to="{ name: 'category', query: { category: promo.category } }"
        >
          <div>
            <strong>{{ promo.title }}</strong>
            <span>{{ promo.detail }}</span>
          </div>
          <span class="promotion-arrow" aria-hidden="true">→</span>
        </RouterLink>
      </aside>
    </section>

    <section class="quick-nav" aria-label="快捷导航">
      <VanGrid :column-num="5" :border="false">
        <VanGridItem
          v-for="link in quickLinks"
          :key="link.label"
          :to="quickLinkTarget(link)"
          :text="link.label"
        >
          <template #icon>
            <span class="quick-icon" aria-hidden="true">{{ link.icon }}</span>
          </template>
        </VanGridItem>
      </VanGrid>
    </section>

    <section class="product-section" aria-labelledby="product-heading">
      <div class="section-heading">
        <div>
          <h2 id="product-heading">为你推荐</h2>
          <p>精选好物，发现日常小惊喜</p>
        </div>
        <RouterLink class="more-link" :to="{ name: 'category' }">
          更多商品 <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <div v-if="loading" class="product-grid" aria-label="商品加载中">
        <div v-for="item in 4" :key="item" class="product-skeleton">
          <div class="skeleton-image"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line short"></div>
        </div>
      </div>

      <div v-else-if="error" class="request-error" role="alert">
        <p>{{ error }}</p>
        <button type="button" class="retry-button" @click="productsStore.fetchProducts()">重试</button>
      </div>

      <div v-else-if="products.length" class="product-grid">
        <article
          v-for="(product, index) in products"
          :key="productId(product) ?? index"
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
            <h3>{{ productName(product) }}</h3>
            <p v-if="product.category" class="product-category">{{ product.category }}</p>
            <div class="product-price">
              <span>¥{{ formatPrice(product.price ?? product.salePrice) }}</span>
              <small v-if="product.sales">已售 {{ product.sales }}</small>
            </div>
          </div>
        </article>
      </div>

      <VanEmpty
        v-else
        description="暂无商品，稍后再来看看"
      />
    </section>
  </main>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  padding-bottom: 32px;
  background: linear-gradient(180deg, #fff1e8 0, #fff9f5 280px, var(--mall-page) 520px);
}

.home-header {
  padding: 18px 18px 10px;
  background: #fff;
}

.brand-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 0 2px 8px;
}

.brand-row h1 {
  color: #24252b;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: 1px;
}

.brand-row span {
  color: #92949c;
  font-size: 12px;
}

.home-search {
  padding: 4px 0;
  background: transparent;
}

.home-search :deep(.van-search__content) {
  background: #f4f5f7;
}

.banner-section {
  padding: 14px 16px 0;
}

.hero-carousel {
  overflow: hidden;
  border-radius: var(--mall-radius);
}

.hero-banner {
  position: relative;
  display: flex;
  min-height: 174px;
  align-items: center;
  overflow: hidden;
  padding: 22px 24px;
  isolation: isolate;
}

.banner-peach {
  background-color: #9c4c2b;
}

.banner-lilac {
  background-color: #424b70;
}

.banner-mint {
  background-color: #315d4c;
}

.hero-banner::after {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: linear-gradient(90deg, rgb(23 24 29 / 78%) 0%, rgb(23 24 29 / 52%) 46%, rgb(23 24 29 / 8%) 100%);
  content: '';
}

.hero-image {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 54%;
}

.hero-copy {
  position: relative;
  z-index: 1;
  max-width: 68%;
  color: #fff;
  text-shadow: 0 1px 14px rgb(0 0 0 / 18%);
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  margin-bottom: 10px;
  padding: 5px 10px;
  border: 1px solid rgb(255 255 255 / 38%);
  border-radius: 999px;
  background: rgb(255 255 255 / 14%);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.4px;
  backdrop-filter: blur(8px);
}

.hero-copy h2 {
  margin: 0 0 7px;
  font-size: 29px;
  font-weight: 700;
  line-height: 1.2;
}

.hero-copy p {
  margin: 0;
  font-size: 12px;
  color: rgb(255 255 255 / 88%);
}

.hero-link {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  margin-top: 15px;
  padding: 8px 15px;
  border: 1px solid rgb(255 255 255 / 70%);
  border-radius: 999px;
  color: #a63d12;
  background: #fff;
  font-size: 12px;
  font-weight: 700;
  text-shadow: none;
  transition:
    background-color 160ms ease,
    transform 160ms ease;
}

.hero-link:hover {
  transform: translateY(-1px);
  background: #fff3ec;
}

.quick-nav {
  margin: 12px 16px 0;
  overflow: hidden;
  border-radius: var(--mall-radius);
  background: #fff;
}

.quick-nav :deep(.van-grid-item__content) {
  min-height: 82px;
  padding: 13px 3px 10px;
}

.quick-nav :deep(.van-grid-item__text) {
  margin-top: 7px;
  color: #555761;
  font-size: 11px;
  white-space: nowrap;
}

.quick-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: var(--mall-radius);
  color: #dd614a;
  background: #fff0eb;
  font-size: 14px;
  font-weight: 700;
}

.quick-nav :deep(.van-grid-item:nth-child(2) .quick-icon) {
  color: #6a70bd;
  background: #efefff;
}

.quick-nav :deep(.van-grid-item:nth-child(3) .quick-icon) {
  color: #dd9a38;
  background: #fff5df;
}

.quick-nav :deep(.van-grid-item:nth-child(4) .quick-icon) {
  color: #4b9b79;
  background: #e8f7ef;
}

.quick-nav :deep(.van-grid-item:nth-child(5) .quick-icon) {
  color: #cf5e8a;
  background: #fff0f6;
}

.product-section {
  padding: 24px 16px 0;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 0;
  color: #272831;
  font-size: 19px;
  font-weight: 700;
}

.section-heading p {
  margin: 3px 0 0;
  color: #999ba3;
  font-size: 11px;
}

.more-link {
  color: #8c8e97;
  font-size: 12px;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.product-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid rgb(35 45 58 / 5%);
  border-radius: var(--mall-radius);
  background: var(--mall-surface);
  box-shadow: var(--mall-shadow-card);
  outline-color: var(--mall-primary);
}

.product-card.clickable {
  cursor: pointer;
}

.product-image-wrap {
  aspect-ratio: 1 / 0.92;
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
  font-size: 13px;
}

.product-info {
  padding: 10px 11px 12px;
}

.product-info h3 {
  display: -webkit-box;
  overflow: hidden;
  min-height: 38px;
  margin: 0;
  color: #393a42;
  font-size: 13px;
  font-weight: 500;
  line-height: 19px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.product-category {
  overflow: hidden;
  margin: 4px 0;
  color: #a0a2a9;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-price {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  margin-top: 8px;
  color: var(--mall-primary);
  font-size: 18px;
  font-weight: 700;
}

.product-price small {
  overflow: hidden;
  color: #a0a2a9;
  font-size: 10px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.request-error {
  padding: 30px 16px;
  border-radius: 12px;
  background: #fff;
  color: #777983;
  text-align: center;
}

.retry-button {
  margin-top: 12px;
  padding: 7px 20px;
  border: 0;
  border-radius: 20px;
  color: #fff;
  background: var(--mall-primary);
  font: inherit;
}

.product-skeleton {
  overflow: hidden;
  padding-bottom: 14px;
  border-radius: var(--mall-radius);
  background: #fff;
}

.skeleton-image {
  aspect-ratio: 1 / 0.92;
}

@media (max-width: 360px) {
  .brand-row h1 {
    font-size: 21px;
  }

  .hero-banner {
    min-height: 160px;
    padding: 18px;
  }

  .hero-copy h2 {
    font-size: 20px;
  }

  .hero-orbit {
    right: -54px;
  }
}

.home-page {
  width: min(100%, 1480px);
  margin: 0 auto;
}

.showcase-layout {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 250px;
  gap: 16px;
  padding: 22px 20px 0;
}

.category-menu,
.promotion-card {
  border-radius: var(--mall-radius);
  background: #fff;
}

.category-menu {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 18px 16px 12px;
}

.category-menu-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 4px 10px;
  border-bottom: 1px solid #f0f1f3;
}

.category-menu-title strong {
  color: #2e3743;
  font-size: 15px;
  font-weight: 700;
}

.category-menu-title span {
  color: #a0a7b0;
  font-size: 9px;
  letter-spacing: 0.6px;
}

.category-menu > a {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: space-between;
  padding: 0 5px;
  color: #5e6875;
  font-size: 12px;
}

.category-menu > a:hover {
  color: var(--mall-primary-hover);
}

.category-menu > a span:last-child {
  color: #aeb4bc;
  font-size: 18px;
}

.category-menu > .all-categories {
  min-height: 32px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid #f0f1f3;
  color: var(--mall-primary);
  font-weight: 600;
}

.banner-section {
  min-width: 0;
  padding: 0;
}

.hero-carousel {
  height: 100%;
  min-height: 330px;
}

.hero-banner {
  min-height: 330px;
  padding: 34px 38px;
}

.hero-copy h2 {
  font-size: clamp(27px, 3vw, 42px);
}

.hero-copy p {
  font-size: 15px;
}

.hero-eyebrow {
  font-size: 14px;
}

.promotion-panel {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
  gap: 12px;
}

.promotion-card {
  display: flex;
  min-height: 92px;
  align-items: center;
  justify-content: space-between;
  padding: 18px;
  color: #fff;
  transition: transform 160ms ease;
}

.promotion-card:hover {
  transform: translateY(-2px);
}

.promotion-card > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.promotion-card strong {
  font-size: 16px;
  font-weight: 700;
}

.promotion-card span {
  font-size: 11px;
  opacity: 0.88;
}

.promotion-card .promotion-arrow {
  font-size: 23px;
  opacity: 1;
}

.promotion-card-1 {
  background: linear-gradient(120deg, #f0794f, #f7a16b);
}

.promotion-card-2 {
  background: linear-gradient(120deg, #6e8acb, #9fb5e5);
}

.promotion-card-3 {
  background: linear-gradient(120deg, #459d80, #8ac8a9);
}

.quick-nav {
  width: min(100% - 40px, 1440px);
  margin: 18px auto 0;
}

.quick-nav :deep(.van-grid-item__content) {
  min-height: 92px;
}

.product-section {
  width: min(100% - 40px, 1440px);
  margin: 0 auto;
  padding: 32px 0 0;
}

.section-heading {
  margin-bottom: 18px;
}

.section-heading h2 {
  font-size: 22px;
}

.section-heading p {
  font-size: 13px;
}

.product-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
}

.product-card {
  transition:
    box-shadow var(--mall-transition),
    transform var(--mall-transition);
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: var(--mall-shadow-card-hover);
}

.product-card:hover .product-image {
  transform: scale(1.035);
}

.product-image {
  transition:
    transform var(--mall-transition),
    border-radius var(--mall-transition);
}

@media (max-width: 1200px) {
  .showcase-layout {
    grid-template-columns: 190px minmax(0, 1fr);
  }

  .promotion-panel {
    display: none;
  }

  .product-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .showcase-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding: 12px 14px 0;
  }

  .category-menu,
  .promotion-panel {
    display: none;
  }

  .hero-carousel,
  .hero-banner {
    min-height: 190px;
  }

  .hero-banner {
    padding: 20px;
  }

  .hero-copy h2 {
    font-size: 22px;
  }

  .hero-copy p {
    font-size: 12px;
  }

  .hero-copy {
    max-width: 88%;
  }

  .quick-nav {
    width: calc(100% - 28px);
    margin-top: 12px;
  }

  .product-section {
    width: calc(100% - 28px);
    padding-top: 24px;
  }

  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}

@media (min-width: 761px) and (max-width: 940px) {
  .product-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
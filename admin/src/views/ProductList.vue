<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  ElButton,
  ElInput,
  ElMessage,
  ElMessageBox,
  ElOption,
  ElPagination,
  ElSelect,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import {
  deleteAdminProduct,
  fetchAdminProducts,
  subscribeAdminProducts,
  setAdminProductStatus,
  type AdminProduct,
} from '../api/products'
import { useRouter } from 'vue-router'

type StatusFilter = 'all' | 'active' | 'inactive'

const router = useRouter()
const products = ref<AdminProduct[]>([])
const loading = ref(false)
const loadError = ref('')
const searchQuery = ref('')
const categoryFilter = ref('')
const statusFilter = ref<StatusFilter>('all')
const currentPage = ref(1)
const pageSize = ref(10)
const deletingId = ref('')
const statusChangingId = ref('')
let stopWatchingProducts = () => {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function textValue(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (!isRecord(value)) return ''
  const label = value.name ?? value.title ?? value.label
  return typeof label === 'string' || typeof label === 'number' ? String(label) : ''
}

function productId(product: AdminProduct): string {
  return String(product.id ?? product.productId)
}

function productName(product: AdminProduct): string {
  return product.name ?? product.title ?? '未命名商品'
}

function productCategory(product: AdminProduct): string {
  return textValue(product.categoryName ?? product.category)
}

function productImage(product: AdminProduct): string {
  return textValue(product.image ?? product.cover ?? product.thumbnail)
}

function productPrice(product: AdminProduct): number | null {
  const price = Number(product.price ?? product.salePrice)
  return Number.isFinite(price) && price >= 0 ? price : null
}

function formatPrice(product: AdminProduct): string {
  const price = productPrice(product)
  return price === null ? '—' : `¥${price.toFixed(2)}`
}

function productStock(product: AdminProduct): number {
  const stock = Number(product.stock ?? product.inventory)
  return Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0
}

function isActive(product: AdminProduct): boolean {
  if (typeof product.isActive === 'boolean') return product.isActive
  if (typeof product.status === 'boolean') return product.status
  if (typeof product.status === 'number') return product.status === 1
  if (typeof product.status === 'string') {
    return ['active', 'on', 'on_sale', 'enabled', 'published', '1', 'true'].includes(
      product.status.toLowerCase(),
    )
  }
  if (product.status === undefined && product.isActive === undefined) return true
  return false
}

const categories = computed(() => [
  ...new Set(products.value.map(productCategory).filter(Boolean)),
])

const filteredProducts = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()

  return products.value.filter((product) => {
    const matchesQuery =
      !query ||
      [productName(product), productId(product), productCategory(product)]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query)
    const matchesCategory =
      !categoryFilter.value || productCategory(product) === categoryFilter.value
    const matchesStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'active' && isActive(product)) ||
      (statusFilter.value === 'inactive' && !isActive(product))

    return matchesQuery && matchesCategory && matchesStatus
  })
})

const visibleProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredProducts.value.slice(start, start + pageSize.value)
})

watch([searchQuery, categoryFilter, statusFilter], () => {
  currentPage.value = 1
})
watch(filteredProducts, () => {
  const lastPage = Math.max(1, Math.ceil(filteredProducts.value.length / pageSize.value))
  if (currentPage.value > lastPage) currentPage.value = lastPage
})

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

async function loadProducts() {
  loading.value = true
  loadError.value = ''

  try {
    products.value = await fetchAdminProducts()
  } catch (error) {
    loadError.value = errorText(error)
    ElMessage.error(loadError.value)
  } finally {
    loading.value = false
  }
}

function openEdit(product: AdminProduct) {
  router.push({ name: 'admin-product-edit', params: { id: productId(product) } })
}

async function toggleStatus(product: AdminProduct) {
  const id = productId(product)
  const nextStatus = !isActive(product)
  statusChangingId.value = id

  try {
    await setAdminProductStatus(id, nextStatus)
    products.value = products.value.map((item) =>
      productId(item) === id
        ? { ...item, isActive: nextStatus, status: nextStatus ? 'active' : 'inactive' }
        : item,
    )
    ElMessage.success(nextStatus ? '商品已上架' : '商品已下架')
  } catch (error) {
    ElMessage.error(errorText(error))
  } finally {
    statusChangingId.value = ''
  }
}

async function removeProduct(product: AdminProduct) {
  const id = productId(product)
  try {
    await ElMessageBox.confirm(
      `确定删除“${productName(product)}”吗？删除后无法恢复。`,
      '删除商品',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      },
    )
  } catch (reason) {
    if (reason === 'cancel' || reason === 'close') return
    ElMessage.error(errorText(reason))
    return
  }

  deletingId.value = id
  try {
    await deleteAdminProduct(id)
    products.value = products.value.filter((item) => productId(item) !== id)
    const lastPage = Math.max(1, Math.ceil(filteredProducts.value.length / pageSize.value))
    if (currentPage.value > lastPage) currentPage.value = lastPage
    ElMessage.success('商品已删除')
  } catch (error) {
    ElMessage.error(errorText(error))
  } finally {
    deletingId.value = ''
  }
}

onMounted(() => {
  stopWatchingProducts = subscribeAdminProducts((nextProducts) => {
    products.value = nextProducts
    loadError.value = ''
  })
  void loadProducts()
})

onUnmounted(() => stopWatchingProducts())
</script>

<template>
  <main class="products-page">
    <header class="page-header">
      <div>
        <h1>商品管理</h1>
        <p>搜索、筛选并维护商城商品信息</p>
      </div>
      <div class="header-actions">
        <ElButton :loading="loading" @click="loadProducts">刷新列表</ElButton>
        <ElButton type="primary" @click="router.push({ name: 'admin-product-create' })">
          新增商品
        </ElButton>
      </div>
    </header>

    <section class="filter-panel" aria-label="商品筛选">
      <ElInput
        v-model="searchQuery"
        class="search-input"
        clearable
        placeholder="搜索商品名称、编号或分类"
      />
      <ElSelect v-model="categoryFilter" class="filter-select" placeholder="全部分类" clearable>
        <ElOption v-for="category in categories" :key="category" :label="category" :value="category" />
      </ElSelect>
      <ElSelect v-model="statusFilter" class="filter-select" aria-label="商品状态">
        <ElOption label="全部状态" value="all" />
        <ElOption label="销售中" value="active" />
        <ElOption label="已下架" value="inactive" />
      </ElSelect>
    </section>

    <div v-if="loadError && !products.length" class="load-error" role="alert">
      <p>{{ loadError }}</p>
      <ElButton type="primary" @click="loadProducts">重试</ElButton>
    </div>
    <section v-else class="table-panel">
      <div class="table-heading">
        <h2>商品列表</h2>
        <span>共 {{ filteredProducts.length }} 件</span>
      </div>

      <ElTable
        v-loading="loading"
        :data="visibleProducts"
        :row-key="productId"
        stripe
        empty-text="暂无商品"
      >
        <ElTableColumn label="商品信息" min-width="250">
          <template #default="{ row }">
            <div class="product-cell">
              <img v-if="productImage(row)" class="product-thumb" :src="productImage(row)" alt="" />
              <div v-else class="product-thumb thumb-placeholder">商品</div>
              <div class="product-copy">
                <strong>{{ productName(row) }}</strong>
                <small>编号：{{ productId(row) }}</small>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="分类" min-width="120">
          <template #default="{ row }">{{ productCategory(row) || '未分类' }}</template>
        </ElTableColumn>
        <ElTableColumn label="价格" width="120" align="right">
          <template #default="{ row }">{{ formatPrice(row) }}</template>
        </ElTableColumn>
        <ElTableColumn label="库存" width="100" align="right">
          <template #default="{ row }">{{ productStock(row) }}</template>
        </ElTableColumn>
        <ElTableColumn label="状态" width="110" align="center">
          <template #default="{ row }">
            <ElTag :type="isActive(row) ? 'success' : 'info'" effect="light">
              {{ isActive(row) ? '销售中' : '已下架' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <ElButton link type="primary" @click="openEdit(row)">编辑</ElButton>
              <ElButton
                link
                :type="isActive(row) ? 'warning' : 'success'"
                :loading="statusChangingId === productId(row)"
                @click="toggleStatus(row)"
              >
                {{ isActive(row) ? '下架' : '上架' }}
              </ElButton>
              <ElButton
                link
                type="danger"
                :loading="deletingId === productId(row)"
                @click="removeProduct(row)"
              >
                删除
              </ElButton>
            </div>
          </template>
        </ElTableColumn>
      </ElTable>

      <ElPagination
        v-if="filteredProducts.length"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        class="product-pagination"
        :page-sizes="[10, 20, 50]"
        :total="filteredProducts.length"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @size-change="currentPage = 1"
      />
    </section>

  </main>
</template>

<style scoped>
.products-page {
  max-width: 1440px;
  margin: 0 auto;
}

.page-header,
.table-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-header {
  margin-bottom: 20px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.page-header h1 {
  margin: 0;
  color: #202b3c;
  font-size: 22px;
  font-weight: 650;
}

.page-header p {
  margin: 7px 0 0;
  color: #8a94a5;
  font-size: 13px;
}

.filter-panel,
.table-panel,
.load-error {
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 14px rgb(26 39 61 / 4%);
}

.filter-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
  padding: 18px;
}

.search-input {
  width: min(100%, 340px);
}

.filter-select {
  width: 170px;
}

.table-panel {
  padding: 18px;
}

.table-heading {
  margin-bottom: 14px;
}

.table-heading h2 {
  margin: 0;
  color: #344052;
  font-size: 15px;
  font-weight: 600;
}

.table-heading span {
  color: #939cac;
  font-size: 12px;
}

.product-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.product-thumb {
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  border-radius: 8px;
  object-fit: cover;
  background: #f1f3f6;
}

.thumb-placeholder {
  display: grid;
  place-items: center;
  color: #a5adba;
  font-size: 11px;
}

.product-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
}

.product-copy strong {
  overflow: hidden;
  color: #344052;
  font-size: 13px;
  font-weight: 550;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-copy small {
  color: #9aa3b0;
  font-size: 11px;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 3px;
}

.product-pagination {
  justify-content: flex-end;
  margin-top: 20px;
}

.load-error {
  padding: 28px;
  color: #606a79;
  text-align: center;
}

.load-error p {
  margin: 0 0 14px;
}

@media (max-width: 760px) {
  .filter-panel,
  .table-panel {
    padding: 14px;
  }

  .search-input,
  .filter-select {
    width: 100%;
  }

  .product-pagination {
    justify-content: center;
    overflow-x: auto;
  }
}
</style>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  ElButton,
  ElForm,
  ElFormItem,
  ElImage,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElUpload,
  type FormInstance,
  type FormRules,
  type UploadProps,
  type UploadRequestHandler,
} from 'element-plus'
import { useRoute, useRouter } from 'vue-router'
import {
  createAdminProduct,
  fetchAdminProducts,
  updateAdminProduct,
  uploadAdminProductImage,
  type AdminProduct,
  type AdminProductPayload,
} from '../api/products'

const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const loadError = ref('')
const form = reactive<AdminProductPayload>({
  name: '',
  category: '',
  price: 0,
  stock: 0,
  image: '',
  description: '',
})

const productId = computed(() => {
  const id = route.params.id
  return typeof id === 'string' ? id : ''
})
const isEditing = computed(() => productId.value.length > 0)
const pageTitle = computed(() => (isEditing.value ? '编辑商品' : '新增商品'))

const rules: FormRules = {
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' },
    { max: 100, message: '商品名称不能超过 100 个字符', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请输入商品分类', trigger: 'blur' }],
  price: [
    { required: true, type: 'number', message: '请输入商品价格', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          callback()
        } else {
          callback(new Error('商品价格必须是大于 0 的数字'))
        }
      },
      trigger: 'change',
    },
  ],
  stock: [
    { required: true, type: 'number', message: '请输入库存数量', trigger: 'change' },
    { type: 'number', min: 0, message: '库存不能小于 0', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
          callback()
        } else {
          callback(new Error('库存必须是非负整数'))
        }
      },
      trigger: 'change',
    },
  ],
  image: [{ required: true, message: '请上传商品图片', trigger: 'change' }],
  description: [{ max: 1000, message: '商品简介不能超过 1000 个字符', trigger: 'blur' }],
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function textValue(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (!isRecord(value)) return ''
  const text = value.name ?? value.title ?? value.label
  return typeof text === 'string' || typeof text === 'number' ? String(text) : ''
}

function imageValue(product: AdminProduct): string {
  const image = product.image ?? product.cover ?? product.thumbnail
  if (typeof image === 'string') return image
  if (isRecord(image)) return textValue(image.url ?? image.src ?? image.image)
  return ''
}

function numberValue(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : 0
}

function setFormFromProduct(product: AdminProduct) {
  form.name = product.name ?? product.title ?? ''
  form.category = textValue(product.categoryName ?? product.category)
  form.price = numberValue(product.price ?? product.salePrice)
  form.stock = Math.floor(numberValue(product.stock ?? product.inventory))
  form.image = imageValue(product)
  form.description = product.description ?? ''
}

async function loadProduct() {
  if (!isEditing.value) return

  loading.value = true
  loadError.value = ''
  try {
    const products = await fetchAdminProducts()
    const product = products.find(
      (item) => String(item.id ?? item.productId ?? '') === productId.value,
    )
    if (!product) throw new Error('找不到要编辑的商品')
    setFormFromProduct(product)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '商品加载失败'
    ElMessage.error(loadError.value)
  } finally {
    loading.value = false
  }
}

const validateImage: NonNullable<UploadProps['beforeUpload']> = (file) => {
  if (!file.type.startsWith('image/')) {
    ElMessage.warning('请选择图片文件')
    return false
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 5 MB')
    return false
  }
  return true
}

const uploadImage: UploadRequestHandler = async (options) => {
  uploading.value = true
  try {
    const url = await uploadAdminProductImage(options.file)
    form.image = url
    await formRef.value?.clearValidate('image')
    ElMessage.success('图片上传成功')
    options.onSuccess({ url })
  } catch (error) {
    const uploadError = Object.assign(
      error instanceof Error ? error : new Error('图片上传失败'),
      { status: 0, method: 'POST', url: '' },
    )
    options.onError(uploadError)
    ElMessage.error(uploadError.message)
  } finally {
    uploading.value = false
  }
}

async function submitForm() {
  if (loadError.value || loading.value || uploading.value) return
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  saving.value = true
  try {
    if (isEditing.value) {
      await updateAdminProduct(productId.value, { ...form })
    } else {
      await createAdminProduct({ ...form })
    }

    ElMessage.success(isEditing.value ? '商品已更新' : '商品已创建')
    await router.push({ name: 'admin-products' })
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存商品失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadProduct)
</script>

<template>
  <main class="product-edit-page" v-loading="loading">
    <header class="page-header">
      <div>
        <h1>{{ pageTitle }}</h1>
        <p>填写商品基本信息、价格、库存和图片</p>
      </div>
      <ElButton @click="router.push({ name: 'admin-products' })">返回商品列表</ElButton>
    </header>

    <div v-if="loadError" class="load-error" role="alert">
      {{ loadError }}
      <ElButton type="primary" @click="loadProduct">重试</ElButton>
    </div>

    <ElForm
      v-else
      ref="formRef"
      class="product-form"
      :model="form"
      :rules="rules"
      label-position="top"
      @submit.prevent
    >
      <div class="form-grid">
        <ElFormItem label="商品名称" prop="name">
          <ElInput v-model="form.name" maxlength="100" show-word-limit placeholder="请输入商品名称" />
        </ElFormItem>

        <ElFormItem label="商品分类" prop="category">
          <ElInput v-model="form.category" placeholder="请输入商品分类" />
        </ElFormItem>

        <ElFormItem label="商品价格（元）" prop="price">
          <ElInputNumber
            v-model="form.price"
            class="full-width"
            :min="0.01"
            :precision="2"
            :step="0.01"
            controls-position="right"
          />
        </ElFormItem>

        <ElFormItem label="库存数量" prop="stock">
          <ElInputNumber
            v-model="form.stock"
            class="full-width"
            :min="0"
            :precision="0"
            :step="1"
            controls-position="right"
          />
        </ElFormItem>

        <ElFormItem class="full-row" label="商品图片" prop="image">
          <div class="image-upload-area">
            <ElUpload
              accept="image/*"
              :before-upload="validateImage"
              :http-request="uploadImage"
              :show-file-list="false"
            >
              <ElButton :loading="uploading">上传图片</ElButton>
              <template #tip>
                <div class="upload-tip">支持 JPG、PNG 等图片格式，大小不超过 5 MB。</div>
              </template>
            </ElUpload>
            <div v-if="form.image" class="image-preview">
              <ElImage :src="form.image" fit="cover" />
              <ElButton link type="danger" @click="form.image = ''">移除图片</ElButton>
            </div>
          </div>
        </ElFormItem>

        <ElFormItem class="full-row" label="商品简介" prop="description">
          <ElInput
            v-model="form.description"
            type="textarea"
            :rows="5"
            maxlength="1000"
            show-word-limit
            placeholder="介绍商品特点、材质或使用方式"
          />
        </ElFormItem>
      </div>

      <div class="form-actions">
        <ElButton @click="router.push({ name: 'admin-products' })">取消</ElButton>
        <ElButton type="primary" :loading="saving" :disabled="uploading" @click="submitForm">
          {{ isEditing ? '保存修改' : '创建商品' }}
        </ElButton>
      </div>
    </ElForm>
  </main>
</template>

<style scoped>
.product-edit-page {
  max-width: 1080px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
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

.product-form,
.load-error {
  padding: 24px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 14px rgb(26 39 61 / 4%);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 24px;
}

.full-row {
  grid-column: 1 / -1;
}

.full-width {
  width: 100%;
}

.image-upload-area {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 20px;
}

.upload-tip {
  margin-top: 7px;
  color: #929baa;
  font-size: 12px;
}

.image-preview {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.image-preview :deep(.el-image) {
  width: 112px;
  height: 112px;
  border: 1px solid #e8ebf0;
  border-radius: 8px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 18px;
  border-top: 1px solid #f0f2f5;
}

.load-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: #b54747;
}

@media (max-width: 680px) {
  .product-form,
  .load-error {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .full-row {
    grid-column: auto;
  }
}
</style>
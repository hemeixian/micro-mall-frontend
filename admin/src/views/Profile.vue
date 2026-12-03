<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  ElAvatar,
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElUpload,
  type FormInstance,
  type FormRules,
  type UploadRequestHandler,
} from 'element-plus'
import { uploadAdminProductImage } from '../api/products'
import {
  adminProfileUpdatedEvent,
  readAdminProfile,
  saveAdminProfile,
  type AdminProfile,
} from '../utils/profile'

const profileFormRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()
const savingProfile = ref(false)
const uploadingAvatar = ref(false)
const profile = reactive<AdminProfile>({ username: '管理员', avatarUrl: '' })
const avatarPreview = ref('')
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})
let temporaryPreviewUrl = ''

const profileRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { max: 30, message: '用户名不能超过 30 个字符', trigger: 'blur' },
  ],
}

const passwordRules: FormRules = {
  currentPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 8, max: 64, message: '新密码长度需为 8 到 64 个字符', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value === passwordForm.newPassword) {
          callback()
        } else {
          callback(new Error('两次输入的密码不一致'))
        }
      },
      trigger: 'blur',
    },
  ],
}

function releaseTemporaryPreview() {
  if (!temporaryPreviewUrl) return
  URL.revokeObjectURL(temporaryPreviewUrl)
  temporaryPreviewUrl = ''
}

function cropAvatar(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(sourceUrl)
      try {
        const cropSize = Math.min(image.naturalWidth, image.naturalHeight)
        if (!cropSize) {
          reject(new Error('无法读取图片内容'))
          return
        }

        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 512
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('当前浏览器无法处理图片'))
          return
        }

        context.drawImage(
          image,
          (image.naturalWidth - cropSize) / 2,
          (image.naturalHeight - cropSize) / 2,
          cropSize,
          cropSize,
          0,
          0,
          canvas.width,
          canvas.height,
        )
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('头像裁剪失败，请重试'))
              return
            }
            resolve(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }))
          },
          'image/jpeg',
          0.9,
        )
      } catch (error) {
        reject(error instanceof Error ? error : new Error('头像裁剪失败，请重试'))
      }
    }

    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl)
      reject(new Error('无法读取图片，请重新选择'))
    }
    image.src = sourceUrl
  })
}

const uploadAvatar: UploadRequestHandler = async (options) => {
  uploadingAvatar.value = true
  try {
    const croppedFile = await cropAvatar(options.file)
    releaseTemporaryPreview()
    temporaryPreviewUrl = URL.createObjectURL(croppedFile)
    avatarPreview.value = temporaryPreviewUrl

    const url = await uploadAdminProductImage(croppedFile)
    profile.avatarUrl = url
    avatarPreview.value = url
    releaseTemporaryPreview()
    ElMessage.success('头像上传成功')
    options.onSuccess({ url })
  } catch (error) {
    releaseTemporaryPreview()
    avatarPreview.value = profile.avatarUrl
    const uploadError = Object.assign(
      error instanceof Error ? error : new Error('头像上传失败'),
      { status: 0, method: 'POST', url: '' },
    )
    options.onError(uploadError)
    ElMessage.error(uploadError.message)
  } finally {
    uploadingAvatar.value = false
  }
}

function validateAvatar(file: File): boolean {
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

async function saveProfile() {
  if (!profileFormRef.value) return
  try {
    await profileFormRef.value.validate()
  } catch {
    return
  }

  savingProfile.value = true
  try {
    saveAdminProfile({ username: profile.username.trim(), avatarUrl: profile.avatarUrl })
    profile.username = profile.username.trim()
    window.dispatchEvent(new Event(adminProfileUpdatedEvent))
    ElMessage.success('个人资料已保存到当前浏览器')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存个人资料失败')
  } finally {
    savingProfile.value = false
  }
}

async function submitPasswordForm() {
  if (!passwordFormRef.value) return
  try {
    await passwordFormRef.value.validate()
  } catch {
    return
  }

  ElMessage.warning('密码修改接口尚未接入，密码未更改')
}

onMounted(() => {
  try {
    Object.assign(profile, readAdminProfile())
    avatarPreview.value = profile.avatarUrl
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '读取个人资料失败')
  }
})

onBeforeUnmount(releaseTemporaryPreview)
</script>

<template>
  <main class="profile-page">
    <header class="page-header">
      <div>
        <h1>个人中心</h1>
        <p>管理头像、用户名和账户密码</p>
      </div>
    </header>

    <section class="profile-card" aria-labelledby="profile-section-title">
      <div class="section-heading">
        <h2 id="profile-section-title">基本资料</h2>
        <p>用户名和头像保存在当前浏览器中</p>
      </div>

      <div class="avatar-section">
        <ElAvatar class="profile-avatar" :size="88" :src="avatarPreview">
          {{ profile.username.slice(0, 1) }}
        </ElAvatar>
        <div class="avatar-controls">
          <ElUpload
            accept="image/*"
            :before-upload="validateAvatar"
            :http-request="uploadAvatar"
            :show-file-list="false"
          >
            <ElButton :loading="uploadingAvatar">上传头像</ElButton>
          </ElUpload>
          <p>自动居中裁剪为正方形预览，支持常见图片格式，最大 5 MB。</p>
        </div>
      </div>

      <ElForm
        ref="profileFormRef"
        class="profile-form"
        :model="profile"
        :rules="profileRules"
        label-position="top"
        @submit.prevent
      >
        <ElFormItem label="用户名" prop="username">
          <ElInput
            v-model="profile.username"
            maxlength="30"
            show-word-limit
            placeholder="请输入用户名"
          />
        </ElFormItem>
        <div class="form-actions">
          <ElButton
            type="primary"
            :loading="savingProfile"
            :disabled="uploadingAvatar"
            @click="saveProfile"
          >
            保存资料
          </ElButton>
        </div>
      </ElForm>
    </section>

    <section class="profile-card password-card" aria-labelledby="password-section-title">
      <div class="section-heading">
        <h2 id="password-section-title">修改密码</h2>
        <p>密码修改接口尚未接入；提交表单只会进行校验，不会更改密码。</p>
      </div>

      <ElForm
        ref="passwordFormRef"
        class="password-form"
        :model="passwordForm"
        :rules="passwordRules"
        label-position="top"
        @submit.prevent
      >
        <ElFormItem label="原密码" prop="currentPassword">
          <ElInput
            v-model="passwordForm.currentPassword"
            type="password"
            show-password
            autocomplete="current-password"
            placeholder="请输入原密码"
          />
        </ElFormItem>
        <ElFormItem label="新密码" prop="newPassword">
          <ElInput
            v-model="passwordForm.newPassword"
            type="password"
            show-password
            autocomplete="new-password"
            placeholder="请输入 8 到 64 个字符的新密码"
          />
        </ElFormItem>
        <ElFormItem label="确认新密码" prop="confirmPassword">
          <ElInput
            v-model="passwordForm.confirmPassword"
            type="password"
            show-password
            autocomplete="new-password"
            placeholder="请再次输入新密码"
          />
        </ElFormItem>
        <div class="form-actions">
          <ElButton @click="submitPasswordForm">
            验证密码表单
          </ElButton>
        </div>
      </ElForm>
    </section>
  </main>
</template>

<style scoped>
.profile-page {
  max-width: 860px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0;
  color: #202b3c;
  font-size: 22px;
  font-weight: 650;
}

.page-header p,
.section-heading p {
  margin: 7px 0 0;
  color: #8a94a5;
  font-size: 13px;
}

.profile-card {
  margin-bottom: 20px;
  padding: 24px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 3px 14px rgb(26 39 61 / 4%);
}

.section-heading {
  margin-bottom: 22px;
}

.section-heading h2 {
  margin: 0;
  color: #273449;
  font-size: 16px;
  font-weight: 600;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
}

.profile-avatar {
  flex: 0 0 auto;
  color: #287353;
  background: #dff4e9;
  font-size: 28px;
}

.avatar-controls p {
  margin: 8px 0 0;
  color: #929baa;
  font-size: 12px;
}

.profile-form,
.password-form {
  max-width: 520px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
}

@media (max-width: 680px) {
  .profile-card {
    padding: 18px 16px;
  }

  .avatar-section {
    align-items: flex-start;
  }
}
</style>
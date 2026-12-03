<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => String(route.meta.title ?? '后台管理'))
const description = computed(() => String(route.meta.description ?? ''))
</script>

<template>
  <main class="section-page">
    <div class="page-heading">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
      <el-tag effect="light" type="success">运营管理</el-tag>
    </div>

    <el-card class="section-card" shadow="never">
      <div class="section-intro">
        <div class="section-mark">M</div>
        <div>
          <h2>{{ title }}</h2>
          <p>{{ description }}相关数据与操作将在此显示。</p>
        </div>
      </div>
      <el-empty description="功能页面建设中" :image-size="112" />
    </el-card>
  </main>
</template>

<style scoped>
.section-page {
  max-width: 1440px;
  margin: 0 auto;
}

.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0;
  color: #202b3c;
  font-size: 22px;
  font-weight: 650;
}

.page-heading p {
  margin: 7px 0 0;
  color: #8a94a5;
  font-size: 13px;
}

.section-card {
  min-height: 360px;
  border: 0;
  border-radius: 12px;
}

.section-intro {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 4px 2px 16px;
  border-bottom: 1px solid #f0f2f5;
}

.section-mark {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 12px;
  color: #287353;
  background: #e6f5ed;
  font-weight: 700;
}

.section-intro h2 {
  margin: 0;
  color: #344052;
  font-size: 15px;
  font-weight: 600;
}

.section-intro p {
  margin: 5px 0 0;
  color: #939cac;
  font-size: 12px;
}
</style>

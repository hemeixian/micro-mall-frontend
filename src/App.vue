<template>
  <div class="store-layout">
    <StoreHeader />
    <RouterView v-slot="{ Component }">
      <Transition name="route-fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
    <StoreFooter />
  </div>
</template>

<script setup lang="ts">
import StoreFooter from './components/StoreFooter.vue'
import StoreHeader from './components/StoreHeader.vue'
</script>

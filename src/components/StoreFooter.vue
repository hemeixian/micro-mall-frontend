<template>
  <footer class="store-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <strong>微商城</strong>
        <span>为日常挑选好物，让每次购物简单安心。</span>
      </div>
      <nav class="footer-links" aria-label="页脚导航">
        <RouterLink :to="{ name: 'category' }">商品分类</RouterLink>
        <RouterLink :to="{ name: 'cart' }">购物车</RouterLink>
        <RouterLink :to="{ name: 'user' }">个人中心</RouterLink>
      </nav>
      <small>本项目为演示商城，商品、订单及账号数据仅保存在本地浏览器。</small>
    </div>
  </footer>
</template>

<style scoped>
.store-footer {
  margin-top: 48px;
  border-top: 1px solid #e8ebef;
  background: #fff;
}

.footer-inner {
  display: flex;
  width: min(100% - 40px, 1440px);
  min-height: 150px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin: 0 auto;
  padding: 26px 0;
}

.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.footer-brand strong {
  color: #293442;
  font-size: 18px;
}

.footer-brand span,
.footer-inner small {
  color: #8b95a1;
  font-size: 12px;
}

.footer-links {
  display: flex;
  gap: 24px;
  color: #586574;
  font-size: 13px;
}

.footer-links a:hover {
  color: var(--mall-primary-hover);
}

@media (max-width: 600px) {
  .footer-inner {
    width: calc(100% - 28px);
    align-items: flex-start;
    flex-direction: column;
  }

  .footer-links {
    gap: 18px;
  }
}
</style>

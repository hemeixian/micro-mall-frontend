# 微商城

一个基于 Vue 3 的微商城演示项目，包含面向消费者的商城前台和独立的后台管理端。前台提供商品浏览、购物车、演示下单和个人中心；后台提供商品维护和经营数据展示。

> 当前演示数据保存在浏览器本地，不连接真实支付、物流或账号服务。后台部分模块仍为页面占位，详见下方功能说明。

## 技术栈

| 范围 | 技术 |
| --- | --- |
| 前台 | Vue 3、Composition API、Vite、Vue Router、Pinia |
| 前台 UI | Vant |
| 后台 | Vue 3、TypeScript、Vite、Vue Router |
| 后台 UI 与图表 | Element Plus、ECharts |
| 请求与数据 | Axios、浏览器 localStorage |
| 商品图片 | Unsplash 图片 CDN |

前台页面以 JavaScript 为主，后台页面和部分 store 使用 TypeScript。

## 功能清单

### 商城前台：5 个页面

| 页面 | 功能 |
| --- | --- |
| 首页 `/` | 商品推荐、商品搜索、商品卡片和分类入口 |
| 分类 `/category` | 分类筛选、商品名称模糊搜索、排序和空结果提示 |
| 商品详情 `/product/:id` | 商品信息、规格与库存展示、数量选择、加入购物车 |
| 购物车 `/cart` | 商品数量调整、删除、单项/全选、金额汇总和结算 |
| 个人中心 `/user` | 演示账号注册/登录、头像与昵称、订单、地址、收藏、设置和退出登录 |

### 演示订单流程

登录后可从购物车结算已选商品。结算会创建一笔本地演示订单、从购物车移除已结算商品，并可在个人中心查看订单及状态。订单数据按账号保存在当前浏览器；项目不包含真实支付、发货或物流流程。

### 后台管理端

- **商品管理**：商品列表、名称/编号搜索、分类和状态筛选、分页、新增、编辑、删除及上下架。
- **前后台商品共享**：本地演示模式下，两端读写同一个 localStorage 商品数据源；在同一浏览器 origin 的标签页间同步。
- **数据统计**：展示示例销售额、订单数、用户数及最近 7 天销售趋势图。当前图表和统计卡片使用示例数据，并非实时业务数据。
- **占位模块**：分类管理、订单管理、用户管理和系统设置页面目前是功能占位，不包含完整业务操作。

## 本地启动

### 环境要求

- Node.js 22.18+（22.x）或 24.12+
- npm

### 安装依赖

在项目根目录执行：

```sh
npm install
npm --prefix admin install
```

### 启动开发环境

```sh
npm run dev
```

该命令会同时启动前台和后台开发服务器：

- 商城前台：<http://localhost:5173>
- 后台管理端：<http://localhost:5173/admin>

请通过前台 origin 下的 `/admin` 访问管理端。直接打开后台开发服务器的 `:5174` 地址会使用不同的 localStorage，无法与前台共享商品数据。

### 类型检查、构建与预览

```sh
npm run type-check
npm run build
npm run preview
```

`npm run build` 会依次检查并构建前台与后台，输出到 `dist/` 和 `dist/admin/`。部署时需将两个应用放在同一 origin 下，并为 `/admin` 路由配置对应的单页应用回退规则。

## 部署到 GitHub Pages

仓库包含 GitHub Actions 工作流。将代码推送到 `main` 分支后，它会自动构建并发布前台和后台：

1. 在 GitHub 创建一个公开仓库，并将本地项目推送到该仓库的 `main` 分支。
2. 打开仓库的 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。
3. 等待仓库 **Actions** 页面中的 `Deploy to GitHub Pages` 工作流完成。

本仓库 `hemeixian/micro-mall-frontend` 的访问地址为：

- 商城前台：<https://hemeixian.github.io/micro-mall-frontend/>
- 后台管理端：<https://hemeixian.github.io/micro-mall-frontend/admin/>

GitHub Pages 构建会自动使用仓库名设置资源路径，并启用 hash 路由以支持直接刷新页面。线上版本使用浏览器本地演示数据，不连接真实后端；账号、商品和订单变更只保存在当前浏览器中。演示图像来自 Unsplash，加载需要网络连接。

## 页面截图

以下为截图占位。请将实际截图放入 `docs/screenshots/`，并按需调整文件名或路径。

### 商城首页

![商城首页截图占位](docs/screenshots/home.png)

### 商品分类

![商品分类截图占位](docs/screenshots/category.png)

### 商品详情

![商品详情截图占位](docs/screenshots/product-detail.png)

### 购物车与个人中心

![购物车与个人中心截图占位](docs/screenshots/cart-and-user.png)

### 后台数据统计与商品管理

![后台截图占位](docs/screenshots/admin-overview.png)

## 目录结构

```text
.
├── admin/                         # 后台管理端（独立 Vite 应用）
│   ├── src/
│   │   ├── api/                   # 后台商品 API 与演示数据操作
│   │   ├── layouts/               # 后台主布局
│   │   ├── router/                # 后台路由
│   │   └── views/                 # 数据统计、商品管理及占位页面
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── src/                           # 商城前台
│   ├── api/                       # 商品、购物车和请求封装
│   ├── assets/                    # 全局样式与静态资源
│   ├── components/                # 共享导航、搜索框、商品卡片等组件
│   ├── router/                    # 前台路由
│   ├── shared/                    # 前后台共用的商品 localStorage store
│   ├── stores/                    # Pinia 购物车、商品、订单与用户状态
│   ├── views/                     # 首页、分类、详情、购物车、个人中心
│   ├── App.vue
│   └── main.ts
├── package.json                   # 前台脚本及同时启动/构建前后台的命令
├── vite.config.ts                 # 前台开发服务器与 /admin 代理配置
└── README.md
```

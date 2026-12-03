<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { init, use } from 'echarts/core'
import type { ECharts, EChartsCoreOption } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const statistics = [
  { label: '今日销售额', value: '¥12,680.00', note: '较昨日 +8.2%' },
  { label: '今日订单数', value: '126', note: '较昨日 +5.4%' },
  { label: '本月销售额', value: '¥86,420.00', note: '本月至今' },
  { label: '用户总数', value: '2,486', note: '累计注册用户' },
]

const chartElement = ref<HTMLDivElement | null>(null)
let chart: ECharts | undefined

const dates = Array.from({ length: 7 }, (_, index) => {
  const date = new Date()
  date.setDate(date.getDate() - (6 - index))
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
})

const option: EChartsCoreOption = {
  tooltip: {
    trigger: 'axis',
    valueFormatter: (value: string | number) =>
      `¥${Number(value).toLocaleString('zh-CN')}`,
  },
  grid: { top: 24, right: 24, bottom: 12, left: 16, containLabel: true },
  xAxis: {
    type: 'category',
    data: dates,
    boundaryGap: false,
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#e6eaf0' } },
    axisLabel: { color: '#8691a3' },
  },
  yAxis: {
    type: 'value',
    min: 0,
    name: '销售额（元）',
    nameTextStyle: { color: '#8a94a5' },
    axisLabel: {
      color: '#8691a3',
      formatter: (value: number) => `¥${value.toLocaleString('zh-CN')}`,
    },
    splitLine: { lineStyle: { color: '#f0f2f5' } },
  },
  series: [
    {
      name: '销售额',
      type: 'line',
      data: [8420, 10980, 9360, 14820, 12760, 17340, 12680],
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 3, color: '#2c9b72' },
      itemStyle: { color: '#2c9b72', borderColor: '#fff', borderWidth: 2 },
      areaStyle: { opacity: 0.1 },
    },
  ],
}

function resizeChart() {
  chart?.resize()
}

onMounted(() => {
  if (!chartElement.value) {
    throw new Error('销售趋势图表容器未挂载')
  }

  chart = init(chartElement.value)
  chart.setOption(option)
  window.addEventListener('resize', resizeChart)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  chart?.dispose()
  chart = undefined
})

</script>

<template>
  <main class="dashboard-page">
    <div class="page-heading">
      <div>
        <h1>数据统计</h1>
        <p>商城经营数据概览</p>
      </div>
      <el-tag effect="light" type="warning">示例数据</el-tag>
    </div>

    <section class="statistics-grid" aria-label="经营数据统计">
      <el-card
        v-for="item in statistics"
        :key="item.label"
        class="statistic-card"
        shadow="never"
      >
        <p class="statistic-label">{{ item.label }}</p>
        <strong class="statistic-value">{{ item.value }}</strong>
        <span class="statistic-note">{{ item.note }}</span>
      </el-card>
    </section>

    <el-card class="chart-card" shadow="never">
      <div class="chart-heading">
        <div>
          <h2>最近 7 天销售趋势</h2>
          <p>按日期统计销售额</p>
        </div>
      </div>
      <div ref="chartElement" class="sales-chart" aria-label="最近七天销售额折线图" />
    </el-card>
  </main>
</template>

<style scoped>
.dashboard-page {
  max-width: 1440px;
  margin: 0 auto;
}

.page-heading,
.chart-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-heading {
  margin-bottom: 22px;
}

.page-heading h1 {
  margin: 0;
  color: #202b3c;
  font-size: 22px;
  font-weight: 650;
}

.page-heading p,
.chart-heading p {
  margin: 7px 0 0;
  color: #8a94a5;
  font-size: 13px;
}

.statistics-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.statistic-card,
.chart-card {
  border: 0;
  border-radius: 12px;
}

.statistic-label {
  margin: 0 0 14px;
  color: #788397;
  font-size: 13px;
}

.statistic-value {
  display: block;
  color: #263449;
  font-size: 24px;
  font-weight: 650;
  line-height: 1.25;
}

.statistic-note {
  display: block;
  margin-top: 12px;
  color: #2c9b72;
  font-size: 12px;
}

.chart-heading {
  margin-bottom: 8px;
}

.chart-heading h2 {
  margin: 0;
  color: #344052;
  font-size: 16px;
  font-weight: 600;
}

.sales-chart {
  width: 100%;
  height: 360px;
}

@media (max-width: 1000px) {
  .statistics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .statistics-grid {
    gap: 10px;
  }

  .statistic-value {
    font-size: 20px;
  }

  .sales-chart {
    height: 300px;
  }
}
</style>
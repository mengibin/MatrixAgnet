<template>
  <div class="chart-renderer">
    <div class="chart-header">
      <h5>{{ chartTitle }}</h5>
      <div class="chart-actions">
        <el-button-group size="small">
          <el-button @click="refreshChart" :icon="Refresh">刷新</el-button>
          <el-button @click="downloadChart" :icon="Download">下载</el-button>
        </el-button-group>
      </div>
    </div>
    
    <div class="chart-container">
      <div v-if="chartData.length > 0" class="chart-content">
        <!-- 简单的柱状图 -->
        <div class="bar-chart" v-if="chartType === 'bar'">
          <div 
            v-for="(item, index) in chartData" 
            :key="index"
            class="bar-item"
          >
            <div class="bar-label">{{ item.name }}</div>
            <div class="bar-wrapper">
              <div 
                class="bar-fill"
                :style="{ width: `${(item.value / maxValue) * 100}%` }"
              ></div>
            </div>
            <div class="bar-value">{{ item.value }}</div>
          </div>
        </div>
        
        <!-- 简单的饼图 -->
        <div class="pie-chart" v-else-if="chartType === 'pie'">
          <div class="pie-legend">
            <div 
              v-for="(item, index) in chartData" 
              :key="index"
              class="legend-item"
            >
              <div class="legend-color" :style="{ backgroundColor: getColor(index) }"></div>
              <span class="legend-label">{{ item.name }}: {{ item.value }}</span>
            </div>
          </div>
        </div>
        
        <!-- 简单的线图 -->
        <div class="line-chart" v-else-if="chartType === 'line'">
          <div class="line-data">
            <div 
              v-for="(item, index) in chartData" 
              :key="index"
              class="line-point"
              :style="{ left: `${(index / (chartData.length - 1)) * 100}%`, bottom: `${(item.value / maxValue) * 100}%` }"
            >
              <div class="point-tooltip">{{ item.name }}: {{ item.value }}</div>
            </div>
          </div>
        </div>
        
        <!-- 默认表格展示 -->
        <div class="data-table" v-else>
          <table>
            <thead>
              <tr>
                <th>名称</th>
                <th>数值</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in chartData" :key="index">
                <td>{{ item.name }}</td>
                <td>{{ item.value }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      <div v-else class="chart-empty">
        <el-empty description="暂无图表数据" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Refresh, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  data: {
    type: Object,
    default: () => ({})
  },
  message: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['action'])

const chartTitle = computed(() => {
  return props.data?.title || '数据图表'
})

const chartType = computed(() => {
  return props.data?.type || 'bar'
})

const chartData = computed(() => {
  if (props.data?.config?.data) {
    return props.data.config.data
  }
  
  // 尝试从消息内容中提取数据
  if (props.message?.content) {
    return parseChartData(props.message.content)
  }
  
  return []
})

const maxValue = computed(() => {
  if (chartData.value.length === 0) return 0
  return Math.max(...chartData.value.map(item => item.value))
})

const parseChartData = (content) => {
  const data = []
  
  // 简单的数据解析逻辑
  const lines = content.split('\n')
  for (const line of lines) {
    const match = line.match(/^([^:：]+)[:：]\s*(\d+)/)
    if (match) {
      data.push({
        name: match[1].trim(),
        value: parseInt(match[2])
      })
    }
  }
  
  return data
}

const colors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399']

const getColor = (index) => {
  return colors[index % colors.length]
}

const refreshChart = () => {
  emit('action', { type: 'refresh', data: props.data })
  ElMessage.success('图表已刷新')
}

const downloadChart = () => {
  // 简单的数据下载
  const dataStr = JSON.stringify(chartData.value, null, 2)
  const blob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `chart-data-${Date.now()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
  ElMessage.success('图表数据已下载')
}
</script>

<style scoped lang="scss">
.chart-renderer {
  .chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    
    h5 {
      margin: 0;
      color: #333;
    }
  }
  
  .chart-container {
    min-height: 200px;
    
    .bar-chart {
      .bar-item {
        display: flex;
        align-items: center;
        margin-bottom: 0.5rem;
        
        .bar-label {
          width: 80px;
          font-size: 0.9rem;
          color: #666;
        }
        
        .bar-wrapper {
          flex: 1;
          height: 24px;
          background: #f5f5f5;
          border-radius: 4px;
          margin: 0 0.5rem;
          position: relative;
          
          .bar-fill {
            height: 100%;
            background: var(--el-color-primary);
            border-radius: 4px;
            transition: width 0.3s ease;
          }
        }
        
        .bar-value {
          width: 50px;
          text-align: right;
          font-weight: 600;
          color: #333;
        }
      }
    }
    
    .pie-chart {
      .pie-legend {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        
        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          
          .legend-color {
            width: 16px;
            height: 16px;
            border-radius: 50%;
          }
          
          .legend-label {
            font-size: 0.9rem;
            color: #666;
          }
        }
      }
    }
    
    .line-chart {
      position: relative;
      height: 200px;
      border: 1px solid #e4e7ed;
      border-radius: 4px;
      
      .line-data {
        position: relative;
        height: 100%;
        
        .line-point {
          position: absolute;
          width: 8px;
          height: 8px;
          background: var(--el-color-primary);
          border-radius: 50%;
          cursor: pointer;
          
          &:hover .point-tooltip {
            display: block;
          }
          
          .point-tooltip {
            display: none;
            position: absolute;
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            background: #333;
            color: white;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.8rem;
            white-space: nowrap;
            z-index: 10;
            
            &::after {
              content: '';
              position: absolute;
              top: 100%;
              left: 50%;
              transform: translateX(-50%);
              border: 4px solid transparent;
              border-top-color: #333;
            }
          }
        }
      }
    }
    
    .data-table {
      table {
        width: 100%;
        border-collapse: collapse;
        
        th, td {
          padding: 0.5rem;
          text-align: left;
          border-bottom: 1px solid #e4e7ed;
        }
        
        th {
          background: #f5f7fa;
          font-weight: 600;
          color: #333;
        }
        
        td {
          color: #666;
        }
      }
    }
  }
}
</style> 
<template>
  <div class="table-renderer">
    <div class="table-header">
      <h5>{{ tableTitle }}</h5>
      <div class="table-actions">
        <el-button-group size="small">
          <el-button @click="exportTable" :icon="Download">导出</el-button>
          <el-button @click="toggleFullscreen" :icon="FullScreen">全屏</el-button>
        </el-button-group>
      </div>
    </div>
    
    <div class="table-container">
      <el-table 
        :data="tableData" 
        stripe 
        border
        :height="tableHeight"
        style="width: 100%"
      >
        <el-table-column 
          v-for="column in tableColumns" 
          :key="column.prop"
          :prop="column.prop"
          :label="column.label"
          :width="column.width"
          :sortable="column.sortable"
          :show-overflow-tooltip="true"
        >
          <template #default="scope">
            <span v-if="column.type === 'number'" class="number-cell">
              {{ formatNumber(scope.row[column.prop]) }}
            </span>
            <span v-else-if="column.type === 'date'" class="date-cell">
              {{ formatDate(scope.row[column.prop]) }}
            </span>
            <el-tag v-else-if="column.type === 'status'" :type="getStatusType(scope.row[column.prop])">
              {{ scope.row[column.prop] }}
            </el-tag>
            <span v-else>{{ scope.row[column.prop] }}</span>
          </template>
        </el-table-column>
      </el-table>
      
      <div v-if="tableData.length === 0" class="table-empty">
        <el-empty description="暂无表格数据" />
      </div>
    </div>
    
    <div class="table-footer" v-if="tableData.length > 0">
      <div class="table-info">
        共 {{ tableData.length }} 条数据
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Download, FullScreen } from '@element-plus/icons-vue'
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

const tableHeight = ref(300)
const isFullscreen = ref(false)

const tableTitle = computed(() => {
  return props.data?.title || '数据表格'
})

const tableColumns = computed(() => {
  if (props.data?.config?.columns) {
    return props.data.config.columns
  }
  
  // 从数据中自动生成列
  if (tableData.value.length > 0) {
    const firstRow = tableData.value[0]
    return Object.keys(firstRow).map(key => ({
      prop: key,
      label: key,
      sortable: true,
      type: detectColumnType(firstRow[key])
    }))
  }
  
  return []
})

const tableData = computed(() => {
  if (props.data?.config?.data) {
    return props.data.config.data
  }
  
  // 尝试从消息内容中解析表格数据
  if (props.message?.content) {
    return parseTableData(props.message.content)
  }
  
  return []
})

const detectColumnType = (value) => {
  if (typeof value === 'number') return 'number'
  if (value instanceof Date) return 'date'
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return 'date'
  if (typeof value === 'string' && ['成功', '失败', '进行中', '已完成'].includes(value)) return 'status'
  return 'text'
}

const parseTableData = (content) => {
  const data = []
  const lines = content.split('\n')
  
  // 寻找表格格式的数据
  let headerFound = false
  let headers = []
  
  for (const line of lines) {
    const trimmedLine = line.trim()
    
    // 检查是否是表格行
    if (trimmedLine.includes('|')) {
      const cells = trimmedLine.split('|').map(cell => cell.trim()).filter(cell => cell !== '')
      
      if (!headerFound) {
        headers = cells
        headerFound = true
      } else if (cells.length === headers.length && !cells.every(cell => cell.includes('-'))) {
        // 创建数据对象
        const rowData = {}
        headers.forEach((header, index) => {
          rowData[header] = cells[index]
        })
        data.push(rowData)
      }
    }
  }
  
  return data
}

const formatNumber = (value) => {
  if (typeof value === 'number') {
    return value.toLocaleString()
  }
  return value
}

const formatDate = (value) => {
  if (value instanceof Date) {
    return value.toLocaleDateString()
  }
  if (typeof value === 'string') {
    const date = new Date(value)
    return date.toLocaleDateString()
  }
  return value
}

const getStatusType = (value) => {
  switch (value) {
    case '成功':
    case '已完成':
      return 'success'
    case '失败':
      return 'danger'
    case '进行中':
      return 'warning'
    default:
      return 'info'
  }
}

const exportTable = () => {
  if (tableData.value.length === 0) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  
  // 转换为CSV格式
  const headers = tableColumns.value.map(col => col.label).join(',')
  const rows = tableData.value.map(row => {
    return tableColumns.value.map(col => {
      const value = row[col.prop]
      return typeof value === 'string' && value.includes(',') ? `"${value}"` : value
    }).join(',')
  })
  
  const csvContent = [headers, ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `table-data-${Date.now()}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
  ElMessage.success('表格数据已导出')
  
  emit('action', { type: 'export', data: tableData.value })
}

const toggleFullscreen = () => {
  isFullscreen.value = !isFullscreen.value
  tableHeight.value = isFullscreen.value ? 500 : 300
  
  emit('action', { type: 'fullscreen', fullscreen: isFullscreen.value })
}
</script>

<style scoped lang="scss">
.table-renderer {
  .table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    
    h5 {
      margin: 0;
      color: #333;
    }
  }
  
  .table-container {
    .number-cell {
      font-family: monospace;
      font-weight: 600;
      color: #2c3e50;
    }
    
    .date-cell {
      color: #666;
    }
    
    :deep(.el-table) {
      border-radius: 8px;
      overflow: hidden;
      
      .el-table__header-wrapper {
        background: #f5f7fa;
      }
      
      .el-table__body-wrapper {
        .el-table__row {
          &:hover {
            background: #f0f9ff;
          }
        }
      }
    }
  }
  
  .table-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid #e4e7ed;
    
    .table-info {
      font-size: 0.9rem;
      color: #666;
    }
  }
  
  .table-empty {
    padding: 2rem;
    text-align: center;
  }
}
</style> 
<template>
  <div class="list-renderer">
    <div class="list-header">
      <h5>{{ listTitle }}</h5>
      <div class="list-actions">
        <el-button-group size="small">
          <el-button @click="toggleSelectMode" :icon="Check">{{ selectMode ? '取消选择' : '多选' }}</el-button>
          <el-button @click="sortList" :icon="Sort">排序</el-button>
          <el-button @click="filterList" :icon="Filter">筛选</el-button>
        </el-button-group>
      </div>
    </div>
    
    <div class="list-container">
      <div v-if="listData.length > 0" class="list-content">
        <div 
          v-for="(item, index) in filteredListData" 
          :key="index"
          class="list-item"
          :class="{ 
            'selected': selectedItems.includes(index),
            'clickable': !selectMode 
          }"
          @click="handleItemClick(item, index)"
        >
          <div class="item-checkbox" v-if="selectMode">
            <el-checkbox 
              :model-value="selectedItems.includes(index)"
              @change="toggleItemSelection(index)"
            />
          </div>
          
          <div class="item-icon" v-if="item.icon">
            <el-icon :size="20">
              <component :is="item.icon" />
            </el-icon>
          </div>
          
          <div class="item-content">
            <div class="item-title">{{ item.title || item.name || item.label }}</div>
            <div class="item-description" v-if="item.description">{{ item.description }}</div>
            
            <div class="item-meta" v-if="item.meta">
              <span 
                v-for="(value, key) in item.meta" 
                :key="key"
                class="meta-tag"
              >
                {{ key }}: {{ value }}
              </span>
            </div>
          </div>
          
          <div class="item-status" v-if="item.status">
            <el-tag 
              :type="getStatusType(item.status)"
              size="small"
            >
              {{ item.status }}
            </el-tag>
          </div>
          
          <div class="item-actions" v-if="item.actions">
            <el-dropdown trigger="click">
              <el-button text :icon="MoreFilled" />
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item 
                    v-for="action in item.actions" 
                    :key="action.name"
                    @click="handleAction(action, item)"
                  >
                    {{ action.name }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
      
      <div v-else class="list-empty">
        <el-empty description="暂无列表数据" />
      </div>
    </div>
    
    <div class="list-footer" v-if="listData.length > 0">
      <div class="list-info">
        显示 {{ filteredListData.length }} / {{ listData.length }} 项
        <span v-if="selectedItems.length > 0">，已选择 {{ selectedItems.length }} 项</span>
      </div>
      
      <div class="bulk-actions" v-if="selectMode && selectedItems.length > 0">
        <el-button-group size="small">
          <el-button @click="bulkAction('delete')" type="danger">批量删除</el-button>
          <el-button @click="bulkAction('export')">批量导出</el-button>
        </el-button-group>
      </div>
    </div>
    
    <!-- 筛选对话框 -->
    <el-dialog v-model="showFilterDialog" title="筛选条件" width="400px">
      <el-form :model="filterForm" label-width="80px">
        <el-form-item label="关键词">
          <el-input v-model="filterForm.keyword" placeholder="输入搜索关键词" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="选择状态" clearable>
            <el-option 
              v-for="status in availableStatuses" 
              :key="status"
              :label="status"
              :value="status"
            />
          </el-select>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showFilterDialog = false">取消</el-button>
        <el-button @click="resetFilter">重置</el-button>
        <el-button type="primary" @click="applyFilter">应用</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Check, Sort, Filter, MoreFilled } from '@element-plus/icons-vue'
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

const selectMode = ref(false)
const selectedItems = ref([])
const sortOrder = ref('asc')
const showFilterDialog = ref(false)
const filterForm = ref({
  keyword: '',
  status: ''
})

const listTitle = computed(() => {
  return props.data?.title || '列表数据'
})

const listData = computed(() => {
  if (props.data?.config?.data) {
    return props.data.config.data
  }
  
  // 尝试从消息内容中解析列表数据
  if (props.message?.content) {
    return parseListData(props.message.content)
  }
  
  return []
})

const availableStatuses = computed(() => {
  const statuses = new Set()
  listData.value.forEach(item => {
    if (item.status) {
      statuses.add(item.status)
    }
  })
  return Array.from(statuses)
})

const filteredListData = computed(() => {
  let filtered = [...listData.value]
  
  // 关键词筛选
  if (filterForm.value.keyword) {
    const keyword = filterForm.value.keyword.toLowerCase()
    filtered = filtered.filter(item => {
      const title = (item.title || item.name || item.label || '').toLowerCase()
      const description = (item.description || '').toLowerCase()
      return title.includes(keyword) || description.includes(keyword)
    })
  }
  
  // 状态筛选
  if (filterForm.value.status) {
    filtered = filtered.filter(item => item.status === filterForm.value.status)
  }
  
  // 排序
  filtered.sort((a, b) => {
    const titleA = (a.title || a.name || a.label || '').toLowerCase()
    const titleB = (b.title || b.name || b.label || '').toLowerCase()
    
    if (sortOrder.value === 'asc') {
      return titleA.localeCompare(titleB)
    } else {
      return titleB.localeCompare(titleA)
    }
  })
  
  return filtered
})

const parseListData = (content) => {
  const items = []
  const lines = content.split('\n')
  
  for (const line of lines) {
    const trimmedLine = line.trim()
    
    // 检查列表项（以-、*、+或数字开头）
    const listMatch = trimmedLine.match(/^[-*+]|\d+\.\s*(.+)/)
    if (listMatch) {
      const text = listMatch[1] || trimmedLine.replace(/^[-*+]\s*|\d+\.\s*/, '')
      
      // 解析项目信息
      const item = {
        title: text,
        description: '',
        meta: {},
        status: null
      }
      
      // 检查是否包含状态信息
      const statusMatch = text.match(/\(([^)]+)\)$/)
      if (statusMatch) {
        item.status = statusMatch[1]
        item.title = text.replace(/\s*\([^)]+\)$/, '')
      }
      
      items.push(item)
    }
  }
  
  return items
}

const getStatusType = (status) => {
  switch (status?.toLowerCase()) {
    case '完成':
    case '成功':
    case 'completed':
    case 'success':
      return 'success'
    case '失败':
    case '错误':
    case 'failed':
    case 'error':
      return 'danger'
    case '进行中':
    case '处理中':
    case 'processing':
    case 'pending':
      return 'warning'
    default:
      return 'info'
  }
}

const handleItemClick = (item, index) => {
  if (selectMode.value) {
    toggleItemSelection(index)
  } else {
    emit('action', { type: 'item-click', item, index })
  }
}

const toggleItemSelection = (index) => {
  const selectedIndex = selectedItems.value.indexOf(index)
  if (selectedIndex > -1) {
    selectedItems.value.splice(selectedIndex, 1)
  } else {
    selectedItems.value.push(index)
  }
}

const toggleSelectMode = () => {
  selectMode.value = !selectMode.value
  if (!selectMode.value) {
    selectedItems.value = []
  }
  emit('action', { type: 'select-mode', enabled: selectMode.value })
}

const sortList = () => {
  sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  emit('action', { type: 'sort', order: sortOrder.value })
}

const filterList = () => {
  showFilterDialog.value = true
}

const applyFilter = () => {
  showFilterDialog.value = false
  emit('action', { type: 'filter', filter: filterForm.value })
}

const resetFilter = () => {
  filterForm.value = {
    keyword: '',
    status: ''
  }
  emit('action', { type: 'filter-reset' })
}

const handleAction = (action, item) => {
  emit('action', { type: 'item-action', action: action.name, item })
  ElMessage.success(`执行动作: ${action.name}`)
}

const bulkAction = (actionType) => {
  const selectedData = selectedItems.value.map(index => filteredListData.value[index])
  
  emit('action', { 
    type: 'bulk-action', 
    action: actionType, 
    items: selectedData,
    indices: selectedItems.value
  })
  
  ElMessage.success(`批量${actionType === 'delete' ? '删除' : '导出'} ${selectedItems.value.length} 项`)
  
  if (actionType === 'delete') {
    selectedItems.value = []
  }
}
</script>

<style scoped lang="scss">
.list-renderer {
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    
    h5 {
      margin: 0;
      color: #333;
    }
  }
  
  .list-container {
    .list-content {
      .list-item {
        display: flex;
        align-items: center;
        padding: 1rem;
        border: 1px solid #e4e7ed;
        border-radius: 8px;
        margin-bottom: 0.5rem;
        background: white;
        transition: all 0.3s ease;
        
        &.clickable {
          cursor: pointer;
          
          &:hover {
            background: #f5f7fa;
            border-color: var(--el-color-primary);
          }
        }
        
        &.selected {
          background: #e1f3ff;
          border-color: var(--el-color-primary);
        }
        
        .item-checkbox {
          margin-right: 1rem;
        }
        
        .item-icon {
          margin-right: 1rem;
          color: var(--el-color-primary);
        }
        
        .item-content {
          flex: 1;
          
          .item-title {
            font-weight: 600;
            color: #333;
            margin-bottom: 0.25rem;
          }
          
          .item-description {
            color: #666;
            font-size: 0.9rem;
            margin-bottom: 0.5rem;
          }
          
          .item-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
            
            .meta-tag {
              font-size: 0.8rem;
              background: #f5f5f5;
              padding: 0.25rem 0.5rem;
              border-radius: 4px;
              color: #666;
            }
          }
        }
        
        .item-status {
          margin-right: 1rem;
        }
        
        .item-actions {
          margin-left: 1rem;
        }
      }
    }
    
    .list-empty {
      padding: 2rem;
      text-align: center;
    }
  }
  
  .list-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid #e4e7ed;
    
    .list-info {
      font-size: 0.9rem;
      color: #666;
    }
    
    .bulk-actions {
      display: flex;
      gap: 0.5rem;
    }
  }
}
</style> 
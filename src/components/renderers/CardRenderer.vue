<template>
  <div class="card-renderer">
    <div class="card-header">
      <h5>{{ cardTitle }}</h5>
      <div class="card-actions">
        <el-button-group size="small">
          <el-button @click="refreshCards" :icon="Refresh">刷新</el-button>
          <el-button @click="toggleLayout" :icon="Grid">{{ layoutMode === 'grid' ? '列表' : '网格' }}</el-button>
        </el-button-group>
      </div>
    </div>
    
    <div class="card-container" :class="{ 'list-layout': layoutMode === 'list' }">
      <div 
        v-for="(card, index) in cardData" 
        :key="index"
        class="card-item"
        @click="selectCard(card, index)"
        :class="{ 'selected': selectedIndex === index }"
      >
        <div class="card-content">
          <div class="card-image" v-if="card.image">
            <img :src="card.image" :alt="card.title" />
          </div>
          
          <div class="card-body">
            <h6 class="card-title">{{ card.title }}</h6>
            <p class="card-description" v-if="card.description">{{ card.description }}</p>
            
            <div class="card-meta" v-if="card.meta">
              <div 
                v-for="(value, key) in card.meta" 
                :key="key"
                class="meta-item"
              >
                <span class="meta-label">{{ key }}:</span>
                <span class="meta-value">{{ value }}</span>
              </div>
            </div>
            
            <div class="card-tags" v-if="card.tags && card.tags.length > 0">
              <el-tag 
                v-for="tag in card.tags" 
                :key="tag"
                size="small"
                type="info"
              >
                {{ tag }}
              </el-tag>
            </div>
          </div>
          
          <div class="card-footer" v-if="card.actions">
            <div class="card-actions">
              <el-button 
                v-for="action in card.actions" 
                :key="action.name"
                size="small"
                :type="action.type || 'default'"
                @click.stop="handleAction(action, card)"
              >
                {{ action.name }}
              </el-button>
            </div>
          </div>
        </div>
      </div>
      
      <div v-if="cardData.length === 0" class="card-empty">
        <el-empty description="暂无卡片数据" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { Refresh, Grid } from '@element-plus/icons-vue'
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

const layoutMode = ref('grid')
const selectedIndex = ref(-1)

const cardTitle = computed(() => {
  return props.data?.title || '卡片视图'
})

const cardData = computed(() => {
  if (props.data?.config?.data) {
    return props.data.config.data
  }
  
  // 尝试从消息内容中解析卡片数据
  if (props.message?.content) {
    return parseCardData(props.message.content)
  }
  
  return []
})

const parseCardData = (content) => {
  const cards = []
  const lines = content.split('\n')
  let currentCard = null
  
  for (const line of lines) {
    const trimmedLine = line.trim()
    
    // 检查是否是卡片标题（以#开头）
    if (trimmedLine.startsWith('#')) {
      if (currentCard) {
        cards.push(currentCard)
      }
      currentCard = {
        title: trimmedLine.replace(/^#+\s*/, ''),
        description: '',
        meta: {},
        tags: []
      }
    } else if (currentCard) {
      // 检查是否是元数据（key: value格式）
      const metaMatch = trimmedLine.match(/^([^:：]+)[:：]\s*(.+)/)
      if (metaMatch) {
        currentCard.meta[metaMatch[1]] = metaMatch[2]
      } else if (trimmedLine.startsWith('标签:') || trimmedLine.startsWith('Tags:')) {
        const tagString = trimmedLine.replace(/^(标签|Tags):\s*/, '')
        currentCard.tags = tagString.split(/[,，]/).map(tag => tag.trim())
      } else if (trimmedLine !== '') {
        // 作为描述文本
        currentCard.description += (currentCard.description ? '\n' : '') + trimmedLine
      }
    }
  }
  
  if (currentCard) {
    cards.push(currentCard)
  }
  
  return cards
}

const selectCard = (card, index) => {
  selectedIndex.value = index
  emit('action', { type: 'select', card, index })
}

const handleAction = (action, card) => {
  emit('action', { type: 'card-action', action: action.name, card })
  ElMessage.success(`执行动作: ${action.name}`)
}

const refreshCards = () => {
  emit('action', { type: 'refresh' })
  ElMessage.success('卡片已刷新')
}

const toggleLayout = () => {
  layoutMode.value = layoutMode.value === 'grid' ? 'list' : 'grid'
  emit('action', { type: 'layout-change', layout: layoutMode.value })
}
</script>

<style scoped lang="scss">
.card-renderer {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    
    h5 {
      margin: 0;
      color: #333;
    }
  }
  
  .card-container {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
    
    &.list-layout {
      grid-template-columns: 1fr;
      
      .card-item {
        .card-content {
          flex-direction: row;
          align-items: flex-start;
          
          .card-image {
            width: 100px;
            height: 80px;
            flex-shrink: 0;
            margin-right: 1rem;
            margin-bottom: 0;
          }
          
          .card-body {
            flex: 1;
          }
        }
      }
    }
    
    .card-item {
      border: 1px solid #e4e7ed;
      border-radius: 8px;
      background: white;
      transition: all 0.3s ease;
      cursor: pointer;
      
      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        transform: translateY(-2px);
      }
      
      &.selected {
        border-color: var(--el-color-primary);
        box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
      }
      
      .card-content {
        display: flex;
        flex-direction: column;
        height: 100%;
        
        .card-image {
          width: 100%;
          height: 150px;
          overflow: hidden;
          margin-bottom: 1rem;
          
          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
        }
        
        .card-body {
          flex: 1;
          padding: 1rem;
          
          .card-title {
            margin: 0 0 0.5rem 0;
            font-size: 1.1rem;
            font-weight: 600;
            color: #333;
            line-height: 1.3;
          }
          
          .card-description {
            margin: 0 0 1rem 0;
            color: #666;
            font-size: 0.9rem;
            line-height: 1.5;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          
          .card-meta {
            margin-bottom: 1rem;
            
            .meta-item {
              display: flex;
              align-items: center;
              margin-bottom: 0.25rem;
              font-size: 0.85rem;
              
              .meta-label {
                font-weight: 500;
                color: #666;
                margin-right: 0.5rem;
                min-width: 60px;
              }
              
              .meta-value {
                color: #333;
              }
            }
          }
          
          .card-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
            margin-bottom: 1rem;
          }
        }
        
        .card-footer {
          padding: 1rem;
          border-top: 1px solid #f0f0f0;
          
          .card-actions {
            display: flex;
            gap: 0.5rem;
            justify-content: flex-end;
          }
        }
      }
    }
    
    .card-empty {
      grid-column: 1 / -1;
      padding: 2rem;
      text-align: center;
    }
  }
}
</style> 
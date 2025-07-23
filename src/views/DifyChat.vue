<template>
  <div class="dify-chat-container">
    <!-- 页面头部 -->
    <header class="chat-header">
      <div class="container">
        <div class="header-content">
          <div class="back-button">
            <el-button @click="$router.back()" :icon="ArrowLeft">返回</el-button>
          </div>
          <div class="agent-info" v-if="currentAgent">
            <div class="agent-avatar">{{ currentAgent.icon }}</div>
            <div class="agent-details">
              <h3>{{ currentAgent.name }}</h3>
              <p>{{ currentAgent.description }}</p>
            </div>
          </div>
          <div class="header-actions">
            <el-button @click="refreshChat" :icon="Refresh">刷新</el-button>
            <el-button @click="openInNewTab" :icon="ExternalLink">在新标签页打开</el-button>
          </div>
        </div>
      </div>
    </header>

    <!-- 主要内容区域 -->
    <main class="chat-main">
      <div class="container" style="height: 100%;">
        <div class="chat-content">
          <!-- 加载状态 -->
          <div v-if="loading" class="loading-overlay">
            <div class="loading-content">
              <el-icon class="loading-icon is-loading"><Loading /></el-icon>
              <p>正在加载聊天界面...</p>
            </div>
          </div>

          <!-- 错误状态 -->
          <div v-else-if="error" class="error-overlay">
            <div class="error-content">
              <el-icon class="error-icon"><Warning /></el-icon>
              <h3>加载失败</h3>
              <p>{{ error }}</p>
              <el-button type="primary" @click="retryLoad">重试</el-button>
            </div>
          </div>

          <!-- Dify 嵌入页面 -->
          <div v-else-if="currentAgent?.difyUrl" class="iframe-container">
            <iframe
              :src="currentAgent.difyUrl"
              :style="iframeStyle"
              frameborder="0"
              allow="microphone"
              @load="onIframeLoad"
              @error="onIframeError"
            />
          </div>

          <!-- 无配置状态 -->
          <div v-else class="empty-state">
            <div class="empty-content">
              <el-icon class="empty-icon"><Document /></el-icon>
              <h3>应用未配置</h3>
              <p>该应用尚未配置 Dify 聊天页面地址</p>
              <el-button type="primary" @click="$router.push('/dashboard')">返回首页</el-button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAgentStore } from '@/stores/agent'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Refresh, ExternalLink, Loading, Warning, Document } from '@element-plus/icons-vue'

const route = useRoute()
const agentStore = useAgentStore()

// 响应式数据
const currentAgent = ref(null)
const loading = ref(true)
const error = ref('')

// 计算属性
const iframeStyle = computed(() => ({
  width: '100%',
  height: '100%',
  minHeight: '700px',
  border: 'none',
  borderRadius: '8px',
  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)'
}))

// 方法
const refreshChat = () => {
  if (currentAgent.value?.difyUrl) {
    // 重新加载 iframe
    const iframe = document.querySelector('iframe')
    if (iframe) {
      iframe.src = iframe.src
    }
  }
}

const openInNewTab = () => {
  if (currentAgent.value?.difyUrl) {
    window.open(currentAgent.value.difyUrl, '_blank')
  }
}

const onIframeLoad = () => {
  loading.value = false
  console.log('✅ Dify 聊天页面加载成功')
}

const onIframeError = () => {
  loading.value = false
  error.value = '无法加载 Dify 聊天页面，请检查网络连接或联系管理员'
  console.error('❌ Dify 聊天页面加载失败')
}

const retryLoad = () => {
  loading.value = true
  error.value = ''
  refreshChat()
}

// 初始化
onMounted(async () => {
  const agentId = route.params.id
  
  try {
    console.log('🎯 DifyChat: 开始加载应用信息', { agentId })
    
    // 获取Agent信息
    await agentStore.fetchAgents()
    currentAgent.value = agentStore.agents.find(agent => agent.id == agentId)
    
    if (!currentAgent.value) {
      error.value = '应用不存在'
      loading.value = false
      ElMessage.error('应用不存在')
      return
    }
    
    // 检查是否有 difyUrl
    if (!currentAgent.value.difyUrl) {
      error.value = '该应用未配置 Dify 聊天页面地址'
      loading.value = false
      ElMessage.error('该应用未配置 Dify 聊天页面地址')
      return
    }
    
    console.log('✅ DifyChat: 应用加载成功', currentAgent.value)
    
    // 设置一个超时，防止 iframe 加载过久
    setTimeout(() => {
      if (loading.value) {
        loading.value = false
        console.log('⏰ DifyChat: 页面加载超时，但继续显示')
      }
    }, 5000)
    
  } catch (error) {
    console.error('❌ DifyChat: 初始化失败', error)
    error.value = '初始化失败，请稍后重试'
    loading.value = false
    ElMessage.error('初始化失败')
  }
})
</script>

<style scoped lang="scss">
.dify-chat-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8f9fa;
  color: #1f2937;
}

// 头部样式
.chat-header {
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);

  .header-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 0;

    .agent-info {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex: 1;
      margin: 0 2rem;

      .agent-avatar {
        width: 3rem;
        height: 3rem;
        border-radius: 50%;
        background: #f3f4f6;
        color: #374151;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        border: 2px solid #d1d5db;
      }

      .agent-details {
        h3 {
          margin: 0 0 0.25rem 0;
          color: #1f2937;
          font-weight: 600;
        }

        p {
          margin: 0;
          color: #6b7280;
          font-size: 0.9rem;
        }
      }
    }

    .header-actions {
      display: flex;
      gap: 1rem;
    }
  }
}

// 主要内容区域
.chat-main {
  flex: 1;
  overflow: hidden;
  padding: 1rem 0;

  .chat-content {
    height: 100%;
    position: relative;
    background: #ffffff;
    border-radius: 12px;
    border: 1px solid #e5e7eb;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
    overflow: hidden;
  }
}

// iframe 容器
.iframe-container {
  width: 100%;
  height: 100%;
  position: relative;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
}

// 加载状态
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;

  .loading-content {
    text-align: center;
    color: #6b7280;

    .loading-icon {
      font-size: 2rem;
      color: #3b82f6;
      margin-bottom: 1rem;
    }

    p {
      margin: 0;
      font-size: 1.1rem;
    }
  }
}

// 错误状态
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;

  .error-content {
    text-align: center;
    color: #6b7280;
    max-width: 400px;
    padding: 2rem;

    .error-icon {
      font-size: 3rem;
      color: #ef4444;
      margin-bottom: 1rem;
    }

    h3 {
      margin: 0 0 1rem 0;
      color: #1f2937;
      font-weight: 600;
    }

    p {
      margin: 0 0 2rem 0;
      line-height: 1.6;
    }
  }
}

// 空状态
.empty-state {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;

  .empty-content {
    text-align: center;
    color: #6b7280;
    max-width: 400px;
    padding: 2rem;

    .empty-icon {
      font-size: 3rem;
      color: #9ca3af;
      margin-bottom: 1rem;
    }

    h3 {
      margin: 0 0 1rem 0;
      color: #1f2937;
      font-weight: 600;
    }

    p {
      margin: 0 0 2rem 0;
      line-height: 1.6;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .chat-header {
    .container {
      padding: 0 1rem;
    }
    
    .header-content {
      .agent-info {
        margin: 0 1rem;
        
        .agent-avatar {
          width: 2.5rem;
          height: 2.5rem;
          font-size: 1.2rem;
        }
        
        .agent-details {
          h3 {
            font-size: 1.1rem;
          }
          
          p {
            font-size: 0.8rem;
          }
        }
      }
      
      .header-actions {
        flex-direction: column;
        gap: 0.5rem;
        
        .el-button {
          font-size: 0.8rem;
          padding: 0.5rem 0.8rem;
        }
      }
    }
  }
  
  .chat-main {
    padding: 0.5rem 0;
  }
  
  .iframe-container {
    border-radius: 0;
    
    iframe {
      border-radius: 0 !important;
    }
  }
}
</style> 
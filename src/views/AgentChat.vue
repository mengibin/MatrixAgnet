<template>
  <div class="agent-chat-container">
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
            <el-button @click="clearConversation" :icon="Delete">清空对话</el-button>
            <el-button @click="showSettings = true" :icon="Setting">设置</el-button>
          </div>
        </div>
      </div>
    </header>

    <!-- 主要内容区域 -->
    <main class="chat-main">
      <div class="container">
        <div class="chat-layout">
          <!-- A部分：Dify API 聊天界面 -->
          <section class="chat-section" :class="{ 'full-width': !showDynamicPanel }">
            <div class="chat-messages" ref="messagesContainer">
              <div 
                v-for="message in messages" 
                :key="message.id"
                class="message-item"
                :class="{ 'user-message': message.isUser, 'assistant-message': !message.isUser }"
              >
                <div class="message-content">
                  <div class="message-text" v-html="formatMessage(message.content)"></div>
                  <div class="message-meta">
                    <span class="message-time">{{ formatTime(message.timestamp) }}</span>
                    <span v-if="message.isStreaming" class="streaming-indicator">正在输入...</span>
                  </div>
                </div>
              </div>
              
              <!-- 正在输入指示器 -->
              <div v-if="isTyping" class="typing-indicator">
                <div class="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>

            <!-- 输入区域 -->
            <div class="chat-input-area">
              <div class="input-wrapper">
                <el-input
                  v-model="inputMessage"
                  type="textarea"
                  :rows="2"
                  placeholder="输入您的问题..."
                  @keydown.ctrl.enter="sendMessage"
                  :disabled="isSending"
                  class="message-input"
                />
                <el-button 
                  type="primary" 
                  @click="sendMessage" 
                  :loading="isSending"
                  :disabled="!inputMessage.trim()"
                  class="send-button"
                >
                  发送
                </el-button>
              </div>
            </div>
          </section>

          <!-- B部分：动态渲染面板 -->
          <section v-if="showDynamicPanel" class="dynamic-panel">
            <div class="panel-header">
              <h4>智能渲染</h4>
              <div class="panel-controls">
                <el-button text @click="toggleDynamicPanel" :icon="Close"></el-button>
              </div>
            </div>
            
            <div class="panel-content">
              <!-- 渲染内容基于Answer类型 -->
              <component 
                :is="currentRenderComponent" 
                :data="currentRenderData"
                :message="lastAssistantMessage"
                @action="handleDynamicAction"
              />
            </div>
          </section>
        </div>
      </div>
    </main>

    <!-- 设置对话框 -->
    <el-dialog v-model="showSettings" title="聊天设置" width="500px">
      <el-form :model="settings" label-width="120px">
        <el-form-item label="API密钥">
          <el-input v-model="settings.apiKey" placeholder="请输入Dify API密钥" show-password></el-input>
        </el-form-item>
        <el-form-item label="API地址">
          <el-input v-model="settings.apiBase" placeholder="请输入Dify API地址"></el-input>
        </el-form-item>
        <el-form-item label="用户ID">
          <el-input v-model="settings.userId" placeholder="请输入用户ID"></el-input>
        </el-form-item>
        <el-form-item label="动态渲染">
          <el-switch v-model="settings.enableDynamicRender"></el-switch>
        </el-form-item>
        <el-form-item label="调试模式">
          <el-switch v-model="settings.debugMode"></el-switch>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useAgentStore } from '@/stores/agent'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Delete, Setting, Close } from '@element-plus/icons-vue'

// 动态渲染组件
import DefaultRenderer from '@/components/renderers/DefaultRenderer.vue'
import ChartRenderer from '@/components/renderers/ChartRenderer.vue'
import TableRenderer from '@/components/renderers/TableRenderer.vue'
import CardRenderer from '@/components/renderers/CardRenderer.vue'
import ListRenderer from '@/components/renderers/ListRenderer.vue'
import FormRenderer from '@/components/renderers/FormRenderer.vue'

const route = useRoute()
const agentStore = useAgentStore()

// 响应式数据
const currentAgent = ref(null)
const messages = ref([])
const inputMessage = ref('')
const isSending = ref(false)
const isTyping = ref(false)
const showSettings = ref(false)
const showDynamicPanel = ref(true)
const messagesContainer = ref(null)
const currentConversationId = ref(null)
const currentMessageId = ref(null)
const lastAssistantMessage = ref(null)
const currentRenderData = ref(null)
const eventSource = ref(null)

// 设置
const settings = ref({
  apiKey: '',
  apiBase: 'https://api.dify.ai/v1',
  userId: 'user-' + Date.now(),
  enableDynamicRender: true,
  debugMode: false
})

// 计算属性
const currentRenderComponent = computed(() => {
  if (!lastAssistantMessage.value || !settings.value.enableDynamicRender) {
    return DefaultRenderer
  }
  
  // 基于Answer内容分析渲染类型
  const answerType = analyzeAnswerType(lastAssistantMessage.value.content)
  
  switch (answerType) {
    case 'chart':
      return ChartRenderer
    case 'table':
      return TableRenderer
    case 'card':
      return CardRenderer
    case 'list':
      return ListRenderer
    case 'form':
      return FormRenderer
    default:
      return DefaultRenderer
  }
})

// 方法
const sendMessage = async () => {
  if (!inputMessage.value.trim() || isSending.value) return
  
  const userMessage = {
    id: 'user-' + Date.now(),
    content: inputMessage.value,
    isUser: true,
    timestamp: new Date().toISOString()
  }
  
  messages.value.push(userMessage)
  const query = inputMessage.value
  inputMessage.value = ''
  
  // 滚动到底部
  scrollToBottom()
  
  try {
    await sendToDifyAPI(query)
  } catch (error) {
    console.error('发送消息失败:', error)
    ElMessage.error('发送消息失败: ' + error.message)
  }
}

const sendToDifyAPI = async (query) => {
  if (!settings.value.apiKey || !currentAgent.value?.difyUrl) {
    ElMessage.error('请先配置API密钥和Dify URL')
    return
  }
  
  isSending.value = true
  isTyping.value = true
  
  try {
    const requestBody = {
      inputs: {},
      query: query,
      response_mode: 'streaming',
      user: settings.value.userId,
      conversation_id: currentConversationId.value || undefined
    }
    
    if (settings.value.debugMode) {
      console.log('🚀 发送请求到Dify API:', {
        url: `${settings.value.apiBase}/chat-messages`,
        body: requestBody
      })
    }
    
    // 创建EventSource进行流式请求
    const url = new URL(`${settings.value.apiBase}/chat-messages`)
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.value.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })
    
    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status} ${response.statusText}`)
    }
    
    // 处理流式响应
    await handleStreamResponse(response)
    
  } catch (error) {
    console.error('❌ Dify API请求失败:', error)
    throw error
  } finally {
    isSending.value = false
    isTyping.value = false
  }
}

const handleStreamResponse = async (response) => {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  
  let assistantMessage = {
    id: 'assistant-' + Date.now(),
    content: '',
    isUser: false,
    timestamp: new Date().toISOString(),
    isStreaming: true
  }
  
  messages.value.push(assistantMessage)
  
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n')
      
      for (const line of lines) {
        if (line.trim() === '') continue
        
        try {
          // 解析SSE格式
          if (line.startsWith('data: ')) {
            const jsonData = line.substring(6).trim()
            if (jsonData === '[DONE]') {
              assistantMessage.isStreaming = false
              break
            }
            
            const data = JSON.parse(jsonData)
            await handleDifyEvent(data, assistantMessage)
          }
        } catch (parseError) {
          console.warn('解析SSE行失败:', line, parseError)
        }
      }
    }
  } catch (error) {
    console.error('流式响应处理失败:', error)
    assistantMessage.content += '\n\n[错误: 响应处理失败]'
  } finally {
    assistantMessage.isStreaming = false
    lastAssistantMessage.value = assistantMessage
    
    // 分析Answer并触发动态渲染
    if (settings.value.enableDynamicRender) {
      analyzeAndRender(assistantMessage)
    }
    
    scrollToBottom()
  }
}

const handleDifyEvent = async (data, assistantMessage) => {
  if (settings.value.debugMode) {
    console.log('📨 Dify事件:', data)
  }
  
  switch (data.event) {
    case 'message':
      // 完整消息
      if (data.answer) {
        assistantMessage.content = data.answer
        currentConversationId.value = data.conversation_id
        currentMessageId.value = data.message_id
      }
      break
      
    case 'agent_message':
      // AI助手消息 - 这是我们要特别处理的事件
      if (data.answer) {
        assistantMessage.content += data.answer
        currentConversationId.value = data.conversation_id
        currentMessageId.value = data.message_id
        
        // 实时更新UI
        await nextTick()
        scrollToBottom()
      }
      break
      
    case 'message_file':
      // 文件消息
      console.log('文件消息:', data)
      break
      
    case 'agent_thought':
      // Agent思考过程
      if (settings.value.debugMode) {
        console.log('🤔 Agent思考:', data.thought)
      }
      break
      
    case 'message_replace':
      // 消息替换
      if (data.answer) {
        assistantMessage.content = data.answer
      }
      break
      
    case 'error':
      // 错误处理
      console.error('Dify API错误:', data)
      assistantMessage.content += '\n\n[错误: ' + (data.message || '未知错误') + ']'
      break
      
    case 'message_end':
      // 消息结束
      assistantMessage.isStreaming = false
      if (data.metadata) {
        assistantMessage.metadata = data.metadata
      }
      break
      
    default:
      if (settings.value.debugMode) {
        console.log('未处理的事件类型:', data.event, data)
      }
  }
}

const analyzeAnswerType = (content) => {
  if (!content) return 'default'
  
  // 基于内容分析渲染类型
  if (content.includes('```chart') || content.includes('数据图表') || /图表|chart/i.test(content)) {
    return 'chart'
  }
  
  if (content.includes('```table') || content.includes('表格') || /\|.*\|.*\|/m.test(content)) {
    return 'table'
  }
  
  if (content.includes('```card') || content.includes('卡片') || /卡片|card/i.test(content)) {
    return 'card'
  }
  
  if (content.includes('```list') || content.includes('列表') || /^\s*[-*+]\s/m.test(content)) {
    return 'list'
  }
  
  if (content.includes('```form') || content.includes('表单') || /表单|form/i.test(content)) {
    return 'form'
  }
  
  return 'default'
}

const analyzeAndRender = (message) => {
  // 解析Answer中的特定格式，提取渲染数据
  const content = message.content
  
  // 尝试提取结构化数据
  const codeBlockRegex = /```(\w+)\n([\s\S]*?)```/g
  let match
  
  while ((match = codeBlockRegex.exec(content)) !== null) {
    const [, type, data] = match
    
    try {
      if (type === 'json') {
        currentRenderData.value = JSON.parse(data)
      } else if (type === 'chart') {
        currentRenderData.value = { type: 'chart', config: JSON.parse(data) }
      } else if (type === 'table') {
        currentRenderData.value = { type: 'table', config: JSON.parse(data) }
      }
    } catch (e) {
      console.warn('解析渲染数据失败:', e)
    }
  }
  
  // 如果没有找到结构化数据，创建默认渲染数据
  if (!currentRenderData.value) {
    currentRenderData.value = {
      type: 'default',
      content: content,
      analysis: analyzeAnswerType(content)
    }
  }
}

const handleDynamicAction = (action) => {
  console.log('动态渲染动作:', action)
  // 处理来自动态渲染组件的动作
}

const formatMessage = (content) => {
  // 简单的Markdown格式化
  return content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}

const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleTimeString()
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

const clearConversation = () => {
  messages.value = []
  currentConversationId.value = null
  currentMessageId.value = null
  lastAssistantMessage.value = null
  currentRenderData.value = null
  ElMessage.success('对话已清空')
}

const toggleDynamicPanel = () => {
  showDynamicPanel.value = !showDynamicPanel.value
}

const saveSettings = () => {
  localStorage.setItem('dify-chat-settings', JSON.stringify(settings.value))
  showSettings.value = false
  ElMessage.success('设置已保存')
}

const loadSettings = () => {
  const saved = localStorage.getItem('dify-chat-settings')
  if (saved) {
    try {
      Object.assign(settings.value, JSON.parse(saved))
    } catch (e) {
      console.warn('加载设置失败:', e)
    }
  }
}

// 初始化
onMounted(async () => {
  const agentId = route.params.id
  
  try {
    // 加载设置
    loadSettings()
    
    // 获取Agent信息
    await agentStore.fetchAgents()
    currentAgent.value = agentStore.agents.find(agent => agent.id == agentId)
    
    if (!currentAgent.value) {
      ElMessage.error('应用不存在')
      return
    }
    
    console.log('✅ Agent加载成功:', currentAgent.value)
    
  } catch (error) {
    console.error('❌ 初始化失败:', error)
    ElMessage.error('初始化失败')
  }
})

onUnmounted(() => {
  if (eventSource.value) {
    eventSource.value.close()
  }
})
</script>

<style scoped lang="scss">
.agent-chat-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

// 头部样式
.chat-header {
  background: white;
  border-bottom: 1px solid #e4e7ed;
  flex-shrink: 0;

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
        background: var(--el-color-primary);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
      }

      .agent-details {
        h3 {
          margin: 0 0 0.25rem 0;
          color: #333;
        }

        p {
          margin: 0;
          color: #666;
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

  .chat-layout {
    display: flex;
    height: 100%;
    gap: 1rem;
  }
}

// A部分：聊天区域
.chat-section {
  flex: 1;
  background: white;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &.full-width {
    flex: 1;
  }

  .chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
    
    .message-item {
      margin-bottom: 1rem;

      &.user-message {
        .message-content {
          background: var(--el-color-primary);
          color: white;
          margin-left: 20%;
          border-radius: 18px 18px 4px 18px;
        }
      }

      &.assistant-message {
        .message-content {
          background: #f5f7fa;
          margin-right: 20%;
          border-radius: 18px 18px 18px 4px;
        }
      }

      .message-content {
        padding: 1rem;
        max-width: 80%;

        .message-text {
          margin-bottom: 0.5rem;
          line-height: 1.5;
        }

        .message-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.8rem;
          opacity: 0.7;

          .streaming-indicator {
            color: var(--el-color-primary);
            font-weight: 500;
          }
        }
      }
    }

    .typing-indicator {
      display: flex;
      align-items: center;
      padding: 1rem;
      margin-right: 20%;

      .typing-dots {
        display: flex;
        gap: 0.25rem;

        span {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #ccc;
          animation: typing 1.4s infinite;

          &:nth-child(1) { animation-delay: 0ms; }
          &:nth-child(2) { animation-delay: 200ms; }
          &:nth-child(3) { animation-delay: 400ms; }
        }
      }
    }
  }

  .chat-input-area {
    border-top: 1px solid #e4e7ed;
    padding: 1rem;

    .input-wrapper {
      display: flex;
      gap: 1rem;
      align-items: flex-end;
      
      .message-input {
        flex: 1;
        
        :deep(.el-textarea__inner) {
          resize: none;
        }
      }
      
      .send-button {
        flex-shrink: 0;
        height: 40px;
      }
    }
  }
}

// B部分：动态渲染面板
.dynamic-panel {
  width: 400px;
  background: white;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    border-bottom: 1px solid #e4e7ed;

    h4 {
      margin: 0;
      color: #333;
    }
  }

  .panel-content {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
  }
}

// 动画
@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-10px);
  }
}

// 响应式设计
@media (max-width: 768px) {
  .chat-layout {
    flex-direction: column;
  }
  
  .dynamic-panel {
    width: 100%;
    height: 300px;
  }
  
  .chat-section {
    &.full-width {
      height: calc(100vh - 200px);
    }
  }
}
</style> 
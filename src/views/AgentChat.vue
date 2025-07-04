<template>
  <div class="agent-chat-page">
    <!-- 顶部导航 -->
    <header class="chat-header">
      <div class="container">
        <div class="header-content">
          <div class="back-button">
            <el-button @click="$router.back()" :icon="ArrowLeft">返回</el-button>
          </div>
          <div class="agent-info" v-if="currentAgent">
            <div class="agent-icon">{{ currentAgent.icon }}</div>
            <div class="agent-details">
              <h3>{{ currentAgent.name }}</h3>
              <p>{{ currentAgent.description }}</p>
            </div>
          </div>
          <div class="chat-actions">
            <el-button @click="clearChat" :icon="Delete">清空对话</el-button>
            <el-button @click="showSettings = true" :icon="Setting">设置</el-button>
          </div>
        </div>
      </div>
    </header>

    <!-- 主要聊天区域 -->
    <main class="chat-main">
      <div class="container">
        <div class="chat-layout">
          <!-- 聊天区域 -->
          <div class="chat-section">
            <!-- Dify Chat iframe 容器 -->
            <div v-if="!showCustomChat" class="dify-iframe-container">
              <iframe
                ref="difyIframe"
                :src="currentAgent?.difyUrl"
                style="width: 100%; height: 100%; min-height: 700px"
                frameborder="0"
                allow="microphone"
                @load="onIframeLoad"
              ></iframe>
            </div>
            
            <!-- 自定义聊天界面 -->
            <div v-if="showCustomChat" class="custom-chat">
              <div class="chat-messages" ref="messagesContainer">
                <div 
                  v-for="message in messages" 
                  :key="message.id"
                  class="message"
                  :class="{ 'user-message': message.isUser, 'bot-message': !message.isUser }"
                >
                  <div class="message-content">
                    <div class="message-text">{{ message.content }}</div>
                    <div class="message-time">{{ formatTime(message.timestamp) }}</div>
                  </div>
                </div>
              </div>
              
              <div class="chat-input">
                <el-input 
                  v-model="inputMessage"
                  type="textarea"
                  :rows="3"
                  placeholder="输入您的问题..."
                  @keydown.ctrl.enter="sendMessage"
                >
                  <template #append>
                    <el-button type="primary" @click="sendMessage" :loading="sending">
                      发送
                    </el-button>
                  </template>
                </el-input>
              </div>
            </div>
          </div>

          <!-- 侧边栏：AI响应处理 -->
          <aside class="response-panel" v-if="showResponsePanel">
            <div class="panel-header">
              <h4>AI响应处理</h4>
              <el-button text @click="showResponsePanel = false" :icon="Close"></el-button>
            </div>
            
            <div class="panel-content">
              <!-- 最近的AI响应 -->
              <div class="latest-response" v-if="latestResponse">
                <h5>
                  最新响应
                  <span v-if="latestResponse.isStreaming" class="streaming-indicator">🌊 流式传输中</span>
                </h5>
                <div class="response-content">
                  <p>{{ latestResponse.content }}</p>
                  <div class="response-meta" v-if="latestResponse.streamInfo || latestResponse.chunkCount">
                    <span v-if="latestResponse.chunkCount" class="chunk-info">
                      数据块: {{ latestResponse.chunkCount }}
                    </span>
                    <span v-if="latestResponse.streamInfo" class="stream-meta">
                      流时长: {{ Math.round(latestResponse.streamInfo.streamDuration) }}ms
                    </span>
                  </div>
                  <div class="response-actions">
                    <el-button size="small" @click="copyResponse">复制</el-button>
                    <el-button size="small" @click="exportResponse">导出</el-button>
                    <el-button size="small" @click="processResponse">处理</el-button>
                  </div>
                </div>
              </div>

              <!-- 响应统计 -->
              <div class="response-stats">
                <h5>对话统计</h5>
                <div class="stats-grid">
                  <div class="stat-item">
                    <span class="stat-label">消息总数</span>
                    <span class="stat-value">{{ messageStats.total }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">用户消息</span>
                    <span class="stat-value">{{ messageStats.userMessages }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">AI回复数</span>
                    <span class="stat-value">{{ messageStats.botResponses }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">会话时长</span>
                    <span class="stat-value">{{ sessionDuration }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">平均响应</span>
                    <span class="stat-value">{{ 
                      messageStats.averageResponseTime > 0 
                        ? Math.round(messageStats.averageResponseTime) + 'ms' 
                        : '-' 
                    }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">捕获数据</span>
                    <span class="stat-value">{{ allCapturedData.length }}</span>
                  </div>
                </div>
              </div>

              <!-- 流式数据状态 -->
              <div class="stream-status" v-if="streamingData.isStreaming">
                <h5>🌊 流式数据状态</h5>
                <div class="stream-info">
                  <div class="stream-item">
                    <span class="stream-label">流ID:</span>
                    <span class="stream-value">{{ streamingData.currentStreamId }}</span>
                  </div>
                  <div class="stream-item">
                    <span class="stream-label">数据块:</span>
                    <span class="stream-value">{{ streamingData.streamChunks.length }}</span>
                  </div>
                  <div class="stream-item">
                    <span class="stream-label">累积长度:</span>
                    <span class="stream-value">{{ streamingData.accumulatedContent.length }}</span>
                  </div>
                  <div class="stream-item">
                    <span class="stream-label">流时长:</span>
                    <span class="stream-value">{{ 
                      streamingData.streamStartTime 
                        ? Math.round((Date.now() - streamingData.streamStartTime) / 1000) + 's'
                        : '-'
                    }}</span>
                  </div>
                </div>
              </div>

              <!-- 数据监听状态 -->
              <div class="data-capture-status">
                <h5>数据监听状态</h5>
                <div class="status-info">
                  <div class="status-item">
                    <span class="status-label">对话ID:</span>
                    <span class="status-value">{{ conversationId || '未获取' }}</span>
                  </div>
                  <div class="status-item">
                    <span class="status-label">监听状态:</span>
                    <span class="status-value" :class="settings.captureAllMessages ? 'active' : 'inactive'">
                      {{ settings.captureAllMessages ? '✅ 活跃' : '❌ 关闭' }}
                    </span>
                  </div>
                  <div class="status-item">
                    <span class="status-label">流状态:</span>
                    <span class="status-value" :class="streamingData.isStreaming ? 'streaming' : 'idle'">
                      {{ streamingData.isStreaming ? '🌊 流式传输中' : '💤 空闲' }}
                    </span>
                  </div>
                  <div class="status-item">
                    <span class="status-label">最后捕获:</span>
                    <span class="status-value">{{ 
                      allCapturedData.length > 0 
                        ? formatTime(allCapturedData[allCapturedData.length - 1].timestamp) 
                        : '无数据' 
                    }}</span>
                  </div>
                </div>
              </div>

              <!-- 快速操作 -->
              <div class="quick-actions">
                <h5>快速操作</h5>
                <div class="actions-grid">
                  <el-button size="small" @click="saveConversation">保存对话</el-button>
                  <el-button size="small" @click="shareConversation">分享对话</el-button>
                  <el-button size="small" @click="downloadReport">下载报告</el-button>
                  <el-button size="small" @click="exportCapturedData" v-if="settings.enableDataExport">
                    导出数据
                  </el-button>
                  <el-button size="small" @click="clearCapturedData" type="danger">
                    清空数据
                  </el-button>
                </div>
              </div>

              <!-- 实时数据展示 -->
              <div class="real-time-data" v-if="allCapturedData.length > 0">
                <h5>实时数据流</h5>
                <div class="data-stream">
                  <div 
                    v-for="item in allCapturedData.slice(-5)" 
                    :key="item.id"
                    class="data-item"
                  >
                    <div class="data-time">{{ formatTime(item.timestamp) }}</div>
                    <div class="data-type">{{ item.type }}</div>
                    <div class="data-preview">
                      {{ JSON.stringify(item.data).substring(0, 50) }}...
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>

    <!-- 设置对话框 -->
    <el-dialog v-model="showSettings" title="聊天设置" width="600px">
      <el-form :model="settings" label-width="120px">
        <el-form-item label="显示模式">
          <el-radio-group v-model="settings.displayMode">
            <el-radio label="widget">Dify Widget</el-radio>
            <el-radio label="custom">自定义界面</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="响应面板">
          <el-switch v-model="settings.showResponsePanel"></el-switch>
        </el-form-item>
        <el-form-item label="自动滚动">
          <el-switch v-model="settings.autoScroll"></el-switch>
        </el-form-item>
        <el-form-item label="数据监听">
          <el-switch v-model="settings.captureAllMessages"></el-switch>
          <div class="form-item-tip">开启后将捕获所有来自Dify的消息数据</div>
        </el-form-item>
        <el-form-item label="数据导出">
          <el-switch v-model="settings.enableDataExport"></el-switch>
          <div class="form-item-tip">开启后可导出捕获的数据</div>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="applySettings">应用设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAgentStore } from '@/stores/agent'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Delete, Setting, Close } from '@element-plus/icons-vue'

const route = useRoute()
const agentStore = useAgentStore()

// 数据
const currentAgent = ref(null)
const showSettings = ref(false)
const showCustomChat = ref(false)
const showResponsePanel = ref(true)
const messages = ref([])
const inputMessage = ref('')
const sending = ref(false)
const latestResponse = ref(null)
const messagesContainer = ref(null)
const sessionStartTime = ref(Date.now())
const difyIframe = ref(null)
const conversationId = ref(null)
const allCapturedData = ref([])
const messageStats = ref({
  total: 0,
  userMessages: 0,
  botResponses: 0,
  averageResponseTime: 0,
  totalResponseTime: 0
})
const userInputTimestamps = ref([])
const streamingData = ref({
  isStreaming: false,
  currentStreamId: null,
  streamChunks: [],
  streamStartTime: null,
  accumulatedContent: ''
})

const settings = ref({
  displayMode: 'widget',
  showResponsePanel: true,
  autoScroll: true,
  captureAllMessages: true,
  enableDataExport: true
})

// 计算属性
const sessionDuration = computed(() => {
  const duration = Date.now() - sessionStartTime.value
  const minutes = Math.floor(duration / 60000)
  const seconds = Math.floor((duration % 60000) / 1000)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
})

// 方法
const onIframeLoad = () => {
  console.log('📱 Dify iframe 加载完成')
  
  // 确保消息监听器已设置（防止重复添加）
  window.removeEventListener('message', handleIframeMessage)
  window.addEventListener('message', handleIframeMessage)
  
  console.log('🔊 iframe 消息监听器已重新设置')
}

const handleIframeMessage = (event) => {
  console.log('📨 收到来自 Dify 的消息:', event.data)

  try {
    const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
    
    // 捕获所有类型的消息
    captureMessageData(data)
    
    // 根据消息类型处理
    switch (data.type) {
      case 'message':
        handleChatMessage(data.payload)
        break
      case 'conversation_start':
        handleConversationStart()
        break
      case 'conversation_end':
        handleConversationEnd()
        break
      case 'bot_response':
        handleBotResponse(data.payload)
        break
      case 'user_input':
        handleUserInput(data.payload)
        break
      case 'conversation_id':
        handleConversationId(data.payload)
        break
      case 'feedback':
        handleFeedback(data.payload)
        break
      // 处理流式数据
      case 'stream_start':
        handleStreamStart(data.payload)
        break
      case 'stream_chunk':
      case 'chunk':
        handleStreamChunk(data.payload)
        break
      case 'stream_end':
      case 'stream_finish':
        handleStreamEnd(data.payload)
        break
      case 'agent_thought':
        handleAgentThought(data.payload)
        break
      case 'text_chunk':
        handleTextChunk(data.payload)
        break
      case 'text_replace':
        handleTextReplace(data.payload)
        break
      default:
        console.log('未处理的消息类型:', data.type, data)
        // 尝试检测是否为流式数据
        detectStreamingData(data)
    }
  } catch (error) {
    console.warn('解析 iframe 消息失败:', error)
    // 即使解析失败，也尝试捕获原始数据
    captureMessageData(event.data)
  }
}

const handleChatMessage = (messageData) => {
  const { content, isUser, timestamp } = messageData
  
  // 添加消息到本地记录
  const message = {
    id: Date.now() + Math.random(),
    content,
    isUser: isUser || false,
    timestamp: timestamp ? new Date(timestamp) : new Date()
  }
  
  messages.value.push(message)
  
  console.log('💬 新消息已记录:', message)

  // 如果是AI响应，更新最新响应
  if (!message.isUser) {
    latestResponse.value = {
      content: message.content,
      timestamp: message.timestamp
    }
    
    console.log('🤖 AI响应已捕获:', message.content)
  }

  // 自动滚动到底部
  if (settings.value.autoScroll) {
    scrollToBottom()
  }
}

const handleConversationStart = () => {
  sessionStartTime.value = Date.now()
  messages.value = []
  console.log('🚀 对话开始')
}

const handleConversationEnd = () => {
  console.log('🏁 对话结束')
}

// 新增的数据处理函数
const captureMessageData = (data) => {
  if (!settings.value.captureAllMessages) return
  
  const capturedMessage = {
    id: Date.now() + Math.random(),
    timestamp: new Date().toISOString(),
    type: data.type || 'unknown',
    data: data,
    conversationId: conversationId.value,
    agentId: currentAgent.value?.id
  }
  
  allCapturedData.value.push(capturedMessage)
  
  // 保持最近1000条消息
  if (allCapturedData.value.length > 1000) {
    allCapturedData.value = allCapturedData.value.slice(-1000)
  }
  
  console.log('📊 数据已捕获:', capturedMessage)
}

const handleBotResponse = (payload) => {
  console.log('🤖 AI响应:', payload)
  
  // 计算响应时间
  if (userInputTimestamps.value.length > 0) {
    const lastUserInput = userInputTimestamps.value[userInputTimestamps.value.length - 1]
    const responseTime = Date.now() - lastUserInput
    
    messageStats.value.totalResponseTime += responseTime
    messageStats.value.botResponses += 1
    messageStats.value.averageResponseTime = messageStats.value.totalResponseTime / messageStats.value.botResponses
    
    console.log('⏱️ 响应时间:', responseTime + 'ms')
  }
  
  // 更新最新响应
  latestResponse.value = {
    content: payload.content || payload.text || JSON.stringify(payload),
    timestamp: new Date().toISOString(),
    responseTime: messageStats.value.averageResponseTime,
    conversationId: conversationId.value
  }
  
  // 添加到消息列表
  const message = {
    id: Date.now() + Math.random(),
    content: payload.content || payload.text || JSON.stringify(payload),
    isUser: false,
    timestamp: new Date().toISOString(),
    metadata: payload
  }
  
  messages.value.push(message)
  messageStats.value.total += 1
  
  // 自动滚动
  if (settings.value.autoScroll) {
    scrollToBottom()
  }
}

const handleUserInput = (payload) => {
  console.log('👤 用户输入:', payload)
  
  // 记录输入时间戳
  userInputTimestamps.value.push(Date.now())
  
  // 保持最近50个时间戳
  if (userInputTimestamps.value.length > 50) {
    userInputTimestamps.value = userInputTimestamps.value.slice(-50)
  }
  
  // 添加到消息列表
  const message = {
    id: Date.now() + Math.random(),
    content: payload.content || payload.text || JSON.stringify(payload),
    isUser: true,
    timestamp: new Date().toISOString(),
    metadata: payload
  }
  
  messages.value.push(message)
  messageStats.value.total += 1
  messageStats.value.userMessages += 1
  
  // 自动滚动
  if (settings.value.autoScroll) {
    scrollToBottom()
  }
}

const handleConversationId = (payload) => {
  conversationId.value = payload.id || payload
  console.log('💬 对话ID:', conversationId.value)
}

const handleFeedback = (payload) => {
  console.log('👍 用户反馈:', payload)
  
  // 可以在这里处理用户对AI响应的反馈
  const feedbackData = {
    conversationId: conversationId.value,
    messageId: payload.messageId,
    rating: payload.rating,
    feedback: payload.feedback,
    timestamp: new Date().toISOString()
  }
  
  // 存储反馈数据
  captureMessageData({
    type: 'feedback',
    payload: feedbackData
  })
}

// 流式数据处理函数
const handleStreamStart = (payload) => {
  console.log('🌊 流式响应开始:', payload)
  
  streamingData.value.isStreaming = true
  streamingData.value.currentStreamId = payload.id || payload.messageId || Date.now()
  streamingData.value.streamChunks = []
  streamingData.value.streamStartTime = Date.now()
  streamingData.value.accumulatedContent = ''
  
  // 记录流开始时间用于响应时间计算
  if (userInputTimestamps.value.length > 0) {
    const lastUserInput = userInputTimestamps.value[userInputTimestamps.value.length - 1]
    streamingData.value.userInputTime = lastUserInput
  }
  
  captureMessageData({
    type: 'stream_start',
    payload: payload,
    streamId: streamingData.value.currentStreamId
  })
}

const handleStreamChunk = (payload) => {
  if (!streamingData.value.isStreaming) {
    console.warn('收到流数据块但流未开始:', payload)
    return
  }
  
  console.log('📦 流数据块:', payload)
  
  // 提取文本内容
  const content = payload.content || payload.text || payload.data || ''
  const delta = payload.delta || payload.diff || content
  
  // 累积内容
  if (delta) {
    streamingData.value.accumulatedContent += delta
  } else if (content) {
    streamingData.value.accumulatedContent = content
  }
  
  // 保存数据块
  const chunk = {
    id: Date.now() + Math.random(),
    content: delta || content,
    timestamp: new Date().toISOString(),
    chunkIndex: streamingData.value.streamChunks.length,
    streamId: streamingData.value.currentStreamId
  }
  
  streamingData.value.streamChunks.push(chunk)
  
  // 更新实时显示的最新响应
  if (streamingData.value.accumulatedContent) {
    latestResponse.value = {
      content: streamingData.value.accumulatedContent,
      timestamp: new Date().toISOString(),
      isStreaming: true,
      streamId: streamingData.value.currentStreamId,
      chunkCount: streamingData.value.streamChunks.length
    }
  }
  
  captureMessageData({
    type: 'stream_chunk',
    payload: chunk,
    streamId: streamingData.value.currentStreamId,
    accumulatedLength: streamingData.value.accumulatedContent.length
  })
  
  // 自动滚动
  if (settings.value.autoScroll) {
    scrollToBottom()
  }
}

const handleStreamEnd = (payload) => {
  if (!streamingData.value.isStreaming) {
    console.warn('收到流结束但流未开始:', payload)
    return
  }
  
  console.log('🏁 流式响应结束:', payload)
  
  // 计算完整的响应时间
  const streamDuration = Date.now() - streamingData.value.streamStartTime
  let responseTime = streamDuration
  
  if (streamingData.value.userInputTime) {
    responseTime = streamingData.value.streamStartTime - streamingData.value.userInputTime + streamDuration
  }
  
  // 更新统计数据
  messageStats.value.totalResponseTime += responseTime
  messageStats.value.botResponses += 1
  messageStats.value.averageResponseTime = messageStats.value.totalResponseTime / messageStats.value.botResponses
  
  console.log('⏱️ 流式响应时间:', responseTime + 'ms', `(${streamingData.value.streamChunks.length}个块)`)
  
  // 创建完整的消息记录
  const completeMessage = {
    id: streamingData.value.currentStreamId,
    content: streamingData.value.accumulatedContent,
    isUser: false,
    timestamp: new Date().toISOString(),
    streamInfo: {
      chunkCount: streamingData.value.streamChunks.length,
      streamDuration: streamDuration,
      totalResponseTime: responseTime,
      chunks: streamingData.value.streamChunks.map(chunk => ({
        content: chunk.content,
        timestamp: chunk.timestamp
      }))
    }
  }
  
  messages.value.push(completeMessage)
  messageStats.value.total += 1
  
  // 更新最终响应
  latestResponse.value = {
    content: streamingData.value.accumulatedContent,
    timestamp: new Date().toISOString(),
    responseTime: responseTime,
    conversationId: conversationId.value,
    isStreaming: false,
    streamInfo: completeMessage.streamInfo
  }
  
  captureMessageData({
    type: 'stream_end',
    payload: {
      ...payload,
      finalContent: streamingData.value.accumulatedContent,
      chunkCount: streamingData.value.streamChunks.length,
      streamDuration: streamDuration,
      responseTime: responseTime
    },
    streamId: streamingData.value.currentStreamId
  })
  
  // 重置流状态
  streamingData.value.isStreaming = false
  streamingData.value.currentStreamId = null
  streamingData.value.streamChunks = []
  streamingData.value.accumulatedContent = ''
  streamingData.value.streamStartTime = null
  streamingData.value.userInputTime = null
}

const handleAgentThought = (payload) => {
  console.log('🤔 AI思考过程:', payload)
  
  captureMessageData({
    type: 'agent_thought',
    payload: payload
  })
}

const handleTextChunk = (payload) => {
  console.log('📝 文本块:', payload)
  
  // 如果没有活跃的流，开始一个新流
  if (!streamingData.value.isStreaming) {
    handleStreamStart({ id: 'text_stream_' + Date.now() })
  }
  
  handleStreamChunk(payload)
}

const handleTextReplace = (payload) => {
  console.log('🔄 文本替换:', payload)
  
  if (streamingData.value.isStreaming) {
    // 替换累积的内容
    streamingData.value.accumulatedContent = payload.content || payload.text || ''
    
    // 更新最新响应
    latestResponse.value = {
      content: streamingData.value.accumulatedContent,
      timestamp: new Date().toISOString(),
      isStreaming: true,
      streamId: streamingData.value.currentStreamId
    }
  }
  
  captureMessageData({
    type: 'text_replace',
    payload: payload
  })
}

const detectStreamingData = (data) => {
  // 尝试检测是否为流式数据的其他格式
  if (data.delta || data.content || data.text) {
    console.log('🔍 检测到可能的流式数据:', data)
    
    // 如果包含增量内容，当作流数据处理
    if (data.delta || (data.content && streamingData.value.isStreaming)) {
      handleStreamChunk(data)
    } else if (data.content || data.text) {
      // 可能是完整的消息
      handleBotResponse(data)
    }
  }
}

const sendMessage = () => {
  if (!inputMessage.value.trim()) return
  
  sending.value = true
  
  try {
    // 发送消息到 Dify iframe
    if (difyIframe.value?.contentWindow) {
      difyIframe.value.contentWindow.postMessage({
        type: 'send_message',
        content: inputMessage.value
      }, '*')
      
      console.log('📤 发送消息到 Dify:', inputMessage.value)
    }
    
    // 手动添加用户消息到记录（如果 Dify 不会自动发送）
    handleChatMessage({
      content: inputMessage.value,
      isUser: true,
      timestamp: new Date().toISOString()
    })
    
    inputMessage.value = ''
  } catch (error) {
    console.error('发送消息失败:', error)
    ElMessage.error('发送消息失败')
  } finally {
    sending.value = false
  }
}

const clearChat = () => {
  messages.value = []
  latestResponse.value = null
  
  // 重置流状态
  streamingData.value = {
    isStreaming: false,
    currentStreamId: null,
    streamChunks: [],
    streamStartTime: null,
    accumulatedContent: '',
    userInputTime: null
  }
  
  // 向 Dify iframe 发送清空对话消息
  if (difyIframe.value?.contentWindow) {
    difyIframe.value.contentWindow.postMessage({
      type: 'clear_conversation'
    }, '*')
  }
  
  // 重置会话时间
  sessionStartTime.value = Date.now()
  
  console.log('🧹 对话已清空')
  ElMessage.success('对话已清空')
}

const applySettings = () => {
  showCustomChat.value = settings.value.displayMode === 'custom'
  showResponsePanel.value = settings.value.showResponsePanel
  showSettings.value = false
  ElMessage.success('设置已应用')
}

const scrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const formatTime = (timestamp) => {
  if (!timestamp) return '-'
  const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp)
  return date.toLocaleTimeString()
}

const copyResponse = () => {
  if (latestResponse.value) {
    navigator.clipboard.writeText(latestResponse.value.content)
    ElMessage.success('已复制到剪贴板')
  }
}

const exportResponse = () => {
  ElMessage.info('导出功能开发中')
}

const processResponse = () => {
  ElMessage.info('响应处理功能开发中')
}

const saveConversation = () => {
  ElMessage.info('保存对话功能开发中')
}

const shareConversation = () => {
  ElMessage.info('分享对话功能开发中')
}

const downloadReport = () => {
  try {
    const reportData = {
      conversationInfo: {
        id: conversationId.value,
        agentId: currentAgent.value?.id,
        agentName: currentAgent.value?.name,
        startTime: new Date(sessionStartTime.value).toISOString(),
        endTime: new Date().toISOString(),
        duration: sessionDuration.value
      },
      statistics: {
        totalMessages: messageStats.value.total,
        userMessages: messageStats.value.userMessages,
        botResponses: messageStats.value.botResponses,
        averageResponseTime: Math.round(messageStats.value.averageResponseTime),
        totalResponseTime: messageStats.value.totalResponseTime
      },
      messages: messages.value,
      allCapturedData: allCapturedData.value
    }
    
    const dataStr = JSON.stringify(reportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `chat-report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    URL.revokeObjectURL(url)
    ElMessage.success('报告已下载')
  } catch (error) {
    console.error('下载报告失败:', error)
    ElMessage.error('下载报告失败')
  }
}

const exportCapturedData = () => {
  try {
    const exportData = {
      exportTime: new Date().toISOString(),
      conversationId: conversationId.value,
      agentInfo: {
        id: currentAgent.value?.id,
        name: currentAgent.value?.name,
        description: currentAgent.value?.description
      },
      capturedMessages: allCapturedData.value,
      messageCount: allCapturedData.value.length
    }
    
    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `dify-data-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    URL.revokeObjectURL(url)
    ElMessage.success('数据已导出')
  } catch (error) {
    console.error('导出数据失败:', error)
    ElMessage.error('导出数据失败')
  }
}

const clearCapturedData = () => {
  allCapturedData.value = []
  messageStats.value = {
    total: 0,
    userMessages: 0,
    botResponses: 0,
    averageResponseTime: 0,
    totalResponseTime: 0
  }
  userInputTimestamps.value = []
  
  // 重置流状态
  streamingData.value = {
    isStreaming: false,
    currentStreamId: null,
    streamChunks: [],
    streamStartTime: null,
    accumulatedContent: '',
    userInputTime: null
  }
  
  ElMessage.success('已清空捕获的数据')
}

const simulateMessage = () => {
  ElMessage.warning('模拟功能已移除，请使用真实的 Dify 聊天功能')
}

// 初始化
onMounted(async () => {
  const agentId = route.params.id
  
  try {
    console.log('🎯 AgentChat: 开始加载应用', { agentId })
    
    // 从store中获取agent信息
    await agentStore.fetchAgents()
    currentAgent.value = agentStore.agents.find(agent => agent.id == agentId)
    
    if (!currentAgent.value) {
      ElMessage.error('应用不存在')
      return
    }

    console.log('✅ AgentChat: 应用加载成功', currentAgent.value)

    // 检查 Dify URL
    if (!currentAgent.value.difyUrl) {
      ElMessage.warning('该应用尚未配置 Dify URL')
      return
    }

    // 应用设置
    showCustomChat.value = settings.value.displayMode === 'custom'
    
    console.log('📱 AgentChat: iframe 模式已启用', { 
      difyUrl: currentAgent.value.difyUrl,
      showCustomChat: showCustomChat.value 
    })
    
    // 立即设置消息监听器
    window.addEventListener('message', handleIframeMessage)
    console.log('🔊 AgentChat: 消息监听器已设置')
    
  } catch (error) {
    console.error('❌ AgentChat: 加载应用失败', error)
    ElMessage.error('加载应用失败')
  }
})

onUnmounted(() => {
  // 清理事件监听
  window.removeEventListener('message', handleIframeMessage)
  console.log('🧹 AgentChat: 事件监听已清理')
})
</script>

<style scoped lang="scss">
.agent-chat-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

// 头部导航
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

      .agent-icon {
        font-size: 2.5rem;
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

    .chat-actions {
      display: flex;
      gap: 1rem;
    }
  }
}

// 主要聊天区域
.chat-main {
  flex: 1;
  overflow: hidden;
  padding: 1rem 0;

  .chat-layout {
    display: flex;
    height: 100%;
    gap: 1rem;
  }

  .chat-section {
    flex: 1;
    background: white;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
  }

  .dify-iframe-container {
    width: 100%;
    height: 100%;
    position: relative;
    
    iframe {
      border: none;
      border-radius: 8px;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    }
  }

  .custom-chat {
    height: 100%;
    display: flex;
    flex-direction: column;

    .chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;

      .message {
        margin-bottom: 1rem;

        &.user-message {
          .message-content {
            background: var(--primary-color);
            color: white;
            margin-left: 2rem;
          }
        }

        &.bot-message {
          .message-content {
            background: #f5f7fa;
            margin-right: 2rem;
          }
        }

        .message-content {
          padding: 1rem;
          border-radius: 8px;
          max-width: 80%;

          .message-text {
            margin-bottom: 0.5rem;
          }

          .message-time {
            font-size: 0.75rem;
            opacity: 0.7;
          }
        }
      }
    }

    .chat-input {
      padding: 1rem;
      border-top: 1px solid #e4e7ed;
    }
  }
}

// 响应面板
.response-panel {
  width: 300px;
  background: white;
  border-radius: 8px;
  display: flex;
  flex-direction: column;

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

    .latest-response {
      margin-bottom: 1.5rem;

      h5 {
        margin: 0 0 0.5rem 0;
        color: #333;
        font-size: 0.9rem;
      }

      .response-content {
        background: #f5f7fa;
        padding: 1rem;
        border-radius: 6px;

        p {
          margin: 0 0 1rem 0;
          font-size: 0.85rem;
          line-height: 1.5;
        }

        .response-actions {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
      }
    }

    .response-stats, .quick-actions {
      margin-bottom: 1.5rem;

      h5 {
        margin: 0 0 0.75rem 0;
        color: #333;
        font-size: 0.9rem;
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;

      .stat-item {
        text-align: center;
        padding: 0.75rem;
        background: #f5f7fa;
        border-radius: 6px;

        .stat-label {
          display: block;
          font-size: 0.75rem;
          color: #666;
          margin-bottom: 0.25rem;
        }

        .stat-value {
          font-weight: 600;
          color: var(--primary-color);
        }
      }
    }

    .actions-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }
  }
}

// 数据监听状态样式
.data-capture-status {
  margin-top: 1rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 0.5rem;
  border: 1px solid #e9ecef;
  
  h5 {
    margin-bottom: 0.75rem;
    color: #2c3e50;
  }
  
  .status-info {
    .status-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.25rem 0;
      font-size: 0.875rem;
      
      .status-label {
        color: #666;
        font-weight: 500;
      }
      
      .status-value {
        font-weight: 600;
        
        &.active {
          color: #10b981;
        }
        
        &.inactive {
          color: #ef4444;
        }
        
        &.streaming {
          color: #3b82f6;
          animation: pulse 2s infinite;
        }
        
        &.idle {
          color: #6b7280;
        }
      }
    }
  }
}

// 流式数据状态样式
.stream-status {
  margin-top: 1rem;
  padding: 1rem;
  background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%);
  border-radius: 0.5rem;
  border: 1px solid #0ea5e9;
  animation: streamGlow 3s ease-in-out infinite alternate;
  
  h5 {
    margin-bottom: 0.75rem;
    color: #0369a1;
    font-weight: 600;
  }
  
  .stream-info {
    .stream-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.25rem 0;
      font-size: 0.875rem;
      
      .stream-label {
        color: #0369a1;
        font-weight: 500;
      }
      
      .stream-value {
        font-weight: 600;
        color: #1e40af;
        font-family: monospace;
      }
    }
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

@keyframes streamGlow {
  0% {
    box-shadow: 0 0 5px rgba(14, 165, 233, 0.3);
  }
  100% {
    box-shadow: 0 0 20px rgba(14, 165, 233, 0.6);
  }
}

// 响应面板增强样式
.latest-response {
  .streaming-indicator {
    font-size: 0.75rem;
    color: #3b82f6;
    font-weight: 500;
    animation: pulse 2s infinite;
  }
  
  .response-meta {
    margin: 0.5rem 0;
    display: flex;
    gap: 1rem;
    font-size: 0.75rem;
    
    .chunk-info, .stream-meta {
      color: #6b7280;
      padding: 0.25rem 0.5rem;
      background: #f3f4f6;
      border-radius: 0.25rem;
      font-family: monospace;
    }
  }
}

// 实时数据流样式
.real-time-data {
  margin-top: 1rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 0.5rem;
  border: 1px solid #e9ecef;
  
  h5 {
    margin-bottom: 0.75rem;
    color: #2c3e50;
  }
  
  .data-stream {
    max-height: 200px;
    overflow-y: auto;
    
    .data-item {
      padding: 0.5rem;
      margin-bottom: 0.5rem;
      background: white;
      border-radius: 0.25rem;
      border: 1px solid #e9ecef;
      font-size: 0.75rem;
      
      .data-time {
        font-weight: 600;
        color: #10b981;
        margin-bottom: 0.25rem;
      }
      
      .data-type {
        color: #3b82f6;
        font-weight: 500;
        margin-bottom: 0.25rem;
      }
      
      .data-preview {
        color: #666;
        font-family: monospace;
        word-break: break-all;
      }
    }
  }
}

// 设置对话框样式
.form-item-tip {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: #666;
  line-height: 1.4;
}
</style> 
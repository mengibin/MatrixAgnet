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
      <div class="container" style="height: 100%;">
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
                <!-- 消息头像 -->
                <div class="message-avatar">
                  <template v-if="message.isUser">
                    👤
                  </template>
                  <template v-else>
                    🤖
                  </template>
                </div>
                
                <!-- 消息包装器 -->
                <div class="message-wrapper">
                  <div class="message-content" :class="{ 
                    'form-submit-message': message.isFormSubmit,
                    'error-message': message.isError,
                    'needs-input': message.needsInput,
                    'is-done': message.isDone
                  }">
                    <div class="message-text" v-html="formatMessage(message.content)"></div>
                    
                    <!-- 表单提交数据预览 -->
                    <div v-if="message.isFormSubmit && message.formData" class="form-data-preview">
                      <div class="form-data-header">📋 提交的数据:</div>
                      <div class="form-data-content">
                        <div 
                          v-for="(value, key) in message.formData" 
                          :key="key"
                          class="form-data-item"
                        >
                          <span class="data-key">{{ key }}:</span>
                          <span class="data-value">{{ value }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="message-meta">
                    <span class="message-time">{{ formatTime(message.timestamp) }}</span>
                    <span v-if="message.isStreaming" class="streaming-indicator">正在输入...</span>
                    <span v-if="message.isFormSubmit" class="form-submit-indicator">表单提交</span>
                    <span v-if="message.isError" class="error-indicator">错误</span>
                    <span v-if="message.needsInput" class="needs-input-indicator">需要输入</span>
                    <span v-if="message.isDone" class="done-indicator">已完成</span>
                  </div>
                </div>
              </div>
              
              <!-- 正在输入指示器 -->
              <div v-if="isTyping" class="typing-indicator">
                <div class="message-avatar">🤖</div>
                <div class="typing-content">
                  <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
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
                  :icon="Position"
                ></el-button>
              </div>
            </div>
          </section>

          <!-- B部分：动态渲染面板 -->
          <section v-if="showDynamicPanel" class="dynamic-panel">
            <div class="panel-header">
              <h4>显示与交互</h4>
              <div class="panel-controls">
                <span v-if="settings.debugMode && renderCards.length > 0" class="panel-status">
                  {{ renderCards.length }} 个卡片
                </span>
                <el-button 
                  v-if="renderCards.length > 1" 
                  text 
                  @click="clearAllCards" 
                  :icon="Delete" 
                  title="清空所有卡片"
                >
                  清空
                </el-button>
                <el-button text @click="toggleDynamicPanel" :icon="Close" title="隐藏面板"></el-button>
              </div>
            </div>
            
            <div class="panel-content">
              <!-- 空状态 -->
              <div v-if="renderCards.length === 0" class="empty-state">
                <el-empty description="暂无内容" />
              </div>
              
              <!-- 渲染卡片列表 -->
              <div v-else class="render-cards-container">
                <div 
                  v-for="(card, index) in renderCards" 
                  :key="card.id"
                  class="render-card"
                >
                  <!-- 卡片头部 -->
                  <div class="card-header">
                    <span class="card-title">
                      {{ card.title || `内容 #${index + 1}` }}
                    </span>
                    <span v-if="settings.debugMode" class="card-type">
                      {{ card.component?.name || 'DefaultRenderer' }}
                    </span>
                    <el-button 
                      text 
                      size="small" 
                      @click="removeCard(card.id)" 
                      :icon="Close" 
                      title="关闭卡片"
                    />
                  </div>
                  
                  <!-- 卡片内容 -->
                  <div class="card-content">
                    <component 
                      :is="card.component" 
                      :data="card.data"
                      :message="card.message"
                      :onClose="() => removeCard(card.id)"
                      @action="(action) => handleDynamicAction(action, card)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>

    <!-- 设置对话框 -->
    <el-dialog v-model="showSettings" title="聊天设置" width="500px">
      <el-form :model="settings" label-width="120px">
        <!-- 应用配置信息 -->
        <div v-if="currentAgent" class="app-config-info">
          <el-alert 
            title="应用配置信息" 
            type="info" 
            :closable="false"
            show-icon
          >
            <template #default>
              <div class="config-details">
                <p><strong>集成类型：</strong>{{ currentAgent.integrationType === 'api' ? 'API模式' : '嵌入模式' }}</p>
                <p v-if="currentAgent.apiKey"><strong>API密钥：</strong>{{ maskApiKey(currentAgent.apiKey) }}</p>
                <p v-if="currentAgent.difyApiUrl"><strong>API地址：</strong>{{ currentAgent.difyApiUrl }}</p>
                <p v-if="currentAgent.difyUsername"><strong>用户名：</strong>{{ currentAgent.difyUsername }}</p>
              </div>
            </template>
          </el-alert>
        </div>
        
        <!-- 个人设置 -->
        <div class="personal-settings">
          <el-divider>个人设置</el-divider>
          
          <el-form-item 
            label="API密钥" 
            v-if="!currentAgent?.apiKey"
          >
            <el-input 
              v-model="settings.apiKey" 
              placeholder="请输入Dify API密钥" 
              show-password
            ></el-input>
            <div class="form-help">应用未配置API密钥，需要手动输入</div>
          </el-form-item>
          
          <el-form-item 
            label="API地址" 
            v-if="!currentAgent?.difyApiUrl"
          >
            <el-input 
              v-model="settings.apiBase" 
              placeholder="请输入Dify API地址"
            ></el-input>
            <div class="form-help">应用未配置API地址，需要手动输入</div>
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
        </div>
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
import { ArrowLeft, Delete, Setting, Close, Position } from '@element-plus/icons-vue'

// 动态渲染组件
import DefaultRenderer from '@/components/renderers/DefaultRenderer.vue'
import ChartRenderer from '@/components/renderers/ChartRenderer.vue'
import TableRenderer from '@/components/renderers/TableRenderer.vue'
import CardRenderer from '@/components/renderers/CardRenderer.vue'
import ListRenderer from '@/components/renderers/ListRenderer.vue'
import FormRenderer from '@/components/renderers/FormRenderer.vue'
import InputRenderer from '@/components/renderers/InputRenderer.vue'
import DoneRenderer from '@/components/renderers/DoneRenderer.vue'

// 消息处理器
import { messageProcessor } from '@/utils/messageProcessor'
import { processStreamContent } from '@/utils/streamProcessor'
import { createDoubleBufferProcessor } from '@/utils/doubleBufferProcessor'

// 处理累积内容的函数（优化版）
const processAccumulatedContent = (content, previousDisplayLength = 0, debugMode = false) => {
  // 检查是否有代码块标记
  const codeBlockMatches = content.match(/```/g) || []
  const hasOpenCodeBlock = codeBlockMatches.length % 2 !== 0
  
  if (!hasOpenCodeBlock) {
    // 没有未闭合的代码块，处理并返回所有内容
    const jsonCodeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\}|\[[\s\S]*?\])\s*```/g
    let displayContent = content.replace(jsonCodeBlockRegex, (match, jsonContent) => {
      const trimmed = jsonContent.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        if (debugMode) {
          console.log('🎯 实时移除JSON代码块')
        }
        return '' // 移除JSON代码块
      }
      return match
    })
    
    // 清理多余空行但保留段落结构
    displayContent = displayContent.replace(/\n{3,}/g, '\n\n')
    
    return {
      displayContent,
      pendingContent: ''
    }
  }
  
  // 有未闭合的代码块，需要智能处理
  // 找到最后一个未闭合的代码块开始位置
  let lastOpenBlockIndex = -1
  let blockCount = 0
  
  for (let i = 0; i < content.length - 2; i++) {
    if (content.substring(i, i + 3) === '```') {
      blockCount++
      if (blockCount % 2 === 1) {
        lastOpenBlockIndex = i
      }
    }
  }
  
  if (lastOpenBlockIndex === -1) {
    // 安全起见，如果找不到开始位置，保留所有内容作为待处理
    return {
      displayContent: '',
      pendingContent: content
    }
  }
  
  // 分割内容：代码块之前的可以安全显示
  const safeContent = content.substring(0, lastOpenBlockIndex)
  const pendingContent = content.substring(lastOpenBlockIndex)
  
  // 处理安全内容，移除其中的JSON代码块
  const jsonCodeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\}|\[[\s\S]*?\])\s*```/g
  let displayContent = safeContent.replace(jsonCodeBlockRegex, (match, jsonContent) => {
    const trimmed = jsonContent.trim()
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return '' // 移除JSON代码块
    }
    return match
  })
  
  // 清理格式
  displayContent = displayContent.replace(/\n{3,}/g, '\n\n')
  
  return {
    displayContent,
    pendingContent
  }
}

const route = useRoute()
const agentStore = useAgentStore()

// 响应式数据
const currentAgent = ref(null)
const messages = ref([])
const inputMessage = ref('')
const isSending = ref(false)
const isTyping = ref(false)
const showSettings = ref(false)
const showDynamicPanel = ref(false)
const messagesContainer = ref(null)
const currentConversationId = ref(null)
const currentMessageId = ref(null)
const lastAssistantMessage = ref(null)
const currentRenderData = ref(null)
// 存储所有的渲染卡片
const renderCards = ref([])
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
    case 'input':
      return InputRenderer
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

// 工具函数
const fixUnicodeEscape = (jsonString) => {
  try {
    // 修复不完整的Unicode转义序列
    let fixed = jsonString
    
    // 查找不完整的Unicode转义（例如 \u540 而不是 \u540E）
    const incompleteUnicodeRegex = /\\u[0-9a-fA-F]{0,3}(?![0-9a-fA-F])/g
    
    // 替换不完整的Unicode转义为空字符串
    fixed = fixed.replace(incompleteUnicodeRegex, '')
    
    // 修复可能的JSON结构问题
    // 如果字符串在某个地方被截断，尝试补全
    if (fixed.endsWith('\\u')) {
      fixed = fixed.slice(0, -2) // 移除末尾的 \u
    }
    
    // 如果JSON字符串没有正确结束，尝试补全
    const openBraces = (fixed.match(/\{/g) || []).length
    const closeBraces = (fixed.match(/\}/g) || []).length
    
    // 计算未转义的引号数量（兼容性更好的方法）
    let openQuotes = 0
    let escaped = false
    for (let i = 0; i < fixed.length; i++) {
      if (fixed[i] === '\\' && !escaped) {
        escaped = true
      } else if (fixed[i] === '"' && !escaped) {
        openQuotes++
        escaped = false
      } else {
        escaped = false
      }
    }
    
    // 如果有未配对的大括号，尝试补全
    if (openBraces > closeBraces) {
      for (let i = 0; i < openBraces - closeBraces; i++) {
        fixed += '}'
      }
    }
    
    // 如果有未配对的引号，尝试补全
    if (openQuotes % 2 !== 0) {
      fixed += '"'
    }
    
    // 额外的安全检查：如果字符串以不完整的键值对结束，尝试补全
    if (fixed.endsWith('": "')) {
      fixed += '"'
    } else if (fixed.endsWith('": ')) {
      fixed += '""'
    } else if (fixed.endsWith(': "')) {
      fixed += '"'
    } else if (fixed.endsWith(': ')) {
      fixed += '""'
    }
    
    return fixed
  } catch (error) {
    console.warn('修复Unicode转义时出错:', error)
    return jsonString
  }
}

// JSON提取函数：从文本中智能提取JSON对象
const extractJsonFromContent = (text) => {
  try {
    // 查找所有可能的JSON对象开始位置
    const jsonStartPositions = []
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        jsonStartPositions.push(i)
      }
    }
    
    // 从每个可能的开始位置尝试提取JSON
    for (const startPos of jsonStartPositions) {
      let braceCount = 0
      let inString = false
      let escaped = false
      
      for (let i = startPos; i < text.length; i++) {
        const char = text[i]
        
        if (escaped) {
          escaped = false
          continue
        }
        
        if (char === '\\' && inString) {
          escaped = true
          continue
        }
        
        if (char === '"' && !escaped) {
          inString = !inString
          continue
        }
        
        if (!inString) {
          if (char === '{') {
            braceCount++
          } else if (char === '}') {
            braceCount--
            
            // 找到匹配的结束大括号
            if (braceCount === 0) {
              const jsonStr = text.substring(startPos, i + 1)
              
              try {
                const parsed = JSON.parse(jsonStr)
                // 检查是否包含final_answer
                if (parsed && typeof parsed === 'object' && parsed.final_answer) {
                  if (settings.value.debugMode) {
                    console.log('🎯 从内容中提取到final_answer JSON:', parsed)
                  }
                  return parsed
                }
                // 兼容旧格式
                if (parsed && typeof parsed === 'object' && parsed.status === 'input_required') {
                  if (settings.value.debugMode) {
                    console.log('🎯 从内容中提取到输入请求JSON:', parsed)
                  }
                  return parsed
                }
              } catch (e) {
                // 这个JSON片段解析失败，继续尝试下一个
                if (settings.value.debugMode) {
                  console.debug('JSON片段解析失败:', jsonStr.substring(0, 50) + '...')
                }
              }
              break
            }
          }
        }
      }
    }
    
    // 如果没有找到完整的JSON对象，尝试查找简单的pattern
    return tryExtractByPatternInChat(text)
    
  } catch (error) {
    console.warn('提取JSON时出错:', error)
    return null
  }
}

// 备用方案：通过正则模式提取（在Chat中使用）
const tryExtractByPatternInChat = (text) => {
  try {
    // 查找包含 "status": "input_required" 的JSON模式
    const patterns = [
      // 匹配包含input_required的JSON对象（紧凑格式）
      /\{\s*"status"\s*:\s*"input_required"[^}]*\}/g,
      // 匹配更宽泛的JSON对象模式（可能有嵌套）
      /\{\s*"status"\s*:\s*"input_required"[\s\S]*?\}(?=\s*[^}]|$)/g,
      // 匹配可能跨行的JSON（更宽泛）
      /\{\s*[\s\S]*?"status"\s*:\s*"input_required"[\s\S]*?\}/g
    ]
    
    for (const pattern of patterns) {
      const matches = text.match(pattern)
      if (matches) {
        for (const match of matches) {
          try {
            // 尝试扩展匹配到完整的JSON
            const expandedJson = expandToCompleteJsonInChat(text, match)
            const parsed = JSON.parse(expandedJson)
            if (parsed && parsed.status === 'input_required') {
              if (settings.value.debugMode) {
                console.log('🎯 通过AgentChat模式匹配提取到输入请求JSON:', parsed)
              }
              return parsed
            }
          } catch (e) {
            if (settings.value.debugMode) {
              console.debug('模式匹配JSON解析失败:', match.substring(0, 50) + '...')
            }
          }
        }
      }
    }
    
    return null
  } catch (error) {
    console.warn('模式匹配提取JSON时出错:', error)
    return null
  }
}

// 将部分JSON扩展为完整的JSON（在Chat中使用）
const expandToCompleteJsonInChat = (fullText, partialJson) => {
  const startIndex = fullText.indexOf(partialJson)
  if (startIndex === -1) return partialJson
  
  // 向前查找完整的JSON开始
  let jsonStart = startIndex
  while (jsonStart > 0 && fullText[jsonStart] !== '{') {
    jsonStart--
  }
  
  // 向后查找完整的JSON结束
  let jsonEnd = startIndex + partialJson.length - 1
  let braceCount = 0
  let inString = false
  let escaped = false
  
  for (let i = jsonStart; i < fullText.length; i++) {
    const char = fullText[i]
    
    if (escaped) {
      escaped = false
      continue
    }
    
    if (char === '\\' && inString) {
      escaped = true
      continue
    }
    
    if (char === '"' && !escaped) {
      inString = !inString
      continue
    }
    
    if (!inString) {
      if (char === '{') {
        braceCount++
      } else if (char === '}') {
        braceCount--
        if (braceCount === 0) {
          jsonEnd = i
          break
        }
      }
    }
  }
  
  return fullText.substring(jsonStart, jsonEnd + 1)
}

// 处理输入表单提交
const handleInputFormSubmit = (button) => {
  const container = button.closest('.input-required-message')
  if (!container) return
  
  const fields = container.querySelectorAll('.field-input')
  const formData = {}
  let hasError = false
  
  // 收集表单数据
  fields.forEach(field => {
    const fieldName = field.getAttribute('data-field')
    const value = field.value
    
    // 检查必填字段
    const fieldItem = field.closest('.field-item')
    const isRequired = fieldItem && fieldItem.querySelector('.required')
    
    if (isRequired && !value) {
      field.style.borderColor = '#dc2626'
      hasError = true
    } else {
      field.style.borderColor = '#fbbf24'
      formData[fieldName] = value
    }
  })
  
  if (hasError) {
    ElMessage.warning('请填写所有必填字段')
    return
  }
  
  // 构建提交消息
  const submitMessage = Object.entries(formData)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')
  
  // 发送表单数据作为用户消息
  inputMessage.value = submitMessage
  sendMessage()
  
  // 禁用表单
  fields.forEach(field => {
    field.disabled = true
  })
  button.disabled = true
  button.textContent = '已提交'
}

// 将函数挂载到window对象，以便onclick使用
if (typeof window !== 'undefined') {
  window.submitInputForm = handleInputFormSubmit
}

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
  // 从应用配置或设置中获取API配置
  const apiKey = currentAgent.value?.apiKey || settings.value.apiKey
  const apiBase = currentAgent.value?.difyApiUrl || settings.value.apiBase
  
  if (!apiKey || !apiBase) {
    ElMessage.error('请先配置API密钥和API地址')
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
        url: `${apiBase}/chat-messages`,
        body: requestBody,
        apiKey: apiKey ? `${apiKey.substring(0, 10)}...` : 'N/A'
      })
    }
    
    // 创建EventSource进行流式请求
    const url = new URL(`${apiBase}/chat-messages`)
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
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
  
  // 创建双缓冲区处理器
  const bufferProcessor = createDoubleBufferProcessor()
  bufferProcessor.setDebugMode(settings.value.debugMode)
  
  let assistantMessage = {
    id: 'assistant-' + Date.now(),
    content: '',               // 显示内容
    originalContent: '',       // 原始内容
    processedContent: '',      // 已处理内容
    displayBuffer: '',         // 显示缓冲区
    accumulateBuffer: '',      // 累积缓冲区
    bufferProcessor,           // 保存处理器引用
    isUser: false,
    timestamp: new Date().toISOString(),
    isStreaming: true
  }
  
  messages.value.push(assistantMessage)
  
  // 用于缓存不完整的数据行
  let buffer = ''
  
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      const chunk = decoder.decode(value, { stream: true })
      
      // 将新数据添加到缓冲区
      buffer += chunk
      
      // 按行分割，保留最后一行（可能不完整）
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' // 保留最后一行作为缓冲区
      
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
            
            // 尝试解析JSON，如果失败则跳过这行
            let data
            try {
              data = JSON.parse(jsonData)
            } catch (jsonError) {
              console.warn('❌ JSON解析失败:', jsonError.message)
              console.warn('❌ 原始数据:', jsonData)
              
              // 尝试多种修复策略
              const fixStrategies = [
                // 策略1: 处理包含转义字符的answer字段
                () => {
                  // 检查是否是answer字段包含特殊转义字符的情况
                  if (jsonData.includes('"answer"') && jsonData.includes('\\"')) {
                    console.log('🔧 尝试修复answer字段的转义字符')
                    // 先尝试解析外层结构
                    try {
                      // 临时替换answer字段的内容
                      const answerMatch = jsonData.match(/"answer"\s*:\s*"(.*?)"(?=,|\})/)
                      if (answerMatch) {
                        const answerContent = answerMatch[1]
                        // 将answer内容替换为占位符
                        const tempJson = jsonData.replace(answerMatch[0], '"answer":"__PLACEHOLDER__"')
                        const tempData = JSON.parse(tempJson)
                        // 处理answer内容的转义
                        tempData.answer = answerContent
                          .replace(/\\"/g, '"') // 将 \" 替换为 "
                          .replace(/\\\\/g, '\\') // 将 \\ 替换为 \
                        return tempData
                      }
                    } catch (e) {
                      console.warn('answer字段修复失败:', e)
                    }
                  }
                  return null
                },
                // 策略2: 处理Unicode转义问题
                () => {
                  if (jsonError.message.includes('Unicode escape')) {
                    console.log('🔧 尝试修复Unicode转义问题')
                    const fixedJson = fixUnicodeEscape(jsonData)
                    return JSON.parse(fixedJson)
                  }
                  return null
                },
                // 策略3: 处理截断的JSON
                () => {
                  console.log('🔧 尝试修复截断的JSON')
                  let fixedJson = jsonData
                  if (!fixedJson.endsWith('}')) {
                    const openBraces = (fixedJson.match(/\{/g) || []).length
                    const closeBraces = (fixedJson.match(/\}/g) || []).length
                    for (let i = 0; i < openBraces - closeBraces; i++) {
                      fixedJson += '}'
                    }
                  }
                  return JSON.parse(fixedJson)
                },
                // 策略4: 清理常见的格式问题
                () => {
                  console.log('🔧 尝试清理格式问题')
                  let cleanJson = jsonData
                    .replace(/,\s*}/g, '}') // 移除尾随逗号
                    .replace(/,\s*]/g, ']') // 移除数组尾随逗号
                    .replace(/([\{,]\s*)([\w-]+)(:)/g, '$1"$2"$3') // 为未引号的键添加引号
                  return JSON.parse(cleanJson)
                }
              ]
              
              // 尝试每种修复策略
              for (const strategy of fixStrategies) {
                try {
                  const result = strategy()
                  if (result) {
                    data = result
                    console.log('✅ JSON修复成功')
                    break
                  }
                } catch (strategyError) {
                  // 继续尝试下一个策略
                }
              }
              
              // 如果所有策略都失败了，跳过这行数据
              if (!data) {
                console.warn('❌ 所有修复策略都失败，跳过此数据')
                continue
              }
            }
            
            await handleDifyEvent(data, assistantMessage)
          }
        } catch (parseError) {
          console.warn('解析SSE行失败:', line, parseError)
        }
      }
    }
    
    // 处理缓冲区中剩余的数据
    if (buffer.trim()) {
      try {
        if (buffer.startsWith('data: ')) {
          const jsonData = buffer.substring(6).trim()
          if (jsonData && jsonData !== '[DONE]') {
            let data
            try {
              data = JSON.parse(jsonData)
            } catch (jsonError) {
              if (jsonError.message.includes('Unicode escape')) {
                console.warn('🔧 缓冲区数据Unicode转义问题，尝试修复:', jsonError.message)
                try {
                  const fixedJson = fixUnicodeEscape(jsonData)
                  data = JSON.parse(fixedJson)
                  console.log('✅ 缓冲区数据Unicode转义修复成功')
                } catch (fixError) {
                  console.warn('❌ 缓冲区数据Unicode转义修复失败:', fixError)
                }
              } else {
                console.warn('❌ 缓冲区数据JSON解析失败:', jsonError.message)
              }
            }
            
            if (data) {
              await handleDifyEvent(data, assistantMessage)
            }
          }
        }
      } catch (bufferError) {
        console.warn('处理缓冲区数据失败:', bufferError)
      }
    }
  } catch (error) {
    console.error('流式响应处理失败:', error)
    assistantMessage.content += '\n\n[错误: 响应处理失败]'
    
    // 错误时也需要触发响应式更新
    const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
    if (messageIndex !== -1) {
      messages.value[messageIndex] = { ...assistantMessage }
    }
  } finally {
    assistantMessage.isStreaming = false
    lastAssistantMessage.value = assistantMessage
    
    // 最终状态的响应式更新
    const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
    if (messageIndex !== -1) {
      messages.value[messageIndex] = { ...assistantMessage }
    }
    
    // 移除这里的 analyzeAndRender 调用，因为会在 message_end 事件中调用
    scrollToBottom()
  }
}

const handleDifyEvent = async (data, assistantMessage) => {
  try {
    // 设置调试模式
    messageProcessor.setDebugMode(settings.value.debugMode)
    
    if (settings.value.debugMode) {
      console.log('📨 Dify事件:', {
        event: data.event,
        hasAnswer: !!data.answer,
        answerPreview: data.answer ? data.answer.substring(0, 50) + '...' : null,
        fullData: data
      })
    }
    
    // 确保data是有效的对象
    if (!data || typeof data !== 'object') {
      console.warn('❌ 无效的事件数据:', data)
      return
    }
    
    // 确保事件类型存在
    if (!data.event) {
      console.warn('❌ 事件数据缺少event字段:', data)
      return
    }
    
    // 确保assistantMessage存在
    if (!assistantMessage) {
      console.warn('❌ assistantMessage不存在')
      return
    }
  
  switch (data.event) {
    case 'message':
      // 完整消息或流式消息片段
      if (data.answer !== undefined && data.answer !== null) {
        // 处理answer字段，确保它是字符串
        let answerContent = data.answer
        if (typeof answerContent !== 'string') {
          answerContent = String(answerContent)
        }
        
        // 使用消息处理器缓存内容
        messageProcessor.processStreamChunk(assistantMessage.id, answerContent)
        
        // 累积原始内容
        if (!assistantMessage.originalContent) {
          assistantMessage.originalContent = ''
        }
        assistantMessage.originalContent += answerContent
        
        // 使用双缓冲区处理器处理内容
        const processed = assistantMessage.bufferProcessor.processChunk(answerContent)
        
        // 更新显示内容
        assistantMessage.content = processed.displayContent
        
        // 调试信息
        if (settings.value.debugMode && processed.isPending) {
          console.log('⏳ 检测到未闭合的代码块，等待更多内容')
        }
        
        if (processed.hasJson && settings.value.debugMode) {
          console.log('🎯 实时隐藏 JSON 代码块')
        }
        
        if (settings.value.debugMode) {
          console.log('📥 流式处理:', {
            messageId: assistantMessage.id,
            chunkLength: answerContent.length,
            displayLength: assistantMessage.content.length,
            hasJson: processed.hasJson
          })
        }
        
        // 更新会话信息
        if (data.conversation_id) {
          currentConversationId.value = data.conversation_id
        }
        if (data.message_id) {
          currentMessageId.value = data.message_id
        }
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        // 实时更新UI
        await nextTick()
        scrollToBottom()
      }
      break
      
    case 'agent_message':
      // AI助手消息 - 流式消息事件
      if (data.answer !== undefined && data.answer !== null) {
        // 处理answer字段，确保它是字符串
        let answerContent = data.answer
        if (typeof answerContent !== 'string') {
          answerContent = String(answerContent)
        }
        
        // 使用消息处理器缓存内容
        messageProcessor.processStreamChunk(assistantMessage.id, answerContent)
        
        // 累积原始内容
        if (!assistantMessage.originalContent) {
          assistantMessage.originalContent = ''
        }
        assistantMessage.originalContent += answerContent
        
        // 使用双缓冲区处理器处理内容
        const processed = assistantMessage.bufferProcessor.processChunk(answerContent)
        
        // 更新显示内容
        assistantMessage.content = processed.displayContent
        
        // 调试信息
        if (settings.value.debugMode && processed.isPending) {
          console.log('⏳ 检测到未闭合的代码块，等待更多内容')
        }
        
        if (processed.hasJson && settings.value.debugMode) {
          console.log('🎯 实时隐藏 JSON 代码块')
        }
        
        if (settings.value.debugMode) {
          console.log('📥 流式处理:', {
            messageId: assistantMessage.id,
            chunkLength: answerContent.length,
            displayLength: assistantMessage.content.length,
            hasJson: processed.hasJson
          })
        }
        
        // 更新会话信息
        if (data.conversation_id) {
          currentConversationId.value = data.conversation_id
        }
        if (data.message_id) {
          currentMessageId.value = data.message_id
        }
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        // 调试模式下显示流式内容
        if (settings.value.debugMode) {
          console.log('🔄 流式内容更新:', answerContent)
        }
        
        // 实时更新UI
        await nextTick()
        scrollToBottom()
      }
      break
      
    case 'message_file':
      // 文件消息
      if (data.file) {
        assistantMessage.content += `\n<div class="file-message">📁 文件: ${data.file.filename || '未知文件'}</div>\n`
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        await nextTick()
        scrollToBottom()
      }
      console.log('文件消息:', data)
      break
      
    case 'agent_thought':
      // Agent思考过程 - 在页面上显示
      if (data.thought) {
        assistantMessage.content += `\n<div class="thought-message">💭 思考: ${data.thought}</div>\n`
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        await nextTick()
        scrollToBottom()
      }
      
      // 检查是否有tool_input字段包含输入请求
      if (data.tool_input) {
        try {
          // 尝试解析tool_input中的JSON
          let toolInput
          if (typeof data.tool_input === 'string') {
            toolInput = JSON.parse(data.tool_input)
          } else {
            toolInput = data.tool_input
          }
          
          // 检查是否包含input_required状态
          if (toolInput && typeof toolInput === 'object') {
            for (const key in toolInput) {
              const value = toolInput[key]
              if (value && value.status === 'input_required') {
                console.log('🎯 在tool_input中检测到输入请求:', value)
                // 将输入请求添加到消息内容中，让analyzeAnswerType能够识别
                assistantMessage.content += `\n\n\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\`\n`
                
                // 强制触发Vue响应式更新
                const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
                if (messageIndex !== -1) {
                  messages.value[messageIndex] = { ...assistantMessage }
                }
                
                await nextTick()
                scrollToBottom()
                break
              }
            }
          }
        } catch (toolInputError) {
          console.warn('解析tool_input失败:', toolInputError, data.tool_input)
        }
      }
      
      // 调试模式下也保留控制台日志
      if (settings.value.debugMode) {
        console.log('🤔 Agent思考:', data.thought)
        if (data.tool_input) {
          console.log('🔧 Tool输入:', data.tool_input)
        }
      }
      break
      
    case 'message_replace':
      // 消息替换
      if (data.answer) {
        assistantMessage.content = data.answer
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        await nextTick()
        scrollToBottom()
      }
      break
      
    case 'error':
      // 错误处理
      console.error('Dify API错误:', data)
      assistantMessage.content += '\n\n[错误: ' + (data.message || '未知错误') + ']'
      
      // 强制触发Vue响应式更新
      const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
      if (messageIndex !== -1) {
        messages.value[messageIndex] = { ...assistantMessage }
      }
      
      await nextTick()
      scrollToBottom()
      break
      
    case 'message_end':
      // 消息结束
      assistantMessage.isStreaming = false
      if (data.metadata) {
        assistantMessage.metadata = data.metadata
      }
      
      // 使用双缓冲区处理器获取最终内容
      if (assistantMessage.bufferProcessor) {
        assistantMessage.content = assistantMessage.bufferProcessor.getFinalContent()
        
        // 更新Vue
        const msgIdx = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (msgIdx !== -1) {
          messages.value[msgIdx] = { ...assistantMessage }
        }
        
        if (settings.value.debugMode) {
          console.log('✅ 双缓冲区处理完成，最终内容长度:', assistantMessage.content.length)
        }
      }
      
      console.log('📌 message_end 事件，准备处理消息:', {
        messageId: assistantMessage.id,
        originalLength: assistantMessage.originalContent?.length || 0,
        displayLength: assistantMessage.content.length
      })
      
      // 使用消息处理器完成消息处理
      const processedMessage = await messageProcessor.finishMessage(assistantMessage.id)
      
      if (processedMessage) {
        console.log('✅ 消息处理成功:', {
          hasJson: processedMessage.hasJson,
          hasFinalAnswer: !!processedMessage.finalAnswer,
          originalLength: processedMessage.originalContent.length,
          displayLength: processedMessage.displayContent.length,
          jsonCount: processedMessage.jsonData.length
        })
        
        console.log('📝 原始内容预览:', processedMessage.originalContent.substring(0, 200) + '...')
        console.log('📝 显示内容预览:', processedMessage.displayContent.substring(0, 200) + '...')
        
        // 保存处理后的数据，但不覆盖已经实时处理的显示内容
        // assistantMessage.content 已经在流式处理中实时更新了，不需要再次覆盖
        assistantMessage.originalContent = processedMessage.originalContent
        assistantMessage.processedData = processedMessage
        
        // 如果实时处理有误差，可以在这里做最终校正
        // 但通常情况下，保持实时处理的结果
        if (settings.value.debugMode) {
          console.log('🔍 比较实时处理和最终处理的结果:')
          console.log('  - 实时处理长度:', assistantMessage.content.length)
          console.log('  - 最终处理长度:', processedMessage.displayContent.length)
          if (assistantMessage.content !== processedMessage.displayContent) {
            console.log('  ⚠️ 内容不一致，但保留实时处理结果以避免闪烁')
          }
        }
        
        // 生成显示消息
        const displayMessages = messageProcessor.generateDisplayMessage(processedMessage)
        console.log('📝 生成的显示消息:', displayMessages)
        
        // 更新当前消息
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          console.log('🔄 更新消息索引:', messageIndex)
          console.log('🔄 更新前内容长度:', messages.value[messageIndex].content.length)
          console.log('🔄 更新后内容长度:', assistantMessage.content.length)
          
          // 强制更新整个消息对象
          messages.value[messageIndex] = { ...assistantMessage }
          
          // 强制 Vue 更新
          messages.value = [...messages.value]
        } else {
          console.error('❌ 找不到要更新的消息')
        }
        
        // 添加特殊状态消息（input_required 或 Done）
        displayMessages.forEach((msg, index) => {
          if (msg.type === 'system' && index > 0) {
            const systemMessage = {
              id: `${assistantMessage.id}-${msg.status}`,
              content: msg.content,
              isUser: false,
              timestamp: new Date().toISOString(),
              needsInput: msg.needsInput,
              isDone: msg.isDone,
              status: msg.status,
              inputFields: msg.inputFields
            }
            messages.value.push(systemMessage)
            console.log('➕ 添加系统消息:', systemMessage)
          }
        })
        
        // 获取渲染数据并创建动态卡片
        const renderData = messageProcessor.getRenderData(processedMessage)
        if (renderData) {
          console.log('🎨 准备创建渲染卡片:', renderData)
          await createRenderCard(assistantMessage, renderData)
        }
      } else {
        console.warn('❌ 消息处理失败，使用原始内容')
      }
      
      scrollToBottom()
      break
      
    case 'workflow_started':
      // 工作流开始
      if (settings.value.debugMode) {
        console.log('🚀 工作流开始:', data)
      }
      break
      
    case 'workflow_finished':
      // 工作流结束
      if (settings.value.debugMode) {
        console.log('🏁 工作流结束:', data)
      }
      break
      
    case 'node_started':
      // 节点开始执行
      if (settings.value.debugMode) {
        console.log('▶️ 节点开始:', data.node_id, data)
      }
      break
      
    case 'node_finished':
      // 节点执行结束
      if (settings.value.debugMode) {
        console.log('⏸️ 节点结束:', data.node_id, data)
      }
      break
      
    default:
      // 处理未知的事件类型
      if (settings.value.debugMode) {
        console.log('❓ 未处理的事件类型:', data.event, data)
      }
      
      // 检查是否有answer字段（某些自定义事件可能包含answer）
      if (data.answer !== undefined && data.answer !== null) {
        let answerContent = data.answer
        if (typeof answerContent !== 'string') {
          answerContent = String(answerContent)
        }
        
        assistantMessage.content += answerContent
        
        // 强制触发Vue响应式更新
        const messageIndex = messages.value.findIndex(m => m.id === assistantMessage.id)
        if (messageIndex !== -1) {
          // 确保保留所有字段，特别是 processedContent
          messages.value[messageIndex] = { 
            ...assistantMessage,
            processedContent: assistantMessage.processedContent 
          }
        }
        
        await nextTick()
        scrollToBottom()
      }
  }
  } catch (error) {
    console.error('处理Dify事件时出错:', error)
    console.error('事件数据:', data)
    // 不要让错误中断整个流程
  }
}

const analyzeAnswerType = (content) => {
  if (!content) return 'default'
  
  // 检查是否包含输入请求JSON
  try {
    // 1. 查找JSON代码块
    const jsonCodeBlock = content.match(/```json\s*([\s\S]*?)\s*```/) || 
                         content.match(/```\s*([\s\S]*?)\s*```/)
    
    if (jsonCodeBlock) {
      try {
        const parsed = JSON.parse(jsonCodeBlock[1])
        if (parsed.status === 'input_required') {
          return 'input'
        }
      } catch (e) {
        console.debug('代码块JSON解析失败:', e)
      }
    }
    
    // 2. 尝试直接解析整个内容（如果是纯JSON）
    try {
      const parsed = JSON.parse(content)
      if (parsed.status === 'input_required') {
        return 'input'
      }
    } catch (e) {
      // 整个内容不是JSON，继续尝试提取JSON片段
    }
    
    // 3. 智能提取文本中的JSON对象
    const extractedJson = extractJsonFromContent(content)
    if (extractedJson) {
      // 检查final_answer格式
      if (extractedJson.final_answer && extractedJson.final_answer.status === 'input_required') {
        return 'input'
      }
      // 兼容旧格式
      if (extractedJson.status === 'input_required') {
        return 'input'
      }
    }
    
  } catch (e) {
    // 不是JSON格式，继续其他类型检查
  }
  
  // 检查输入请求的文本标识
  if (content.includes('input_required') || 
      content.includes('请填写') || 
      content.includes('需要输入') ||
      /input.*required/i.test(content)) {
    return 'input'
  }
  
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

// 创建渲染卡片
const createRenderCard = async (message, renderData) => {
  if (!renderData) return
  
  // 根据类型选择组件
  let component = DefaultRenderer
  let title = '内容'
  
  switch (renderData.type) {
    case 'input':
      component = InputRenderer
      title = '输入表单'
      break
    case 'done':
      component = DoneRenderer
      title = '任务完成'
      break
    case 'chart':
      component = ChartRenderer
      title = '数据图表'
      break
    case 'table':
      component = TableRenderer
      title = '数据表格'
      break
    case 'card':
      component = CardRenderer
      title = '卡片列表'
      break
    case 'list':
      component = ListRenderer
      title = '列表'
      break
    case 'form':
      component = FormRenderer
      title = '表单'
      break
    default:
      component = DefaultRenderer
      title = '文本内容'
  }
  
  // 创建新卡片
  const newCard = {
    id: Date.now() + Math.random(),
    component: component,
    data: renderData.data,
    message: message,
    title: title,
    timestamp: new Date(),
    source: renderData.source
  }
  
  // 添加到卡片列表（新卡片放在最上方）
  renderCards.value.unshift(newCard)
  
  // 显示动态面板
  showDynamicPanel.value = true
  
  if (settings.value.debugMode) {
    console.log('🎨 创建渲染卡片:', {
      type: renderData.type,
      title: title,
      component: component.name,
      data: renderData.data
    })
  }
  
  // 等待渲染完成
  await nextTick()
  
  return newCard
}

// 保留原有的 analyzeAndRender 函数以兼容（后续可以删除）
const analyzeAndRender = async (message) => {
  // 解析Answer中的特定格式，提取渲染数据
  const content = message.content
  
  // 分析内容类型，判断是否需要特殊渲染
  const answerType = analyzeAnswerType(content)
  
  // 尝试提取结构化数据
  const codeBlockRegex = /```(\w+)\n([\s\S]*?)```/g
  let match
  let hasStructuredData = false
  let renderData = null
  
  while ((match = codeBlockRegex.exec(content)) !== null) {
    const [, type, data] = match
    
    try {
      if (type === 'json') {
        renderData = JSON.parse(data)
        hasStructuredData = true
      } else if (type === 'chart') {
        renderData = { type: 'chart', config: JSON.parse(data) }
        hasStructuredData = true
      } else if (type === 'table') {
        renderData = { type: 'table', config: JSON.parse(data) }
        hasStructuredData = true
      }
    } catch (e) {
      console.warn('解析渲染数据失败:', e)
    }
  }
  
  // 如果没有找到结构化数据，创建默认渲染数据
  if (!renderData) {
    // 特殊处理：如果是input类型
    if (answerType === 'input') {
      // 优先使用保存的finalAnswer
      if (message.finalAnswer) {
        renderData = message.finalAnswer
        console.log('📋 使用保存的finalAnswer数据:', renderData)
      } else {
        // 尝试从内容中提取
        const extractedJson = extractJsonFromContent(content)
        if (extractedJson && extractedJson.final_answer) {
          renderData = extractedJson.final_answer
          console.log('📋 从内容中提取final_answer数据:', renderData)
        } else {
          // 使用默认数据
          renderData = {
            status: 'input_required',
            message: '需要输入数据',
            input_fields: []
          }
          console.log('⚠️ 未找到input数据，使用默认值')
        }
      }
    } else {
      renderData = {
        type: 'default',
        content: content,
        analysis: answerType
      }
    }
  }
  
  // 如果内容需要特殊渲染（非默认类型），创建新的渲染卡片
  if (settings.value.enableDynamicRender && 
      (answerType !== 'default' || hasStructuredData || message.needsInput)) {
    
    // 根据内容类型获取对应的渲染组件
    let component = DefaultRenderer
    let title = ''
    
    switch (answerType) {
      case 'chart':
        component = ChartRenderer
        title = '图表'
        break
      case 'table':
        component = TableRenderer
        title = '表格'
        break
      case 'card':
        component = CardRenderer
        title = '卡片'
        break
      case 'list':
        component = ListRenderer
        title = '列表'
        break
      case 'form':
        component = FormRenderer
        title = '表单'
        break
      case 'input':
        component = InputRenderer
        title = '输入表单'
        break
      default:
        component = DefaultRenderer
        title = '内容'
    }
    
    // 创建新的渲染卡片
    const newCard = {
      id: Date.now() + Math.random(), // 唯一ID
      component: component,
      data: renderData,
      message: message,
      title: title,
      timestamp: new Date()
    }
    
    // 添加到卡片列表（新卡片放在最上方）
    renderCards.value.unshift(newCard)
    
    // 显示动态面板
    showDynamicPanel.value = true
    
    console.log('🎨 创建新的渲染卡片:', {
      type: answerType,
      title: title,
      component: component.name,
      data: renderData,
      hasInputFields: renderData?.input_fields?.length > 0
    })
    
    // 等待组件渲染完成
    await nextTick()
    
    // 如果是input类型，需要等待InputRenderer完全渲染后再进行内容替换
    if (answerType === 'input' && message.finalAnswer) {
      // 再等待一段时间确保InputRenderer完全渲染
      setTimeout(() => {
        console.log('🔄 InputRenderer渲染完成，现在替换消息内容')
        
        if (message.finalAnswer.status === 'input_required') {
          message.content = message.finalAnswer.message || '请输入相关数据'
          message.needsInput = true
        } else if (message.finalAnswer.status === 'Done') {
          message.content = message.finalAnswer.message || '操作已成功完成'
          message.isDone = true
        }
        
        // 强制更新消息
        const messageIndex = messages.value.findIndex(m => m.id === message.id)
        if (messageIndex !== -1) {
          messages.value[messageIndex] = { ...message }
        }
      }, 300) // 给InputRenderer足够的渲染时间
    }
    
    return { cardCreated: true, answerType }
  }
  
  if (settings.value.debugMode) {
    console.log('📋 卡片详细数据:', newCard)
  }
}

const handleDynamicAction = async (action, card) => {
  console.log('动态渲染动作:', action, '来自卡片:', card?.title)
  
  try {
    if (action.type === 'submit_form') {
      // 处理表单提交
      // 直接调用 handleFormSubmit，它会处理消息发送
      await handleFormSubmit(action.data)
      
      // 不再关闭表单卡片，保持卡片打开状态
    } else {
      // 处理其他动作
      console.log('处理其他动态渲染动作:', action)
    }
  } catch (error) {
    console.error('处理动态渲染动作失败:', error)
    ElMessage.error('操作失败: ' + error.message)
  }
}

const handleFormSubmit = async (submitData) => {
  console.log('📤 处理表单提交:', submitData)
  
  // 构建表单提交的消息内容
  const formSummary = Object.entries(submitData.form_data)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')
  
  const submitMessage = `表单提交:\n${formSummary}`
  
  // 创建用户消息显示表单提交内容
  const userMessage = {
    id: 'user-form-' + Date.now(),
    content: submitMessage,
    isUser: true,
    timestamp: new Date().toISOString(),
    isFormSubmit: true,
    formData: submitData.form_data
  }
  
  messages.value.push(userMessage)
  scrollToBottom()
  
  // 将表单数据发送给 Agent API
  try {
    // 构建API请求，将表单数据作为查询内容
    const query = `用户提交了表单数据：\n${JSON.stringify(submitData.form_data, null, 2)}\n\n请根据这些信息继续回答。`
    
    await sendToDifyAPI(query)
    
  } catch (error) {
    console.error('发送表单数据失败:', error)
    ElMessage.error('表单提交失败: ' + error.message)
    
    // 添加错误消息
    const errorMessage = {
      id: 'error-' + Date.now(),
      content: '表单提交失败，请稍后重试。',
      isUser: false,
      timestamp: new Date().toISOString(),
      isError: true
    }
    
    messages.value.push(errorMessage)
    scrollToBottom()
  }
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
  
  // 清空所有渲染卡片
  renderCards.value = []
  
  // 隐藏动态面板
  showDynamicPanel.value = false
  
  // 重新添加欢迎消息
  setTimeout(() => {
    addWelcomeMessage()
  }, 100)
  
  ElMessage.success('对话已清空')
}

// 移除单个卡片
const removeCard = (cardId) => {
  const index = renderCards.value.findIndex(card => card.id === cardId)
  if (index > -1) {
    renderCards.value.splice(index, 1)
    
    // 如果没有卡片了，隐藏面板
    if (renderCards.value.length === 0) {
      showDynamicPanel.value = false
    }
  }
}

// 清空所有卡片
const clearAllCards = () => {
  renderCards.value = []
  ElMessage.success('已清空所有卡片')
}

const toggleDynamicPanel = () => {
  showDynamicPanel.value = !showDynamicPanel.value
  
  // 提供用户反馈
  if (showDynamicPanel.value) {
    if (settings.value.debugMode) {
      console.log('🎨 手动显示动态面板')
    }
  } else {
    if (settings.value.debugMode) {
      console.log('🎨 手动隐藏动态面板')
    }
  }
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
    
    // 设置消息处理器调试模式
    messageProcessor.setDebugMode(settings.value.debugMode)
    
    // 获取Agent信息
    await agentStore.fetchAgents()
    currentAgent.value = agentStore.agents.find(agent => agent.id == agentId)
    
    if (!currentAgent.value) {
      ElMessage.error('应用不存在')
      return
    }
    
    // 添加欢迎消息
    addWelcomeMessage()
    
    // 确保表单提交函数可用
    window.submitInputForm = handleInputFormSubmit
    
    console.log('✅ Agent加载成功:', currentAgent.value)
    
  } catch (error) {
    console.error('❌ 初始化失败:', error)
    ElMessage.error('初始化失败')
  }
})

// 添加欢迎消息
const addWelcomeMessage = () => {
  const welcomeMessage = {
    id: 'welcome-' + Date.now(),
    content: `👋 您好！我是 ${currentAgent.value?.name || 'AI助手'}。

${currentAgent.value?.description || '我可以帮助您解答问题、提供建议和完成各种任务。'}

请告诉我您需要什么帮助，我会尽力为您提供准确和有用的回答。`,
    isUser: false,
    timestamp: new Date().toISOString(),
    isStreaming: false
  }
  
  messages.value.push(welcomeMessage)
  
  // 滚动到底部
  setTimeout(() => {
    scrollToBottom()
  }, 100)
}

const maskApiKey = (apiKey) => {
  if (!apiKey) return 'N/A'
  if (apiKey.length <= 10) return apiKey
  return `${apiKey.substring(0, 6)}...${apiKey.substring(apiKey.length - 4)}`
}

onUnmounted(() => {
  if (eventSource.value) {
    eventSource.value.close()
  }
  
  // 清理消息处理器缓存
  messageProcessor.clearCache()
  
  // 清理全局函数
  if (window.submitInputForm) {
    delete window.submitInputForm
  }
})
</script>

<style scoped lang="scss">
// 容器样式 - 宽屏布局
.container {
  width: 100%;
  max-width: 1800px; // 增加最大宽度到1800px
  margin: 0 auto;
  padding: 0 2rem;
  
  &.wide-container {
    max-width: 100%; // 完全宽屏
    padding: 0 3rem; // 增加左右内边距
  }
}

.agent-chat-container {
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
  height: calc(100vh - 100px); // 减去header高度，约100px（包括padding和border）

  .chat-layout {
    display: flex;
    height: 100%;
    gap: 1rem;
  }
}

// A部分：聊天区域
.chat-section {
  flex: 1;
  background: #ffffff;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);

  &.full-width {
    flex: 1;
  }

  .chat-messages {
    flex: 1;
    min-height: 0; // 移除固定最小高度
    overflow-y: auto;
    padding: 1rem;
    background: #f9fafb;
    
    // 自定义滚动条样式
    &::-webkit-scrollbar {
      width: 6px;
    }
    
    &::-webkit-scrollbar-track {
      background: #f3f4f6;
      border-radius: 3px;
    }
    
    &::-webkit-scrollbar-thumb {
      background: #d1d5db;
      border-radius: 3px;
      
      &:hover {
        background: #9ca3af;
      }
    }
    
          .message-item {
        margin-bottom: 0.75rem;
        display: flex;
        align-items: flex-end;
        animation: slideInUp 0.3s ease-out;
      
              &.user-message {
          flex-direction: row-reverse;
          
          .message-avatar {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #3b82f6;
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.8rem;
            font-weight: 600;
            margin-left: 8px;
            flex-shrink: 0;
            border: 1px solid #3b82f6;
          }
          
          .message-wrapper {
            max-width: 70%;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
          }
          
          .message-content {
            background: #3b82f6;
            color: #ffffff;
            border-radius: 20px 20px 5px 20px;
            padding: 12px 16px;
            margin-bottom: 4px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            position: relative;
            
            &::before {
              content: '';
              position: absolute;
              bottom: -2px;
              right: -8px;
              width: 20px;
              height: 20px;
              background: #3b82f6;
              border-radius: 0 0 20px 0;
              transform: rotate(45deg);
              z-index: -1;
            }
          }
        }

              &.assistant-message {
          flex-direction: row;
          
          .message-avatar {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #f3f4f6;
            color: #374151;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.8rem;
            font-weight: 600;
            margin-right: 8px;
            flex-shrink: 0;
            border: 1px solid #d1d5db;
          }
          
          .message-wrapper {
            max-width: 70%;
            display: flex;
            flex-direction: column;
            align-items: flex-start;
          }
          
          .message-content {
            background: #ffffff;
            color: #1f2937;
            border-radius: 20px 20px 20px 5px;
            padding: 12px 16px;
            margin-bottom: 4px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e7eb;
            position: relative;
            
            &::before {
              content: '';
              position: absolute;
              bottom: -2px;
              left: -8px;
              width: 20px;
              height: 20px;
              background: #ffffff;
              border-radius: 0 0 0 20px;
              transform: rotate(-45deg);
              z-index: -1;
            }
            
            // 表单提交消息样式
            &.form-submit-message {
              background: #f0fdf4;
              border-color: #10b981;
              color: #065f46;
              
              &::before {
                background: #f0fdf4;
              }
              
              .form-data-preview {
                margin-top: 8px;
                padding: 8px;
                background: #ecfdf5;
                border-radius: 6px;
                border: 1px solid #d1fae5;
                
                .form-data-header {
                  font-size: 12px;
                  font-weight: 600;
                  color: #059669;
                  margin-bottom: 6px;
                }
                
                .form-data-content {
                  .form-data-item {
                    display: flex;
                    justify-content: space-between;
                    padding: 2px 0;
                    font-size: 12px;
                    
                    .data-key {
                      font-weight: 500;
                      color: #047857;
                    }
                    
                    .data-value {
                      color: #065f46;
                      max-width: 60%;
                      word-break: break-word;
                    }
                  }
                }
              }
            }
            
            // 错误消息样式
            &.error-message {
              background: #fef2f2;
              border-color: #ef4444;
              color: #7f1d1d;
              
              &::before {
                background: #fef2f2;
              }
            }
            
            // 需要输入状态样式
            &.needs-input {
              background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
              border: none;
              color: #92400e;
              padding: 14px 18px;
              position: relative;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(245, 158, 11, 0.2);
              
              &::before {
                display: none;
              }
              
              .message-text {
                font-weight: 500;
                font-size: 15px;
                letter-spacing: 0.02em;
                display: flex;
                align-items: center;
                gap: 8px;
                
                &::before {
                  content: '📝';
                  font-size: 16px;
                  flex-shrink: 0;
                }
              }
            }
            
            // 完成状态样式
            &.is-done {
              background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
              border: none;
              color: #064e3b;
              padding: 14px 18px;
              position: relative;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
              
              &::before {
                display: none;
              }
              
              .message-text {
                font-weight: 500;
                font-size: 15px;
                letter-spacing: 0.02em;
                line-height: 1.6;
                display: flex;
                align-items: center;
                gap: 8px;
                
                &::before {
                  content: '✅';
                  font-size: 16px;
                  flex-shrink: 0;
                }
              }
            }
          }
        }

      .message-content {
        .message-text {
          margin: 0;
          line-height: 1.4;
          font-size: 15px;
          word-wrap: break-word;
          
          // 特殊消息类型样式
          :deep(.system-message) {
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            padding: 6px 10px;
            margin: 8px 0;
            font-size: 12px;
            color: #6b7280;
            font-family: 'JetBrains Mono', 'Courier New', monospace;
          }
          
          :deep(.thought-message) {
            background: #eff6ff;
            border: 1px solid #3b82f6;
            border-radius: 8px;
            padding: 6px 10px;
            margin: 8px 0;
            font-size: 13px;
            color: #1d4ed8;
            font-style: italic;
          }
          
          :deep(.file-message) {
            background: #f0fdf4;
            border: 1px solid #10b981;
            border-radius: 8px;
            padding: 6px 10px;
            margin: 8px 0;
            font-size: 13px;
            color: #059669;
          }
        }
      }
      
      .message-meta {
        font-size: 11px;
        color: #9ca3af;
        margin: 0 8px;
        
        .message-time {
          font-weight: 500;
        }

        .streaming-indicator {
          color: #3b82f6;
          font-weight: 600;
          animation: pulse 2s infinite;
        }
        
        .form-submit-indicator {
          color: #10b981;
          font-weight: 600;
          background: #f0fdf4;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
        }
        
        .error-indicator {
          color: #ef4444;
          font-weight: 600;
          background: #fef2f2;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
        }
        
        .needs-input-indicator {
          color: #f59e0b;
          font-weight: 600;
          background: #fef3c7;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
        }
        
        .done-indicator {
          color: #10b981;
          font-weight: 600;
          background: #d1fae5;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
        }
      }
    }

    .typing-indicator {
      display: flex;
      align-items: center;
      margin-bottom: 1rem;
      
      .message-avatar {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: #f3f4f6;
        color: #374151;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.8rem;
        font-weight: 600;
        margin-right: 8px;
        flex-shrink: 0;
        border: 1px solid #d1d5db;
      }
      
      .typing-content {
        background: #ffffff;
        border-radius: 20px 20px 20px 5px;
        padding: 12px 16px;
        border: 1px solid #e5e7eb;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        
        .typing-dots {
          display: flex;
          gap: 4px;
          align-items: center;

          span {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #9ca3af;
            animation: typing 1.4s infinite;

            &:nth-child(1) { animation-delay: 0ms; }
            &:nth-child(2) { animation-delay: 200ms; }
            &:nth-child(3) { animation-delay: 400ms; }
          }
        }
      }
    }
  }

  .chat-input-area {
    background: #ffffff;
    border-top: 1px solid #e5e7eb;
    padding: 1rem;
    flex-shrink: 0; // 确保输入区域不会被压缩

    .input-wrapper {
      display: flex;
      gap: 0.5rem;
      align-items: flex-end;
      background: #f9fafb;
      border-radius: 22px;
      padding: 8px 12px;
      border: 1px solid #d1d5db;
      transition: border-color 0.2s ease;
      
      &:focus-within {
        border-color: #3b82f6;
      }
      
      .message-input {
        flex: 1;
        
        :deep(.el-textarea) {
          background: transparent;
          border: none;
          box-shadow: none;
          
          .el-textarea__inner {
            background: transparent;
            border: none;
            box-shadow: none;
            resize: none;
            font-size: 16px;
            line-height: 1.4;
            color: #1f2937;
            padding: 8px 0;
            min-height: 20px;
            
            &:focus {
              border: none;
              box-shadow: none;
            }
            
            &::placeholder {
              color: #9ca3af;
            }
          }
        }
      }
      
      .send-button {
        flex-shrink: 0;
        width: 32px;
        height: 32px;
        min-height: 32px;
        border-radius: 50%;
        background: #3b82f6;
        border: none;
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        transition: all 0.2s ease;
        
        &:hover {
          transform: scale(1.05);
          background: #2563eb;
        }
        
        &:active {
          transform: scale(0.95);
        }
        
        &:disabled {
          background: #374151;
          color: #6b7280;
          transform: none;
        }
        
        .el-loading-spinner {
          font-size: 12px;
        }
      }
    }
  }
}

// B部分：动态渲染面板
.dynamic-panel {
  width: 500px; // 增加动态面板宽度到500px
  min-width: 450px;
  max-width: 35%; // 最大占页面的35%
  background: #ffffff;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    border-bottom: 1px solid #e5e7eb;
    background: #f9fafb;
    color: #1f2937;

    h4 {
      margin: 0;
      color: #1f2937;
      font-weight: 600;
    }
    
    .panel-controls {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      
      .panel-status {
        font-size: 0.75rem;
        color: #6b7280;
        background: #f3f4f6;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
      }
      
      .el-button {
        color: #6b7280;
        border: none;
        background: #f3f4f6;
        border-radius: 6px;
        
        &:hover {
          background: #e5e7eb;
          color: #374151;
        }
      }
    }
  }

  .panel-content {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
    background: #f9fafb;
    
    // 自定义滚动条
    &::-webkit-scrollbar {
      width: 6px;
    }
    
    &::-webkit-scrollbar-track {
      background: #f3f4f6;
      border-radius: 3px;
    }
    
    &::-webkit-scrollbar-thumb {
      background: #d1d5db;
      border-radius: 3px;
      
      &:hover {
        background: #9ca3af;
      }
    }
    
    // 空状态
    .empty-state {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      min-height: 200px;
    }
    
    // 卡片容器
    .render-cards-container {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      
      .render-card {
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
        transition: all 0.2s ease;
        
        &:hover {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          background: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
          
          .card-title {
            font-weight: 600;
            color: #1f2937;
            font-size: 0.95rem;
          }
          
          .card-type {
            font-size: 0.75rem;
            color: #6b7280;
            font-family: 'JetBrains Mono', monospace;
            margin-left: 0.5rem;
          }
          
          .el-button {
            margin-left: auto;
          }
        }
        
        .card-content {
          padding: 1rem;
          // 移除固定的 max-height，让内容自适应
          // 如果内容超过视口高度的60%，才显示滚动条
          max-height: 60vh;
          overflow-y: auto;
          
          // 自定义滚动条
          &::-webkit-scrollbar {
            width: 4px;
          }
          
          &::-webkit-scrollbar-track {
            background: #f3f4f6;
          }
          
          &::-webkit-scrollbar-thumb {
            background: #d1d5db;
            border-radius: 2px;
          }
        }
      }
    }
  }
}

// 动画
@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

@keyframes slideInUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .container {
    &.wide-container {
      padding: 0 2rem;
    }
  }
  
  .dynamic-panel {
    width: 450px;
    max-width: 40%;
  }
}

@media (max-width: 768px) {
  .agent-chat-container {
    background: #f8f9fa;
  }
  
  .chat-main {
    padding: 0.5rem 0;
  }
  
  .chat-layout {
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .dynamic-panel {
    width: 100%;
    height: 300px;
    order: 2;
  }
  
  .chat-section {
    order: 1;
    
    &.full-width {
      height: calc(100vh - 160px);
    }
    
    .chat-messages {
      min-height: 0;
      padding: 0.5rem;
    }
    
    .message-item {
      .message-wrapper {
        max-width: 85% !important;
      }
      
      .message-content {
        padding: 10px 14px;
        font-size: 14px;
      }
      
      .message-avatar {
        width: 24px !important;
        height: 24px !important;
        font-size: 0.7rem;
      }
      
      .message-meta {
        font-size: 10px;
        margin: 0 6px;
      }
    }
    
    .chat-input-area {
      padding: 0.5rem;
      
      .input-wrapper {
        padding: 6px 10px;
        
        .message-input {
          :deep(.el-textarea__inner) {
            font-size: 14px;
            min-height: 18px;
          }
        }
        
        .send-button {
          width: 28px;
          height: 28px;
          min-height: 28px;
          font-size: 12px;
        }
      }
    }
  }
  
  .chat-header {
    .container {
      padding: 0 1rem;
      
      &.wide-container {
        padding: 0 1rem;
      }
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
    }
  }
}

// 设置对话框样式
:deep(.el-dialog) {
  .app-config-info {
    margin-bottom: 1rem;
    
    .config-details {
      p {
        margin: 0.5rem 0;
        font-size: 0.9rem;
        
        strong {
          color: #1f2937;
        }
      }
    }
  }
  
  .personal-settings {
    .form-help {
      font-size: 0.8rem;
      color: #6b7280;
      margin-top: 0.25rem;
    }
    
    .el-divider {
      margin: 1rem 0;
    }
  }
}
</style> 
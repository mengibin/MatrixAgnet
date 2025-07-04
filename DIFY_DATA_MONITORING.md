# Dify 聊天机器人数据监听系统

## 概述
本系统提供了一个强大的数据监听和捕获功能，可以实时监听和记录Dify聊天机器人的所有交互数据。

## 主要功能

### 1. 实时数据监听
- **全面监听**：捕获所有来自Dify iframe的消息
- **多类型支持**：处理多种消息类型（用户输入、AI响应、对话ID、反馈等）
- **实时展示**：侧边栏实时显示最新的5条数据流

### 2. 数据分类处理
支持以下消息类型：

#### 基础消息类型
- `message` - 通用消息
- `bot_response` - AI机器人响应
- `user_input` - 用户输入
- `conversation_start` - 对话开始
- `conversation_end` - 对话结束
- `conversation_id` - 对话ID
- `feedback` - 用户反馈

#### 流式数据类型 ⭐
- `stream_start` - 流式响应开始
- `stream_chunk` / `chunk` - 流式数据块
- `stream_end` / `stream_finish` - 流式响应结束
- `text_chunk` - 文本数据块
- `text_replace` - 文本替换
- `agent_thought` - AI思考过程

### 3. 统计分析
- **消息统计**：总消息数、用户消息数、AI回复数
- **性能分析**：平均响应时间、总响应时间
- **会话信息**：会话时长、对话ID
- **数据量统计**：已捕获数据条数
- **流式数据统计** ⭐：数据块数量、流时长、累积内容长度

### 4. 数据导出
- **完整报告**：包含对话信息、统计数据、消息记录
- **原始数据**：导出所有捕获的原始数据
- **JSON格式**：标准JSON格式，便于后续分析

## 使用方法

### 1. 开启数据监听
1. 点击右上角的"设置"按钮
2. 开启"数据监听"开关
3. 可选择开启"数据导出"功能

### 2. 实时监控
- 侧边栏显示实时统计数据
- 查看数据监听状态
- 观察最新的数据流

### 3. 数据管理
- **导出数据**：点击"导出数据"按钮
- **下载报告**：点击"下载报告"按钮
- **清空数据**：点击"清空数据"按钮

## 技术实现

### 1. 消息监听机制
```javascript
// 监听iframe消息
window.addEventListener('message', handleIframeMessage)

// 处理消息
const handleIframeMessage = (event) => {
  const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
  captureMessageData(data)
  // 根据消息类型进行处理
}
```

### 2. 数据捕获
```javascript
const captureMessageData = (data) => {
  const capturedMessage = {
    id: Date.now() + Math.random(),
    timestamp: new Date().toISOString(),
    type: data.type || 'unknown',
    data: data,
    conversationId: conversationId.value,
    agentId: currentAgent.value?.id
  }
  allCapturedData.value.push(capturedMessage)
}
```

### 3. 响应时间计算
```javascript
const handleBotResponse = (payload) => {
  const responseTime = Date.now() - lastUserInput
  messageStats.value.totalResponseTime += responseTime
  messageStats.value.averageResponseTime = 
    messageStats.value.totalResponseTime / messageStats.value.botResponses
}
```

### 4. 流式数据处理 ⭐
```javascript
// 流开始处理
const handleStreamStart = (payload) => {
  streamingData.value.isStreaming = true
  streamingData.value.currentStreamId = payload.id || Date.now()
  streamingData.value.streamChunks = []
  streamingData.value.streamStartTime = Date.now()
  streamingData.value.accumulatedContent = ''
}

// 流数据块处理
const handleStreamChunk = (payload) => {
  const content = payload.content || payload.delta || ''
  
  // 累积内容
  streamingData.value.accumulatedContent += content
  
  // 实时更新显示
  latestResponse.value = {
    content: streamingData.value.accumulatedContent,
    isStreaming: true,
    chunkCount: streamingData.value.streamChunks.length
  }
}

// 流结束处理
const handleStreamEnd = (payload) => {
  const streamDuration = Date.now() - streamingData.value.streamStartTime
  const responseTime = streamingData.value.streamStartTime - userInputTime + streamDuration
  
  // 创建完整消息记录
  const completeMessage = {
    content: streamingData.value.accumulatedContent,
    streamInfo: {
      chunkCount: streamingData.value.streamChunks.length,
      streamDuration: streamDuration,
      totalResponseTime: responseTime
    }
  }
  
  messages.value.push(completeMessage)
}
```

## 数据结构

### 1. 捕获的消息数据
```json
{
  "id": "1642089600000.123456",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "type": "bot_response",
  "data": {
    "content": "AI回复内容",
    "metadata": {}
  },
  "conversationId": "conv_123456",
  "agentId": 1
}
```

### 2. 统计数据
```json
{
  "total": 10,
  "userMessages": 5,
  "botResponses": 5,
  "averageResponseTime": 1500,
  "totalResponseTime": 7500
}
```

### 3. 导出报告格式
```json
{
  "conversationInfo": {
    "id": "conv_123456",
    "agentId": 1,
    "agentName": "智能助手",
    "startTime": "2024-01-15T10:00:00.000Z",
    "endTime": "2024-01-15T10:30:00.000Z",
    "duration": "30:00"
  },
  "statistics": {
    "totalMessages": 10,
    "userMessages": 5,
    "botResponses": 5,
    "averageResponseTime": 1500
  },
  "messages": [...],
  "allCapturedData": [...]
}
```

## 监听的Dify消息类型

### 1. 标准消息格式
Dify通常发送以下格式的消息：
```javascript
{
  type: 'message',
  payload: {
    content: '消息内容',
    isUser: false,
    timestamp: '2024-01-15T10:30:00.000Z'
  }
}
```

### 2. 流式数据格式 ⭐
Dify的流式响应通常包含以下几种格式：

#### 流开始
```javascript
{
  type: 'stream_start',
  payload: {
    id: 'stream_123456',
    messageId: 'msg_789'
  }
}
```

#### 流数据块
```javascript
{
  type: 'stream_chunk', // 或 'chunk', 'text_chunk'
  payload: {
    content: '增量文本内容',
    delta: '新增的文本',
    index: 0
  }
}
```

#### 流结束
```javascript
{
  type: 'stream_end', // 或 'stream_finish'
  payload: {
    id: 'stream_123456',
    final: true
  }
}
```

### 3. 扩展消息类型
系统还支持监听以下扩展消息：
- 对话开始/结束事件
- 用户反馈事件
- 系统状态变化
- 错误信息
- AI思考过程 (`agent_thought`)
- 文本替换 (`text_replace`)

## 配置选项

### 1. 设置参数
```javascript
const settings = ref({
  displayMode: 'widget',          // 显示模式
  showResponsePanel: true,        // 响应面板
  autoScroll: true,              // 自动滚动
  captureAllMessages: true,       // 数据监听
  enableDataExport: true         // 数据导出
})
```

### 2. 数据限制
- 最大保存1000条捕获数据
- 最大保存50个用户输入时间戳
- 实时数据流显示最新5条

## 性能优化

### 1. 内存管理
- 自动清理过期数据
- 限制数据存储量
- 优化数据结构

### 2. 处理性能
- 异步数据处理
- 防抖机制
- 错误容错

## 故障排除

### 1. 监听不到数据
- 检查Dify URL是否正确
- 确认iframe加载完成
- 检查浏览器控制台错误

### 2. 数据格式异常
- 查看控制台日志
- 检查Dify返回数据格式
- 验证JSON解析

### 3. 导出失败
- 检查浏览器下载权限
- 确认数据不为空
- 查看文件大小限制

## 最佳实践

### 1. 开发调试
- 开启浏览器开发者工具
- 监控Network面板
- 查看Console日志

### 2. 数据分析
- 定期导出数据备份
- 分析用户交互模式
- 监控系统性能

### 3. 隐私保护
- 注意敏感数据处理
- 遵循数据保护法规
- 定期清理过期数据

## 扩展功能

### 1. 可扩展的消息处理
系统支持添加新的消息类型处理器：
```javascript
const handleCustomMessage = (payload) => {
  // 自定义处理逻辑
}
```

### 2. 数据分析插件
可以添加更多的数据分析功能：
- 情感分析
- 关键词提取
- 用户行为分析

### 3. 实时推送
支持将数据推送到外部系统：
- WebSocket推送
- API回调
- 消息队列

## 流式数据特性 ⭐

### 1. 实时流状态显示
- 🌊 流式传输状态指示器
- 📊 实时数据块计数
- ⏱️ 流传输时长统计
- 📈 累积内容长度显示

### 2. 智能流检测
- 自动识别流式数据格式
- 支持多种流消息类型
- 兼容不同的Dify版本
- 容错处理机制

### 3. 流数据完整性
- 完整的流生命周期跟踪
- 数据块顺序保持
- 内容累积机制
- 流结束确认

## 更新日志

### v1.1.0 (2024-01-15) ⭐
- **新增流式数据支持**
- 支持Dify流式响应监听
- 实时流状态显示
- 流数据块追踪和统计
- 增强的响应时间计算
- 流式数据可视化界面

### v1.0.0 (2024-01-15)
- 初始版本发布
- 基础消息监听功能
- 数据捕获和导出
- 实时统计展示
- 完整的用户界面

## 技术支持

如果您在使用过程中遇到问题，请：
1. 检查浏览器控制台错误信息
2. 查看本文档的故障排除部分
3. 联系技术支持团队

## 注意事项

1. **隐私保护**：确保遵守数据保护法规
2. **性能影响**：大量数据可能影响页面性能
3. **存储限制**：浏览器本地存储有限制
4. **兼容性**：确保Dify版本兼容
5. **安全性**：注意跨域安全问题 
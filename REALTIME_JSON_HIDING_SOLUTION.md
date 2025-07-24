# 实时 JSON 代码块隐藏解决方案

## 问题描述
用户报告 JSON 代码块仍然在聊天框中显示，即使在 `message_end` 时处理也为时已晚，因为用户已经看到了包含 JSON 的内容。

## 解决方案
实现两层处理机制：

### 1. 流式处理器（实时隐藏）
- **文件**：`/src/utils/streamProcessor.js`
- **功能**：在流式接收过程中实时检测并隐藏 JSON 代码块
- **优势**：用户永远不会看到 JSON 代码块

### 2. 消息处理器（完整处理）
- **文件**：`/src/utils/messageProcessor.js`
- **功能**：在消息完成后进行完整的 JSON 提取和处理
- **优势**：确保数据完整性和正确的渲染

## 工作流程

```
流式接收
  ↓
实时隐藏 JSON 代码块（streamProcessor）
  ↓
显示处理后的内容
  ↓
消息完成
  ↓
完整处理和数据提取（messageProcessor）
  ↓
创建动态渲染卡片
```

## 关键代码

### AgentChat.vue 中的流式处理
```javascript
// 累积原始内容
if (!assistantMessage.originalContent) {
  assistantMessage.originalContent = ''
}
assistantMessage.originalContent += answerContent

// 实时处理显示内容，隐藏 JSON 代码块
const processed = processStreamContent(assistantMessage.originalContent, '')
assistantMessage.content = processed.displayContent
```

## 特性

1. **实时检测**：边接收边处理，不等待消息完成
2. **智能处理**：
   - 检测未闭合的代码块
   - 只移除 JSON 代码块
   - 保留其他代码块和文本
3. **保持原始数据**：`originalContent` 保存完整内容

## 测试

1. **流式测试页面**：`http://localhost:3001/TEST_STREAM_HIDING.html`
   - 模拟流式传输
   - 实时显示处理效果
   
2. **完整测试页面**：`http://localhost:3001/TEST_JSON_HIDING.html`
   - 测试各种 JSON 格式

## 调试日志

开启调试模式后可看到：
- `🎯 实时隐藏 JSON 代码块` - 流式处理中检测到 JSON
- `🔍 实时检测到 JSON 代码块，将其隐藏` - 正在移除 JSON
- `📥 流式处理` - 显示处理统计

## 优势

1. **用户体验**：用户看不到技术性的 JSON 内容
2. **实时性**：不需要等待消息完成
3. **准确性**：正确处理未闭合的代码块
4. **数据完整**：原始内容保留，用于后续处理

## 注意事项

- 只隐藏 \`\`\`json 或 \`\`\` 包裹的 JSON 内容
- 内联 JSON 不会被隐藏
- 原始内容存储在 `assistantMessage.originalContent` 中
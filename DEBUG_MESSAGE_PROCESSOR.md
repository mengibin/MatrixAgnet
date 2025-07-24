# 消息处理器调试指南

## 问题诊断

如果消息没有被正确处理，请按以下步骤检查：

### 1. 开启调试模式
在 AgentChat 设置中开启调试模式，或在代码中设置：
```javascript
settings.value.debugMode = true
```

### 2. 检查控制台日志

查看以下关键日志：

#### 流式接收阶段
- `📥 缓存流式内容` - 确认内容被缓存
- `📝 处理流式块` - 消息处理器接收到内容

#### 处理阶段
- `📌 message_end 事件` - 消息结束事件触发
- `🔄 开始处理消息` - 开始处理缓存的消息
- `📦 缓存的消息内容` - 显示缓存内容
- `📋 提取的块` - 显示提取结果
- `✅ 找到 final_answer` - 找到特殊状态
- `✅ 消息处理成功` - 处理完成

#### 渲染阶段
- `📝 生成的显示消息` - 生成的消息列表
- `➕ 添加系统消息` - 添加特殊状态消息
- `🎨 准备创建渲染卡片` - 创建动态卡片

### 3. 常见问题

#### 问题：消息没有被处理
**原因**：消息ID不匹配或缓存失败

**解决**：
1. 确认消息ID在整个流程中保持一致
2. 检查是否有错误日志
3. 确认 message_end 事件被触发

#### 问题：JSON没有被识别
**原因**：JSON格式不正确或不在代码块中

**解决**：
1. 确保JSON使用 \`\`\`json 代码块包裹
2. 或确保是有效的内联JSON
3. 检查JSON语法是否正确

#### 问题：特殊状态消息没有显示
**原因**：final_answer 结构不正确

**正确格式**：
```json
{
  "final_answer": {
    "status": "input_required", // 或 "Done"
    "message": "消息内容",
    "input_fields": [] // 仅 input_required 需要
  }
}
```

### 4. 测试工具

使用测试页面验证消息处理器：
```
http://localhost:3001/test-message-processor.html
```

### 5. 手动测试步骤

1. 在聊天中发送测试消息：
```
测试消息

```json
{
  "final_answer": {
    "status": "input_required",
    "message": "请输入信息"
  }
}
```
```

2. 检查：
   - 聊天框是否只显示"测试消息"
   - 是否添加了橙色的"请输入信息"消息
   - 控制台是否有相关日志

### 6. 代码检查点

确保以下代码正确：

1. **导入消息处理器**
```javascript
import { messageProcessor } from '@/utils/messageProcessor'
```

2. **流式处理**
```javascript
messageProcessor.processStreamChunk(assistantMessage.id, answerContent)
```

3. **消息完成处理**
```javascript
const processedMessage = await messageProcessor.finishMessage(assistantMessage.id)
```

### 7. 如果仍有问题

1. 清除浏览器缓存
2. 重启开发服务器
3. 检查浏览器控制台的错误信息
4. 确认 `/src/utils/messageProcessor.js` 文件存在且无语法错误

## 快速修复

如果需要临时禁用消息处理器，可以在 `message_end` 事件中注释掉处理代码：

```javascript
// const processedMessage = await messageProcessor.finishMessage(assistantMessage.id)
// 直接使用原始内容
scrollToBottom()
```
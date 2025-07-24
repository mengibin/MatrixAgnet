# 动态渲染时序修复

## 问题描述
之前的问题是内容替换发生在 InputRenderer 组件渲染之前，导致替换失败或时机不对。

## 解决方案

### 1. 将 `analyzeAndRender` 改为异步函数
- 添加了 `async` 关键字
- 可以使用 `await nextTick()` 等待 DOM 更新

### 2. 移动内容替换逻辑
- 从 `handleDifyEvent` 中移除了即时替换逻辑
- 替换逻辑现在在 `analyzeAndRender` 函数中执行
- 只在创建了 InputRenderer 卡片后才进行替换

### 3. 替换时序
```javascript
// 新的流程：
1. 收到消息 -> 保存 finalAnswer 数据
2. message_end 事件 -> 调用 analyzeAndRender
3. analyzeAndRender 创建卡片并推入 renderCards
4. 等待 nextTick() 确保卡片渲染
5. 延迟 300ms 确保 InputRenderer 完全渲染
6. 执行内容替换
```

### 4. 关键代码变化

#### 在 handleDifyEvent 中：
```javascript
// 只保存数据，不进行替换
const extractedJson = extractJsonFromContent(assistantMessage.content)
if (extractedJson && extractedJson.final_answer) {
  assistantMessage.finalAnswer = extractedJson.final_answer
  console.log('💾 保存finalAnswer数据供analyzeAndRender使用:', assistantMessage.finalAnswer)
}
```

#### 在 analyzeAndRender 中：
```javascript
// 创建卡片后，等待渲染完成再替换
if (answerType === 'input' && message.finalAnswer) {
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
```

## 测试步骤

1. 发送一个会返回 `input_required` 状态的请求
2. 观察控制台日志顺序：
   - 应该先看到 "💾 保存finalAnswer数据"
   - 然后看到 "🎨 创建新的渲染卡片"
   - 最后看到 "🔄 InputRenderer渲染完成，现在替换消息内容"
3. 确认消息内容被正确替换为简洁的单行文本
4. 确认 InputRenderer 在右侧面板正确显示

## 优势

1. **时序正确**：确保组件渲染完成后才进行内容替换
2. **代码清晰**：替换逻辑集中在一个地方
3. **可维护性**：更容易理解和调试
4. **用户体验**：避免闪烁和内容跳动
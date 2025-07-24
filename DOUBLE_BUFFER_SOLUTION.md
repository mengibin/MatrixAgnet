# 双缓冲区解决方案 - 实时隐藏JSON

## 问题回顾
用户报告JSON代码块在流式传输时仍然显示，只在消息结束时才被替换，导致用户能看到JSON内容的闪现。

## 根本原因
之前的方案存在以下问题：
1. 每次处理整个内容，导致已隐藏的JSON又重新出现
2. 无法正确处理跨多个数据块的代码块
3. 代码块未完全接收时的处理不当

## 双缓冲区策略

### 核心思想
使用两个缓冲区：
- **显示缓冲区（displayBuffer）**：存储可以安全显示的内容（已处理，JSON已移除）
- **累积缓冲区（accumulateBuffer）**：存储待处理的内容（可能包含未闭合的代码块）

### 工作流程

```
新数据块到达
    ↓
添加到累积缓冲区
    ↓
检查累积缓冲区
    ↓
是否有未闭合的代码块？
    ├─ 否 → 处理全部内容 → 更新显示缓冲区 → 清空累积缓冲区
    └─ 是 → 分割内容
            ├─ 代码块之前的内容 → 处理 → 添加到显示缓冲区
            └─ 未闭合的代码块 → 保留在累积缓冲区
```

### 实现细节

1. **数据结构**
```javascript
let assistantMessage = {
  content: '',           // 最终显示内容
  originalContent: '',   // 原始内容
  displayBuffer: '',     // 显示缓冲区
  accumulateBuffer: '',  // 累积缓冲区
  // ...
}
```

2. **流式处理**
```javascript
// 新数据到达
assistantMessage.accumulateBuffer += answerContent

// 处理累积缓冲区
const safeContent = processAccumulatedContent(assistantMessage.accumulateBuffer)

// 更新显示
assistantMessage.displayBuffer = safeContent.displayContent
assistantMessage.content = safeContent.displayContent

// 保留未处理内容
assistantMessage.accumulateBuffer = safeContent.pendingContent || ''
```

3. **智能分割**
- 检测代码块边界（```标记）
- 只显示完整处理的内容
- 未闭合的代码块暂存，等待完整接收

### 优势

1. **无闪烁**：JSON代码块从不会显示给用户
2. **实时性**：非代码块内容立即显示
3. **准确性**：正确处理跨块的代码块
4. **性能好**：避免重复处理已处理的内容

### 测试

创建了测试页面 `/public/test-double-buffer.html`，对比展示：
- 双缓冲区处理（无闪烁）
- 单缓冲区处理（有闪烁）

## 结果

使用双缓冲区策略后：
- JSON代码块在传输过程中完全不可见
- 用户体验流畅，无内容闪烁
- 正确处理各种边界情况
# 流式JSON隐藏问题调试

## 问题描述
用户报告JSON代码块在流式传输时仍然显示，只在最后才被替换。

## 问题分析

### 1. 当前流程
```
流式接收 → processStreamContent → 更新 assistantMessage.content → Vue更新 → 显示
                ↓
         message_end → finishMessage → 保留实时处理结果
```

### 2. 可能的问题点

#### 问题1：processedContent 字段可能未正确初始化
- 在创建 assistantMessage 时已添加 processedContent 字段
- ✓ 已修复

#### 问题2：Vue 响应式更新可能丢失字段
- 使用展开运算符时可能丢失新增字段
- ✓ 已修复

#### 问题3：streamProcessor 逻辑问题
- 增量处理逻辑可能有问题
- 需要进一步调试

### 3. 调试方案

在 handleDifyEvent 中添加详细日志：

```javascript
console.log('🔍 流式处理调试:', {
  chunk: answerContent,
  beforeProcessed: assistantMessage.processedContent,
  afterProcessed: processed.displayContent,
  hasJson: processed.hasJson,
  isProcessing: processed.isProcessing
})
```

### 4. 核心问题

实际上，问题可能是：
1. `processedContent` 累积方式不对
2. 未正确处理代码块边界
3. Vue 更新时机问题

### 5. 解决方案

需要重新思考流式处理策略：
- 方案A：只在代码块完全接收后处理
- 方案B：实时隐藏，但需要更智能的边界检测
- 方案C：使用双缓冲区，一个用于显示，一个用于累积
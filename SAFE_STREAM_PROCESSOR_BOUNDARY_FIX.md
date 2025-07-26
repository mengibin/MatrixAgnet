# SafeStreamProcessor 块边界问题修复

## 问题描述

用户报告在处理以下内容时，第一个 `{` 字符丢失：

输入：
```
好的，用户想要设计一个压缩弹簧。让我帮您分析需求。

{"final_answer": {"status": "input_required", "message": "缺少关键参数", "input_fields": [{"name": "type", "label": "类型"}]}}

请提供以上参数。
```

输出：
```
好的，用户想要设计一个压缩弹簧。让我帮您分析需求。

"final_answer": {"status": "input_required", "message": "缺少关键参数", "input_fields": [{"name": "type", "label": "类型"}]}}

请提供以上参数。
```

## 根本原因

问题发生在流式传输的块边界处。当 `{` 字符出现在数据块的末尾时：

1. 数据块：`...让我帮您分析需求。\n\n{`
2. 此时代码尝试预览后续内容来判断是否是 JSON
3. 但后续内容还未到达，预览只有 `{`，不匹配 JSON 模式
4. 结果 `{` 被当作普通字符输出

## 原始代码问题

```javascript
// 检查后续内容是否像JSON
const preview = this.workingBuffer.substring(pos, Math.min(pos + 30, this.workingBuffer.length))
if (preview.match(/^\s*[\{\[]\s*"/) || preview.match(/^\s*[\{\[]\s*\d/)) {
  // 确认是JSON
} else {
  // 不像JSON，作为普通字符处理（问题所在！）
}
```

## 解决方案

### 1. 引入潜在 JSON 标记

```javascript
this.potentialJsonStart = -1  // 潜在JSON开始位置
```

### 2. 延迟判断策略

当检测到 `{` 或 `[` 时：
- 如果有足够的预览内容（至少10个字符）→ 立即判断
- 如果预览内容不足 → 标记为潜在 JSON，等待更多数据

```javascript
if (pos + 10 <= this.workingBuffer.length) {
  // 有足够的预览内容，可以判断
  const preview = this.workingBuffer.substring(pos, pos + 30)
  if (this.looksLikeJson(preview)) {
    // 确认是JSON
  }
} else {
  // 预览不够，等待更多数据
  this.potentialJsonStart = pos
  break  // 停止处理，保留在缓冲区
}
```

### 3. 安全内容释放

只释放确认安全的内容：

```javascript
if (this.potentialJsonStart >= 0) {
  // 只释放JSON之前的内容
  if (this.potentialJsonStart > 0) {
    this.safeContent += this.workingBuffer.substring(0, this.potentialJsonStart)
    this.workingBuffer = this.workingBuffer.substring(this.potentialJsonStart)
  }
  // 保留可能的JSON，等待更多数据
}
```

### 4. 最终处理

在 `getFinalContent` 中处理未确认的潜在 JSON：

```javascript
if (this.potentialJsonStart >= 0) {
  const potential = this.workingBuffer.substring(this.potentialJsonStart)
  if (potential.includes('"final_answer"') || potential.includes('"status"')) {
    // 隐藏
    this.safeContent += this.workingBuffer.substring(0, this.potentialJsonStart)
  } else {
    // 不是特殊JSON，全部输出
    this.safeContent += this.workingBuffer
  }
}
```

## 其他改进

### 1. 更准确的 JSON 检测

```javascript
looksLikeJson(preview) {
  return preview.match(/^[\{\[]\s*"/) ||     // {"key" 或 ["item"
         preview.match(/^[\{\[]\s*\d/) ||     // {123 或 [123
         preview.match(/^[\{\[]\s*[\{\[]/) || // {{ 或 [[
         preview.match(/^[\{\[]\s*\}/) ||     // {} 空对象
         preview.match(/^[\{\[]\s*\]/)        // [] 空数组
}
```

### 2. 字符串状态跟踪

用户的改进已经包含了正确的字符串和转义状态跟踪：

```javascript
if (this.jsonTracker.escaped) {
  this.jsonTracker.escaped = false
} else if (char === '\\') {
  this.jsonTracker.escaped = true
} else if (char === '"' && !this.jsonTracker.escaped) {
  this.jsonTracker.inString = !this.jsonTracker.inString
}
```

## 测试验证

创建了多个测试工具：
- `/public/test-missing-brace.html` - 专门测试丢失大括号问题
- `/public/test-trace-states.html` - 状态跟踪调试工具
- `/public/test-safe-processor.html` - 综合测试工具

## 总结

通过引入"潜在 JSON"的概念和延迟判断策略，解决了在流式传输块边界处 JSON 检测失败的问题。现在处理器会：

1. 在数据不足时暂停判断
2. 保留潜在的 JSON 在缓冲区
3. 等待更多数据到达后再做判断
4. 确保不会错误地将 JSON 的开始字符当作普通文本输出
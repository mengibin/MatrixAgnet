# 内联 JSON 提取修复

## 问题描述

用户报告当消息中包含内联 JSON（不在 ```json...``` 代码块中）时，系统没有正确提取，导致 JSON 内容仍然在聊天框中显示，而不是创建动态渲染卡片。

### 问题示例
```
工具调用失败，但根据已有知识，常见弹簧材料包括：65Mn（高弹性）...{"final_answer": {"status": "Done", "message": "..."}}
```

## 根本原因

原代码中 `extractJsonBlocks` 方法只在没有找到任何代码块时才尝试提取内联 JSON：

```javascript
// 旧逻辑
if (blocks.length === 0) {  // 只有在完全没有内容时才提取内联 JSON
  const inlineJson = this.extractInlineJson(text)
  // ...
}
```

这导致当消息包含文本内容时，不会进入内联 JSON 提取逻辑。

## 解决方案

### 1. 修改提取逻辑

更新 `extractJsonBlocks` 方法，让它在处理剩余文本时也检查内联 JSON：

```javascript
// 处理剩余文本
if (lastIndex < text.length) {
  const remainingText = text.substring(lastIndex)
  if (remainingText.trim()) {
    // 检查剩余文本中是否包含内联 JSON
    const processedRemaining = this.processTextWithInlineJson(remainingText)
    blocks.push(...processedRemaining)
  }
}
```

### 2. 新增处理方法

创建 `processTextWithInlineJson` 方法，专门处理包含内联 JSON 的文本：

```javascript
static processTextWithInlineJson(text) {
  const blocks = []
  
  // 尝试找到内联 JSON
  const jsonInfo = this.findJsonPositionInText(text)
  
  if (jsonInfo) {
    // 分离文本和 JSON
    // 递归处理，支持多个内联 JSON
  }
  
  return blocks
}
```

## 特性

1. **递归处理**：支持一个消息中包含多个内联 JSON
2. **保持顺序**：正确分离 JSON 前后的文本内容
3. **标记来源**：内联 JSON 会被标记为 `isInline: true`
4. **兼容性**：不影响代码块中 JSON 的处理

## 测试用例

### 1. 纯内联 JSON
```
{"final_answer": {"status": "Done", "message": "任务已完成"}}
```

### 2. 文本 + 内联 JSON
```
工具调用失败，但根据已有知识...{"final_answer": {"status": "Done", "message": "..."}}
```

### 3. 多个内联 JSON
```
第一部分文本{"json1": {...}}中间文本{"json2": {...}}结束文本
```

### 4. 混合内容（代码块 + 内联 JSON）
```
```json
{"code_block": true}
```
还有内联 JSON：{"inline": true}
```

## 使用测试页面

访问 `/public/test-inline-json.html` 可以测试各种场景下的内联 JSON 提取。

## 结果

现在系统可以正确：
1. 提取不在代码块中的 JSON
2. 为 Done 状态创建动态渲染卡片
3. 为 input_required 状态创建输入表单
4. 保持消息的文本部分在聊天框显示

## 注意事项

- 内联 JSON 必须是有效的 JSON 格式
- 系统会自动识别 JSON 的开始和结束位置
- 支持嵌套的 JSON 对象
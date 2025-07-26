# JSON 处理完整流程总结

## 概述

系统支持两种 JSON 格式的处理：
1. **代码块中的 JSON**：使用 \`\`\`json...\`\`\` 包裹
2. **内联 JSON**：直接在文本中的 JSON 对象

## 处理流程

### 1. 流式传输阶段（实时处理）

**处理器**：`SafeStreamProcessor`（替代了 `DoubleBufferProcessor`）
- **功能**：实时隐藏代码块和内联的 JSON
- **原理**：智能缓冲策略，延迟显示潜在的 JSON 内容
- **效果**：
  - 代码块中的 JSON 被实时隐藏
  - 内联的 final_answer JSON 也被实时隐藏
  - 只显示确认安全的文本内容

```javascript
// 检测代码块
if (char === '`' && 后面还有两个`) {
  this.inCodeBlock = true
  // 开始收集代码块内容
}

// 检测内联 JSON
if (char === '{' && 可能是JSON开始) {
  // 进入缓冲模式，延迟显示
  this.potentialJsonStart = 0
  this.braceDepth = 1
}

// JSON 完成时判断
if (braceDepth === 0) {
  if (包含 "final_answer" 或 "status") {
    // 隐藏，不显示
  } else {
    // 普通内容，显示
  }
}
```

### 2. 消息完成阶段（后处理）

**处理器**：`MessageProcessor`
- **功能**：提取所有 JSON（代码块和内联）
- **原理**：全文扫描，智能识别 JSON 位置

#### 2.1 代码块 JSON 提取
```javascript
// 使用正则查找所有代码块
/```(?:json)?\s*([\s\S]*?)```/g

// 解析内容，提取 JSON 数据
```

#### 2.2 内联 JSON 提取（新增）
```javascript
// 递归处理文本，查找 JSON 对象
processTextWithInlineJson(text) {
  // 查找 { 开始的位置
  // 智能匹配到对应的 }
  // 提取并验证 JSON
}
```

## 数据流

```
用户输入
  ↓
流式接收
  ↓
安全流处理器（实时隐藏所有特殊 JSON）
  ↓
显示安全内容
  ↓
消息完成
  ↓
消息处理器（提取所有 JSON）
  ↓
根据 JSON 类型创建动态卡片
```

## 支持的场景

### 1. 纯代码块 JSON
```
这是说明文字。

\`\`\`json
{"final_answer": {"status": "Done", "message": "完成"}}
\`\`\`
```
- 流式传输时：JSON 被实时隐藏
- 消息完成后：创建 Done 渲染卡片

### 2. 纯内联 JSON
```
{"final_answer": {"status": "Done", "message": "完成"}}
```
- 流式传输时：被安全流处理器实时隐藏
- 消息完成后：识别并创建 Done 渲染卡片

### 3. 混合内容
```
工具调用失败。{"final_answer": {"status": "Done", "message": "已完成"}}
```
- 流式传输时：只显示"工具调用失败。"，JSON 被隐藏
- 消息完成后：分离文本和 JSON，创建渲染卡片

### 4. 多种 JSON 混合
```
说明文字。

\`\`\`json
{"code_block": true}
\`\`\`

还有内联 JSON：{"inline": true}
```
- 代码块 JSON：实时隐藏
- 内联 JSON：实时隐藏（SafeStreamProcessor）

## 渲染规则

根据 JSON 内容创建不同的动态卡片：

| status/type | 渲染组件 | 说明 |
|------------|----------|------|
| input_required | InputRenderer | 输入表单 |
| Done | DoneRenderer | 完成状态（支持 Markdown） |
| chart | ChartRenderer | 图表 |
| table | TableRenderer | 表格 |
| 其他 | DefaultRenderer | 默认渲染 |

## 调试

开启调试模式后，可以在控制台看到：
- 🔍 检测到内联 JSON，将提取并处理
- 📦 JSON 代码块将被隐藏，不在聊天框中显示
- 🎯 实时隐藏 JSON 代码块
- 🚫 检测到内联JSON，将其隐藏不显示
- ⏳ 有待处理的内容，可能包含JSON
- ✅ 成功解析 JSON 代码块/内联 JSON

## 测试

- 代码块 JSON 测试：`/public/test-stream-standalone.html`
- 内联 JSON 测试：`/public/test-inline-json.html`
- 双缓冲区测试：`/public/test-buffer-processor.html`
- 安全流处理器测试：`/public/test-safe-processor.html`

## 注意事项

1. 内联 JSON 必须是有效的 JSON 格式
2. 系统会智能处理嵌套的大括号
3. 代码块和内联 JSON 都会被实时处理和隐藏
4. 所有提取的 JSON 都会保存，用于动态渲染
5. SafeStreamProcessor 使用延迟策略，只显示确认安全的内容
# SafeStreamProcessor 使用指南

## 概述

SafeStreamProcessor 是一个用于处理流式文本数据的工具，能够智能地识别和隐藏包含敏感信息的 JSON 内容。

## 主要功能

1. **流式处理**：支持逐块处理数据，适合实时流式场景
2. **JSON 检测**：自动识别 JSON 结构（对象和数组）
3. **敏感内容过滤**：根据配置的关键字隐藏敏感 JSON
4. **代码块处理**：支持 Markdown 代码块中的 JSON 检测
5. **嵌套结构支持**：正确处理嵌套的 JSON 结构

## 使用方法

### 基本用法

```javascript
import { createSafeStreamProcessor } from './src/utils/safeStreamProcessor.js'

// 创建处理器（默认只隐藏包含 'final_answer' 的内容）
const processor = createSafeStreamProcessor()

// 处理数据块
const result1 = processor.processChunk('好的。')
const result2 = processor.processChunk('{"final_answer": ')
const result3 = processor.processChunk('{"status": "Done"}}')
const result4 = processor.processChunk('结束。')

// 获取最终内容
const finalContent = processor.getFinalContent()
console.log(finalContent) // 输出: "好的。结束。"
```

### 自定义敏感关键字

```javascript
// 配置要隐藏的关键字
const processor = createSafeStreamProcessor({
  sensitiveKeywords: ['final_answer', 'status', 'secret']
})

// 现在会隐藏包含这些关键字的 JSON
processor.processChunk('{"status": "ok"}') // 会被隐藏
processor.processChunk('{"data": "public"}') // 会被保留
```

### 调试模式

```javascript
const processor = createSafeStreamProcessor()
processor.setDebugMode(true) // 开启调试日志

// 处理时会输出调试信息
processor.processChunk('{"final_answer": {}}')
// 输出: 🚫 隐藏敏感JSON/数组: {"final_answer": {}}
```

## 处理规则

1. **JSON 检测规则**
   - 检测以 `{` 或 `[` 开始的结构
   - 前置字符必须不是字母、数字或下划线
   - 支持中文标点符号前的 JSON

2. **隐藏规则**
   - 只隐藏包含配置的敏感关键字的 JSON
   - 隐藏整个 JSON 结构，而不是部分内容
   - 代码块中的 JSON 也会被检测和隐藏

3. **保留规则**
   - 不包含敏感关键字的普通 JSON 会被保留
   - 非 JSON 格式的文本不受影响

## 示例场景

### 场景1：API 响应过滤

```javascript
const processor = createSafeStreamProcessor()

const apiResponse = `
用户查询结果如下：
{"final_answer": {"result": "敏感数据"}}
其他信息：{"count": 42}
`

processor.processChunk(apiResponse)
const filtered = processor.getFinalContent()
// 输出: 
// 用户查询结果如下：
// 
// 其他信息：{"count": 42}
```

### 场景2：流式响应处理

```javascript
const processor = createSafeStreamProcessor()

// 模拟流式数据
const chunks = [
  '处理',
  '中...',
  '\n{"final_',
  'answer": {',
  '"status": "',
  'complete"}}',
  '\n完成！'
]

let output = ''
for (const chunk of chunks) {
  const result = processor.processChunk(chunk)
  output = result.safeContent
  console.log(`当前输出: "${output}"`)
}

const final = processor.getFinalContent()
console.log(`最终输出: "${final}"`) // "处理中...\n完成！"
```

## 注意事项

1. **性能考虑**：处理器会缓存所有输入数据，对于超大数据流需要注意内存使用
2. **编码支持**：确保输入是正确的 UTF-8 编码字符串
3. **错误处理**：格式错误的 JSON 不会导致处理器崩溃，会被当作普通文本处理

## 默认配置

- 默认敏感关键字：`['final_answer']`
- 调试模式：关闭
- 支持的 JSON 类型：对象 `{}` 和数组 `[]`
# SafeStreamProcessor 实现说明

## 概述

SafeStreamProcessor 是一个智能的流式内容处理器，用于在数据流传输过程中实时隐藏特殊的 JSON 内容（如 final_answer）。它替代了之前的 DoubleBufferProcessor，提供了更强大的功能。

## 主要特性

1. **实时隐藏代码块中的 JSON**
   - 检测 ``` 包裹的代码块
   - 识别 JSON 内容并隐藏

2. **实时隐藏内联 JSON**
   - 检测文本中的 `{"final_answer": ...}` 格式
   - 使用智能缓冲策略延迟显示
   - 只有确认安全的内容才会显示

3. **智能缓冲策略**
   - 跟踪潜在的 JSON 开始位置
   - 计算大括号深度
   - 在 JSON 完成前暂缓显示

## 实现原理

### 1. 状态跟踪

```javascript
class SafeStreamProcessor {
  constructor() {
    this.safeContent = ''         // 已确认安全的内容
    this.pendingContent = ''      // 待确认的内容
    this.inCodeBlock = false      // 是否在代码块中
    this.potentialJsonStart = -1  // 可能的JSON开始位置
    this.braceDepth = 0          // 大括号深度
  }
}
```

### 2. 内容处理流程

1. **代码块检测**
   ```javascript
   if (char === '`' && 后面还有两个`) {
     // 进入代码块模式
     this.inCodeBlock = true
   }
   ```

2. **内联 JSON 检测**
   ```javascript
   if (char === '{' && 可能是JSON开始) {
     // 进入JSON跟踪模式
     this.potentialJsonStart = 0
     this.braceDepth = 1
   }
   ```

3. **JSON 完成判断**
   ```javascript
   if (braceDepth === 0) {
     if (包含 "final_answer" 或 "status") {
       // 隐藏JSON，不添加到安全内容
     } else {
       // 普通内容，添加到安全内容
     }
   }
   ```

### 3. 安全点释放策略

当没有特殊情况时，处理器会在安全点释放内容：
- 句子结束（。！？.）
- 换行符
- 空格
- 中文标点（，；：）

## 使用方式

### 1. 在 AgentChat.vue 中集成

```javascript
import { createSafeStreamProcessor } from '@/utils/safeStreamProcessor'

// 创建处理器
const safeProcessor = createSafeStreamProcessor()
safeProcessor.setDebugMode(true)

// 处理流式数据
const processed = safeProcessor.processChunk(chunk)

// 显示安全内容
assistantMessage.content = processed.safeContent
```

### 2. 获取最终内容

```javascript
// 在消息结束时
const finalContent = safeProcessor.getFinalContent()
```

## 处理示例

### 输入
```
工具调用失败。{"final_answer": {"status": "Done", "message": "已完成"}}
```

### 实时输出
```
工具调用失败。
```

### 最终结果
- 显示内容：`工具调用失败。`
- JSON 被隐藏但仍可被 MessageProcessor 提取用于渲染

## 调试

开启调试模式后，控制台会显示：
- 🔍 检测到代码块开始
- 🚫 检测到内联JSON，将其隐藏不显示
- ⏳ 有待处理的内容，可能包含JSON
- ✅ 安全流处理完成

## 测试

使用测试页面验证功能：
```
/public/test-safe-processor.html
```

测试用例包括：
1. 内联 JSON (final_answer)
2. 代码块 JSON
3. 混合内容
4. 多个内联 JSON
5. Done 状态 JSON

## 优势

1. **用户体验**：避免 JSON 闪现，提供更流畅的聊天体验
2. **智能识别**：只隐藏特殊 JSON，普通内容正常显示
3. **实时处理**：无需等待消息完成即可隐藏 JSON
4. **安全缓冲**：确保不会错误隐藏普通文本

## 注意事项

1. 处理器会缓冲潜在的 JSON 内容，可能造成轻微的显示延迟
2. 只隐藏包含 `final_answer` 或 `status` 的 JSON
3. 隐藏的内容仍会被 MessageProcessor 提取用于后续处理
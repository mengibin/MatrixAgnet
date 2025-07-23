# 智能JSON提取功能测试指南

## 功能概述

现在系统支持从普通文本中智能提取JSON对象，不仅限于代码块。这意味着即使JSON混在文本中，也能被正确识别和解析。

## 支持的JSON格式

### 1. 代码块格式（原有功能）
```json
{
  "status": "input_required",
  "message": "请填写信息"
}
```

### 2. 混在文本中的JSON（新功能）
```
根据您的需求，我需要收集一些信息 {"status": "input_required", "message": "请填写以下信息", "input_fields": [{"field_name": "name", "field_label": "姓名", "field_type": "text", "required": true}]} 请按照表单填写。
```

### 3. 跨行的JSON（新功能）
```
为了帮助您，我需要一些信息：
{
  "status": "input_required",
  "message": "请提供详细信息",
  "input_fields": [
    {
      "field_name": "email",
      "field_label": "邮箱地址",
      "field_type": "email",
      "required": true
    }
  ]
}
这样我就能为您提供更好的服务了。
```

## 测试用例

### 测试用例1：基本混合文本
复制以下内容到AgentChat进行测试：

```
根据您的需求，我需要收集联系信息 {"status": "input_required", "message": "请填写您的联系方式", "input_fields": [{"field_name": "name", "field_label": "姓名", "field_type": "text", "required": true, "placeholder": "请输入您的姓名"}, {"field_name": "phone", "field_label": "电话", "field_type": "phone", "required": true, "placeholder": "请输入手机号"}], "submit_action": {"type": "callback", "endpoint": "/submit_contact", "method": "POST", "button_text": "提交联系方式"}} 请填写完整信息。
```

### 测试用例2：多个JSON片段
复制以下内容进行测试：

```
这里有一个无关的JSON {"test": "data"}，但真正的表单在这里：{"status": "input_required", "message": "反馈表单", "input_fields": [{"field_name": "rating", "field_label": "评分", "field_type": "number", "required": true}, {"field_name": "comment", "field_label": "意见", "field_type": "textarea", "required": false}]} 请填写反馈。
```

### 测试用例3：格式化的JSON
```
为了完成任务，请填写信息：

{
  "status": "input_required",
  "message": "任务信息收集",
  "input_fields": [
    {
      "field_name": "project_name",
      "field_label": "项目名称",
      "field_type": "text",
      "required": true
    },
    {
      "field_name": "priority",
      "field_label": "优先级",
      "field_type": "select",
      "required": true,
      "options": [
        {"value": "high", "label": "高"},
        {"value": "medium", "label": "中"},
        {"value": "low", "label": "低"}
      ]
    },
    {
      "field_name": "deadline",
      "field_label": "截止时间",
      "field_type": "date",
      "required": false
    }
  ],
  "submit_action": {
    "type": "callback",
    "endpoint": "/submit_task",
    "method": "POST",
    "button_text": "提交任务"
  }
}

填写完成后我会为您处理。
```

### 测试用例4：复杂嵌套JSON
```
系统检测到需要用户输入，配置如下：{"status": "input_required", "message": "高级配置表单", "input_fields": [{"field_name": "user_info", "field_label": "用户信息", "field_type": "text", "required": true}, {"field_name": "preferences", "field_label": "偏好设置", "field_type": "checkbox", "required": false, "options": [{"value": "notifications", "label": "接收通知"}, {"value": "analytics", "label": "数据分析"}, {"value": "marketing", "label": "营销信息"}]}, {"field_name": "subscription", "field_label": "订阅类型", "field_type": "radio", "required": true, "options": [{"value": "free", "label": "免费版"}, {"value": "pro", "label": "专业版"}, {"value": "enterprise", "label": "企业版"}]}], "submit_action": {"type": "callback", "endpoint": "/submit_config", "method": "POST", "button_text": "保存配置"}} 请根据需要配置。
```

## 提取算法说明

### 1. 主要提取方法
- **大括号匹配**：查找所有`{`位置，然后匹配对应的`}`
- **字符串处理**：正确处理JSON中的转义字符和引号
- **嵌套支持**：支持复杂的嵌套JSON结构

### 2. 备用提取方法
如果主要方法失败，使用正则模式：
- 查找包含`"status": "input_required"`的模式
- 尝试扩展到完整的JSON对象
- 验证JSON格式和内容

### 3. 智能修复
- 自动补全不完整的大括号
- 修复不配对的引号
- 处理Unicode转义问题

## 调试信息

### 启用调试模式
在浏览器控制台执行：
```javascript
localStorage.setItem('dify-chat-settings', '{"debugMode": true}')
```

### 查看提取日志
启用调试模式后，成功提取时会看到：
```
🎯 从AgentChat内容中提取到输入请求JSON: [JSON对象]
🎯 通过AgentChat模式匹配提取到输入请求JSON: [JSON对象]
🎯 从文本中提取到输入请求JSON: [JSON对象]
🎯 通过模式匹配提取到输入请求JSON: [JSON对象]
```

### 失败排查
如果提取失败，检查：
```
JSON片段解析失败: [片段内容]
模式匹配JSON解析失败: [匹配内容]
提取JSON时出错: [错误信息]
```

## 性能优化

### 提取顺序
1. 首先尝试JSON代码块提取（最快）
2. 然后尝试整个内容解析（中等）
3. 最后进行智能文本提取（较慢但最全面）

### 缓存机制
- 成功提取的JSON会被缓存
- 避免重复解析相同内容
- 提高渲染性能

## 兼容性说明

### 支持的JSON特性
- ✅ 标准JSON格式
- ✅ 嵌套对象和数组
- ✅ Unicode字符和转义
- ✅ 多行格式
- ✅ 混在文本中的JSON

### 限制
- ❌ 不支持JavaScript注释
- ❌ 不支持尾随逗号
- ❌ 不支持单引号字符串
- ❌ 不支持undefined或函数类型

## 实际应用场景

### 1. AI回复中的表单
当AI助手在回复中包含表单配置时，自动渲染表单界面。

### 2. 工具调用结果
处理来自Dify工具调用结果中的input_required状态。

### 3. 流式数据处理
在SSE流式数据中实时检测和提取表单配置。

### 4. 错误恢复
即使JSON被截断或损坏，也能尽可能恢复可用的部分。

## 测试建议

1. **功能测试**：使用上述测试用例验证提取功能
2. **性能测试**：测试包含大量文本的内容
3. **边界测试**：测试格式错误或不完整的JSON
4. **兼容性测试**：确保不影响现有功能

通过这个智能JSON提取功能，系统现在能够处理更多样化的AI回复格式，提供更好的用户体验！ 
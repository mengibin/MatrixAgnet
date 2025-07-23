# 智能输入表单功能使用指南

## 功能概述

MatrixAgent 支持智能输入表单功能，当 AI 助手需要收集用户输入信息时，可以返回特定的 JSON 格式，系统会自动渲染出一个交互式表单界面。

## JSON 格式规范

### 基本结构

```json
{
  "status": "input_required",
  "message": "A message explaining why input is needed.",
  "input_fields": [
    {
      "field_name": "unique_field_identifier",
      "field_label": "User-friendly label for the field",
      "field_type": "text|number|select|etc",
      "required": true|false,
      "placeholder": "Optional placeholder text",
      "default_value": "Optional default value",
      "options": [
        {
          "value": "option_value",
          "label": "Option Display Text"
        }
      ]
    }
  ],
  "submit_action": {
    "type": "callback",
    "endpoint": "/submit_user_data",
    "method": "POST",
    "button_text": "提交"
  }
}
```

### 字段说明

#### 顶级字段

- **status**: 必须为 `"input_required"`，用于标识这是一个输入请求
- **message**: 向用户说明为什么需要输入信息的消息
- **input_fields**: 输入字段数组，定义表单的具体结构
- **submit_action**: 提交动作配置

#### input_fields 字段配置

- **field_name**: 字段唯一标识符（必填）
- **field_label**: 字段显示标签（必填）
- **field_type**: 字段类型（必填）
- **required**: 是否必填（可选，默认 false）
- **placeholder**: 占位符文本（可选）
- **default_value**: 默认值（可选）
- **options**: 选项数组（仅选择类型字段需要）

#### 支持的字段类型

- **text**: 单行文本输入
- **textarea**: 多行文本输入
- **number**: 数字输入
- **email**: 邮箱输入（带验证）
- **phone**: 手机号输入（带验证）
- **select**: 下拉选择
- **radio**: 单选框
- **checkbox**: 多选框
- **switch**: 开关
- **date**: 日期选择
- **time**: 时间选择
- **datetime**: 日期时间选择

## 使用示例

### 1. 基本联系信息表单

```json
{
  "status": "input_required",
  "message": "为了为您提供个性化服务，请填写以下基本信息：",
  "input_fields": [
    {
      "field_name": "name",
      "field_label": "姓名",
      "field_type": "text",
      "required": true,
      "placeholder": "请输入您的姓名"
    },
    {
      "field_name": "email",
      "field_label": "邮箱",
      "field_type": "email",
      "required": true,
      "placeholder": "请输入您的邮箱地址"
    },
    {
      "field_name": "phone",
      "field_label": "手机号",
      "field_type": "phone",
      "required": false,
      "placeholder": "请输入您的手机号码"
    }
  ],
  "submit_action": {
    "type": "callback",
    "endpoint": "/submit_user_data",
    "method": "POST",
    "button_text": "提交信息"
  }
}
```

### 2. 产品需求调查表单

```json
{
  "status": "input_required",
  "message": "为了推荐合适的产品，请告诉我们您的需求：",
  "input_fields": [
    {
      "field_name": "product_category",
      "field_label": "产品类别",
      "field_type": "select",
      "required": true,
      "options": [
        {"value": "software", "label": "软件产品"},
        {"value": "hardware", "label": "硬件产品"},
        {"value": "service", "label": "服务产品"}
      ]
    },
    {
      "field_name": "budget",
      "field_label": "预算范围",
      "field_type": "radio",
      "required": true,
      "options": [
        {"value": "low", "label": "1万以下"},
        {"value": "medium", "label": "1-5万"},
        {"value": "high", "label": "5万以上"}
      ]
    },
    {
      "field_name": "features",
      "field_label": "关注功能",
      "field_type": "checkbox",
      "required": false,
      "options": [
        {"value": "performance", "label": "性能优化"},
        {"value": "security", "label": "安全性"},
        {"value": "usability", "label": "易用性"},
        {"value": "scalability", "label": "可扩展性"}
      ]
    },
    {
      "field_name": "urgent",
      "field_label": "是否紧急",
      "field_type": "switch",
      "required": false,
      "default_value": false
    },
    {
      "field_name": "deadline",
      "field_label": "期望完成时间",
      "field_type": "date",
      "required": false
    },
    {
      "field_name": "additional_info",
      "field_label": "补充说明",
      "field_type": "textarea",
      "required": false,
      "placeholder": "请填写其他需求说明..."
    }
  ],
  "submit_action": {
    "type": "callback",
    "endpoint": "/submit_requirements",
    "method": "POST",
    "button_text": "提交需求"
  }
}
```

### 3. 会议安排表单

```json
{
  "status": "input_required",
  "message": "请填写会议安排的详细信息：",
  "input_fields": [
    {
      "field_name": "meeting_title",
      "field_label": "会议主题",
      "field_type": "text",
      "required": true,
      "placeholder": "请输入会议主题"
    },
    {
      "field_name": "meeting_date",
      "field_label": "会议日期",
      "field_type": "date",
      "required": true
    },
    {
      "field_name": "meeting_time",
      "field_label": "会议时间",
      "field_type": "time",
      "required": true
    },
    {
      "field_name": "duration",
      "field_label": "会议时长（分钟）",
      "field_type": "number",
      "required": true,
      "default_value": 60
    },
    {
      "field_name": "attendees",
      "field_label": "参会人员",
      "field_type": "textarea",
      "required": true,
      "placeholder": "请输入参会人员邮箱，一行一个"
    },
    {
      "field_name": "meeting_type",
      "field_label": "会议类型",
      "field_type": "select",
      "required": true,
      "options": [
        {"value": "online", "label": "线上会议"},
        {"value": "offline", "label": "线下会议"},
        {"value": "hybrid", "label": "混合会议"}
      ]
    }
  ],
  "submit_action": {
    "type": "callback",
    "endpoint": "/schedule_meeting",
    "method": "POST",
    "button_text": "创建会议"
  }
}
```

## 功能特性

### 1. 自动识别
- 系统会自动识别AI回复中的输入请求JSON
- 支持```json代码块格式或纯JSON格式
- 智能解析并渲染对应的表单界面

### 2. 表单验证
- 支持必填字段验证
- 邮箱格式验证
- 手机号格式验证
- 实时验证反馈

### 3. 数据提交
- 表单提交后自动发送给AI助手
- 支持对话连续性
- 提交状态可视化展示

### 4. 响应式设计
- 自适应不同屏幕尺寸
- 移动端优化
- 美观的UI界面

## 技术实现

### 前端组件
- **InputRenderer.vue**: 智能输入表单渲染器
- **AgentChat.vue**: 集成输入表单功能的聊天界面

### 核心函数
- `analyzeAnswerType()`: 分析回复内容类型
- `handleFormSubmit()`: 处理表单提交
- `handleDynamicAction()`: 处理动态渲染动作

### 样式特性
- 表单提交消息的特殊样式
- 错误消息的特殊样式
- 数据预览界面
- 状态指示器

## 调试功能

### 启用调试模式
在浏览器控制台执行：
```javascript
localStorage.setItem('input-renderer-debug', 'true')
```

### 调试信息
- 表单配置显示
- 表单数据实时显示
- 提交数据日志
- 错误信息追踪

## 最佳实践

### 1. 字段设计
- 使用清晰的字段标签
- 提供有帮助的占位符
- 合理设置必填字段
- 考虑用户体验

### 2. 消息说明
- 清楚解释为什么需要输入
- 说明信息的用途
- 提供操作指导

### 3. 表单长度
- 避免过长的表单
- 分组相关字段
- 提供合理的默认值

### 4. 错误处理
- 提供清晰的错误信息
- 支持重试机制
- 保存用户已输入的数据

## 测试用例

### 测试步骤
1. 在 AgentChat 页面发送消息
2. AI 回复包含上述JSON格式的内容
3. 系统自动渲染表单界面
4. 填写表单并提交
5. 验证数据是否正确发送给AI

### 测试提示词
可以尝试以下提示词来测试功能：
- "请帮我创建一个用户信息收集表单"
- "我需要收集客户的联系方式和需求"
- "请生成一个产品调查问卷"

## 故障排除

### 常见问题
1. **表单不显示**: 检查JSON格式是否正确
2. **提交失败**: 检查网络连接和API配置
3. **验证错误**: 检查字段配置和验证规则

### 解决方案
1. 使用调试模式查看详细信息
2. 检查浏览器控制台的错误日志
3. 验证JSON格式的正确性
4. 确认API配置正确

## 扩展功能

### 自定义字段类型
可以通过修改 `InputRenderer.vue` 组件来添加新的字段类型：

```vue
<!-- 自定义字段类型示例 -->
<el-rate 
  v-else-if="field.field_type === 'rating'"
  v-model="formData[field.field_name]"
  :max="field.max || 5"
/>
```

### 自定义验证规则
可以在 `formRules` 计算属性中添加更多验证规则：

```javascript
if (field.field_type === 'custom') {
  rules[field.field_name].push({
    validator: (rule, value, callback) => {
      // 自定义验证逻辑
    },
    trigger: 'blur'
  })
}
```

通过这个智能输入表单功能，MatrixAgent 能够更好地与用户进行交互，收集必要的信息，并提供更加智能和个性化的服务。 
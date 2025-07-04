# MatrixAgent 后台API接口文档

## 📋 接口概览

本文档描述了MatrixAgent AI应用管理平台的后台API接口规范。

### 基础信息

- **Base URL**: `https://api.matrixagent.com/v1`
- **认证方式**: Bearer Token
- **数据格式**: JSON
- **字符编码**: UTF-8

### 通用响应格式

```json
{
  "code": 200,
  "message": "success",
  "data": {},
  "timestamp": 1640995200
}
```

### 状态码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 401 | 未授权/Token无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 🔐 认证相关接口

### 1. 用户登录

**接口地址**: `POST /auth/login`

**请求参数**:
```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "email": "admin@example.com",
      "name": "管理员",
      "role": "admin",
      "avatar": "https://example.com/avatar.jpg",
      "createdAt": "2024-01-01T00:00:00Z",
      "lastLogin": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 86400
  }
}
```

### 2. 用户注销

**接口地址**: `POST /auth/logout`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "注销成功"
}
```

### 3. 获取当前用户信息

**接口地址**: `GET /auth/profile`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "email": "admin@example.com",
    "name": "管理员",
    "role": "admin",
    "avatar": "https://example.com/avatar.jpg",
    "createdAt": "2024-01-01T00:00:00Z",
    "lastLogin": "2024-01-15T10:30:00Z",
    "permissions": ["agent:read", "agent:write", "user:read", "user:write"]
  }
}
```

### 4. 刷新Token

**接口地址**: `POST /auth/refresh`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "刷新成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 86400
  }
}
```

---

## 🤖 AI Agent应用管理接口

### 1. 获取应用列表

**接口地址**: `GET /agents`

**请求参数**:
```
page=1&size=20&category=客服&status=active&search=智能客服
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "total": 50,
    "page": 1,
    "size": 20,
    "items": [
      {
        "id": 1,
        "name": "智能客服助手",
        "description": "专业的客户服务AI助手，能够处理各种客户咨询",
        "icon": "🤖",
        "category": "客服",
        "difyUrl": "https://dify-widget-url-1.com",
        "difyConfig": {
          "token": "dify-app-token",
          "version": "1.0"
        },
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-10T00:00:00Z",
        "createdBy": {
          "id": 1,
          "name": "管理员"
        }
      }
    ]
  }
}
```

### 2. 获取单个应用详情

**接口地址**: `GET /agents/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 1,
    "name": "智能客服助手",
    "description": "专业的客户服务AI助手，能够处理各种客户咨询",
    "icon": "🤖",
    "category": "客服",
    "difyUrl": "https://dify-widget-url-1.com",
    "difyConfig": {
      "token": "dify-app-token",
      "version": "1.0",
      "settings": {
        "theme": "light",
        "language": "zh-CN"
      }
    },
    "isActive": true,
    "allowedUsers": [1, 2, 3],
    "usage": {
      "totalConversations": 1250,
      "activeUsers": 45,
      "avgResponseTime": 2.3
    },
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-10T00:00:00Z"
  }
}
```

### 3. 创建应用

**接口地址**: `POST /agents`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "name": "文档写作助手",
  "description": "帮助用户创建和优化各种文档内容",
  "icon": "📝",
  "category": "写作",
  "difyUrl": "https://dify-widget-url-2.com",
  "difyConfig": {
    "token": "dify-app-token-2",
    "version": "1.0"
  },
  "isActive": true
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "创建成功",
  "data": {
    "id": 2,
    "name": "文档写作助手",
    "description": "帮助用户创建和优化各种文档内容",
    "icon": "📝",
    "category": "写作",
    "difyUrl": "https://dify-widget-url-2.com",
    "difyConfig": {
      "token": "dify-app-token-2",
      "version": "1.0"
    },
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### 4. 更新应用

**接口地址**: `PUT /agents/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "name": "智能客服助手Pro",
  "description": "升级版的客户服务AI助手",
  "icon": "🤖",
  "category": "客服",
  "difyUrl": "https://dify-widget-url-1-pro.com",
  "isActive": true
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 1,
    "name": "智能客服助手Pro",
    "description": "升级版的客户服务AI助手",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 5. 删除应用

**接口地址**: `DELETE /agents/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "删除成功"
}
```

### 6. 获取用户可访问的应用

**接口地址**: `GET /agents/user/{userId}`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": [
    {
      "id": 1,
      "name": "智能客服助手",
      "description": "专业的客户服务AI助手",
      "icon": "🤖",
      "category": "客服",
      "difyUrl": "https://dify-widget-url-1.com"
    }
  ]
}
```

---

## 👥 用户管理接口

### 1. 获取用户列表

**接口地址**: `GET /users`

**请求参数**:
```
page=1&size=20&role=user&status=active&search=张三
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "total": 100,
    "page": 1,
    "size": 20,
    "items": [
      {
        "id": 2,
        "email": "user@example.com",
        "name": "普通用户",
        "role": "user",
        "avatar": "https://example.com/avatar2.jpg",
        "isActive": true,
        "allowedAgents": [1, 2],
        "lastLogin": "2024-01-14T15:20:00Z",
        "createdAt": "2024-01-05T00:00:00Z"
      }
    ]
  }
}
```

### 2. 获取单个用户详情

**接口地址**: `GET /users/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 2,
    "email": "user@example.com",
    "name": "普通用户",
    "role": "user",
    "avatar": "https://example.com/avatar2.jpg",
    "isActive": true,
    "allowedAgents": [1, 2],
    "lastLogin": "2024-01-14T15:20:00Z",
    "createdAt": "2024-01-05T00:00:00Z",
    "profile": {
      "phone": "13800138000",
      "company": "示例公司",
      "department": "技术部"
    },
    "usage": {
      "totalConversations": 156,
      "totalUsageTime": 1200,
      "favoriteAgents": [1, 2]
    }
  }
}
```

### 3. 创建用户

**接口地址**: `POST /users`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "email": "newuser@example.com",
  "name": "新用户",
  "password": "123456",
  "role": "user",
  "isActive": true,
  "profile": {
    "phone": "13900139000",
    "company": "新公司",
    "department": "市场部"
  }
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "创建成功",
  "data": {
    "id": 3,
    "email": "newuser@example.com",
    "name": "新用户",
    "role": "user",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### 4. 更新用户

**接口地址**: `PUT /users/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "name": "更新的用户名",
  "role": "admin",
  "isActive": false,
  "profile": {
    "phone": "13900139001",
    "company": "更新的公司",
    "department": "技术部"
  }
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 3,
    "name": "更新的用户名",
    "role": "admin",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 5. 删除用户

**接口地址**: `DELETE /users/{id}`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "删除成功"
}
```

---

## 🔒 权限管理接口

### 1. 获取用户应用权限

**接口地址**: `GET /permissions/user/{userId}/agents`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "userId": 2,
    "allowedAgents": [
      {
        "agentId": 1,
        "agentName": "智能客服助手",
        "permissions": ["read", "chat"],
        "grantedAt": "2024-01-05T00:00:00Z",
        "grantedBy": {
          "id": 1,
          "name": "管理员"
        }
      }
    ]
  }
}
```

### 2. 设置用户应用权限

**接口地址**: `PUT /permissions/user/{userId}/agents`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "agentIds": [1, 2, 3],
  "permissions": ["read", "chat"]
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "权限设置成功",
  "data": {
    "userId": 2,
    "allowedAgents": [1, 2, 3],
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 3. 批量设置用户权限

**接口地址**: `PUT /permissions/batch`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "userIds": [2, 3, 4],
  "agentIds": [1, 2],
  "action": "grant"
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "批量设置成功",
  "data": {
    "successCount": 3,
    "failureCount": 0
  }
}
```

---

## 📊 统计分析接口

### 1. 获取平台统计数据

**接口地址**: `GET /analytics/overview`

**请求参数**:
```
startDate=2024-01-01&endDate=2024-01-31
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "totalUsers": 150,
    "activeUsers": 120,
    "totalAgents": 25,
    "activeAgents": 20,
    "totalConversations": 5680,
    "totalUsageTime": 125400,
    "trends": {
      "userGrowth": 12.5,
      "conversationGrowth": 8.3,
      "usageTimeGrowth": 15.2
    }
  }
}
```

### 2. 获取应用使用统计

**接口地址**: `GET /analytics/agents/{id}/usage`

**请求参数**:
```
startDate=2024-01-01&endDate=2024-01-31&granularity=daily
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "agentId": 1,
    "agentName": "智能客服助手",
    "period": {
      "startDate": "2024-01-01",
      "endDate": "2024-01-31"
    },
    "metrics": {
      "totalConversations": 1250,
      "uniqueUsers": 89,
      "avgConversationLength": 12.5,
      "avgResponseTime": 2.3,
      "satisfactionRate": 4.2
    },
    "dailyStats": [
      {
        "date": "2024-01-01",
        "conversations": 45,
        "users": 23,
        "usageTime": 1890
      }
    ]
  }
}
```

### 3. 获取用户使用统计

**接口地址**: `GET /analytics/users/{id}/usage`

**请求参数**:
```
startDate=2024-01-01&endDate=2024-01-31
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "userId": 2,
    "userName": "普通用户",
    "period": {
      "startDate": "2024-01-01",
      "endDate": "2024-01-31"
    },
    "metrics": {
      "totalConversations": 156,
      "totalUsageTime": 1200,
      "avgSessionTime": 7.7,
      "mostUsedAgent": {
        "id": 1,
        "name": "智能客服助手",
        "usage": 89
      }
    },
    "agentUsage": [
      {
        "agentId": 1,
        "agentName": "智能客服助手",
        "conversations": 89,
        "usageTime": 680
      }
    ]
  }
}
```

---

## 🔍 试用申请接口

### 1. 提交试用申请

**接口地址**: `POST /trial/applications`

**请求参数**:
```json
{
  "name": "张三",
  "email": "zhangsan@example.com",
  "company": "示例科技有限公司",
  "requirements": "我们希望使用AI客服来提升客户服务效率"
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "申请提交成功",
  "data": {
    "applicationId": "APP_20240115_001",
    "status": "pending",
    "submittedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 2. 获取试用申请列表

**接口地址**: `GET /trial/applications`

**请求参数**:
```
page=1&size=20&status=pending&startDate=2024-01-01
```

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "total": 50,
    "page": 1,
    "size": 20,
    "items": [
      {
        "id": "APP_20240115_001",
        "name": "张三",
        "email": "zhangsan@example.com",
        "company": "示例科技有限公司",
        "requirements": "我们希望使用AI客服来提升客户服务效率",
        "status": "pending",
        "submittedAt": "2024-01-15T10:30:00Z",
        "processedAt": null,
        "processedBy": null
      }
    ]
  }
}
```

### 3. 处理试用申请

**接口地址**: `PUT /trial/applications/{id}/process`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "status": "approved",
  "remark": "申请已通过，已发送试用账户信息到邮箱",
  "trialDays": 30
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "处理成功",
  "data": {
    "applicationId": "APP_20240115_001",
    "status": "approved",
    "processedAt": "2024-01-15T14:30:00Z",
    "processedBy": {
      "id": 1,
      "name": "管理员"
    }
  }
}
```

---

## 🔔 系统配置接口

### 1. 获取系统配置

**接口地址**: `GET /system/config`

**请求头**:
```
Authorization: Bearer <token>
```

**响应数据**:
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "platform": {
      "name": "MatrixAgent",
      "version": "1.0.0",
      "description": "AI智能应用平台"
    },
    "features": {
      "userRegistration": true,
      "trialApplication": true,
      "multiLanguage": true
    },
    "limits": {
      "maxUsersPerAgent": 100,
      "maxAgentsPerUser": 10,
      "trialDays": 30
    },
    "dify": {
      "defaultVersion": "1.0",
      "supportedVersions": ["1.0", "1.1", "2.0"]
    }
  }
}
```

### 2. 更新系统配置

**接口地址**: `PUT /system/config`

**请求头**:
```
Authorization: Bearer <token>
```

**请求参数**:
```json
{
  "features": {
    "userRegistration": false,
    "trialApplication": true
  },
  "limits": {
    "maxUsersPerAgent": 200,
    "trialDays": 15
  }
}
```

**响应数据**:
```json
{
  "code": 200,
  "message": "配置更新成功",
  "data": {
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

## 📝 错误码说明

### 业务错误码

| 错误码 | 说明 |
|--------|------|
| 1001 | 邮箱已存在 |
| 1002 | 用户不存在 |
| 1003 | 密码错误 |
| 1004 | 账户已被禁用 |
| 2001 | 应用名称已存在 |
| 2002 | 应用不存在 |
| 2003 | Dify配置无效 |
| 3001 | 权限不足 |
| 3002 | 超出使用限制 |
| 4001 | 试用申请已存在 |

### 错误响应示例

```json
{
  "code": 1001,
  "message": "邮箱已存在",
  "data": null,
  "timestamp": 1640995200
}
```

---

## 🔧 开发说明

### 认证机制

所有需要认证的接口都需要在请求头中携带有效的Bearer Token：

```
Authorization: Bearer <your-jwt-token>
```

### 分页参数

列表接口统一使用以下分页参数：

- `page`: 页码，从1开始
- `size`: 每页数量，默认20，最大100

### 日期格式

所有日期时间字段使用ISO 8601格式：`2024-01-15T10:30:00Z`

### 数据验证

- 邮箱格式验证
- 密码长度最少6位
- 必填字段验证
- 数据类型验证

---

*本文档将随着系统功能的更新而持续更新，请关注版本变化。*
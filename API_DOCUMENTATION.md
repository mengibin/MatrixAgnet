# API文档

## 接口概述

本项目为 MatrixAgent 系统的后端API，提供用户管理、Agent管理和权限控制功能。

## 基础信息

- **Base URL**: `http://localhost:3000/api`
- **数据格式**: JSON
- **认证方式**: JWT Token (Bearer Token)
- **编码**: UTF-8

## 认证说明

除了登录和注册接口，所有API请求都需要在请求头中携带JWT Token：

```
Authorization: Bearer <token>
```

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "data": {}, // 响应数据
  "message": "操作成功"
}
```

### 错误响应
```json
{
  "success": false,
  "error": "错误信息",
  "code": "ERROR_CODE"
}
```

## 用户管理 API

### 用户登录
- **URL**: `/auth/login`
- **Method**: `POST`
- **Body**:
```json
{
  "username": "string",
  "password": "string"
}
```

### 用户注册
- **URL**: `/auth/register`
- **Method**: `POST`
- **Body**:
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "name": "string"
}
```

### 获取用户信息
- **URL**: `/auth/profile`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### 用户登出
- **URL**: `/auth/logout`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`

## Agent管理 API

### 获取Agent列表
- **URL**: `/agents`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **Query Parameters**:
  - `page`: 页码 (可选)
  - `limit`: 每页数量 (可选)
  - `category`: 分类过滤 (可选)
  - `search`: 搜索关键词 (可选)

### 获取单个Agent
- **URL**: `/agents/:id`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### 创建Agent
- **URL**: `/agents`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
```json
{
  "name": "string",
  "icon": "string",
  "description": "string",
  "category": "string",
  "integrationType": "iframe|api",
  "difyUrl": "string", // 仅在integrationType为iframe时使用
  "difyApiUrl": "string", // 仅在integrationType为api时使用
  "difyUsername": "string", // 仅在integrationType为api时使用
  "apiKey": "string", // 仅在integrationType为api时使用
  "isActive": true
}
```

### 更新Agent
- **URL**: `/agents/:id`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **Body**: 同创建Agent

### 删除Agent
- **URL**: `/agents/:id`
- **Method**: `DELETE`
- **Headers**: `Authorization: Bearer <token>`

### 获取用户可访问的Agent
- **URL**: `/agents/user/:userId`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### 批量分配Agent权限
- **URL**: `/agents/assign`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
```json
{
  "userId": "string",
  "agentIds": ["string"]
}
```

## 用户管理 API (管理员)

### 获取用户列表
- **URL**: `/users`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员

### 获取单个用户
- **URL**: `/users/:id`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员

### 创建用户
- **URL**: `/users`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员
- **Body**:
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "name": "string",
  "role": "admin|user"
}
```

### 更新用户
- **URL**: `/users/:id`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员
- **Body**: 同创建用户

### 删除用户
- **URL**: `/users/:id`
- **Method**: `DELETE`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员

### 批量操作用户
- **URL**: `/users/batch`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员
- **Body**:
```json
{
  "action": "activate|deactivate|delete",
  "userIds": ["string"]
}
```

## 权限管理 API

### 获取用户权限
- **URL**: `/permissions/user/:userId`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### 更新用户权限
- **URL**: `/permissions/user/:userId`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **权限**: 管理员
- **Body**:
```json
{
  "permissions": ["string"]
}
```

### 获取角色权限
- **URL**: `/permissions/role/:role`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

## 数据模型

### User 用户对象
```json
{
  "id": "string",
  "username": "string",
  "email": "string",
  "name": "string",
  "role": "admin|user",
  "isActive": true,
  "lastLogin": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### Agent 应用对象
```json
{
  "id": "string",
  "name": "string",
  "icon": "string",
  "description": "string",
  "category": "string",
  "integrationType": "iframe|api",
  "difyUrl": "string",
  "difyApiUrl": "string",
  "difyUsername": "string",
  "apiKey": "string",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Agent集成类型说明:**
- `integrationType`: 集成类型，必选字段
  - `iframe`: 嵌入模式，仅需要 `difyUrl` 字段
  - `api`: API模式，需要 `difyApiUrl`, `difyUsername`, `apiKey` 字段

**互斥关系:**
- 当 `integrationType` 为 `iframe` 时，只需要填写 `difyUrl`，其他API相关字段无效
- 当 `integrationType` 为 `api` 时，需要填写 `difyApiUrl`, `difyUsername`, `apiKey`，`difyUrl` 字段无效

### Permission 权限对象
```json
{
  "id": "string",
  "userId": "string",
  "agentId": "string",
  "permissions": ["read", "write", "admin"],
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### Trial 试用对象
```json
{
  "id": "string",
  "userId": "string",
  "agentId": "string",
  "startTime": "2024-01-01T00:00:00Z",
  "endTime": "2024-01-01T00:00:00Z",
  "isActive": true,
  "usageCount": 0,
  "maxUsage": 100
}
```

## 状态码说明

- **200**: 成功
- **201**: 创建成功
- **400**: 请求参数错误
- **401**: 未认证
- **403**: 权限不足
- **404**: 资源不存在
- **409**: 资源冲突
- **500**: 服务器内部错误

## 错误码说明

- **AUTH_001**: 用户名或密码错误
- **AUTH_002**: Token无效或过期
- **AUTH_003**: 权限不足
- **USER_001**: 用户不存在
- **USER_002**: 用户名已存在
- **USER_003**: 邮箱已存在
- **AGENT_001**: Agent不存在
- **AGENT_002**: Agent名称已存在
- **PERM_001**: 权限不存在
- **PERM_002**: 权限已存在

## 使用示例

### 1. 用户登录获取Token
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password"}'
```

### 2. 获取Agent列表
```bash
curl -X GET http://localhost:3000/api/agents \
  -H "Authorization: Bearer <your-token>"
```

### 3. 创建Agent (嵌入模式)
```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "客服助手",
    "icon": "🤖",
    "description": "智能客服助手",
    "category": "客服",
    "integrationType": "iframe",
    "difyUrl": "http://192.168.3.26/chatbot/AU6ly5GRjv6yXJA1",
    "isActive": true
  }'
```

### 4. 创建Agent (API模式)
```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "写作助手",
    "icon": "✍️",
    "description": "AI写作助手",
    "category": "写作",
    "integrationType": "api",
    "difyApiUrl": "https://api.dify.ai/v1",
    "difyUsername": "user123",
    "apiKey": "sk-xxxxxxxxxxxxx",
    "isActive": true
  }'
```

### 5. 分配Agent权限
```bash
curl -X POST http://localhost:3000/api/agents/assign \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "agentIds": ["agent1", "agent2"]
  }'
```

## 注意事项

1. 所有日期时间使用 ISO 8601 格式
2. 分页参数：默认 page=1, limit=10
3. 搜索参数支持模糊匹配
4. 管理员权限接口需要 role="admin"
5. Token 有效期为 24 小时
6. API 限制：每分钟最多 100 次请求
7. Agent集成类型一旦创建后不建议修改，会影响现有用户的使用体验
8. 创建Agent时，必须指定 `integrationType` 并填写对应的配置字段
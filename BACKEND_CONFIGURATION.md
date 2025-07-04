# 后端服务配置说明

## 📝 概述

本文档说明如何配置前端项目以连接到您的后端服务。

## 🔧 配置步骤

### 1. 配置后端服务地址

在 `src/config/api.js` 文件中修改后端服务地址：

```javascript
// 开发环境配置
const DEV_CONFIG = {
  // 修改为您的后端服务地址
  BASE_URL: 'http://localhost:8080/api/v1',  // 👈 这里改为您的后端IP和端口
  TIMEOUT: 10000,
}

// 生产环境配置
const PROD_CONFIG = {
  // 修改为您的生产环境后端地址
  BASE_URL: 'https://api.matrixagent.com/v1',  // 👈 这里改为您的生产环境地址
  TIMEOUT: 10000,
}
```

### 2. 配置开发环境代理（可选）

如果遇到跨域问题，可以在 `vite.config.js` 中配置代理：

```javascript
export default defineConfig({
  // ... 其他配置
  server: {
    port: 3000,
    open: true,
    // 代理配置，解决跨域问题
    proxy: {
      '/api': {
        target: 'http://localhost:8080', // 👈 这里改为您的后端服务地址
        changeOrigin: true,
        secure: false,
        // 如果后端没有 /api 前缀，可以通过 rewrite 去掉
        // rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
```

## 🎯 常见配置场景

### 场景1：本地开发，后端在本地运行

```javascript
// src/config/api.js
const DEV_CONFIG = {
  BASE_URL: 'http://localhost:8080/api/v1',
  TIMEOUT: 10000,
}
```

### 场景2：本地开发，后端在远程服务器

```javascript
// src/config/api.js
const DEV_CONFIG = {
  BASE_URL: 'http://192.168.1.100:8080/api/v1',  // 远程服务器IP
  TIMEOUT: 10000,
}
```

### 场景3：部署到生产环境

```javascript
// src/config/api.js
const PROD_CONFIG = {
  BASE_URL: 'https://api.yourdomain.com/v1',  // 生产环境域名
  TIMEOUT: 10000,
}
```

### 场景4：后端没有 /api 前缀

如果您的后端API没有 `/api` 前缀，需要修改：

```javascript
// src/config/api.js
const DEV_CONFIG = {
  BASE_URL: 'http://localhost:8080/v1',  // 去掉 /api
  TIMEOUT: 10000,
}
```

并在 `vite.config.js` 中添加路径重写：

```javascript
proxy: {
  '/api': {
    target: 'http://localhost:8080',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''), // 去掉 /api 前缀
  },
},
```

## 🔄 API回退机制

项目已经配置了API回退机制，如果后端服务还没有准备好，会自动使用Mock数据，确保前端功能正常运行。

当后端服务准备好后，前端会自动切换到真实的API调用。

## 🛠️ 环境变量配置（高级）

您也可以使用环境变量来配置API地址：

### 1. 创建环境变量文件

```bash
# .env.development (开发环境)
VITE_API_BASE_URL=http://localhost:8080/api/v1

# .env.production (生产环境)
VITE_API_BASE_URL=https://api.matrixagent.com/v1
```

### 2. 修改配置文件

```javascript
// src/config/api.js
const DEV_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  TIMEOUT: 10000,
}
```

## 🔍 调试和测试

### 1. 检查API连接

在浏览器控制台中，您可以看到API请求的日志：

```
🚀 API请求: POST /api/v1/auth/login
✅ API响应: /api/v1/auth/login
```

### 2. 测试API连接

您可以使用以下代码测试API连接：

```javascript
// 在浏览器控制台中运行
import { ApiService } from './src/services/api.js'

// 测试登录API
ApiService.auth.login({
  email: 'admin@example.com',
  password: 'admin123'
}).then(response => {
  console.log('API连接成功:', response)
}).catch(error => {
  console.error('API连接失败:', error)
})
```

## 📋 后端API接口清单

以下是前端需要的后端API接口，请确保后端实现了这些接口：

### 认证相关
- `POST /auth/login` - 用户登录
- `POST /auth/logout` - 用户注销
- `GET /auth/profile` - 获取用户信息
- `POST /auth/refresh` - 刷新Token

### Agent应用管理
- `GET /agents` - 获取应用列表
- `GET /agents/{id}` - 获取应用详情
- `POST /agents` - 创建应用
- `PUT /agents/{id}` - 更新应用
- `DELETE /agents/{id}` - 删除应用
- `GET /agents/user/{userId}` - 获取用户可访问的应用

### 用户管理
- `GET /users` - 获取用户列表
- `GET /users/{id}` - 获取用户详情
- `POST /users` - 创建用户
- `PUT /users/{id}` - 更新用户
- `DELETE /users/{id}` - 删除用户

### 权限管理
- `GET /permissions/user/{userId}/agents` - 获取用户应用权限
- `PUT /permissions/user/{userId}/agents` - 设置用户应用权限
- `PUT /permissions/batch` - 批量设置权限

### 统计分析
- `GET /analytics/overview` - 获取平台统计数据
- `GET /analytics/agents/{id}/usage` - 获取应用使用统计
- `GET /analytics/users/{id}/usage` - 获取用户使用统计

### 试用申请
- `POST /trial/applications` - 提交试用申请
- `GET /trial/applications` - 获取试用申请列表
- `PUT /trial/applications/{id}/process` - 处理试用申请

### 系统配置
- `GET /system/config` - 获取系统配置
- `PUT /system/config` - 更新系统配置

## 🚀 部署说明

### 开发环境启动

```bash
npm run dev
```

### 生产环境构建

```bash
npm run build
```

构建后的文件在 `dist` 目录中，可以部署到任何静态文件服务器。

## 🔧 常见问题

### Q1: 出现跨域错误怎么办？

A1: 在 `vite.config.js` 中配置代理，或者在后端服务中添加CORS支持。

### Q2: API请求失败怎么办？

A2: 检查 `src/config/api.js` 中的 `BASE_URL` 是否正确，确保后端服务正在运行。

### Q3: 如何切换到生产环境？

A3: 运行 `npm run build` 构建生产版本，会自动使用生产环境配置。

### Q4: 如何禁用Mock数据？

A4: 当后端API就绪后，可以删除stores中的Mock函数和try-catch回退逻辑。

---

*如有其他问题，请查看 `API_DOCUMENTATION.md` 文件或联系开发团队。* 
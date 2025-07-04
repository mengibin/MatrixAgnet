# MatrixAgent - AI智能应用平台

基于Vue 3的AI Agent应用管理平台，集成Dify技术，提供统一的AI应用调用和管理服务。

## 功能特性

### 🏠 网站首页
- 展示20个后台配置的智能应用
- 用户试用申请功能
- 用户登录注册
- 平台特色和功能介绍

### 🎛️ 后台管理
- **应用管理**：配置和管理Dify AI Agent应用
- **用户管理**：用户权限分配和管理
- **权限控制**：细粒度的应用访问权限控制

### 👤 用户仪表板
- 以卡片方式展示用户可用应用
- 应用分类和搜索功能
- 使用统计和最近使用记录

### 💬 AI应用交互
- 嵌入Dify Chat Widget
- 监听和处理AI响应
- 自定义交互界面
- 对话记录和导出功能

## 技术栈

- **前端框架**：Vue 3 + Composition API
- **构建工具**：Vite
- **UI组件库**：Element Plus
- **路由管理**：Vue Router 4
- **状态管理**：Pinia
- **样式预处理**：Sass
- **HTTP客户端**：Axios
- **AI集成**：Dify Chat Widget

## 快速开始

### 环境要求

- Node.js >= 16
- npm >= 8

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000 查看应用。

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 演示账户

### 管理员账户
- 邮箱：admin@example.com
- 密码：admin123
- 权限：可访问所有功能包括后台管理

### 普通用户账户
- 邮箱：user@example.com
- 密码：user123
- 权限：可访问用户仪表板和已分配的AI应用

## 项目结构

```
src/
├── components/          # 公共组件
├── views/              # 页面组件
│   ├── Home.vue        # 网站首页
│   ├── Login.vue       # 登录页面
│   ├── Dashboard.vue   # 用户仪表板
│   ├── AgentChat.vue   # AI应用交互页面
│   └── admin/          # 后台管理页面
│       ├── AdminLayout.vue
│       ├── AgentManagement.vue
│       └── UserManagement.vue
├── stores/             # Pinia状态管理
│   ├── auth.js        # 用户认证状态
│   └── agent.js       # AI应用状态
├── router/             # 路由配置
├── styles/             # 全局样式
└── main.js            # 应用入口
```

## 核心功能说明

### 1. Dify集成

本项目集成了Dify Chat Widget，支持：
- 动态加载Dify应用
- 监听AI响应事件
- 自定义交互界面
- 对话历史记录

```javascript
// Dify事件监听示例
window.addEventListener('dify:onMessage', handleDifyMessage)
window.addEventListener('dify:onConversationStart', handleConversationStart)
```

### 2. 权限管理

实现了基于角色的访问控制：
- 管理员：完整的系统管理权限
- 普通用户：仅可访问已分配的AI应用

### 3. 响应式设计

采用现代CSS和Element Plus组件，确保在各种设备上的良好体验。

## API接口说明

当前使用Mock数据进行演示，生产环境需要替换为真实的API接口：

- 用户认证：`/api/auth/login`、`/api/auth/logout`
- 应用管理：`/api/agents`、`/api/agents/:id`
- 用户管理：`/api/users`、`/api/users/:id`

## 部署说明

### 1. 环境变量

创建 `.env.production` 文件：

```env
VITE_API_BASE_URL=https://your-api-domain.com
VITE_DIFY_BASE_URL=https://your-dify-domain.com
```

### 2. Nginx配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://your-backend-server;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 开发说明

### 添加新的AI应用

1. 在后台管理中添加应用配置
2. 配置Dify应用URL
3. 设置用户访问权限

### 自定义主题

修改 `src/styles/main.scss` 中的CSS变量：

```scss
:root {
  --primary-color: #409eff;
  --success-color: #67c23a;
  // 更多主题变量...
}
```

## 贡献指南

1. Fork本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

## 许可证

本项目采用MIT许可证，详见 [LICENSE](LICENSE) 文件。

## 联系方式

如有问题或建议，请通过以下方式联系：

- 项目Issue：[GitHub Issues](https://github.com/your-username/matrix-agent/issues)
- 邮箱：your-email@example.com

---

⭐ 如果这个项目对您有帮助，请给我们一个Star！ 
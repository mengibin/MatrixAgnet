// API配置文件
// 在这里配置您的后端服务地址

// 开发环境配置
const DEV_CONFIG = {
  // 修改为您的后端服务地址
  BASE_URL: 'http://localhost:8000/api/v1',  // 这里改为您的后端IP和端口
  TIMEOUT: 10000,
}

// 生产环境配置
const PROD_CONFIG = {
  // 修改为您的生产环境后端地址
  BASE_URL: 'https://api.matrixagent.com/v1',  // 这里改为您的生产环境地址
  TIMEOUT: 10000,
}

// 根据环境选择配置
const config = import.meta.env.MODE === 'production' ? PROD_CONFIG : DEV_CONFIG

export default config

// API接口路径
export const API_PATHS = {
  // 认证相关
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
    REFRESH: '/auth/refresh',
  },
  
  // Agent应用管理
  AGENTS: {
    LIST: '/agents',
    DETAIL: (id) => `/agents/${id}`,
    CREATE: '/agents',
    UPDATE: (id) => `/agents/${id}`,
    DELETE: (id) => `/agents/${id}`,
    USER_AGENTS: (userId) => `/agents/user/${userId}`,
  },
  
  // 用户管理
  USERS: {
    LIST: '/users',
    DETAIL: (id) => `/users/${id}`,
    CREATE: '/users',
    UPDATE: (id) => `/users/${id}`,
    DELETE: (id) => `/users/${id}`,
  },
  
  // 权限管理
  PERMISSIONS: {
    USER_AGENTS: (userId) => `/permissions/user/${userId}/agents`,
    SET_USER_AGENTS: (userId) => `/permissions/user/${userId}/agents`,
    BATCH: '/permissions/batch',
  },
  
  // 统计分析
  ANALYTICS: {
    OVERVIEW: '/analytics/overview',
    AGENT_USAGE: (id) => `/analytics/agents/${id}/usage`,
    USER_USAGE: (id) => `/analytics/users/${id}/usage`,
  },
  
  // 试用申请
  TRIAL: {
    APPLICATIONS: '/trial/applications',
    PROCESS: (id) => `/trial/applications/${id}/process`,
  },
  
  // 系统配置
  SYSTEM: {
    CONFIG: '/system/config',
  },
} 
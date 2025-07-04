import axios from 'axios'
import config, { API_PATHS } from '@/config/api'
import { ElMessage } from 'element-plus'

// 创建axios实例
const apiClient = axios.create({
  baseURL: config.BASE_URL,
  timeout: config.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    // 从localStorage获取token
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    console.log(`🚀 API请求: ${config.method?.toUpperCase()} ${config.url}`)
    return config
  },
  (error) => {
    console.error('❌ 请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ API响应: ${response.config.url}`, response.data)
    return response.data
  },
  (error) => {
    console.error('❌ 响应错误:', error)
    
    // 处理不同的错误状态码
    if (error.response) {
      const { status, data } = error.response
      
      switch (status) {
        case 401:
          ElMessage.error('登录已过期，请重新登录')
          // 清除token并跳转到登录页
          localStorage.removeItem('token')
          window.location.href = '/login'
          break
        case 403:
          ElMessage.error('权限不足')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        case 422:
          // 422错误通常需要特殊处理，让调用方自己处理错误显示
          console.warn('⚠️ 数据验证失败 (422):', data?.message || '数据验证失败')
          break
        case 500:
          ElMessage.error('服务器内部错误')
          break
        default:
          ElMessage.error(data?.message || '请求失败')
      }
    } else if (error.request) {
      ElMessage.error('网络错误，请检查网络连接')
    } else {
      ElMessage.error('请求配置错误')
    }
    
    return Promise.reject(error)
  }
)

// API服务类
export class ApiService {
  // 认证相关API
  static auth = {
    // 用户登录
    login: (credentials) => apiClient.post(API_PATHS.AUTH.LOGIN, credentials),
    
    // 用户注销
    logout: () => apiClient.post(API_PATHS.AUTH.LOGOUT),
    
    // 获取用户信息
    getProfile: () => apiClient.get(API_PATHS.AUTH.PROFILE),
    
    // 刷新Token
    refreshToken: () => apiClient.post(API_PATHS.AUTH.REFRESH),
  }

  // Agent应用管理API
  static agents = {
    // 获取应用列表
    getList: (params = {}) => apiClient.get(API_PATHS.AGENTS.LIST, { params }),
    
    // 获取单个应用详情
    getDetail: (id) => apiClient.get(API_PATHS.AGENTS.DETAIL(id)),
    
    // 创建应用
    create: (data) => apiClient.post(API_PATHS.AGENTS.CREATE, data),
    
    // 更新应用
    update: (id, data) => apiClient.put(API_PATHS.AGENTS.UPDATE(id), data),
    
    // 删除应用
    delete: (id) => apiClient.delete(API_PATHS.AGENTS.DELETE(id)),
    
    // 获取用户可访问的应用
    getUserAgents: (userId) => apiClient.get(API_PATHS.AGENTS.USER_AGENTS(userId)),
  }

  // 用户管理API
  static users = {
    // 获取用户列表
    getList: (params = {}) => apiClient.get(API_PATHS.USERS.LIST, { params }),
    
    // 获取用户详情
    getDetail: (id) => apiClient.get(API_PATHS.USERS.DETAIL(id)),
    
    // 创建用户
    create: (data) => apiClient.post(API_PATHS.USERS.CREATE, data),
    
    // 更新用户
    update: (id, data) => apiClient.put(API_PATHS.USERS.UPDATE(id), data),
    
    // 删除用户
    delete: (id) => apiClient.delete(API_PATHS.USERS.DELETE(id)),
  }

  // 权限管理API
  static permissions = {
    // 获取用户应用权限
    getUserAgents: (userId) => apiClient.get(API_PATHS.PERMISSIONS.USER_AGENTS(userId)),
    
    // 设置用户应用权限
    setUserAgents: (userId, data) => apiClient.put(API_PATHS.PERMISSIONS.SET_USER_AGENTS(userId), data),
    
    // 批量设置权限
    setBatch: (data) => apiClient.put(API_PATHS.PERMISSIONS.BATCH, data),
  }

  // 统计分析API
  static analytics = {
    // 获取平台统计数据
    getOverview: (params = {}) => apiClient.get(API_PATHS.ANALYTICS.OVERVIEW, { params }),
    
    // 获取应用使用统计
    getAgentUsage: (id, params = {}) => apiClient.get(API_PATHS.ANALYTICS.AGENT_USAGE(id), { params }),
    
    // 获取用户使用统计
    getUserUsage: (id, params = {}) => apiClient.get(API_PATHS.ANALYTICS.USER_USAGE(id), { params }),
  }

  // 试用申请API
  static trial = {
    // 提交试用申请
    submit: (data) => apiClient.post(API_PATHS.TRIAL.APPLICATIONS, data),
    
    // 获取试用申请列表
    getList: (params = {}) => apiClient.get(API_PATHS.TRIAL.APPLICATIONS, { params }),
    
    // 处理试用申请
    process: (id, data) => apiClient.put(API_PATHS.TRIAL.PROCESS(id), data),
  }

  // 系统配置API
  static system = {
    // 获取系统配置
    getConfig: () => apiClient.get(API_PATHS.SYSTEM.CONFIG),
    
    // 更新系统配置
    updateConfig: (data) => apiClient.put(API_PATHS.SYSTEM.CONFIG, data),
  }
}

// 导出默认的axios实例
export default apiClient 
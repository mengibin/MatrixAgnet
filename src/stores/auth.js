import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ApiService } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || null)
  
  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  
  // 设置token
  const setToken = (newToken) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }
  
  // 设置用户信息
  const setUser = (userData) => {
    user.value = userData
  }
  
  // 登录
  const login = async (credentials) => {
    const response = await ApiService.auth.login(credentials)
    setToken(response.data.token)
    setUser(response.data.user)
    return response
  }
  
  // 注销
  const logout = async () => {
    try {
      // 调用后端注销API
      await ApiService.auth.logout()
    } catch (error) {
      console.warn('注销API调用失败，继续本地注销')
    } finally {
      // 清除本地数据
      user.value = null
      token.value = null
      localStorage.removeItem('token')
    }
  }
  
  // 获取用户信息
  const fetchUser = async () => {
    const response = await ApiService.auth.getProfile()
    setUser(response.data)
    return response
  }
  
  // 初始化
  const init = async () => {
    if (token.value) {
      try {
        await fetchUser()
      } catch (error) {
        logout()
      }
    }
  }
  
  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    login,
    logout,
    fetchUser,
    init
  }
}) 
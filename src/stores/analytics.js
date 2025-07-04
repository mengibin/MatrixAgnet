import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiService } from '@/services/api'

export const useAnalyticsStore = defineStore('analytics', () => {
  const loading = ref(false)
  const overviewData = ref({})
  const agentUsageData = ref({})
  const userUsageData = ref({})

  // 获取平台统计数据
  const fetchOverview = async (params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.analytics.getOverview(params)
      overviewData.value = response.data
      return response
    } finally {
      loading.value = false
    }
  }

  // 获取应用使用统计
  const fetchAgentUsage = async (agentId, params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.analytics.getAgentUsage(agentId, params)
      agentUsageData.value[agentId] = response.data
      return response
    } finally {
      loading.value = false
    }
  }

  // 获取用户使用统计
  const fetchUserUsage = async (userId, params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.analytics.getUserUsage(userId, params)
      userUsageData.value[userId] = response.data
      return response
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    overviewData,
    agentUsageData,
    userUsageData,
    fetchOverview,
    fetchAgentUsage,
    fetchUserUsage
  }
}) 
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiService } from '@/services/api'

export const useTrialStore = defineStore('trial', () => {
  const applications = ref([])
  const loading = ref(false)
  const total = ref(0)

  // 提交试用申请
  const submitApplication = async (applicationData) => {
    const response = await ApiService.trial.submit(applicationData)
    return response
  }

  // 获取试用申请列表
  const fetchApplications = async (params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.trial.getList(params)
      applications.value = response.data.items || response.data
      total.value = response.data.total || applications.value.length
      return response
    } finally {
      loading.value = false
    }
  }

  // 处理试用申请
  const processApplication = async (id, processData) => {
    const response = await ApiService.trial.process(id, processData)
    // 更新本地状态
    const index = applications.value.findIndex(app => app.id === id)
    if (index !== -1) {
      applications.value[index] = {
        ...applications.value[index],
        status: processData.status,
        processedAt: new Date().toISOString(),
        remark: processData.remark
      }
    }
    return response
  }

  // 获取申请统计
  const getApplicationStats = () => {
    const stats = {
      total: applications.value.length,
      pending: applications.value.filter(app => app.status === 'pending').length,
      approved: applications.value.filter(app => app.status === 'approved').length,
      rejected: applications.value.filter(app => app.status === 'rejected').length
    }
    return stats
  }

  return {
    applications,
    loading,
    total,
    submitApplication,
    fetchApplications,
    processApplication,
    getApplicationStats
  }
}) 
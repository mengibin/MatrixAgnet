import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiService } from '@/services/api'

export const useAgentStore = defineStore('agent', () => {
  const agents = ref([])
  const loading = ref(false)
  
  // 获取所有AI Agent应用
  const fetchAgents = async (params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.agents.getList(params)
      agents.value = response.data.items || response.data
      return response
    } finally {
      loading.value = false
    }
  }
  
  // 获取用户可访问的Agent应用
  const fetchUserAgents = async (userId) => {
    loading.value = true
    try {
      const response = await ApiService.agents.getUserAgents(userId)
      // 统一数据格式：确保返回 { agents: [...] } 格式
      return {
        agents: response.data?.agents || response.data || []
      }
    } finally {
      loading.value = false
    }
  }
  
  // 创建Agent应用
  const createAgent = async (agentData) => {
    const response = await ApiService.agents.create(agentData)
    const newAgent = response.data
    agents.value.push(newAgent)
    return response
  }
  
  // 更新Agent应用
  const updateAgent = async (id, agentData) => {
    const response = await ApiService.agents.update(id, agentData)
    const updatedAgent = response.data
    const index = agents.value.findIndex(agent => agent.id === id)
    if (index !== -1) {
      agents.value[index] = updatedAgent
    }
    return response
  }
  
  // 删除Agent应用
  const deleteAgent = async (id) => {
    await ApiService.agents.delete(id)
    agents.value = agents.value.filter(agent => agent.id !== id)
  }
  
  return {
    agents,
    loading,
    fetchAgents,
    fetchUserAgents,
    createAgent,
    updateAgent,
    deleteAgent
  }
}) 
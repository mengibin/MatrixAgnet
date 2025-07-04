import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiService } from '@/services/api'

export const usePermissionsStore = defineStore('permissions', () => {
  const loading = ref(false)
  const userPermissions = ref({})

  // 获取用户应用权限
  const fetchUserAgents = async (userId) => {
    loading.value = true
    try {
      const response = await ApiService.permissions.getUserAgents(userId)
      userPermissions.value[userId] = response.data.allowedAgents
      return response
    } finally {
      loading.value = false
    }
  }

  // 设置用户应用权限
  const setUserAgents = async (userId, agentIds, permissions = ['read', 'chat']) => {
    console.log('🔑 设置用户权限:', {
      userId,
      agentIds,
      permissions,
      payload: { agent_ids: agentIds, permissions }
    })
    
    const response = await ApiService.permissions.setUserAgents(userId, {
      agent_ids: agentIds,  // 使用下划线命名
      permissions
    })
    
    console.log('✅ 权限设置成功:', response)
    userPermissions.value[userId] = agentIds
    return response
  }

  // 批量设置用户权限
  const setBatchPermissions = async (userIds, agentIds, action = 'grant') => {
    console.log('🔑 批量设置权限:', {
      userIds,
      agentIds,
      action,
      payload: { user_ids: userIds, agent_ids: agentIds, action }
    })
    
    const response = await ApiService.permissions.setBatch({
      user_ids: userIds,  // 使用下划线命名
      agent_ids: agentIds,  // 使用下划线命名
      action
    })
    
    // 更新本地权限状态
    userIds.forEach(userId => {
      if (action === 'grant') {
        const currentPermissions = userPermissions.value[userId] || []
        userPermissions.value[userId] = [...new Set([...currentPermissions, ...agentIds])]
      } else if (action === 'revoke') {
        const currentPermissions = userPermissions.value[userId] || []
        userPermissions.value[userId] = currentPermissions.filter(id => !agentIds.includes(id))
      }
    })
    
    console.log('✅ 批量权限设置成功:', response)
    return response
  }

  // 检查用户是否有某个应用的权限
  const hasAgentPermission = (userId, agentId) => {
    const permissions = userPermissions.value[userId] || []
    return permissions.includes(agentId)
  }

  // 获取用户的所有权限
  const getUserPermissions = (userId) => {
    return userPermissions.value[userId] || []
  }

  return {
    loading,
    userPermissions,
    fetchUserAgents,
    setUserAgents,
    setBatchPermissions,
    hasAgentPermission,
    getUserPermissions
  }
}) 
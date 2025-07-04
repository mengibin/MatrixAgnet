import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiService } from '@/services/api'

export const useUsersStore = defineStore('users', () => {
  const users = ref([])
  const loading = ref(false)
  const total = ref(0)

  // 获取用户列表
  const fetchUsers = async (params = {}) => {
    loading.value = true
    try {
      const response = await ApiService.users.getList(params)
      users.value = response.data.items || response.data
      total.value = response.data.total || users.value.length
      return response
    } finally {
      loading.value = false
    }
  }

  // 获取单个用户详情
  const fetchUser = async (id) => {
    const response = await ApiService.users.getDetail(id)
    return response
  }

  // 创建用户
  const createUser = async (userData) => {
    const response = await ApiService.users.create(userData)
    const newUser = response.data
    users.value.push(newUser)
    total.value += 1
    return response
  }

  // 更新用户
  const updateUser = async (id, userData) => {
    const response = await ApiService.users.update(id, userData)
    const updatedUser = response.data
    const index = users.value.findIndex(user => user.id === id)
    if (index !== -1) {
      users.value[index] = updatedUser
    }
    return response
  }

  // 删除用户
  const deleteUser = async (id) => {
    await ApiService.users.delete(id)
    users.value = users.value.filter(user => user.id !== id)
    total.value -= 1
  }

  return {
    users,
    loading,
    total,
    fetchUsers,
    fetchUser,
    createUser,
    updateUser,
    deleteUser
  }
}) 
<template>
  <div class="user-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>用户管理</h1>
        <p>管理系统用户和权限分配</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showCreateDialog = true" :icon="Plus">
          添加用户
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-section">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-input
            v-model="searchQuery"
            placeholder="搜索用户名称或邮箱"
            prefix-icon="Search"
            clearable
          />
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterRole" placeholder="选择角色" clearable>
            <el-option label="全部角色" value="" />
            <el-option label="管理员" value="admin" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterStatus" placeholder="选择状态" clearable>
            <el-option label="全部状态" value="" />
            <el-option label="活跃" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-col>
        <el-col :span="4">
          <el-button @click="resetFilters">重置筛选</el-button>
        </el-col>
      </el-row>
    </div>

    <!-- 用户列表 -->
    <div class="users-table">
      <el-table 
        :data="filteredUsers" 
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column label="用户信息" width="250">
          <template #default="{ row }">
            <div class="user-info">
              <el-avatar :size="40">{{ row.name.charAt(0) }}</el-avatar>
              <div class="user-details">
                <div class="user-name">{{ row.name }}</div>
                <div class="user-email">{{ row.email }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'">
              {{ row.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="可用应用" width="120">
          <template #default="{ row }">
            <span>{{ row.allowedAgents?.length || 0 }} 个</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="lastLogin" label="最后登录" width="150">
          <template #default="{ row }">
            {{ row.lastLogin ? formatDate(row.lastLogin) : '从未登录' }}
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="注册时间" width="150">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="isActive" label="状态" width="100">
          <template #default="{ row }">
            <el-switch 
              v-model="row.isActive" 
              @change="toggleUserStatus(row)"
            />
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button 
              size="small" 
              @click="editUser(row)"
              :icon="Edit"
            >
              编辑
            </el-button>
            <el-button 
              size="small" 
              type="info"
              @click="manageUserAgents(row)"
              :icon="Setting"
            >
              应用权限
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 创建/编辑用户对话框 -->
    <el-dialog 
      v-model="showCreateDialog" 
      :title="editingUser ? '编辑用户' : '创建用户'"
      width="500px"
    >
      <el-form 
        :model="userForm" 
        :rules="userRules" 
        ref="userFormRef"
        label-width="80px"
      >
        <el-form-item label="姓名" prop="name">
          <el-input v-model="userForm.name" placeholder="请输入用户姓名" />
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userForm.email" placeholder="请输入邮箱地址" />
        </el-form-item>
        
        <el-form-item label="密码" prop="password" v-if="!editingUser">
          <el-input 
            v-model="userForm.password" 
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" placeholder="选择角色">
            <el-option label="普通用户" value="user" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-switch v-model="userForm.isActive" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="cancelEdit">取消</el-button>
          <el-button type="primary" @click="saveUser" :loading="saving">
            {{ editingUser ? '更新' : '创建' }}
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 用户应用权限管理对话框 -->
    <el-dialog 
      v-model="showAgentDialog" 
      title="应用权限管理"
      width="600px"
    >
      <div v-if="selectedUser">
        <div class="permission-header">
          <p>为用户 <strong>{{ selectedUser.name }}</strong> 分配可用应用：</p>
          <div class="permission-stats">
            <el-tag size="small" type="info">
              可分配: {{ availableAgents.length }} 个应用
            </el-tag>
            <el-tag size="small" type="success">
              已分配: {{ userAgentIds.length }} 个应用
            </el-tag>
          </div>
        </div>
        
        <el-transfer
          v-model="userAgentIds"
          :data="availableAgents"
          :titles="['所有可用应用', '用户已分配应用']"
          target-order="push"
          filterable
          filter-placeholder="搜索应用"
        />
        
        <div class="permission-help">
          <el-alert
            title="说明"
            type="info"
            :closable="false"
            show-icon
          >
            <template #default>
              <p>• <strong>左侧列表</strong>：显示系统中所有可分配的应用</p>
              <p>• <strong>右侧列表</strong>：显示用户当前已分配的应用</p>
              <p>• 将应用从左侧移动到右侧即可为用户分配权限</p>
            </template>
          </el-alert>
        </div>
      </div>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showAgentDialog = false">取消</el-button>
          <el-button type="primary" @click="saveUserAgents" :loading="saving">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useAgentStore } from '@/stores/agent'
import { useUsersStore } from '@/stores/users'
import { usePermissionsStore } from '@/stores/permissions'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Setting, Delete } from '@element-plus/icons-vue'

const agentStore = useAgentStore()
const usersStore = useUsersStore()
const permissionsStore = usePermissionsStore()

// 数据
const saving = ref(false)
const showCreateDialog = ref(false)
const showAgentDialog = ref(false)
const editingUser = ref(null)
const selectedUser = ref(null)
const searchQuery = ref('')
const filterRole = ref('')
const filterStatus = ref('')
const userAgentIds = ref([])
const currentPage = ref(1)
const pageSize = ref(10)

const userForm = ref({
  name: '',
  email: '',
  password: '',
  role: 'user',
  isActive: true,
  profile: {
    phone: '',
    company: '',
    department: ''
  }
})

const userFormRef = ref(null)

const userRules = {
  name: [{ required: true, message: '请输入用户姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  role: [{ required: true, message: '请选择用户角色', trigger: 'change' }]
}

// 计算属性
const filteredUsers = computed(() => usersStore.users)

// 所有可分配的应用列表
const availableAgents = computed(() => {
  console.log('🎯 获取所有可分配应用:', agentStore.agents)
  return agentStore.agents.map(agent => ({
    key: agent.id,
    label: `${agent.icon} ${agent.name}`,
    disabled: false
  }))
})

// 监听搜索和筛选条件变化
watch([searchQuery, filterRole, filterStatus, currentPage], () => {
  fetchUsers()
}, { deep: true })

// 方法
const fetchUsers = async () => {
  const params = {
    page: currentPage.value,
    size: pageSize.value,
    search: searchQuery.value,
    role: filterRole.value,
    status: filterStatus.value
  }
  await usersStore.fetchUsers(params)
}

const resetFilters = () => {
  searchQuery.value = ''
  filterRole.value = ''
  filterStatus.value = ''
  currentPage.value = 1
}

const handlePageChange = (page) => {
  currentPage.value = page
}

const editUser = (user) => {
  editingUser.value = user
  userForm.value = { 
    ...user,
    password: '', // 编辑时不显示密码
    profile: user.profile || {
      phone: '',
      company: '',
      department: ''
    }
  }
  showCreateDialog.value = true
}

const toggleUserStatus = async (user) => {
  try {
    const newStatus = !user.isActive
    await usersStore.updateUser(user.id, { isActive: newStatus })
    ElMessage.success(newStatus ? '用户已启用' : '用户已禁用')
  } catch (error) {
    ElMessage.error('状态更新失败')
  }
}

const deleteUser = async (user) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户"${user.name}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    await usersStore.deleteUser(user.id)
    ElMessage.success('用户删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const manageUserAgents = async (user) => {
  selectedUser.value = user
  
  console.log('🔧 管理用户应用权限:', { userId: user.id, userName: user.name })
  
  try {
    // 确保获取最新的所有应用列表
    await agentStore.fetchAgents()
    console.log('✅ 所有应用已加载:', agentStore.agents.length, '个应用')
    
    // 获取用户已分配的应用权限
    const permissions = await permissionsStore.fetchUserAgents(user.id)
    console.log('📋 用户权限数据:', permissions)
    
    // 处理权限数据格式
    let assignedAgentIds = []
    if (permissions.allowedAgents && Array.isArray(permissions.allowedAgents)) {
      if (typeof permissions.allowedAgents[0] === 'object') {
        // 如果是对象数组，提取agentId
        assignedAgentIds = permissions.allowedAgents.map(item => item.agentId)
      } else {
        // 如果是ID数组，直接使用
        assignedAgentIds = permissions.allowedAgents
      }
    } else if (user.allowedAgents && Array.isArray(user.allowedAgents)) {
      // 回退到用户本地数据
      assignedAgentIds = user.allowedAgents
    }
    
    userAgentIds.value = assignedAgentIds
    console.log('🎯 用户已分配应用ID:', assignedAgentIds)
    
  } catch (error) {
    console.error('❌ 获取用户权限失败:', error)
    
    // 使用备选数据源
    userAgentIds.value = user.allowedAgents || []
    console.log('🔄 使用备选数据:', userAgentIds.value)
    
    ElMessage.warning('获取用户权限失败，使用本地数据')
  }
  
  showAgentDialog.value = true
}

const saveUser = async () => {
  try {
    await userFormRef.value.validate()
    saving.value = true
    
    if (editingUser.value) {
      await usersStore.updateUser(editingUser.value.id, userForm.value)
      ElMessage.success('用户更新成功')
    } else {
      await usersStore.createUser(userForm.value)
      ElMessage.success('用户创建成功')
    }
    
    cancelEdit()
    await fetchUsers()
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

const saveUserAgents = async () => {
  try {
    saving.value = true
    
    if (selectedUser.value) {
      console.log('🔧 保存用户权限:', {
        userId: selectedUser.value.id,
        userName: selectedUser.value.name,
        selectedAgents: userAgentIds.value
      })
      
      await permissionsStore.setUserAgents(selectedUser.value.id, userAgentIds.value)
      ElMessage.success('应用权限更新成功')
      
      // 更新本地数据
      selectedUser.value.allowedAgents = [...userAgentIds.value]
    }
    
    showAgentDialog.value = false
  } catch (error) {
    console.error('❌ 保存权限失败:', error)
    
    if (error.message && error.message.includes('权限设置失败')) {
      ElMessage.error(error.message)
    } else if (error.response?.status === 422) {
      ElMessage.error('数据验证失败，请检查选择的应用是否有效')
    } else {
      ElMessage.error('保存失败，请稍后重试')
    }
  } finally {
    saving.value = false
  }
}

const cancelEdit = () => {
  showCreateDialog.value = false
  editingUser.value = null
  userForm.value = {
    name: '',
    email: '',
    password: '',
    role: 'user',
    isActive: true,
    profile: {
      phone: '',
      company: '',
      department: ''
    }
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString()
}

const getStatusType = (isActive) => {
  return isActive ? 'success' : 'danger'
}

const getStatusText = (isActive) => {
  return isActive ? '正常' : '禁用'
}

const getRoleType = (role) => {
  return role === 'admin' ? 'warning' : 'primary'
}

const getRoleText = (role) => {
  return role === 'admin' ? '管理员' : '普通用户'
}

// 初始化
onMounted(async () => {
  console.log('🚀 初始化用户管理页面')
  
  try {
    await Promise.all([
      agentStore.fetchAgents(),  // 获取所有应用用于权限分配
      fetchUsers()               // 获取用户列表
    ])
    
    console.log('✅ 页面初始化完成', {
      应用数量: agentStore.agents.length,
      用户数量: usersStore.users.length
    })
  } catch (error) {
    console.error('❌ 页面初始化失败:', error)
    ElMessage.error('页面初始化失败')
  }
})
</script>

<style scoped lang="scss">
.user-management {
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid #e4e7ed;

    .header-left {
      h1 {
        margin: 0 0 0.5rem 0;
        color: #333;
        font-size: 1.8rem;
      }

      p {
        margin: 0;
        color: #666;
      }
    }
  }

  .search-section {
    background: white;
    padding: 1.5rem;
    border-radius: 8px;
    margin-bottom: 2rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  .users-table {
    background: white;
    border-radius: 8px;
    padding: 1.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);

    .user-info {
      display: flex;
      align-items: center;
      gap: 1rem;

      .user-details {
        .user-name {
          font-weight: 500;
          color: #333;
          margin-bottom: 0.25rem;
        }

        .user-email {
          font-size: 0.85rem;
          color: #666;
        }
      }
    }
  }

  // 权限管理对话框样式
  .permission-header {
    margin-bottom: 1rem;

    p {
      margin-bottom: 0.5rem;
      font-size: 1rem;
    }

    .permission-stats {
      display: flex;
      gap: 0.5rem;
    }
  }

  .permission-help {
    margin-top: 1rem;

    .el-alert {
      p {
        margin: 0.25rem 0;
        font-size: 0.9rem;
        line-height: 1.4;
      }
    }
  }
}
</style> 
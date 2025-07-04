<template>
  <div class="agent-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>应用管理</h1>
        <p>管理和配置AI Agent应用</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showCreateDialog = true" :icon="Plus">
          添加应用
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-section">
      <el-row :gutter="20">
        <el-col :span="8">
          <el-input
            v-model="searchQuery"
            placeholder="搜索应用名称或描述"
            prefix-icon="Search"
            clearable
          />
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterCategory" placeholder="选择分类" clearable>
            <el-option label="全部分类" value="" />
            <el-option label="客服" value="客服" />
            <el-option label="写作" value="写作" />
            <el-option label="开发" value="开发" />
            <el-option label="分析" value="分析" />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterStatus" placeholder="选择状态" clearable>
            <el-option label="全部状态" value="" />
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-col>
        <el-col :span="4">
          <el-button @click="resetFilters">重置筛选</el-button>
        </el-col>
      </el-row>
    </div>

    <!-- 应用列表 -->
    <div class="agents-table">
      <el-table 
        :data="filteredAgents" 
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="icon" label="图标" width="80">
          <template #default="{ row }">
            <div class="agent-icon">{{ row.icon }}</div>
          </template>
        </el-table-column>
        
        <el-table-column prop="name" label="应用名称" width="200">
          <template #default="{ row }">
            <div>
              <div class="agent-name">{{ row.name }}</div>
              <div class="agent-id">ID: {{ row.id }}</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        
        <el-table-column prop="category" label="分类" width="100">
          <template #default="{ row }">
            <el-tag>{{ row.category }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="difyUrl" label="Dify URL" width="200" show-overflow-tooltip />
        
        <el-table-column prop="isActive" label="状态" width="100">
          <template #default="{ row }">
            <el-switch 
              v-model="row.isActive" 
              @change="toggleAgentStatus(row)"
            />
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="创建时间" width="150">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button 
              size="small" 
              @click="editAgent(row)"
              :icon="Edit"
            >
              编辑
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="deleteAgent(row)"
              :icon="Delete"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 创建/编辑应用对话框 -->
    <el-dialog 
      v-model="showCreateDialog" 
      :title="editingAgent ? '编辑应用' : '创建应用'"
      width="600px"
    >
      <el-form 
        :model="agentForm" 
        :rules="agentRules" 
        ref="agentFormRef"
        label-width="100px"
      >
        <el-form-item label="应用名称" prop="name">
          <el-input v-model="agentForm.name" placeholder="请输入应用名称" />
        </el-form-item>
        
        <el-form-item label="应用图标" prop="icon">
          <el-input v-model="agentForm.icon" placeholder="请输入emoji图标" />
        </el-form-item>
        
        <el-form-item label="应用描述" prop="description">
          <el-input 
            v-model="agentForm.description" 
            type="textarea" 
            :rows="3"
            placeholder="请输入应用描述"
          />
        </el-form-item>
        
        <el-form-item label="应用分类" prop="category">
          <el-select v-model="agentForm.category" placeholder="选择分类">
            <el-option label="客服" value="客服" />
            <el-option label="写作" value="写作" />
            <el-option label="开发" value="开发" />
            <el-option label="分析" value="分析" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="Dify 聊天URL" prop="difyUrl">
          <el-input 
            v-model="agentForm.difyUrl" 
            placeholder="例如：http://192.168.3.26/chatbot/AU6ly5GRjv6yXJA1"
          />
          <div class="form-help-text">
            请输入完整的 Dify 聊天页面 URL，将用于 iframe 嵌入
          </div>
        </el-form-item>
        
        <el-form-item label="启用状态">
          <el-switch v-model="agentForm.isActive" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="cancelEdit">取消</el-button>
          <el-button type="primary" @click="saveAgent" :loading="saving">
            {{ editingAgent ? '更新' : '创建' }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAgentStore } from '@/stores/agent'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'

const agentStore = useAgentStore()

// 数据
const loading = ref(false)
const saving = ref(false)
const showCreateDialog = ref(false)
const editingAgent = ref(null)
const searchQuery = ref('')
const filterCategory = ref('')
const filterStatus = ref('')

const agentForm = ref({
  name: '',
  icon: '',
  description: '',
  category: '',
  difyUrl: '',
  isActive: true
})

const agentFormRef = ref(null)

const agentRules = {
  name: [{ required: true, message: '请输入应用名称', trigger: 'blur' }],
  icon: [{ required: true, message: '请输入应用图标', trigger: 'blur' }],
  description: [{ required: true, message: '请输入应用描述', trigger: 'blur' }],
  category: [{ required: true, message: '请选择应用分类', trigger: 'change' }],
  difyUrl: [
    { required: true, message: '请输入Dify聊天URL', trigger: 'blur' },
    { type: 'url', message: '请输入有效的URL地址', trigger: 'blur' }
  ]
}

// 计算属性
const filteredAgents = computed(() => {
  let agents = agentStore.agents
  
  // 搜索过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    agents = agents.filter(agent => 
      agent.name.toLowerCase().includes(query) ||
      agent.description.toLowerCase().includes(query)
    )
  }
  
  // 分类过滤
  if (filterCategory.value) {
    agents = agents.filter(agent => agent.category === filterCategory.value)
  }
  
  // 状态过滤
  if (filterStatus.value) {
    const isActive = filterStatus.value === 'active'
    agents = agents.filter(agent => agent.isActive === isActive)
  }
  
  return agents
})

// 方法
const fetchAgents = async () => {
  loading.value = true
  try {
    await agentStore.fetchAgents()
  } catch (error) {
    ElMessage.error('加载应用列表失败')
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  searchQuery.value = ''
  filterCategory.value = ''
  filterStatus.value = ''
}

const editAgent = (agent) => {
  editingAgent.value = agent
  agentForm.value = { ...agent }
  showCreateDialog.value = true
}

const deleteAgent = async (agent) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除应用 "${agent.name}" 吗？`,
      '确认删除',
      { type: 'warning' }
    )
    
    await agentStore.deleteAgent(agent.id)
    ElMessage.success('删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const toggleAgentStatus = async (agent) => {
  try {
    await agentStore.updateAgent(agent.id, { isActive: agent.isActive })
    ElMessage.success(agent.isActive ? '应用已启用' : '应用已禁用')
  } catch (error) {
    ElMessage.error('状态更新失败')
    agent.isActive = !agent.isActive // 回滚状态
  }
}

const saveAgent = async () => {
  try {
    await agentFormRef.value.validate()
    saving.value = true
    
    if (editingAgent.value) {
      await agentStore.updateAgent(editingAgent.value.id, agentForm.value)
      ElMessage.success('应用更新成功')
    } else {
      await agentStore.createAgent(agentForm.value)
      ElMessage.success('应用创建成功')
    }
    
    cancelEdit()
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

const cancelEdit = () => {
  showCreateDialog.value = false
  editingAgent.value = null
  agentForm.value = {
    name: '',
    icon: '',
    description: '',
    category: '',
    difyUrl: '',
    isActive: true
  }
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString()
}

// 初始化
onMounted(() => {
  fetchAgents()
})
</script>

<style scoped lang="scss">
.agent-management {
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

  .agents-table {
    background: white;
    border-radius: 8px;
    padding: 1.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);

    .agent-icon {
      font-size: 1.5rem;
      text-align: center;
    }

    .agent-name {
      font-weight: 500;
      color: #333;
    }

    .agent-id {
      font-size: 0.75rem;
      color: #999;
    }
  }

  // 表单帮助文本
  .form-help-text {
    color: #909399;
    font-size: 0.8rem;
    margin-top: 0.5rem;
    line-height: 1.4;
  }
}
</style> 
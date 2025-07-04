<template>
  <div class="trial-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>试用申请管理</h1>
        <p>管理用户的试用申请，审批和跟踪申请状态</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新数据
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-icon pending">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.pending }}</div>
          <div class="stat-label">待处理</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon approved">
          <el-icon><Check /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.approved }}</div>
          <div class="stat-label">已通过</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon rejected">
          <el-icon><Close /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.rejected }}</div>
          <div class="stat-label">已拒绝</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon total">
          <el-icon><Document /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.total }}</div>
          <div class="stat-label">总申请</div>
        </div>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-section">
      <div class="search-controls">
        <el-input
          v-model="searchQuery"
          placeholder="搜索申请人、邮箱或公司"
          style="width: 300px;"
          :prefix-icon="Search"
          clearable
        />
        <el-select v-model="filterStatus" placeholder="选择状态" style="width: 150px;" clearable>
          <el-option label="待处理" value="pending" />
          <el-option label="已通过" value="approved" />
          <el-option label="已拒绝" value="rejected" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 240px;"
        />
        <el-button @click="resetFilters">重置筛选</el-button>
      </div>
    </div>

    <!-- 申请列表 -->
    <div class="applications-table">
      <el-table 
        :data="trialStore.applications" 
        :loading="trialStore.loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="id" label="申请ID" width="140" />
        <el-table-column label="申请人信息" width="200">
          <template #default="{ row }">
            <div class="applicant-info">
              <div class="applicant-name">{{ row.name }}</div>
              <div class="applicant-email">{{ row.email }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="company" label="公司" width="150" />
        <el-table-column label="需求描述" min-width="250">
          <template #default="{ row }">
            <div class="requirements-text">
              {{ row.requirements }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag 
              :type="getStatusType(row.status)"
              size="small"
            >
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" width="150">
          <template #default="{ row }">
            {{ formatDate(row.submittedAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button 
                size="small" 
                @click="viewApplication(row)"
                :icon="View"
              >
                查看
              </el-button>
              <el-button 
                v-if="row.status === 'pending'"
                size="small" 
                type="success"
                @click="approveApplication(row)"
                :icon="Check"
              >
                通过
              </el-button>
              <el-button 
                v-if="row.status === 'pending'"
                size="small" 
                type="danger"
                @click="rejectApplication(row)"
                :icon="Close"
              >
                拒绝
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="trialStore.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 查看申请详情对话框 -->
    <el-dialog
      v-model="showDetailDialog"
      title="申请详情"
      width="600px"
    >
      <div v-if="selectedApplication" class="application-detail">
        <div class="detail-section">
          <h3>基本信息</h3>
          <div class="detail-grid">
            <div class="detail-item">
              <label>申请ID:</label>
              <span>{{ selectedApplication.id }}</span>
            </div>
            <div class="detail-item">
              <label>申请人:</label>
              <span>{{ selectedApplication.name }}</span>
            </div>
            <div class="detail-item">
              <label>邮箱:</label>
              <span>{{ selectedApplication.email }}</span>
            </div>
            <div class="detail-item">
              <label>公司:</label>
              <span>{{ selectedApplication.company }}</span>
            </div>
            <div class="detail-item">
              <label>状态:</label>
              <el-tag :type="getStatusType(selectedApplication.status)">
                {{ getStatusText(selectedApplication.status) }}
              </el-tag>
            </div>
            <div class="detail-item">
              <label>申请时间:</label>
              <span>{{ formatDateTime(selectedApplication.submittedAt) }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h3>需求描述</h3>
          <div class="requirements-content">
            {{ selectedApplication.requirements }}
          </div>
        </div>

        <div v-if="selectedApplication.processedAt" class="detail-section">
          <h3>处理信息</h3>
          <div class="detail-grid">
            <div class="detail-item">
              <label>处理时间:</label>
              <span>{{ formatDateTime(selectedApplication.processedAt) }}</span>
            </div>
            <div class="detail-item" v-if="selectedApplication.processedBy">
              <label>处理人:</label>
              <span>{{ selectedApplication.processedBy.name }}</span>
            </div>
            <div class="detail-item" v-if="selectedApplication.remark">
              <label>备注:</label>
              <span>{{ selectedApplication.remark }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 处理申请对话框 -->
    <el-dialog
      v-model="showProcessDialog"
      :title="processAction === 'approve' ? '通过申请' : '拒绝申请'"
      width="500px"
    >
      <el-form ref="processFormRef" :model="processForm" :rules="processRules">
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="processForm.remark"
            type="textarea"
            :rows="4"
            :placeholder="processAction === 'approve' ? '请输入通过理由或后续安排' : '请输入拒绝理由'"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showProcessDialog = false">取消</el-button>
          <el-button 
            :type="processAction === 'approve' ? 'success' : 'danger'"
            @click="confirmProcess"
            :loading="processing"
          >
            {{ processAction === 'approve' ? '确认通过' : '确认拒绝' }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useTrialStore } from '@/stores/trial'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Refresh, 
  Search, 
  View, 
  Check, 
  Close, 
  Clock, 
  Document 
} from '@element-plus/icons-vue'

const trialStore = useTrialStore()

// 数据
const searchQuery = ref('')
const filterStatus = ref('')
const dateRange = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const showDetailDialog = ref(false)
const showProcessDialog = ref(false)
const selectedApplication = ref(null)
const processAction = ref('')
const processing = ref(false)

const processForm = ref({
  remark: ''
})

const processFormRef = ref(null)
const processRules = {
  remark: [
    { required: true, message: '请输入处理备注', trigger: 'blur' }
  ]
}

// 计算属性
const stats = computed(() => trialStore.getApplicationStats())

// 监听搜索和筛选条件变化
watch([searchQuery, filterStatus, dateRange, currentPage], () => {
  fetchApplications()
}, { deep: true })

// 方法
const fetchApplications = async () => {
  const params = {
    page: currentPage.value,
    size: pageSize.value,
    search: searchQuery.value,
    status: filterStatus.value
  }
  
  if (dateRange.value && dateRange.value.length === 2) {
    params.startDate = dateRange.value[0]
    params.endDate = dateRange.value[1]
  }
  
  await trialStore.fetchApplications(params)
}

const resetFilters = () => {
  searchQuery.value = ''
  filterStatus.value = ''
  dateRange.value = []
  currentPage.value = 1
}

const refreshData = () => {
  fetchApplications()
}

const handlePageChange = (page) => {
  currentPage.value = page
}

const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
}

const viewApplication = (application) => {
  selectedApplication.value = application
  showDetailDialog.value = true
}

const approveApplication = (application) => {
  selectedApplication.value = application
  processAction.value = 'approve'
  processForm.value.remark = ''
  showProcessDialog.value = true
}

const rejectApplication = (application) => {
  selectedApplication.value = application
  processAction.value = 'reject'
  processForm.value.remark = ''
  showProcessDialog.value = true
}

const confirmProcess = async () => {
  try {
    await processFormRef.value.validate()
    processing.value = true
    
    const status = processAction.value === 'approve' ? 'approved' : 'rejected'
    await trialStore.processApplication(selectedApplication.value.id, {
      status,
      remark: processForm.value.remark
    })
    
    ElMessage.success(processAction.value === 'approve' ? '申请已通过' : '申请已拒绝')
    showProcessDialog.value = false
    
    // 刷新数据
    await fetchApplications()
  } catch (error) {
    ElMessage.error('处理失败')
  } finally {
    processing.value = false
  }
}

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待处理',
    approved: '已通过',
    rejected: '已拒绝'
  }
  return texts[status] || '未知'
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString()
}

const formatDateTime = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleString()
}

// 初始化
onMounted(() => {
  fetchApplications()
})
</script>

<style scoped lang="scss">
.trial-management {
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

  .stats-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;

    .stat-card {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
      display: flex;
      align-items: center;
      gap: 1rem;

      .stat-icon {
        width: 50px;
        height: 50px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        color: white;

        &.pending {
          background: #f39c12;
        }

        &.approved {
          background: #27ae60;
        }

        &.rejected {
          background: #e74c3c;
        }

        &.total {
          background: #3498db;
        }
      }

      .stat-content {
        .stat-number {
          font-size: 2rem;
          font-weight: bold;
          color: #333;
          margin-bottom: 0.25rem;
        }

        .stat-label {
          color: #666;
          font-size: 0.9rem;
        }
      }
    }
  }

  .search-section {
    background: white;
    padding: 1.5rem;
    border-radius: 8px;
    margin-bottom: 2rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);

    .search-controls {
      display: flex;
      gap: 1rem;
      align-items: center;
      flex-wrap: wrap;
    }
  }

  .applications-table {
    background: white;
    border-radius: 8px;
    padding: 1.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);

    .applicant-info {
      .applicant-name {
        font-weight: 500;
        color: #333;
        margin-bottom: 0.25rem;
      }

      .applicant-email {
        font-size: 0.85rem;
        color: #666;
      }
    }

    .requirements-text {
      max-width: 250px;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      line-height: 1.4;
    }

    .action-buttons {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .pagination-wrapper {
      margin-top: 2rem;
      display: flex;
      justify-content: center;
    }
  }

  .application-detail {
    .detail-section {
      margin-bottom: 2rem;

      &:last-child {
        margin-bottom: 0;
      }

      h3 {
        margin: 0 0 1rem 0;
        color: #333;
        font-size: 1.2rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid #e4e7ed;
      }

      .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
      }

      .detail-item {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;

        label {
          font-weight: 500;
          color: #666;
          font-size: 0.9rem;
        }

        span {
          color: #333;
        }
      }

      .requirements-content {
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 4px;
        line-height: 1.6;
        color: #333;
      }
    }
  }
}
</style> 
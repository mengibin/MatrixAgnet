<template>
  <div class="dashboard-page">
    <!-- 顶部导航栏 -->
    <header class="dashboard-header">
      <div class="container">
        <div class="header-content">
          <div class="logo">
            <h2>MatrixAgent</h2>
          </div>
          <div class="user-info">
            <el-dropdown @command="handleCommand">
              <span class="user-dropdown">
                <el-avatar :size="32">{{ user?.name?.charAt(0) }}</el-avatar>
                <span class="username">{{ user?.name }}</span>
                <el-icon class="el-icon--right"><arrow-down /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                  <el-dropdown-item command="admin" v-if="isAdmin">管理后台</el-dropdown-item>
                  <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
    </header>

    <!-- 主要内容 -->
    <main class="dashboard-main">
      <div class="container">
        <!-- 欢迎区域 -->
        <div class="welcome-section">
          <h1>欢迎回来，{{ user?.name }}！</h1>
          <p>选择您需要的AI助手，开始智能工作之旅</p>
        </div>

        <!-- 统计卡片 -->
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-icon">📱</div>
            <div class="stat-content">
              <div class="stat-number">{{ userAgents.length }}</div>
              <div class="stat-label">可用应用</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💬</div>
            <div class="stat-content">
              <div class="stat-number">128</div>
              <div class="stat-label">今日对话</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">⏱️</div>
            <div class="stat-content">
              <div class="stat-number">2.4h</div>
              <div class="stat-label">节省时间</div>
            </div>
          </div>
        </div>

        <!-- 应用分类标签 -->
        <div class="category-tabs">
          <el-tabs v-model="activeCategory" @tab-click="handleTabClick">
            <el-tab-pane label="全部" name="all"></el-tab-pane>
            <el-tab-pane label="客服" name="客服"></el-tab-pane>
            <el-tab-pane label="写作" name="写作"></el-tab-pane>
            <el-tab-pane label="开发" name="开发"></el-tab-pane>
            <el-tab-pane label="分析" name="分析"></el-tab-pane>
          </el-tabs>
        </div>

        <!-- 应用卡片网格 -->
        <div class="apps-section">
          <div class="apps-grid" v-loading="loading">
            <div 
              v-for="agent in filteredAgents" 
              :key="agent.id"
              class="agent-card"
              @click="openAgent(agent)"
            >
              <div class="card-header">
                <div class="app-icon">{{ agent.icon }}</div>
                <div class="app-info">
                  <h3>{{ agent.name }}</h3>
                  <p>{{ agent.description }}</p>
                </div>
              </div>
              <div class="card-footer">
                <el-tag size="small" type="primary">{{ agent.category }}</el-tag>
                <div class="card-actions">
                  <el-button type="primary" size="small" @click.stop="openAgent(agent)">
                    使用
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-if="!loading && filteredAgents.length === 0" class="empty-state">
            <div class="empty-icon">📭</div>
            <h3>暂无可用应用</h3>
            <p>请联系管理员分配应用权限</p>
          </div>
        </div>

        <!-- 最近使用 -->
        <div class="recent-section" v-if="recentAgents.length > 0">
          <h2>最近使用</h2>
          <div class="recent-list">
            <div 
              v-for="agent in recentAgents" 
              :key="agent.id"
              class="recent-item"
              @click="openAgent(agent)"
            >
              <div class="recent-icon">{{ agent.icon }}</div>
              <div class="recent-info">
                <h4>{{ agent.name }}</h4>
                <span class="recent-time">2小时前</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAgentStore } from '@/stores/agent'
import { useAnalyticsStore } from '@/stores/analytics'
import { ElMessage } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'

const router = useRouter()
const authStore = useAuthStore()
const agentStore = useAgentStore()
const analyticsStore = useAnalyticsStore()

// 数据
const loading = ref(false)
const activeCategory = ref('all')
const userAgents = ref([])
const recentAgents = ref([])

// 计算属性
const user = computed(() => authStore.user)
const isAdmin = computed(() => authStore.isAdmin)

const filteredAgents = computed(() => {
  if (activeCategory.value === 'all') {
    return userAgents.value
  }
  return userAgents.value.filter(agent => agent.category === activeCategory.value)
})

// 方法
const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      ElMessage.info('个人信息功能开发中')
      break
    case 'admin':
      router.push('/admin')
      break
    case 'logout':
      authStore.logout()
      router.push('/login')
      break
  }
}

const handleTabClick = () => {
  // 标签切换逻辑已经通过 v-model 自动处理
}

const openAgent = (agent) => {
  router.push(`/agent/${agent.id}`)
}

const fetchUserAgents = async () => {
  loading.value = true
  try {
    console.log('🎯 Dashboard: 开始获取用户应用列表', { userId: user.value.id })
    const response = await agentStore.fetchUserAgents(user.value.id)
    console.log('✅ Dashboard: 获取应用数据成功', response)
    
    // 确保数据格式正确
    const agents = response?.agents || []
    userAgents.value = agents
    
    // 模拟最近使用的应用
    recentAgents.value = agents.slice(0, 3)
    
    console.log('📊 Dashboard: 应用数据已设置', { 
      totalAgents: agents.length, 
      recentCount: recentAgents.value.length 
    })
  } catch (error) {
    console.error('❌ Dashboard: 加载应用列表失败', error)
    ElMessage.error('加载应用列表失败')
    // 设置空数组避免渲染错误
    userAgents.value = []
    recentAgents.value = []
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(async () => {
  await Promise.all([
    fetchUserAgents(),
    authStore.user?.role === 'admin' ? analyticsStore.fetchOverview() : Promise.resolve()
  ])
})
</script>

<style scoped lang="scss">
.dashboard-page {
  min-height: 100vh;
  background: #f5f7fa;
}

// 头部导航
.dashboard-header {
  background: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 0;

    .logo h2 {
      margin: 0;
      color: var(--primary-color);
      font-size: 1.5rem;
    }

    .user-dropdown {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      padding: 0.5rem;
      border-radius: 6px;
      transition: background-color 0.3s;

      &:hover {
        background-color: #f5f7fa;
      }

      .username {
        font-weight: 500;
        color: #333;
      }
    }
  }
}

// 主要内容
.dashboard-main {
  padding: 2rem 0;
}

// 欢迎区域
.welcome-section {
  text-align: center;
  margin-bottom: 2rem;

  h1 {
    font-size: 2.5rem;
    color: #333;
    margin-bottom: 0.5rem;
  }

  p {
    color: #666;
    font-size: 1.1rem;
  }
}

// 统计卡片
.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;

  .stat-card {
    background: white;
    border-radius: 12px;
    padding: 1.5rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    transition: transform 0.3s ease;

    &:hover {
      transform: translateY(-2px);
    }

    .stat-icon {
      font-size: 2.5rem;
    }

    .stat-content {
      .stat-number {
        font-size: 2rem;
        font-weight: 700;
        color: var(--primary-color);
        margin-bottom: 0.25rem;
      }

      .stat-label {
        color: #666;
        font-size: 0.9rem;
      }
    }
  }
}

// 分类标签
.category-tabs {
  margin-bottom: 2rem;

  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap) {
    background: white;
    border-radius: 8px;
    padding: 0.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }
}

// 应用网格
.apps-section {
  .apps-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  .agent-card {
    background: white;
    border-radius: 12px;
    padding: 1.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    transition: all 0.3s ease;
    cursor: pointer;

    &:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
    }

    .card-header {
      display: flex;
      gap: 1rem;
      margin-bottom: 1rem;

      .app-icon {
        font-size: 3rem;
        flex-shrink: 0;
      }

      .app-info {
        flex: 1;

        h3 {
          margin: 0 0 0.5rem 0;
          font-size: 1.25rem;
          color: #333;
        }

        p {
          margin: 0;
          color: #666;
          font-size: 0.9rem;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      }
    }

    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .card-actions {
        .el-button {
          padding: 0.5rem 1rem;
        }
      }
    }
  }
}

// 空状态
.empty-state {
  text-align: center;
  padding: 3rem;
  color: #666;

  .empty-icon {
    font-size: 4rem;
    margin-bottom: 1rem;
  }

  h3 {
    margin-bottom: 0.5rem;
    color: #333;
  }
}

// 最近使用
.recent-section {
  h2 {
    margin-bottom: 1rem;
    color: #333;
  }

  .recent-list {
    display: flex;
    gap: 1rem;
    overflow-x: auto;
    padding-bottom: 0.5rem;

    .recent-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: white;
      padding: 1rem;
      border-radius: 8px;
      min-width: 200px;
      cursor: pointer;
      transition: transform 0.3s ease;

      &:hover {
        transform: translateY(-2px);
      }

      .recent-icon {
        font-size: 2rem;
      }

      .recent-info {
        h4 {
          margin: 0 0 0.25rem 0;
          font-size: 1rem;
          color: #333;
        }

        .recent-time {
          font-size: 0.85rem;
          color: #999;
        }
      }
    }
  }
}
</style> 
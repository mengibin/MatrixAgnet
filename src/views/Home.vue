<template>
  <div class="home-page">
    <!-- 导航栏 -->
    <header class="header">
      <div class="container">
        <div class="nav">
          <div class="logo">
            <h2>MatrixAgent</h2>
            <span class="tagline">AI智能应用平台</span>
          </div>
          <div class="nav-actions">
            <el-button @click="showTrialDialog = true">免费试用</el-button>
            <el-button type="primary" @click="$router.push('/login')">登录</el-button>
          </div>
        </div>
      </div>
    </header>

    <!-- Hero区域 -->
    <section class="hero">
      <div class="container">
        <div class="hero-content">
          <h1>释放AI的无限可能</h1>
          <p class="hero-description">
            MatrixAgent 是一个集成多种AI智能应用的平台，通过Dify技术驱动，
            为您提供客服、写作、编程、分析等多种AI助手服务。
          </p>
          <div class="hero-actions">
            <el-button size="large" type="primary" @click="showTrialDialog = true">
              立即试用
            </el-button>
            <el-button size="large" @click="scrollToApps">
              探索应用
            </el-button>
          </div>
        </div>
      </div>
    </section>

    <!-- 特色功能 -->
    <section class="features">
      <div class="container">
        <h2>平台特色</h2>
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">🚀</div>
            <h3>快速部署</h3>
            <p>基于Dify技术，快速集成和部署各种AI应用</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">🔧</div>
            <h3>统一管理</h3>
            <p>一个平台管理所有AI应用，简化操作流程</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">🎯</div>
            <h3>精准匹配</h3>
            <p>智能推荐最适合的AI助手，提高工作效率</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">🔒</div>
            <h3>安全可靠</h3>
            <p>企业级安全保障，保护您的数据隐私</p>
          </div>
        </div>
      </div>
    </section>

    <!-- AI应用展示 -->
    <section class="apps-showcase" ref="appsSection">
      <div class="container">
        <h2>热门AI应用</h2>
        <p class="section-description">探索我们精心挑选的AI智能应用</p>
        
        <div class="apps-grid" v-loading="loading">
          <div 
            v-for="agent in displayAgents" 
            :key="agent.id"
            class="app-card"
            @click="handleAppClick(agent)"
          >
            <div class="app-icon">{{ agent.icon }}</div>
            <h3>{{ agent.name }}</h3>
            <p>{{ agent.description }}</p>
            <div class="app-category">{{ agent.category }}</div>
          </div>
        </div>

        <div class="load-more" v-if="displayAgents.length < allAgents.length">
          <el-button @click="loadMore">加载更多</el-button>
        </div>
      </div>
    </section>

    <!-- 试用申请对话框 -->
    <el-dialog 
      v-model="showTrialDialog" 
      title="申请免费试用" 
      width="500px"
    >
      <el-form :model="trialForm" :rules="trialRules" ref="trialFormRef" label-width="80px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="trialForm.name" placeholder="请输入您的姓名"></el-input>
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="trialForm.email" placeholder="请输入您的邮箱"></el-input>
        </el-form-item>
        <el-form-item label="公司" prop="company">
          <el-input v-model="trialForm.company" placeholder="请输入您的公司名称"></el-input>
        </el-form-item>
        <el-form-item label="需求" prop="requirements">
          <el-input 
            v-model="trialForm.requirements" 
            type="textarea" 
            rows="4"
            placeholder="请简述您的使用需求"
          ></el-input>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showTrialDialog = false">取消</el-button>
          <el-button type="primary" @click="submitTrial" :loading="submittingTrial">
            提交申请
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAgentStore } from '@/stores/agent'
import { useTrialStore } from '@/stores/trial'
import { ElMessage } from 'element-plus'

const agentStore = useAgentStore()
const trialStore = useTrialStore()

// 数据
const showTrialDialog = ref(false)
const submittingTrial = ref(false)
const loading = ref(false)
const appsSection = ref(null)
const displayCount = ref(8)

// 试用表单
const trialForm = ref({
  name: '',
  email: '',
  company: '',
  requirements: ''
})

const trialFormRef = ref(null)
const trialRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  company: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
  requirements: [{ required: true, message: '请描述您的使用需求', trigger: 'blur' }]
}

// 计算属性
const allAgents = computed(() => agentStore.agents)
const displayAgents = computed(() => allAgents.value.slice(0, displayCount.value))

// 方法
const scrollToApps = () => {
  appsSection.value?.scrollIntoView({ behavior: 'smooth' })
}

const loadMore = () => {
  displayCount.value = Math.min(displayCount.value + 8, allAgents.value.length)
}

const handleAppClick = (agent) => {
  ElMessage.info('请登录后使用应用')
}

const submitTrial = async () => {
  try {
    await trialFormRef.value.validate()
    submittingTrial.value = true
    
    // 调用真实的试用申请API
    const response = await trialStore.submitApplication(trialForm.value)
    
    ElMessage.success('申请提交成功，我们会尽快联系您！')
    showTrialDialog.value = false
    trialForm.value = {
      name: '',
      email: '',
      company: '',
      requirements: ''
    }
  } catch (error) {
    ElMessage.error('申请提交失败，请稍后重试')
  } finally {
    submittingTrial.value = false
  }
}

// 初始化
onMounted(async () => {
  loading.value = true
  try {
    await agentStore.fetchAgents()
  } catch (error) {
    ElMessage.error('加载应用列表失败')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.home-page {
  min-height: 100vh;
}

// 导航栏
.header {
  background: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;

  .nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 0;

    .logo {
      h2 {
        margin: 0;
        color: var(--primary-color);
        font-size: 1.8rem;
      }
      
      .tagline {
        font-size: 0.9rem;
        color: #666;
        margin-left: 0.5rem;
      }
    }

    .nav-actions {
      display: flex;
      gap: 1rem;
    }
  }
}

// Hero区域
.hero {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 4rem 0;
  text-align: center;

  h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
    font-weight: 700;
  }

  .hero-description {
    font-size: 1.2rem;
    margin-bottom: 2rem;
    max-width: 600px;
    margin-left: auto;
    margin-right: auto;
    line-height: 1.6;
  }

  .hero-actions {
    display: flex;
    gap: 1rem;
    justify-content: center;
  }
}

// 特色功能
.features {
  padding: 4rem 0;
  background: white;

  h2 {
    text-align: center;
    font-size: 2.5rem;
    margin-bottom: 3rem;
    color: #333;
  }

  .features-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 2rem;
  }

  .feature-card {
    text-align: center;
    padding: 2rem;
    border-radius: 8px;
    background: #f8f9fa;
    transition: transform 0.3s ease;

    &:hover {
      transform: translateY(-5px);
    }

    .feature-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    h3 {
      font-size: 1.5rem;
      margin-bottom: 1rem;
      color: #333;
    }

    p {
      color: #666;
      line-height: 1.6;
    }
  }
}

// 应用展示
.apps-showcase {
  padding: 4rem 0;
  background: #f8f9fa;

  h2 {
    text-align: center;
    font-size: 2.5rem;
    margin-bottom: 1rem;
    color: #333;
  }

  .section-description {
    text-align: center;
    color: #666;
    margin-bottom: 3rem;
    font-size: 1.1rem;
  }

  .apps-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 2rem;
    margin-bottom: 2rem;
  }

  .app-card {
    background: white;
    border-radius: 12px;
    padding: 2rem;
    text-align: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
    cursor: pointer;

    &:hover {
      transform: translateY(-5px);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
    }

    .app-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    h3 {
      font-size: 1.5rem;
      margin-bottom: 1rem;
      color: #333;
    }

    p {
      color: #666;
      margin-bottom: 1rem;
      line-height: 1.6;
    }

    .app-category {
      display: inline-block;
      background: var(--primary-color);
      color: white;
      padding: 0.3rem 0.8rem;
      border-radius: 15px;
      font-size: 0.9rem;
    }
  }

  .load-more {
    text-align: center;
    margin-top: 2rem;
  }
}
</style> 
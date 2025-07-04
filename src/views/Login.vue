<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <h1>MatrixAgent</h1>
          <p>登录您的账户</p>
        </div>

        <el-form 
          :model="loginForm" 
          :rules="loginRules" 
          ref="loginFormRef"
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item prop="email">
            <el-input
              v-model="loginForm.email"
              placeholder="邮箱地址"
              size="large"
              prefix-icon="User"
            ></el-input>
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="密码"
              size="large"
              prefix-icon="Lock"
              show-password
            ></el-input>
          </el-form-item>

          <el-form-item>
            <el-checkbox v-model="loginForm.remember">记住我</el-checkbox>
          </el-form-item>

          <el-form-item>
            <el-button 
              type="primary" 
              size="large" 
              style="width: 100%"
              :loading="loading"
              @click="handleLogin"
            >
              登录
            </el-button>
          </el-form-item>
        </el-form>

        <div class="login-footer">
          <p>还没有账户？<el-link type="primary" @click="$router.push('/')">申请试用</el-link></p>
        </div>

        <!-- 演示账户信息 -->
        <div class="demo-accounts">
          <el-divider>演示账户</el-divider>
          <div class="demo-account-item">
            <strong>管理员账户：</strong>
            <span>admin@example.com / admin123</span>
            <el-button text type="primary" @click="fillDemoAccount('admin')">
              一键填入
            </el-button>
          </div>
          <div class="demo-account-item">
            <strong>普通用户：</strong>
            <span>user@example.com / user123</span>
            <el-button text type="primary" @click="fillDemoAccount('user')">
              一键填入
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const authStore = useAuthStore()

// 数据
const loading = ref(false)
const loginFormRef = ref(null)

const loginForm = ref({
  email: '',
  password: '',
  remember: false
})

const loginRules = {
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ]
}

// 方法
const handleLogin = async () => {
  try {
    await loginFormRef.value.validate()
    loading.value = true
    
    await authStore.login({
      email: loginForm.value.email,
      password: loginForm.value.password
    })
    
    ElMessage.success('登录成功')
    
    // 根据用户角色跳转
    if (authStore.isAdmin) {
      router.push('/admin')
    } else {
      router.push('/dashboard')
    }
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}

const fillDemoAccount = (type) => {
  if (type === 'admin') {
    loginForm.value.email = 'admin@example.com'
    loginForm.value.password = 'admin123'
  } else {
    loginForm.value.email = 'user@example.com'
    loginForm.value.password = 'user123'
  }
}
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.login-container {
  width: 100%;
  max-width: 400px;
}

.login-card {
  background: white;
  border-radius: 12px;
  padding: 2.5rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 2rem;

  h1 {
    font-size: 2rem;
    color: var(--primary-color);
    margin-bottom: 0.5rem;
  }

  p {
    color: #666;
    font-size: 1rem;
  }
}

.login-form {
  .el-form-item {
    margin-bottom: 1.5rem;
  }
}

.login-footer {
  text-align: center;
  margin-top: 1.5rem;
  color: #666;
}

.demo-accounts {
  margin-top: 2rem;
  padding-top: 1rem;

  .demo-account-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.8rem;
    padding: 0.8rem;
    background: #f8f9fa;
    border-radius: 6px;

    strong {
      color: #333;
      font-size: 0.9rem;
    }

    span {
      color: #666;
      font-size: 0.85rem;
      margin: 0 0.5rem;
      flex: 1;
    }
  }
}
</style> 
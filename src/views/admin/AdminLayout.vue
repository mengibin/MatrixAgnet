<template>
  <div class="admin-layout">
    <!-- 侧边导航 -->
    <aside class="admin-sidebar">
      <div class="sidebar-header">
        <h2>MatrixAgent</h2>
        <p>管理后台</p>
      </div>
      
      <el-menu
        :default-active="$route.path"
        router
        class="admin-menu"
        background-color="#263238"
        text-color="#b0bec5"
        active-text-color="#00bcd4"
      >
        <el-menu-item index="/admin/agents">
          <el-icon><Setting /></el-icon>
          <span>应用管理</span>
        </el-menu-item>
        
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/trials">
          <el-icon><Document /></el-icon>
          <span>试用申请</span>
        </el-menu-item>
        
        <el-menu-item index="/dashboard">
          <el-icon><Monitor /></el-icon>
          <span>返回前台</span>
        </el-menu-item>
      </el-menu>
    </aside>

    <!-- 主要内容区域 -->
    <div class="admin-main">
      <!-- 顶部栏 -->
      <header class="admin-header">
        <div class="header-content">
          <div class="breadcrumb">
            <el-breadcrumb separator="/">
              <el-breadcrumb-item to="/admin">管理后台</el-breadcrumb-item>
              <el-breadcrumb-item>{{ getPageTitle() }}</el-breadcrumb-item>
            </el-breadcrumb>
          </div>
          
          <div class="header-actions">
            <el-dropdown @command="handleCommand">
              <span class="user-dropdown">
                <el-avatar :size="32">{{ user?.name?.charAt(0) }}</el-avatar>
                <span class="username">{{ user?.name }}</span>
                <el-icon class="el-icon--right"><arrow-down /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                  <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </header>

      <!-- 页面内容 -->
      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Setting, User, Monitor, ArrowDown, Document } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const user = computed(() => authStore.user)

const getPageTitle = () => {
  const pathMap = {
    '/admin/agents': '应用管理',
    '/admin/users': '用户管理'
  }
  return pathMap[route.path] || '管理后台'
}

const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      // 跳转到个人信息页面
      break
    case 'logout':
      authStore.logout()
      router.push('/login')
      break
  }
}
</script>

<style scoped lang="scss">
.admin-layout {
  height: 100vh;
  display: flex;
  background: #f5f7fa;
}

// 侧边栏
.admin-sidebar {
  width: 250px;
  background: #263238;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;

  .sidebar-header {
    padding: 2rem 1.5rem;
    text-align: center;
    border-bottom: 1px solid #37474f;

    h2 {
      margin: 0 0 0.5rem 0;
      color: #00bcd4;
      font-size: 1.5rem;
    }

    p {
      margin: 0;
      color: #b0bec5;
      font-size: 0.9rem;
    }
  }

  .admin-menu {
    flex: 1;
    border: none;

    :deep(.el-menu-item) {
      height: 50px;
      line-height: 50px;
      
      &:hover {
        background-color: #37474f !important;
      }
      
      &.is-active {
        background-color: rgba(0, 188, 212, 0.1) !important;
      }
    }
  }
}

// 主要内容区域
.admin-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

// 顶部栏
.admin-header {
  background: white;
  border-bottom: 1px solid #e4e7ed;
  padding: 0 2rem;
  height: 60px;
  display: flex;
  align-items: center;
  flex-shrink: 0;

  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .breadcrumb {
      :deep(.el-breadcrumb__inner) {
        color: #666;
        
        &.is-link {
          color: var(--primary-color);
        }
      }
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

// 页面内容
.admin-content {
  flex: 1;
  overflow: auto;
  padding: 2rem;
}
</style> 
<template>
  <div class="done-renderer">
    <!-- 头部状态栏 -->
    <div class="done-header">
      <el-icon class="done-icon" :size="24">
        <Check />
      </el-icon>
      <span class="done-title">任务完成</span>
      <el-tag type="success" size="small" effect="dark">Done</el-tag>
    </div>
    
    <!-- 消息内容 -->
    <div class="done-content">
      <div class="message-box">
        <div class="message-text" v-html="formattedMessage"></div>
      </div>
      
      <!-- 如果有额外数据，显示详情 -->
      <div v-if="hasExtraData" class="extra-data">
        <el-divider content-position="left">
          <span class="divider-text">详细信息</span>
        </el-divider>
        <div class="data-preview">
          <pre>{{ formattedExtraData }}</pre>
        </div>
      </div>
    </div>
    
    <!-- 操作按钮 -->
    <div class="done-footer">
      <el-button type="primary" @click="handleCopy" :icon="CopyDocument" size="small">
        复制结果
      </el-button>
      <el-button @click="handleClose" :icon="Close" size="small">
        关闭
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Check, CopyDocument, Close } from '@element-plus/icons-vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  onClose: {
    type: Function,
    default: () => {}
  }
})

// 格式化消息内容（支持 Markdown）
const formattedMessage = computed(() => {
  const content = props.data.message || '任务已成功完成'
  return formatMarkdown(content)
})

// 检查是否有额外数据（除了 status 和 message 之外的字段）
const hasExtraData = computed(() => {
  const keys = Object.keys(props.data)
  return keys.some(key => key !== 'status' && key !== 'message' && props.data[key])
})

// 格式化额外数据
const formattedExtraData = computed(() => {
  if (!hasExtraData.value) return ''
  
  const extraData = {}
  Object.keys(props.data).forEach(key => {
    if (key !== 'status' && key !== 'message') {
      extraData[key] = props.data[key]
    }
  })
  
  return JSON.stringify(extraData, null, 2)
})

// Markdown 格式化函数
const formatMarkdown = (content) => {
  // 先处理代码块，避免内部内容被其他规则影响
  const codeBlocks = []
  let processedContent = content.replace(/```([\s\S]*?)```/g, (match, code) => {
    const placeholder = `___CODE_BLOCK_${codeBlocks.length}___`
    codeBlocks.push(`<pre><code>${escapeHtml(code.trim())}</code></pre>`)
    return placeholder
  })
  
  // 处理内联代码
  const inlineCode = []
  processedContent = processedContent.replace(/`([^`]+)`/g, (match, code) => {
    const placeholder = `___INLINE_CODE_${inlineCode.length}___`
    inlineCode.push(`<code>${escapeHtml(code)}</code>`)
    return placeholder
  })
  
  // 处理列表
  processedContent = processedContent
    // 无序列表
    .replace(/^[\*\-] (.+)$/gm, '<li>$1</li>')
    // 有序列表
    .replace(/^\d+\. (.+)$/gm, '<li class="ordered">$1</li>')
  
  // 将连续的列表项包装在 ul/ol 中
  processedContent = processedContent.replace(/(<li>.*?<\/li>\s*)+/gs, (match) => {
    if (match.includes('class="ordered"')) {
      return `<ol>${match.replace(/class="ordered"/g, '')}</ol>`
    }
    return `<ul>${match}</ul>`
  })
  
  // 处理其他 Markdown 元素
  processedContent = processedContent
    // 标题
    .replace(/^### (.*?)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*?)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*?)$/gm, '<h1>$1</h1>')
    // 加粗和斜体
    .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // 链接
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    // 分隔线
    .replace(/^---$/gm, '<hr>')
    // 换行和段落
    .split(/\n\n+/).map(para => {
      para = para.trim()
      if (!para) return ''
      // 如果已经是 HTML 元素，不包装
      if (para.match(/^<(h[1-6]|ul|ol|pre|hr)/)) {
        return para
      }
      // 处理段落内换行
      return `<p>${para.replace(/\n/g, '<br>')}</p>`
    }).join('\n')
  
  // 恢复代码块
  codeBlocks.forEach((code, index) => {
    processedContent = processedContent.replace(`___CODE_BLOCK_${index}___`, code)
  })
  
  // 恢复内联代码
  inlineCode.forEach((code, index) => {
    processedContent = processedContent.replace(`___INLINE_CODE_${index}___`, code)
  })
  
  return processedContent
}

// HTML 转义函数
const escapeHtml = (text) => {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }
  return text.replace(/[&<>"']/g, char => map[char])
}

// 复制结果
const handleCopy = () => {
  let textToCopy = props.data.message || '任务已成功完成'
  
  if (hasExtraData.value) {
    textToCopy += '\n\n详细信息:\n' + formattedExtraData.value
  }
  
  navigator.clipboard.writeText(textToCopy).then(() => {
    ElMessage.success('结果已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

// 关闭
const handleClose = () => {
  if (props.onClose) {
    props.onClose()
  }
}
</script>

<style scoped>
.done-renderer {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.done-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.done-icon {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
  padding: 8px;
  border-radius: 50%;
}

.done-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  flex: 1;
}

.done-content {
  margin-bottom: 20px;
}

.message-box {
  background: white;
  border-radius: 8px;
  padding: 16px 20px;
  border: 1px solid #e5e7eb;
}

.message-text {
  font-size: 15px;
  line-height: 1.8;
  color: #374151;
}

/* Markdown 样式 */
.message-text :deep(h1) {
  font-size: 24px;
  font-weight: 600;
  margin: 16px 0 12px 0;
  color: #1f2937;
}

.message-text :deep(h2) {
  font-size: 20px;
  font-weight: 600;
  margin: 14px 0 10px 0;
  color: #1f2937;
}

.message-text :deep(h3) {
  font-size: 18px;
  font-weight: 600;
  margin: 12px 0 8px 0;
  color: #1f2937;
}

.message-text :deep(p) {
  margin: 8px 0;
}

.message-text :deep(strong) {
  font-weight: 600;
  color: #111827;
}

.message-text :deep(em) {
  font-style: italic;
}

.message-text :deep(code) {
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  color: #d97706;
}

.message-text :deep(pre) {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px;
  margin: 12px 0;
  overflow-x: auto;
}

.message-text :deep(pre code) {
  background: none;
  padding: 0;
  color: #374151;
}

.message-text :deep(ul),
.message-text :deep(ol) {
  margin: 8px 0;
  padding-left: 24px;
}

.message-text :deep(ul li) {
  margin: 4px 0;
  list-style-type: disc;
}

.message-text :deep(ol li) {
  margin: 4px 0;
  list-style-type: decimal;
}

.message-text :deep(hr) {
  margin: 16px 0;
  border: none;
  border-top: 1px solid #e5e7eb;
}

.message-text :deep(a) {
  color: #2563eb;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 0.2s;
}

.message-text :deep(a:hover) {
  border-bottom-color: #2563eb;
}

.extra-data {
  margin-top: 20px;
}

.divider-text {
  font-size: 14px;
  color: #6b7280;
}

.data-preview {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.data-preview pre {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #4b5563;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

.done-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 16px;
  border-top: 1px solid #e5e7eb;
}

/* 深色模式支持 */
@media (prefers-color-scheme: dark) {
  .done-renderer {
    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  }
  
  .done-title {
    color: #f1f5f9;
  }
  
  .message-box {
    background: #1e293b;
    border-color: #475569;
  }
  
  .message-text {
    color: #e2e8f0;
  }
  
  .message-text :deep(h1),
  .message-text :deep(h2),
  .message-text :deep(h3) {
    color: #f1f5f9;
  }
  
  .message-text :deep(strong) {
    color: #f8fafc;
  }
  
  .message-text :deep(code) {
    background: #334155;
    color: #fbbf24;
  }
  
  .message-text :deep(pre) {
    background: #1e293b;
    border-color: #475569;
  }
  
  .message-text :deep(pre code) {
    color: #cbd5e1;
  }
  
  .message-text :deep(a) {
    color: #60a5fa;
  }
  
  .message-text :deep(a:hover) {
    border-bottom-color: #60a5fa;
  }
  
  .message-text :deep(hr) {
    border-top-color: #475569;
  }
  
  .data-preview {
    background: #0f172a;
    border-color: #475569;
  }
  
  .data-preview pre {
    color: #cbd5e1;
  }
  
  .done-footer {
    border-top-color: #475569;
  }
}
</style>
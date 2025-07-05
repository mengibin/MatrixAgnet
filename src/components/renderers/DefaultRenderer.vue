<template>
  <div class="default-renderer">
    <div class="content-wrapper">
      <div class="message-content" v-html="formattedContent"></div>
      
      <div class="message-actions" v-if="message">
        <el-button-group size="small">
          <el-button @click="copyContent" :icon="DocumentCopy">复制</el-button>
          <el-button @click="speakContent" :icon="Microphone">朗读</el-button>
          <el-button @click="expandContent" :icon="Expand">展开</el-button>
        </el-button-group>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { DocumentCopy, Microphone, Expand } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  data: {
    type: Object,
    default: () => ({})
  },
  message: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['action'])

const formattedContent = computed(() => {
  if (props.message?.content) {
    return formatText(props.message.content)
  }
  return props.data?.content || '暂无内容'
})

const formatText = (text) => {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}

const copyContent = () => {
  if (props.message?.content) {
    navigator.clipboard.writeText(props.message.content)
    ElMessage.success('内容已复制到剪贴板')
    emit('action', { type: 'copy', content: props.message.content })
  }
}

const speakContent = () => {
  if (props.message?.content) {
    const utterance = new SpeechSynthesisUtterance(props.message.content)
    utterance.lang = 'zh-CN'
    speechSynthesis.speak(utterance)
    emit('action', { type: 'speak', content: props.message.content })
  }
}

const expandContent = () => {
  emit('action', { type: 'expand', message: props.message })
}
</script>

<style scoped lang="scss">
.default-renderer {
  .content-wrapper {
    .message-content {
      line-height: 1.6;
      color: #333;
      word-wrap: break-word;
      
      :deep(strong) {
        font-weight: 600;
        color: #2c3e50;
      }
      
      :deep(em) {
        font-style: italic;
        color: #666;
      }
      
      :deep(code) {
        background: #f5f5f5;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
        font-size: 0.9em;
        color: #e74c3c;
      }
    }
    
    .message-actions {
      margin-top: 1rem;
      text-align: right;
    }
  }
}
</style> 
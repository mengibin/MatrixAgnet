<template>
  <div class="input-renderer">
    <div class="input-header">
      <h4>{{ inputConfig.message || '请填写以下信息' }}</h4>
    </div>
    
    <div class="input-form">
      <el-form 
        ref="formRef" 
        :model="formData" 
        :rules="formRules" 
        label-width="120px"
        @submit.prevent="submitForm"
      >
        <el-form-item 
          v-for="field in inputConfig.input_fields || []"
          :key="field.field_name"
          :label="field.field_label"
          :prop="field.field_name"
        >
          <!-- 文本输入 -->
          <el-input 
            v-if="field.field_type === 'text'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            clearable
          />
          
          <!-- 数字输入 -->
          <el-input-number 
            v-else-if="field.field_type === 'number'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            style="width: 100%"
          />
          
          <!-- 邮箱输入 -->
          <el-input 
            v-else-if="field.field_type === 'email'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            type="email"
            clearable
          />
          
          <!-- 电话输入 -->
          <el-input 
            v-else-if="field.field_type === 'phone'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            clearable
          />
          
          <!-- 多行文本 -->
          <el-input 
            v-else-if="field.field_type === 'textarea'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            type="textarea"
            :rows="3"
          />
          
          <!-- 选择器 -->
          <el-select 
            v-else-if="field.field_type === 'select'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder || '请选择'"
            style="width: 100%"
            clearable
          >
            <el-option 
              v-for="option in field.options || []"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          
          <!-- 单选框 -->
          <el-radio-group 
            v-else-if="field.field_type === 'radio'"
            v-model="formData[field.field_name]"
          >
            <el-radio 
              v-for="option in field.options || []"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </el-radio>
          </el-radio-group>
          
          <!-- 多选框 -->
          <el-checkbox-group 
            v-else-if="field.field_type === 'checkbox'"
            v-model="formData[field.field_name]"
          >
            <el-checkbox 
              v-for="option in field.options || []"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
          
          <!-- 开关 -->
          <el-switch 
            v-else-if="field.field_type === 'switch'"
            v-model="formData[field.field_name]"
          />
          
          <!-- 日期选择 -->
          <el-date-picker 
            v-else-if="field.field_type === 'date'"
            v-model="formData[field.field_name]"
            type="date"
            :placeholder="field.placeholder || '选择日期'"
            style="width: 100%"
          />
          
          <!-- 时间选择 -->
          <el-time-picker 
            v-else-if="field.field_type === 'time'"
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder || '选择时间'"
            style="width: 100%"
          />
          
          <!-- 日期时间选择 -->
          <el-date-picker 
            v-else-if="field.field_type === 'datetime'"
            v-model="formData[field.field_name]"
            type="datetime"
            :placeholder="field.placeholder || '选择日期时间'"
            style="width: 100%"
          />
          
          <!-- 默认文本输入 -->
          <el-input 
            v-else
            v-model="formData[field.field_name]"
            :placeholder="field.placeholder"
            clearable
          />
        </el-form-item>
        
        <!-- 提交按钮 -->
        <el-form-item>
          <div class="form-actions">
            <el-button 
              type="primary" 
              @click="submitForm"
              :loading="submitting"
              :icon="Position"
            >
              {{ submitButtonText }}
            </el-button>
            <el-button @click="resetForm" :icon="Refresh">重置</el-button>
          </div>
        </el-form-item>
      </el-form>
    </div>
    
    <!-- 调试信息 -->
    <div v-if="debugMode" class="debug-info">
      <el-collapse>
        <el-collapse-item title="调试信息" name="debug">
          <div class="debug-content">
            <h5>表单配置:</h5>
            <pre>{{ JSON.stringify(inputConfig, null, 2) }}</pre>
            <h5>表单数据:</h5>
            <pre>{{ JSON.stringify(formData, null, 2) }}</pre>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Position, Refresh } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  data: {
    type: Object,
    default: () => ({})
  },
  message: {
    type: Object,
    default: () => ({})
  }
})

// Emits
const emit = defineEmits(['action'])

// 数据
const formRef = ref(null)
const formData = ref({})
const submitting = ref(false)
const debugMode = ref(false)

// 计算属性
const inputConfig = computed(() => {
  // 尝试从不同来源解析输入配置
  if (props.data && typeof props.data === 'object') {
    // 直接就是final_answer数据
    if (props.data.status === 'input_required') {
      return props.data
    }
    // 嵌套在config中
    if (props.data.config && props.data.config.status === 'input_required') {
      return props.data.config
    }
    // 从finalAnswer字段获取
    if (props.data.finalAnswer && props.data.finalAnswer.status === 'input_required') {
      return props.data.finalAnswer
    }
  }
  
  // 尝试从消息内容中解析JSON
  if (props.message && props.message.content) {
    try {
      const content = props.message.content
      
      // 1. 首先查找JSON代码块
      const jsonCodeBlock = content.match(/```json\s*([\s\S]*?)\s*```/) || 
                           content.match(/```\s*([\s\S]*?)\s*```/)
      
      if (jsonCodeBlock) {
        try {
          const parsed = JSON.parse(jsonCodeBlock[1])
          if (parsed.status === 'input_required') {
            return parsed
          }
        } catch (e) {
          console.warn('代码块JSON解析失败:', e)
        }
      }
      
      // 2. 尝试直接解析整个内容
      try {
        const parsed = JSON.parse(content)
        if (parsed.status === 'input_required') {
          return parsed
        }
      } catch (e) {
        // 整个内容不是JSON，继续尝试提取JSON片段
      }
      
      // 3. 智能提取文本中的JSON对象
      const extractedJson = extractJsonFromText(content)
      if (extractedJson && extractedJson.status === 'input_required') {
        return extractedJson
      }
      
    } catch (e) {
      console.warn('Failed to parse input config:', e)
    }
  }
  
  return {
    status: 'input_required',
    message: '请填写以下信息',
    input_fields: [],
    submit_action: {
      type: 'callback',
      endpoint: '/submit_user_data',
      method: 'POST'
    }
  }
})

const formRules = computed(() => {
  const rules = {}
  
  inputConfig.value.input_fields?.forEach(field => {
    if (field.required) {
      rules[field.field_name] = [
        { 
          required: true, 
          message: `请输入${field.field_label}`, 
          trigger: ['blur', 'change'] 
        }
      ]
      
      // 特殊类型的验证规则
      if (field.field_type === 'email') {
        rules[field.field_name].push({
          type: 'email',
          message: '请输入有效的邮箱地址',
          trigger: ['blur', 'change']
        })
      }
      
      if (field.field_type === 'phone') {
        rules[field.field_name].push({
          pattern: /^1[3-9]\d{9}$/,
          message: '请输入有效的手机号码',
          trigger: ['blur', 'change']
        })
      }
    }
  })
  
  return rules
})

const submitButtonText = computed(() => {
  return inputConfig.value.submit_action?.button_text || '提交'
})

// 方法
const initFormData = () => {
  const data = {}
  
  inputConfig.value.input_fields?.forEach(field => {
    // 设置默认值
    if (field.field_type === 'checkbox') {
      data[field.field_name] = field.default_value || []
    } else if (field.field_type === 'switch') {
      data[field.field_name] = field.default_value || false
    } else {
      data[field.field_name] = field.default_value || ''
    }
  })
  
  formData.value = data
}

const submitForm = async () => {
  try {
    // 验证表单
    await formRef.value.validate()
    
    submitting.value = true
    
    // 构建提交数据
    const submitData = {
      action: 'input_submit',
      form_data: { ...formData.value },
      submit_action: inputConfig.value.submit_action,
      timestamp: new Date().toISOString()
    }
    
    console.log('📤 提交表单数据:', submitData)
    
    // 发送给父组件处理
    emit('action', {
      type: 'submit_form',
      data: submitData
    })
    
    ElMessage.success('表单提交成功')
    
  } catch (error) {
    console.error('表单验证失败:', error)
    ElMessage.error('请检查表单填写是否完整')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  formRef.value?.resetFields()
  initFormData()
  ElMessage.info('表单已重置')
}

// 工具函数：从文本中智能提取JSON对象
const extractJsonFromText = (text) => {
  try {
    // 查找所有可能的JSON对象开始位置
    const jsonStartPositions = []
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        jsonStartPositions.push(i)
      }
    }
    
    // 从每个可能的开始位置尝试提取JSON
    for (const startPos of jsonStartPositions) {
      let braceCount = 0
      let inString = false
      let escaped = false
      
      for (let i = startPos; i < text.length; i++) {
        const char = text[i]
        
        if (escaped) {
          escaped = false
          continue
        }
        
        if (char === '\\' && inString) {
          escaped = true
          continue
        }
        
        if (char === '"' && !escaped) {
          inString = !inString
          continue
        }
        
        if (!inString) {
          if (char === '{') {
            braceCount++
          } else if (char === '}') {
            braceCount--
            
            // 找到匹配的结束大括号
            if (braceCount === 0) {
              const jsonStr = text.substring(startPos, i + 1)
              
              try {
                const parsed = JSON.parse(jsonStr)
                // 检查是否是输入请求JSON
                if (parsed && typeof parsed === 'object' && parsed.status === 'input_required') {
                  console.log('🎯 从文本中提取到输入请求JSON:', parsed)
                  return parsed
                }
              } catch (e) {
                // 这个JSON片段解析失败，继续尝试下一个
                console.debug('JSON片段解析失败:', jsonStr.substring(0, 50) + '...')
              }
              break
            }
          }
        }
      }
    }
    
    // 如果没有找到完整的JSON对象，尝试查找简单的pattern
    return tryExtractByPattern(text)
    
  } catch (error) {
    console.warn('提取JSON时出错:', error)
    return null
  }
}

// 备用方案：通过正则模式提取
const tryExtractByPattern = (text) => {
  try {
    // 查找包含 "status": "input_required" 的JSON模式
    const patterns = [
      // 匹配包含input_required的JSON对象
      /"status"\s*:\s*"input_required"[^}]*}/g,
      // 匹配更宽泛的JSON对象模式
      /\{\s*"status"\s*:\s*"input_required"[\s\S]*?\}/g,
      // 匹配可能跨行的JSON
      /\{\s*[\s\S]*?"status"\s*:\s*"input_required"[\s\S]*?\}/g
    ]
    
    for (const pattern of patterns) {
      const matches = text.match(pattern)
      if (matches) {
        for (const match of matches) {
          try {
            // 尝试扩展匹配到完整的JSON
            const expandedJson = expandToCompleteJson(text, match)
            const parsed = JSON.parse(expandedJson)
            if (parsed && parsed.status === 'input_required') {
              console.log('🎯 通过模式匹配提取到输入请求JSON:', parsed)
              return parsed
            }
          } catch (e) {
            console.debug('模式匹配JSON解析失败:', match.substring(0, 50) + '...')
          }
        }
      }
    }
    
    return null
  } catch (error) {
    console.warn('模式匹配提取JSON时出错:', error)
    return null
  }
}

// 将部分JSON扩展为完整的JSON
const expandToCompleteJson = (fullText, partialJson) => {
  const startIndex = fullText.indexOf(partialJson)
  if (startIndex === -1) return partialJson
  
  // 向前查找完整的JSON开始
  let jsonStart = startIndex
  while (jsonStart > 0 && fullText[jsonStart] !== '{') {
    jsonStart--
  }
  
  // 向后查找完整的JSON结束
  let jsonEnd = startIndex + partialJson.length - 1
  let braceCount = 0
  let inString = false
  let escaped = false
  
  for (let i = jsonStart; i < fullText.length; i++) {
    const char = fullText[i]
    
    if (escaped) {
      escaped = false
      continue
    }
    
    if (char === '\\' && inString) {
      escaped = true
      continue
    }
    
    if (char === '"' && !escaped) {
      inString = !inString
      continue
    }
    
    if (!inString) {
      if (char === '{') {
        braceCount++
      } else if (char === '}') {
        braceCount--
        if (braceCount === 0) {
          jsonEnd = i
          break
        }
      }
    }
  }
  
  return fullText.substring(jsonStart, jsonEnd + 1)
}

// 监听配置变化
watch(() => inputConfig.value, () => {
  initFormData()
}, { immediate: true })

// 初始化
onMounted(() => {
  initFormData()
  
  // 检查是否启用调试模式
  debugMode.value = localStorage.getItem('input-renderer-debug') === 'true'
  
  console.log('🎯 InputRenderer: 初始化完成', {
    config: inputConfig.value,
    formData: formData.value
  })
})
</script>

<style scoped lang="scss">
.input-renderer {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 1rem 0;
}

.input-header {
  margin-bottom: 1.5rem;
  
  h4 {
    margin: 0;
    color: #1f2937;
    font-weight: 600;
    font-size: 1.1rem;
    line-height: 1.5;
  }
}

.input-form {
  .el-form {
    .el-form-item {
      margin-bottom: 1.5rem;
      
      :deep(.el-form-item__label) {
        color: #374151;
        font-weight: 500;
        line-height: 1.5;
      }
      
      :deep(.el-form-item__content) {
        .el-input,
        .el-select,
        .el-date-editor {
          .el-input__wrapper {
            border-radius: 6px;
            transition: all 0.3s ease;
            
            &:hover {
              border-color: #3b82f6;
            }
            
            &.is-focus {
              border-color: #3b82f6;
              box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
            }
          }
        }
        
        .el-textarea {
          .el-textarea__inner {
            border-radius: 6px;
            transition: all 0.3s ease;
            
            &:hover {
              border-color: #3b82f6;
            }
            
            &:focus {
              border-color: #3b82f6;
              box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
            }
          }
        }
        
        .el-radio-group,
        .el-checkbox-group {
          .el-radio,
          .el-checkbox {
            margin-right: 1rem;
            margin-bottom: 0.5rem;
            
            :deep(.el-radio__label),
            :deep(.el-checkbox__label) {
              color: #374151;
            }
          }
        }
        
        .el-switch {
          :deep(.el-switch__core) {
            border-radius: 12px;
          }
        }
      }
    }
  }
}

.form-actions {
  display: flex;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #f3f4f6;
  
  .el-button {
    border-radius: 6px;
    
    &.el-button--primary {
      background: #3b82f6;
      border-color: #3b82f6;
      
      &:hover {
        background: #2563eb;
        border-color: #2563eb;
      }
    }
  }
}

.debug-info {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #f3f4f6;
  
  .debug-content {
    h5 {
      margin: 1rem 0 0.5rem 0;
      color: #6b7280;
      font-size: 0.9rem;
      font-weight: 500;
    }
    
    pre {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 1rem;
      font-size: 0.8rem;
      color: #4b5563;
      overflow-x: auto;
      max-height: 200px;
      overflow-y: auto;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .input-renderer {
    padding: 1rem;
    margin: 0.5rem 0;
    border-radius: 8px;
  }
  
  .input-form {
    .el-form {
      .el-form-item {
        margin-bottom: 1rem;
        
        :deep(.el-form-item__label) {
          font-size: 0.9rem;
        }
      }
    }
  }
  
  .form-actions {
    flex-direction: column;
    gap: 0.5rem;
    
    .el-button {
      width: 100%;
    }
  }
}
</style> 
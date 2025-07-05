<template>
  <div class="form-renderer">
    <div class="form-header">
      <h5>{{ formTitle }}</h5>
      <div class="form-actions">
        <el-button-group size="small">
          <el-button @click="resetForm" :icon="RefreshLeft">重置</el-button>
          <el-button @click="validateForm" :icon="Check">验证</el-button>
        </el-button-group>
      </div>
    </div>
    
    <div class="form-container">
      <el-form 
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        @submit.prevent="handleSubmit"
      >
        <div 
          v-for="field in formFields" 
          :key="field.name"
          class="form-field"
        >
          <el-form-item 
            :label="field.label"
            :prop="field.name"
            :required="field.required"
          >
            <!-- 文本输入 -->
            <el-input 
              v-if="field.type === 'text' || field.type === 'email' || field.type === 'password'"
              v-model="formData[field.name]"
              :type="field.type"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
              :show-password="field.type === 'password'"
            />
            
            <!-- 多行文本 -->
            <el-input 
              v-else-if="field.type === 'textarea'"
              v-model="formData[field.name]"
              type="textarea"
              :rows="field.rows || 3"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
            />
            
            <!-- 数字输入 -->
            <el-input-number 
              v-else-if="field.type === 'number'"
              v-model="formData[field.name]"
              :min="field.min"
              :max="field.max"
              :step="field.step"
              :disabled="field.disabled"
              style="width: 100%"
            />
            
            <!-- 选择框 -->
            <el-select 
              v-else-if="field.type === 'select'"
              v-model="formData[field.name]"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
              :multiple="field.multiple"
              style="width: 100%"
            >
              <el-option 
                v-for="option in field.options" 
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
            
            <!-- 单选框 -->
            <el-radio-group 
              v-else-if="field.type === 'radio'"
              v-model="formData[field.name]"
              :disabled="field.disabled"
            >
              <el-radio 
                v-for="option in field.options" 
                :key="option.value"
                :label="option.value"
              >
                {{ option.label }}
              </el-radio>
            </el-radio-group>
            
            <!-- 复选框 -->
            <el-checkbox-group 
              v-else-if="field.type === 'checkbox'"
              v-model="formData[field.name]"
              :disabled="field.disabled"
            >
              <el-checkbox 
                v-for="option in field.options" 
                :key="option.value"
                :label="option.value"
              >
                {{ option.label }}
              </el-checkbox>
            </el-checkbox-group>
            
            <!-- 开关 -->
            <el-switch 
              v-else-if="field.type === 'switch'"
              v-model="formData[field.name]"
              :disabled="field.disabled"
            />
            
            <!-- 日期选择 -->
            <el-date-picker 
              v-else-if="field.type === 'date'"
              v-model="formData[field.name]"
              type="date"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
              style="width: 100%"
            />
            
            <!-- 时间选择 -->
            <el-time-picker 
              v-else-if="field.type === 'time'"
              v-model="formData[field.name]"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
              style="width: 100%"
            />
            
            <!-- 文件上传 -->
            <el-upload 
              v-else-if="field.type === 'file'"
              :auto-upload="false"
              :on-change="(file) => handleFileChange(field.name, file)"
              :disabled="field.disabled"
            >
              <el-button>选择文件</el-button>
            </el-upload>
            
            <!-- 默认文本输入 -->
            <el-input 
              v-else
              v-model="formData[field.name]"
              :placeholder="field.placeholder"
              :disabled="field.disabled"
            />
            
            <!-- 字段说明 -->
            <div v-if="field.help" class="field-help">
              {{ field.help }}
            </div>
          </el-form-item>
        </div>
        
        <div class="form-submit">
          <el-button type="primary" @click="handleSubmit" :loading="submitting">
            {{ submitText }}
          </el-button>
          <el-button @click="handleCancel" v-if="showCancel">
            取消
          </el-button>
        </div>
      </el-form>
    </div>
    
    <!-- 表单预览 -->
    <div class="form-preview" v-if="showPreview">
      <h6>表单数据预览</h6>
      <pre>{{ JSON.stringify(formData, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, reactive, watch } from 'vue'
import { RefreshLeft, Check } from '@element-plus/icons-vue'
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

const formRef = ref()
const submitting = ref(false)
const showPreview = ref(false)

const formTitle = computed(() => {
  return props.data?.title || '表单'
})

const formFields = computed(() => {
  if (props.data?.config?.fields) {
    return props.data.config.fields
  }
  
  // 尝试从消息内容中解析表单字段
  if (props.message?.content) {
    return parseFormFields(props.message.content)
  }
  
  return []
})

const submitText = computed(() => {
  return props.data?.submitText || '提交'
})

const showCancel = computed(() => {
  return props.data?.showCancel !== false
})

// 初始化表单数据
const formData = reactive({})
const formRules = reactive({})

// 监听字段变化，初始化表单数据和验证规则
watch(formFields, (fields) => {
  // 清空现有数据
  Object.keys(formData).forEach(key => {
    delete formData[key]
  })
  Object.keys(formRules).forEach(key => {
    delete formRules[key]
  })
  
  // 初始化新数据
  fields.forEach(field => {
    // 设置默认值
    formData[field.name] = field.defaultValue || getDefaultValue(field.type)
    
    // 设置验证规则
    if (field.required || field.rules) {
      formRules[field.name] = []
      
      if (field.required) {
        formRules[field.name].push({
          required: true,
          message: `请输入${field.label}`,
          trigger: getValidationTrigger(field.type)
        })
      }
      
      if (field.rules) {
        formRules[field.name].push(...field.rules)
      }
    }
  })
}, { immediate: true })

const parseFormFields = (content) => {
  const fields = []
  const lines = content.split('\n')
  
  for (const line of lines) {
    const trimmedLine = line.trim()
    
    // 解析字段定义
    const fieldMatch = trimmedLine.match(/^([^:：]+)[:：]\s*(\w+)(\s*\*)?/)
    if (fieldMatch) {
      const [, label, type, required] = fieldMatch
      
      const field = {
        name: label.toLowerCase().replace(/\s+/g, '_'),
        label: label.trim(),
        type: type.toLowerCase(),
        required: !!required,
        placeholder: `请输入${label.trim()}`
      }
      
      // 解析选项（如果是选择类型）
      if (['select', 'radio', 'checkbox'].includes(field.type)) {
        const optionsMatch = line.match(/\[(.*?)\]/)
        if (optionsMatch) {
          field.options = optionsMatch[1].split(',').map(opt => {
            const trimmed = opt.trim()
            return { label: trimmed, value: trimmed }
          })
        }
      }
      
      fields.push(field)
    }
  }
  
  return fields
}

const getDefaultValue = (type) => {
  switch (type) {
    case 'number':
      return 0
    case 'checkbox':
      return []
    case 'switch':
      return false
    case 'date':
    case 'time':
      return null
    default:
      return ''
  }
}

const getValidationTrigger = (type) => {
  switch (type) {
    case 'select':
    case 'radio':
    case 'checkbox':
    case 'switch':
    case 'date':
    case 'time':
      return 'change'
    default:
      return 'blur'
  }
}

const handleFileChange = (fieldName, file) => {
  formData[fieldName] = file
  emit('action', { type: 'file-change', field: fieldName, file })
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    submitting.value = true
    
    // 发送表单数据
    emit('action', { 
      type: 'submit', 
      data: { ...formData },
      fields: formFields.value
    })
    
    ElMessage.success('表单提交成功')
    
  } catch (error) {
    console.error('表单验证失败:', error)
    ElMessage.error('请检查表单数据')
  } finally {
    submitting.value = false
  }
}

const handleCancel = () => {
  emit('action', { type: 'cancel' })
}

const resetForm = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
  
  // 重置为默认值
  formFields.value.forEach(field => {
    formData[field.name] = field.defaultValue || getDefaultValue(field.type)
  })
  
  emit('action', { type: 'reset' })
  ElMessage.success('表单已重置')
}

const validateForm = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    ElMessage.success('表单验证通过')
    emit('action', { type: 'validate', success: true, data: formData })
  } catch (error) {
    ElMessage.error('表单验证失败')
    emit('action', { type: 'validate', success: false, errors: error })
  }
}
</script>

<style scoped lang="scss">
.form-renderer {
  .form-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    
    h5 {
      margin: 0;
      color: #333;
    }
  }
  
  .form-container {
    background: white;
    padding: 1.5rem;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
    
    .form-field {
      margin-bottom: 1rem;
      
      .field-help {
        margin-top: 0.5rem;
        font-size: 0.8rem;
        color: #999;
        line-height: 1.4;
      }
    }
    
    .form-submit {
      margin-top: 2rem;
      text-align: center;
      
      .el-button {
        margin: 0 0.5rem;
      }
    }
    
    :deep(.el-form-item__label) {
      font-weight: 500;
      color: #333;
    }
    
    :deep(.el-form-item__error) {
      font-size: 0.8rem;
    }
  }
  
  .form-preview {
    margin-top: 1rem;
    padding: 1rem;
    background: #f5f7fa;
    border-radius: 8px;
    
    h6 {
      margin: 0 0 1rem 0;
      color: #333;
    }
    
    pre {
      background: white;
      padding: 1rem;
      border-radius: 4px;
      border: 1px solid #e4e7ed;
      font-size: 0.8rem;
      overflow-x: auto;
    }
  }
}
</style> 
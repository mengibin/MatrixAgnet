/**
 * 消息处理器模块
 * 负责处理 Dify API 返回的消息，提取 JSON 数据，处理特殊状态等
 */

/**
 * 消息缓存类
 */
export class MessageCache {
  constructor() {
    this.cache = new Map()
    this.tempContent = new Map() // 临时内容缓存，用于流式消息
  }

  /**
   * 开始缓存流式消息
   */
  startStreaming(messageId) {
    this.tempContent.set(messageId, {
      content: '',
      chunks: [],
      metadata: {},
      startTime: Date.now()
    })
  }

  /**
   * 添加流式内容
   */
  addChunk(messageId, chunk) {
    const temp = this.tempContent.get(messageId)
    if (temp) {
      temp.content += chunk
      temp.chunks.push({
        content: chunk,
        timestamp: Date.now()
      })
    }
  }

  /**
   * 完成流式消息
   */
  finishStreaming(messageId) {
    const temp = this.tempContent.get(messageId)
    if (temp) {
      this.cache.set(messageId, {
        ...temp,
        endTime: Date.now(),
        completed: true
      })
      this.tempContent.delete(messageId)
      return this.cache.get(messageId)
    }
    return null
  }

  /**
   * 获取缓存的消息
   */
  getMessage(messageId) {
    return this.cache.get(messageId) || this.tempContent.get(messageId)
  }

  /**
   * 清除缓存
   */
  clear() {
    this.cache.clear()
    this.tempContent.clear()
  }
}

/**
 * JSON 提取器
 */
export class JsonExtractor {
  /**
   * 从文本中提取所有 JSON 块
   * @returns {Array} [{type: 'json', content: {...}}, {type: 'text', content: '...'}, ...]
   */
  static extractJsonBlocks(text) {
    if (!text) return [{ type: 'text', content: '' }]
    
    const blocks = []
    let lastIndex = 0

    // 先检查是否包含 JSON 代码块
    const hasJsonCodeBlock = /```(?:json)?\s*\{[\s\S]*?\}\s*```/i.test(text)
    
    if (hasJsonCodeBlock) {
      console.log('🔍 检测到 JSON 代码块，将从显示内容中移除')
    }

    // 查找所有 JSON 代码块
    const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)```/g
    let match

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // 添加代码块之前的文本
      if (match.index > lastIndex) {
        const textContent = text.substring(lastIndex, match.index).trim()
        if (textContent) {
          blocks.push({
            type: 'text',
            content: textContent
          })
        }
      }

      // 尝试解析 JSON
      try {
        const jsonContent = JSON.parse(match[1].trim())
        blocks.push({
          type: 'json',
          content: jsonContent,
          raw: match[0],
          isCodeBlock: true  // 标记这是代码块中的 JSON
        })
        console.log('✅ 成功解析 JSON 代码块:', {
          preview: JSON.stringify(jsonContent).substring(0, 50) + '...'
        })
      } catch (e) {
        // 如果不是有效的 JSON，检查是否看起来像 JSON
        const content = match[1].trim()
        if (content.startsWith('{') || content.startsWith('[')) {
          // 看起来像 JSON 但解析失败，仍然作为 JSON 块处理（不显示）
          blocks.push({
            type: 'json',
            content: null,
            raw: match[0],
            isCodeBlock: true,
            parseError: true
          })
          console.warn('⚠️ JSON 代码块解析失败，但仍将其隐藏')
        } else {
          // 不是 JSON，作为普通代码块文本处理
          blocks.push({
            type: 'text',
            content: match[0]
          })
        }
      }

      lastIndex = match.index + match[0].length
    }

    // 添加剩余的文本
    if (lastIndex < text.length) {
      const remainingText = text.substring(lastIndex)
      if (remainingText.trim()) {
        // 检查剩余文本中是否包含内联 JSON
        const processedRemaining = this.processTextWithInlineJson(remainingText)
        blocks.push(...processedRemaining)
      }
    }

    // 如果没有找到任何内容，尝试处理整个文本的内联 JSON
    if (blocks.length === 0) {
      const processed = this.processTextWithInlineJson(text)
      return processed.length > 0 ? processed : [{ type: 'text', content: text }]
    }

    return blocks
  }
  
  /**
   * 处理包含内联 JSON 的文本
   */
  static processTextWithInlineJson(text) {
    const blocks = []
    
    // 尝试找到内联 JSON
    const jsonInfo = this.findJsonPositionInText(text)
    
    if (jsonInfo) {
      // 添加 JSON 之前的文本
      if (jsonInfo.start > 0) {
        const beforeText = text.substring(0, jsonInfo.start).trim()
        if (beforeText) {
          blocks.push({ type: 'text', content: beforeText })
        }
      }
      
      // 添加 JSON
      blocks.push({ 
        type: 'json', 
        content: jsonInfo.parsed, 
        raw: jsonInfo.jsonStr,
        isInline: true  // 标记为内联 JSON
      })
      
      // 添加 JSON 之后的文本
      if (jsonInfo.end < text.length) {
        const afterText = text.substring(jsonInfo.end).trim()
        if (afterText) {
          // 递归处理后续文本，可能还有更多 JSON
          const afterBlocks = this.processTextWithInlineJson(afterText)
          blocks.push(...afterBlocks)
        }
      }
      
      return blocks
    }
    
    // 没有找到 JSON，返回纯文本
    if (text.trim()) {
      return [{ type: 'text', content: text.trim() }]
    }
    
    return []
  }
  
  /**
   * 尝试解析 JSON
   */
  static tryParseJson(text) {
    try {
      const parsed = JSON.parse(text)
      return parsed
    } catch (e) {
      return null
    }
  }

  /**
   * 提取内联 JSON（不在代码块中的）
   */
  static extractInlineJson(text) {
    try {
      // 尝试直接解析整个文本
      return JSON.parse(text)
    } catch (e) {
      // 使用更智能的方法查找 JSON
      return this.findJsonInText(text)
    }
  }
  
  /**
   * 在文本中查找有效的 JSON 对象
   */
  static findJsonInText(text) {
    const result = this.findJsonPositionInText(text)
    return result ? result.parsed : null
  }
  
  /**
   * 查找 JSON 在文本中的位置
   */
  static findJsonPositionInText(text) {
    // 查找所有可能的 JSON 开始位置
    const possibleStarts = []
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        possibleStarts.push(i)
      }
    }
    
    // 从每个可能的开始位置尝试解析
    for (const start of possibleStarts) {
      let braceCount = 0
      let inString = false
      let escapeNext = false
      
      for (let i = start; i < text.length; i++) {
        const char = text[i]
        
        if (escapeNext) {
          escapeNext = false
          continue
        }
        
        if (char === '\\' && inString) {
          escapeNext = true
          continue
        }
        
        if (char === '"' && !escapeNext) {
          inString = !inString
        }
        
        if (!inString) {
          if (char === '{') {
            braceCount++
          } else if (char === '}') {
            braceCount--
            
            // 找到完整的 JSON 对象
            if (braceCount === 0) {
              const jsonStr = text.substring(start, i + 1)
              try {
                const parsed = JSON.parse(jsonStr)
                console.log('🎯 成功提取内联 JSON:', {
                  position: `${start}-${i + 1}`,
                  preview: jsonStr.substring(0, 50) + '...'
                })
                return {
                  start: start,
                  end: i + 1,
                  jsonStr: jsonStr,
                  parsed: parsed
                }
              } catch (e) {
                // 这个不是有效的 JSON，继续尝试
                console.debug('JSON 解析失败，继续尝试下一个位置')
              }
              break
            }
          }
        }
      }
    }
    
    return null
  }

  /**
   * 检查是否包含 final_answer
   */
  static extractFinalAnswer(jsonContent) {
    if (jsonContent && typeof jsonContent === 'object') {
      if (jsonContent.final_answer) {
        return jsonContent.final_answer
      }
      // 兼容旧格式
      if (jsonContent.status === 'input_required' || jsonContent.status === 'Done') {
        return jsonContent
      }
    }
    return null
  }
}

/**
 * 消息处理器
 */
export class MessageProcessor {
  constructor() {
    this.cache = new MessageCache()
    this.debugMode = false
  }

  /**
   * 设置调试模式
   */
  setDebugMode(enabled) {
    this.debugMode = enabled
  }

  /**
   * 处理流式消息块
   */
  processStreamChunk(messageId, chunk) {
    // 初始化缓存
    if (!this.cache.getMessage(messageId)) {
      this.cache.startStreaming(messageId)
    }

    // 添加内容到缓存
    this.cache.addChunk(messageId, chunk)

    if (this.debugMode) {
      console.log('📝 处理流式块:', { messageId, chunk })
    }
  }

  /**
   * 完成消息处理
   */
  async finishMessage(messageId) {
    console.log('🔄 开始处理消息:', messageId)
    
    const cachedMessage = this.cache.finishStreaming(messageId)
    if (!cachedMessage) {
      console.warn('未找到缓存的消息:', messageId)
      return null
    }

    console.log('📦 缓存的消息内容:', {
      length: cachedMessage.content.length,
      preview: cachedMessage.content.substring(0, 100) + '...'
    })

    // 提取 JSON 块
    const blocks = JsonExtractor.extractJsonBlocks(cachedMessage.content)
    console.log('📋 提取的块:', blocks.map(b => ({ 
      type: b.type, 
      contentLength: b.content ? JSON.stringify(b.content).length : 0,
      isCodeBlock: b.isCodeBlock || false,
      isInline: b.isInline || false
    })))
    
    // 分离文本和 JSON 数据
    const textParts = []
    const jsonData = []
    let finalAnswer = null
    let hasJsonCodeBlock = false

    for (const block of blocks) {
      if (block.type === 'text') {
        textParts.push(block.content)
      } else if (block.type === 'json') {
        // 记录 JSON 数据（即使解析失败）
        if (block.content) {
          jsonData.push(block.content)
        }
        
        // 如果是代码块中的 JSON，标记一下
        if (block.isCodeBlock) {
          hasJsonCodeBlock = true
          console.log('📦 JSON 代码块将被隐藏，不在聊天框中显示')
        } else if (block.isInline) {
          console.log('🔍 检测到内联 JSON，将提取并处理')
        }
        
        // 检查是否包含 final_answer
        if (block.content) {
          const answer = JsonExtractor.extractFinalAnswer(block.content)
          if (answer) {
            finalAnswer = answer
            console.log('✅ 找到 final_answer:', answer)
          }
        }
      }
    }
    
    if (hasJsonCodeBlock) {
      console.log('💬 显示内容已移除 JSON 代码块')
    }

    // 构建处理后的消息
    const processedMessage = {
      id: messageId,
      originalContent: cachedMessage.content,
      displayContent: textParts.join('\n').trim() || cachedMessage.content, // 如果没有文本部分，使用原始内容
      jsonData: jsonData,
      finalAnswer: finalAnswer,
      hasJson: jsonData.length > 0,
      metadata: cachedMessage.metadata,
      processingTime: cachedMessage.endTime - cachedMessage.startTime
    }

    if (this.debugMode) {
      console.log('✅ 消息处理完成:', processedMessage)
    }

    return processedMessage
  }

  /**
   * 生成显示消息
   */
  generateDisplayMessage(processedMessage) {
    const messages = []

    // 1. 主消息（去除 JSON 后的文本）
    if (processedMessage.displayContent) {
      messages.push({
        type: 'assistant',
        content: processedMessage.displayContent,
        isProcessed: true
      })
    }

    // 2. 根据 final_answer 添加特殊消息
    if (processedMessage.finalAnswer) {
      const answer = processedMessage.finalAnswer

      if (answer.status === 'input_required') {
        messages.push({
          type: 'system',
          content: answer.message || '请输入相关数据',
          status: 'input_required',
          needsInput: true,
          inputFields: answer.input_fields || []
        })
      } else if (answer.status === 'Done') {
        messages.push({
          type: 'system',
          content: answer.message || '操作已成功完成',
          status: 'done',
          isDone: true
        })
      }
    }

    return messages
  }

  /**
   * 获取用于动态渲染的数据
   */
  getRenderData(processedMessage) {
    if (!processedMessage.hasJson) {
      return null
    }

    // 如果有 final_answer，优先使用
    if (processedMessage.finalAnswer) {
      // 对于 Done 状态，也创建渲染卡片
      if (processedMessage.finalAnswer.status === 'Done') {
        return {
          type: 'done',  // 特殊类型用于 Done 状态
          data: {
            status: 'Done',
            message: processedMessage.finalAnswer.message,
            // 保留原始数据中的其他字段
            ...processedMessage.finalAnswer
          },
          source: 'final_answer'
        }
      }
      // 其他状态（如 input_required）
      return {
        type: this.detectRenderType(processedMessage.finalAnswer),
        data: processedMessage.finalAnswer,
        source: 'final_answer'
      }
    }

    // 否则使用第一个 JSON 数据
    if (processedMessage.jsonData.length > 0) {
      const data = processedMessage.jsonData[0]
      return {
        type: this.detectRenderType(data),
        data: data,
        source: 'json_block'
      }
    }

    return null
  }

  /**
   * 检测渲染类型
   */
  detectRenderType(data) {
    if (data.status === 'input_required') {
      return 'input'
    }
    if (data.status === 'Done') {
      return 'done'
    }
    if (data.type) {
      return data.type
    }
    if (data.chart || data.data) {
      return 'chart'
    }
    if (Array.isArray(data) || (data.columns && data.rows)) {
      return 'table'
    }
    return 'default'
  }

  /**
   * 清理缓存
   */
  clearCache() {
    this.cache.clear()
  }
}

// 导出单例实例
export const messageProcessor = new MessageProcessor()
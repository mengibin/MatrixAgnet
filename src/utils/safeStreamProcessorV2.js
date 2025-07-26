/**
 * 安全流式处理器 - V2版本
 * 使用更简单的策略来处理JSON隐藏
 */

export class SafeStreamProcessor {
  constructor() {
    this.debugMode = false
    this.reset()
  }

  reset() {
    this.safeContent = ''         // 已确认安全的内容
    this.buffer = ''              // 缓冲区
    this.inCodeBlock = false      // 是否在代码块中
    this.codeBlockBuffer = ''     // 代码块缓冲区
    this.jsonDepth = 0            // JSON深度
    this.jsonBuffer = ''          // JSON缓冲区
    this.inJsonString = false     // 是否在JSON字符串中
    this.escapeNext = false       // 下一个字符是否转义
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return

    this.buffer += chunk
    
    let i = 0
    while (i < this.buffer.length) {
      const char = this.buffer[i]
      
      // 处理代码块
      if (!this.jsonDepth) {
        // 检查代码块开始
        if (i + 2 < this.buffer.length && 
            this.buffer.substring(i, i + 3) === '```') {
          if (this.inCodeBlock) {
            // 代码块结束
            this.codeBlockBuffer += '```'
            if (this.isJsonCodeBlock(this.codeBlockBuffer)) {
              if (this.debugMode) console.log('🚫 隐藏JSON代码块')
            } else {
              this.safeContent += this.codeBlockBuffer
            }
            this.inCodeBlock = false
            this.codeBlockBuffer = ''
            i += 3
            continue
          } else {
            // 代码块开始
            this.inCodeBlock = true
            this.codeBlockBuffer = '```'
            i += 3
            continue
          }
        }
        
        if (this.inCodeBlock) {
          this.codeBlockBuffer += char
          i++
          continue
        }
      }
      
      // 处理JSON
      if (this.jsonDepth > 0) {
        this.jsonBuffer += char
        
        // 处理字符串状态
        if (this.escapeNext) {
          this.escapeNext = false
        } else if (char === '\\') {
          this.escapeNext = true
        } else if (char === '"' && !this.escapeNext) {
          this.inJsonString = !this.inJsonString
        } else if (!this.inJsonString) {
          if (char === '{' || char === '[') {
            this.jsonDepth++
          } else if (char === '}' || char === ']') {
            this.jsonDepth--
            if (this.jsonDepth === 0) {
              // JSON结束，检查是否需要隐藏
              if (this.jsonBuffer.includes('"final_answer"') || 
                  this.jsonBuffer.includes('"status"')) {
                if (this.debugMode) {
                  console.log('🚫 隐藏JSON:', this.jsonBuffer.substring(0, 50) + '...')
                }
              } else {
                this.safeContent += this.jsonBuffer
              }
              this.jsonBuffer = ''
              this.inJsonString = false
              this.escapeNext = false
            }
          }
        }
        i++
        continue
      }
      
      // 检查JSON开始
      if ((char === '{' || char === '[') && !this.inCodeBlock) {
        // 检查前一个字符是否合适
        const prevChar = i > 0 ? this.buffer[i - 1] : 
                        (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!prevChar || /[\s:,\[]/.test(prevChar)) {
          // 检查是否有足够的数据来判断
          const remaining = this.buffer.substring(i)
          
          // 如果数据太少，等待更多数据
          if (remaining.length < 15 && !remaining.includes('}') && !remaining.includes(']')) {
            // 输出之前的内容
            if (i > 0) {
              this.safeContent += this.buffer.substring(0, i)
              this.buffer = this.buffer.substring(i)
              i = 0
            }
            break // 等待更多数据
          }
          
          // 检查是否像JSON
          const preview = remaining.substring(0, 30)
          if (preview.match(/^[\{\[]\s*"[^"]+"\s*:/) || // 对象: {"key":
              preview.match(/^[\{\[]\s*\d/) ||          // 数组: [1
              preview.match(/^[\{\[]\s*"/) ||           // 数组: ["
              preview.match(/^[\{\[]\s*[\{\[]/) ||      // 嵌套: {{, [{
              preview.match(/^[\{\[]\s*\]/) ||          // 空数组: []
              preview.match(/^[\{\[]\s*\}/)) {          // 空对象: {}
            
            // 开始JSON跟踪
            this.jsonDepth = 1
            this.jsonBuffer = char
            this.inJsonString = false
            this.escapeNext = false
            
            if (this.debugMode) {
              console.log('🔍 开始跟踪JSON')
            }
            i++
            continue
          }
        }
      }
      
      // 普通字符，直接输出
      this.safeContent += char
      i++
    }
    
    // 更新缓冲区
    this.buffer = this.buffer.substring(i)
    
    return {
      safeContent: this.safeContent,
      isPending: this.buffer.length > 0 || this.jsonDepth > 0 || this.inCodeBlock,
      pendingLength: this.buffer.length
    }
  }

  isJsonCodeBlock(content) {
    const match = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/s)
    if (!match) return false
    
    const inner = match[1].trim()
    return inner.startsWith('{') || inner.startsWith('[')
  }

  getFinalContent() {
    // 处理剩余内容
    if (this.inCodeBlock && this.codeBlockBuffer) {
      // 未完成的代码块
      if (this.codeBlockBuffer.includes('"final_answer"') || 
          this.codeBlockBuffer.includes('"status"')) {
        if (this.debugMode) {
          console.log('🚫 最终处理：隐藏未完成的代码块')
        }
      } else {
        this.safeContent += this.codeBlockBuffer + this.buffer
      }
    } else if (this.jsonDepth > 0) {
      // 未完成的JSON
      const fullJson = this.jsonBuffer + this.buffer
      if (fullJson.includes('"final_answer"') || fullJson.includes('"status"')) {
        if (this.debugMode) {
          console.log('🚫 最终处理：隐藏未完成的JSON')
        }
      } else {
        this.safeContent += fullJson
      }
    } else {
      // 检查缓冲区中的潜在JSON
      if (this.buffer.includes('"final_answer"') || this.buffer.includes('"status"')) {
        // 尝试提取非JSON部分
        const match = this.buffer.match(/^(.*?)(\s*[\{\[].*)/s)
        if (match) {
          this.safeContent += match[1]
          if (this.debugMode) {
            console.log('🚫 最终处理：隐藏缓冲区中的JSON')
          }
        }
      } else {
        this.safeContent += this.buffer
      }
    }
    
    return this.safeContent
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
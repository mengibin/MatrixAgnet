/**
 * 安全流式处理器 - V3版本
 * 修复JSON边界检测问题
 */

export class SafeStreamProcessor {
  constructor() {
    this.debugMode = false
    this.reset()
  }

  reset() {
    this.output = ''              // 输出内容
    this.buffer = ''              // 工作缓冲区
    this.state = 'normal'         // normal, inJson, inCodeBlock
    this.jsonBuffer = ''          // JSON缓冲区
    this.jsonDepth = 0            // JSON深度
    this.inString = false         // 是否在字符串中
    this.escaped = false          // 是否转义
    this.codeBlockBuffer = ''     // 代码块缓冲区
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  log(msg) {
    if (this.debugMode) {
      console.log(msg)
    }
  }

  processChunk(chunk) {
    if (chunk == null) return { safeContent: this.output, isPending: true, pendingLength: 0 }
    
    this.buffer += chunk
    this.processBuffer()
    
    return {
      safeContent: this.output,
      isPending: this.buffer.length > 0 || this.state !== 'normal',
      pendingLength: this.buffer.length
    }
  }

  processBuffer() {
    while (this.buffer.length > 0) {
      if (this.state === 'normal') {
        // 查找可能的JSON或代码块开始
        let minPos = this.buffer.length
        let foundType = null
        
        // 查找代码块
        const codeBlockPos = this.buffer.indexOf('```')
        if (codeBlockPos !== -1 && codeBlockPos < minPos) {
          minPos = codeBlockPos
          foundType = 'codeblock'
        }
        
        // 查找可能的JSON开始
        for (let i = 0; i < this.buffer.length && i < minPos; i++) {
          const char = this.buffer[i]
          if (char === '{' || char === '[') {
            // 检查前一个字符
            const prevChar = i > 0 ? this.buffer[i-1] : 
                           (this.output.length > 0 ? this.output.slice(-1) : '')
            
            if (!prevChar || /[\s:,\[\(]/.test(prevChar)) {
              // 可能是JSON开始
              minPos = i
              foundType = 'json'
              break
            }
          }
        }
        
        if (foundType === null) {
          // 没有找到特殊内容，全部输出
          this.output += this.buffer
          this.buffer = ''
          break
        }
        
        // 输出普通内容
        if (minPos > 0) {
          this.output += this.buffer.substring(0, minPos)
          this.buffer = this.buffer.substring(minPos)
        }
        
        if (foundType === 'codeblock') {
          this.state = 'inCodeBlock'
          this.codeBlockBuffer = '```'
          this.buffer = this.buffer.substring(3)
          continue
        }
        
        if (foundType === 'json') {
          // 检查是否有足够的数据来判断是否真的是JSON
          const remaining = this.buffer
          
          // 如果数据太少，等待
          if (remaining.length < 20 && !remaining.includes('}') && !remaining.includes(']')) {
            break
          }
          
          // 检查是否像JSON
          const preview = remaining.substring(0, 50)
          if (this.looksLikeJson(preview)) {
            this.state = 'inJson'
            this.jsonBuffer = ''
            this.jsonDepth = 0
            this.inString = false
            this.escaped = false
            this.log('🔍 检测到JSON开始')
            continue
          } else {
            // 不是JSON，输出这个字符
            this.output += this.buffer[0]
            this.buffer = this.buffer.substring(1)
          }
        }
      }
      else if (this.state === 'inJson') {
        // 处理JSON字符
        const char = this.buffer[0]
        this.jsonBuffer += char
        this.buffer = this.buffer.substring(1)
        
        // 更新状态
        if (this.escaped) {
          this.escaped = false
        } else if (char === '\\') {
          this.escaped = true
        } else if (char === '"' && !this.escaped) {
          this.inString = !this.inString
        } else if (!this.inString && !this.escaped) {
          if (char === '{' || char === '[') {
            this.jsonDepth++
          } else if (char === '}' || char === ']') {
            this.jsonDepth--
            
            if (this.jsonDepth === 0) {
              // JSON结束
              if (this.shouldHideJson(this.jsonBuffer)) {
                this.log(`🚫 隐藏JSON: ${this.jsonBuffer.substring(0, 50)}...`)
              } else {
                this.output += this.jsonBuffer
              }
              
              this.state = 'normal'
              this.jsonBuffer = ''
              continue
            }
          }
        }
      }
      else if (this.state === 'inCodeBlock') {
        // 查找代码块结束
        const endPos = this.buffer.indexOf('```')
        if (endPos !== -1) {
          this.codeBlockBuffer += this.buffer.substring(0, endPos + 3)
          this.buffer = this.buffer.substring(endPos + 3)
          
          // 检查是否需要隐藏
          if (this.isJsonCodeBlock(this.codeBlockBuffer)) {
            this.log('🚫 隐藏JSON代码块')
          } else {
            this.output += this.codeBlockBuffer
          }
          
          this.state = 'normal'
          this.codeBlockBuffer = ''
        } else {
          // 没有找到结束，累积所有内容
          this.codeBlockBuffer += this.buffer
          this.buffer = ''
          break
        }
      }
    }
  }

  looksLikeJson(str) {
    // 检查是否像JSON
    return str.match(/^[\{\[]\s*"[^"]*"\s*:/) ||      // 对象: {"key":
           str.match(/^[\{\[]\s*\d/) ||               // 数组: [1
           str.match(/^[\{\[]\s*"/) ||                // 数组: ["
           str.match(/^[\{\[]\s*[\{\[]/) ||           // 嵌套
           str.match(/^[\{\[]\s*\]/) ||               // 空数组
           str.match(/^[\{\[]\s*\}/)                   // 空对象
  }

  shouldHideJson(json) {
    return json.includes('"final_answer"') || json.includes('"status"')
  }

  isJsonCodeBlock(content) {
    const match = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/s)
    if (!match) return false
    
    const inner = match[1].trim()
    if (!inner) return false
    
    try {
      const parsed = JSON.parse(inner)
      return this.shouldHideJson(inner)
    } catch {
      return inner.includes('"final_answer"') || inner.includes('"status"')
    }
  }

  getFinalContent() {
    // 处理剩余内容
    if (this.state === 'inCodeBlock') {
      if (!this.shouldHideJson(this.codeBlockBuffer)) {
        this.output += this.codeBlockBuffer
      }
    } else if (this.state === 'inJson') {
      if (!this.shouldHideJson(this.jsonBuffer)) {
        this.output += this.jsonBuffer
      } else {
        this.log('🚫 最终处理：隐藏未完成的JSON')
      }
    } else {
      // 检查buffer中是否有需要隐藏的内容
      if (this.buffer && this.shouldHideJson(this.buffer)) {
        // 提取JSON之前的部分
        const match = this.buffer.match(/^(.*?)(\s*[\{\[].*)/s)
        if (match) {
          this.output += match[1]
          this.log('🚫 最终处理：隐藏缓冲区中的JSON')
        }
      } else {
        this.output += this.buffer
      }
    }
    
    return this.output
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
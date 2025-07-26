/**
 * 安全流式处理器 - 改进版
 * 修复JSON检测在块边界的问题
 */

export class SafeStreamProcessor {
  constructor() {
    this.debugMode = false
    this.reset()
  }

  reset() {
    this.safeContent = ''         // 已确认安全的内容
    this.workingBuffer = ''       // 工作缓冲区
    this.inCodeBlock = false      // 是否在代码块中
    this.codeBlockBuffer = ''     // 代码块缓冲区
    this.jsonTracker = null       // JSON跟踪器
    this.potentialJsonStart = -1  // 潜在JSON开始位置
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return

    this.workingBuffer += chunk
    this.processWorkingBuffer()
    
    // 检查缓冲区大小，防止内存溢出
    if (this.workingBuffer.length > 10 * 1024 * 1024) { // 10MB 限制
      throw new Error('Working buffer overflow')
    }

    return {
      safeContent: this.safeContent,
      isPending: this.workingBuffer.length > 0 || this.jsonTracker !== null || this.inCodeBlock,
      pendingLength: this.workingBuffer.length
    }
  }

  processWorkingBuffer() {
    let pos = 0
    let iterations = 0
    const maxIterations = 10000

    while (pos < this.workingBuffer.length) {
      if (iterations++ > maxIterations) {
        if (this.debugMode) console.log('⚠️ 循环迭代超限，强制中断')
        break
      }

      // 如果正在跟踪JSON
      if (this.jsonTracker) {
        const char = this.workingBuffer[pos]
        this.jsonTracker.buffer += char

        // 更新字符串和转义状态
        if (this.jsonTracker.escaped) {
          this.jsonTracker.escaped = false
        } else if (char === '\\') {
          this.jsonTracker.escaped = true
        } else if (char === '"' && !this.jsonTracker.escaped) {
          this.jsonTracker.inString = !this.jsonTracker.inString
        }

        // 只在非字符串中计数深度
        if (!this.jsonTracker.inString && !this.jsonTracker.escaped) {
          if (char === '{' || char === '[') {
            this.jsonTracker.depth++
          } else if (char === '}' || char === ']') {
            this.jsonTracker.depth--
            
            if (this.jsonTracker.depth === 0) {
              // JSON完成
              this.handleJsonComplete()
              this.workingBuffer = this.workingBuffer.substring(pos + 1)
              pos = 0
              continue
            }
          }
        }
        
        // 检查是否超过合理长度
        if (this.jsonTracker.buffer.length > 5000) {
          // 不是JSON，释放内容
          this.safeContent += this.jsonTracker.buffer
          this.jsonTracker = null
          this.workingBuffer = this.workingBuffer.substring(pos + 1)
          pos = 0
          continue
        }
        
        pos++
        continue
      }
      
      // 如果在代码块中
      if (this.inCodeBlock) {
        const remaining = this.workingBuffer.substring(pos)
        const endIndex = remaining.indexOf('```')
        
        if (endIndex !== -1) {
          // 找到结束标记
          this.codeBlockBuffer += remaining.substring(0, endIndex + 3)
          // 处理代码块
          if (this.isJsonCodeBlock(this.codeBlockBuffer)) {
            if (this.debugMode) {
              console.log('🚫 隐藏JSON代码块')
            }
          } else {
            this.safeContent += this.codeBlockBuffer
          }
          
          this.inCodeBlock = false
          this.codeBlockBuffer = ''
          this.workingBuffer = remaining.substring(endIndex + 3)
          pos = 0
          continue
        } else {
          // 没有找到结束，累积所有内容
          this.codeBlockBuffer += remaining
          this.workingBuffer = ''
          break
        }
      }
      
      // 检查代码块开始
      if (pos + 2 < this.workingBuffer.length &&
          this.workingBuffer.substring(pos, pos + 3) === '```') {
        // 输出之前的内容（但要检查潜在JSON）
        if (pos > 0) {
          this.flushSafeContent(0, pos)
        }
        
        this.inCodeBlock = true
        this.codeBlockBuffer = '```'
        this.workingBuffer = this.workingBuffer.substring(pos + 3)
        pos = 0
        this.potentialJsonStart = -1  // 重置潜在JSON
        continue
      }
      
      // 检查JSON开始（支持 { 或 [）
      const startChar = this.workingBuffer[pos]
      if ((startChar === '{' || startChar === '[']) && this.potentialJsonStart === -1) {
        // 检查是否在合适的位置
        const beforeChar = pos > 0 ? this.workingBuffer[pos - 1] : 
                          (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!beforeChar || /\s/.test(beforeChar)) {
          // 标记潜在的JSON开始
          this.potentialJsonStart = pos
          
          // 需要至少10个字符来判断是否是JSON
          if (pos + 10 <= this.workingBuffer.length) {
            // 有足够的预览内容
            const preview = this.workingBuffer.substring(pos, pos + 30)
            if (this.looksLikeJson(preview)) {
              // 确认是JSON，输出之前的内容
              if (pos > 0) {
                this.safeContent += this.workingBuffer.substring(0, pos)
              }
              
              // 开始跟踪JSON
              this.jsonTracker = {
                buffer: startChar,
                depth: 1,
                inString: false,
                escaped: false,
                startPos: this.safeContent.length
              }
              
              this.workingBuffer = this.workingBuffer.substring(pos + 1)
              pos = 0
              this.potentialJsonStart = -1
              
              if (this.debugMode) {
                console.log('🔍 开始跟踪JSON')
              }
              continue
            } else {
              // 不像JSON，继续
              this.potentialJsonStart = -1
            }
          } else {
            // 预览不够，等待更多数据
            if (this.debugMode) {
              console.log('⏳ 检测到潜在JSON，等待更多数据')
            }
            break  // 停止处理，等待更多数据
          }
        }
      }
      
      // 普通字符
      pos++
    }
    
    // 处理剩余内容
    if (!this.inCodeBlock && !this.jsonTracker && this.workingBuffer.length > 0) {
      // 如果有潜在的JSON开始，要小心处理
      if (this.potentialJsonStart >= 0) {
        // 只释放JSON之前的内容
        if (this.potentialJsonStart > 0) {
          this.safeContent += this.workingBuffer.substring(0, this.potentialJsonStart)
          this.workingBuffer = this.workingBuffer.substring(this.potentialJsonStart)
          this.potentialJsonStart = 0
        }
        // 保留可能的JSON开始，等待更多数据
      } else {
        // 没有特殊情况，可以安全释放
        this.flushSafeContent(0, this.workingBuffer.length)
      }
    }
  }

  flushSafeContent(start, end) {
    if (end <= start) return
    
    const content = this.workingBuffer.substring(start, end)
    const safePoint = this.findSafePoint(content)
    
    if (safePoint > 0) {
      this.safeContent += content.substring(0, safePoint)
      this.workingBuffer = content.substring(safePoint) + this.workingBuffer.substring(end)
    } else if (content.length > 100) {
      // 强制释放一部分
      const releasePoint = Math.max(Math.floor(content.length / 2), 1)
      this.safeContent += content.substring(0, releasePoint)
      this.workingBuffer = content.substring(releasePoint) + this.workingBuffer.substring(end)
    } else {
      // 保留在缓冲区
      this.workingBuffer = content + this.workingBuffer.substring(end)
    }
  }

  looksLikeJson(preview) {
    // 更准确的JSON检测
    return preview.match(/^[\{\[]\s*"/) ||     // {"key" 或 ["item"
           preview.match(/^[\{\[]\s*\d/) ||     // {123 或 [123
           preview.match(/^[\{\[]\s*[\{\[]/) || // {{ 或 [[
           preview.match(/^[\{\[]\s*\}/) ||     // {} 空对象
           preview.match(/^[\{\[]\s*\]/) ||     // [] 空数组
           preview.match(/^[\{\[]\s*true/) ||   // {true
           preview.match(/^[\{\[]\s*false/) ||  // {false
           preview.match(/^[\{\[]\s*null/)      // {null
  }

  handleJsonComplete() {
    const json = this.jsonTracker.buffer
    
    // 检查是否需要隐藏
    if (json.includes('"final_answer"') || json.includes('"status"')) {
      if (this.debugMode) {
        console.log('🚫 隐藏内联JSON:', json.substring(0, 50) + '...')
      }
      // 不添加到输出
    } else {
      // 普通JSON，输出
      this.safeContent += json
    }
    
    this.jsonTracker = null
  }

  findSafePoint(text) {
    // 查找安全的分割点
    const points = [
      text.lastIndexOf('。'),
      text.lastIndexOf('！'),
      text.lastIndexOf('？'),
      text.lastIndexOf('.'),
      text.lastIndexOf('\n'),
      text.lastIndexOf(' '),
      text.lastIndexOf('，'),
      text.lastIndexOf('；'),
      text.lastIndexOf('：')
    ]
    
    const validPoints = points.filter(p => p >= 0)
    if (validPoints.length === 0) return -1
    
    const maxPoint = Math.max(...validPoints) + 1
    return maxPoint > text.length * 0.5 ? maxPoint : -1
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
      const assumedContent = this.codeBlockBuffer + this.workingBuffer
      if (this.isJsonCodeBlock(assumedContent + '```') ||
          assumedContent.includes('"final_answer"') || 
          assumedContent.includes('"status"')) {
        if (this.debugMode) {
          console.log('🚫 最终处理：隐藏未完成的JSON代码块')
        }
      } else {
        this.safeContent += assumedContent
      }
    } else if (this.jsonTracker) {
      // 未完成的JSON
      const buffer = this.jsonTracker.buffer + this.workingBuffer
      if (buffer.includes('"final_answer"') || buffer.includes('"status"')) {
        if (this.debugMode) {
          console.log('🚫 最终处理：隐藏未完成的JSON')
        }
      } else {
        this.safeContent += buffer
      }
    } else if (this.potentialJsonStart >= 0) {
      // 有潜在的JSON但没有确认
      const potential = this.workingBuffer.substring(this.potentialJsonStart)
      if (potential.length > 1 && this.looksLikeJson(potential)) {
        // 可能是JSON，检查是否需要隐藏
        if (potential.includes('"final_answer"') || potential.includes('"status"')) {
          // 输出JSON之前的内容
          this.safeContent += this.workingBuffer.substring(0, this.potentialJsonStart)
          if (this.debugMode) {
            console.log('🚫 最终处理：隐藏潜在的JSON')
          }
        } else {
          // 全部输出
          this.safeContent += this.workingBuffer
        }
      } else {
        // 不是JSON，全部输出
        this.safeContent += this.workingBuffer
      }
    } else {
      // 输出剩余普通内容
      this.safeContent += this.workingBuffer
    }
    
    return this.safeContent
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
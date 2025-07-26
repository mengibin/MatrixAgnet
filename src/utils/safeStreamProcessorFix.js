/**
 * 安全流式处理器 - 修复版
 * 修复部分JSON输出问题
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
    this.potentialJsonPos = -1    // 潜在JSON位置
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return

    this.workingBuffer += chunk
    this.processWorkingBuffer()
    
    // 检查缓冲区大小，防止内存溢出
    if (this.workingBuffer.length > 10 * 1024 * 1024) {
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
            if (this.debugMode) {
              console.log(`深度增加到 ${this.jsonTracker.depth}`)
            }
          } else if (char === '}' || char === ']') {
            this.jsonTracker.depth--
            if (this.debugMode) {
              console.log(`深度减少到 ${this.jsonTracker.depth}`)
            }
            
            if (this.jsonTracker.depth === 0) {
              // JSON完成
              this.handleJsonComplete()
              this.workingBuffer = this.workingBuffer.substring(pos + 1)
              pos = 0
              this.potentialJsonPos = -1  // 重置潜在JSON位置
              continue
            }
          }
        }
        
        // 检查是否超过合理长度
        if (this.jsonTracker.buffer.length > 5000) {
          // 不是JSON，释放内容
          if (this.debugMode) {
            console.log('JSON 太长，可能不是有效的JSON')
          }
          this.safeContent += this.jsonTracker.buffer
          this.jsonTracker = null
          this.workingBuffer = this.workingBuffer.substring(pos + 1)
          pos = 0
          this.potentialJsonPos = -1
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
        // 输出之前的安全内容
        if (pos > 0 && this.potentialJsonPos === -1) {
          this.safeContent += this.workingBuffer.substring(0, pos)
        } else if (pos > 0 && this.potentialJsonPos >= 0 && this.potentialJsonPos < pos) {
          // 只输出潜在JSON之前的内容
          this.safeContent += this.workingBuffer.substring(0, this.potentialJsonPos)
        }
        
        this.inCodeBlock = true
        this.codeBlockBuffer = '```'
        this.workingBuffer = this.workingBuffer.substring(pos + 3)
        pos = 0
        this.potentialJsonPos = -1
        continue
      }
      
      // 检查JSON开始（支持 { 或 [）
      const startChar = this.workingBuffer[pos]
      if ((startChar === '{' || startChar === '[']) && !this.inCodeBlock) {
        // 检查是否在合适的位置
        const beforeChar = pos > 0 ? this.workingBuffer[pos - 1] : 
                          (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!beforeChar || /\s/.test(beforeChar)) {
          // 标记潜在JSON位置
          if (this.potentialJsonPos === -1) {
            this.potentialJsonPos = pos
            if (this.debugMode) {
              console.log(`标记潜在JSON位置: ${pos}`)
            }
          }
          
          // 需要足够的预览内容来判断
          const remainingLength = this.workingBuffer.length - pos
          if (remainingLength >= 10) {
            const preview = this.workingBuffer.substring(pos, Math.min(pos + 30, this.workingBuffer.length))
            
            if (this.looksLikeJson(preview)) {
              if (this.debugMode) {
                console.log('确认是JSON，开始跟踪')
              }
              
              // 输出JSON之前的内容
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
              this.potentialJsonPos = -1
              continue
            } else {
              // 不像JSON，但如果是 { 单独出现，继续等待
              if (remainingLength === 1 && startChar === '{') {
                if (this.debugMode) {
                  console.log('单独的 {，等待更多数据')
                }
                break  // 等待更多数据
              } else {
                // 确定不是JSON，重置潜在位置
                this.potentialJsonPos = -1
              }
            }
          } else {
            // 数据不足，等待
            if (this.debugMode) {
              console.log(`数据不足，等待更多内容 (剩余: ${remainingLength})`)
            }
            break
          }
        }
      }
      
      // 普通字符
      pos++
    }
    
    // 释放安全内容
    if (!this.inCodeBlock && !this.jsonTracker && this.workingBuffer.length > 0) {
      // 如果有潜在JSON位置，要小心处理
      if (this.potentialJsonPos >= 0) {
        // 只释放潜在JSON之前的内容
        if (this.potentialJsonPos > 0) {
          this.safeContent += this.workingBuffer.substring(0, this.potentialJsonPos)
          this.workingBuffer = this.workingBuffer.substring(this.potentialJsonPos)
          this.potentialJsonPos = 0
        }
        // 保留可能的JSON，等待更多数据
      } else {
        // 没有潜在JSON，可以安全释放
        const safePoint = this.findSafePoint(this.workingBuffer)
        if (safePoint > 0) {
          this.safeContent += this.workingBuffer.substring(0, safePoint)
          this.workingBuffer = this.workingBuffer.substring(safePoint)
        } else if (this.workingBuffer.length > 100) {
          // 强制释放一部分
          const releasePoint = Math.floor(this.workingBuffer.length / 2)
          this.safeContent += this.workingBuffer.substring(0, releasePoint)
          this.workingBuffer = this.workingBuffer.substring(releasePoint)
        }
      }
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
    
    if (this.debugMode) {
      console.log('handleJsonComplete:', {
        length: json.length,
        preview: json.substring(0, 50) + '...',
        hasFinalAnswer: json.includes('"final_answer"')
      })
    }
    
    // 检查是否需要隐藏
    if (json.includes('"final_answer"') || json.includes('"status"')) {
      if (this.debugMode) {
        console.log('🚫 隐藏内联JSON')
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
    if (this.debugMode) {
      console.log('getFinalContent:', {
        hasJsonTracker: !!this.jsonTracker,
        hasPotentialJson: this.potentialJsonPos >= 0,
        workingBufferLength: this.workingBuffer.length
      })
    }
    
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
    } else if (this.potentialJsonPos >= 0) {
      // 有潜在的JSON位置
      const potentialJson = this.workingBuffer.substring(this.potentialJsonPos)
      if (potentialJson.includes('"final_answer"') || potentialJson.includes('"status"')) {
        // 输出JSON之前的内容
        if (this.potentialJsonPos > 0) {
          this.safeContent += this.workingBuffer.substring(0, this.potentialJsonPos)
        }
        if (this.debugMode) {
          console.log('🚫 最终处理：隐藏潜在的JSON')
        }
      } else {
        // 全部输出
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
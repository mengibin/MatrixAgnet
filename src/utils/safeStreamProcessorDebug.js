/**
 * 安全流式处理器 - 调试版
 * 用于诊断部分JSON输出问题
 */

export class SafeStreamProcessor {
  constructor() {
    this.debugMode = false
    this.reset()
  }

  reset() {
    this.safeContent = ''
    this.workingBuffer = ''
    this.inCodeBlock = false
    this.codeBlockBuffer = ''
    this.jsonTracker = null
    this.debugLogs = []
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  log(message, data = {}) {
    if (this.debugMode) {
      const log = { message, data, timestamp: Date.now() }
      this.debugLogs.push(log)
      console.log(`[SafeStream] ${message}`, data)
    }
  }

  processChunk(chunk) {
    if (chunk == null) return

    this.log('processChunk', { chunk, chunkLength: chunk.length })
    this.workingBuffer += chunk
    this.processWorkingBuffer()
    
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
        this.log('循环超限')
        break
      }

      // 如果正在跟踪JSON
      if (this.jsonTracker) {
        const char = this.workingBuffer[pos]
        const prevBuffer = this.jsonTracker.buffer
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
            this.log('深度增加', { 
              char, 
              newDepth: this.jsonTracker.depth, 
              pos,
              bufferPreview: this.jsonTracker.buffer.slice(-20)
            })
          } else if (char === '}' || char === ']') {
            this.jsonTracker.depth--
            this.log('深度减少', { 
              char, 
              newDepth: this.jsonTracker.depth, 
              pos,
              bufferPreview: this.jsonTracker.buffer.slice(-20)
            })
            
            if (this.jsonTracker.depth === 0) {
              // JSON完成
              this.log('JSON完成', {
                fullJson: this.jsonTracker.buffer,
                length: this.jsonTracker.buffer.length
              })
              
              // 在这里处理完成的JSON
              this.handleJsonComplete()
              
              // 更新缓冲区
              this.workingBuffer = this.workingBuffer.substring(pos + 1)
              pos = 0
              continue
            }
          }
        }
        
        pos++
        continue
      }
      
      // 检查JSON开始
      const char = this.workingBuffer[pos]
      if ((char === '{' || char === '[') && !this.inCodeBlock) {
        // 检查前面的字符
        const beforeChar = pos > 0 ? this.workingBuffer[pos - 1] : 
                          (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!beforeChar || /\s/.test(beforeChar)) {
          this.log('检测到潜在JSON开始', { char, pos, beforeChar })
          
          // 检查是否有足够的预览
          if (pos + 10 <= this.workingBuffer.length) {
            const preview = this.workingBuffer.substring(pos, pos + 30)
            if (this.looksLikeJson(preview)) {
              this.log('确认是JSON', { preview })
              
              // 输出之前的内容
              if (pos > 0) {
                const before = this.workingBuffer.substring(0, pos)
                this.safeContent += before
                this.log('输出JSON之前的内容', { before })
              }
              
              // 开始跟踪JSON
              this.jsonTracker = {
                buffer: char,
                depth: 1,
                inString: false,
                escaped: false
              }
              
              this.workingBuffer = this.workingBuffer.substring(pos + 1)
              pos = 0
              continue
            }
          } else {
            // 等待更多数据
            this.log('等待更多数据来确认JSON')
            break
          }
        }
      }
      
      pos++
    }
    
    // 释放安全内容
    if (!this.inCodeBlock && !this.jsonTracker && this.workingBuffer.length > 0) {
      // 如果没有特殊状态，可以释放内容
      const safeLength = this.workingBuffer.length
      if (safeLength > 0) {
        this.safeContent += this.workingBuffer
        this.log('释放普通内容', { content: this.workingBuffer })
        this.workingBuffer = ''
      }
    }
  }

  handleJsonComplete() {
    const json = this.jsonTracker.buffer
    
    this.log('handleJsonComplete调用', {
      json: json.substring(0, 100) + '...',
      includes_final_answer: json.includes('"final_answer"'),
      includes_status: json.includes('"status"')
    })
    
    // 确保整个JSON都被处理，不要有任何部分输出
    if (json.includes('"final_answer"') || json.includes('"status"')) {
      this.log('隐藏整个JSON')
      // 完全不输出任何内容
    } else {
      this.log('输出普通JSON')
      this.safeContent += json
    }
    
    // 重置跟踪器
    this.jsonTracker = null
  }

  looksLikeJson(preview) {
    return preview.match(/^[\{\[]\s*"/) ||     
           preview.match(/^[\{\[]\s*\d/) ||     
           preview.match(/^[\{\[]\s*[\{\[]/) || 
           preview.match(/^[\{\[]\s*\}/) ||     
           preview.match(/^[\{\[]\s*\]/) ||     
           preview.match(/^[\{\[]\s*true/) ||   
           preview.match(/^[\{\[]\s*false/) ||  
           preview.match(/^[\{\[]\s*null/)      
  }

  getFinalContent() {
    this.log('getFinalContent调用', {
      hasJsonTracker: !!this.jsonTracker,
      workingBufferLength: this.workingBuffer.length
    })
    
    // 处理未完成的JSON
    if (this.jsonTracker) {
      const unfinished = this.jsonTracker.buffer + this.workingBuffer
      if (unfinished.includes('"final_answer"') || unfinished.includes('"status"')) {
        this.log('最终处理：隐藏未完成的JSON')
        // 不输出
      } else {
        this.safeContent += unfinished
      }
    } else {
      // 输出剩余内容
      this.safeContent += this.workingBuffer
    }
    
    return this.safeContent
  }

  getDebugLogs() {
    return this.debugLogs
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
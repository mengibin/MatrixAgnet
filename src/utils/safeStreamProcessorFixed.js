/**
 * 安全流式处理器 - 完全修复版
 * 正确处理JSON边界检测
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
    // debugMode 不重置，保持用户设置
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return // 忽略无效 chunk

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
    const maxIterations = 10000 // 防止无限循环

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
              // 更新缓冲区和 pos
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
          // 更新缓冲区
          this.workingBuffer = this.workingBuffer.substring(pos + 1)
          pos = 0
          continue
        }
        
        pos++
        continue
      }
      
      // 如果在代码块中
      if (this.inCodeBlock) {
        // 查找代码块结束（简单 indexOf，但假设不嵌套）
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
          // 更新缓冲区和 pos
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
        // 输出之前的内容
        if (pos > 0) {
          this.safeContent += this.workingBuffer.substring(0, pos)
        }
        
        this.inCodeBlock = true
        this.codeBlockBuffer = '```'
        // 更新缓冲区
        this.workingBuffer = this.workingBuffer.substring(pos + 3)
        pos = 0
        continue
      }
      
      // 检查JSON开始（支持 { 或 [）
      const char = this.workingBuffer[pos]
      if (char === '{' || char === '[') {
        // 检查是否在合适的位置（前一字符为空白或开头）
        const beforeChar = pos > 0 ? this.workingBuffer[pos - 1] : 
                          (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!beforeChar || /\s/.test(beforeChar)) {
          // 需要更多数据来确定是否是JSON
          const remainingFromPos = this.workingBuffer.substring(pos)
          
          // 如果剩余内容太少，等待更多数据
          if (remainingFromPos.length < 10 && !this.workingBuffer.includes('}') && !this.workingBuffer.includes(']')) {
            // 释放pos之前的安全内容
            if (pos > 0) {
              this.safeContent += this.workingBuffer.substring(0, pos)
              this.workingBuffer = this.workingBuffer.substring(pos)
              pos = 0
            }
            // 等待更多数据
            break
          }
          
          // 检查是否像JSON
          if (remainingFromPos.match(/^[\{\[]\s*"/) || remainingFromPos.match(/^[\{\[]\s*\d/)) {
            // 输出之前的内容（不包括当前的 { 或 [）
            if (pos > 0) {
              this.safeContent += this.workingBuffer.substring(0, pos)
            }
            
            // 开始跟踪JSON
            this.jsonTracker = {
              buffer: '',  // 初始为空
              depth: 0,    // 初始深度为0
              inString: false,
              escaped: false,
              startPos: this.safeContent.length
            }
            
            // 更新缓冲区，保留当前位置的字符
            this.workingBuffer = this.workingBuffer.substring(pos)
            pos = 0
            
            if (this.debugMode) {
              console.log('🔍 开始跟踪JSON')
            }
            continue
          }
        }
      }
      
      // 普通字符
      pos++
    }
    
    // 如果没有特殊状态，释放安全内容
    if (!this.inCodeBlock && !this.jsonTracker && this.workingBuffer.length > 0) {
      // 检查是否有潜在的JSON开始
      const lastBrace = Math.max(
        this.workingBuffer.lastIndexOf('{'),
        this.workingBuffer.lastIndexOf('[')
      )
      
      if (lastBrace >= 0) {
        // 检查大括号前是否有空白
        const beforeBrace = lastBrace > 0 ? this.workingBuffer[lastBrace - 1] : 
                           (this.safeContent.length > 0 ? this.safeContent.slice(-1) : '')
        
        if (!beforeBrace || /\s/.test(beforeBrace)) {
          // 可能是JSON开始，只释放到大括号之前
          if (lastBrace > 0) {
            this.safeContent += this.workingBuffer.substring(0, lastBrace)
            this.workingBuffer = this.workingBuffer.substring(lastBrace)
          }
          return // 等待更多数据
        }
      }
      
      // 没有潜在JSON，查找安全释放点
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
      text.lastIndexOf(' ')
    ]
    
    let maxPoint = Math.max(...points.filter(p => p >= 0))
    if (maxPoint < 0) return -1
    maxPoint += 1 // 包含标点
    
    // 确保至少释放 50% 内容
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
          assumedContent.includes('"final_answer"') || assumedContent.includes('"status"')) {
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
    } else {
      // 检查workingBuffer是否包含潜在的JSON
      if (this.workingBuffer.includes('"final_answer"') || this.workingBuffer.includes('"status"')) {
        // 尝试提取非JSON部分
        const match = this.workingBuffer.match(/^(.*?)(\s*[\{\[].*)/s)
        if (match) {
          this.safeContent += match[1] // 只输出JSON之前的部分
          if (this.debugMode) {
            console.log('🚫 最终处理：隐藏工作缓冲区中的JSON')
          }
        }
      } else {
        // 输出剩余普通内容
        this.safeContent += this.workingBuffer
      }
    }
    
    // 清空缓冲
    this.workingBuffer = ''
    this.codeBlockBuffer = ''
    this.jsonTracker = null
    this.inCodeBlock = false
    
    return this.safeContent
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
/**
 * 双缓冲区处理器
 * 用于实时隐藏JSON代码块，避免闪烁
 */

export class DoubleBufferProcessor {
  constructor() {
    this.displayBuffer = ''      // 已处理的可显示内容
    this.pendingBuffer = ''      // 待处理的内容（可能包含未闭合的代码块）
    this.inCodeBlock = false     // 是否在代码块中
    this.codeBlockContent = ''   // 当前代码块的内容
    this.debugMode = false
  }

  /**
   * 设置调试模式
   */
  setDebugMode(debug) {
    this.debugMode = debug
  }

  /**
   * 处理新的数据块
   */
  processChunk(chunk) {
    let result = ''
    
    for (let i = 0; i < chunk.length; i++) {
      const char = chunk[i]
      
      if (!this.inCodeBlock) {
        // 不在代码块中，检查是否开始代码块
        if (char === '`' && i + 2 < chunk.length && chunk[i + 1] === '`' && chunk[i + 2] === '`') {
          // 开始代码块
          this.inCodeBlock = true
          this.codeBlockContent = '```'
          i += 2 // 跳过另外两个`
          
          if (this.debugMode) {
            console.log('🔍 检测到代码块开始')
          }
        } else {
          // 普通字符，直接添加到结果
          result += char
        }
      } else {
        // 在代码块中，累积内容
        this.codeBlockContent += char
        
        // 检查是否结束代码块
        if (char === '`' && i + 2 < chunk.length && chunk[i + 1] === '`' && chunk[i + 2] === '`') {
          // 代码块结束
          this.codeBlockContent += chunk[i + 1] + chunk[i + 2]
          i += 2
          
          // 检查是否是JSON代码块
          if (this.isJsonCodeBlock(this.codeBlockContent)) {
            // 是JSON代码块，忽略它
            if (this.debugMode) {
              console.log('🎯 实时隐藏JSON代码块')
            }
          } else {
            // 不是JSON代码块，添加到结果
            result += this.codeBlockContent
          }
          
          // 重置状态
          this.inCodeBlock = false
          this.codeBlockContent = ''
        }
      }
    }
    
    // 如果还在代码块中，将剩余内容保存到待处理缓冲区
    if (this.inCodeBlock) {
      this.pendingBuffer = this.codeBlockContent
      if (this.debugMode) {
        console.log('⏳ 代码块未闭合，等待更多内容')
      }
    } else {
      // 不在代码块中，可以安全显示
      this.displayBuffer += result
      this.pendingBuffer = ''
    }
    
    return {
      displayContent: this.displayBuffer,
      isPending: this.inCodeBlock
    }
  }

  /**
   * 检查代码块是否是JSON
   */
  isJsonCodeBlock(content) {
    // 检查是否是 ```json 或包含JSON内容的代码块
    const codeBlockMatch = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/s)
    if (!codeBlockMatch) return false
    
    const innerContent = codeBlockMatch[1].trim()
    
    // 检查是否看起来像JSON
    if (innerContent.startsWith('{') || innerContent.startsWith('[')) {
      // 尝试解析
      try {
        JSON.parse(innerContent)
        return true
      } catch {
        // 即使解析失败，如果看起来像JSON，也隐藏它
        return true
      }
    }
    
    return false
  }

  /**
   * 获取最终内容（处理任何剩余的待处理内容）
   */
  getFinalContent() {
    if (this.pendingBuffer) {
      // 有未完成的代码块，添加到显示内容
      this.displayBuffer += this.pendingBuffer
      this.pendingBuffer = ''
    }
    return this.displayBuffer
  }

  /**
   * 重置处理器
   */
  reset() {
    this.displayBuffer = ''
    this.pendingBuffer = ''
    this.inCodeBlock = false
    this.codeBlockContent = ''
  }
}

// 导出便捷函数
export function createDoubleBufferProcessor() {
  return new DoubleBufferProcessor()
}
/**
 * 流式消息处理器
 * 实时处理流式消息，隐藏 JSON 代码块
 */

export class StreamProcessor {
  /**
   * 处理流式内容，实时隐藏 JSON 代码块
   * @param {string} currentContent - 当前累积的已处理内容
   * @param {string} newChunk - 新增的内容块
   * @returns {object} { displayContent, hasJson }
   */
  static processStreamContent(currentContent, newChunk) {
    // 检查新增块中是否包含代码块标记
    const chunkHasCodeBlockStart = newChunk.includes('```')
    
    // 如果当前内容为空，直接处理新块
    if (!currentContent) {
      return this.processNewChunk(newChunk)
    }
    
    // 检查当前内容是否有未闭合的代码块
    const currentOpenBlocks = (currentContent.match(/```/g) || []).length
    const hasOpenCodeBlock = currentOpenBlocks % 2 !== 0
    
    if (hasOpenCodeBlock) {
      // 如果有未闭合的代码块，需要累积内容直到代码块闭合
      const accumulated = currentContent + newChunk
      const totalBlocks = (accumulated.match(/```/g) || []).length
      const stillOpen = totalBlocks % 2 !== 0
      
      if (stillOpen) {
        // 仍然未闭合，继续累积
        return {
          displayContent: accumulated,
          hasJson: false,
          isProcessing: true
        }
      } else {
        // 代码块已闭合，检查并处理
        return this.removeJsonCodeBlocks(accumulated)
      }
    } else if (chunkHasCodeBlockStart) {
      // 新块开始了一个代码块
      const accumulated = currentContent + newChunk
      const totalBlocks = (accumulated.match(/```/g) || []).length
      const isOpen = totalBlocks % 2 !== 0
      
      if (isOpen) {
        return {
          displayContent: accumulated,
          hasJson: false,
          isProcessing: true
        }
      } else {
        return this.removeJsonCodeBlocks(accumulated)
      }
    } else {
      // 没有代码块相关内容，直接追加
      return {
        displayContent: currentContent + newChunk,
        hasJson: false,
        isProcessing: false
      }
    }
  }
  
  /**
   * 处理新的内容块
   */
  static processNewChunk(chunk) {
    const openBlocks = (chunk.match(/```/g) || []).length
    const hasOpenBlock = openBlocks % 2 !== 0
    
    if (hasOpenBlock) {
      return {
        displayContent: chunk,
        hasJson: false,
        isProcessing: true
      }
    }
    
    return this.removeJsonCodeBlocks(chunk)
  }
  
  /**
   * 从内容中移除 JSON 代码块
   */
  static removeJsonCodeBlocks(content) {
    let displayContent = content
    let hasJson = false
    
    // 查找并移除所有 JSON 代码块
    const jsonCodeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\}|\[[\s\S]*?\])\s*```/g
    
    displayContent = displayContent.replace(jsonCodeBlockRegex, (match, jsonContent) => {
      // 检查是否看起来像 JSON
      const trimmed = jsonContent.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        hasJson = true
        console.log('🔍 实时检测到 JSON 代码块，将其隐藏')
        return '' // 移除整个代码块
      }
      return match // 保留非 JSON 代码块
    })
    
    // 清理多余的空行
    displayContent = displayContent.replace(/\n{3,}/g, '\n\n').trim()
    
    return {
      displayContent,
      hasJson,
      isProcessing: false
    }
  }
  
  /**
   * 检查内容是否包含 JSON 代码块
   */
  static hasJsonCodeBlock(content) {
    const jsonCodeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\}|\[[\s\S]*?\])\s*```/g
    return jsonCodeBlockRegex.test(content)
  }
}

// 导出单例方法
export const processStreamContent = StreamProcessor.processStreamContent.bind(StreamProcessor)
export const hasJsonCodeBlock = StreamProcessor.hasJsonCodeBlock.bind(StreamProcessor)
/**
 * 安全流式处理器 - 最终版本
 * 使用完整缓冲和后处理策略
 */

export class SafeStreamProcessor {
  constructor() {
    this.debugMode = false
    this.reset()
  }

  reset() {
    this.chunks = []              // 存储所有chunks
    this.processed = 0            // 已处理的位置
    this.fullText = ''            // 完整文本
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return { safeContent: '', isPending: true, pendingLength: 0 }
    
    // 添加chunk到列表
    this.chunks.push(chunk)
    this.fullText += chunk
    
    // 处理文本并返回安全内容
    const safeContent = this.extractSafeContent(this.fullText, false)
    
    return {
      safeContent,
      isPending: true,
      pendingLength: this.fullText.length - safeContent.length
    }
  }

  extractSafeContent(text, isFinal = false) {
    let result = ''
    let i = 0
    
    while (i < text.length) {
      // 检查代码块
      if (text.substring(i, i + 3) === '```') {
        const endIndex = text.indexOf('```', i + 3)
        if (endIndex !== -1) {
          // 完整的代码块
          const codeBlock = text.substring(i, endIndex + 3)
          if (!this.isJsonCodeBlock(codeBlock)) {
            result += codeBlock
          } else if (this.debugMode) {
            console.log('🚫 隐藏JSON代码块')
          }
          i = endIndex + 3
          continue
        } else if (!isFinal) {
          // 不完整的代码块，等待更多数据
          break
        } else {
          // 最终处理，输出不完整的代码块（除非包含敏感内容）
          const remaining = text.substring(i)
          if (!remaining.includes('"final_answer"') && !remaining.includes('"status"')) {
            result += remaining
          }
          break
        }
      }
      
      // 检查JSON
      if ((text[i] === '{' || text[i] === '[') && this.isJsonStart(text, i)) {
        const jsonEnd = this.findJsonEnd(text, i)
        
        if (jsonEnd !== -1) {
          // 完整的JSON
          const json = text.substring(i, jsonEnd + 1)
          if (!this.shouldHideJson(json)) {
            result += json
          } else if (this.debugMode) {
            console.log('🚫 隐藏JSON:', json.substring(0, 50) + '...')
          }
          i = jsonEnd + 1
          continue
        } else if (!isFinal) {
          // 不完整的JSON，检查是否可能包含敏感内容
          const partial = text.substring(i)
          if (partial.includes('"final_answer"') || partial.includes('"status"')) {
            // 可能包含敏感内容，等待
            break
          } else if (partial.length < 30) {
            // 太短，等待更多数据
            break
          } else {
            // 不像是敏感JSON，输出这个字符
            result += text[i]
            i++
          }
        } else {
          // 最终处理
          const remaining = text.substring(i)
          if (remaining.includes('"final_answer"') || remaining.includes('"status"')) {
            if (this.debugMode) {
              console.log('🚫 最终处理：隐藏未完成的JSON')
            }
            // 不输出任何内容
            break
          } else {
            result += remaining
          }
          break
        }
      } else {
        // 普通字符
        result += text[i]
        i++
      }
    }
    
    return result
  }

  isJsonStart(text, pos) {
    // 检查前一个字符
    const prevChar = pos > 0 ? text[pos - 1] : ''
    // 允许更多的前置字符，包括中文标点
    return !prevChar || /[\s:,\[\(\n。！？、，]/.test(prevChar)
  }

  findJsonEnd(text, start) {
    let depth = 0
    let inString = false
    let escaped = false
    
    for (let i = start; i < text.length; i++) {
      const char = text[i]
      
      if (escaped) {
        escaped = false
        continue
      }
      
      if (char === '\\') {
        escaped = true
        continue
      }
      
      if (char === '"' && !escaped) {
        inString = !inString
        continue
      }
      
      if (!inString) {
        if (char === '{' || char === '[') {
          depth++
        } else if (char === '}' || char === ']') {
          depth--
          if (depth === 0) {
            return i
          }
        }
      }
    }
    
    return -1
  }

  shouldHideJson(json) {
    // 检查是否包含敏感关键字
    if (json.includes('"final_answer"') || json.includes('"status"')) {
      return true
    }
    
    // 特殊处理数组
    if (json.startsWith('[')) {
      // 如果数组中包含敏感对象，隐藏整个数组
      try {
        const parsed = JSON.parse(json)
        if (Array.isArray(parsed)) {
          return parsed.some(item => 
            typeof item === 'object' && item !== null &&
            (item.hasOwnProperty('final_answer') || item.hasOwnProperty('status'))
          )
        }
      } catch (e) {
        // 解析失败，使用字符串检查
        return json.includes('"final_answer"') || json.includes('"status"')
      }
    }
    
    return false
  }

  isJsonCodeBlock(content) {
    const match = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/s)
    if (!match) return false
    
    const inner = match[1].trim()
    return this.shouldHideJson(inner)
  }

  getFinalContent() {
    return this.extractSafeContent(this.fullText, true)
  }
}

export function createSafeStreamProcessor() {
  return new SafeStreamProcessor()
}
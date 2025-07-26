/**
 * 安全流式处理器 - 生产版本
 * 简单有效的实现
 */

export class SafeStreamProcessor {
  constructor(options = {}) {
    this.debugMode = false
    // 默认只隐藏包含 final_answer 的内容
    this.sensitiveKeywords = options.sensitiveKeywords || ['final_answer']
    this.reset()
  }

  reset() {
    this.fullText = ''            // 累积的完整文本
    this.lastSafeLength = 0       // 上次返回的安全内容长度
  }

  setDebugMode(debug) {
    this.debugMode = debug
  }

  processChunk(chunk) {
    if (chunk == null) return { safeContent: '', isPending: true, pendingLength: 0 }
    
    this.fullText += chunk
    const safeContent = this.getSafeContent(false)
    
    return {
      safeContent,
      isPending: true,
      pendingLength: this.fullText.length - safeContent.length
    }
  }

  getSafeContent(isFinal) {
    let result = ''
    let i = 0
    const text = this.fullText
    
    while (i < text.length) {
      // 检查代码块
      if (text.substring(i).startsWith('```')) {
        const endIndex = text.indexOf('```', i + 3)
        if (endIndex !== -1) {
          // 完整的代码块
          const block = text.substring(i, endIndex + 3)
          if (!this.containsSensitiveContent(block)) {
            result += block
          } else if (this.debugMode) {
            console.log('🚫 隐藏包含敏感内容的代码块')
          }
          i = endIndex + 3
          continue
        } else if (!isFinal) {
          // 等待完整的代码块
          break
        }
      }
      
      // 检查JSON或数组
      if (this.isJsonOrArrayStart(text, i)) {
        // 先检查是否能找到完整的JSON
        const allEnds = this.findAllPossibleJsonEnds(text, i)
        let foundSensitive = false
        let lastEnd = -1
        
        // 从最大的JSON开始检查
        for (const end of allEnds.reverse()) {
          const jsonContent = text.substring(i, end + 1)
          lastEnd = end
          
          if (this.containsSensitiveContent(jsonContent)) {
            // 找到包含敏感内容的JSON，隐藏它
            if (this.debugMode) {
              console.log('🚫 隐藏敏感JSON/数组:', jsonContent.substring(0, 50) + '...')
            }
            i = end + 1
            foundSensitive = true
            break
          }
        }
        
        if (foundSensitive) {
          continue
        }
        
        if (lastEnd !== -1) {
          // 没有敏感内容的JSON
          const jsonContent = text.substring(i, lastEnd + 1)
          result += jsonContent
          i = lastEnd + 1
          continue
        } else if (!isFinal) {
          // 可能是不完整的JSON
          const remaining = text.substring(i)
          if (this.containsSensitiveContent(remaining)) {
            // 包含敏感内容，停止处理
            break
          } else if (remaining.length < 15) {
            // 太短，等待更多数据
            break
          }
        } else {
          // 最终处理时，不完整的JSON
          const remaining = text.substring(i)
          if (this.containsSensitiveContent(remaining)) {
            // 包含敏感内容，不输出
            if (this.debugMode) {
              console.log('🚫 最终处理：隐藏不完整的敏感JSON')
            }
            break
          }
        }
      }
      
      // 普通字符
      result += text[i]
      i++
    }
    
    // 最终处理
    if (isFinal && i < text.length) {
      const remaining = text.substring(i)
      if (!this.containsSensitiveContent(remaining)) {
        result += remaining
      } else if (this.debugMode) {
        console.log('🚫 最终处理：隐藏包含敏感内容的剩余部分')
      }
    }
    
    return result
  }

  isJsonOrArrayStart(text, pos) {
    const char = text[pos]
    if (char !== '{' && char !== '[') return false
    
    // 检查前一个字符
    const prevChar = pos > 0 ? text[pos - 1] : ''
    
    // 如果没有前置字符，肯定是JSON开始
    if (!prevChar) return true
    
    // 检查前两个字符，以更好地判断上下文
    const prevTwoChars = pos > 1 ? text.substring(pos - 2, pos) : prevChar
    
    // 如果前面是英文字母/下划线后跟数字，可能是变量名（如 var1{}），应该拒绝
    if (/[a-zA-Z_]\d$/.test(prevTwoChars)) {
      return false
    }
    
    // 如果前面只是字母或下划线（可能是变量名），拒绝
    if (/[a-zA-Z_]/.test(prevChar)) {
      return false
    }
    
    // 其他情况都允许（包括数字、中文、标点等）
    return true
  }

  findAllPossibleJsonEnds(text, start) {
    const ends = []
    const startChar = text[start]
    const endChar = startChar === '{' ? '}' : ']'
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
          if (depth === 0 && char === endChar) {
            ends.push(i)
            return ends // 只返回第一个完整的JSON
          }
        }
      }
    }
    
    return ends
  }

  findJsonOrArrayEnd(text, start) {
    const ends = this.findAllPossibleJsonEnds(text, start)
    return ends.length > 0 ? ends[0] : -1
  }

  containsSensitiveContent(text) {
    // 检查是否包含任何敏感关键字
    return this.sensitiveKeywords.some(keyword => text.includes(keyword))
  }

  getFinalContent() {
    return this.getSafeContent(true)
  }
}

export function createSafeStreamProcessor(options) {
  return new SafeStreamProcessor(options)
}
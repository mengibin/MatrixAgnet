import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 手动测试 getSafeContent
const processor = createSafeStreamProcessor()

// 构建测试文本
processor.fullText = '文本1{"final_answer": {"a": 1}}文本2'

console.log('输入文本:', processor.fullText)
console.log('文本长度:', processor.fullText.length)

// 检查位置3的字符
const pos = 3
console.log(`\n位置 ${pos} 的字符: "${processor.fullText[pos]}"`)
console.log('是否是JSON开始:', processor.isJsonOrArrayStart(processor.fullText, pos))

if (processor.isJsonOrArrayStart(processor.fullText, pos)) {
  const ends = processor.findAllPossibleJsonEnds(processor.fullText, pos)
  console.log('找到的JSON结束位置:', ends)
  
  if (ends.length > 0) {
    const json = processor.fullText.substring(pos, ends[0] + 1)
    console.log('提取的JSON:', json)
    console.log('包含敏感内容:', processor.containsSensitiveContent(json))
  }
}

// 测试完整的 getSafeContent
processor.setDebugMode(true)
const safeContent = processor.getSafeContent(false)
console.log('\n安全内容:', safeContent)
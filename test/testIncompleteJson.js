import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

console.log('=== 测试不完整的JSON ===')

const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

const input = '文本{"final_answer": {"status": "Done"'
console.log('输入:', input)

// 作为流式数据处理
processor.processChunk(input)
const result = processor.getFinalContent()

console.log('输出:', result)
console.log('期望: 文本')
console.log('测试:', result === '文本' ? '✅ 通过' : '❌ 失败')

// 分析
console.log('\n分析:')
console.log('包含敏感内容:', processor.containsSensitiveContent(input))
console.log('从位置2开始是JSON:', processor.isJsonOrArrayStart(input, 2))

const ends = processor.findAllPossibleJsonEnds(input, 2)
console.log('找到完整JSON结束位置:', ends)
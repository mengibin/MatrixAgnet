import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessorV3.js'

// 调试特定的测试用例
console.log('=== 调试用户报告的问题 ===\n')

const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

const chunks = [
  '好的。',
  '{"fina',
  'l_answer',
  '": {"st',
  'atus": "',
  'Done", ',
  '"message',
  '": "完成',
  '"}}',
  '结束。'
]

console.log('处理chunks:')
chunks.forEach((chunk, i) => {
  console.log(`\n--- Chunk ${i}: "${chunk}" ---`)
  const result = processor.processChunk(chunk)
  console.log(`output: "${result.safeContent}"`)
  console.log(`buffer: "${processor.buffer}"`)
  console.log(`state: ${processor.state}`)
  console.log(`jsonBuffer: "${processor.jsonBuffer}"`)
})

console.log('\n--- getFinalContent ---')
const final = processor.getFinalContent()
console.log(`最终输出: "${final}"`)
console.log(`期望输出: "好的。结束。"`)
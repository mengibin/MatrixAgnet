import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessorFinal.js'

// 测试单个案例
const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

const input = '好的。{"final_answer": {"status": "Done", "message": "完成"}}结束。'
console.log('输入:', input)

// 作为整体处理
processor.processChunk(input)
const result = processor.getFinalContent()

console.log('输出:', result)
console.log('期望: 好的。结束。')

// 检查为什么没有正确隐藏
console.log('\n分析:')
const startPos = input.indexOf('{')
console.log('JSON开始位置:', startPos)
console.log('isJsonStart:', processor.isJsonStart(input, startPos))

const endPos = processor.findJsonEnd(input, startPos)
console.log('JSON结束位置:', endPos)

if (endPos !== -1) {
  const json = input.substring(startPos, endPos + 1)
  console.log('提取的JSON:', json)
  console.log('shouldHideJson:', processor.shouldHideJson(json))
}
import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 测试status的处理
const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

console.log('=== 测试 status JSON 的处理 ===\n')

// 测试1：只有status的JSON
const test1 = '{"status": "ok"}'
console.log('测试1 - 只有status:', test1)
console.log('包含敏感内容:', processor.containsSensitiveContent(test1))

// 测试2：final_answer的JSON
const test2 = '{"final_answer": {"a": 1}}'
console.log('\n测试2 - final_answer:', test2)
console.log('包含敏感内容:', processor.containsSensitiveContent(test2))

// 测试3：既有final_answer又有status
const test3 = '{"final_answer": {"status": "Done"}}'
console.log('\n测试3 - 两者都有:', test3)
console.log('包含敏感内容:', processor.containsSensitiveContent(test3))

// 运行测试4的场景
console.log('\n=== 运行测试4场景 ===')
processor.reset()
const chunks = [
  '文本1',
  '{"final_answer": {"a": 1}}',
  '文本2',
  '{"status": "ok"}',
  '文本3'
]

chunks.forEach((chunk, i) => {
  console.log(`\n处理块 ${i}: "${chunk}"`)
  const result = processor.processChunk(chunk)
  console.log(`当前输出: "${result.safeContent}"`)
})

const final = processor.getFinalContent()
console.log('\n最终输出:', final)
console.log('期望输出: 文本1文本2{"status": "ok"}文本3')
import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 调试 test-fix-verification.html 中的问题
const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

console.log('=== 调试多个JSON测试 ===\n')

const chunks = [
  '文本1',
  '{"final_answer": {"a": 1}}',
  '文本2',
  '{"status": "ok"}',
  '文本3'
]

console.log('默认敏感关键字:', processor.sensitiveKeywords)

chunks.forEach((chunk, i) => {
  console.log(`\n--- 处理块 ${i}: "${chunk}" ---`)
  
  // 检查这个块是否包含JSON
  if (chunk.includes('{')) {
    console.log('包含敏感内容:', processor.containsSensitiveContent(chunk))
  }
  
  const result = processor.processChunk(chunk)
  console.log(`当前输出: "${result.safeContent}"`)
  console.log(`fullText: "${processor.fullText}"`)
})

const final = processor.getFinalContent()
console.log('\n最终内容:', final)
console.log('期望内容: 文本1文本2{"status": "ok"}文本3')
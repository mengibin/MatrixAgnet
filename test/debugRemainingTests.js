import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 测试失败的案例
const processor = createSafeStreamProcessor()
processor.setDebugMode(true)

// 测试14
console.log('=== 测试14: 多个final_answer ===')
const input14 = '第一个{"final_answer": {"a": 1}}中间{"final_answer": {"b": 2}}结束'
console.log('输入:', input14)

// 查找JSON
for (let i = 0; i < input14.length; i++) {
  if (processor.isJsonOrArrayStart(input14, i)) {
    const end = processor.findJsonOrArrayEnd(input14, i)
    if (end !== -1) {
      const json = input14.substring(i, end + 1)
      console.log(`找到JSON [${i},${end}]: "${json}"`)
      console.log(`包含敏感内容: ${processor.containsSensitiveContent(json)}`)
    }
  }
}

processor.processChunk(input14)
const result14 = processor.getFinalContent()
console.log('输出:', result14)

// 测试15
console.log('\n=== 测试15: 空JSON对象 ===')
const input15 = '开始{"final_answer": {}}结束'
console.log('输入:', input15)

// 查找JSON
for (let i = 0; i < input15.length; i++) {
  if (processor.isJsonOrArrayStart(input15, i)) {
    const end = processor.findJsonOrArrayEnd(input15, i)
    if (end !== -1) {
      const json = input15.substring(i, end + 1)
      console.log(`找到JSON [${i},${end}]: "${json}"`)
      console.log(`包含敏感内容: ${processor.containsSensitiveContent(json)}`)
    }
  }
}

const processor2 = createSafeStreamProcessor()
processor2.setDebugMode(true)
processor2.processChunk(input15)
const result15 = processor2.getFinalContent()
console.log('输出:', result15)
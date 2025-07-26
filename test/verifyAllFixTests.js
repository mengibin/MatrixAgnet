import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 运行 test-fix-verification.html 中的所有测试
const tests = [
  {
    name: '用户报告的问题场景',
    chunks: [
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
    ],
    expected: '好的。结束。'
  },
  {
    name: '简单测试',
    chunks: ['好的。{"final_answer": {"status": "Done", "message": "完成"}}结束。'],
    expected: '好的。结束。'
  },
  {
    name: 'JSON在开头',
    chunks: ['{"final_answer": {"status": "Done"}}后面的文本'],
    expected: '后面的文本'
  },
  {
    name: '多个JSON',
    chunks: [
      '文本1',
      '{"final_answer": {"a": 1}}',
      '文本2',
      '{"status": "ok"}',
      '文本3'
    ],
    expected: '文本1文本2{"status": "ok"}文本3'
  },
  {
    name: '嵌套JSON',
    chunks: [
      '开始',
      '{"final_answer": {"nested": {"deep": {"status": "Done"}}}}',
      '结束'
    ],
    expected: '开始结束'
  },
  {
    name: '不完整的JSON',
    chunks: ['文本{"final_answer": {"status": "Done"'],
    expected: '文本'
  }
]

let passCount = 0
let failCount = 0

console.log('=== 验证 test-fix-verification.html 的所有测试 ===\n')

tests.forEach((test, index) => {
  const processor = createSafeStreamProcessor()
  
  // 处理所有chunks
  test.chunks.forEach(chunk => {
    processor.processChunk(chunk)
  })
  
  const result = processor.getFinalContent()
  const passed = result === test.expected
  
  console.log(`测试 ${index + 1}: ${test.name}`)
  console.log(`期望: "${test.expected}"`)
  console.log(`实际: "${result}"`)
  console.log(`结果: ${passed ? '✅ 通过' : '❌ 失败'}`)
  console.log('')
  
  if (passed) {
    passCount++
  } else {
    failCount++
  }
})

console.log('=== 测试总结 ===')
console.log(`总计: ${tests.length} 个测试`)
console.log(`通过: ${passCount} 个`)
console.log(`失败: ${failCount} 个`)
console.log(`成功率: ${((passCount / tests.length) * 100).toFixed(1)}%`)
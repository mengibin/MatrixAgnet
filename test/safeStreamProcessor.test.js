import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 测试工具函数
function runStreamTest(input, chunks, expectedOutput, options = {}) {
  const processor = createSafeStreamProcessor(options)
  processor.setDebugMode(false) // 关闭调试日志
  
  let lastResult
  // 处理每个chunk
  chunks.forEach(chunk => {
    lastResult = processor.processChunk(chunk)
  })
  
  // 获取最终内容
  const finalContent = processor.getFinalContent()
  
  return {
    passed: finalContent === expectedOutput,
    expected: expectedOutput,
    actual: finalContent,
    input: chunks.join('')
  }
}

// 单元测试
const tests = []

// 测试1: 用户报告的问题
tests.push({
  name: '用户报告的问题 - 分块流式',
  test: () => runStreamTest(
    '好的。{"final_answer": {"status": "Done", "message": "完成"}}结束。',
    [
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
    '好的。结束。'
  )
})

// 测试2: 单块处理
tests.push({
  name: '单块处理',
  test: () => runStreamTest(
    '好的。{"final_answer": {"status": "Done", "message": "完成"}}结束。',
    ['好的。{"final_answer": {"status": "Done", "message": "完成"}}结束。'],
    '好的。结束。'
  )
})

// 测试3: JSON在开头
tests.push({
  name: 'JSON在开头',
  test: () => runStreamTest(
    '{"final_answer": {"status": "Done"}}后面的文本',
    ['{"final_answer": {"status": "Done"}}后面的文本'],
    '后面的文本'
  )
})

// 测试4: 多个JSON
tests.push({
  name: '多个JSON混合',
  test: () => runStreamTest(
    '文本1 {"final_answer": {"a": 1}} 文本2 {"status": "ok"} 文本3',
    [
      '文本1 ',
      '{"final_answer": ',
      '{"a": 1}}',
      ' 文本2 ',
      '{"status": "ok"}',
      ' 文本3'
    ],
    '文本1  文本2  文本3',
    { sensitiveKeywords: ['final_answer', 'status'] }
  )
})

// 测试5: 嵌套JSON
tests.push({
  name: '深度嵌套JSON',
  test: () => runStreamTest(
    '开始 {"final_answer": {"nested": {"deep": {"status": "Done"}}}} 结束',
    [
      '开始 ',
      '{"final_answer": {"nested": ',
      '{"deep": {"status": ',
      '"Done"}}}} 结束'
    ],
    '开始  结束'
  )
})

// 测试6: 不完整的JSON
tests.push({
  name: '不完整的JSON',
  test: () => runStreamTest(
    '文本{"final_answer": {"status": "Done"',
    ['文本{"final_answer": {"status": "Done"'],
    '文本'
  )
})

// 测试7: 代码块中的JSON
tests.push({
  name: '代码块中的JSON应该隐藏',
  test: () => runStreamTest(
    '说明\n```json\n{"final_answer": {"status": "Done"}}\n```\n结束',
    [
      '说明\n```json\n',
      '{"final_answer": ',
      '{"status": "Done"}}\n',
      '```\n结束'
    ],
    '说明\n\n结束'
  )
})

// 测试8: 普通JSON不应该隐藏
tests.push({
  name: '普通JSON保留',
  test: () => runStreamTest(
    '这是普通JSON: {"name": "test", "value": 123}',
    ['这是普通JSON: ', '{"name": "test",', ' "value": 123}'],
    '这是普通JSON: {"name": "test", "value": 123}'
  )
})

// 测试9: 字符串中的大括号
tests.push({
  name: '字符串中的大括号不触发JSON检测',
  test: () => runStreamTest(
    '文本 {"message": "包含{大括号}的文本", "status": "ok"} 结束',
    [
      '文本 ',
      '{"message": "包含',
      '{大括号}的文本", ',
      '"status": "ok"}',
      ' 结束'
    ],
    '文本  结束',
    { sensitiveKeywords: ['final_answer', 'status'] }
  )
})

// 测试10: 极端分块
tests.push({
  name: '极端分块 - 逐字符',
  test: () => {
    const input = '好的。{"final_answer": {"a": 1}}结束。'
    const chunks = input.split('')
    return runStreamTest(input, chunks, '好的。结束。')
  }
})

// 测试11: 数组类型的JSON
tests.push({
  name: '数组类型的JSON',
  test: () => runStreamTest(
    '结果：[{"final_answer": "test"}, {"status": "ok"}]完成',
    [
      '结果：',
      '[{"final_answer":',
      ' "test"}, ',
      '{"status": "ok"}]',
      '完成'
    ],
    '结果：完成'
  )
})

// 测试12: 转义字符
tests.push({
  name: '包含转义字符的JSON',
  test: () => runStreamTest(
    '文本 {"final_answer": "包含\\"引号\\"的内容"} 结束',
    [
      '文本 ',
      '{"final_answer": ',
      '"包含\\"引号\\"',
      '的内容"} 结束'
    ],
    '文本  结束'
  )
})

// 测试13: 边界情况 - 缓冲区刚好在{处分割
tests.push({
  name: '边界情况 - 在{处分割',
  test: () => runStreamTest(
    '文本。{"final_answer": {}}结束',
    [
      '文本。',
      '{',
      '"final_answer": ',
      '{}}结束'
    ],
    '文本。结束'
  )
})

// 测试14: 多个final_answer
tests.push({
  name: '多个final_answer',
  test: () => runStreamTest(
    '第一个{"final_answer": {"a": 1}}中间{"final_answer": {"b": 2}}结束',
    [
      '第一个',
      '{"final_answer": {"a": 1}}',
      '中间',
      '{"final_answer": {"b": 2}}',
      '结束'
    ],
    '第一个中间结束'
  )
})

// 测试15: 空JSON
tests.push({
  name: '空JSON对象',
  test: () => runStreamTest(
    '开始{"final_answer": {}}结束',
    ['开始', '{"final_answer": {}}', '结束'],
    '开始结束'
  )
})

// 运行所有测试
console.log('=== SafeStreamProcessor 单元测试 ===\n')

let passedCount = 0
let failedCount = 0

tests.forEach((testCase, index) => {
  console.log(`测试 ${index + 1}: ${testCase.name}`)
  
  try {
    const result = testCase.test()
    
    if (result.passed) {
      console.log('✅ 通过')
      passedCount++
    } else {
      console.log('❌ 失败')
      console.log(`   输入: "${result.input}"`)
      console.log(`   期望: "${result.expected}"`)
      console.log(`   实际: "${result.actual}"`)
      failedCount++
    }
  } catch (error) {
    console.log('❌ 错误:', error.message)
    failedCount++
  }
  
  console.log('')
})

// 总结
console.log('=== 测试总结 ===')
console.log(`总计: ${tests.length} 个测试`)
console.log(`通过: ${passedCount} 个`)
console.log(`失败: ${failedCount} 个`)
console.log(`成功率: ${((passedCount / tests.length) * 100).toFixed(1)}%`)

// 返回是否全部通过
process.exit(failedCount === 0 ? 0 : 1)
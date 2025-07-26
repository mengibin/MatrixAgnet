import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessorFinal.js'

// 测试失败的案例
const tests = [
  {
    name: '不完整的JSON',
    input: '文本{"final_answer": {"status": "Done"',
    expected: '文本'
  },
  {
    name: '数组类型的JSON',
    input: '结果：[{"final_answer": "test"}, {"status": "ok"}]完成',
    expected: '结果：完成'
  },
  {
    name: '多个final_answer',
    input: '第一个{"final_answer": {"a": 1}}中间{"final_answer": {"b": 2}}结束',
    expected: '第一个中间结束'
  },
  {
    name: '空JSON对象',
    input: '开始{"final_answer": {}}结束',
    expected: '开始结束'
  }
]

tests.forEach(test => {
  console.log(`\n=== ${test.name} ===`)
  console.log(`输入: "${test.input}"`)
  
  const processor = createSafeStreamProcessor()
  processor.setDebugMode(true)
  
  // 作为单块处理
  processor.processChunk(test.input)
  const result = processor.getFinalContent()
  
  console.log(`输出: "${result}"`)
  console.log(`期望: "${test.expected}"`)
  console.log(`通过: ${result === test.expected ? '✅' : '❌'}`)
  
  // 分析
  if (result !== test.expected) {
    console.log('\n分析:')
    
    // 查找所有JSON位置
    const jsonStarts = []
    for (let i = 0; i < test.input.length; i++) {
      if ((test.input[i] === '{' || test.input[i] === '[') && processor.isJsonStart(test.input, i)) {
        const end = processor.findJsonEnd(test.input, i)
        jsonStarts.push({ start: i, end, char: test.input[i] })
      }
    }
    
    console.log('找到的JSON位置:', jsonStarts)
    
    jsonStarts.forEach(({ start, end }) => {
      if (end !== -1) {
        const json = test.input.substring(start, end + 1)
        console.log(`JSON [${start},${end}]: "${json}"`)
        console.log(`shouldHideJson: ${processor.shouldHideJson(json)}`)
      }
    })
  }
})
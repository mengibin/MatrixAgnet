import { createSafeStreamProcessor } from '../src/utils/safeStreamProcessor.js'

// 测试问题案例
const processor = createSafeStreamProcessor()

// 测试findAllPossibleJsonEnds
const text = '第一个{"final_answer": {"a": 1}}中间'
const start = 3 // '{'的位置

console.log('文本:', text)
console.log('从位置', start, '开始查找')

const ends = processor.findAllPossibleJsonEnds(text, start)
console.log('找到的结束位置:', ends)

if (ends.length > 0) {
  ends.forEach(end => {
    const json = text.substring(start, end + 1)
    console.log(`JSON [${start},${end}]: "${json}"`)
    console.log(`包含敏感内容: ${processor.containsSensitiveContent(json)}`)
  })
}

// 测试完整流程
console.log('\n=== 完整流程测试 ===')
const input = '开始{"final_answer": {}}结束'
const processor2 = createSafeStreamProcessor()
processor2.setDebugMode(true)

// 手动测试getSafeContent
console.log('输入:', input)

// 检查位置2的字符
console.log('位置2的字符:', input[2])
console.log('是否是JSON开始:', processor2.isJsonOrArrayStart(input, 2))

if (processor2.isJsonOrArrayStart(input, 2)) {
  const ends = processor2.findAllPossibleJsonEnds(input, 2)
  console.log('找到的结束位置:', ends)
  
  if (ends.length > 0) {
    const json = input.substring(2, ends[0] + 1)
    console.log('提取的JSON:', json)
    console.log('包含敏感内容:', processor2.containsSensitiveContent(json))
  }
}

processor2.processChunk(input)
const result = processor2.getFinalContent()
console.log('最终输出:', result)